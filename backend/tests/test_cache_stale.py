import json

import pytest
from fastapi import HTTPException
from sqlalchemy.exc import SQLAlchemyError

from app.core import cache
from app.api.routes import companies, jobs
from app.models.job import Company


class FakeRedis:
    def __init__(self):
        self.values = {}

    def get(self, key):
        return self.values.get(key)

    def set(self, key, value, ex=None):
        self.values[key] = value


def test_stale_response_is_stored_separately_from_live_cache(monkeypatch):
    fake_redis = FakeRedis()
    monkeypatch.setattr(cache, "redis", fake_redis)
    response = {"total_jobs": 12, "total_companies": 3}

    cache.set_cached_with_stale("stats:global", response, ttl_seconds=60)

    assert json.loads(fake_redis.values["stats:global"]) == response
    assert json.loads(fake_redis.values["stale:stats:global"]) == response
    assert cache.get_stale_cached("stats:global") == response


def test_stale_cache_miss_returns_none(monkeypatch):
    monkeypatch.setattr(cache, "redis", FakeRedis())

    assert cache.get_stale_cached("stats:global") is None


def test_stats_endpoint_serves_stale_response_on_database_error(monkeypatch):
    response = {"total_jobs": 12, "total_companies": 3}
    monkeypatch.setattr(jobs, "get_cached", lambda _: None)
    monkeypatch.setattr(jobs, "get_stale_cached", lambda _: response)

    class UnavailableDatabase:
        def query(self, *_):
            raise SQLAlchemyError("database unavailable")

    assert jobs.get_platform_stats(UnavailableDatabase()) == response


def test_stats_endpoint_returns_503_without_stale_response(monkeypatch):
    monkeypatch.setattr(jobs, "get_cached", lambda _: None)
    monkeypatch.setattr(jobs, "get_stale_cached", lambda _: None)

    class UnavailableDatabase:
        def query(self, *_):
            raise SQLAlchemyError("database unavailable")

    with pytest.raises(HTTPException) as error:
        jobs.get_platform_stats(UnavailableDatabase())

    assert error.value.status_code == 503


def test_stats_counts_company_ids_without_selecting_new_company_columns(monkeypatch):
    monkeypatch.setattr(jobs, "get_cached", lambda _: None)
    monkeypatch.setattr(jobs, "set_cached_with_stale", lambda *_, **__: None)

    class Query:
        def __init__(self, value):
            self.value = value

        def filter(self, *_):
            return self

        def scalar(self):
            return self.value

    class Database:
        def __init__(self):
            self.count = 0

        def query(self, *entities):
            assert len(entities) == 1
            assert "count" in str(entities[0]).lower()
            self.count += 1
            return Query(12 if self.count == 1 else 3)

    assert jobs.get_platform_stats(Database()) == {
        "total_jobs": 12,
        "total_companies": 3,
    }


def test_featured_companies_does_not_select_unmigrated_logo_columns(monkeypatch):
    company = type(
        "CompanyRow",
        (),
        {"id": "company-id", "name": "Example", "domain": "example.com"},
    )()
    monkeypatch.setattr(companies, "get_cached", lambda _: None)
    monkeypatch.setattr(companies, "set_cached_with_stale", lambda *_, **__: None)
    monkeypatch.setattr(companies, "subscribed_company_ids", lambda *_: set())
    monkeypatch.setattr(companies, "subscribed_domains", lambda *_: [])

    class Query:
        def __init__(self, entities):
            self.entities = entities

        def filter(self, *_):
            return self

        def limit(self, *_):
            return self

        def all(self):
            if self.entities == (Company.id, Company.name, Company.domain):
                return [company]
            pytest.fail(f"unexpected optional-column query: {self.entities}")

    class Database:
        def query(self, *entities):
            return Query(entities)

        def rollback(self):
            pass

    assert companies.get_featured_companies(Database()) == [
        {
            "name": "Example",
            "domain": "example.com",
            "partner": False,
            "logo_url": None,
            "has_page": False,
        }
    ]
