from fastapi import APIRouter, HTTPException, status, Header, Depends
from typing import Optional
from datetime import datetime
import json

from .schemas import (
    CandidateRegister, 
    CandidateLogin, 
    CandidateLoginResponse,
    CandidateResponse,
    CandidateUpdate,
    PasswordChange
)
from .services import AuthService
from .database import get_db, init_auth_tables

router = APIRouter(prefix="/api/auth", tags=["authentication"])

# Initialize tables on startup
init_auth_tables()


async def get_current_candidate(authorization: str = Header(None)):
    """Get the current authenticated candidate"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = authorization.replace("Bearer ", "")
    conn = get_db()
    
    try:
        candidate = AuthService.get_current_candidate(conn, token)
        if not candidate:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Parse JSON fields
        if candidate.get('skills'):
            candidate['skills'] = json.loads(candidate['skills'])
        if candidate.get('industries'):
            candidate['industries'] = json.loads(candidate['industries'])
        if candidate.get('certifications'):
            candidate['certifications'] = json.loads(candidate['certifications'])
        if candidate.get('education'):
            candidate['education'] = json.loads(candidate['education'])
        if candidate.get('notification_preferences'):
            candidate['notification_preferences'] = json.loads(candidate['notification_preferences'])
        
        return candidate
    finally:
        conn.close()


async def get_optional_candidate(authorization: Optional[str] = Header(None)):
    """Get the current candidate if authenticated, otherwise None"""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    
    token = authorization.replace("Bearer ", "")
    conn = get_db()
    
    try:
        candidate = AuthService.get_current_candidate(conn, token)
        if candidate:
            # Parse JSON fields
            if candidate.get('skills'):
                candidate['skills'] = json.loads(candidate['skills'])
            if candidate.get('industries'):
                candidate['industries'] = json.loads(candidate['industries'])
            if candidate.get('certifications'):
                candidate['certifications'] = json.loads(candidate['certifications'])
            if candidate.get('education'):
                candidate['education'] = json.loads(candidate['education'])
            if candidate.get('notification_preferences'):
                candidate['notification_preferences'] = json.loads(candidate['notification_preferences'])
        return candidate
    finally:
        conn.close()


@router.post("/register", response_model=CandidateResponse)
async def register(register_data: CandidateRegister):
    """Register a new candidate"""
    conn = get_db()
    
    try:
        # Check if email already exists
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM candidates WHERE email = ?", (register_data.email,))
        if cursor.fetchone():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Create new candidate
        hashed_password = AuthService.get_password_hash(register_data.password)
        
        candidate_data = {
            'email': register_data.email,
            'hashed_password': hashed_password,
            'first_name': register_data.first_name,
            'last_name': register_data.last_name,
            'phone': register_data.phone,
            'current_title': register_data.current_title,
            'years_of_experience': register_data.years_of_experience,
            'location': register_data.location,
            'skills': register_data.skills,
            'anonymous_mode': register_data.anonymous_mode
        }
        
        candidate = AuthService.create_candidate(conn, candidate_data)
        
        # Parse JSON fields for response
        if candidate.get('skills'):
            candidate['skills'] = json.loads(candidate['skills'])
        else:
            candidate['skills'] = []
            
        if candidate.get('industries'):
            candidate['industries'] = json.loads(candidate['industries'])
        else:
            candidate['industries'] = []
            
        if candidate.get('certifications'):
            candidate['certifications'] = json.loads(candidate['certifications'])
        else:
            candidate['certifications'] = []
            
        if candidate.get('education'):
            candidate['education'] = json.loads(candidate['education'])
        else:
            candidate['education'] = []
            
        if candidate.get('notification_preferences'):
            candidate['notification_preferences'] = json.loads(candidate['notification_preferences'])
        else:
            candidate['notification_preferences'] = {
                "email_notifications": True,
                "job_recommendations": True,
                "challenge_updates": True,
                "recruiter_messages": True,
                "weekly_digest": True
            }
        
        return CandidateResponse(**candidate)
    finally:
        conn.close()


@router.post("/login", response_model=CandidateLoginResponse)
async def login(login_data: CandidateLogin):
    """Authenticate a candidate and return access token"""
    conn = get_db()
    
    try:
        candidate = AuthService.authenticate_candidate(
            conn, login_data.email, login_data.password
        )
        
        if not candidate:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        # Update last login
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE candidates SET last_login = CURRENT_TIMESTAMP WHERE id = ?",
            (candidate['id'],)
        )
        conn.commit()
        
        # Create access token
        access_token = AuthService.create_access_token(
            data={"sub": candidate['id'], "email": candidate['email']}
        )
        
        # Parse JSON fields for response
        if candidate.get('skills'):
            candidate['skills'] = json.loads(candidate['skills'])
        else:
            candidate['skills'] = []
            
        if candidate.get('industries'):
            candidate['industries'] = json.loads(candidate['industries'])
        else:
            candidate['industries'] = []
            
        if candidate.get('certifications'):
            candidate['certifications'] = json.loads(candidate['certifications'])
        else:
            candidate['certifications'] = []
            
        if candidate.get('education'):
            candidate['education'] = json.loads(candidate['education'])
        else:
            candidate['education'] = []
            
        if candidate.get('notification_preferences'):
            candidate['notification_preferences'] = json.loads(candidate['notification_preferences'])
        else:
            candidate['notification_preferences'] = {
                "email_notifications": True,
                "job_recommendations": True,
                "challenge_updates": True,
                "recruiter_messages": True,
                "weekly_digest": True
            }
        
        # Convert skills from dict to list if needed
        if candidate.get('skills') and isinstance(candidate['skills'], dict):
            # Flatten skills dict to list
            skills_list = []
            for category, skill_list in candidate['skills'].items():
                if isinstance(skill_list, list):
                    skills_list.extend(skill_list)
                else:
                    skills_list.append(str(skill_list))
            candidate['skills'] = skills_list
        elif not candidate.get('skills'):
            candidate['skills'] = []
        
        return CandidateLoginResponse(
            access_token=access_token,
            candidate=CandidateResponse(**candidate)
        )
    finally:
        conn.close()


@router.post("/logout")
async def logout(current_candidate: dict = Depends(get_current_candidate)):
    """Logout the current candidate (client should discard the token)"""
    # In a stateless JWT system, logout is handled client-side
    # This endpoint can be used for logging or future token blacklisting
    return {"message": "Successfully logged out"}


@router.get("/me", response_model=CandidateResponse)
async def get_current_profile(current_candidate: dict = Depends(get_current_candidate)):
    """Get current candidate's profile"""
    # Convert skills from dict to list if needed
    if current_candidate.get('skills') and isinstance(current_candidate['skills'], dict):
        # Flatten skills dict to list
        skills_list = []
        for category, skill_list in current_candidate['skills'].items():
            if isinstance(skill_list, list):
                skills_list.extend(skill_list)
            else:
                skills_list.append(str(skill_list))
        current_candidate['skills'] = skills_list
    elif not current_candidate.get('skills'):
        current_candidate['skills'] = []
    
    return CandidateResponse(**current_candidate)


@router.put("/me", response_model=CandidateResponse)
async def update_profile(
    update_data: CandidateUpdate,
    current_candidate: dict = Depends(get_current_candidate)
):
    """Update current candidate's profile"""
    conn = get_db()
    
    try:
        # Prepare update data (exclude None values)
        update_dict = {k: v for k, v in update_data.dict().items() if v is not None}
        
        if update_dict:
            updated_candidate = AuthService.update_candidate(
                conn, current_candidate['id'], update_dict
            )
            
            # Parse JSON fields for response
            if updated_candidate.get('skills'):
                updated_candidate['skills'] = json.loads(updated_candidate['skills'])
            else:
                updated_candidate['skills'] = []
                
            if updated_candidate.get('industries'):
                updated_candidate['industries'] = json.loads(updated_candidate['industries'])
            else:
                updated_candidate['industries'] = []
                
            if updated_candidate.get('certifications'):
                updated_candidate['certifications'] = json.loads(updated_candidate['certifications'])
            else:
                updated_candidate['certifications'] = []
                
            if updated_candidate.get('education'):
                updated_candidate['education'] = json.loads(updated_candidate['education'])
            else:
                updated_candidate['education'] = []
                
            if updated_candidate.get('notification_preferences'):
                updated_candidate['notification_preferences'] = json.loads(updated_candidate['notification_preferences'])
            else:
                updated_candidate['notification_preferences'] = {
                    "email_notifications": True,
                    "job_recommendations": True,
                    "challenge_updates": True,
                    "recruiter_messages": True,
                    "weekly_digest": True
                }
            
            return CandidateResponse(**updated_candidate)
        else:
            return CandidateResponse(**current_candidate)
    finally:
        conn.close()


@router.put("/me/password")
async def change_password(
    password_data: PasswordChange,
    current_candidate: dict = Depends(get_current_candidate)
):
    """Change current candidate's password"""
    conn = get_db()
    
    try:
        # Verify current password
        if not AuthService.verify_password(
            password_data.current_password, 
            current_candidate['hashed_password']
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect"
            )
        
        # Update password
        new_hashed_password = AuthService.get_password_hash(password_data.new_password)
        cursor = conn.cursor()
        cursor.execute(
            """UPDATE candidates 
               SET hashed_password = ?, updated_at = CURRENT_TIMESTAMP 
               WHERE id = ?""",
            (new_hashed_password, current_candidate['id'])
        )
        conn.commit()
        
        return {"message": "Password updated successfully"}
    finally:
        conn.close()


@router.delete("/me")
async def delete_account(current_candidate: dict = Depends(get_current_candidate)):
    """Delete current candidate's account"""
    conn = get_db()
    
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM candidates WHERE id = ?", (current_candidate['id'],))
        conn.commit()
        
        return {"message": "Account deleted successfully"}
    finally:
        conn.close()