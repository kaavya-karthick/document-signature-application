from fastapi import APIRouter
from app.api import auth, documents, signing

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(documents.router)
api_router.include_router(signing.router)

__all__ = ["api_router"]