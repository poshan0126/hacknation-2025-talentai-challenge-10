"""
Data models for job recommendation system.
"""

from dataclasses import dataclass
from typing import List, Optional, Dict, Any
from datetime import datetime

@dataclass
class CandidateProfile:
    """Candidate profile for job matching."""
    name: str
    email: Optional[str] = None
    title: Optional[str] = None
    summary: Optional[str] = None
    skills: List[str] = None
    experience: List[Dict[str, Any]] = None
    education: List[Dict[str, Any]] = None
    preferred_locations: List[str] = None
    preferred_job_types: List[str] = None  # full-time, part-time, contract, remote
    min_salary: Optional[float] = None
    
    def __post_init__(self):
        if self.skills is None:
            self.skills = []
        if self.experience is None:
            self.experience = []
        if self.education is None:
            self.education = []
        if self.preferred_locations is None:
            self.preferred_locations = []
        if self.preferred_job_types is None:
            self.preferred_job_types = []

@dataclass
class Job:
    """Job posting for matching."""
    job_id: str
    title: str
    company: str
    description: str
    requirements: List[str]
    preferred_skills: List[str] = None
    location: Optional[str] = None
    job_type: Optional[str] = None  # full-time, part-time, contract, remote
    salary_range: Optional[Dict[str, float]] = None  # {"min": 50000, "max": 80000}
    posted_date: Optional[datetime] = None
    
    def __post_init__(self):
        if self.preferred_skills is None:
            self.preferred_skills = []

@dataclass
class JobMatch:
    """Job match result for a candidate."""
    job_id: str
    title: str
    company: str
    location: Optional[str]
    match_score: float
    skills_match: List[str]
    summary: str
    job_type: Optional[str] = None
    salary_range: Optional[Dict[str, float]] = None