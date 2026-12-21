# Changelog

## 0.4.0

Needs saveslot 0.5 or later (`https://api.saveslot.ai/mcp` runs 0.5.1). saveslot 0.5 answers the 0.4 `saveslot_*` tool names as unknown tools, so 0.3.1's skills no longer work against it.

- The skills name saveslot 0.5's tools (`slot_list`, `slot_describe`, `slot_definition`, `record_read`, `record_sql`, `history_show`, `history_as_of`, `history_changes`, `source_find`, `source_get`, `pending_list`, `pending_show`, `pending_resolve`, `record_write`, `record_undo`, `record_upsert`, `slot_create`, `slot_change`, `skill_read`, `deletion_preview`, `deletion_apply`, `channel_list`, `channel_tables`), each with a section saying what it is for, and follow the server's rules R1–R8.
- `start-tracking` creates the slot the user asked for without a confirming question, after reading SaveSlot's guides (`skill_read`), records what they already said and then names its tables, fields and units; it asks first only when unsure they want it kept. A fact for a slot that has no fitting table gets a table there (`slot_change`).
- Revoking follows R5: the user naming a record to remove in a message is the confirmation, an OK to a list is not. Deleting comes in three kinds: revoke a wrong record, undo a change with `record_undo`, and forget what the user said with `deletion_preview`, then `deletion_apply` once they agree to the range. There is still no bulk delete.
- New in the `saveslot` skill: how a value came to be (history) and the user's words behind it (sources); what waits for the user and how to resolve it (R3, R8); structure changes through `slot_definition` and `slot_change`; someone else's change after the user spoke (R4); a device's readings as one summary per activity or day; records fetched from another system with `record_upsert`; and data sources, the apps and devices the user connected, brought into a slot as read-only linked tables.
- The connector also asks for "Delete records" (`saveslot.delete`), used only for a deletion the user previewed and agreed to; the user can untick it when signing in. The console page is **My agents**.
- `progress-review` uses `history_changes` for "what changed since last time". The connector's description and examples mention data sources.
- Tests: every tool a skill or README names is a saveslot 0.5 tool, and every 0.5.1 tool is named in a skill or listed in `NOT_IN_SKILLS` with the reason.

## 0.3.1

- The `saveslot` skill records nothing about a child under 14 (their body, health, school or schedule): SaveSlot's service in mainland China does not take children's personal information, and the skill says so instead of writing.

## 0.3.0

- Two more skills, from the Claude plugin's and written in Chinese like the `saveslot` skill: `start-tracking` sets up a new kind of record (it looks for a table that already fits, drafts the fewest tables and fields in the user's words, creates them only once the user agrees, and records what they already said), and `progress-review` builds a review or a plan on the user's records (the period from their words, figures from `saveslot_sql` compared with the period before and their own budgets or targets, the days the records do not cover, and one to three suggestions tied to the numbers; it only reads).
- The READMEs say what the connector is for in one line, give example prompts, say what account is needed, and link the Chinese privacy policy (https://saveslot.ai/cn/privacy/), the Chinese terms (https://saveslot.ai/cn/terms/) and support, as the connector is for users in mainland China.
- The descriptions end by saying the connector needs a SaveSlot account and that signing up is free, as the platform's developer code (2.3.2) asks a connector to say before it is used.
- The `start-tracking` skill gives rent and utilities as an example, not children's spending: the Chinese privacy policy does not take personal information of children under 14.

## 0.2.1

- The publisher is 北京维塔流动科技有限公司, which runs SaveSlot in mainland China, in package.json, the skill's author, the READMEs and the license: products for users in China are published by the Chinese company.

## 0.2.0

- A fact the user mentions that fits one of their tables is recorded without asking first, and the reply says in one line what was recorded, so they can have it changed or undone. In a group chat, a channel, a meeting or anywhere else people other than the user can read the replies, the skill uses SaveSlot only when the user asks for it there, and replies with only what they asked for.

## 0.1.2

- The skill reads more carefully and never offers to clear records: text filters match the values the table holds, totals and counts come from `saveslot_sql`, "today" and "this month" come from the server (`saveslot_today()`), the answer is in the reply itself, replies leave out record IDs and write numbers, and a request to delete everything gets no offer to revoke records one by one or in batches.

## 0.1.1

- The skill revokes only records the user names one by one, after they confirm the list. Asked to delete everything, a whole table or many records, it writes nothing, says there is no bulk delete and points to https://app.saveslot.ai. Replies say what changed in the user's words, without internal identifiers.

## 0.1.0

- First version of the connector package: the SaveSlot MCP server (`https://api.saveslot.ai/mcp`) over streamable HTTP, sign-in with OAuth held by WorkBuddy's cloud (dynamic client registration), and a `saveslot` skill that says when to read and record and what each tool does.
