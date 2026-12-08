from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from controller import auth_controller
from db import database


@asynccontextmanager
async def lifespan(app: FastAPI):
    database.connect()
    await database.create_indexes()
    yield
    database.close()


app = FastAPI(lifespan=lifespan)
app.include_router(auth_controller.router)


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