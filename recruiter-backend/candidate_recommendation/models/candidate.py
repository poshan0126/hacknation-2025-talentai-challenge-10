from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from enum import Enum

class CandidateStatus(str, Enum):
    APPLICANT = "applicant"
    RECOMMENDED = "recommended"
    SHORTLISTED = "shortlisted"
    HIRED = "hired"
    REJECTED = "rejected"

class CandidateResponse(BaseModel):
    id: str
    anonymous_id: str
    title: Optional[str]
    skills: List[str]
    experience_years: Optional[int]
    location: Optional[str]
    summary: Optional[str]
    status: str
    score: Optional[float]
    applied_at: Optional[datetime]
    recommended_at: Optional[datetime]
    shortlisted_at: Optional[datetime]
    hired_at: Optional[datetime]
    rejected_at: Optional[datetime]
    notes: Optional[str]
    
    class Config:
        orm_mode = True

class UpdateCandidateStatus(BaseModel):
    status: CandidateStatus
    notes: Optional[str]