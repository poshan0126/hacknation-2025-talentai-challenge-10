from typing import List, Optional
from sqlalchemy.orm import Session, joinedload
import logging
import uuid

from ..database.models import RecruiterDB, CompanyDB, DepartmentDB
from ..schemas.recruiter import RecruiterCreate, RecruiterUpdate, RecruiterPasswordUpdate, RecruiterStats
from .auth_service import AuthService

logger = logging.getLogger(__name__)


class RecruiterService:
    @staticmethod
    def create_recruiter(db: Session, recruiter_data: RecruiterCreate) -> RecruiterDB:
        """Create a new recruiter"""
        try:
            # Check if email already exists
            existing = db.query(RecruiterDB).filter(
                RecruiterDB.email == recruiter_data.email
            ).first()
            
            if existing:
                raise ValueError("Email already registered")
            
            # Hash the password
            password_hash = AuthService.hash_password(recruiter_data.password)
            
            # Create recruiter
            recruiter_dict = recruiter_data.dict(exclude={"password"})
            recruiter = RecruiterDB(
                id=str(uuid.uuid4()),
                password_hash=password_hash,
                **recruiter_dict
            )
            
            db.add(recruiter)
            db.commit()
            db.refresh(recruiter)
            
            return recruiter
        except ValueError:
            raise
        except Exception as e:
            logger.error(f"Error creating recruiter: {e}")
            db.rollback()
            raise
    
    @staticmethod
    def get_recruiter(db: Session, recruiter_id: str, include_company: bool = False) -> Optional[RecruiterDB]:
        """Get a recruiter by ID"""
        query = db.query(RecruiterDB).filter(
            RecruiterDB.id == recruiter_id,
            RecruiterDB.is_active == True
        )
        
        if include_company:
            query = query.options(
                joinedload(RecruiterDB.company),
                joinedload(RecruiterDB.department)
            )
        
        return query.first()
    
    @staticmethod
    def get_recruiter_by_email(db: Session, email: str) -> Optional[RecruiterDB]:
        """Get a recruiter by email"""
        return db.query(RecruiterDB).filter(
            RecruiterDB.email == email,
            RecruiterDB.is_active == True
        ).first()
    
    @staticmethod
    def update_recruiter(db: Session, recruiter_id: str, update_data: RecruiterUpdate) -> Optional[RecruiterDB]:
        """Update a recruiter's profile"""
        recruiter = RecruiterService.get_recruiter(db, recruiter_id)
        if not recruiter:
            return None
        
        update_dict = update_data.dict(exclude_unset=True)
        
        # Handle notification preferences separately if provided
        if "notification_preferences" in update_dict:
            if update_dict["notification_preferences"]:
                recruiter.notification_preferences = {
                    **recruiter.notification_preferences,
                    **update_dict["notification_preferences"]
                }
            del update_dict["notification_preferences"]
        
        for key, value in update_dict.items():
            setattr(recruiter, key, value)
        
        try:
            db.commit()
            db.refresh(recruiter)
            return recruiter
        except Exception as e:
            logger.error(f"Error updating recruiter: {e}")
            db.rollback()
            raise
    
    @staticmethod
    def update_password(db: Session, recruiter_id: str, password_data: RecruiterPasswordUpdate) -> bool:
        """Update a recruiter's password"""
        recruiter = RecruiterService.get_recruiter(db, recruiter_id)
        if not recruiter:
            return False
        
        # Verify current password
        if not AuthService.verify_password(password_data.current_password, recruiter.password_hash):
            raise ValueError("Current password is incorrect")
        
        # Update to new password
        recruiter.password_hash = AuthService.hash_password(password_data.new_password)
        
        try:
            db.commit()
            return True
        except Exception as e:
            logger.error(f"Error updating password: {e}")
            db.rollback()
            return False
    
    @staticmethod
    def delete_recruiter(db: Session, recruiter_id: str) -> bool:
        """Soft delete a recruiter"""
        recruiter = RecruiterService.get_recruiter(db, recruiter_id)
        if not recruiter:
            return False
        
        recruiter.is_active = False
        
        try:
            db.commit()
            return True
        except Exception as e:
            logger.error(f"Error deleting recruiter: {e}")
            db.rollback()
            return False
    
    @staticmethod
    def list_company_recruiters(db: Session, company_id: str, skip: int = 0, limit: int = 100) -> List[RecruiterDB]:
        """List all recruiters for a company"""
        return db.query(RecruiterDB).filter(
            RecruiterDB.company_id == company_id,
            RecruiterDB.is_active == True
        ).offset(skip).limit(limit).all()
    
    @staticmethod
    def list_department_recruiters(db: Session, department_id: str) -> List[RecruiterDB]:
        """List all recruiters for a department"""
        return db.query(RecruiterDB).filter(
            RecruiterDB.department_id == department_id,
            RecruiterDB.is_active == True
        ).all()
    
    @staticmethod
    def update_recruiter_permissions(
        db: Session,
        recruiter_id: str,
        can_create_jobs: Optional[bool] = None,
        can_view_all_candidates: Optional[bool] = None,
        can_manage_recruiters: Optional[bool] = None
    ) -> Optional[RecruiterDB]:
        """Update a recruiter's permissions"""
        recruiter = RecruiterService.get_recruiter(db, recruiter_id)
        if not recruiter:
            return None
        
        if can_create_jobs is not None:
            recruiter.can_create_jobs = can_create_jobs
        if can_view_all_candidates is not None:
            recruiter.can_view_all_candidates = can_view_all_candidates
        if can_manage_recruiters is not None:
            recruiter.can_manage_recruiters = can_manage_recruiters
        
        try:
            db.commit()
            db.refresh(recruiter)
            return recruiter
        except Exception as e:
            logger.error(f"Error updating permissions: {e}")
            db.rollback()
            raise
    
    @staticmethod
    def get_recruiter_stats(db: Session, recruiter_id: str) -> RecruiterStats:
        """Get statistics for a recruiter"""
        recruiter = RecruiterService.get_recruiter(db, recruiter_id)
        if not recruiter:
            return RecruiterStats()
        
        # TODO: Calculate real statistics when Job and Candidate tracking is implemented
        
        return RecruiterStats(
            total_hires=recruiter.total_hires,
            active_jobs_count=recruiter.active_jobs_count,
            avg_time_to_hire=recruiter.avg_time_to_hire,
            success_rate=recruiter.success_rate,
            total_candidates_reviewed=0,  # TODO: Implement
            interviews_scheduled=0,  # TODO: Implement
            hires_this_month=0,  # TODO: Implement
            hires_this_quarter=0,  # TODO: Implement
            hires_this_year=0  # TODO: Implement
        )
    
    @staticmethod
    def verify_recruiter_email(db: Session, recruiter_id: str) -> bool:
        """Mark a recruiter's email as verified"""
        recruiter = RecruiterService.get_recruiter(db, recruiter_id)
        if not recruiter:
            return False
        
        recruiter.is_email_verified = True
        
        try:
            db.commit()
            return True
        except Exception as e:
            logger.error(f"Error verifying email: {e}")
            db.rollback()
            return False