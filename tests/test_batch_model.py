"""A batch run can use one model for every message in it. Blank means the models in config/llm.toml."""

import time

from fastapi.testclient import TestClient

from driver.web.app import create_app
from tests.test_batches import MEMBERS, FakeClient, HEADER, A, B, runner_for


class RecordingClient(FakeClient):
    def send(self, sender_id, text, sent_at, live_calendar, **kwargs):
        self.sent_kwargs = getattr(self, "sent_kwargs", []) + [kwargs]
        return super().send(sender_id, text, sent_at, live_calendar)


def wait_done(runner):
    for _ in range(2000):
        if runner.state == "idle":
            return
        time.sleep(0.001)
    raise AssertionError("run did not finish")


def test_a_run_without_a_model_sends_nothing_extra():
    client = RecordingClient()
    runner = runner_for("\n".join([HEADER, A, B]), client=client)
    runner.start("all", live=False)
    wait_done(runner)
    assert client.sent_kwargs == [{}, {}]


def test_a_run_with_a_model_sends_it_with_every_message():
    client = RecordingClient()
    runner = runner_for("\n".join([HEADER, A, B]), client=client)
    override = {"source": "openrouter", "model": "vendor/m", "effort": "low"}
    runner.start("all", live=False, llm_override=override)
    wait_done(runner)
    assert client.sent_kwargs == [{"llm_override": override}, {"llm_override": override}]


def test_the_web_run_passes_the_model_to_the_runner():
    client = RecordingClient()
    app = TestClient(create_app(client=client, poll_s=0.001, timeout_s=5.0))
    assert app.post("/api/batch/open", json={"name": "march", "content": "\n".join([HEADER, A])}).status_code == 200
    r = app.post("/api/batch/run", json={"mode": "all", "llm_source": "openrouter", "llm_model": " vendor/m ", "llm_effort": "low"})
    assert r.status_code == 200
    for _ in range(2000):  # the run is in a thread: wait for its one message
        if getattr(client, "sent_kwargs", []):
            break
        time.sleep(0.001)
    assert client.sent_kwargs == [{"llm_override": {"source": "openrouter", "model": "vendor/m", "effort": "low"}}]


def test_a_bad_source_is_refused_before_a_run_starts():
    client = FakeClient()
    app = TestClient(create_app(client=client, poll_s=0.001, timeout_s=5.0))
    r = app.post("/api/batch/run", json={"mode": "all", "llm_source": "nope", "llm_model": "m"})
    assert r.status_code == 422
