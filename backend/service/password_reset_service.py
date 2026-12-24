from datetime import datetime, timedelta, timezone

from fastapi import HTTPException

from backend.auth.security import generate_token, hash_password, hash_token
from backend.config import settings
from backend.db.database import get_db

RESET_COOLDOWN_SECONDS = 60


async def create_reset_token(email: str) -> str | None:
    """Return a raw token if an email should be sent, otherwise None."""
    db = get_db()
    user = await db.users.find_one({"email": email.lower()})
    if not user:
        return None

    now = datetime.now(timezone.utc)
    recent = await db.password_reset_tokens.find_one(
        {
            "user_id": user["_id"],
            "created_at": {"$gt": now - timedelta(seconds=RESET_COOLDOWN_SECONDS)},
        }
    )
    if recent:
        return None  # asked again too soon

    await db.password_reset_tokens.delete_many({"user_id": user["_id"]})

    token = generate_token()
    await db.password_reset_tokens.insert_one(
        {
            "user_id": user["_id"],
            "token_hash": hash_token(token),
            "created_at": now,
            "expires_at": now + timedelta(minutes=settings.reset_token_expire_minutes),
        }
    )
    return token


async def reset_password(token: str, new_password: str) -> None:
    now = datetime.now(timezone.utc)
    # find + delete in one step, so a token can only be used once
    record = await get_db().password_reset_tokens.find_one_and_delete(
        {"token_hash": hash_token(token), "expires_at": {"$gt": now}}
    )
    if not record:
        raise HTTPException(status_code=400, detail="Reset link is invalid or has expired")

    await get_db().users.update_one(
        {"_id": record["user_id"]},
        {"$set": {"password_hash": hash_password(new_password)}},
    )
    # TODO (once refresh tokens exist): revoke all of this user's sessions here
