# backend/app/api/routes/employer_plan.py
import logging
import uuid

import httpx
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field, HttpUrl
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.plans import PLANS
from app.core.security import get_current_user
from app.db.session import get_db
from app.services.entitlements import (
    company_for_user, plan_snapshot, require_feature, spend_quota,
)

logger = logging.getLogger("perchrole.plan")
router = APIRouter()

MAX_LOGO_BYTES = 512 * 1024
LOGO_TYPES = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"}


class CompanyPageUpdate(BaseModel):
    about: str | None = Field(default=None, max_length=1200)
    website: HttpUrl | None = None


def _looks_like(data: bytes, content_type: str) -> bool:
    if content_type == "image/png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if content_type == "image/jpeg":
        return data.startswith(b"\xff\xd8\xff")
    if content_type == "image/webp":
        return data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False


@router.get("")
def my_plan(user=Depends(get_current_user), db: Session = Depends(get_db)):
    return plan_snapshot(db, company_for_user(db, user))


@router.post("/checkout/{plan_key}")
def plan_checkout(plan_key: str, user=Depends(get_current_user), db: Session = Depends(get_db)):
    plan = PLANS.get(plan_key)
    if not plan:
        raise HTTPException(404, "Unknown plan")
    company = company_for_user(db, user)
    if not company:
        raise HTTPException(
            403,
            "Post your first job with your work email so we can link your company, then choose a plan.",
        )

    reference = f"plan_{uuid.uuid4().hex}"
    resp = httpx.post(
        "https://api.paystack.co/transaction/initialize",
        headers={"Authorization": f"Bearer {settings.paystack_secret_key}"},
        json={
            "email": user["email"],
            "amount": plan.price_usd_cents,
            "currency": "USD",  # swap for the KES conversion helper your promote checkout uses, if any
            "reference": reference,
            "callback_url": f"{settings.frontend_url}/dashboard?plan={plan.key}",
            "metadata": {
                "kind": "employer_plan", "plan": plan.key,
                "company_id": str(company.id), "user_id": user["sub"],
            },
        },
        timeout=15,
    )
    body = resp.json() if resp.content else {}
    if resp.status_code != 200 or not body.get("status"):
        logger.error("Paystack init failed: %s", body)
        raise HTTPException(502, "Couldn't start checkout. Please try again.")
    return {"checkout_url": body["data"]["authorization_url"]}


@router.post("/feature/{job_id}")
def feature_with_plan(job_id: str, user=Depends(get_current_user), db: Session = Depends(get_db)):
    return spend_quota(db, user, job_id, "feature")


@router.post("/refresh/{job_id}")
def refresh_with_plan(job_id: str, user=Depends(get_current_user), db: Session = Depends(get_db)):
    return spend_quota(db, user, job_id, "refresh")


# ── Enterprise: company page ──
@router.put("/company-page")
def update_company_page(payload: CompanyPageUpdate, user=Depends(get_current_user),
                        db: Session = Depends(get_db)):
    company = require_feature(db, user, "company_page")
    company.about = (payload.about or "").strip() or None
    company.website = str(payload.website) if payload.website else None
    db.commit()
    return plan_snapshot(db, company)


@router.post("/company-logo")
def upload_company_logo(file: UploadFile = File(...), user=Depends(get_current_user),
                        db: Session = Depends(get_db)):
    company = require_feature(db, user, "company_page")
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
        content=data, timeout=20,
    )
    if resp.status_code not in (200, 201):
        logger.error("Logo upload failed: %s %s", resp.status_code, resp.text)
        raise HTTPException(502, "Couldn't upload your logo. Please try again.")
    company.logo_url = f"{settings.supabase_url}/storage/v1/object/public/company-logos/{path}"
    db.commit()
    return plan_snapshot(db, company)