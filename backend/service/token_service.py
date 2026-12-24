from datetime import datetime, timedelta, timezone

from fastapi import HTTPException

from backend.auth.security import generate_refresh_token, hash_refresh_token
from backend.config import settings
from backend.db.database import get_db 

async def issue_refresh_token(user_id: str) -> str:
    raw = generate_refresh_token()
    await get_db().refresh_tokens.insert_one({
        "token_hash": hash_refresh_token(raw),
        "user_id": user_id,
        "revoked": False,
        "created_at": datetime.now(timezone.utc),
        "expires_at": datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days),
    })
    return raw


async def rotate_refresh_token(raw: str) -> tuple[str, str]:
    """Returns (user_id, new_raw_token). Raises on any problem."""
    token_hash = hash_refresh_token(raw)

    # Atomic: only one request can win the "revoked False -> True" flip
    doc = await get_db().refresh_tokens.find_one_and_update(
        {"token_hash": token_hash, "revoked": False,
         "expires_at": {"$gt": datetime.now(timezone.utc)}},
        {"$set": {"revoked": True}},
    )

    if doc is None:
        # Was it a known token that was already used? That's reuse -> kill the whole family
        old = await get_db().refresh_tokens.find_one({"token_hash": token_hash})
        if old and old["revoked"]:
            await get_db().refresh_tokens.update_many(
                {"user_id": old["user_id"]}, {"$set": {"revoked": True}}
            )
        raise HTTPException(status_code=401, detail="No refresh token")
    new_raw = await issue_refresh_token(doc["user_id"])
    return doc["user_id"], new_raw


async def revoke_refresh_token(raw: str) -> None:
    await get_db().refresh_tokens.update_one(
        {"token_hash": hash_refresh_token(raw)}, {"$set": {"revoked": True}}
    )
