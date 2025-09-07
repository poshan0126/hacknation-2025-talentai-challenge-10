from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum


class CompanySize(str, Enum):
    STARTUP = "startup"
    SMALL = "small"
    MEDIUM = "medium"
    LARGE = "large"
    ENTERPRISE = "enterprise"


class Industry(str, Enum):
    TECHNOLOGY = "technology"
    FINANCE = "finance"
    HEALTHCARE = "healthcare"
    RETAIL = "retail"
    EDUCATION = "education"
    MANUFACTURING = "manufacturing"
    CONSULTING = "consulting"
    MEDIA = "media"
    GOVERNMENT = "government"
    NON_PROFIT = "non_profit"
    OTHER = "other"


class CompanyBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    display_name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    
    industry: Industry = Industry.OTHER
    company_size: CompanySize = CompanySize.STARTUP
    founded_year: Optional[int] = Field(None, ge=1800, le=2100)
    headquarters_location: Optional[str] = None
    
    locations: Optional[List[str]] = []
    culture_values: Optional[List[str]] = []
    benefits: Optional[List[str]] = []
    tech_stack: Optional[List[str]] = []
    
    linkedin_url: Optional[str] = None
    twitter_url: Optional[str] = None
    github_url: Optional[str] = None


class CompanyCreate(CompanyBase):
    pass


class CompanyUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    display_name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    
    industry: Optional[Industry] = None
    company_size: Optional[CompanySize] = None
    founded_year: Optional[int] = Field(None, ge=1800, le=2100)
    headquarters_location: Optional[str] = None
    
    locations: Optional[List[str]] = None
    culture_values: Optional[List[str]] = None
    benefits: Optional[List[str]] = None
    tech_stack: Optional[List[str]] = None
    
    linkedin_url: Optional[str] = None
    twitter_url: Optional[str] = None
    github_url: Optional[str] = None


class Company(CompanyBase):
    id: str
    is_verified: bool = False
    is_active: bool = True
    subscription_tier: str = "free"
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    # Statistics
    total_recruiters: Optional[int] = 0
    active_jobs: Optional[int] = 0
    total_hires: Optional[int] = 0
    
    class Config:
        from_attributes = True


class CompanyPublic(BaseModel):
    id: str
    display_name: str
    description: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    
    industry: Industry
    company_size: CompanySize
    headquarters_location: Optional[str] = None
    
    locations: Optional[List[str]] = []
    culture_values: Optional[List[str]] = []
    benefits: Optional[List[str]] = []
    tech_stack: Optional[List[str]] = []
    
    is_verified: bool = False
    
    class Config:
        from_attributes = True


class DepartmentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    head_count: Optional[int] = Field(0, ge=0)


class DepartmentCreate(DepartmentBase):
    company_id: str


class DepartmentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    head_count: Optional[int] = Field(None, ge=0)


class Department(DepartmentBase):
    id: str
    company_id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True