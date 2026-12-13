from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, EmailStr, Field
from ..rate_limit import limiter
from ..supabase_client import AuthUser, SupabaseGateway, get_current_user, get_supabase

router = APIRouter(prefix="/api/auth", tags=["auth"])


class SignUpBody(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6)


class LoginBody(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class SessionOut(BaseModel):
    access_token: str
    user: dict


@router.post("/signup", response_model=SessionOut)
@limiter.limit("5/minute")
async def signup(
    request: Request,
    body: SignUpBody,
    supabase: SupabaseGateway = Depends(get_supabase),
):
    data = await supabase.sign_up(body.name.strip(), body.email, body.password)
    token = data.get("access_token") or (data.get("session") or {}).get("access_token", "")
    user = data.get("user") or {}
    return SessionOut(
        access_token=token,
        user={
            "id": user.get("id", ""),
            "email": user.get("email", body.email),
            "full_name": (user.get("user_metadata") or {}).get("full_name", body.name.strip()),
        },
    )


@router.post("/login", response_model=SessionOut)
@limiter.limit("5/minute")
async def login(
    request: Request,
    body: LoginBody,
    supabase: SupabaseGateway = Depends(get_supabase),
):
    data = await supabase.sign_in(body.email, body.password)
    user = data.get("user") or {}
    return SessionOut(
        access_token=data.get("access_token", ""),
        user={
            "id": user.get("id", ""),
            "email": user.get("email", body.email),
            "full_name": (user.get("user_metadata") or {}).get("full_name", ""),
        },
    )


@router.get("/me")
async def me(user: AuthUser = Depends(get_current_user)):
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
    }
