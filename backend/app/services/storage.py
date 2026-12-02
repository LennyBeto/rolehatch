from urllib.parse import quote

import httpx

from app.core.config import settings

CV_BUCKET = "cvs"


class StorageError(Exception):
    pass


def _object_url(bucket: str, path: str) -> str:
    safe_path = "/".join(quote(segment, safe="") for segment in path.split("/"))
    return (
        f"{settings.supabase_url.rstrip('/')}/storage/v1/object/"
        f"{quote(bucket, safe='')}/{safe_path}"
    )


def _headers(content_type: str | None = None, *, upsert: bool = False) -> dict[str, str]:
    if not settings.supabase_service_role_key:
        raise StorageError("SUPABASE_SERVICE_ROLE_KEY is not configured")
    headers = {
        "Authorization": f"Bearer {settings.supabase_service_role_key}",
        "apikey": settings.supabase_service_role_key,
    }
    if content_type:
        headers["Content-Type"] = content_type
    if upsert:
        headers["x-upsert"] = "true"
    return headers


def upload_object(bucket: str, path: str, data: bytes, content_type: str) -> None:
    try:
        resp = httpx.post(
            _object_url(bucket, path),
            content=data,
            headers=_headers(content_type, upsert=True),
            timeout=20,
        )
    except httpx.HTTPError as exc:
        raise StorageError("Storage upload request failed") from exc
    if resp.status_code >= 300:
        raise StorageError(f"Storage upload failed ({resp.status_code})")


def download_object(bucket: str, path: str) -> bytes:
    try:
        resp = httpx.get(
            _object_url(bucket, path),
            headers=_headers(),
            timeout=20,
        )
    except httpx.HTTPError as exc:
        raise StorageError("Storage download request failed") from exc
    if resp.status_code >= 300:
        raise StorageError(f"Storage download failed ({resp.status_code})")
    return resp.content


def delete_object(bucket: str, path: str) -> None:
    try:
        resp = httpx.delete(
            _object_url(bucket, path),
            headers=_headers(),
            timeout=20,
        )
    except httpx.HTTPError as exc:
        raise StorageError("Storage delete request failed") from exc
    if resp.status_code not in (200, 204, 404):
        raise StorageError(f"Storage delete failed ({resp.status_code})")


def public_url(bucket: str, path: str) -> str:
    """Only valid for buckets marked public (avatars)."""
    return f"{settings.supabase_url.rstrip('/')}/storage/v1/object/public/{bucket}/{path}"
