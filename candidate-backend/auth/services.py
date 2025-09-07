from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from jose import JWTError, jwt
from passlib.context import CryptContext
import os
from dotenv import load_dotenv
import json
import uuid

load_dotenv()

# Configuration
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-this-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class AuthService:
    """Service for handling authentication operations"""
    
    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """Verify a password against its hash"""
        return pwd_context.verify(plain_password, hashed_password)
    
    @staticmethod
    def get_password_hash(password: str) -> str:
        """Hash a password"""
        return pwd_context.hash(password)
    
    @staticmethod
    def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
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
    def decode_token(token: str) -> Optional[Dict[str, Any]]:
        """Decode and validate a JWT token"""
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            return payload
        except JWTError:
            return None
    
    @staticmethod
    def authenticate_candidate(conn, email: str, password: str):
        """Authenticate a candidate by email and password"""
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM candidates WHERE email = ?",
            (email,)
        )
        row = cursor.fetchone()
        
        if not row:
            return None
        
        if not AuthService.verify_password(password, row['hashed_password']):
            return None
        
        return dict(row)
    
    @staticmethod
    def get_current_candidate(conn, token: str):
        """Get candidate from a valid token"""
        payload = AuthService.decode_token(token)
        if payload is None:
            return None
        
        candidate_id = payload.get("sub")
        if candidate_id is None:
            return None
        
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM candidates WHERE id = ?",
            (candidate_id,)
        )
        row = cursor.fetchone()
        
        if row:
            return dict(row)
        return None
    
    @staticmethod
    def create_candidate(conn, candidate_data: dict) -> dict:
        """Create a new candidate in the database"""
        candidate_id = str(uuid.uuid4())
        cursor = conn.cursor()
        
        # Prepare JSON fields
        skills = json.dumps(candidate_data.get('skills', []))
        industries = json.dumps(candidate_data.get('industries', []))
        certifications = json.dumps(candidate_data.get('certifications', []))
        education = json.dumps(candidate_data.get('education', []))
        notification_preferences = json.dumps(candidate_data.get('notification_preferences', {
            "email_notifications": True,
            "job_recommendations": True,
            "challenge_updates": True,
            "recruiter_messages": True,
            "weekly_digest": True
        }))
        
        cursor.execute("""
            INSERT INTO candidates (
                id, user_id, email, hashed_password, first_name, last_name,
                phone, current_title, years_of_experience, location,
                skills, industries, certifications, education,
                anonymous_mode, notification_preferences, created_at,
                display_name, total_score, challenges_completed, challenges_attempted,
                average_score, highest_score, total_bugs_found, total_bugs_missed,
                average_time_seconds, last_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        """, (
            candidate_id,
            candidate_id,  # Use same ID for user_id
            candidate_data['email'],
            candidate_data['hashed_password'],
            candidate_data['first_name'],
            candidate_data['last_name'],
            candidate_data.get('phone'),
            candidate_data.get('current_title'),
            candidate_data.get('years_of_experience', 0),
            candidate_data.get('location'),
            skills,
            industries,
            certifications,
            education,
            candidate_data.get('anonymous_mode', 1),
            notification_preferences,
            f"{candidate_data['first_name']} {candidate_data['last_name']}",  # display_name
            0.0,  # total_score
            0,    # challenges_completed
            0,    # challenges_attempted
            0.0,  # average_score
            0.0,  # highest_score
            0,    # total_bugs_found
            0,    # total_bugs_missed
            0.0   # average_time_seconds
        ))
        
        conn.commit()
        
        # Return the created candidate
        cursor.execute("SELECT * FROM candidates WHERE id = ?", (candidate_id,))
        return dict(cursor.fetchone())
    
    @staticmethod
    def update_candidate(conn, candidate_id: str, update_data: dict) -> dict:
        """Update a candidate's information"""
        cursor = conn.cursor()
        
        # Build update query dynamically
        update_fields = []
        values = []
        
        # Handle JSON fields
        json_fields = ['skills', 'industries', 'certifications', 'education', 'notification_preferences']
        
        for field, value in update_data.items():
            if field in json_fields and value is not None:
                value = json.dumps(value)
            update_fields.append(f"{field} = ?")
            values.append(value)
        
        # Add updated_at
        update_fields.append("updated_at = CURRENT_TIMESTAMP")
        
        # Add candidate_id for WHERE clause
        values.append(candidate_id)
        
        query = f"""
            UPDATE candidates 
            SET {', '.join(update_fields)}
            WHERE id = ?
        """
        
        cursor.execute(query, values)
        conn.commit()
        
        # Return updated candidate
        cursor.execute("SELECT * FROM candidates WHERE id = ?", (candidate_id,))
        return dict(cursor.fetchone())