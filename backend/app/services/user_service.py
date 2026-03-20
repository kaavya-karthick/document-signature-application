import uuid
from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from fastapi import HTTPException, status

from app.models.user import User, UserSession, PasswordResetToken
from app.schemas.user import UserCreate, UserLogin, PasswordResetRequest, PasswordResetConfirm
from app.auth.security import (
    get_password_hash, verify_password, create_access_token, 
    create_refresh_token, generate_secure_token
)
from app.core.config import get_settings
from app.core.logging import get_logger
from app.core.redis import get_redis

settings = get_settings()
logger = get_logger(__name__)

class UserService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_user(self, user_data: UserCreate) -> User:
        """Create a new user with hashed password."""
        # Check if email exists
        result = await self.db.execute(select(User).where(User.email == user_data.email))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )

        # Create user
        user = User(
            email=user_data.email,
            hashed_password=get_password_hash(user_data.password),
            full_name=user_data.full_name,
            is_verified=False  # Require email verification
        )

        self.db.add(user)
        await self.db.flush()

        # TODO: Send verification email
        logger.info("user_created", user_id=str(user.id), email=user.email)

        return user

    async def authenticate_user(self, login_data: UserLogin) -> Optional[User]:
        """Authenticate user and return user if valid."""
        result = await self.db.execute(select(User).where(User.email == login_data.email))
        user = result.scalar_one_or_none()

        if not user:
            return None

        if not verify_password(login_data.password, user.hashed_password):
            return None

        return user

    async def create_tokens(self, user: User, ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> dict:
        """Create access and refresh tokens."""
        access_token = create_access_token({"sub": str(user.id)})
        refresh_token = create_refresh_token({"sub": str(user.id)})

        # Store refresh token in database
        session = UserSession(
            user_id=user.id,
            refresh_token=refresh_token,
            expires_at=datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
            ip_address=ip_address,
            user_agent=user_agent
        )
        self.db.add(session)
        await self.db.flush()

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        }

    async def refresh_access_token(self, refresh_token: str) -> Optional[dict]:
        """Refresh access token using refresh token."""
        from app.auth.security import decode_token

        payload = decode_token(refresh_token)
        if not payload or payload.get("type") != "refresh":
            return None

        # Check if session exists and is valid
        result = await self.db.execute(
            select(UserSession).where(
                and_(
                    UserSession.refresh_token == refresh_token,
                    UserSession.expires_at > datetime.utcnow()
                )
            )
        )
        session = result.scalar_one_or_none()

        if not session:
            return None

        # Get user
        result = await self.db.execute(select(User).where(User.id == session.user_id))
        user = result.scalar_one_or_none()

        if not user or not user.is_active:
            return None

        # Create new access token
        access_token = create_access_token({"sub": str(user.id)})

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        }

    async def logout(self, refresh_token: str):
        """Invalidate refresh token."""
        result = await self.db.execute(
            select(UserSession).where(UserSession.refresh_token == refresh_token)
        )
        session = result.scalar_one_or_none()

        if session:
            await self.db.delete(session)

        # Also add to Redis blacklist
        redis = await get_redis()
        await redis.setex(f"blacklist:{refresh_token}", settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400, "1")

    async def request_password_reset(self, data: PasswordResetRequest) -> bool:
        """Create password reset token and send email."""
        result = await self.db.execute(select(User).where(User.email == data.email))
        user = result.scalar_one_or_none()

        if not user:
            return False  # Don't reveal if email exists

        # Invalidate old tokens
        await self.db.execute(
            select(PasswordResetToken).where(
                and_(
                    PasswordResetToken.user_id == user.id,
                    PasswordResetToken.used == False
                )
            )
        )

        # Create new token
        token = generate_secure_token(32)
        reset_token = PasswordResetToken(
            user_id=user.id,
            token=token,
            expires_at=datetime.utcnow() + timedelta(hours=24)
        )

        self.db.add(reset_token)
        await self.db.flush()

        # TODO: Send password reset email
        logger.info("password_reset_requested", user_id=str(user.id))

        return True

    async def reset_password(self, data: PasswordResetConfirm) -> bool:
        """Reset password using token."""
        result = await self.db.execute(
            select(PasswordResetToken).where(
                and_(
                    PasswordResetToken.token == data.token,
                    PasswordResetToken.expires_at > datetime.utcnow(),
                    PasswordResetToken.used == False
                )
            )
        )
        reset_token = result.scalar_one_or_none()

        if not reset_token:
            return False

        # Update password
        result = await self.db.execute(select(User).where(User.id == reset_token.user_id))
        user = result.scalar_one_or_none()

        if not user:
            return False

        user.hashed_password = get_password_hash(data.new_password)
        reset_token.used = True

        # Invalidate all sessions
        await self.db.execute(
            select(UserSession).where(UserSession.user_id == user.id)
        )

        logger.info("password_reset_completed", user_id=str(user.id))
        return True

    async def get_user_by_id(self, user_id: uuid.UUID) -> Optional[User]:
        """Get user by ID."""
        result = await self.db.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()