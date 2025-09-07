from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from enum import Enum
import uuid

class JobPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium" 
    HIGH = "high"
    URGENT = "urgent"

class JobStatus(str, Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    PAUSED = "paused"
    FILLED = "filled"
    CLOSED = "closed"

class JobDescription(BaseModel):
    id: Optional[str] = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = Field(..., description="Job title")
    company: str = Field(..., description="Company/Department name")
    company_id: Optional[str] = Field(None, description="Company ID")
    created_by_id: Optional[str] = Field(None, description="Recruiter ID who created the job")
    created_by: Optional[str] = Field(None, description="Recruiter name who created the job")
    department_id: Optional[str] = Field(None, description="Department ID")
    description: str = Field(..., description="Job description")
    requirements: List[str] = Field(..., description="Required skills/qualifications")
    preferred_skills: List[str] = Field(..., description="Preferred skills")
    responsibilities: List[str] = Field(..., description="Job responsibilities")
    benefits: List[str] = Field(..., description="Job benefits")
    location: str = Field(..., description="Job location")
    salary_range: Dict[str, Any] = Field(..., description="Salary range info {min, max, currency}")
    job_type: str = Field(..., description="full-time, part-time, contract, internship")
    work_arrangement: str = Field(..., description="remote, onsite, hybrid")
    experience_level: str = Field(..., description="entry, mid, senior, lead")
    priority: str = Field(..., description="low, medium, high")
    status: str = Field(..., description="draft, active, expired, closed")
    expiry_date: Optional[str] = Field(None, description="Job expiry date")
    applicants_count: int = Field(..., description="Number of applicants")
    debugging_challenge: Optional[Dict[str, Any]] = Field(None, description="Optional debugging challenge")
    created_at: Optional[str] = Field(None, description="Job creation timestamp")

class CandidateMatch(BaseModel):
    candidate_id: Optional[str] = Field(None, description="Anonymous candidate ID")
    name: Optional[str] = Field(None, description="Candidate name (anonymized)")
    filename: Optional[str] = Field(None, description="Source file reference")
    title: Optional[str] = Field(None, description="Current/desired role")
    match_score: float = Field(..., ge=0.0, le=1.0, description="Overall match score")
    skills_match: List[str] = Field(default_factory=list, description="Matching skills")
    skills_gap: List[str] = Field(default_factory=list, description="Missing skills")
    summary: Optional[str] = Field(None, description="Candidate summary")
    experience_years: Optional[int] = Field(None, description="Years of experience")
    location: Optional[str] = Field(None, description="Candidate location")

class RecommendationRequest(BaseModel):
    job: JobDescription
    top_n: int = Field(default=10, ge=1, le=50, description="Number of top candidates to return")
    include_summary: bool = Field(default=True, description="Include detailed summaries")
    
class RecommendationResponse(BaseModel):
    job_id: str
    candidates: List[CandidateMatch]
    total_candidates_searched: int
    search_metadata: Dict[str, Any] = Field(default_factory=dict)

class SearchFilters(BaseModel):
    min_experience: Optional[int] = Field(None, ge=0)
    max_experience: Optional[int] = Field(None, le=50)
    required_skills: List[str] = Field(default_factory=list)
    location: Optional[str] = Field(None)
    availability: Optional[str] = Field(None)

class AdvancedRecommendationRequest(BaseModel):
    job: JobDescription  
    filters: SearchFilters = Field(default_factory=SearchFilters)
    top_n: int = Field(default=10, ge=1, le=50)
    include_summary: bool = Field(default=True)
    boost_skills: List[str] = Field(default_factory=list, description="Skills to boost in scoring")
    penalty_skills: List[str] = Field(default_factory=list, description="Skills that reduce score")