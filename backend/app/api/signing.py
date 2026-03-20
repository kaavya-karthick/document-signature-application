from fastapi import APIRouter, Depends, HTTPException, status, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

from app.core.database import get_db
from app.core.logging import get_logger
from app.schemas.document import SigningData, DocumentResponse
from app.services.document_service import DocumentService
from app.auth.security import verify_signing_token

router = APIRouter(prefix="/sign", tags=["Signing"])
logger = get_logger(__name__)

@router.get("/{token}")
async def get_signing_document(
    token: str,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """Get document for signing (public endpoint, no auth required)."""
    service = DocumentService(db)
    result = await service.get_document_by_signing_token(token)

    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or expired signing link"
        )

    document, signer_email = result

    # Log view
    await service._create_audit_log(
        document.id,
        "document_viewed",
        signer_email,
        None,
        {"ip": request.client.host, "token": token[:10] + "..."}
    )

    return {
        "document": {
            "id": document.id,
            "original_filename": document.original_filename,
            "page_count": document.page_count,
            "status": document.status
        },
        "signer_email": signer_email,
        "token": token
    }

@router.post("/{token}", status_code=status.HTTP_200_OK)
async def sign_document(
    token: str,
    data: SigningData,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """Submit signature for document (public endpoint)."""
    # Verify token
    payload = verify_signing_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )

    from uuid import UUID
    document_id = UUID(payload.get("document_id"))
    signer_email = payload.get("signer_email")

    service = DocumentService(db)

    # Create signature
    from app.schemas.document import SignatureCreate
    sig_data = SignatureCreate(
        signer_email=signer_email,
        signer_name=data.signer_name,
        signature_type=data.signature_type,
        signature_data=data.signature_data,
        position_x=100,  # Default position, should come from frontend
        position_y=100,
        page_number=1,
        width=150,
        height=50
    )

    signature = await service.add_signature(
        document_id,
        sig_data,
        signer_email,
        ip_address=request.client.host
    )

    if not signature:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to add signature"
        )

    return {
        "message": "Document signed successfully",
        "signature_id": str(signature.id),
        "signed_at": signature.signed_at
    }