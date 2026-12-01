// Builds the package to submit: dist/saveslot-workbuddy-plugin-<version>.zip, the files of
// connector/ at the root of the archive. It checks the package first and refuses one with problems.
//
// Usage: node scripts/pack.mjs

import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { filesOf, problemsOf } from './connector-rules.mjs'

const root = resolve(import.meta.dirname, '..')
const dir = resolve(root, 'connector')
const problems = problemsOf(dir)
if (problems.length > 0) {
  for (const p of problems) console.error(p)
  console.error('\nNot packed: fix the problems above (npm run check:connector).')
  process.exit(1)
}

const { version } = JSON.parse(readFileSync(resolve(dir, 'connector-meta.json'), 'utf8'))
const out = resolve(root, 'dist', `saveslot-workbuddy-plugin-${version}.zip`)
mkdirSync(resolve(root, 'dist'), { recursive: true })
rmSync(out, { force: true })
// -X leaves out the extra file attributes, so the archive holds the files and nothing of the
// machine that packed them.
execFileSync('zip', ['-X', '-q', out, ...filesOf(dir)], { cwd: dir, stdio: 'inherit' })
console.log(out)
