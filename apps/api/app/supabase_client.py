from typing import Any
import httpx
from fastapi import Depends, Header, HTTPException
from pydantic import BaseModel
from .config import Settings, get_settings


class AuthUser(BaseModel):
    id: str
    email: str
    full_name: str = ""
    access_token: str


class SupabaseGateway:
    """Thin async gateway over Supabase Auth and PostgREST."""

    def __init__(self, settings: Settings) -> None:
        self.url = settings.supabase_url.rstrip("/")
        self.anon_key = settings.supabase_anon_key
        self.service_key = settings.supabase_service_role_key or settings.supabase_anon_key

    def _ensure_configured(self) -> None:
        if not self.url or not self.anon_key:
            raise HTTPException(
                status_code=503,
                detail="Supabase is not configured on the backend.",
            )

    def _auth_headers(self) -> dict[str, str]:
        return {
            "apikey": self.anon_key,
            "Content-Type": "application/json",
        }

    def _rest_headers(self, prefer: str | None = None) -> dict[str, str]:
        headers = {
            "apikey": self.service_key,
            "Authorization": f"Bearer {self.service_key}",
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        return headers

    async def sign_up(self, name: str, email: str, password: str) -> dict[str, Any]:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{self.url}/auth/v1/signup",
                headers=self._auth_headers(),
                json={
                    "email": email,
                    "password": password,
                    "data": {"full_name": name},
                },
            )
        if resp.status_code >= 400:
            detail = resp.json().get("msg") or resp.json().get("error_description") or "Signup failed"
            raise HTTPException(status_code=resp.status_code, detail=detail)
        return resp.json()

    async def sign_in(self, email: str, password: str) -> dict[str, Any]:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{self.url}/auth/v1/token?grant_type=password",
                headers=self._auth_headers(),
                json={"email": email, "password": password},
            )
        if resp.status_code >= 400:
            detail = resp.json().get("error_description") or resp.json().get("msg") or "Invalid credentials"
            raise HTTPException(status_code=401, detail=detail)
        return resp.json()

    async def get_user_from_token(self, token: str) -> AuthUser:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                f"{self.url}/auth/v1/user",
                headers={
                    "apikey": self.anon_key,
                    "Authorization": f"Bearer {token}",
                },
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=401, detail="Invalid or expired session token.")
        data = resp.json()
        meta = data.get("user_metadata") or {}
        return AuthUser(
            id=data["id"],
            email=data.get("email", ""),
            full_name=meta.get("full_name", ""),
            access_token=token,
        )

    async def rest_get(self, path: str, params: dict[str, str] | None = None) -> list[dict[str, Any]]:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{self.url}/rest/v1/{path}",
                headers=self._rest_headers(),
                params=params,
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail=f"Database query failed: {resp.text}")
        return resp.json()

    async def rest_post(
        self,
        path: str,
        payload: dict[str, Any] | list[dict[str, Any]],
        prefer: str = "return=representation",
    ) -> list[dict[str, Any]]:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{self.url}/rest/v1/{path}",
                headers=self._rest_headers(prefer=prefer),
                json=payload,
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail=f"Database write failed: {resp.text}")
        return resp.json() if resp.text else []

    async def rest_patch(
        self,
        path: str,
        params: dict[str, str],
        payload: dict[str, Any],
    ) -> list[dict[str, Any]]:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.patch(
                f"{self.url}/rest/v1/{path}",
                headers=self._rest_headers(prefer="return=representation"),
                params=params,
                json=payload,
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail=f"Database update failed: {resp.text}")
        return resp.json() if resp.text else []

    async def rest_delete(self, path: str, params: dict[str, str]) -> None:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.delete(
                f"{self.url}/rest/v1/{path}",
                headers=self._rest_headers(),
                params=params,
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail=f"Database delete failed: {resp.text}")

    async def upload_storage_object(
        self,
        bucket: str,
        object_path: str,
        content: bytes,
        content_type: str = "image/jpeg",
    ) -> str:
        self._ensure_configured()
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                f"{self.url}/storage/v1/object/{bucket}/{object_path}",
                headers={
                    "apikey": self.service_key,
                    "Authorization": f"Bearer {self.service_key}",
                    "Content-Type": content_type,
                    "x-upsert": "true",
                },
                content=content,
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail=f"Storage upload failed: {resp.text}")
        return f"{bucket}/{object_path}"


def get_supabase(settings: Settings = Depends(get_settings)) -> SupabaseGateway:
    return SupabaseGateway(settings)


async def get_current_user(
    authorization: str | None = Header(default=None),
    supabase: SupabaseGateway = Depends(get_supabase),
) -> AuthUser:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token.")
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Missing bearer token.")
    return await supabase.get_user_from_token(token)
