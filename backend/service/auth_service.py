from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError
from datetime import datetime,timezone
from backend.auth.security import DUMMY_HASH, hash_password, verify_password
from backend.db.database import get_db
from backend.schemas.user import UserCreate
from backend.config import settings


def to_public(user: dict) -> dict:
    is_admin = user.get("email", "").lower() == settings.admin_email.lower()
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "role": "admin" if is_admin else user["role"],
        "created_at": user["created_at"],
    }


async def register_user(data: UserCreate) -> dict:
    doc = {
        "name": data.name,
        "email": data.email.lower(),
        "password_hash": hash_password(data.password),
        "role": "user",
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = await get_db().users.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="Email already registered")
    doc["_id"] = result.inserted_id
    return to_public(doc)


async def authenticate_user(email: str, password: str) -> dict:
    user = await get_db().users.find_one({"email": email.lower()})
    stored_hash = user.get("password_hash") if user else None

    # Always run one verify, so timing doesn't reveal whether the email exists
    is_valid = verify_password(password, stored_hash or DUMMY_HASH)

    if not user or not stored_hash or not is_valid:
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


async def get_user_by_id(user_id: str | None) -> dict | None:
    try:
        oid = ObjectId(user_id)
    except (InvalidId, TypeError):
        return None
    return await get_db().users.find_one({"_id": oid})


async def change_password(user: dict, old_password: str, new_password: str) -> None:
    stored_hash = user.get("password_hash")
    if not stored_hash:
        raise HTTPException(status_code=400, detail="This account has no password set")
    if not verify_password(old_password, stored_hash):
        raise HTTPException(status_code=400, detail="Old password is incorrect")
    await get_db().users.update_one(
        {"_id": user["_id"]},
        {"$set": {"password_hash": hash_password(new_password)}},
    )
