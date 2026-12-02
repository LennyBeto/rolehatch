# backend/app/api/routes/contact.py
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.limiter import limiter
from app.core.security import get_current_user_optional
from app.db.session import get_db
from app.models.contact_message import ContactMessage
from app.schemas.contact import ContactMessageCreate
from app.services.billing import support_priority

router = APIRouter()


@router.post("", status_code=201)
@limiter.limit("5/hour")
def create_contact_message(
    request: Request,
    payload: ContactMessageCreate,
    db: Session = Depends(get_db),
    user=Depends(get_current_user_optional),
):
    # Priority comes from the signed-in account's plan, never from the typed email field.
    priority, due, days = support_priority(db, user.get("email") if user else None)
    msg = ContactMessage(
        email=payload.email,
        subject=payload.subject,
        message=payload.message,
        priority=priority,
        reply_due_at=due,
    )
    db.add(msg)
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(500, "Couldn't send your message — please try again")
    return {
        "ok": True,
        "message": "We've received your message and will get back to you soon.",
        "priority": priority,
        "reply_business_days": days,
    }