# SaveSlot for WorkBuddy

[中文](README.zh-CN.md)

The [SaveSlot](https://saveslot.ai) connector for [WorkBuddy](https://www.workbuddy.cn): the user's long-term record of spending, workouts, budgets, progress and anything else they track, shared by every agent they use, each value with its sources and history.

This repository holds the connector package that is submitted to the WorkBuddy open platform, and the checks that keep it within the platform's rules. The connector is published by 北京维塔流动科技有限公司, which runs SaveSlot in mainland China. It is not made or endorsed by Tencent.

## What the connector does

Once a user adds it in WorkBuddy and signs in to SaveSlot, WorkBuddy can:

- answer from the user's own records ("how much did I spend on food this month?");
- record what the user says they want kept ("lunch was 38 yuan, record it"), and say what it recorded;
- correct or undo a record, with the earlier value kept in its history;
- build a review or a plan on the user's records ("give me a weekly review of my training");
- set up tables for something new the user wants to track, after showing them the draft.

It does not record what the user only asks, supposes or chats about, and it cannot delete data.

## The package

`connector/` is the package, in the layout of the [connector guide](https://open.workbuddy.cn/docs/connector):

| File | What it is |
|---|---|
| `connector-meta.json` | Name, descriptions and examples in Chinese and English, and the sign-in: OAuth held by WorkBuddy's cloud (`auth_mode: "server-side"`), with dynamic client registration (`auth_type: "mcp_oauth"`) |
| `mcp.json` | The one MCP server: `https://api.saveslot.ai/mcp`, streamable HTTP |
| `icon.svg` | The SaveSlot mark |
| `skills/saveslot/SKILL.md` | When to read and record, what each tool does, the sign-in and the common errors |
| `skills/start-tracking/SKILL.md` | Start a new kind of record: look for a table that fits, draft the tables and fields, create them once the user agrees |
| `skills/progress-review/SKILL.md` | A review or plan built on the user's records, with the period's figures and the comparison; it only reads |

### Sign-in and permissions

The user signs in on SaveSlot's own page in the browser; WorkBuddy never sees their password. The connector asks for three permissions: read records (`saveslot.read`), record and change them (`saveslot.write`), and create or change tables (`saveslot.schema`). It does not ask for the permission to delete. The user can untick any of them when signing in, and can see and revoke the connection on the Agents page at https://app.saveslot.ai.

## Example prompts

- "How much did I spend on food this month, and how does that compare with last month?"
- "Lunch was 38 yuan, record it."
- "Yesterday's taxi fare was recorded wrongly, it was 46 yuan."
- "Give me a weekly review of my training."
- "I want to start tracking my runs."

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
- When the SaveSlot server gains or loses a tool, update the skill and `TOOLS` in `scripts/connector-rules.mjs` together.
- The skill says when the connector fits and leaves the choice to the model: it lists concrete situations, and has no wording that presses the model to call it or that speaks of other tools.

### Contributing

Commits are [Conventional Commits](https://www.conventionalcommits.org), signed off (`git commit -s`), with no AI attribution. Changes reach `main` through pull requests; the pull request title becomes the commit on `main`.

## Support

support@saveslot.ai, or an issue in this repository. Security reports: please write to the same address rather than opening a public issue.

## License

[Apache-2.0](LICENSE)
