from fastapi import APIRouter, Depends, HTTPException, status, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from typing import Optional

from candidate_recommendation.database.connection import get_db
from ..schemas.recruiter import RecruiterLogin, RecruiterLoginResponse, Recruiter
from ..services.auth_service import AuthService
from ..database.models import RecruiterDB

router = APIRouter(prefix="/api/auth", tags=["authentication"])
security = HTTPBearer()


async def get_current_recruiter(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> RecruiterDB:
    """Get the current authenticated recruiter"""
    token = credentials.credentials
    
    recruiter = AuthService.get_current_recruiter(db, token)
    if not recruiter:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return recruiter

# Alias for compatibility
get_current_user = get_current_recruiter

async def get_current_user_optional(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> Optional[RecruiterDB]:
    """Get the current authenticated recruiter if token is provided, otherwise return None"""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    
    token = authorization.replace("Bearer ", "")
    try:
        return AuthService.get_current_recruiter(db, token)
    except:
        return None


async def get_optional_recruiter(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> Optional[RecruiterDB]:
    """Get the current recruiter if authenticated, otherwise None"""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    
    token = authorization.replace("Bearer ", "")
    return AuthService.get_current_recruiter(db, token)


@router.post("/login", response_model=RecruiterLoginResponse)
async def login(
    login_data: RecruiterLogin,
    db: Session = Depends(get_db)
):
    """Authenticate a recruiter and return access token"""
    recruiter = AuthService.authenticate_recruiter(
        db, login_data.email, login_data.password
    )
    
    if not recruiter:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create access token
    access_token = AuthService.create_access_token(
        data={"sub": recruiter.id, "email": recruiter.email}
    )
    
    # Convert ORM model to Pydantic model, excluding relationships
    from ..schemas.recruiter import Recruiter as RecruiterSchema
    recruiter_dict = {
        "id": recruiter.id,
        "email": recruiter.email,
        "first_name": recruiter.first_name,
        "last_name": recruiter.last_name,
        "phone": recruiter.phone,
        "avatar_url": recruiter.avatar_url,
        "job_title": recruiter.job_title,
        "role": recruiter.role.value if hasattr(recruiter.role, 'value') else recruiter.role,
        "bio": recruiter.bio,
        "years_of_experience": recruiter.years_of_experience,
        "company_id": recruiter.company_id,
        "department_id": recruiter.department_id,
        "specializations": recruiter.specializations or [],
        "industries_expertise": recruiter.industries_expertise or [],
        "timezone": recruiter.timezone,
        "working_hours": recruiter.working_hours,
        "linkedin_url": recruiter.linkedin_url,
        "personal_website": recruiter.personal_website,
        "calendar_link": recruiter.calendar_link,
        "can_create_jobs": recruiter.can_create_jobs,
        "can_view_all_candidates": recruiter.can_view_all_candidates,
        "can_manage_recruiters": recruiter.can_manage_recruiters,
        "notification_preferences": recruiter.notification_preferences or {
            "email_notifications": True,
            "candidate_applications": True,
            "interview_reminders": True,
            "weekly_summary": True
        },
        "total_hires": recruiter.total_hires,
        "active_jobs_count": recruiter.active_jobs_count,
        "avg_time_to_hire": recruiter.avg_time_to_hire,
        "success_rate": recruiter.success_rate,
        "is_active": recruiter.is_active,
        "is_email_verified": recruiter.is_email_verified,
        "last_login": recruiter.last_login,
        "two_factor_enabled": recruiter.two_factor_enabled,
        "created_at": recruiter.created_at,
        "updated_at": recruiter.updated_at
    }
    recruiter_data = RecruiterSchema(**recruiter_dict)
    
    return RecruiterLoginResponse(
        access_token=access_token,
        recruiter=recruiter_data
    )


@router.post("/verify-token", response_model=Recruiter)
async def verify_token(
    current_recruiter: RecruiterDB = Depends(get_current_recruiter)
):
    """Verify the current token and return recruiter information"""
    return current_recruiter


@router.post("/logout")
async def logout(
    current_recruiter: RecruiterDB = Depends(get_current_recruiter)
):
    """Logout the current recruiter (client should discard the token)"""
    # In a stateless JWT system, logout is handled client-side
    # This endpoint can be used for logging or future token blacklisting
    return {"message": "Successfully logged out"}