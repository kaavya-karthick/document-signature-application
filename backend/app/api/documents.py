from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Request
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from uuid import UUID

from app.core.database import get_db
from app.core.logging import get_logger
from app.core.config import get_settings
from app.schemas.document import (
    DocumentResponse, DocumentListResponse, DocumentUploadResponse,
    SigningLinkCreate, SigningLinkResponse, AuditLogResponse
)
from app.services.document_service import DocumentService
from app.auth.dependencies import get_current_user, get_current_verified_user, RateLimiter

router = APIRouter(prefix="/documents", tags=["Documents"])
logger = get_logger(__name__)
settings = get_settings()

@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_verified_user),
    rate_limiter: RateLimiter = Depends(RateLimiter(requests=5, window=60))
):
    """Upload a new PDF document."""
    service = DocumentService(db)
    document = await service.upload_document(file, current_user)

    return DocumentUploadResponse(
        id=document.id,
        original_filename=document.original_filename,
        page_count=document.page_count,
        status=document.status,
        message="Document uploaded successfully"
    )

@router.get("", response_model=List[DocumentListResponse])
async def list_documents(
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get all documents for current user."""
    service = DocumentService(db)
    documents = await service.get_user_documents(current_user)
    return documents

@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get document details."""
    service = DocumentService(db)
    document = await service.get_document(document_id, current_user)

    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )

    return document

@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Delete a document."""
    service = DocumentService(db)
    success = await service.delete_document(document_id, current_user)

    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )

    return None

@router.get("/{document_id}/download")
async def download_document(
    document_id: UUID,
    signed: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Download original or signed document."""
    service = DocumentService(db)
    document = await service.get_document(document_id, current_user)

    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )

    file_path = document.signed_file_path if signed and document.signed_file_path else document.file_path

    if not file_path or not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found"
        )

    return FileResponse(
        path=file_path,
        filename=document.original_filename if not signed else f"signed_{document.original_filename}",
        media_type="application/pdf"
    )

@router.post("/{document_id}/signing-link", response_model=SigningLinkResponse)
async def create_signing_link(
    document_id: UUID,
    data: SigningLinkCreate,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_verified_user)
):
    """Create a secure signing link for a document."""
    service = DocumentService(db)
    result = await service.create_signing_link(document_id, data, current_user)

    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )

    return result

@router.get("/{document_id}/audit", response_model=List[AuditLogResponse])
async def get_audit_logs(
    document_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get audit logs for a document."""
    service = DocumentService(db)
    logs = await service.get_audit_logs(document_id, current_user)
    return logs