// Checks every commit in <base>..HEAD: it carries a Developer Certificate of Origin sign-off by its
// author, and nothing attributes it to an AI tool (CONTRIBUTING.md).
//
// Usage: node scripts/check-dco.mjs [<base>]   (defaults to $BASE_SHA, then origin/main)

import { execFileSync } from 'node:child_process'

const AI_ATTRIBUTION = [
  /^Co-Authored-By:.*\b(claude|anthropic|copilot|openai|chatgpt|codex|cursor|gemini|devin|aider)\b/im,
  /^Co-Authored-By:.*noreply@(anthropic\.com|openai\.com)/im,
  /Generated (with|by) .*\b(claude|copilot|chatgpt|codex|cursor|gemini|ai)\b/i,
  /🤖/u,
]

export function problemsOf({ authorEmail, message }) {
  const problems = []
  const signoffs = [...message.matchAll(/^Signed-off-by:\s*(.+?)\s*<([^>]+)>\s*$/gm)]
  if (signoffs.length === 0) problems.push('missing Signed-off-by')
  else if (!signoffs.some((m) => m[2].toLowerCase() === authorEmail.toLowerCase())) {
    problems.push(`no Signed-off-by from the author <${authorEmail}>`)
  }
  if (AI_ATTRIBUTION.some((re) => re.test(message))) problems.push('attributes the change to an AI tool')
  return problems
}

const base = process.argv[2] ?? process.env.BASE_SHA ?? 'origin/main'
const SEP = '\u001e'
const commits = execFileSync('git', ['log', '--no-merges', `--format=%H%n%ae%n%B${SEP}`, `${base}..HEAD`], { encoding: 'utf8' })
  .split(SEP)
  .map((s) => s.replace(/^\n/, ''))
  .filter((s) => s.trim() !== '')
  .map((s) => {
    const [sha, authorEmail, ...rest] = s.split('\n')
    return { sha, authorEmail, message: rest.join('\n') }
  })

let bad = 0
for (const c of commits) {
  for (const p of problemsOf(c)) {
    bad++
    console.error(`${c.sha.slice(0, 12)} ${c.message.split('\n')[0]}: ${p}`)
  }
}
if (bad > 0) {
  console.error('\nSign off every commit with git commit -s, and leave out AI attribution.')
  process.exit(1)
}
console.log(`DCO OK: ${commits.length} commit(s) in ${base}..HEAD.`)
