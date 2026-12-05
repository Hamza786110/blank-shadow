from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from backend.db import database

@asynccontextmanager
async def lifespan(app: FastAPI):
    database.connect()      # runs at startup
    yield                   # app serves requests here
    database.close()        # runs at shutdown


app = FastAPI(lifespan=lifespan)


@app.get("/")
def home():
    return {"message": "Hello from Blank Shadow"}


@app.get("/health/db")
async def health_db():
    try:
        await database.client.admin.command("ping")
        return {"status": "ok"}
    except Exception as e:
        print(f"DB ping failed: {type(e).__name__}: {e}")
        raise HTTPException(status_code=503, detail="Database unreachable")