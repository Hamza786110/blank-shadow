from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm

from auth.dependencies import get_current_user
from auth.security import create_access_token
from schemas.user import PasswordChange, TokenResponse, UserCreate, UserPublic
from service import auth_service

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