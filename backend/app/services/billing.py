# backend/app/services/billing.py
import hashlib
import hmac
import logging
from datetime import datetime, timedelta, timezone  # NEW: timedelta

import httpx
from dateutil import parser as date_parser
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.billing import EmployerSubscription

logger = logging.getLogger("perchrole.billing")

PAYSTACK_BASE_URL = "https://api.paystack.co"
FEATURED_PRICE_CENTS = 4900        # $49 one-time, 14 days (pay-as-you-go)
FEATURED_CURRENCY = "USD"
FEATURE_DAYS = 14
PERIOD_DAYS = 30

BASELINE_ANALYTICS_DAYS = 7        # employers without a plan, once tiers are enforced
FULL_ANALYTICS_DAYS = 30           # widest window the dashboard offers
# Keep False until the first plan is live. While there is nothing to upgrade to, nobody is
# cut back from the 7/14/30-day views they have today. Flip to True with the first plan.
ENFORCE_ANALYTICS_TIERS = False

# Plan definitions. Keep in sync with frontend/lib/pricing.ts (that file only displays;
# this one enforces). None = unlimited; every current plan has a fair-use cap instead.
#   featured_credits / refresh_credits  : volume per billing period
#   analytics_days                      : widest analytics window the plan may view
#   partner_logo / company_page / newsletter : feature flags
#   support_reply_days                  : priority email reply target in business days (None = standard)
#   dedicated_contact                   : shows a named account contact address
PLANS = {
    "starter": {
        "name": "Starter",
        "amount_cents": 2900,
        "featured_credits": 1,
        "refresh_credits": 2,
        "analytics_days": 7,
        "partner_logo": False,
        "company_page": False,
        "newsletter": False,
        "support_reply_days": None,      # NEW
        "dedicated_contact": False,      # NEW
    },
    "growth": {
        "name": "Growth",
        "amount_cents": 9900,
        "featured_credits": 4,
        "refresh_credits": 10,
        "analytics_days": 14,
        "partner_logo": False,
        "company_page": False,
        "newsletter": False,
        "support_reply_days": 2,         # NEW
        "dedicated_contact": False,      # NEW
    },
    "enterprise": {
        "name": "Enterprise",
        "amount_cents": 24900,
        "featured_credits": 15,
        "refresh_credits": 30,
        "analytics_days": 30,
        "partner_logo": True,
        "company_page": True,
        "newsletter": True,
        "support_reply_days": 1,         # NEW
        "dedicated_contact": True,       # NEW
    },
}

FREE_MAIL_DOMAINS = {
    "gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "live.com", "icloud.com",
    "aol.com", "proton.me", "protonmail.com", "yandex.com", "gmx.com", "mail.com",
}


def _plan_codes() -> dict[str, str]:
    return {
        "starter": settings.paystack_plan_starter,
        "growth": settings.paystack_plan_growth,
        "enterprise": settings.paystack_plan_enterprise,
    }


def ensure_paystack_plan(plan_id: str) -> str:
    """Return a configured plan code, creating live monthly plans once if needed."""
    code = _plan_codes().get(plan_id)
    if code:
        return code

    if plan_id not in ("growth", "enterprise"):
        raise HTTPException(503, f"The {PLANS[plan_id]['name']} plan isn't available yet")

    plan_name = f"PerchRole {PLANS[plan_id]['name']}"
    existing = paystack_request("GET", "/plan?perPage=100&page=1")
    for plan in existing.get("data") or []:
        if plan.get("name") == plan_name:
            existing_code = plan.get("plan_code")
            if existing_code:
                if plan_id == "growth":
                    settings.paystack_plan_growth = existing_code
                else:
                    settings.paystack_plan_enterprise = existing_code
                return existing_code

    body = paystack_request("POST", "/plan", {
        "name": plan_name,
        "interval": "monthly",
        "amount": PLANS[plan_id]["amount_cents"],
        "currency": "USD",
        "send_invoices": True,
        "send_sms": False,
    })
    created_code = (body.get("data") or {}).get("plan_code")
    if not created_code:
        raise HTTPException(502, f"Paystack didn't return a {PLANS[plan_id]['name']} plan code")

    if plan_id == "growth":
        settings.paystack_plan_growth = created_code
    else:
        settings.paystack_plan_enterprise = created_code
    return created_code


def plan_code_for(plan_id: str) -> str:
    code = _plan_codes().get(plan_id)
    if not code:
        raise HTTPException(503, f"The {PLANS[plan_id]['name']} plan isn't available yet")
    return code


def plan_id_for_code(code: str | None) -> str | None:
    if not code:
        return None
    for plan_id, plan_code in _plan_codes().items():
        if plan_code and plan_code == code:
            return plan_id
    return None


def email_domain(email: str | None) -> str:
    if not email or "@" not in email:
        return ""
    return email.split("@")[-1].strip().lower()


def require_business_domain(email: str | None) -> str:
    domain = email_domain(email)
    if not domain or domain in FREE_MAIL_DOMAINS:
        raise HTTPException(
            403,
            "Plans are available to company email addresses. Sign in with your work email to continue.",
        )
    return domain


def paystack_request(method: str, path: str, payload: dict | None = None) -> dict:
    headers = {"Authorization": f"Bearer {settings.paystack_secret_key}"}
    try:
        resp = httpx.request(
            method, f"{PAYSTACK_BASE_URL}{path}", json=payload, headers=headers, timeout=15,
        )
    except httpx.HTTPError:
        raise HTTPException(502, "Payment provider unreachable, please try again")
    try:
        body = resp.json()
    except ValueError:
        body = {}
    if resp.status_code >= 400 or not body.get("status"):
        logger.error("Paystack %s %s failed: %s", method, path, body.get("message"))
        raise HTTPException(502, body.get("message") or "Payment provider error")
    return body


def initialize_transaction(
    *,
    email: str,
    reference: str,
    callback_path: str,
    metadata: dict,
    amount_cents: int | None = None,
    currency: str | None = None,
    plan_code: str | None = None,
) -> str:
    payload = {
        "email": email,
        "reference": reference,
        "callback_url": f"{settings.frontend_url}{callback_path}",
        "metadata": metadata,
    }
    if plan_code:
        payload["plan"] = plan_code           # Paystack bills the plan amount
    else:
        payload["amount"] = amount_cents
        payload["currency"] = currency
    body = paystack_request("POST", "/transaction/initialize", payload)
    return body["data"]["authorization_url"]


def verify_signature(raw_body: bytes, signature: str | None) -> bool:
    if not signature:
        return False
    expected = hmac.new(settings.paystack_secret_key.encode(), raw_body, hashlib.sha512).hexdigest()
    return hmac.compare_digest(expected, signature)


def to_datetime(value) -> datetime | None:
    if not value:
        return None
    try:
        return date_parser.isoparse(value)
    except (ValueError, TypeError):
        return None


def live_subscription(db: Session, domain: str, lock: bool = False) -> EmployerSubscription | None:
    """Active or cancelled-but-still-paid subscription for a domain."""
    query = db.query(EmployerSubscription).filter_by(email_domain=domain)
    if lock:
        query = query.with_for_update()
    sub = query.first()
    if not sub or sub.status not in ("active", "cancelled"):
        return None
    if not sub.current_period_end or sub.current_period_end <= datetime.now(timezone.utc):
        return None
    return sub


def has_credit(remaining: int | None) -> bool:
    return remaining is None or remaining > 0


def _window(plan_days: int) -> int:
    return plan_days if ENFORCE_ANALYTICS_TIERS else FULL_ANALYTICS_DAYS


def analytics_days_for(db: Session, domain: str) -> int:
    """Widest analytics window (in days) this domain may view."""
    sub = live_subscription(db, domain) if domain else None
    days = PLANS[sub.plan_id]["analytics_days"] if sub else BASELINE_ANALYTICS_DAYS
    return _window(days)


def add_business_days(start: datetime, days: int) -> datetime:  # NEW
    d = start
    while days > 0:
        d += timedelta(days=1)
        if d.weekday() < 5:
            days -= 1
    return d


def support_priority(db: Session, email: str | None) -> tuple[bool, datetime | None, int | None]:  # NEW
    """(is_priority, reply_due_at, reply_business_days) for a signed-in sender's plan."""
    domain = email_domain(email)
    sub = live_subscription(db, domain) if domain else None
    days = PLANS.get(sub.plan_id, {}).get("support_reply_days") if sub else None
    if not days:
        return False, None, None
    return True, add_business_days(datetime.now(timezone.utc), days), days


def entitlements(sub: EmployerSubscription | None) -> dict:
    if sub is None:
        return {
            "plan": None,
            "plan_name": None,
            "status": None,
            "current_period_end": None,
            "featured_remaining": 0,
            "refresh_remaining": 0,
            "analytics_days": _window(BASELINE_ANALYTICS_DAYS),
            "partner_logo": False,
            "company_page": False,
            "newsletter": False,
            "support_reply_days": None,        # NEW
            "account_contact_email": None,     # NEW
        }
    plan = PLANS[sub.plan_id]
    featured = plan["featured_credits"]
    refresh = plan["refresh_credits"]
    return {
        "plan": sub.plan_id,
        "plan_name": plan["name"],
        "status": sub.status,
        "current_period_end": sub.current_period_end.isoformat() if sub.current_period_end else None,
        "featured_remaining": None if featured is None else max(0, featured - sub.featured_used),
        "refresh_remaining": None if refresh is None else max(0, refresh - sub.bumps_used),
        "analytics_days": _window(plan["analytics_days"]),
        "partner_logo": plan["partner_logo"],
        "company_page": plan["company_page"],
        "newsletter": plan["newsletter"],
        "support_reply_days": plan.get("support_reply_days"),                                   # NEW
        "account_contact_email": settings.account_contact_email if plan.get("dedicated_contact") else None,  # NEW
    }