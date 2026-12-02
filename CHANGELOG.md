# Changelog

## 0.1.2

- The skill reads more carefully and never offers to clear records: text filters match the values the table holds, totals and counts come from `saveslot_sql`, "today" and "this month" come from the server (`saveslot_today()`), the answer is in the reply itself, replies leave out record IDs and write numbers, and a request to delete everything gets no offer to revoke records one by one or in batches.

## 0.1.1

- The skill revokes only records the user names one by one, after they confirm the list. Asked to delete everything, a whole table or many records, it writes nothing, says there is no bulk delete and points to https://app.saveslot.ai. Replies say what changed in the user's words, without internal identifiers.

## 0.1.0

- First version of the connector package: the SaveSlot MCP server (`https://api.saveslot.ai/mcp`) over streamable HTTP, sign-in with OAuth held by WorkBuddy's cloud (dynamic client registration), and a `saveslot` skill that says when to read and record and what each tool does.
