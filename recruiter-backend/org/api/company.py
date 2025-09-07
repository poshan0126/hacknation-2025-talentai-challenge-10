from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional

from candidate_recommendation.database.connection import get_db
from ..schemas.company import (
    Company, CompanyCreate, CompanyUpdate, CompanyPublic,
    Department, DepartmentCreate, DepartmentUpdate
)
from ..services.company_service import CompanyService, DepartmentService
from ..services.auth_service import AuthService
from ..api.auth import get_current_recruiter
from ..database.models import RecruiterDB

router = APIRouter(prefix="/api/companies", tags=["companies"])


@router.post("/", response_model=Company, status_code=status.HTTP_201_CREATED)
async def create_company(
    company_data: CompanyCreate,
    db: Session = Depends(get_db)
):
    """Create a new company"""
    try:
        # Check if company name already exists
        existing = CompanyService.get_company_by_name(db, company_data.name)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Company with this name already exists"
            )
        
        company = CompanyService.create_company(db, company_data)
        return company
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create company: {str(e)}"
        )


@router.get("/", response_model=List[CompanyPublic])
async def list_companies(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """List all active companies"""
    companies = CompanyService.list_companies(db, skip, limit)
    return companies


@router.get("/{company_id}", response_model=Company)
async def get_company(
    company_id: str,
    db: Session = Depends(get_db)
):
    """Get company details by ID"""
    company = CompanyService.get_company(db, company_id)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    return company


@router.get("/{company_id}/public", response_model=CompanyPublic)
async def get_company_public(
    company_id: str,
    db: Session = Depends(get_db)
):
    """Get public company information"""
    company = CompanyService.get_company(db, company_id)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    return company


@router.put("/{company_id}", response_model=Company)
async def update_company(
    company_id: str,
    update_data: CompanyUpdate,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Update company information (requires admin or manager role)"""
    # Check permissions
    if current_recruiter.company_id != company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update your own company"
        )
    
    if current_recruiter.role not in ["admin", "hr_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins and HR managers can update company information"
        )
    
    company = CompanyService.update_company(db, company_id, update_data)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    return company


@router.delete("/{company_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_company(
    company_id: str,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Soft delete a company (requires admin role)"""
    # Check permissions
    if current_recruiter.company_id != company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own company"
        )
    
    if current_recruiter.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can delete the company"
        )
    
    success = CompanyService.delete_company(db, company_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )


@router.get("/{company_id}/stats")
async def get_company_stats(
    company_id: str,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Get company statistics"""
    # Check if recruiter belongs to this company
    if current_recruiter.company_id != company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view stats for your own company"
        )
    
    stats = CompanyService.get_company_stats(db, company_id)
    return stats


# Department endpoints
@router.post("/{company_id}/departments", response_model=Department, status_code=status.HTTP_201_CREATED)
async def create_department(
    company_id: str,
    dept_data: DepartmentCreate,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Create a new department in a company"""
    # Check permissions
    if current_recruiter.company_id != company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only create departments in your own company"
        )
    
    if current_recruiter.role not in ["admin", "hr_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins and HR managers can create departments"
        )
    
    # Ensure company exists
    company = CompanyService.get_company(db, company_id)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    
    dept_data.company_id = company_id
    department = DepartmentService.create_department(db, dept_data)
    return department


@router.get("/{company_id}/departments", response_model=List[Department])
async def list_departments(
    company_id: str,
    db: Session = Depends(get_db)
):
    """List all departments in a company"""
    departments = DepartmentService.list_company_departments(db, company_id)
    return departments


@router.get("/departments/{dept_id}", response_model=Department)
async def get_department(
    dept_id: str,
    db: Session = Depends(get_db)
):
    """Get department details"""
    department = DepartmentService.get_department(db, dept_id)
    if not department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found"
        )
    return department


@router.put("/departments/{dept_id}", response_model=Department)
async def update_department(
    dept_id: str,
    update_data: DepartmentUpdate,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Update department information"""
    department = DepartmentService.get_department(db, dept_id)
    if not department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found"
        )
    
    # Check permissions
    if current_recruiter.company_id != department.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update departments in your own company"
        )
    
    if current_recruiter.role not in ["admin", "hr_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins and HR managers can update departments"
        )
    
    updated_dept = DepartmentService.update_department(db, dept_id, update_data)
    return updated_dept


@router.delete("/departments/{dept_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_department(
    dept_id: str,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Delete a department"""
    department = DepartmentService.get_department(db, dept_id)
    if not department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found"
        )
    
    # Check permissions
    if current_recruiter.company_id != department.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete departments in your own company"
        )
    
    if current_recruiter.role not in ["admin", "hr_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins and HR managers can delete departments"
        )
    
    success = DepartmentService.delete_department(db, dept_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete department"
        )