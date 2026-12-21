# SaveSlot 的 WorkBuddy 连接器

[English](README.md)

[WorkBuddy](https://www.workbuddy.cn) 的 [SaveSlot](https://saveslot.ai) 连接器。SaveSlot 是用户长期保存的记录：开销、训练、预算、进度，以及其他一切想跟踪的事。用户接入的各个 Agent 读写同一份数据，每个值都带来源和修改历史。

这个仓库放的是提交到 WorkBuddy 开放平台的连接器包，以及保证它符合平台规范的检查。连接器由在中国大陆运营 SaveSlot 的北京维塔流动科技有限公司发布，不是腾讯出品，也没有腾讯的背书。

## 连接器能做什么

用户在 WorkBuddy 里添加并登录 SaveSlot 之后，WorkBuddy 可以：

- 按用户自己的记录回答（「我这个月吃饭一共花了多少钱？」）；
- 记下用户说的、属于已有表的内容（「午饭 38 块，记一下」），并说明记了什么；
- 更正、撤销一条记录，或撤销某次修改，原来的值保留在历史里；
- 说明一个值是怎么来的：谁改的、之前是多少、依据是用户哪句话（「这笔开销是谁改的？」）；
- 列出等用户决定的事项（冲突、等待确认的修改），按用户的决定处理；
- 按用户的记录做回顾或计划（「给我做个这周训练的回顾」）；
- 用户要开始记新的事时，参考 SaveSlot 的官方指南直接建好表，再说明建了哪些表、字段和单位；
- 把用户已经连接到 SaveSlot 的应用和设备作为数据源接进来（只读的关联表），没连接的给出连接页面；
- 用户要忘掉自己说过的某些话时，先预览会删掉什么，用户同意后再删（24 小时内可以取消）。

用户只是在问、在假设、在闲聊时，它不会写入；它不批量删除记录，也不记录不满 14 周岁儿童的个人信息。需要 SaveSlot 0.5 或更新的版本（`https://api.saveslot.ai/mcp` 已是 0.5）。

## 连接器包

`connector/` 就是连接器包，目录结构照[连接器开发文档](https://open.workbuddy.cn/docs/connector)：

| 文件 | 内容 |
|---|---|
| `connector-meta.json` | 中英文名称、描述和示例，以及授权方式：由 WorkBuddy 云端托管的 OAuth（`auth_mode: "server-side"`），动态注册客户端（`auth_type: "mcp_oauth"`） |
| `mcp.json` | 唯一的 MCP 服务：`https://api.saveslot.ai/mcp`，streamable HTTP |
| `icon.svg` | SaveSlot 的图标 |
| `skills/saveslot/SKILL.md` | 什么时候读、记、更正、撤销和删除，历史和来源，待处理事项，数据源，每个工具做什么，授权和常见错误 |
| `skills/start-tracking/SKILL.md` | 开始记一类新的事：先找放得下的表，放不下就参考官方指南建好 slot，记下第一条，再说明建了什么 |
| `skills/progress-review/SKILL.md` | 按用户的记录做回顾或计划，给出这个时间段的数字和对比；只读不写 |

### 授权和权限

用户在浏览器里 SaveSlot 自己的页面上登录，WorkBuddy 不接触用户的密码。连接器申请四项权限：读取记录（`saveslot.read`，必需）、写入记录（`saveslot.write`）、新建 slot 和修改结构（`saveslot.schema`）、删除记录（`saveslot.delete`，只用于用户看过预览并同意的删除）。登录时用户可以去掉读取以外的任何一项，也可以在 https://app.saveslot.ai 的「My agents」页查看和撤销这个连接。

## 示例提问

- 「我这个月吃饭一共花了多少钱？比上个月多还是少？」
- 「午饭 38 块，记一下。」
- 「昨天那笔打车记错了，应该是 46 块。」
- 「给我做个这周训练的回顾。」
- 「我想开始记跑步。」
- 「我连接了哪些数据源？上次同步是什么时候？」

## 需要什么账号

一个 SaveSlot 账号。第一次连接时打开的登录页上可以免费注册，也可以在 https://app.saveslot.ai 注册。

## 隐私、协议和支持

- 隐私政策：https://saveslot.ai/cn/privacy/
- 用户协议：https://saveslot.ai/cn/terms/
- 支持：support@saveslot.ai

## 开发

Node.js 24（见 `.nvmrc`），没有需要安装的依赖。

```sh
npm run check        # 单元测试、按平台规范检查连接器包、打出压缩包
npm run check:live   # 检查线上授权服务是否满足 WorkBuddy 云端的要求
npm run pack         # dist/saveslot-workbuddy-plugin-<版本>.zip
```

- CI 跑的是 `npm run check`。规则在 `scripts/connector-rules.mjs`，每一条都出自连接器开发文档：必填字段、建议长度、只有一个 MCP 服务且键名等于 `source`、用到 `server_auth` 时的最低 WorkBuddy 版本、技能里每个工具都有一节、任何文件里都没有凭证。
- `npm run check:live` 要联网，不在 CI 里。它读取两份 OAuth 元数据，检查 PKCE（S256）和 401 响应，并用 WorkBuddy 的两个客户端名称（`WorkBuddy Connector`、`CodeBuddy`）和文档白名单里的每个回调域名（含多级子域名）各注册一次客户端。注册不会在服务器上留下任何记录。
- 压缩包里，`connector/` 下的文件直接放在根目录。

### 修改连接器包

- `connector/connector-meta.json`、`connector/skills/saveslot/SKILL.md` 和 `package.json` 里的版本号一起改，并在 `CHANGELOG.md` 加一行。每次更新平台都要重新审核。
- SaveSlot 服务增减工具时，技能和 `scripts/connector-rules.mjs` 里的 `TOOLS` 一起改。测试会检查技能里写到的每个工具都在 `TOOLS` 里，`TOOLS` 里的每个工具都在技能里出现，或在 `NOT_IN_SKILLS` 里写明不需要的原因。
- 技能只说明连接器适合什么情况，用不用由模型决定：列出具体场景，不写催促模型调用的话，也不提别的工具。

### 参与贡献

提交信息用 [Conventional Commits](https://www.conventionalcommits.org)，带签署（`git commit -s`），不加 AI 署名。改动通过 pull request 进入 `main`，pull request 的标题就是合进 `main` 的提交标题。

## 支持

support@saveslot.ai，或在这个仓库提 issue。安全问题请发到同一个邮箱，不要公开提 issue。

## 许可证

[Apache-2.0](LICENSE)
