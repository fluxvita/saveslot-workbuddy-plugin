// The rules a WorkBuddy connector package has to meet, as the platform's connector guide gives them
// (https://open.workbuddy.cn/docs/connector), for an MCP connector that signs in with OAuth and
// dynamic client registration. `problemsOf` returns what is wrong with a package directory.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

/**
 * The tools saveslot 0.5.1 lists on the hosted server (`https://api.saveslot.ai/mcp`) to a connection
 * with the scopes this connector asks for, in the server's order. `deletion_apply` needs
 * `saveslot.delete`; `channel_list` and `channel_tables` are listed where the deployment has data
 * sources configured, as the hosted server has. The Artifact tools (`artifact_*`) need
 * `saveslot.artifact` and are not live yet. `record_lookup` is not served by 0.5.1.
 */
export const TOOLS = [
  'slot_list',
  'slot_describe',
  'slot_definition',
  'record_read',
  'record_sql',
  'history_show',
  'history_as_of',
  'history_changes',
  'source_find',
  'source_get',
  'pending_list',
  'pending_show',
  'deletion_preview',
  'record_write',
  'record_undo',
  'record_upsert',
  'pending_resolve',
  'slot_create',
  'slot_change',
  'deletion_apply',
  'skill_read',
  'channel_list',
  'channel_tables',
]

/** Tools of 0.5.1 a skill need not name, each with the reason. Empty: every tool has a place. */
export const NOT_IN_SKILLS = {}

/** The scopes the SaveSlot server has. */
export const SCOPES = ['saveslot.read', 'saveslot.write', 'saveslot.schema', 'saveslot.delete', 'saveslot.artifact']

/** `server_auth` was added in WorkBuddy 4.24.0, as were `name_zh`, `name_en` and the examples. */
export const MIN_WORKBUDDY = '4.24.0'

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const ICONS = ['icon.svg', 'icon.png', 'icon.jpg']
// What the platform fills in itself, or what would be a credential.
const SERVER_AUTH_REFUSED = ['scope', 'owner_id', 'status', 'capabilities', 'version', 'client_id', 'client_secret', 'redirect_uri', 'redirect_url']
// A value that looks like a real credential: a bearer token that is not a ${VAR} placeholder, a
// SaveSlot token, or a private key.
const CREDENTIAL = [/Bearer\s+(?!\$\{)[A-Za-z0-9._~+/-]{16,}/, /\bsl[a-z]_[A-Za-z0-9_-]{20,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/]

const chars = (s) => [...s].length
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const older = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]
  return false
}

function readJson(path, problems) {
  if (!existsSync(path)) {
    problems.push(`${path}: missing`)
    return undefined
  }
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (e) {
    problems.push(`${path}: not JSON (${e.message})`)
    return undefined
  }
}

/** Every file of the package, as paths relative to it with forward slashes, sorted. */
export function filesOf(dir) {
  const out = []
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name)
      if (statSync(p).isDirectory()) walk(p)
      else out.push(relative(dir, p).split(sep).join('/'))
    }
  }
  walk(dir)
  return out
}

function metaProblems(meta, at) {
  const p = []
  const text = (key, { required = true, min, max } = {}) => {
    const v = meta[key]
    if (v === undefined) {
      if (required) p.push(`${at}: ${key} is required`)
      return
    }
    if (typeof v !== 'string' || v.trim() === '') return p.push(`${at}: ${key} is not a non-empty string`)
    const n = chars(v)
    if (min !== undefined && (n < min || n > max)) p.push(`${at}: ${key} is ${n} characters; ${min} to ${max} are advised`)
  }
  text('name', { min: 2, max: 20 })
  text('name_zh', { required: false, min: 2, max: 20 })
  text('name_en', { min: 2, max: 20 })
  text('description')
  text('description_zh', { min: 20, max: 100 })
  text('description_en', { min: 20, max: 100 })
  text('source')
  if (typeof meta.source === 'string' && !KEBAB.test(meta.source)) p.push(`${at}: source is not kebab-case (lower-case letters, digits and hyphens)`)
  if (meta.type !== 'mcp') p.push(`${at}: type is not "mcp"`)
  if (meta.auth_mode !== 'server-side') p.push(`${at}: auth_mode is not "server-side"`)
  if (typeof meta.version !== 'string' || !SEMVER.test(meta.version)) p.push(`${at}: version is not a semantic version`)
  for (const key of ['examples_zh', 'examples_en']) {
    const v = meta[key]
    if (!Array.isArray(v) || v.some((e) => typeof e !== 'string' || e.trim() === '')) p.push(`${at}: ${key} is not an array of non-empty strings`)
    else if (v.length < 2 || v.length > 5) p.push(`${at}: ${key} has ${v.length} examples; 2 to 5 are advised`)
  }
  if (Array.isArray(meta.examples_zh) && Array.isArray(meta.examples_en) && meta.examples_zh.length !== meta.examples_en.length) {
    p.push(`${at}: examples_zh and examples_en differ in number`)
  }
  const min = meta.minWorkbuddyVersion
  if (typeof min !== 'string' || !SEMVER.test(min)) p.push(`${at}: minWorkbuddyVersion is required with server_auth, as a semantic version`)
  else if (older(min, MIN_WORKBUDDY)) p.push(`${at}: minWorkbuddyVersion ${min} is before ${MIN_WORKBUDDY}, the first with server_auth`)

  const auth = meta.server_auth
  if (!isObject(auth)) return [...p, `${at}: server_auth is required with auth_mode "server-side"`]
  for (const key of Object.keys(auth)) {
    if (!['auth_type', 'data'].includes(key)) p.push(`${at}: server_auth.${key} is not a field the developer fills in`)
  }
  if (auth.auth_type !== 'mcp_oauth') p.push(`${at}: server_auth.auth_type is not "mcp_oauth"`)
  const oauth = isObject(auth.data) ? auth.data.mcp_oauth : undefined
  if (!isObject(oauth)) return [...p, `${at}: server_auth.data.mcp_oauth is required`]
  for (const key of Object.keys(oauth)) {
    if (SERVER_AUTH_REFUSED.includes(key) || !['server_url', 'scopes'].includes(key)) {
      p.push(`${at}: server_auth.data.mcp_oauth.${key} is not a field the developer fills in`)
    }
  }
  if (typeof oauth.server_url !== 'string' || !oauth.server_url.startsWith('https://')) {
    p.push(`${at}: server_auth.data.mcp_oauth.server_url is not an https URL`)
  }
  if (oauth.scopes !== undefined) {
    const scopes = typeof oauth.scopes === 'string' ? oauth.scopes.split(' ') : []
    if (scopes.length === 0 || scopes.some((s) => !SCOPES.includes(s)) || new Set(scopes).size !== scopes.length) {
      p.push(`${at}: server_auth.data.mcp_oauth.scopes is not a space-separated list of this server's scopes`)
    }
  }
  return p
}

function mcpProblems(mcp, meta, at) {
  const servers = mcp.mcpServers
  if (!isObject(servers)) return [`${at}: mcpServers is required`]
  const keys = Object.keys(servers)
  if (keys.length !== 1) return [`${at}: mcpServers has ${keys.length} servers; exactly one is taken`]
  const p = []
  const [key] = keys
  const server = servers[key]
  if (meta !== undefined && key !== meta.source) p.push(`${at}: the server key "${key}" is not the connector's source`)
  if (!isObject(server)) return [...p, `${at}: mcpServers.${key} is not an object`]
  if (server.type !== 'streamableHttp' && server.type !== 'sse') p.push(`${at}: type is not streamableHttp or sse`)
  if (typeof server.url !== 'string' || !server.url.startsWith('https://')) p.push(`${at}: url is not an https URL`)
  const resource = meta?.server_auth?.data?.mcp_oauth?.server_url
  if (resource !== undefined && server.url !== resource) p.push(`${at}: url differs from server_auth's server_url`)
  if (server.timeout !== undefined && !(Number.isInteger(server.timeout) && server.timeout > 0)) p.push(`${at}: timeout is not a positive integer of milliseconds`)
  // The platform puts the user's token in each request; nothing about authorization belongs here.
  for (const field of ['headers', 'staticHeaders', 'env', 'staticEnv']) {
    if (server[field] !== undefined) p.push(`${at}: ${field} is not used with auth_mode "server-side"`)
  }
  return p
}

/** The front matter of a skill, as its keys and one-line values. */
export function frontMatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text)
  if (m === null) return undefined
  const out = {}
  for (const line of m[1].split('\n')) {
    const kv = /^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/.exec(line)
    if (kv !== null) out[kv[1]] = kv[2].trim()
  }
  return out
}

function skillProblems(dir, files, meta) {
  const skills = files.filter((f) => /^skills\/[^/]+\/SKILL\.md$/.test(f))
  if (skills.length === 0) return ['skills: no skills/<name>/SKILL.md']
  const p = []
  const all = []
  for (const file of skills) {
    const name = file.split('/')[1]
    const text = readFileSync(join(dir, file), 'utf8')
    all.push(text)
    const fm = frontMatter(text)
    if (fm === undefined) {
      p.push(`${file}: no YAML front matter`)
      continue
    }
    if (!KEBAB.test(fm.name ?? '')) p.push(`${file}: name is required, in kebab-case`)
    else if (fm.name !== name) p.push(`${file}: name "${fm.name}" differs from its directory "${name}"`)
    if ((fm.description ?? '') === '') p.push(`${file}: description is required`)
    if (fm.version !== undefined && meta !== undefined && fm.version !== meta.version) p.push(`${file}: version ${fm.version} differs from the connector's ${meta.version}`)
  }
  const text = all.join('\n')
  // The checklist: a skill says what every tool is for, and covers the sign-in, its expiry and the
  // common errors.
  for (const tool of TOOLS) if (!text.includes(`### ${tool} `)) p.push(`skills: no section for the tool ${tool}`)
  for (const scope of (meta?.server_auth?.data?.mcp_oauth?.scopes ?? '').split(' ').filter(Boolean)) {
    if (!text.includes(scope)) p.push(`skills: the scope ${scope} is asked for and not explained`)
  }
  for (const heading of ['## 授权', '## 常见错误']) if (!text.includes(`\n${heading}\n`)) p.push(`skills: no "${heading}" section`)
  return p
}

/** What is wrong with the connector package in `dir`; empty when nothing is. */
export function problemsOf(dir) {
  const problems = []
  const files = filesOf(dir)
  const meta = readJson(join(dir, 'connector-meta.json'), problems)
  if (isObject(meta)) problems.push(...metaProblems(meta, 'connector-meta.json'))
  const mcp = readJson(join(dir, 'mcp.json'), problems)
  if (isObject(mcp)) problems.push(...mcpProblems(mcp, isObject(meta) ? meta : undefined, 'mcp.json'))
  const icons = files.filter((f) => ICONS.includes(f))
  if (icons.length !== 1) problems.push(`icon: ${icons.length} of ${ICONS.join(', ')}; exactly one is taken`)
  problems.push(...skillProblems(dir, files, isObject(meta) ? meta : undefined))
  for (const file of files) {
    const known = file === 'connector-meta.json' || file === 'mcp.json' || ICONS.includes(file) || /^skills\/[a-z0-9-]+\/[^.][^/]*(\/[^.][^/]*)*$/.test(file)
    if (!known) problems.push(`${file}: not a file of a connector package`)
    if (/\.(json|md|svg)$/.test(file)) {
      const text = readFileSync(join(dir, file), 'utf8')
      if (CREDENTIAL.some((re) => re.test(text))) problems.push(`${file}: holds what looks like a credential`)
    }
  }
  return problems
}
