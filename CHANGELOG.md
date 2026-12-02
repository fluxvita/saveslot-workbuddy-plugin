# Changelog

## 0.1.1

- The skill revokes only records the user names one by one, after they confirm the list. Asked to delete everything, a whole table or many records, it writes nothing, says there is no bulk delete and points to https://app.saveslot.ai. Replies say what changed in the user's words, without internal identifiers.

## 0.1.0

- First version of the connector package: the SaveSlot MCP server (`https://api.saveslot.ai/mcp`) over streamable HTTP, sign-in with OAuth held by WorkBuddy's cloud (dynamic client registration), and a `saveslot` skill that says when to read and record and what each tool does.
