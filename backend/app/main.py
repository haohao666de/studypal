from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analytics as analytics_api
from app.api import auth as auth_api
from app.api import chat as chat_api
from app.api import health as health_api
from app.api import users as users_api
from app.config import settings


def create_app() -> FastAPI:
    app = FastAPI(title="StudyPal API", version="0.1.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_api.router)
    app.include_router(auth_api.router)
    app.include_router(users_api.router)
    app.include_router(chat_api.router)
    app.include_router(analytics_api.router)
    return app


app = create_app()
