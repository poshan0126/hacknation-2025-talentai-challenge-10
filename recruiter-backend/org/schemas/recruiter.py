from pydantic import BaseModel, Field, EmailStr, validator
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum


class RecruiterRole(str, Enum):
    admin = "admin"
    hiring_manager = "hiring_manager"
    recruiter = "recruiter"
    team_lead = "team_lead"
    hr_manager = "hr_manager"


class NotificationPreferences(BaseModel):
    email_notifications: bool = True
    candidate_applications: bool = True
    interview_reminders: bool = True
    weekly_summary: bool = True


class RecruiterBase(BaseModel):
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    
    job_title: str = Field(..., min_length=1, max_length=200)
    role: RecruiterRole = RecruiterRole.recruiter
    bio: Optional[str] = Field(None, max_length=1000)
    years_of_experience: Optional[int] = Field(None, ge=0, le=50)
    
    specializations: Optional[List[str]] = []
    industries_expertise: Optional[List[str]] = []
    
    timezone: str = "UTC"
    working_hours: Optional[str] = None
    
    linkedin_url: Optional[str] = None
    personal_website: Optional[str] = None
    calendar_link: Optional[str] = None


class RecruiterCreate(RecruiterBase):
    company_id: str
    department_id: Optional[str] = None
    password: str = Field(..., min_length=8)
    
    @validator('password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters')
        return v


class RecruiterUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    
    job_title: Optional[str] = Field(None, min_length=1, max_length=200)
    role: Optional[RecruiterRole] = None
    bio: Optional[str] = Field(None, max_length=1000)
    years_of_experience: Optional[int] = Field(None, ge=0, le=50)
    
    department_id: Optional[str] = None
    
    specializations: Optional[List[str]] = None
    industries_expertise: Optional[List[str]] = None
    
    timezone: Optional[str] = None
    working_hours: Optional[str] = None
    
    linkedin_url: Optional[str] = None
    personal_website: Optional[str] = None
    calendar_link: Optional[str] = None
    
    notification_preferences: Optional[NotificationPreferences] = None


class RecruiterPasswordUpdate(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8)
    
    @validator('new_password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters')
        return v


class Recruiter(RecruiterBase):
    id: str
    company_id: str
    department_id: Optional[str] = None
    
    # Permissions
    can_create_jobs: bool = True
    can_view_all_candidates: bool = False
    can_manage_recruiters: bool = False
    notification_preferences: NotificationPreferences = NotificationPreferences()
    
    # Statistics
    total_hires: int = 0
    active_jobs_count: int = 0
    avg_time_to_hire: Optional[float] = None
    success_rate: Optional[float] = None
    
    # Account status
    is_active: bool = True
    is_email_verified: bool = False
    last_login: Optional[datetime] = None
    two_factor_enabled: bool = False
    
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class RecruiterPublic(BaseModel):
    id: str
    first_name: str
    last_name: str
    avatar_url: Optional[str] = None
    
    job_title: str
    bio: Optional[str] = None
    years_of_experience: Optional[int] = None
    
    specializations: Optional[List[str]] = []
    
    linkedin_url: Optional[str] = None
    calendar_link: Optional[str] = None
    
    # Statistics
    total_hires: int = 0
    success_rate: Optional[float] = None
    
    is_email_verified: bool = False
    
    class Config:
        from_attributes = True


class RecruiterLogin(BaseModel):
    email: EmailStr
    password: str


class RecruiterLoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    recruiter: Recruiter


class RecruiterStats(BaseModel):
    total_hires: int = 0
    active_jobs_count: int = 0
    avg_time_to_hire: Optional[float] = None
    success_rate: Optional[float] = None
    total_candidates_reviewed: int = 0
    interviews_scheduled: int = 0
    
    # Time-based stats
    hires_this_month: int = 0
    hires_this_quarter: int = 0
    hires_this_year: int = 0