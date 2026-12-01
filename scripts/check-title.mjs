// Checks that a pull request title is a Conventional Commit: it becomes the squash commit's
// subject on main (CONTRIBUTING.md). The same rule as the saveslot repository.
//
// Usage: node scripts/check-title.mjs [<title>]   (defaults to $PR_TITLE)

const TYPES = ['feat', 'fix', 'docs', 'test', 'build', 'ci', 'chore', 'refactor', 'perf', 'revert', 'style']
const TITLE = new RegExp(`^(?:${TYPES.join('|')})(?:\\([a-z0-9][a-z0-9-]*\\))?!?: \\S`)

const title = process.argv[2] ?? process.env.PR_TITLE
if (title === undefined) {
  console.error('No title: pass it as an argument, or set PR_TITLE.')
  process.exit(2)
}
if (title !== title.trim() || !TITLE.test(title)) {
  console.error(`The title is not a Conventional Commit: expected "type(scope)?!?: subject" with type one of ${TYPES.join(', ')}; scope in lower case.`)
  console.error(`Title: ${title}`)
  process.exit(1)
}
console.log('Title OK.')
