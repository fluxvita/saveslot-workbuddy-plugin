// Checks the connector package against the platform's rules (scripts/connector-rules.mjs), and
// that its version is the one in package.json.
//
// Usage: node scripts/check-connector.mjs [<directory>]   (defaults to connector/)

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { problemsOf } from './connector-rules.mjs'

const root = resolve(import.meta.dirname, '..')
const dir = resolve(process.argv[2] ?? resolve(root, 'connector'))
const problems = problemsOf(dir)

try {
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
  const meta = JSON.parse(readFileSync(resolve(dir, 'connector-meta.json'), 'utf8'))
  if (meta.version !== pkg.version) problems.push(`connector-meta.json: version ${meta.version} differs from package.json's ${pkg.version}`)
} catch {
  // A missing or broken file is already among the problems.
}

if (problems.length > 0) {
  for (const p of problems) console.error(p)
  console.error(`\n${problems.length} problem(s) in ${dir}.`)
  process.exit(1)
}
console.log(`Connector OK: ${dir}.`)
