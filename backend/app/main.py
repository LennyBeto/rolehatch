# backend/app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.core.config import settings
from app.core.limiter import limiter  # shared limiter, keyed on the real client IP (see core/limiter.py)
from app.api.routes import (
    jobs, saved_jobs, promote, internal, job_alerts, companies,
    employer_jobs, contact, applicant_profile, employer_payment, chat, cv, wallet, ats, doc_builder, resume,
    analytics, newsletter, employer_plan
)

app = FastAPI(title="PerchRole API")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.add_middleware(GZipMiddleware, minimum_size=1000)


@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
    return response


app.include_router(jobs.router, prefix="/api/jobs", tags=["jobs"])
app.include_router(saved_jobs.router, prefix="/api/saved-jobs", tags=["saved-jobs"])
app.include_router(promote.router, prefix="/api/promote", tags=["promote"])
app.include_router(job_alerts.router, prefix="/api/job-alerts", tags=["job-alerts"])
app.include_router(companies.router, prefix="/api/companies", tags=["companies"])
app.include_router(employer_jobs.router, prefix="/api/employer/jobs", tags=["employer-jobs"])
app.include_router(employer_payment.router, prefix="/api/employer/payment", tags=["employer-payment"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["analytics"])
app.include_router(contact.router, prefix="/api/contact", tags=["contact"])
app.include_router(applicant_profile.router, prefix="/api/applicant/profile", tags=["applicant-profile"])
app.include_router(chat.router, prefix="/api/chat", tags=["chat"])
app.include_router(cv.router, prefix="/api/cv", tags=["cv"])
app.include_router(wallet.router, prefix="/api/wallet", tags=["wallet"])
app.include_router(ats.router, prefix="/api/ats", tags=["ats"])
app.include_router(doc_builder.router, prefix="/api/documents", tags=["documents"])
app.include_router(resume.router, prefix="/api/resume", tags=["resume"])
app.include_router(newsletter.router, prefix="/api/newsletter", tags=["newsletter"])
app.include_router(newsletter.internal_router)
app.include_router(employer_plan.router, prefix="/api/employer/plan", tags=["employer-plan"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["analytics"])
app.include_router(internal.router)  # no prefix: route already defines /internal/sync-jobs


@app.get("/healthz")
async def healthz():
    return {"status": "ok"}


@app.get("/readyz")
async def readyz():
    return {"status": "ready"}