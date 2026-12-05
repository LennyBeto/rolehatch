# backend/app/api/routes/companies.py
import uuid  # NEW
import logging
from datetime import datetime, timezone

import httpx  # NEW
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status  # NEW: File, Query, UploadFile
from sqlalchemy import case, func, or_
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.cache import get_cached, get_stale_cached, set_cached_with_stale
from app.core.config import settings  # NEW
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.billing import EmployerSubscription
from app.models.company_profile import CompanyProfile
from app.models.job import Company, Job
from app.schemas.company_profile import CompanyProfileUpdate
from app.services import billing

router = APIRouter()
logger = logging.getLogger("perchrole.companies")

MAX_LOGOS = 12
MAX_ALL_LOGOS = 500  # NEW: upper bound for the hover-scroll ribbon (?limit=500)
MAX_COMPANY_JOBS = 50
FEATURED_COMPANIES_CACHE_KEY = "companies:featured:v1"
PROFILE_FIELDS = ("tagline", "about", "website_url", "careers_url", "headquarters", "company_size")
MAX_LOGO_BYTES = 512 * 1024  # NEW
LOGO_TYPES = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"}  # NEW


def _is_schema_compatibility_error(exc: SQLAlchemyError) -> bool:
    return getattr(getattr(exc, "orig", None), "pgcode", None) in {"42703", "42P01"}


def _featured_cache_key(limit: int) -> str:  # NEW
    """The default 12 keep the original key; larger lists get their own key."""
    if limit == MAX_LOGOS:
        return FEATURED_COMPANIES_CACHE_KEY
    return f"{FEATURED_COMPANIES_CACHE_KEY}:{limit}"


def _company_by_domain(db: Session, domain: str) -> Company | None:
    if not domain:
        return None
    return (
        db.query(Company)
        .filter(func.lower(Company.domain) == domain, Company.is_active.is_(True))
        .first()
    )


def _has_company_page(db: Session, domain: str) -> bool:
    """True while the domain has a live plan that includes the company page.

    .get() so a plan id that no longer exists in PLANS degrades to "no company page"
    instead of a 500 on a public page."""
    sub = billing.live_subscription(db, domain)
    if not sub:
        return False
    return bool(billing.PLANS.get(sub.plan_id, {}).get("company_page"))


def _perk_plan_ids(perk: str) -> list[str]:  # NEW: generalises _partner_plan_ids
    """Plan ids whose billing.PLANS entry has the given perk flag set."""
    return [plan_id for plan_id, plan in billing.PLANS.items() if plan.get(perk)]


def _partner_plan_ids() -> list[str]:
    """Plans that include the homepage hiring-partner logo (driven by billing.PLANS)."""
    return _perk_plan_ids("partner_logo")


def subscribed_company_ids(db: Session, perk: str) -> set[uuid.UUID]:
    """Company IDs whose paid subscription includes the requested perk."""
    plan_ids = _perk_plan_ids(perk)
    if not plan_ids:
        return set()
    now = datetime.now(timezone.utc)
    rows = (
        db.query(EmployerSubscription.company_id)
        .filter(
            EmployerSubscription.plan_id.in_(plan_ids),
            EmployerSubscription.status.in_(["active", "cancelled"]),
            EmployerSubscription.current_period_end > now,
            EmployerSubscription.company_id.isnot(None),
        )
        .distinct()
        .all()
    )
    return {row.company_id for row in rows}


def subscribed_domains(db: Session, perk: str) -> list[str]:  # NEW: shared with newsletter.py
    """Email domains with a paid-through subscription on a plan that has `perk`."""
    plan_ids = _perk_plan_ids(perk)
    if not plan_ids:
        return []
    now = datetime.now(timezone.utc)
    return [
        s.email_domain.lower()
        for s in db.query(EmployerSubscription).filter(
            EmployerSubscription.plan_id.in_(plan_ids),
            EmployerSubscription.status.in_(["active", "cancelled"]),
            EmployerSubscription.current_period_end > now,
            EmployerSubscription.email_domain.isnot(None),
        ).all()
    ]


def _profile_dict(profile: CompanyProfile | None) -> dict:
    data = {f: getattr(profile, f, None) if profile else None for f in PROFILE_FIELDS}
    data["logo_url"] = getattr(profile, "logo_url", None) if profile else None  # NEW
    return data


def _job_dict(j: Job, company: Company, now: datetime) -> dict:
    # Same shape as /api/jobs/search so the existing JobCard renders it unchanged.
    return {
        "id": str(j.id),
        "title": j.title,
        "location": j.location,
        "remote_type": j.remote_type,
        "commitment": j.commitment,
        "level": j.level,
        "tech_stack": j.tech_stack or [],
        "description": j.description,
        "salary_min": float(j.salary_min) if j.salary_min is not None else None,
        "salary_max": float(j.salary_max) if j.salary_max is not None else None,
        "source": j.source,
        "source_url": j.source_url,
        "is_active": j.is_active,
        "is_featured": bool(j.featured_until and j.featured_until > now),
        "posted_at": j.posted_at.isoformat() if j.posted_at else None,
        "company_name": company.name,
        "company_domain": company.domain,
    }


@router.get("/featured")
def get_featured_companies(
    limit: int = Query(MAX_LOGOS, ge=1, le=MAX_ALL_LOGOS),  # NEW: default stays 12
    db: Session = Depends(get_db),
):
    cache_key = _featured_cache_key(limit)  # NEW
    if (cached := get_cached(cache_key)) is not None:
        return cached

    try:
        return _get_featured_companies(db, limit, cache_key)
    except SQLAlchemyError as exc:
        if (stale := get_stale_cached(cache_key)) is not None:
            logger.warning("Serving stale featured companies after database failure: %s", exc)
            return stale
        logger.exception("Featured companies database query failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Featured companies are temporarily unavailable",
        ) from exc


def _get_featured_companies(db: Session, limit: int = MAX_LOGOS, cache_key: str = FEATURED_COMPANIES_CACHE_KEY):
    # Plans with the partner-logo perk (Enterprise today) get a homepage logo while paid.
    try:
        partner_ids = subscribed_company_ids(db, "partner_logo")
        partner_domains = subscribed_domains(db, "partner_logo")
    except SQLAlchemyError as exc:
        if not _is_schema_compatibility_error(exc):
            raise
        db.rollback()
        logger.warning("Subscription data unavailable for featured companies: %s", exc)
        partner_ids = set()
        partner_domains = []

    partner_rows = []
    partner_filter = []
    if partner_ids:
        partner_filter.append(Company.id.in_(partner_ids))
    if partner_domains:
        partner_filter.append(func.lower(Company.domain).in_(partner_domains))
    if partner_filter:
        partner_rows = (
            db.query(Company.id, Company.name, Company.domain)
            .filter(
                Company.is_active.is_(True),
                or_(*partner_filter),
            )
            .all()
        )

    query = db.query(Company.id, Company.name, Company.domain).filter(
        Company.is_active.is_(True),
        Company.domain.isnot(None),
    )
    if partner_rows:
        query = query.filter(Company.id.notin_([p.id for p in partner_rows]))
    if limit > MAX_LOGOS:  # NEW: stable order for the full ribbon; the default 12 are unchanged
        query = query.order_by(func.lower(Company.name))
    others = query.limit(limit).all()  # NEW: was .limit(MAX_LOGOS)

    ordered = (partner_rows + others)[:limit]  # NEW: was [:MAX_LOGOS]
    partner_ids = {p.id for p in partner_rows}

    logos: dict = {}
    page_ids: set[uuid.UUID] = set()
    page_domains: set[str] = set()
    if partner_ids:
        try:
            rows = (
                db.query(CompanyProfile.company_id, CompanyProfile.logo_url)
                .filter(CompanyProfile.company_id.in_(list(partner_ids)))
                .all()
            )
            logos = {cid: url for cid, url in rows if url}
            page_ids = subscribed_company_ids(db, "company_page")
            page_domains = set(subscribed_domains(db, "company_page"))
        except SQLAlchemyError as exc:
            if not _is_schema_compatibility_error(exc):
                raise
            db.rollback()
            logger.warning(
                "Optional company page/logo data unavailable; apply pending database migrations to enable it"
            )
            logos = {}
            page_ids = set()
            page_domains = set()

    companies = [
        {
            "name": c.name,
            "domain": c.domain,
            "partner": c.id in partner_ids,
            "logo_url": logos.get(c.id),
            "has_page": c.id in page_ids or (bool(c.domain) and c.domain.lower() in page_domains),
        }
        for c in ordered
    ]
    set_cached_with_stale(
        cache_key,  # NEW: was FEATURED_COMPANIES_CACHE_KEY
        companies,
        ttl_seconds=900,
        stale_ttl_seconds=3600,
    )
    return companies


# ── Employer's own company page (literal paths must stay above /{domain}) ──

@router.get("/me/profile")
def get_my_company_profile(user=Depends(get_current_user), db: Session = Depends(get_db)):
    domain = billing.email_domain(user.get("email"))
    company = _company_by_domain(db, domain)
    profile = (
        db.query(CompanyProfile).filter_by(company_id=company.id).first() if company else None
    )
    return {
        "domain": domain,
        "company_exists": company is not None,
        "company_name": company.name if company else None,
        "has_access": bool(domain) and _has_company_page(db, domain),
        "profile": _profile_dict(profile),
    }


@router.patch("/me/profile")
def update_my_company_profile(
    payload: CompanyProfileUpdate,
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    domain = billing.email_domain(user.get("email"))
    if not domain:
        raise HTTPException(400, "Could not determine your company domain from your account email")
    if not _has_company_page(db, domain):
        raise HTTPException(402, "The company page is included with the Enterprise plan")

    company = _company_by_domain(db, domain)
    if not company:
        raise HTTPException(404, "Post a job first so PerchRole can create your company page")

    data = payload.model_dump()
    for url_field in ("website_url", "careers_url"):
        if data[url_field] is not None:
            data[url_field] = str(data[url_field])

    profile = db.query(CompanyProfile).filter_by(company_id=company.id).first()
    if not profile:
        profile = CompanyProfile(company_id=company.id)
        db.add(profile)
    for field in PROFILE_FIELDS:  # logo_url is deliberately not in here, so PATCH never clears it
        setattr(profile, field, data[field])

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Your company page was just updated elsewhere. Please try again.")
    return {"ok": True}


def _looks_like(data: bytes, content_type: str) -> bool:  # NEW
    if content_type == "image/png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if content_type == "image/jpeg":
        return data.startswith(b"\xff\xd8\xff")
    if content_type == "image/webp":
        return data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False


@router.post("/me/logo")  # NEW
def upload_my_company_logo(
    file: UploadFile = File(...),
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    domain = billing.email_domain(user.get("email"))
    if not domain or not _has_company_page(db, domain):
        raise HTTPException(402, "Logo upload is included with the Enterprise plan")
    company = _company_by_domain(db, domain)
    if not company:
        raise HTTPException(404, "Post a job first so PerchRole can create your company page")

    ext = LOGO_TYPES.get(file.content_type or "")
    if not ext:
        raise HTTPException(400, "Use a PNG, JPG or WebP image.")
    data = file.file.read(MAX_LOGO_BYTES + 1)
    if len(data) > MAX_LOGO_BYTES:
        raise HTTPException(400, "Logo must be 512 KB or smaller.")
    if not _looks_like(data, file.content_type):
        raise HTTPException(400, "That file isn't a valid image.")
    key = settings.supabase_service_role_key
    if not key:
        raise HTTPException(503, "Logo uploads aren't configured yet.")

    path = f"{company.id}/{uuid.uuid4().hex}.{ext}"
    resp = httpx.post(
        f"{settings.supabase_url}/storage/v1/object/company-logos/{path}",
        headers={"Authorization": f"Bearer {key}", "apikey": key,
                 "Content-Type": file.content_type, "x-upsert": "true"},
        content=data,
        timeout=20,
    )
    if resp.status_code not in (200, 201):
        raise HTTPException(502, "Couldn't upload your logo. Please try again.")

    logo_url = f"{settings.supabase_url}/storage/v1/object/public/company-logos/{path}"
    profile = db.query(CompanyProfile).filter_by(company_id=company.id).first()
    if not profile:
        profile = CompanyProfile(company_id=company.id)
        db.add(profile)
    profile.logo_url = logo_url
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Your company page was just updated elsewhere. Please try again.")
    return {"ok": True, "logo_url": logo_url}


# ── Dynamic path last ──
@router.get("/{domain}")
def get_company_page(domain: str, db: Session = Depends(get_db)):
    domain = domain.strip().lower()
    company = _company_by_domain(db, domain)
    if not company:
        raise HTTPException(404, "Company not found")

    now = datetime.now(timezone.utc)
    open_filter = (Job.company_id == company.id, Job.is_active.is_(True))

    featured_first = case(
        (Job.featured_until.isnot(None) & (Job.featured_until > now), 0),
        else_=1,
    )
    jobs = (
        db.query(Job)
        .filter(*open_filter)
        .order_by(featured_first, Job.posted_at.desc().nullslast())
        .limit(MAX_COMPANY_JOBS)
        .all()
    )
    open_roles = db.query(func.count(Job.id)).filter(*open_filter).scalar() or 0

    profile = None
    if _has_company_page(db, domain):
        profile = _profile_dict(
            db.query(CompanyProfile).filter_by(company_id=company.id).first()
        )

    return {
        "name": company.name,
        "domain": company.domain,
        "industry": company.industry,
        "open_roles": open_roles,
        "profile": profile,
        "jobs": [_job_dict(j, company, now) for j in jobs],
    }