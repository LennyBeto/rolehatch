# backend/app/services/entitlements.py
import logging
import re
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.cache import redis
from app.core.config import settings
from app.core.plans import FEATURE_DAYS, NO_PLAN_ANALYTICS_DAYS, PERIOD_DAYS, PERK_FLAGS, PLANS
from app.models.billing import EmployerSubscription
from app.models.employer_plan import PlanAction
from app.models.job import Company, Job

logger = logging.getLogger("perchrole.entitlements")
_optional_bearer = HTTPBearer(auto_error=False)


def optional_user(creds: HTTPAuthorizationCredentials | None = Depends(_optional_bearer)):
    if not creds:
        return None
    try:
        return jwt.decode(creds.credentials, settings.supabase_jwt_secret,
                          algorithms=["HS256"], audience="authenticated")
    except JWTError:
        return None


def company_for_user(db: Session, user: dict | None) -> Company | None:
    email = (user or {}).get("email", "")
    if "@" not in email:
        return None
    domain = email.split("@")[-1].lower()
    return db.query(Company).filter(func.lower(Company.domain) == domain).first()


def active_subscription(db: Session, company_id, lock: bool = False) -> EmployerSubscription | None:
    now = datetime.now(timezone.utc)
    q = (
        db.query(EmployerSubscription)
        .filter(
            EmployerSubscription.company_id == company_id,
            EmployerSubscription.status == "active",
            EmployerSubscription.current_period_start <= now,
            EmployerSubscription.current_period_end > now,
        )
        .order_by(EmployerSubscription.current_period_end.desc())
    )
    if lock:
        q = q.with_for_update()
    return q.first()


def has_feature(db: Session, company_id, flag: str) -> bool:
    sub = active_subscription(db, company_id)
    return bool(sub and getattr(PLANS[sub.plan_id], flag, False))


def companies_with_feature(db: Session, flag: str) -> list:
    keys = [k for k, p in PLANS.items() if getattr(p, flag, False)]
    if not keys:
        return []
    now = datetime.now(timezone.utc)
    rows = (
        db.query(EmployerSubscription.company_id)
        .filter(
            EmployerSubscription.plan_id.in_(keys),
            EmployerSubscription.status == "active",
            EmployerSubscription.current_period_start <= now,
            EmployerSubscription.current_period_end > now,
        )
        .distinct()
        .all()
    )
    return [r[0] for r in rows]


def require_feature(db: Session, user: dict, flag: str) -> Company:
    company = company_for_user(db, user)
    if not company or not has_feature(db, company.id, flag):
        raise HTTPException(403, "This is part of the Enterprise plan.")
    return company


def _slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:60] or "company"


def ensure_slug(db: Session, company: Company) -> str:
    if company.slug:
        return company.slug
    base = _slugify(company.name)
    slug, n = base, 2
    while db.query(Company.id).filter(Company.slug == slug).first():
        slug = f"{base}-{n}"
        n += 1
    company.slug = slug
    db.commit()
    return slug


def _usage(db: Session, sub_id) -> dict[str, int]:
    rows = (
        db.query(PlanAction.action, func.count(PlanAction.id))
        .filter(PlanAction.subscription_id == sub_id)
        .group_by(PlanAction.action)
        .all()
    )
    return dict(rows)


def plan_snapshot(db: Session, company: Company | None) -> dict:
    snap = {
        "plan": None, "plan_name": None, "period_end": None,
        "featured": {"used": 0, "limit": 0},
        "refreshes": {"used": 0, "limit": 0},
        "analytics_days": NO_PLAN_ANALYTICS_DAYS,
        "priority_support": False,
        "support_reply_business_days": None,
        "perks": {k: False for k in PERK_FLAGS},
        "account_contact_email": None,
        "company_page": None,
    }
    sub = active_subscription(db, company.id) if company else None
    if not sub:
        return snap
    ent = PLANS[sub.plan_id]
    used = _usage(db, sub.id)
    snap.update({
        "plan": ent.key, "plan_name": ent.name,
        "period_end": sub.current_period_end.isoformat(),
        "featured": {"used": used.get("feature", 0), "limit": ent.featured_per_period},
        "refreshes": {"used": used.get("refresh", 0), "limit": ent.refreshes_per_period},
        "analytics_days": ent.analytics_days,
        "priority_support": ent.priority_support,
        "support_reply_business_days": ent.support_reply_business_days,
        "perks": {k: getattr(ent, k) for k in PERK_FLAGS},
        "account_contact_email": settings.account_contact_email if ent.dedicated_contact else None,
    })
    if ent.company_page:
        snap["company_page"] = {
            "domain": company.domain,
            "slug": ensure_slug(db, company),
            "about": company.about or "",
            "website": company.website or "",
            "logo_url": company.logo_url,
        }
    return snap


def activate_plan(db: Session, company_id, plan_key: str, reference: str) -> None:
    """Called from the signature-verified Paystack webhook. Idempotent on `reference`."""
    if plan_key not in PLANS:
        raise ValueError(f"Unknown plan {plan_key!r}")
    if db.query(EmployerSubscription.id).filter_by(payment_reference=reference).first():
        return
    now = datetime.now(timezone.utc)
    latest_end = (
        db.query(func.max(EmployerSubscription.current_period_end))
        .filter(EmployerSubscription.company_id == company_id, EmployerSubscription.status == "active")
        .scalar()
    )
    start = max(now, latest_end) if latest_end else now
    db.add(EmployerSubscription(
        company_id=company_id, plan_id=plan_key, status="active",
        current_period_start=start,
        current_period_end=start + timedelta(days=PERIOD_DAYS),
        payment_reference=reference,
    ))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return
    if PLANS[plan_key].company_page:
        company = db.get(Company, company_id)
        if company:
            ensure_slug(db, company)
    invalidate_search_cache(None)


def invalidate_search_cache(job_id) -> None:
    try:
        keys = redis.keys("search:*")
        if keys:
            redis.delete(*keys)
        redis.delete("facets:global", "stats:global")
        if job_id:
            redis.delete(f"job:{job_id}")
    except Exception:
        logger.exception("Cache invalidation failed")


def spend_quota(db: Session, user: dict, job_id: str, action: str) -> dict:
    try:
        job_uuid = uuid.UUID(job_id)
    except ValueError:
        raise HTTPException(404, "Job not found")

    company = company_for_user(db, user)
    if not company:
        raise HTTPException(403, "No company is linked to your sign-in email.")
    job = db.query(Job).filter_by(id=job_uuid, company_id=company.id, is_active=True).first()
    if not job:
        raise HTTPException(404, "Job not found")

    sub = active_subscription(db, company.id, lock=True)
    if not sub:
        raise HTTPException(402, "You need an active plan for this.")
    ent = PLANS[sub.plan_id]
    limit = ent.featured_per_period if action == "feature" else ent.refreshes_per_period
    if _usage(db, sub.id).get(action, 0) >= limit:
        label = "featured listings" if action == "feature" else "refreshes"
        raise HTTPException(409, f"You've used all {limit} {label} for this period.")

    now = datetime.now(timezone.utc)
    if action == "feature":
        if job.featured_until and job.featured_until > now:
            raise HTTPException(409, "This listing is already featured.")
        job.featured_until = now + timedelta(days=FEATURE_DAYS)
    else:
        job.refreshed_at = now

    db.add(PlanAction(subscription_id=sub.id, job_id=job.id, action=action))
    db.commit()
    invalidate_search_cache(job.id)
    return plan_snapshot(db, company)


def analytics_days(db: Session, user: dict) -> int:
    return plan_snapshot(db, company_for_user(db, user))["analytics_days"]


def add_business_days(start: datetime, days: int) -> datetime:
    d = start
    while days > 0:
        d += timedelta(days=1)
        if d.weekday() < 5:
            days -= 1
    return d


def priority_for(db: Session, user: dict | None) -> tuple[bool, datetime | None, int | None]:
    """(is_priority, reply_due_at, reply_business_days)"""
    if not user:
        return False, None, None
    company = company_for_user(db, user)
    sub = active_subscription(db, company.id) if company else None
    if not sub or not PLANS[sub.plan_id].priority_support:
        return False, None, None
    days = PLANS[sub.plan_id].support_reply_business_days
    return True, add_business_days(datetime.now(timezone.utc), days), days