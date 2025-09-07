from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class CandidateRegister(BaseModel):
    """Schema for candidate registration"""
    email: EmailStr
    password: str = Field(..., min_length=8)
    first_name: str
    last_name: str
    phone: Optional[str] = None
    current_title: Optional[str] = None
    years_of_experience: Optional[int] = 0
    location: Optional[str] = None
    skills: Optional[List[str]] = []
    anonymous_mode: Optional[bool] = True


class CandidateLogin(BaseModel):
    """Schema for candidate login"""
    email: EmailStr
    password: str


class CandidateLoginResponse(BaseModel):
    """Response schema for successful login"""
    access_token: str
    token_type: str = "bearer"
    candidate: "CandidateResponse"


class CandidateResponse(BaseModel):
    """Response schema for candidate data"""
    id: str
    email: Optional[str] = None
    first_name: str
    last_name: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    current_title: Optional[str] = None
    years_of_experience: int = 0
    bio: Optional[str] = None
    location: Optional[str] = None
    remote_preference: str = "hybrid"
    skills: List[str] = []
    industries: List[str] = []
    certifications: List[Dict[str, Any]] = []
    education: List[Dict[str, Any]] = []
    portfolio_url: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    personal_website: Optional[str] = None
    desired_salary_min: Optional[int] = None
    desired_salary_max: Optional[int] = None
    job_type_preference: str = "full-time"
    willing_to_relocate: bool = False
    profile_completion: float = 0.0
    challenges_completed: int = 0
    total_score: int = 0
    rank: Optional[int] = None
    anonymous_mode: bool = True
    is_active: bool = True
    actively_looking: bool = True
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    
    class Config:
        orm_mode = True


class CandidateUpdate(BaseModel):
    """Schema for updating candidate profile"""
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    current_title: Optional[str] = None
    years_of_experience: Optional[int] = None
    bio: Optional[str] = None
    location: Optional[str] = None
    remote_preference: Optional[str] = None
    skills: Optional[List[str]] = None
    industries: Optional[List[str]] = None
    certifications: Optional[List[Dict[str, Any]]] = None
    education: Optional[List[Dict[str, Any]]] = None
    resume_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    personal_website: Optional[str] = None
    desired_salary_min: Optional[int] = None
    desired_salary_max: Optional[int] = None
    job_type_preference: Optional[str] = None
    willing_to_relocate: Optional[bool] = None
    anonymous_mode: Optional[bool] = None
    show_name: Optional[bool] = None
    show_contact: Optional[bool] = None
    actively_looking: Optional[bool] = None
    notification_preferences: Optional[Dict[str, bool]] = None


class PasswordChange(BaseModel):
    """Schema for password change"""
    current_password: str
    new_password: str = Field(..., min_length=8)


# Update forward references
CandidateLoginResponse.model_rebuild()