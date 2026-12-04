"""Admin questions in a batch run: regression runs record the question and move on; human runs wait for the answer."""

import pytest

from driver.api.replay import ReplayError
from driver.batches.files import parse
from driver.batches.runner import Runner

HEADER = '{"kind": "batch", "name": "admin", "description": "two messages"}'
A = '{"id": "a", "created_at": "2026-03-14T13:00:00-04:00", "member": "Member-7", "text": "34 is short tonight"}'
B = '{"id": "b", "created_at": "2026-03-15T09:30:00", "member": "Member-8", "text": "54 is short Sunday"}'
MEMBERS = {"Member-7": {"sender_id": "111", "name": "Pat Example", "squad": "34"},
           "Member-8": {"sender_id": "222", "name": "Sam Example", "squad": "54"}}
QUESTION = {"kind": "admin_question", "text": "Ref ABC1. Unclear message from Member-7 (squad 34): \"short\"", "channel": "replay"}


class AdminClient:
    """A stand-in for the replay tool whose chatbot asks the admin a question on every message."""

    def __init__(self, answers=None, outbox=None):
        self.answers = list(answers or [])  # statuses the admin view returns for the question, one per poll
        self.outbox_rows = [QUESTION] if outbox is None else outbox
        self.sent, self._n, self.admin_polls = [], 0, 0

    def members(self):
        return [{"member": k, **v} for k, v in MEMBERS.items()]

    def send(self, sender_id, text, sent_at, live_calendar):
        self.sent.append(text)
        self._n += 1
        return {"status": "enqueued", "trace_id": f"t{self._n}"}

    def trace(self, trace_id):
        return {"status": "done", "steps": []}

    def outbox(self, trace_id):
        return list(self.outbox_rows)

    def admin_questions(self):
        self.admin_polls += 1
        status = self.answers.pop(0) if len(self.answers) > 1 else (self.answers[0] if self.answers else "open")
        return {"questions": [{"ref": "ABC1", "status": status, "chosen": 2 if status == "applied" else None}],
                "replies": []}


def runner(client, timeout_s=5):
    return Runner(client, parse("\n".join([HEADER, A, B])), MEMBERS, poll_s=0.001, timeout_s=timeout_s)


def test_regression_records_the_question_and_moves_on_without_waiting():
    client = AdminClient()
    r = runner(client)
    r.start("all", admin_mode="regression")
    r.wait_idle()
    assert [ln.status for ln in r.lines] == ["done", "done"]
    assert r.lines[0].admin == {"ref": "ABC1", "mode": "regression", "result": "asked", "chosen": None}
    assert client.admin_polls == 0  # nothing waited for the admin


def test_human_waits_for_the_answer_and_records_it():
    client = AdminClient(answers=["open", "open", "applied"])
    r = runner(client)
    r.start("all", admin_mode="human", admin_wait_min=0.5)
    r.wait_idle()
    first = r.lines[0]
    assert first.status == "done"
    assert first.admin["result"] == "applied" and first.admin["chosen"] == 2
    assert client.admin_polls >= 3


def test_human_times_out_when_the_admin_does_not_answer():
    client = AdminClient(answers=["open"])
    r = runner(client)
    r.start("all", admin_mode="human", admin_wait_min=0.01)  # about half a second
    r.wait_idle()
    first = r.lines[0]
    assert first.status == "timeout"
    assert first.admin["result"] == "timeout"
    assert "admin did not answer" in (first.error or "")


def test_no_question_means_no_admin_handling():
    client = AdminClient(outbox=[{"kind": "result", "text": "done", "channel": "replay"}])
    r = runner(client)
    r.start("all", admin_mode="human")
    r.wait_idle()
    assert r.lines[0].status == "done" and r.lines[0].admin is None and client.admin_polls == 0


def test_an_unknown_admin_mode_is_refused():
    r = runner(AdminClient())
    with pytest.raises(RuntimeError, match="admin mode must be one of"):
        r.start("all", admin_mode="sometimes")
