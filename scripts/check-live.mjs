// Checks the live authorization server against what WorkBuddy's cloud needs for OAuth with dynamic
// client registration (the connector guide, "OAuth 授权"): the two metadata documents, PKCE with
// S256, a 401 that names the resource metadata, and a registration under each client name WorkBuddy
// uses with a callback on each host it calls back to, sub-domains of several levels included.
//
// It reads the server's address from connector/. It needs the network and is not part of CI.
// Registering stores nothing on a SaveSlot server; the server limits registrations from one address
// (30 in 15 minutes), and one run makes 9.
//
// Usage: node scripts/check-live.mjs

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const CLIENT_NAMES = ['WorkBuddy Connector', 'CodeBuddy']
// The hosts of the guide's allow list; `*.` ones are tried at two depths.
const HOSTS = [
  'a.workbuddy.cn',
  'a.b.workbuddy.cn',
  'a.codebuddy.cn',
  'a.b.codebuddy.cn',
  'a.workbuddy.ai',
  'a.b.workbuddy.ai',
  'copilot.tencent.com',
  'staging-codebuddy.tencent.com',
]

const dir = resolve(import.meta.dirname, '..', 'connector')
const meta = JSON.parse(readFileSync(resolve(dir, 'connector-meta.json'), 'utf8'))
const { server_url: resource, scopes } = meta.server_auth.data.mcp_oauth

let failed = 0
const report = (ok, what, detail = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail === '' ? '' : `: ${detail}`}`)
}
const get = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) })
  return { status: res.status, body: res.status === 200 ? await res.json() : undefined }
}

const u = new URL(resource)
// RFC 9728: the metadata of a resource with a path is at the well-known address with that path after it.
const prmUrl = `${u.origin}/.well-known/oauth-protected-resource${u.pathname === '/' ? '' : u.pathname}`
const prm = await get(prmUrl)
report(prm.status === 200, `GET ${prmUrl}`, `HTTP ${prm.status}`)
report(prm.body?.resource === resource, 'resource is the MCP address', String(prm.body?.resource))
const issuer = prm.body?.authorization_servers?.[0]
report(typeof issuer === 'string', 'authorization_servers names a server', String(issuer))
for (const scope of scopes.split(' ')) report(prm.body?.scopes_supported?.includes(scope) === true, `scope ${scope} is supported`)

const asUrl = `${issuer}/.well-known/oauth-authorization-server`
const as = await get(asUrl)
report(as.status === 200, `GET ${asUrl}`, `HTTP ${as.status}`)
for (const key of ['authorization_endpoint', 'token_endpoint', 'registration_endpoint']) {
  report(typeof as.body?.[key] === 'string' && as.body[key].startsWith('https://'), `${key} is https`, String(as.body?.[key]))
}
report(as.body?.code_challenge_methods_supported?.includes('S256') === true, 'PKCE S256 is supported')
report(as.body?.grant_types_supported?.includes('refresh_token') === true, 'refresh tokens are issued')

const unauth = await fetch(resource, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(20_000) })
const challenge = unauth.headers.get('www-authenticate') ?? ''
report(unauth.status === 401, 'a request without a token gets 401', `HTTP ${unauth.status}`)
report(/resource_metadata="https:\/\/[^"]+"/.test(challenge), 'WWW-Authenticate names resource_metadata', challenge)

const register = async (client_name, redirect) => {
  const res = await fetch(as.body.registration_endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      client_name,
      redirect_uris: [redirect],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: scopes,
    }),
    signal: AbortSignal.timeout(20_000),
  })
  const body = await res.json().catch(() => ({}))
  return { status: res.status, body }
}

if (typeof as.body?.registration_endpoint === 'string') {
  for (const [i, host] of HOSTS.entries()) {
    // Each host once, the names in turn: both names are covered several times over.
    const name = CLIENT_NAMES[i % CLIENT_NAMES.length]
    const redirect = `https://${host}/oauth/callback`
    const r = await register(name, redirect)
    const ok = r.status === 201 && typeof r.body.client_id === 'string' && r.body.redirect_uris?.[0] === redirect
    report(ok, `register "${name}" with ${redirect}`, ok ? '' : `HTTP ${r.status} ${JSON.stringify(r.body)}`)
  }
  // The authorization endpoint, for one more client: it must take the registered callback and S256.
  const redirect = `https://${HOSTS[0]}/oauth/callback`
  const client = await register(CLIENT_NAMES[0], redirect)
  const authorize = new URL(as.body.authorization_endpoint)
  authorize.search = new URLSearchParams({
    response_type: 'code',
    client_id: client.body.client_id ?? '',
    redirect_uri: redirect,
    scope: scopes,
    state: 'check-live',
    code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    code_challenge_method: 'S256',
    resource,
  }).toString()
  const page = await fetch(authorize, { redirect: 'manual', signal: AbortSignal.timeout(20_000) })
  const to = page.headers.get('location') ?? ''
  // A client or callback the server does not take is answered with 400, or sent back with an error.
  const refused = page.status >= 400 || /[?&]error=/.test(to)
  report(!refused, 'the authorization endpoint takes the registered client', `HTTP ${page.status}${to === '' ? '' : ` -> ${to.split('?')[0]}`}`)
}

console.log(failed === 0 ? '\nLive checks OK.' : `\n${failed} live check(s) failed.`)
process.exit(failed === 0 ? 0 : 1)
