import jwt
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer

from auth.security import decode_access_token
from service.auth_service import get_user_by_id

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


async def get_current_user(token: str = Depends(oauth2_scheme)) -> dict:
    error = HTTPException(
        status_code=401,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_access_token(token)
    except jwt.PyJWTError:
        raise error

    user = await get_user_by_id(payload.get("sub"))
    if user is None:
        raise error
    return user