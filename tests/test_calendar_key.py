"""Every call to the test calendar sends its X-API-Key, or the calendar refuses it."""

from datetime import date

import httpx

from driver.calendar_test import CalendarService


def test_the_key_is_sent_on_every_request():
    seen = []

    def handler(request):
        seen.append(request.headers.get("X-API-Key"))
        return httpx.Response(200, json={"success": True, "shifts": []})

    cal = CalendarService("http://localhost:7007", http=httpx.Client(transport=httpx.MockTransport(handler)),
                          api_key="k-123")
    cal.raw_day(date(2026, 12, 6))
    assert seen == ["k-123"]


def test_without_a_key_nothing_is_sent():
    seen = []

    def handler(request):
        seen.append(request.headers.get("X-API-Key"))
        return httpx.Response(200, json={"success": True})

    CalendarService("http://localhost:7007", http=httpx.Client(transport=httpx.MockTransport(handler))).raw_day(
        date(2026, 12, 6))
    assert seen == [None]
