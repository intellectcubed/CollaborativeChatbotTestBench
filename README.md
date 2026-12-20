# chatbot-driver

A web tool that drives the EMS scheduling chatbot through the replay tool.

- **Batches:** run a set of messages in order, one at a time, and watch each trace finish. Save a batch as a
  file and rerun it later.
- **Agent:** configure and run a model that plays squad members to test the chatbot (see
  `../CollaborativeAIChatbot/docs/design/scenario_agent.md`).

The driver only talks to the replay tool's HTTP API and, for the agent's setup steps, to the **test** calendar.
It never talks to the production calendar or to GroupMe.

## Layout

    src/driver/api/       client for the replay tool
    src/driver/batches/   batch files: load, save, run
    src/driver/agent/     agent configuration and runs
    src/driver/web/       the web page and its server
    batches/              saved batches (pseudonyms only, safe to commit)
    scenarios/            agent scenario files
    runs/                 run output: transcripts and reports (not committed)
    tests/

## Setup (to be completed)

    cp .env.example .env
    python -m venv .venv && . .venv/bin/activate && pip install -e ".[dev]"

## Model for a run

The **Run** panel on the Batch tab has a model box. Leave it blank and each call uses the model in the chatbot's
`config/llm.toml`, as before. Fill it in (source, model, effort) and every call that every message in the run makes
uses that model, with no escalation. The choice is for that run only: it is not saved, and it never changes
`config/llm.toml`. The replay tool refuses a model it cannot use, and the chatbot ignores the choice for live messages.

## Admin questions (the admin feature)

The chatbot can ask a human admin to choose the right action when a message is unclear. When the chatbot's
`clarify_with` setting is `admin`, an unclear message produces a question with numbered options, and the admin
replies with the number. The chatbot applies the chosen calendar change after checking the calendar again.
The chatbot never writes to the squad chat in this mode.

A batch run can handle these questions in one of two ways. Choose the mode in the **Run** panel on the Batch tab.

### Regression runs

Choose **Regression: record and continue**. When a message raises a question, the line is marked done
(`admin: question recorded`), the question is kept in the replay tool, and the batch moves on at once. Nothing
waits for an answer, so the run stays fast and repeatable. Use this for unattended runs and for checking that
the right questions and options come up.

### Human-in-the-loop runs

Choose **Human: wait for the admin's answer**, and set how many minutes to wait (10 by default). When a message
raises a question, the line shows `waiting for the admin's answer`, and the batch pauses on that line. Answer the
question on the **Admin** tab of this workbench (choose the question, the option number, and an optional note,
then press Send answer). The line then shows the answer it received, and the batch carries on.

- If no answer comes within the wait time, the line is marked **timeout** and the batch carries on.
- Pressing **Stop** during the wait marks the line as skipped.
- The note is recorded for reference. Only the option number is acted on.

### Where to see them

| Where | What it shows |
|---|---|
| Batch tab, Run panel | The admin mode and, for human runs, the wait time |
| Batch tab, each line | `admin: question recorded`, or the answer received, with the reference code |
| Admin tab (this workbench) | Every question raised by test messages, its options, its outcome, and the answers sent |
| Replay tool, Admin tab (`http://localhost:8001`) | The chatbot's own view of the same questions and replies |

### What stays in the test system

Questions and answers from test messages stay in the test system. A test question is written to the replay
tool's outbox and is never posted to the real admin group. An answer on the Admin tab reaches the chatbot as a
test reply, so its result is also kept in the test system. The real admin group only receives messages from
real GroupMe traffic.
