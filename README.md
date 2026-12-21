# SaveSlot for WorkBuddy

[中文](README.zh-CN.md)

The [SaveSlot](https://saveslot.ai) connector for [WorkBuddy](https://www.workbuddy.cn): the user's long-term record of spending, workouts, budgets, progress and anything else they track, shared by every agent they use, each value with its sources and history.

This repository holds the connector package that is submitted to the WorkBuddy open platform, and the checks that keep it within the platform's rules. The connector is published by 北京维塔流动科技有限公司, which runs SaveSlot in mainland China. It is not made or endorsed by Tencent.

## What the connector does

Once a user adds it in WorkBuddy and signs in to SaveSlot, WorkBuddy can:

- answer from the user's own records ("how much did I spend on food this month?");
- record what the user says that fits one of their tables ("lunch was 38 yuan, record it"), and say what it recorded;
- correct or revoke a record, or undo a change, with the earlier value kept in its history;
- say how a value came to be: who changed it, what it was, which of the user's words it rests on ("who changed this expense?");
- list what waits for the user's decision (conflicts, changes awaiting confirmation) and resolve it as they decide;
- build a review or a plan on the user's records ("give me a weekly review of my training");
- set up tables for something new the user asks to track, from SaveSlot's guides, then say which tables, fields and units it made;
- bring in the apps and devices the user connected to SaveSlot as data sources (read-only linked tables), and point to the page to connect one that is not;
- when the user wants SaveSlot to forget something they said, preview what would go and delete it once they agree (it can be cancelled for 24 hours).

It does not record what the user only asks, supposes or chats about; it does not delete records in bulk, and records nothing about a child under 14. It needs saveslot 0.5 or later (`https://api.saveslot.ai/mcp` runs 0.5).

## The package

`connector/` is the package, in the layout of the [connector guide](https://open.workbuddy.cn/docs/connector):

| File | What it is |
|---|---|
| `connector-meta.json` | Name, descriptions and examples in Chinese and English, and the sign-in: OAuth held by WorkBuddy's cloud (`auth_mode: "server-side"`), with dynamic client registration (`auth_type: "mcp_oauth"`) |
| `mcp.json` | The one MCP server: `https://api.saveslot.ai/mcp`, streamable HTTP |
| `icon.svg` | The SaveSlot mark |
| `skills/saveslot/SKILL.md` | When to read, record, correct, undo and delete; history and sources; pending items; data sources; what each tool does, the sign-in and the common errors |
| `skills/start-tracking/SKILL.md` | Start a new kind of record: look for a table that fits, otherwise create a slot from SaveSlot's guides, record the first entry and say what was set up |
| `skills/progress-review/SKILL.md` | A review or plan built on the user's records, with the period's figures and the comparison; it only reads |

### Sign-in and permissions

The user signs in on SaveSlot's own page in the browser; WorkBuddy never sees their password. The connector asks for four permissions: read records (`saveslot.read`, required), write records (`saveslot.write`), create slots and change their structure (`saveslot.schema`), and delete records (`saveslot.delete`, used only for a deletion the user has previewed and agreed to). The user can untick any but reading when signing in, and can see and revoke the connection on the My agents page at https://app.saveslot.ai.

## Example prompts

- "How much did I spend on food this month, and how does that compare with last month?"
- "Lunch was 38 yuan, record it."
- "Yesterday's taxi fare was recorded wrongly, it was 46 yuan."
- "Give me a weekly review of my training."
- "I want to start tracking my runs."
- "Which data sources have I connected, and when did each last sync?"

## What you need

A SaveSlot account. Signing up is free, on the sign-in page that opens when the connector first connects, or at https://app.saveslot.ai.

## Privacy, terms and support

The connector is for users in mainland China, so it links SaveSlot's Chinese policies:

- Privacy policy: https://saveslot.ai/cn/privacy/
- Terms of service: https://saveslot.ai/cn/terms/
- Support: support@saveslot.ai

## Develop

Node.js 24 (`.nvmrc`); no dependencies to install.

```sh
npm run check        # unit tests, the package against the platform's rules, and the archive
npm run check:live   # the live authorization server against what WorkBuddy's cloud needs
npm run pack         # dist/saveslot-workbuddy-plugin-<version>.zip
```

- `npm run check` is what CI runs. The rules are in `scripts/connector-rules.mjs`, each from the connector guide: required fields, advised lengths, one MCP server whose key is the `source`, the minimum WorkBuddy version for `server_auth`, a skill section for every tool, and no credentials anywhere.
- `npm run check:live` needs the network and is not part of CI. It reads the two OAuth metadata documents, checks PKCE with S256 and the 401 challenge, and registers a client under each name WorkBuddy uses (`WorkBuddy Connector`, `CodeBuddy`) with a callback on each host of the guide's allow list, sub-domains of several levels included. Registering stores nothing on the server.
- The archive holds the files of `connector/` at its root.

### Changing the package

- Raise `version` in `connector/connector-meta.json`, `connector/skills/saveslot/SKILL.md` and `package.json` together, and add a line to `CHANGELOG.md`. The platform reviews every update again.
- When the SaveSlot server gains or loses a tool, update the skill and `TOOLS` in `scripts/connector-rules.mjs` together. The tests check that every tool a skill names is in `TOOLS`, and that every tool in `TOOLS` is named in a skill or listed in `NOT_IN_SKILLS` with the reason.
- The skill says when the connector fits and leaves the choice to the model: it lists concrete situations, and has no wording that presses the model to call it or that speaks of other tools.

### Contributing

Commits are [Conventional Commits](https://www.conventionalcommits.org), signed off (`git commit -s`), with no AI attribution. Changes reach `main` through pull requests; the pull request title becomes the commit on `main`.

## Support

support@saveslot.ai, or an issue in this repository. Security reports: please write to the same address rather than opening a public issue.

## License

[Apache-2.0](LICENSE)
