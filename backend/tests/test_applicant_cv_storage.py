import asyncio
import io
from types import SimpleNamespace

from starlette.datastructures import Headers
from starlette.datastructures import UploadFile

from app.api.routes import applicant_profile
from app.services import storage


def test_rebuild_upload_reads_legacy_base64_cv(monkeypatch):
    monkeypatch.setattr(
        applicant_profile,
        "download_object",
        lambda *_: (_ for _ in ()).throw(AssertionError("legacy CV should not use storage")),
    )
    profile = SimpleNamespace(
        id="profile-id",
        cv_storage_path=None,
        cv_base64="Y3YgY29udGVudA==",
        cv_content_type="text/plain",
        cv_filename="resume.txt",
    )

    upload, raw_bytes = applicant_profile._rebuild_upload(profile)

    assert raw_bytes == b"cv content"
    assert upload.filename == "resume.txt"


def test_rebuild_upload_downloads_object_storage_cv(monkeypatch):
    monkeypatch.setattr(
        applicant_profile,
        "download_object",
        lambda bucket, path: b"stored cv",
    )
    profile = SimpleNamespace(
        id="profile-id",
        cv_storage_path="user-id/resume.pdf",
        cv_base64=None,
        cv_content_type="application/pdf",
        cv_filename="resume.pdf",
    )

    upload, raw_bytes = applicant_profile._rebuild_upload(profile)

    assert raw_bytes == b"stored cv"
    assert upload.filename == "resume.pdf"


def test_storage_object_url_quotes_path_segments(monkeypatch):
    monkeypatch.setattr(storage.settings, "supabase_url", "https://example.supabase.co/")

    assert storage._object_url("cvs", "user-id/resume final.pdf") == (
        "https://example.supabase.co/storage/v1/object/cvs/user-id/resume%20final.pdf"
    )


def test_upload_cv_persists_storage_path_instead_of_file_bytes(monkeypatch):
    profile = SimpleNamespace(
        cv_storage_path=None,
        cv_base64="legacy-cv",
        cv_filename=None,
        cv_content_type=None,
        last_ats_score=85,
        embedding=[0.1],
    )
    uploaded = {}

    class Database:
        committed = False

        def commit(self):
            self.committed = True

    monkeypatch.setattr(applicant_profile, "_get_or_create", lambda *_: profile)
    monkeypatch.setattr(
        applicant_profile,
        "extract_text_from_upload",
        lambda *_: "Extracted CV text",
    )
    monkeypatch.setattr(
        applicant_profile,
        "upload_object",
        lambda bucket, path, data, content_type: uploaded.update(
            bucket=bucket,
            path=path,
            data=data,
            content_type=content_type,
        ),
    )
    monkeypatch.setattr(
        applicant_profile,
        "build_summary_from_cv",
        lambda _: "Suggested summary",
    )
    file = UploadFile(
        file=io.BytesIO(b"new cv bytes"),
        filename="resume.txt",
        headers=Headers({"content-type": "text/plain"}),
    )
    db = Database()

    response = asyncio.run(
        applicant_profile.upload_cv(file, user={"sub": "user-id"}, db=db)
    )

    assert response == {
        "ok": True,
        "filename": "resume.txt",
        "suggested_summary": "Suggested summary",
    }
    assert uploaded["bucket"] == "cvs"
    assert uploaded["data"] == b"new cv bytes"
    assert uploaded["path"].startswith("user-id/")
    assert profile.cv_storage_path == uploaded["path"]
    assert profile.cv_base64 is None
    assert db.committed
