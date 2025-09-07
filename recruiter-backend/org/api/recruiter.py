from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional

from candidate_recommendation.database.connection import get_db
from ..schemas.recruiter import (
    Recruiter, RecruiterCreate, RecruiterUpdate, RecruiterPublic,
    RecruiterPasswordUpdate, RecruiterStats
)
from ..services.recruiter_service import RecruiterService
from ..services.company_service import CompanyService
from ..api.auth import get_current_recruiter
from ..database.models import RecruiterDB

router = APIRouter(prefix="/api/recruiters", tags=["recruiters"])


@router.post("/register", response_model=Recruiter, status_code=status.HTTP_201_CREATED)
async def register_recruiter(
    recruiter_data: RecruiterCreate,
    db: Session = Depends(get_db)
):
    """Register a new recruiter"""
    try:
        # Verify company exists
        company = CompanyService.get_company(db, recruiter_data.company_id)
        if not company:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Company not found"
            )
        
        recruiter = RecruiterService.create_recruiter(db, recruiter_data)
        # Convert to Pydantic model to avoid serialization issues
        return Recruiter.model_validate(recruiter)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create recruiter: {str(e)}"
        )


@router.get("/me", response_model=Recruiter)
async def get_current_recruiter_profile(
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Get current recruiter's profile"""
    # Get a fresh recruiter object without any relationships loaded
    recruiter = db.query(RecruiterDB).filter(
        RecruiterDB.id == current_recruiter.id,
        RecruiterDB.is_active == True
    ).first()
    
    if not recruiter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recruiter not found"
        )
    
    # Convert to Pydantic model
    return Recruiter.model_validate(recruiter)


@router.put("/me", response_model=Recruiter)
async def update_current_recruiter(
    update_data: RecruiterUpdate,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Update current recruiter's profile"""
    updated = RecruiterService.update_recruiter(db, current_recruiter.id, update_data)
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recruiter not found"
        )
    return updated


@router.put("/me/password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    password_data: RecruiterPasswordUpdate,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Change current recruiter's password"""
    try:
        success = RecruiterService.update_password(db, current_recruiter.id, password_data)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to update password"
            )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/me/stats", response_model=RecruiterStats)
async def get_my_stats(
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Get current recruiter's statistics"""
    stats = RecruiterService.get_recruiter_stats(db, current_recruiter.id)
    return stats


@router.get("/{recruiter_id}", response_model=Recruiter)
async def get_recruiter(
    recruiter_id: str,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Get recruiter by ID (same company only)"""
    recruiter = RecruiterService.get_recruiter(db, recruiter_id)
    if not recruiter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recruiter not found"
        )
    
    # Check if requesting recruiter is from the same company
    if recruiter.company_id != current_recruiter.company_id:
        # Return limited public info for recruiters from other companies
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view detailed information for recruiters in your company"
        )
    
    return recruiter


@router.get("/{recruiter_id}/public", response_model=RecruiterPublic)
async def get_recruiter_public(
    recruiter_id: str,
    db: Session = Depends(get_db)
):
    """Get public recruiter information"""
    recruiter = RecruiterService.get_recruiter(db, recruiter_id)
    if not recruiter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recruiter not found"
        )
    return recruiter


@router.get("/company/{company_id}", response_model=List[Recruiter])
async def list_company_recruiters(
    company_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """List all recruiters in a company"""
    # Check if requesting recruiter is from the same company
    if company_id != current_recruiter.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view recruiters from your own company"
        )
    
    recruiters = RecruiterService.list_company_recruiters(db, company_id, skip, limit)
    return recruiters


@router.put("/{recruiter_id}/permissions", response_model=Recruiter)
async def update_recruiter_permissions(
    recruiter_id: str,
    can_create_jobs: Optional[bool] = None,
    can_view_all_candidates: Optional[bool] = None,
    can_manage_recruiters: Optional[bool] = None,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Update recruiter permissions (admin only)"""
    # Check if current recruiter has permission
    if not current_recruiter.can_manage_recruiters:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to manage other recruiters"
        )
    
    target_recruiter = RecruiterService.get_recruiter(db, recruiter_id)
    if not target_recruiter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recruiter not found"
        )
    
    # Ensure both recruiters are from the same company
    if target_recruiter.company_id != current_recruiter.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only manage recruiters from your own company"
        )
    
    updated = RecruiterService.update_recruiter_permissions(
        db, recruiter_id,
        can_create_jobs=can_create_jobs,
        can_view_all_candidates=can_view_all_candidates,
        can_manage_recruiters=can_manage_recruiters
    )
    
    return updated


@router.delete("/{recruiter_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_recruiter(
    recruiter_id: str,
    current_recruiter: RecruiterDB = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Soft delete a recruiter (admin only)"""
    # Check if current recruiter has permission
    if not current_recruiter.can_manage_recruiters:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to delete recruiters"
        )
    
    target_recruiter = RecruiterService.get_recruiter(db, recruiter_id)
    if not target_recruiter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recruiter not found"
        )
    
    # Ensure both recruiters are from the same company
    if target_recruiter.company_id != current_recruiter.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete recruiters from your own company"
        )
    
    # Prevent self-deletion
    if recruiter_id == current_recruiter.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete your own account"
        )
    
    success = RecruiterService.delete_recruiter(db, recruiter_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete recruiter"
        )


@router.post("/{recruiter_id}/verify-email", status_code=status.HTTP_204_NO_CONTENT)
async def verify_email(
    recruiter_id: str,
    db: Session = Depends(get_db)
):
    """Verify a recruiter's email address"""
    # TODO: Implement email verification token validation
    # For now, this is a simple endpoint that marks email as verified
    
    success = RecruiterService.verify_recruiter_email(db, recruiter_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recruiter not found"
        )