from pydantic import BaseModel, Field, validator
from datetime import datetime
from typing import Optional, List
from uuid import UUID
from enum import Enum

class DocumentStatus(str, Enum):
    PENDING = "pending"
    AWAITING_SIGNATURES = "awaiting_signatures"
    COMPLETED = "completed"
    EXPIRED = "expired"
    CANCELLED = "cancelled"

class SignatureBase(BaseModel):
    signer_email: str = Field(..., min_length=1, max_length=255)
    signer_name: Optional[str] = Field(None, max_length=255)
    position_x: float = Field(..., ge=0)
    position_y: float = Field(..., ge=0)
    page_number: int = Field(..., ge=1)
    width: float = Field(default=150, ge=50, le=500)
    height: float = Field(default=50, ge=20, le=200)

class SignatureCreate(SignatureBase):
    signature_type: str = Field(..., regex="^(draw|upload|type)$")
    signature_data: str = Field(..., min_length=1)  # base64 or text

class SignatureResponse(SignatureBase):
    id: UUID
    signature_type: str
    signed_at: datetime
    ip_address: Optional[str]

    class Config:
        from_attributes = True

class DocumentBase(BaseModel):
    filename: str
    original_filename: str

class DocumentCreate(DocumentBase):
    pass

class DocumentResponse(DocumentBase):
    id: UUID
    owner_id: UUID
    file_size: int
    page_count: int
    status: DocumentStatus
    created_at: datetime
    updated_at: datetime
    signed_at: Optional[datetime]
    signatures: List[SignatureResponse] = []

    class Config:
        from_attributes = True

class DocumentListResponse(BaseModel):
    id: UUID
    original_filename: str
    status: DocumentStatus
    created_at: datetime
    page_count: int
    signatures_count: int

    class Config:
        from_attributes = True

class SigningLinkCreate(BaseModel):
    signer_email: str = Field(..., min_length=1, max_length=255)
    signer_name: Optional[str] = Field(None, max_length=255)
    expires_in_hours: int = Field(default=72, ge=1, le=720)

class SigningLinkResponse(BaseModel):
    token: str
    signing_url: str
    expires_at: datetime
    signer_email: str

class SigningData(BaseModel):
    signature_type: str = Field(..., regex="^(draw|upload|type)$")
    signature_data: str = Field(..., min_length=1)
    signer_name: str = Field(..., min_length=1, max_length=255)

class AuditLogResponse(BaseModel):
    id: UUID
    action: str
    actor_email: Optional[str]
    ip_address: Optional[str]
    details: Optional[dict]
    created_at: datetime

    class Config:
        from_attributes = True

class DocumentUploadResponse(BaseModel):
    id: UUID
    original_filename: str
    page_count: int
    status: DocumentStatus
    message: str