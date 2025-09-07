"""
Company Registration Service

Handles the complete company registration workflow:
1. Create company
2. Create admin recruiter for the company
3. Maintain proper relationships
"""

import logging
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import Dict, Any

from ..schemas.company import CompanyCreate
from ..schemas.recruiter import RecruiterCreate, Recruiter
from ..database.models import CompanyDB, RecruiterDB
from ..services.company_service import CompanyService
from ..services.recruiter_service import RecruiterService

logger = logging.getLogger(__name__)


class CompanyRegistrationService:
    
    @staticmethod
    def register_company_with_admin(
        db: Session, 
        company_data: CompanyCreate, 
        admin_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Register a new company with its admin user in a single transaction.
        
        Steps:
        1. Create company
        2. Create admin recruiter linked to the company
        3. Return both objects with proper relationships
        """
        try:
            # Step 1: Create the company
            logger.info(f"Creating company: {company_data.display_name}")
            company = CompanyService.create_company(db, company_data)
            
            # Step 2: Create admin recruiter data with company relationship
            admin_recruiter_data = RecruiterCreate(
                email=admin_data["email"],
                password=admin_data["password"],
                first_name=admin_data["first_name"],
                last_name=admin_data["last_name"],
                phone=admin_data.get("phone"),
                job_title=admin_data["job_title"],
                company_id=company.id,  # Link to created company
                role="admin",  # Set as admin
                bio=admin_data.get("bio"),
                specializations=admin_data.get("specializations", []),
            )
            
            # Step 3: Create the admin recruiter
            logger.info(f"Creating admin recruiter: {admin_data['email']}")
            admin_recruiter = RecruiterService.create_recruiter(db, admin_recruiter_data)
            
            # Step 4: Prepare response data (convert ORM to dict to avoid serialization issues)
            response_data = {
                "company": {
                    "id": company.id,
                    "name": company.name,
                    "display_name": company.display_name,
                    "description": company.description,
                    "website": company.website,
                    "logo_url": company.logo_url,
                    "industry": company.industry.value if company.industry else None,
                    "company_size": company.company_size.value if company.company_size else None,
                    "founded_year": company.founded_year,
                    "headquarters_location": company.headquarters_location,
                    "linkedin_url": company.linkedin_url,
                    "twitter_url": company.twitter_url,
                    "github_url": company.github_url,
                    "is_verified": company.is_verified,
                    "is_active": company.is_active,
                    "subscription_tier": company.subscription_tier,
                    "created_at": company.created_at,
                },
                "admin_recruiter": {
                    "id": admin_recruiter.id,
                    "email": admin_recruiter.email,
                    "first_name": admin_recruiter.first_name,
                    "last_name": admin_recruiter.last_name,
                    "phone": admin_recruiter.phone,
                    "job_title": admin_recruiter.job_title,
                    "role": admin_recruiter.role.value if admin_recruiter.role else None,
                    "company_id": admin_recruiter.company_id,
                    "bio": admin_recruiter.bio,
                    "specializations": admin_recruiter.specializations or [],
                    "timezone": admin_recruiter.timezone,
                    "is_active": admin_recruiter.is_active,
                    "is_email_verified": admin_recruiter.is_email_verified,
                    "created_at": admin_recruiter.created_at,
                }
            }
            
            logger.info(f"Successfully registered company {company.display_name} with admin {admin_data['email']}")
            return response_data
            
        except IntegrityError as e:
            logger.error(f"Database integrity error during company registration: {e}")
            db.rollback()
            if "email" in str(e).lower():
                raise ValueError("An account with this email already exists")
            else:
                raise ValueError("Registration failed due to data conflict")
                
        except Exception as e:
            logger.error(f"Error during company registration: {e}")
            db.rollback()
            raise