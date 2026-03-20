import os
import uuid
import base64
import io
from datetime import datetime, timedelta
from typing import List, Optional, Tuple
from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
from fastapi import UploadFile, HTTPException, status
from PyPDF2 import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from PIL import Image

from app.models.document import Document, Signature, SigningToken, AuditLog, DocumentStatus
from app.models.user import User
from app.schemas.document import (
    DocumentCreate, SignatureCreate, SigningLinkCreate, 
    DocumentResponse, DocumentListResponse, SigningLinkResponse
)
from app.auth.security import create_signing_token, generate_secure_token
from app.core.config import get_settings
from app.core.logging import get_logger

settings = get_settings()
logger = get_logger(__name__)

class DocumentService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.upload_dir = Path(settings.UPLOAD_DIR)
        self.upload_dir.mkdir(parents=True, exist_ok=True)

    async def upload_document(
        self, 
        file: UploadFile, 
        user: User
    ) -> Document:
        """Handle document upload with validation and processing."""

        # Validate file type
        if file.content_type != "application/pdf":
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="Only PDF files are allowed"
            )

        # Validate file size (read first chunk to check)
        content = await file.read(settings.MAX_FILE_SIZE + 1)
        if len(content) > settings.MAX_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File size exceeds maximum of {settings.MAX_FILE_SIZE // (1024*1024)}MB"
            )

        # Generate unique filename
        file_id = str(uuid.uuid4())
        filename = f"{file_id}.pdf"
        file_path = self.upload_dir / filename

        # Save file
        try:
            async with aiofiles.open(file_path, 'wb') as out:
                await out.write(content)
                # Continue reading if there's more
                while chunk := await file.read(1024 * 1024):  # 1MB chunks
                    await out.write(chunk)
        except Exception as e:
            if file_path.exists():
                file_path.unlink()
            logger.error("file_upload_failed", error=str(e), user_id=str(user.id))
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to save file"
            )
        finally:
            await file.close()

        # Get page count
        try:
            reader = PdfReader(str(file_path))
            page_count = len(reader.pages)
        except Exception:
            page_count = 1

        # Create database record
        document = Document(
            owner_id=user.id,
            filename=filename,
            original_filename=file.filename,
            file_path=str(file_path),
            file_size=len(content),
            page_count=page_count,
            status=DocumentStatus.PENDING
        )

        self.db.add(document)
        await self.db.flush()

        # Log audit
        await self._create_audit_log(
            document.id, 
            "document_uploaded", 
            user.email, 
            user.id,
            {"filename": file.filename, "size": len(content), "pages": page_count}
        )

        logger.info(
            "document_uploaded",
            document_id=str(document.id),
            user_id=str(user.id),
            filename=file.filename
        )

        return document

    async def get_user_documents(self, user: User) -> List[DocumentListResponse]:
        """Get all documents for a user."""
        result = await self.db.execute(
            select(Document).where(Document.owner_id == user.id).order_by(Document.created_at.desc())
        )
        documents = result.scalars().all()

        return [
            DocumentListResponse(
                id=doc.id,
                original_filename=doc.original_filename,
                status=doc.status,
                created_at=doc.created_at,
                page_count=doc.page_count,
                signatures_count=len(doc.signatures)
            )
            for doc in documents
        ]

    async def get_document(self, document_id: uuid.UUID, user: User) -> Optional[Document]:
        """Get a specific document if owned by user."""
        result = await self.db.execute(
            select(Document).where(
                and_(Document.id == document_id, Document.owner_id == user.id)
            )
        )
        return result.scalar_one_or_none()

    async def delete_document(self, document_id: uuid.UUID, user: User) -> bool:
        """Delete a document and its file."""
        document = await self.get_document(document_id, user)
        if not document:
            return False

        # Delete file
        file_path = Path(document.file_path)
        if file_path.exists():
            file_path.unlink()

        # Delete signed file if exists
        if document.signed_file_path:
            signed_path = Path(document.signed_file_path)
            if signed_path.exists():
                signed_path.unlink()

        # Delete from database (cascade will handle related records)
        await self.db.delete(document)

        await self._create_audit_log(
            document_id,
            "document_deleted",
            user.email,
            user.id,
            {"filename": document.original_filename}
        )

        logger.info("document_deleted", document_id=str(document_id), user_id=str(user.id))
        return True

    async def create_signing_link(
        self, 
        document_id: uuid.UUID, 
        data: SigningLinkCreate, 
        user: User
    ) -> Optional[SigningLinkResponse]:
        """Create a secure signing link for a document."""
        document = await self.get_document(document_id, user)
        if not document:
            return None

        # Generate secure token
        token = generate_secure_token(32)
        expires_at = datetime.utcnow() + timedelta(hours=data.expires_in_hours)

        signing_token = SigningToken(
            document_id=document_id,
            token=token,
            signer_email=data.signer_email,
            signer_name=data.signer_name,
            expires_at=expires_at
        )

        self.db.add(signing_token)

        # Update document status
        document.status = DocumentStatus.AWAITING_SIGNATURES

        # Create JWT token for signing
        jwt_token = create_signing_token(str(document_id), data.signer_email)
        signing_url = f"{settings.FRONTEND_URL}/sign/{jwt_token}"

        await self._create_audit_log(
            document_id,
            "signing_link_created",
            user.email,
            user.id,
            {"signer_email": data.signer_email, "token": token}
        )

        return SigningLinkResponse(
            token=jwt_token,
            signing_url=signing_url,
            expires_at=expires_at,
            signer_email=data.signer_email
        )

    async def get_document_by_signing_token(self, token: str) -> Optional[Tuple[Document, str]]:
        """Get document by signing token (for public signing)."""
        from app.auth.security import verify_signing_token

        payload = verify_signing_token(token)
        if not payload:
            return None

        document_id = payload.get("document_id")
        signer_email = payload.get("signer_email")

        result = await self.db.execute(
            select(Document).where(Document.id == uuid.UUID(document_id))
        )
        document = result.scalar_one_or_none()

        if not document or document.status == DocumentStatus.COMPLETED:
            return None

        return document, signer_email

    async def add_signature(
        self,
        document_id: uuid.UUID,
        data: SignatureCreate,
        signer_email: str,
        ip_address: Optional[str] = None
    ) -> Optional[Signature]:
        """Add a signature to a document."""
        result = await self.db.execute(
            select(Document).where(Document.id == document_id)
        )
        document = result.scalar_one_or_none()

        if not document:
            return None

        # Create signature record
        signature = Signature(
            document_id=document_id,
            signer_email=signer_email,
            signer_name=data.signer_name,
            signature_type=data.signature_type,
            signature_data=data.signature_data,
            position_x=data.position_x,
            position_y=data.position_y,
            page_number=data.page_number,
            width=data.width,
            height=data.height,
            ip_address=ip_address
        )

        self.db.add(signature)

        # Update document status
        document.status = DocumentStatus.COMPLETED
        document.signed_at = datetime.utcnow()

        # Generate signed PDF
        await self._generate_signed_pdf(document, signature)

        await self._create_audit_log(
            document_id,
            "document_signed",
            signer_email,
            None,
            {"signature_type": data.signature_type, "page": data.page_number}
        )

        return signature

    async def _generate_signed_pdf(self, document: Document, signature: Signature):
        """Generate final PDF with embedded signature."""
        try:
            # Read original PDF
            reader = PdfReader(document.file_path)
            writer = PdfWriter()

            # Create signature overlay
            packet = io.BytesIO()
            can = canvas.Canvas(packet, pagesize=letter)

            # Convert signature data to image
            if signature.signature_type in ["draw", "upload"]:
                # Decode base64 image
                img_data = base64.b64decode(signature.signature_data.split(',')[1] if ',' in signature.signature_data else signature.signature_data)
                img = Image.open(io.BytesIO(img_data))

                # Save to temporary file
                temp_img = io.BytesIO()
                img.save(temp_img, format='PNG')
                temp_img.seek(0)

                # Draw image at position (convert coordinates)
                # PDF coordinates: (0,0) is bottom-left
                page_height = float(reader.pages[signature.page_number - 1].mediabox.height)
                x = signature.position_x
                y = page_height - signature.position_y - signature.height

                can.drawImage(temp_img, x, y, width=signature.width, height=signature.height, mask='auto')
            else:
                # Typed signature
                page_height = float(reader.pages[signature.page_number - 1].mediabox.height)
                x = signature.position_x
                y = page_height - signature.position_y - (signature.height / 2)

                can.setFont("Helvetica-Bold", 16)
                can.setFillColorRGB(0, 0, 0.5)
                can.drawString(x, y, signature.signature_data)

            can.showPage()
            can.save()

            # Merge overlay with original
            packet.seek(0)
            overlay_pdf = PdfReader(packet)

            for i, page in enumerate(reader.pages):
                if i == signature.page_number - 1:
                    page.merge_page(overlay_pdf.pages[0])
                writer.add_page(page)

            # Save signed PDF
            signed_filename = f"signed_{document.filename}"
            signed_path = self.upload_dir / signed_filename

            with open(signed_path, 'wb') as output_file:
                writer.write(output_file)

            document.signed_file_path = str(signed_path)

            logger.info(
                "signed_pdf_generated",
                document_id=str(document.id),
                signature_id=str(signature.id)
            )

        except Exception as e:
            logger.error("signed_pdf_generation_failed", error=str(e), document_id=str(document.id))
            raise

    async def get_audit_logs(self, document_id: uuid.UUID, user: User) -> List[AuditLog]:
        """Get audit logs for a document."""
        document = await self.get_document(document_id, user)
        if not document:
            return []

        result = await self.db.execute(
            select(AuditLog)
            .where(AuditLog.document_id == document_id)
            .order_by(AuditLog.created_at.desc())
        )
        return result.scalars().all()

    async def _create_audit_log(
        self, 
        document_id: uuid.UUID, 
        action: str, 
        actor_email: str,
        actor_id: Optional[uuid.UUID] = None,
        details: Optional[dict] = None
    ):
        """Create an audit log entry."""
        log = AuditLog(
            document_id=document_id,
            action=action,
            actor_email=actor_email,
            actor_id=actor_id,
            details=details
        )
        self.db.add(log)
        await self.db.flush()

# Import aiofiles at the top
import aiofiles