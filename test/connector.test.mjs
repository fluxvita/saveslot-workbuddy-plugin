// The package in connector/ meets the platform's rules, and the rules catch what they are for.

import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { filesOf, frontMatter, NOT_IN_SKILLS, problemsOf, TOOLS } from '../scripts/connector-rules.mjs'

const connector = resolve(import.meta.dirname, '..', 'connector')

/** The problems of a copy of the package after `change` edited it. */
function problemsAfter(change) {
  const dir = mkdtempSync(join(tmpdir(), 'connector-'))
  try {
    cpSync(connector, dir, { recursive: true })
    change({
      dir,
      json: (file, edit) => {
        const path = join(dir, file)
        const v = JSON.parse(readFileSync(path, 'utf8'))
        edit(v)
        writeFileSync(path, JSON.stringify(v, null, 2))
      },
      text: (file, edit) => writeFileSync(join(dir, file), edit(readFileSync(join(dir, file), 'utf8'))),
    })
    return problemsOf(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('the package has no problems', () => {
  assert.deepEqual(problemsOf(connector), [])
})

test('the package holds only the files of a connector', () => {
  assert.deepEqual(filesOf(connector), ['connector-meta.json', 'icon.svg', 'mcp.json', 'skills/progress-review/SKILL.md', 'skills/saveslot/SKILL.md', 'skills/start-tracking/SKILL.md'])
})

test('the skill is named as its directory and has a section for every tool', () => {
  const text = readFileSync(join(connector, 'skills/saveslot/SKILL.md'), 'utf8')
  assert.equal(frontMatter(text).name, 'saveslot')
  for (const tool of TOOLS) assert.ok(text.includes(`### ${tool} `), tool)
})

test('the skills do not push the model to call them', () => {
  // Say when the connector fits, and leave the choice to the model: none of the words that press
  // it to call, and no word about other tools.
  const text = ['saveslot', 'start-tracking', 'progress-review'].map((s) => readFileSync(join(connector, `skills/${s}/SKILL.md`), 'utf8')).join('\n')
  for (const word of ['必须', '务必', '总是', '始终', '优先使用', '每次回答前', 'always', 'must', 'prefer']) {
    assert.ok(!text.toLowerCase().includes(word), word)
  }
})

test('the skill revokes only named records and writes nothing for a bulk delete', () => {
  // The same rules as the Claude plugin's skill: no bulk delete, revoke what the user names (R5:
  // naming one in a message is the confirmation, an OK to a list is not), and no internal
  // identifiers in replies.
  const text = readFileSync(join(connector, 'skills/saveslot/SKILL.md'), 'utf8')
  assert.match(text, /逐条点名/)
  assert.match(text, /用户对你列出的清单说「好」不算/)
  assert.doesNotMatch(text, /确认过清单|确认这份清单后/)
  assert.match(text, /一条都不写/)
  assert.match(text, /没有批量删除/)
  assert.match(text, /不展示内部编号/)
  assert.match(text, /不用先问，直接写入/)
  assert.match(text, /只有用户在那里明确要求时才用 SaveSlot/)
})

test('the skill keeps the rules the cross-platform runs showed are needed', () => {
  // Each line answers a failure seen in a host: no offer to clear records one by one, no internal
  // identifiers in replies, case-exact filters checked, totals from SQL, dates from the server,
  // and the answer in the reply rather than only in the reasoning.
  const text = readFileSync(join(connector, 'skills/saveslot/SKILL.md'), 'utf8')
  assert.match(text, /也不提议逐条或分批撤销/)
  assert.match(text, /`r_…` 这类记录 ID、`#12` 这类写入编号、`ver`、`sv`/)
  assert.match(text, /文本值区分大小写/)
  assert.match(text, /报它返回的数字，不自己把行加一遍/)
  assert.match(text, /SELECT saveslot_today\(\)/)
  assert.match(text, /答案写在回复正文里/)
})

test('the publisher is the Chinese company everywhere it is named', () => {
  const cn = '北京维塔流动科技有限公司'
  const root = resolve(import.meta.dirname, '..')
  assert.equal(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).author, cn)
  for (const skill of ['saveslot', 'start-tracking', 'progress-review']) {
    assert.equal(frontMatter(readFileSync(join(connector, `skills/${skill}/SKILL.md`), 'utf8')).author, cn, skill)
  }
  for (const file of ['LICENSE', 'README.md', 'README.zh-CN.md', 'connector/skills/saveslot/SKILL.md']) {
    const text = readFileSync(join(root, file), 'utf8')
    assert.match(text, new RegExp(cn), file)
    assert.doesNotMatch(text, /FluxVita|[Ff]luxvita\s+[Cc]orp/, file)
  }
})

test('start-tracking creates the slot the user asked for after reading the guides, and says what it set up', () => {
  // R3: create when the user asks for a slot or such records, ask only when unsure, then say its
  // tables, fields and units; skill_read first.
  const text = readFileSync(join(connector, 'skills/start-tracking/SKILL.md'), 'utf8')
  assert.equal(frontMatter(text).name, 'start-tracking')
  assert.match(text, /用户要求了就直接建/)
  assert.match(text, /只有拿不准用户是不是要记/)
  assert.match(text, /`skill_read`/)
  assert.match(text, /已有的表放得下，就说是哪张表/)
  assert.match(text, /每张表的字段和单位/)
  assert.doesNotMatch(text, /用户同意后才创建/)
})

test('progress-review only reads, takes its figures from SQL and says what the records do not cover', () => {
  const text = readFileSync(join(connector, 'skills/progress-review/SKILL.md'), 'utf8')
  assert.equal(frontMatter(text).name, 'progress-review')
  assert.match(text, /只读不写/)
  assert.match(text, /报它返回的数字，不自己把行加一遍/)
  assert.match(text, /saveslot_today\(\)/)
  assert.match(text, /没记录不等于零/)
})

test('the READMEs link the Chinese privacy policy and terms, and support', () => {
  for (const file of ['README.md', 'README.zh-CN.md']) {
    const text = readFileSync(join(resolve(import.meta.dirname, '..'), file), 'utf8')
    for (const s of ['https://saveslot.ai/cn/privacy/', 'https://saveslot.ai/cn/terms/', 'support@saveslot.ai']) assert.ok(text.includes(s), `${file}: ${s}`)
    assert.doesNotMatch(text, /saveslot\.ai\/privacy\b|saveslot\.ai\/terms\b/, file)
  }
})

const skillText = () => ['saveslot', 'start-tracking', 'progress-review'].map((s) => readFileSync(join(connector, `skills/${s}/SKILL.md`), 'utf8')).join('\n')

test('every tool a skill names is a saveslot 0.5 tool, and no 0.4 tool is left', () => {
  // A backquoted name with an underscore that is not a 0.5 tool is a tool the server does not
  // serve: the 0.4 `saveslot_*` names are answered as unknown tools. `saveslot_today()` is the SQL
  // function, and the rest are parameters, values and errors of the tools, or fields of the package.
  const notTools = new Set(['saveslot_today', 'user_message', 'confirm_url', 'connect_at', 'item_ver', 'include_later', 'valid_at', 'valid_from', 'valid_to', 'insufficient_scope', 'server_auth'])
  const root = resolve(import.meta.dirname, '..')
  const texts = [skillText(), ...['README.md', 'README.zh-CN.md'].map((f) => readFileSync(join(root, f), 'utf8'))].join('\n')
  for (const [, name] of texts.matchAll(/`([a-z]+(?:_[a-z]+)+)(?:\(\))?`/g)) {
    if (!notTools.has(name)) assert.ok(TOOLS.includes(name), `${name} is not a saveslot 0.5 tool`)
  }
  for (const [name] of texts.matchAll(/saveslot_[a-z_]+/g)) assert.equal(name, 'saveslot_today', name)
  assert.doesNotMatch(texts, /record_lookup/)
})

test('every saveslot 0.5.1 tool is named in a skill, or listed with the reason it need not be', () => {
  const text = skillText()
  for (const tool of TOOLS) {
    const reason = NOT_IN_SKILLS[tool]
    assert.ok(text.includes(`\`${tool}\``) || (typeof reason === 'string' && reason.length > 0), tool)
  }
  for (const tool of Object.keys(NOT_IN_SKILLS)) assert.ok(TOOLS.includes(tool), `${tool} in NOT_IN_SKILLS is not a tool`)
})

test('the skill covers history, sources, pending items, structure changes, upserts and data sources', () => {
  const text = readFileSync(join(connector, 'skills/saveslot/SKILL.md'), 'utf8')
  for (const heading of ['## 历史和来源', '## 待处理事项', '## 修改表结构', '## 数据源']) assert.ok(text.includes(`\n${heading}\n`), heading)
  // Three kinds of delete: revoke a wrong record, undo a change, forget words after a preview.
  assert.match(text, /`record_undo` 撤销/)
  assert.match(text, /用户同意这个范围后再用 `deletion_apply` 执行/)
  // R3 and R8 for pending items, R4, and R2's device line.
  assert.match(text, /`confirm_url` 给用户自己去确认/)
  assert.match(text, /先告诉用户现在的值和是谁改的/)
  assert.match(text, /每次活动或每天记一条汇总/)
  assert.match(text, /`slot_definition` 读出这个 slot 的完整结构文档/)
  assert.match(text, /用户自己说的话用 `record_write` 记/)
  assert.match(text, /`connect_at`/)
  assert.match(text, /"refresh": true/)
  assert.match(text, /不往里写/)
  assert.match(text, /My agents/)
  assert.doesNotMatch(text, /连接 AI Agent/)
})

test('the connector asks for the four record permissions, and not for Artifacts yet', () => {
  const meta = JSON.parse(readFileSync(join(connector, 'connector-meta.json'), 'utf8'))
  assert.equal(meta.server_auth.data.mcp_oauth.scopes, 'saveslot.read saveslot.write saveslot.schema saveslot.delete')
  const root = resolve(import.meta.dirname, '..')
  for (const file of ['README.md', 'README.zh-CN.md', 'connector/skills/saveslot/SKILL.md']) {
    const text = readFileSync(join(root, file), 'utf8')
    assert.match(text, /saveslot\.delete/, file)
    assert.match(text, /My agents/, file)
    assert.doesNotMatch(text, /saveslot\.artifact|不申请删除权限|does not ask for the permission to delete/, file)
  }
})

const cases = [
  ['a source that is not kebab-case', (c) => c.json('connector-meta.json', (m) => (m.source = 'Save_Slot')), /source is not kebab-case/],
  ['a description that is too long', (c) => c.json('connector-meta.json', (m) => (m.description_zh = '长'.repeat(101))), /description_zh is 101 characters/],
  ['one example only', (c) => c.json('connector-meta.json', (m) => (m.examples_en = ['one'])), /examples_en has 1 examples/],
  ['no minimum version', (c) => c.json('connector-meta.json', (m) => delete m.minWorkbuddyVersion), /minWorkbuddyVersion is required/],
  ['a minimum version before server_auth', (c) => c.json('connector-meta.json', (m) => (m.minWorkbuddyVersion = '4.23.0')), /before 4\.24\.0/],
  ['a client ID in server_auth', (c) => c.json('connector-meta.json', (m) => (m.server_auth.data.mcp_oauth.client_id = 'x')), /client_id is not a field the developer fills in/],
  ['a scope the server does not have', (c) => c.json('connector-meta.json', (m) => (m.server_auth.data.mcp_oauth.scopes = 'saveslot.read offline_access')), /scopes is not/],
  ['a resource address that is not https', (c) => c.json('connector-meta.json', (m) => (m.server_auth.data.mcp_oauth.server_url = 'http://api.saveslot.ai/mcp')), /server_url is not an https URL/],
  ['two servers', (c) => c.json('mcp.json', (m) => (m.mcpServers.other = { type: 'sse', url: 'https://example.com/sse' })), /exactly one is taken/],
  ['a server key that is not the source', (c) => c.json('mcp.json', (m) => (m.mcpServers = { other: m.mcpServers.saveslot })), /is not the connector's source/],
  ['an address that differs from the resource', (c) => c.json('mcp.json', (m) => (m.mcpServers.saveslot.url = 'https://api.saveslot.ai/other')), /differs from server_auth's server_url/],
  ['a token in the headers', (c) => c.json('mcp.json', (m) => (m.mcpServers.saveslot.headers = { Authorization: 'Bearer abcdefghijklmnopqrstuvwxyz012345' })), /holds what looks like a credential/],
  ['no icon', (c) => rmSync(join(c.dir, 'icon.svg')), /icon: 0 of/],
  ['a skill without front matter', (c) => c.text('skills/saveslot/SKILL.md', (t) => t.replace(/^---\n[\s\S]*?\n---\n/, '')), /no YAML front matter/],
  ['a skill missing a tool', (c) => c.text('skills/saveslot/SKILL.md', (t) => t.replace('### record_sql ', '### sql ')), /no section for the tool record_sql/],
  ['a file that does not belong', (c) => writeFileSync(join(c.dir, 'notes.txt'), 'x'), /notes\.txt: not a file of a connector package/],
]

for (const [name, change, expected] of cases) {
  test(`refused: ${name}`, () => {
    const problems = problemsAfter(change)
    assert.ok(problems.some((p) => expected.test(p)), `expected ${expected} among:\n${problems.join('\n')}`)
  })
}

test('the skill records nothing about a child under 14', () => {
  const text = readFileSync(join(resolve(import.meta.dirname, '..'), 'connector/skills/saveslot/SKILL.md'), 'utf8')
  assert.ok(text.includes('不满 14 周岁儿童的个人信息'), 'the under-14 rule is in the skill')
})
