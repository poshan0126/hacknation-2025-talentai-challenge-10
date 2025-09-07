from sqlalchemy import Column, Integer, String, Text, JSON, Float, DateTime, Boolean, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from .connection import Base
import uuid

class JobDB(Base):
    __tablename__ = "jobs"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String, nullable=False, index=True)
    
    # Company relationship
    company_id = Column(String, ForeignKey("companies.id"), nullable=True, index=True)
    company_name = Column(String, nullable=False, index=True)  # Fallback for legacy/migration
    department_id = Column(String, ForeignKey("departments.id"), nullable=True)
    
    description = Column(Text, nullable=False)
    requirements = Column(JSON, nullable=False)  # List of requirements
    preferred_skills = Column(JSON, nullable=False)  # List of skills
    responsibilities = Column(JSON, nullable=False)  # List of responsibilities  
    benefits = Column(JSON, nullable=False)  # List of benefits
    location = Column(String, nullable=False)
    salary_range = Column(JSON, nullable=False)  # {min, max, currency}
    job_type = Column(String, nullable=False)  # full-time, part-time, contract, internship
    work_arrangement = Column(String, nullable=False)  # remote, onsite, hybrid
    experience_level = Column(String, nullable=False)  # entry, mid, senior, lead
    priority = Column(String, nullable=False)  # urgency: low, medium, high
    status = Column(String, nullable=False, index=True)  # draft, active, expired, closed
    expiry_date = Column(DateTime(timezone=True), nullable=False)
    applicants_count = Column(Integer, nullable=False)
    debugging_challenge = Column(JSON)  # Optional debugging challenge data
    
    # Recruiter relationship
    created_by_id = Column(String, ForeignKey("recruiters.id"), nullable=True)
    created_by = Column(String)  # Legacy field
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships (these will be defined when org models are imported)
    # company = relationship("CompanyDB", back_populates="jobs")
    # department = relationship("DepartmentDB")
    # created_by_recruiter = relationship("RecruiterDB", back_populates="created_jobs")

class CandidateDB(Base):
    __tablename__ = "candidates"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    anonymous_id = Column(String, unique=True, index=True)
    name_hash = Column(String)  # For anonymization
    title = Column(String)
    skills = Column(JSON)
    experience_years = Column(Integer)
    location = Column(String)
    summary = Column(Text)
    source_file = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    is_active = Column(Boolean, default=True)

class JobCandidateDB(Base):
    __tablename__ = "job_candidates"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    job_id = Column(String, ForeignKey("jobs.id"), nullable=False, index=True)
    candidate_id = Column(String, ForeignKey("candidates.id"), nullable=False, index=True)
    status = Column(String, nullable=False, index=True)  # applicant, recommended, shortlisted, hired, rejected
    score = Column(Float)  # Match score for recommended candidates
    applied_at = Column(DateTime(timezone=True))
    recommended_at = Column(DateTime(timezone=True))
    shortlisted_at = Column(DateTime(timezone=True))
    hired_at = Column(DateTime(timezone=True))
    rejected_at = Column(DateTime(timezone=True))
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    job = relationship("JobDB", backref="job_candidates")
    candidate = relationship("CandidateDB", backref="job_applications")

class RecommendationHistoryDB(Base):
    __tablename__ = "recommendation_history"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    job_id = Column(String, nullable=False, index=True)
    search_query = Column(JSON)
    results = Column(JSON)
    total_candidates = Column(Integer)
    search_metadata = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    created_by = Column(String)