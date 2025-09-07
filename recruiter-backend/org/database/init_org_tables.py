#!/usr/bin/env python3
"""
Initialize organization tables (Company, Department, Recruiter)
Run this script to create the tables in the database.
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from sqlalchemy import create_engine
from candidate_recommendation.database.connection import Base, DATABASE_URL
from org.database.models import CompanyDB, DepartmentDB, RecruiterDB
from org.services.auth_service import AuthService
import uuid


def init_org_tables():
    """Create organization tables in the database"""
    engine = create_engine(DATABASE_URL)
    
    # Create tables
    Base.metadata.create_all(bind=engine, tables=[
        CompanyDB.__table__,
        DepartmentDB.__table__,
        RecruiterDB.__table__
    ])
    
    print("✅ Organization tables created successfully!")
    
    # Create a default company and admin user for testing
    from sqlalchemy.orm import Session
    
    with Session(engine) as session:
        # Check if default company exists
        existing_company = session.query(CompanyDB).filter(
            CompanyDB.name == "talentai_demo"
        ).first()
        
        if not existing_company:
            # Create default company
            demo_company = CompanyDB(
                id=str(uuid.uuid4()),
                name="talentai_demo",
                display_name="TalentAI Demo Company",
                description="Demo company for testing TalentAI platform",
                industry="technology",
                company_size="medium",
                headquarters_location="San Francisco, CA",
                locations=["San Francisco, CA", "New York, NY", "Remote"],
                culture_values=["Innovation", "Diversity", "Excellence", "Collaboration"],
                benefits=["Health Insurance", "401k", "Remote Work", "Professional Development"],
                tech_stack=["Python", "React", "FastAPI", "PostgreSQL"],
                is_verified=True,
                is_active=True
            )
            session.add(demo_company)
            session.flush()
            
            # Create default departments
            engineering_dept = DepartmentDB(
                id=str(uuid.uuid4()),
                company_id=demo_company.id,
                name="Engineering",
                description="Software development and engineering team"
            )
            hr_dept = DepartmentDB(
                id=str(uuid.uuid4()),
                company_id=demo_company.id,
                name="Human Resources",
                description="HR and recruitment team"
            )
            session.add(engineering_dept)
            session.add(hr_dept)
            session.flush()
            
            # Create default admin recruiter
            admin_recruiter = RecruiterDB(
                id=str(uuid.uuid4()),
                company_id=demo_company.id,
                department_id=hr_dept.id,
                email="admin@talentai.demo",
                password_hash=AuthService.hash_password("Admin123!"),
                first_name="Admin",
                last_name="User",
                job_title="HR Manager",
                role="admin",
                bio="Platform administrator for TalentAI Demo Company",
                years_of_experience=10,
                specializations=["Technical Recruiting", "Executive Search", "Diversity Hiring"],
                can_create_jobs=True,
                can_view_all_candidates=True,
                can_manage_recruiters=True,
                is_active=True,
                is_email_verified=True
            )
            
            # Create sample recruiter
            sample_recruiter = RecruiterDB(
                id=str(uuid.uuid4()),
                company_id=demo_company.id,
                department_id=hr_dept.id,
                email="recruiter@talentai.demo",
                password_hash=AuthService.hash_password("Recruiter123!"),
                first_name="Sarah",
                last_name="Johnson",
                job_title="Senior Technical Recruiter",
                role="recruiter",
                bio="Experienced technical recruiter specializing in engineering talent",
                years_of_experience=5,
                specializations=["Frontend Engineering", "Backend Engineering", "DevOps"],
                can_create_jobs=True,
                can_view_all_candidates=False,
                can_manage_recruiters=False,
                is_active=True,
                is_email_verified=True
            )
            
            session.add(admin_recruiter)
            session.add(sample_recruiter)
            session.commit()
            
            print("\n✅ Demo data created successfully!")
            print("\n📧 Login Credentials:")
            print("=" * 50)
            print("Admin Account:")
            print("  Email: admin@talentai.demo")
            print("  Password: Admin123!")
            print("\nRecruiter Account:")
            print("  Email: recruiter@talentai.demo")
            print("  Password: Recruiter123!")
            print("=" * 50)
        else:
            print("\n⚠️  Demo company already exists, skipping demo data creation")


if __name__ == "__main__":
    init_org_tables()