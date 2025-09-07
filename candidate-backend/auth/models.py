from sqlalchemy import Column, String, Boolean, DateTime, JSON, Text, Float, Integer
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
import uuid

Base = declarative_base()


class Candidate(Base):
    """Candidate user model"""
    __tablename__ = "candidates"
    
    # Primary key
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Authentication fields
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    
    # Profile information
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    phone = Column(String)
    avatar_url = Column(String)
    
    # Professional information
    current_title = Column(String)
    years_of_experience = Column(Integer, default=0)
    bio = Column(Text)
    location = Column(String)
    remote_preference = Column(String, default="hybrid")  # remote, onsite, hybrid
    
    # Skills and expertise
    skills = Column(JSON, default=list)  # List of skills
    industries = Column(JSON, default=list)  # List of industries
    certifications = Column(JSON, default=list)  # List of certifications
    education = Column(JSON, default=list)  # List of education entries
    
    # Resume and portfolio
    resume_url = Column(String)
    portfolio_url = Column(String)
    github_url = Column(String)
    linkedin_url = Column(String)
    personal_website = Column(String)
    
    # Job preferences
    desired_salary_min = Column(Integer)
    desired_salary_max = Column(Integer)
    job_type_preference = Column(String, default="full-time")  # full-time, part-time, contract, internship
    willing_to_relocate = Column(Boolean, default=False)
    
    # Platform activity
    profile_completion = Column(Float, default=0.0)  # 0-100 percentage
    challenges_completed = Column(Integer, default=0)
    total_score = Column(Integer, default=0)
    rank = Column(Integer)
    
    # Anonymity settings
    anonymous_mode = Column(Boolean, default=True)
    show_name = Column(Boolean, default=False)
    show_contact = Column(Boolean, default=False)
    
    # Account status
    is_active = Column(Boolean, default=True)
    is_email_verified = Column(Boolean, default=False)
    is_profile_public = Column(Boolean, default=True)
    actively_looking = Column(Boolean, default=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = Column(DateTime)
    
    # Notification preferences
    notification_preferences = Column(JSON, default=lambda: {
        "email_notifications": True,
        "job_recommendations": True,
        "challenge_updates": True,
        "recruiter_messages": True,
        "weekly_digest": True
    })
    
    def to_dict(self, include_sensitive=False):
        """Convert model to dictionary"""
        data = {
            "id": self.id,
            "email": self.email if include_sensitive else None,
            "first_name": self.first_name if not self.anonymous_mode or include_sensitive else "Anonymous",
            "last_name": self.last_name if not self.anonymous_mode or include_sensitive else "Candidate",
            "phone": self.phone if self.show_contact or include_sensitive else None,
            "avatar_url": self.avatar_url,
            "current_title": self.current_title,
            "years_of_experience": self.years_of_experience,
            "bio": self.bio,
            "location": self.location,
            "remote_preference": self.remote_preference,
            "skills": self.skills or [],
            "industries": self.industries or [],
            "certifications": self.certifications or [],
            "education": self.education or [],
            "resume_url": self.resume_url if include_sensitive else None,
            "portfolio_url": self.portfolio_url,
            "github_url": self.github_url,
            "linkedin_url": self.linkedin_url if not self.anonymous_mode or include_sensitive else None,
            "personal_website": self.personal_website,
            "desired_salary_min": self.desired_salary_min,
            "desired_salary_max": self.desired_salary_max,
            "job_type_preference": self.job_type_preference,
            "willing_to_relocate": self.willing_to_relocate,
            "profile_completion": self.profile_completion,
            "challenges_completed": self.challenges_completed,
            "total_score": self.total_score,
            "rank": self.rank,
            "anonymous_mode": self.anonymous_mode,
            "is_active": self.is_active,
            "actively_looking": self.actively_looking,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        return data