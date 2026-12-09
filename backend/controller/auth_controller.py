from fastapi import APIRouter, Depends,BackgroundTasks
from fastapi.security import OAuth2PasswordRequestForm

from auth.dependencies import get_current_user
from auth.security import create_access_token
from schemas.user import PasswordChange, TokenResponse, UserCreate, UserPublic,ForgotPasswordRequest, ResetPasswordRequest
from service import auth_service , password_reset_service
from service.email_service import send_reset_email

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserPublic, status_code=201)
async def register(data: UserCreate):
    return await auth_service.register_user(data)


@router.post("/login", response_model=TokenResponse)
async def login(form: OAuth2PasswordRequestForm = Depends()):
    # Swagger's login form calls the email field "username"
    user = await auth_service.authenticate_user(form.username, form.password)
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
async def forgot_password(data: ForgotPasswordRequest, background_tasks: BackgroundTasks):
    token = await password_reset_service.create_reset_token(data.email)
    if token:
        background_tasks.add_task(send_reset_email, data.email, token)
    # same answer whether or not the email exists
    return {"message": "If that email is registered, a reset link has been sent."}


@router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest):
    await password_reset_service.reset_password(data.token, data.new_password)
    return {"message": "Password updated. You can now log in."}