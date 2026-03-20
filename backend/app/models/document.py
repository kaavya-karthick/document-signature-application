import uuid
from datetime import datetime
from enum import Enum as PyEnum
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum, Integer, Float
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.core.database import Base

class DocumentStatus(str, PyEnum):
    PENDING = "pending"
    AWAITING_SIGNATURES = "awaiting_signatures"
    COMPLETED = "completed"
    EXPIRED = "expired"
    CANCELLED = "cancelled"

class Document(Base):
    __tablename__ = "documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_path = Column(Text, nullable=False)
    file_size = Column(Integer, nullable=False)
    page_count = Column(Integer, default=1)
    status = Column(Enum(DocumentStatus), default=DocumentStatus.PENDING)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    signed_at = Column(DateTime)
    signed_file_path = Column(Text)

    owner = relationship("User", back_populates="documents")
    signatures = relationship("Signature", back_populates="document", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="document", cascade="all, delete-orphan")
    signing_tokens = relationship("SigningToken", back_populates="document", cascade="all, delete-orphan")

class Signature(Base):
    __tablename__ = "signatures"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    signer_email = Column(String(255), nullable=False)
    signer_name = Column(String(255))
    signature_type = Column(String(50), nullable=False)  # draw, upload, type
    signature_data = Column(Text, nullable=False)  # base64 image or text
    position_x = Column(Float, nullable=False)
    position_y = Column(Float, nullable=False)
    page_number = Column(Integer, nullable=False)
    width = Column(Float, default=150)
    height = Column(Float, default=50)
    signed_at = Column(DateTime, default=datetime.utcnow)
    ip_address = Column(String(45))

    document = relationship("Document", back_populates="signatures")

class SigningToken(Base):
    __tablename__ = "signing_tokens"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    token = Column(String(255), unique=True, index=True, nullable=False)
    signer_email = Column(String(255), nullable=False)
    signer_name = Column(String(255))
    expires_at = Column(DateTime, nullable=False)
    used = Column(Boolean, default=False)
    used_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)

    document = relationship("Document", back_populates="signing_tokens")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_id = Column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    action = Column(String(50), nullable=False)  # viewed, signed, downloaded, etc.
    actor_email = Column(String(255))
    actor_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    ip_address = Column(String(45))
    user_agent = Column(Text)
    details = Column(JSONB)
    created_at = Column(DateTime, default=datetime.utcnow)

    document = relationship("Document", back_populates="audit_logs")
    actor = relationship("User")