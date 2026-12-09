# Run the link check on a schedule

Read this when the user asks to set the link check up as a scheduled task ("링크 점검을 예약 작업으로 돌려줘", "매일 링크 점검해줘"), not for a check.

## What the task must be

- **On the computer whose browser the user works in.** The check reads Coupang product pages from a tab of that browser; Coupang refuses the same pages from a server. A cloud routine cannot reach the browser, so do not offer one.
- **Once a day** unless the user names another interval: `0 9 * * *` (ask for the hour if they did not say; pick one when the computer is usually on). A sold out product is replaced only when it is still sold out at the next daily check (20 hours or more after it was first seen), so running more often does not replace it sooner; it only notices an ended product sooner.
- **An empty folder of its own** (for example `~/affirun-link-check`). A project folder puts that project's instructions into every call of every run.
- **A mid-size model** (Sonnet). Most runs find nothing to replace and are a handful of calls. Choosing a replacement means comparing product pictures, so do not go below it.
- **A permission mode that does not stop to ask.** A prompt nobody answers stalls the run. Either pick a mode that does not ask for the tools this skill uses, or add allow rules for them in `~/.claude/settings.json`: the affirun MCP tools, the browser tools, and `curl` in the shell.

## The prompt

```
어피런 링크 점검을 해 줘. link-check 스킬을 불러 그대로 따른다.
아무것도 묻지 말고 끝까지 진행한 뒤 결과만 짧게 답한다.
```

## Claude desktop app

1. Make the empty folder first if it does not exist.
2. Tell the user in one line what the task will do before creating it: once a day it reads their link pages, replaces dead Coupang links by itself, and leaves a notice in the app. Create it once they agree: with the scheduled task tool when this session has one, otherwise tell them to open Scheduled and make a new task with the prompt above.
3. The folder, the model and the permission mode are set in the task's form. When the tool that created the task could not set them, tell the user to open the task, press Edit, and set: Folder to the empty folder, Model to Sonnet, Permission mode to one that does not ask.
4. Say what the schedule does not do: tasks run only while the app is open and the computer is awake with the browser running; a missed run is not made up, the next one simply checks everything again.

## Claude Code in a terminal

`/loop 24h` followed by the prompt above, in a session started in the empty folder and left running. It lives with that session.

## The first run

Run the task once while the user watches (Run now). Whatever it asks permission for (the Coupang site in the browser, the affirun tools), they approve for the task, so later runs do not stall. The first check has no history: a product that is already sold out starts its wait now and is replaced at the next daily check if it is still sold out, and only ended products and options are replaced in that run. It worked when the reply lists how many links were checked and the app's bell shows a "링크 점검" notice if anything was dead.

## What the user should know

- Replacing needs their Coupang Partners API keys in Affirun (설정의 쿠팡 파트너스 연동). Without them the check still reports dead links and replaces nothing.
- Only links that hold a Coupang product address are checked. Links to other shops, and Coupang short links pasted as they are, are counted as not checked.
- A link replaced with a similar product (not the same one) is marked so in the notice. The previous address is kept on record.
