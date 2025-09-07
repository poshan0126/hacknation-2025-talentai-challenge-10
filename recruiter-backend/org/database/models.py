from sqlalchemy import Column, Integer, String, Text, JSON, Float, DateTime, Boolean, ForeignKey, Enum as SQLEnum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from candidate_recommendation.database.connection import Base
import uuid
import enum


class CompanySize(str, enum.Enum):
    startup = "startup"  # 1-50
    small = "small"      # 51-200
    medium = "medium"    # 201-1000
    large = "large"      # 1001-5000
    enterprise = "enterprise"  # 5000+


class Industry(str, enum.Enum):
    technology = "technology"
    finance = "finance"
    healthcare = "healthcare"
    retail = "retail"
    education = "education"
    manufacturing = "manufacturing"
    consulting = "consulting"
    media = "media"
    government = "government"
    non_profit = "non_profit"
    other = "other"


class RecruiterRole(str, enum.Enum):
    admin = "admin"
    hiring_manager = "hiring_manager"
    recruiter = "recruiter"
    team_lead = "team_lead"
    hr_manager = "hr_manager"


class CompanyDB(Base):
    __tablename__ = "companies"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False, index=True)
    display_name = Column(String, nullable=False)
    description = Column(Text)
    website = Column(String)
    logo_url = Column(String)
    
    # Company details
    industry = Column(SQLEnum(Industry), nullable=False, default=Industry.other)
    company_size = Column(SQLEnum(CompanySize), nullable=False, default=CompanySize.startup)
    founded_year = Column(Integer)
    headquarters_location = Column(String)
    
    # Additional locations
    locations = Column(JSON)  # List of office locations
    
    # Company culture and values
    culture_values = Column(JSON)  # List of company values
    benefits = Column(JSON)  # Standard company benefits
    tech_stack = Column(JSON)  # Technologies used
    
    # Social links
    linkedin_url = Column(String)
    twitter_url = Column(String)
    github_url = Column(String)
    
    # Settings
    is_verified = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    subscription_tier = Column(String, default="free")  # free, pro, enterprise
    
    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    recruiters = relationship("RecruiterDB", back_populates="company", cascade="all, delete-orphan")
    # jobs = relationship("JobDB", back_populates="company")  # Will be set up via join
    departments = relationship("DepartmentDB", back_populates="company", cascade="all, delete-orphan")


class DepartmentDB(Base):
    __tablename__ = "departments"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    company_id = Column(String, ForeignKey("companies.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    description = Column(Text)
    head_count = Column(Integer, default=0)
    
    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    company = relationship("CompanyDB", back_populates="departments")
    recruiters = relationship("RecruiterDB", back_populates="department")


class RecruiterDB(Base):
    __tablename__ = "recruiters"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    company_id = Column(String, ForeignKey("companies.id"), nullable=False, index=True)
    department_id = Column(String, ForeignKey("departments.id"), nullable=True)
    
    # Personal information
    email = Column(String, nullable=False, unique=True, index=True)
    password_hash = Column(String, nullable=False)  # Store hashed password
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    phone = Column(String)
    avatar_url = Column(String)
    
    # Professional information
    job_title = Column(String, nullable=False)
    role = Column(SQLEnum(RecruiterRole), nullable=False, default=RecruiterRole.recruiter)
    bio = Column(Text)
    years_of_experience = Column(Integer)
    
    # Specializations and skills
    specializations = Column(JSON)  # List of recruiting specializations
    industries_expertise = Column(JSON)  # List of industries
    
    # Work preferences
    timezone = Column(String, default="UTC")
    working_hours = Column(String)  # e.g., "9:00 AM - 6:00 PM"
    
    # Social and professional links
    linkedin_url = Column(String)
    personal_website = Column(String)
    calendar_link = Column(String)  # For scheduling interviews
    
    # Permissions and settings
    can_create_jobs = Column(Boolean, default=True)
    can_view_all_candidates = Column(Boolean, default=False)
    can_manage_recruiters = Column(Boolean, default=False)
    notification_preferences = Column(JSON, default={
        "email_notifications": True,
        "candidate_applications": True,
        "interview_reminders": True,
        "weekly_summary": True
    })
    
    # Statistics
    total_hires = Column(Integer, default=0)
    active_jobs_count = Column(Integer, default=0)
    avg_time_to_hire = Column(Float)  # in days
    success_rate = Column(Float)  # percentage
    
    # Account status
    is_active = Column(Boolean, default=True)
    is_email_verified = Column(Boolean, default=False)
    last_login = Column(DateTime(timezone=True))
    
    # Two-factor authentication
    two_factor_enabled = Column(Boolean, default=False)
    two_factor_secret = Column(String)
    
    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    company = relationship("CompanyDB", back_populates="recruiters")
    department = relationship("DepartmentDB", back_populates="recruiters")
    # created_jobs = relationship("JobDB", back_populates="created_by_recruiter")  # Will be set up via join