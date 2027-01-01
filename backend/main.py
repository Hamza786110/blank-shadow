from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from backend.controller import auth_controller, order_controller
from backend.db import database
from fastapi.middleware.cors import CORSMiddleware
from backend.config import settings

@asynccontextmanager
async def lifespan(app: FastAPI):
    database.connect()
    await database.create_indexes()
    yield
    database.close()


app = FastAPI(lifespan=lifespan,docs_url="/docs" if settings.show_docs else None)
app.include_router(auth_controller.router)
app.include_router(order_controller.router)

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


class SiteFiles(StaticFiles):
    # Without this header a browser may keep an OLD copy of a script for hours after you edit it.
    # "no-cache" means: always ask the server first. If the file is unchanged the answer is a tiny 304.
    async def get_response(self, path, scope):
        response = await super().get_response(path, scope)
        response.headers["Cache-Control"] = "no-cache"
        return response


FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
if FRONTEND_DIR.is_dir():
    app.mount("/", SiteFiles(directory=FRONTEND_DIR, html=True), name="site")
