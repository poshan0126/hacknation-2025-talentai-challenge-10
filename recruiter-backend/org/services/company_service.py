from typing import List, Optional
from sqlalchemy.orm import Session
import logging
import uuid

from ..database.models import CompanyDB, DepartmentDB, RecruiterDB
from ..schemas.company import CompanyCreate, CompanyUpdate, DepartmentCreate, DepartmentUpdate

logger = logging.getLogger(__name__)


class CompanyService:
    @staticmethod
    def create_company(db: Session, company_data: CompanyCreate) -> CompanyDB:
        """Create a new company"""
        try:
            company = CompanyDB(
                id=str(uuid.uuid4()),
                **company_data.dict()
            )
            db.add(company)
            
            # Create default department
            default_dept = DepartmentDB(
                id=str(uuid.uuid4()),
                company_id=company.id,
                name="General",
                description="Default department"
            )
            db.add(default_dept)
            
            db.commit()
            db.refresh(company)
            return company
        except Exception as e:
            logger.error(f"Error creating company: {e}")
            db.rollback()
            raise
    
    @staticmethod
    def get_company(db: Session, company_id: str) -> Optional[CompanyDB]:
        """Get a company by ID"""
        return db.query(CompanyDB).filter(
            CompanyDB.id == company_id,
            CompanyDB.is_active == True
        ).first()
    
    @staticmethod
    def get_company_by_name(db: Session, name: str) -> Optional[CompanyDB]:
        """Get a company by name"""
        return db.query(CompanyDB).filter(
            CompanyDB.name == name,
            CompanyDB.is_active == True
        ).first()
    
    @staticmethod
    def update_company(db: Session, company_id: str, update_data: CompanyUpdate) -> Optional[CompanyDB]:
        """Update a company"""
        company = CompanyService.get_company(db, company_id)
        if not company:
            return None
        
        update_dict = update_data.dict(exclude_unset=True)
        for key, value in update_dict.items():
            setattr(company, key, value)
        
        try:
            db.commit()
            db.refresh(company)
            return company
        except Exception as e:
            logger.error(f"Error updating company: {e}")
            db.rollback()
            raise
    
    @staticmethod
    def delete_company(db: Session, company_id: str) -> bool:
        """Soft delete a company"""
        company = CompanyService.get_company(db, company_id)
        if not company:
            return False
        
        company.is_active = False
        
        # Deactivate all recruiters
        db.query(RecruiterDB).filter(
            RecruiterDB.company_id == company_id
        ).update({"is_active": False})
        
        try:
            db.commit()
            return True
        except Exception as e:
            logger.error(f"Error deleting company: {e}")
            db.rollback()
            return False
    
    @staticmethod
    def list_companies(db: Session, skip: int = 0, limit: int = 100) -> List[CompanyDB]:
        """List all active companies"""
        return db.query(CompanyDB).filter(
            CompanyDB.is_active == True
        ).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_company_stats(db: Session, company_id: str) -> dict:
        """Get statistics for a company"""
        company = CompanyService.get_company(db, company_id)
        if not company:
            return {}
        
        total_recruiters = db.query(RecruiterDB).filter(
            RecruiterDB.company_id == company_id,
            RecruiterDB.is_active == True
        ).count()
        
        total_departments = db.query(DepartmentDB).filter(
            DepartmentDB.company_id == company_id
        ).count()
        
        # TODO: Add job statistics when Job model is linked
        
        return {
            "total_recruiters": total_recruiters,
            "total_departments": total_departments,
            "active_jobs": 0,  # TODO: Implement
            "total_hires": 0,  # TODO: Implement
        }


class DepartmentService:
    @staticmethod
    def create_department(db: Session, dept_data: DepartmentCreate) -> DepartmentDB:
        """Create a new department"""
        try:
            department = DepartmentDB(
                id=str(uuid.uuid4()),
                **dept_data.dict()
            )
            db.add(department)
            db.commit()
            db.refresh(department)
            return department
        except Exception as e:
            logger.error(f"Error creating department: {e}")
            db.rollback()
            raise
    
    @staticmethod
    def get_department(db: Session, dept_id: str) -> Optional[DepartmentDB]:
        """Get a department by ID"""
        return db.query(DepartmentDB).filter(
            DepartmentDB.id == dept_id
        ).first()
    
    @staticmethod
    def list_company_departments(db: Session, company_id: str) -> List[DepartmentDB]:
        """List all departments for a company"""
        return db.query(DepartmentDB).filter(
            DepartmentDB.company_id == company_id
        ).all()
    
    @staticmethod
    def update_department(db: Session, dept_id: str, update_data: DepartmentUpdate) -> Optional[DepartmentDB]:
        """Update a department"""
        department = DepartmentService.get_department(db, dept_id)
        if not department:
            return None
        
        update_dict = update_data.dict(exclude_unset=True)
        for key, value in update_dict.items():
            setattr(department, key, value)
        
        try:
            db.commit()
            db.refresh(department)
            return department
        except Exception as e:
            logger.error(f"Error updating department: {e}")
            db.rollback()
            raise
    
    @staticmethod
    def delete_department(db: Session, dept_id: str) -> bool:
        """Delete a department"""
        department = DepartmentService.get_department(db, dept_id)
        if not department:
            return False
        
        try:
            db.delete(department)
            db.commit()
            return True
        except Exception as e:
            logger.error(f"Error deleting department: {e}")
            db.rollback()
            return False