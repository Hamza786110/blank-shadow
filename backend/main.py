from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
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

@app.get("/health/db")
async def health_db():
    try:
        await database.client.admin.command("ping")
        return {"status": "ok"}
    except Exception as e:
        print(f"DB ping failed: {type(e).__name__}: {e}")
        raise HTTPException(status_code=503, detail="Database unreachable")


# Serve the website from this same app, so the whole project runs on ONE port (8000):
#   http://localhost:8000/            the site (frontend/index.html)
#   http://localhost:8000/docs        the API docs
# This must stay the LAST thing in the file: it answers every path the API routes above did not.
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
if FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="site")