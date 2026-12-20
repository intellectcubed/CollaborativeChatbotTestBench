"""Client for the replay tool's HTTP API. The contract is in docs/design/client-rules.md."""

import httpx

WORKING = {"received", "enqueued"}  # trace statuses that mean "still being processed"


def model_tokens(trace: dict) -> dict:
    """The model calls one message made, from its trace, summed over the llm steps: input and output tokens, cost and
    time. Cost is the chatbot's own `cost_usd` per call; a call with no price (cost_usd null) adds nothing and is
    counted in `unpriced`, so a total is never shown as complete when it is not. Time is the call's `latency_ms`
    (the step's `duration_ms` if the call has none): time spent waiting on the model, not the whole message."""
    steps = [s for s in trace.get("steps", []) if str(s.get("name", "")).startswith("llm:")]
    steps = [s for s in steps if "input_tokens" in (s.get("output") or {})]
    calls = [s["output"] for s in steps]
    costs = [c.get("cost_usd") for c in calls]
    ms = sum(int(c.get("latency_ms") or s.get("duration_ms") or 0) for s, c in zip(steps, calls))
    return {"input": sum(int(c["input_tokens"]) for c in calls),
            "output": sum(int(c.get("output_tokens", 0)) for c in calls), "calls": len(calls),
            "cost_usd": round(sum(float(x) for x in costs if x is not None), 6),
            "unpriced": sum(1 for x in costs if x is None), "ms": ms}


class ReplayError(Exception):
    """The replay tool refused a request, or could not be reached."""


class ReplayClient:
    def __init__(self, base_url: str, http: httpx.Client | None = None, timeout: float = 15.0):
        self.base_url = base_url.rstrip("/")
        self._http = http or httpx.Client(base_url=self.base_url, timeout=timeout)

    def _get(self, path: str):
        try:
            r = self._http.get(path)
        except httpx.HTTPError as exc:
            raise ReplayError(f"replay tool not reachable: {type(exc).__name__}") from exc
        if r.status_code >= 400:
            raise ReplayError(f"GET {path}: {r.status_code}")
        return r.json()

    def members(self) -> list[dict]:
        """Roster: sender_id, member (pseudonym), squad, name. Real names: local use only."""
        return self._get("/api/members")

    def llm_models(self) -> dict:
        """The models the replay tool offers: {"anthropic": [...], "openrouter": [...], errors...}."""
        return self._get("/api/llm-models")

    def send(self, sender_id: str, text: str, sent_at: str, live_calendar: bool,
             name: str | None = None, squad: str | None = None, llm_override: dict | None = None) -> dict:
        """Post one message. Returns {"status": ..., "trace_id": ...} at once, before the chatbot has replied.
        `name` and `squad` are sent as a chat client would know them; the replay tool reads only sender_id today and
        takes the name from its own roster."""
        body = {"sender_id": sender_id, "text": text, "sent_at": sent_at, "live_calendar": live_calendar}
        if name:
            body["name"] = name
        if squad:
            body["squad"] = squad
        if llm_override:
            body["llm_override"] = llm_override  # every model call for this message uses it (a batch run's model)
        try:
            r = self._http.post("/api/send", json=body)
        except httpx.HTTPError as exc:
            raise ReplayError(f"replay tool not reachable: {type(exc).__name__}") from exc
        if r.status_code >= 400:
            detail = r.json().get("detail", "") if r.headers.get("content-type", "").startswith("application/json") else ""
            raise ReplayError(f"send refused ({r.status_code}) {detail}".strip())
        return r.json()

    def trace(self, trace_id: str) -> dict:
        return self._get(f"/api/traces/{trace_id}")

    def outbox(self, trace_id: str) -> list[dict]:
        return self._get(f"/api/traces/{trace_id}/outbox")

    def admin_questions(self) -> dict:
        """The admin view of the chatbot: {"questions": [...], "replies": [...]}. Test questions only: a replay-origin
        question is kept in the test system and never posted to the real admin group."""
        return self._get("/api/admin")

    def admin_reply(self, ref: str, option: int, note: str = "") -> dict:
        """Answer a test question as the admin would: the chatbot takes it as a choice, marked as a test."""
        try:
            r = self._http.post("/api/admin/reply", json={"ref": ref, "option": option, "note": note})
        except httpx.HTTPError as exc:
            raise ReplayError(f"replay tool not reachable: {type(exc).__name__}") from exc
        if r.status_code >= 400:
            detail = r.json().get("detail", "") if r.headers.get("content-type", "").startswith("application/json") else ""
            raise ReplayError(f"admin reply refused ({r.status_code}) {detail}".strip())
        return r.json()
