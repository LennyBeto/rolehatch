# backend/app/core/plans.py
from dataclasses import dataclass


@dataclass(frozen=True)
class PlanEntitlements:
    key: str
    name: str
    price_usd_cents: int
    featured_per_period: int
    refreshes_per_period: int
    analytics_days: int
    priority_support: bool
    support_reply_business_days: int | None
    dedicated_contact: bool = False
    partner_strip: bool = False
    company_page: bool = False
    newsletter: bool = False


PLANS: dict[str, PlanEntitlements] = {
    "growth": PlanEntitlements(
        key="growth", name="Growth", price_usd_cents=9900,
        featured_per_period=4, refreshes_per_period=10, analytics_days=14,
        priority_support=True, support_reply_business_days=2,
    ),
    "enterprise": PlanEntitlements(
        key="enterprise", name="Enterprise", price_usd_cents=24900,
        featured_per_period=15, refreshes_per_period=30, analytics_days=30,
        priority_support=True, support_reply_business_days=1,
        dedicated_contact=True, partner_strip=True, company_page=True, newsletter=True,
    ),
}

PERIOD_DAYS = 30
FEATURE_DAYS = 14
NO_PLAN_ANALYTICS_DAYS = 7
PERK_FLAGS = ("dedicated_contact", "partner_strip", "company_page", "newsletter")