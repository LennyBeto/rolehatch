# backend/app/services/job_tags.py
"""Toolbar tag filters: career stage (graduate, internship) and sector
(fintech, edtech, healthtech).

Tags in the same group widen results (OR). The two groups narrow each other (AND),
so "internship,fintech" means internships at fintech companies.
"""
from sqlalchemy import and_, func, or_

from app.models.job import Company, Job

# Postgres regex: \m and \M are word boundaries, so "intern" skips "Internal".
STAGE_TITLE_PATTERNS = {
    "graduate": r"\m(graduates?|new[ -]?grads?|early[ -]careers?)\M",
    "internship": r"\m(intern|interns|internships?)\M",
}
# Jobs about hiring or admitting students, not jobs for them.
STAGE_TITLE_EXCLUDE = r"\m(recruit(er|ers|ing|ment)|admissions)\M"

SECTORS = {
    "fintech": {
        "industry": r"(fin ?tech|payments|banking|financial)",
        "title": r"\mfin[ -]?tech\M",
        "domains": (
            "stripe.com", "moniepoint.com", "flutterwave.com", "paystack.com",
            "coinbase.com", "robinhood.com", "plaid.com", "brex.com", "ramp.com",
            "chime.com", "affirm.com", "wise.com", "monzo.com",
        ),
    },
    "edtech": {
        "industry": r"(ed ?tech|education|e-?learning)",
        "title": r"\med[ -]?tech\M",
        "domains": ("duolingo.com", "coursera.org", "udemy.com", "khanacademy.org"),
    },
    "healthtech": {
        "industry": r"(health|medical|bio ?tech)",
        "title": r"\m(health[ -]?tech|digital health)\M",
        "domains": ("hingehealth.com", "zocdoc.com", "hioscar.com", "headspace.com"),
    },
}

ALLOWED_TAGS = (*STAGE_TITLE_PATTERNS, *SECTORS)


def normalize_tags(raw: str | None) -> list[str]:
    """Known tags only, in a fixed order, so cache keys stay stable."""
    wanted = {part.strip().lower() for part in (raw or "").split(",")}
    return [tag for tag in ALLOWED_TAGS if tag in wanted]


def tag_conditions(tags: list[str]) -> list:
    conditions = []

    stages = [
        Job.title.op("~*")(STAGE_TITLE_PATTERNS[t]) for t in tags if t in STAGE_TITLE_PATTERNS
    ]
    if stages:
        conditions.append(and_(or_(*stages), ~Job.title.op("~*")(STAGE_TITLE_EXCLUDE)))

    sectors = []
    for tag in tags:
        if sector := SECTORS.get(tag):
            sectors += [
                Company.industry.op("~*")(sector["industry"]),
                func.lower(Company.domain).in_(sector["domains"]),
                Job.title.op("~*")(sector["title"]),
            ]
    if sectors:
        conditions.append(or_(*sectors))

    return conditions