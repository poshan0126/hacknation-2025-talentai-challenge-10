from datetime import datetime, timedelta
from typing import Optional
import bcrypt
import jwt
from sqlalchemy.orm import Session
import logging

from ..database.models import RecruiterDB
from ..schemas.recruiter import RecruiterCreate, RecruiterLogin
from candidate_recommendation.database.connection import get_db

logger = logging.getLogger(__name__)

# Configuration (should be in environment variables)
SECRET_KEY = "your-secret-key-here"  # TODO: Move to env
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours


class AuthService:
    @staticmethod
    def hash_password(password: str) -> str:
        """Hash a password using bcrypt"""
        salt = bcrypt.gensalt()
        hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
        return hashed.decode('utf-8')
    
    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """Verify a password against its hash"""
        return bcrypt.checkpw(
            plain_password.encode('utf-8'),
            hashed_password.encode('utf-8')
        )
    
    @staticmethod
    def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
        """Create a JWT access token"""
        to_encode = data.copy()
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        
        to_encode.update({"exp": expire})
        encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
        return encoded_jwt
    
    @staticmethod
    def decode_access_token(token: str) -> Optional[dict]:
        """Decode and verify a JWT token"""
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            return payload
        except jwt.ExpiredSignatureError:
            logger.error("Token has expired")
            return None
        except jwt.InvalidTokenError as e:
            logger.error(f"Invalid token: {e}")
            return None
    
    @staticmethod
    def authenticate_recruiter(db: Session, email: str, password: str) -> Optional[RecruiterDB]:
        """Authenticate a recruiter by email and password"""
        recruiter = db.query(RecruiterDB).filter(
            RecruiterDB.email == email
        ).first()
        
        if not recruiter:
            return None
        
        if not AuthService.verify_password(password, recruiter.password_hash):
            return None
        
        # Update last login
        recruiter.last_login = datetime.utcnow()
        db.commit()
        
        return recruiter
    
    @staticmethod
    def get_current_recruiter(db: Session, token: str) -> Optional[RecruiterDB]:
        """Get the current recruiter from a JWT token"""
        payload = AuthService.decode_access_token(token)
        if not payload:
            return None
        
        recruiter_id = payload.get("sub")
        if not recruiter_id:
            return None
        
        recruiter = db.query(RecruiterDB).filter(
            RecruiterDB.id == recruiter_id,
            RecruiterDB.is_active == True
        ).first()
        
        return recruiter