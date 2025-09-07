"""
Company Registration API

Handles complete company registration workflow with admin user creation.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from candidate_recommendation.database.connection import get_db
from ..schemas.company import CompanyCreate
from ..services.company_registration_service import CompanyRegistrationService

router = APIRouter(prefix="/api/company-registration", tags=["company-registration"])


class AdminData(BaseModel):
    """Admin user data for company registration"""
    email: str = Field(..., description="Admin email address")
    password: str = Field(..., min_length=8, description="Admin password")
    first_name: str = Field(..., min_length=1, description="Admin first name")
    last_name: str = Field(..., min_length=1, description="Admin last name")
    phone: Optional[str] = Field(None, description="Admin phone number")
    job_title: str = Field(..., min_length=1, description="Admin job title")
    bio: Optional[str] = Field(None, description="Admin bio")
    specializations: Optional[List[str]] = Field(default=[], description="Admin specializations")


class CompanyRegistrationRequest(BaseModel):
    """Complete company registration request"""
    company: CompanyCreate
    admin: AdminData


class CompanyRegistrationResponse(BaseModel):
    """Company registration response"""
    success: bool = True
    message: str = "Company registered successfully"
    company: Dict[str, Any]
    admin_recruiter: Dict[str, Any]


@router.post(
    "/register",
    response_model=CompanyRegistrationResponse,
    status_code=status.HTTP_201_CREATED
)
async def register_company_with_admin(
    registration_data: CompanyRegistrationRequest,
    db: Session = Depends(get_db)
):
    """
    Register a new company with admin user in a single transaction.
    
    This endpoint:
    1. Creates a new company
    2. Creates an admin user for that company
    3. Sets up proper relationships
    4. Returns clean response data
    """
    try:
        # Use the dedicated service for company registration
        result = CompanyRegistrationService.register_company_with_admin(
            db=db,
            company_data=registration_data.company,
            admin_data=registration_data.admin.dict()
        )
        
        return CompanyRegistrationResponse(
            success=True,
            message=f"Company '{result['company']['display_name']}' registered successfully",
            company=result["company"],
            admin_recruiter=result["admin_recruiter"]
        )
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to register company: {str(e)}"
        )