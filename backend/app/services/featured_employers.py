# backend/app/services/featured_employers.py
"""Featured-employers section for the newsletter (Enterprise perk).

Standalone on purpose: the existing newsletter calls collect_featured_employers() once per
send, then drops render_featured_html() / render_featured_text() into its template. When no
Enterprise employer qualifies, both renderers return "" and the email is unchanged.
"""
from datetime import datetime, timezone
from html import escape

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.routes.companies import subscribed_domains
from app.core.config import settings
from app.models.company_profile import CompanyProfile
from app.models.job import Company, Job

MAX_EMPLOYERS = 5
JOBS_PER_EMPLOYER = 3


def collect_featured_employers(db: Session) -> list[dict]:
    """Employers on a plan with the `newsletter` flag, paid through today, with open roles."""
    domains = subscribed_domains(db, "newsletter")
    if not domains:
        return []

    companies = (
        db.query(Company)
        .filter(Company.is_active.is_(True), func.lower(Company.domain).in_(domains))
        .order_by(Company.name)
        .all()
    )
    if not companies:
        return []

    # Rotate the starting point weekly so every Enterprise employer gets the top slot in turn.
    week = datetime.now(timezone.utc).isocalendar()[1]
    shift = week % len(companies)
    companies = companies[shift:] + companies[:shift]

    profiles = {
        p.company_id: p
        for p in db.query(CompanyProfile)
        .filter(CompanyProfile.company_id.in_([c.id for c in companies]))
        .all()
    }

    out: list[dict] = []
    for c in companies:
        jobs = (
            db.query(Job)
            .filter_by(company_id=c.id, is_active=True)
            .order_by(Job.posted_at.desc().nullslast())
            .limit(JOBS_PER_EMPLOYER)
            .all()
        )
        if not jobs:
            continue
        profile = profiles.get(c.id)
        out.append({
            "name": c.name,
            "url": f"{settings.frontend_url}/companies/{c.domain}",
            "blurb": ((getattr(profile, "tagline", None) or getattr(profile, "about", None) or "")[:160]),
            "logo_url": getattr(profile, "logo_url", None),
            "roles": [j.title for j in jobs],
        })
        if len(out) == MAX_EMPLOYERS:
            break
    return out


def render_featured_html(employers: list[dict]) -> str:
    if not employers:
        return ""
    blocks = []
    for e in employers:
        logo = (
            f"<img src='{escape(e['logo_url'])}' alt='' width='40' height='40' "
            f"style='display:block;margin:0 0 8px;object-fit:contain'>"
            if e["logo_url"] else ""
        )
        roles = "".join(f"<li style='margin:4px 0'>{escape(r)}</li>" for r in e["roles"])
        blurb = f"<p style='margin:0 0 8px;color:#555'>{escape(e['blurb'])}</p>" if e["blurb"] else ""
        blocks.append(
            "<div style='border:1px solid #E5E3DD;border-radius:8px;padding:16px;margin:0 0 12px;"
            "background:#FFFFFF'>"
            f"{logo}"
            f"<h3 style='margin:0 0 4px'><a href='{escape(e['url'])}' "
            f"style='color:#2F4F3F;text-decoration:none'>{escape(e['name'])}</a></h3>"
            f"{blurb}"
            f"<ul style='margin:0;padding-left:18px'>{roles}</ul>"
            f"<p style='margin:12px 0 0'><a href='{escape(e['url'])}' style='color:#2F4F3F'>"
            "See open roles</a></p></div>"
        )
    return (
        "<div style='margin:24px 0'>"
        "<h2 style='color:#2F4F3F;font-size:18px;margin:0 0 12px'>Featured employers</h2>"
        + "".join(blocks) + "</div>"
    )


def render_featured_text(employers: list[dict]) -> str:
    if not employers:
        return ""
    lines = ["FEATURED EMPLOYERS", ""]
    for e in employers:
        lines.append(e["name"])
        if e["blurb"]:
            lines.append(e["blurb"])
        lines += [f"  - {r}" for r in e["roles"]]
        lines += [f"  {e['url']}", ""]
    return "\n".join(lines)