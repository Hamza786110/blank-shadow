import logging
from fastapi import APIRouter, Depends
from fastapi.concurrency import run_in_threadpool
from fastapi.security import OAuth2PasswordRequestForm
from fastapi import Cookie, Response
from backend.auth.dependencies import get_current_user
from backend.auth.security import create_access_token
from backend.schemas.user import PasswordChange, TokenResponse, UserCreate, UserPublic,ForgotPasswordRequest, ResetPasswordRequest
from backend.service import auth_service , password_reset_service
from backend.service.email_service import send_reset_email
from backend.config import settings
from backend.service import token_service
from fastapi import HTTPException

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserPublic, status_code=201)
async def register(data: UserCreate):
    return await auth_service.register_user(data)


@router.post("/login", response_model=TokenResponse)
async def login(response: Response, form: OAuth2PasswordRequestForm = Depends()):
    user = await auth_service.authenticate_user(form.username, form.password)
    set_refresh_cookie(response, await token_service.issue_refresh_token(str(user["_id"])))
    return TokenResponse(access_token=create_access_token(str(user["_id"])))

@router.get("/me", response_model=UserPublic)
async def me(user: dict = Depends(get_current_user)):
    return auth_service.to_public(user)


@router.patch("/password")
async def update_password(
    data: PasswordChange, user: dict = Depends(get_current_user)
):
    await auth_service.change_password(user, data.old_password, data.new_password)
    return {"message": "Password updated"}


@router.post("/forgot-password")
async def forgot_password(data: ForgotPasswordRequest):
    token = await password_reset_service.create_reset_token(data.email)
    if token:
        try:
            # Send BEFORE answering. On Vercel, work that is still running after the response is paused,
            # so a background task could be cut off and the email would never leave.
            await run_in_threadpool(send_reset_email, data.email, token)
        except Exception:
            logger.exception("Could not send the reset email")   # the user still gets the same answer below
    # same answer whether or not the email exists
    return {"message": "If that email is registered, a reset link has been sent."}

@router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest):
    await password_reset_service.reset_password(data.token, data.new_password)
    return {"message": "Password updated. You can now log in."}

REFRESH_COOKIE = "refresh_token"

def set_refresh_cookie(response: Response, token: str):
    response.set_cookie(
        key=REFRESH_COOKIE,
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        max_age=settings.refresh_token_expire_days * 86400,
        path="/auth",   # cookie is only sent to /auth/* routes
    )

@router.post("/refresh", response_model=TokenResponse)
async def refresh(response: Response, refresh_token: str | None = Cookie(default=None)):
    if not refresh_token:
        raise HTTPException(status_code=401, detail="No refresh token")
    user_id, new_refresh = await token_service.rotate_refresh_token(refresh_token)
    set_refresh_cookie(response, new_refresh)
    return TokenResponse(access_token=create_access_token(user_id))


@router.post("/logout")
async def logout(response: Response, refresh_token: str | None = Cookie(default=None)):
    if refresh_token:
        await token_service.revoke_refresh_token(refresh_token)
    response.delete_cookie(REFRESH_COOKIE, path="/auth")
    return {"message": "Logged out"}
