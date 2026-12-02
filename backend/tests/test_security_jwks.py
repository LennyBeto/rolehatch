import httpx

from app.core import security


def test_jwks_failure_is_not_retried_immediately(monkeypatch):
    calls = 0

    def fail_request(*_, **__):
        nonlocal calls
        calls += 1
        raise httpx.ReadTimeout("timed out")

    monkeypatch.setattr(security.httpx, "get", fail_request)
    monkeypatch.setattr(security.time, "monotonic", lambda: 1000.0)
    monkeypatch.setitem(security._jwks_cache, "keys", [])
    monkeypatch.setitem(security._jwks_cache, "fetched_at", 0.0)
    monkeypatch.setitem(security._jwks_cache, "retry_after", 0.0)

    assert security._get_jwks() == []
    assert security._get_jwks(force=True) == []
    assert calls == 1


def test_jwks_stale_keys_are_kept_when_refresh_fails(monkeypatch):
    cached_keys = [{"kid": "cached"}]

    def fail_request(*_, **__):
        raise httpx.ReadTimeout("timed out")

    monkeypatch.setattr(security.httpx, "get", fail_request)
    monkeypatch.setattr(security.time, "monotonic", lambda: 1000.0)
    monkeypatch.setitem(security._jwks_cache, "keys", cached_keys)
    monkeypatch.setitem(security._jwks_cache, "fetched_at", 0.0)
    monkeypatch.setitem(security._jwks_cache, "retry_after", 0.0)

    assert security._get_jwks() == cached_keys
