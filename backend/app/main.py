from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
import sys

from .core.config import get_settings
from .core.database import get_prisma, close_prisma
from .api import auth, movies, recommendations, taste
from .services.tmdb import tmdb_service
from .services.embeddings import embedding_service
from .services.recommender import recommender_service

settings = get_settings()

logger.remove()
logger.add(sys.stderr, level=settings.log_level)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting CineMind backend...")
    await get_prisma()
    logger.info("Database connected")

    yield

    logger.info("Shutting down CineMind backend...")
    await tmdb_service.close()
    await embedding_service.close()
    await recommender_service.close()
    await close_prisma()
    logger.info("Shutdown complete")


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(movies.router)
app.include_router(recommendations.router)
app.include_router(taste.router)


@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": settings.app_version}


@app.get("/")
async def root():
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
    }