# mongodb connection manager, it tells our application where the database is and how to connect to it
from motor.motor_asyncio import AsyncIOMotorClient # mongodb client for async operations
from backend.config import settings # import settings from config.py to access environment variables

client: AsyncIOMotorClient | None = None # client variable to hold the mongodb client instance, initialized as None

def connect()-> None:
    global client # want to modify client outside of this function
    client = AsyncIOMotorClient(settings.mongodb_uri,serverSelectionTimeoutMS=5000) # creates the MongoDB client using the URI obtained from your .env through Pydantic Settings.


def close() -> None:
    if client is not None:
        client.close()


def get_db():
    return client[settings.mongodb_name]

async def create_indexes() -> None:
    await get_db().users.create_index("email", unique=True)
    await get_db().orders.create_index("order_id", unique=True)
    await get_db().orders.create_index([("placed_at", -1)])
    await get_db().password_reset_tokens.create_index("token_hash", unique=True)
    await get_db().password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    col = get_db().refresh_tokens  # adapt: however you reach your database
    await col.create_index("token_hash", unique=True)
    await col.create_index("expires_at", expireAfterSeconds=0)  # MongoDB auto-deletes expired docs
    await col.create_index("user_id")


