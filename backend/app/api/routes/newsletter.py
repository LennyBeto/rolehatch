# backend/app/api/routes/newsletter.py
import hashlib
import hmac
import logging
import time
from datetime import datetime, timezone
from html import escape

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.routes.companies import subscribed_domains
from app.api.routes.internal import verify_scheduler_secret
from app.core.cache import redis
from app.core.config import settings
from app.db.session import get_db
from app.models.company_profile import CompanyProfile
from app.models.job import Company, Job
from app.models.job_alert import JobAlert

logger = logging.getLogger("perchrole.newsletter")
router = APIRouter()           # public: unsubscribe
internal_router = APIRouter()  # scheduler-only: send


def unsub_token(email: str) -> str:
    return hmac.new(settings.scheduler_secret.encode(), email.lower().encode(), hashlib.sha256).hexdigest()


def unsub_url(email: str) -> str:
    return f"{settings.api_base_url}/api/newsletter/unsubscribe?email={email}&token={unsub_token(email)}"


@router.get("/unsubscribe", response_class=HTMLResponse)
def unsubscribe(email: str, token: str, db: Session = Depends(get_db)):
    if not hmac.compare_digest(token, unsub_token(email)):
        raise HTTPException(400, "Invalid unsubscribe link")
    db.query(JobAlert).filter(func.lower(JobAlert.email) == email.lower()).update(
        {"is_active": False}, synchronize_session=False)
    db.commit()
    return HTMLResponse("<p style='font-family:sans-serif;padding:2rem'>You're unsubscribed. "
                        "You won't get PerchRole emails any more.</p>")


def _collect(db: Session):
    domains = subscribed_domains(db, "newsletter")
    if not domains:
        return []
    companies = (
        db.query(Company)
        .filter(Company.is_active.is_(True), func.lower(Company.domain).in_(domains))
        .all()
    )
    if not companies:
        return []
    profiles = {
        p.company_id: p
        for p in db.query(CompanyProfile).filter(CompanyProfile.company_id.in_([c.id for c in companies])).all()
    }
    out = []
    for c in companies:
        jobs = (
            db.query(Job).filter_by(company_id=c.id, is_active=True)
            .order_by(Job.posted_at.desc().nullslast()).limit(3).all()
        )
        if jobs:
            out.append((c, profiles.get(c.id), jobs))
    return out


def _render(sections, unsubscribe_link: str) -> str:
    front = settings.frontend_url
    blocks = []
    for c, profile, jobs in sections:
        link = f"{front}/companies/{escape(c.domain or '')}"
        blurb = escape(((profile.tagline if profile else None) or (profile.about if profile else None) or "")[:160])
        logo = (
            f"<img src='{escape(profile.logo_url)}' alt='' width='40' height='40' "
            f"style='display:block;margin:0 0 8px;object-fit:contain'>"
            if profile and getattr(profile, "logo_url", None) else ""
        )
        roles = "".join(f"<li style='margin:4px 0'>{escape(j.title)}</li>" for j in jobs)
        blocks.append(
            f"<div style='border:1px solid #E5E3DD;border-radius:8px;padding:16px;margin:0 0 16px'>{logo}"
            f"<h3 style='margin:0 0 4px'><a href='{link}' style='color:#2F4F3F;text-decoration:none'>"
            f"{escape(c.name)}</a></h3>"
            f"<p style='margin:0 0 8px;color:#555'>{blurb}</p>"
            f"<ul style='margin:0;padding-left:18px'>{roles}</ul>"
            f"<p style='margin:12px 0 0'><a href='{link}' style='color:#2F4F3F'>See open roles</a></p></div>"
        )
    return (
        "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;background:#F6F5F1;"
        "padding:24px;color:#1F2A24'>"
        "<h2 style='color:#2F4F3F;margin:0 0 4px'>PerchRole</h2>"
        "<p style='margin:0 0 20px'>Employers hiring now, straight from their career pages.</p>"
        + "".join(blocks) +
        f"<p><a href='{front}/#listings' style='color:#2F4F3F'>Browse all roles</a></p>"
        f"<p style='font-size:12px;color:#777'>You're getting this because you subscribed to job alerts. "
        f"<a href='{unsubscribe_link}' style='color:#777'>Unsubscribe</a></p></div>"
    )


@internal_router.post("/internal/send-newsletter", dependencies=[Depends(verify_scheduler_secret)])
def send_newsletter(dry_run: bool = True, force: bool = False, db: Session = Depends(get_db)):
    sections = _collect(db)
    emails = sorted({e.lower() for (e,) in db.query(JobAlert.email).filter(JobAlert.is_active.is_(True)).all()})
    summary = {"featured_employers": [c.name for c, _, _ in sections], "recipients": len(emails), "dry_run": dry_run}
    if dry_run or not sections or not emails:
        return {**summary, "sent": 0}
    if not settings.resend_api_key:
        raise HTTPException(503, "RESEND_API_KEY is not configured")

    year, week, _ = datetime.now(timezone.utc).isocalendar()
    guard = f"newsletter:{year}-{week}"
    if not redis.set(guard, "1", nx=True, ex=8 * 86400) and not force:
        raise HTTPException(409, "This week's newsletter was already sent. Use force=true to resend.")

    sent = failed = 0
    for i in range(0, len(emails), 100):
        batch = [{
            "from": settings.newsletter_from,
            "to": [e],
            "subject": "Employers hiring now on PerchRole",
            "html": _render(sections, unsub_url(e)),
            "headers": {"List-Unsubscribe": f"<{unsub_url(e)}>"},
        } for e in emails[i:i + 100]]
        resp = httpx.post("https://api.resend.com/emails/batch",
                          headers={"Authorization": f"Bearer {settings.resend_api_key}"},
                          json=batch, timeout=30)
        if resp.status_code == 200:
            sent += len(batch)
        else:
            failed += len(batch)
            logger.error("Resend batch failed: %s %s", resp.status_code, resp.text)
        time.sleep(0.6)  # Resend default limit is 2 requests/second
    return {**summary, "sent": sent, "failed": failed}