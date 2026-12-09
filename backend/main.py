from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from controller import auth_controller
from db import database
from fastapi.middleware.cors import CORSMiddleware
from config import settings

@asynccontextmanager
async def lifespan(app: FastAPI):
    database.connect()
    await database.create_indexes()
    yield
    database.close()


app = FastAPI(lifespan=lifespan)
app.include_router(auth_controller.router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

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