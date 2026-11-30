"""Supabase Storage service for file uploads (profile photos, chat attachments)."""

from __future__ import annotations

import uuid
from typing import Optional

import httpx

from app.config import settings


class StorageService:
    """Uploads files to a public Supabase Storage bucket via its REST API."""

    def __init__(self) -> None:
        if not (settings.supabase_url and settings.supabase_service_role_key):
            raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.")
        self._base = f"{settings.supabase_url.rstrip('/')}/storage/v1"
        self._bucket = settings.storage_bucket
        self._headers = {
            "Authorization": f"Bearer {settings.supabase_service_role_key}",
            "apikey": settings.supabase_service_role_key,
        }

    def _upload(self, path: str, file_bytes: bytes, content_type: str) -> str:
        resp = httpx.post(
            f"{self._base}/object/{self._bucket}/{path}",
            content=file_bytes,
            headers={**self._headers, "Content-Type": content_type, "x-upsert": "true"},
            timeout=30,
        )
        resp.raise_for_status()
        return f"{self._base}/object/public/{self._bucket}/{path}"

    def upload_profile_photo(
        self, uid: str, file_bytes: bytes, content_type: str
    ) -> str:
        """Upload a profile photo and return its public URL."""
        ext = _ext_from_content_type(content_type)
        return self._upload(f"profiles/{uid}/{uuid.uuid4().hex}{ext}", file_bytes, content_type)

    def upload_chat_attachment(
        self, conversation_id: str, sender_uid: str, file_bytes: bytes, content_type: str
    ) -> str:
        """Upload a chat attachment and return its public URL."""
        ext = _ext_from_content_type(content_type)
        return self._upload(
            f"messages/{conversation_id}/{uuid.uuid4().hex}{ext}", file_bytes, content_type
        )

    def delete_profile_photo(self, uid: str) -> None:
        """Delete all profile photos for a user."""
        resp = httpx.post(
            f"{self._base}/object/list/{self._bucket}",
            json={"prefix": f"profiles/{uid}/", "limit": 1000},
            headers=self._headers,
            timeout=30,
        )
        resp.raise_for_status()
        names = [f"profiles/{uid}/{obj['name']}" for obj in resp.json()]
        if names:
            httpx.request(
                "DELETE",
                f"{self._base}/object/{self._bucket}",
                json={"prefixes": names},
                headers=self._headers,
                timeout=30,
            ).raise_for_status()


def _ext_from_content_type(content_type: str) -> str:
    mapping = {
        # Images
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/gif": ".gif",
        "image/webp": ".webp",
        # Documents
        "application/pdf": ".pdf",
        "application/msword": ".doc",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
        "application/vnd.ms-excel": ".xls",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
        "application/vnd.ms-powerpoint": ".ppt",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
        # Text
        "text/plain": ".txt",
        "text/csv": ".csv",
        # Archives
        "application/zip": ".zip",
        "application/x-zip-compressed": ".zip",
        # Other
        "application/json": ".json",
    }
    return mapping.get(content_type, ".bin")


_storage_service: Optional[StorageService] = None


def get_storage_service() -> StorageService:
    global _storage_service
    if _storage_service is None:
        _storage_service = StorageService()
    return _storage_service
