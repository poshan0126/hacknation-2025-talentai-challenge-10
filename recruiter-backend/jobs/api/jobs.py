from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
import logging
from datetime import datetime, timedelta

from candidate_recommendation.database.connection import get_db
from candidate_recommendation.database.models import JobDB
from candidate_recommendation.models.recommendation import JobDescription
from org.api.auth import get_current_user, get_current_user_optional
from org.database.models import CompanyDB, RecruiterDB

router = APIRouter(prefix="/api/jobs", tags=["jobs"])
logger = logging.getLogger(__name__)

@router.post("/", response_model=JobDescription)
async def create_job(
    job: JobDescription, 
    current_user: RecruiterDB = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new job posting with automatic company and recruiter info."""
    try:
        # Check if user has permission to create jobs
        if not current_user.can_create_jobs and current_user.role != "admin":
            raise HTTPException(
                status_code=403,
                detail="You don't have permission to create jobs"
            )
        
        # Get company details
        company = db.query(CompanyDB).filter(CompanyDB.id == current_user.company_id).first()
        if not company:
            raise HTTPException(status_code=404, detail="Company not found")
        
        # Convert expiry date string to datetime if provided
        expiry_date = None
        if job.expiry_date:
            if job.expiry_date.isdigit():
                # If it's just days, calculate from now
                expiry_date = datetime.utcnow() + timedelta(days=int(job.expiry_date))
            else:
                # Try to parse as date string
                expiry_date = datetime.fromisoformat(job.expiry_date.replace('Z', '+00:00'))
        else:
            expiry_date = datetime.utcnow() + timedelta(days=30)  # Default 30 days
        
        job_db = JobDB(
            id=job.id,
            title=job.title,
            company_id=str(current_user.company_id),  # Automatically set from logged-in user
            company_name=company.display_name,  # Automatically set company name
            department_id=str(current_user.department_id) if current_user.department_id else None,
            description=job.description,
            requirements=job.requirements,
            preferred_skills=job.preferred_skills,
            responsibilities=job.responsibilities,
            benefits=job.benefits,
            location=job.location,
            salary_range=job.salary_range,
            job_type=job.job_type,
            work_arrangement=job.work_arrangement,
            experience_level=job.experience_level,
            priority=job.priority,
            status=job.status,
            expiry_date=expiry_date,
            applicants_count=job.applicants_count,
            debugging_challenge=job.debugging_challenge,
            created_by_id=str(current_user.id),  # Automatically set from logged-in user
            created_by=f"{current_user.first_name} {current_user.last_name}"  # Set recruiter name
        )
        
        db.add(job_db)
        db.commit()
        db.refresh(job_db)
        
        # Return the job with company info
        job.company = company.display_name  # Override with actual company name
        return job
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating job: {str(e)}")
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create job: {str(e)}")

@router.get("/", response_model=List[JobDescription])
async def list_jobs(
    status: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    filter_type: Optional[str] = Query("company", description="all, company, or mine"),
    current_user: Optional[RecruiterDB] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    """List jobs based on filter type: all (no auth), company (auth required), or mine (auth required)."""
    query = db.query(JobDB).order_by(JobDB.created_at.desc())
    
    # Apply filtering based on filter_type and authentication
    if filter_type == "all":
        # No filtering - show all jobs (public view)
        pass
    elif filter_type == "company" and current_user:
        # Show only jobs from the user's company
        query = query.filter(JobDB.company_id == str(current_user.company_id))
    elif filter_type == "mine" and current_user:
        # Show only jobs created by the current user
        query = query.filter(JobDB.created_by_id == str(current_user.id))
    elif current_user:
        # Default: if authenticated, show company jobs
        query = query.filter(JobDB.company_id == str(current_user.company_id))
    
    if status:
        query = query.filter(JobDB.status == status)
    
    jobs = query.offset(skip).limit(limit).all()
    
    return [
        JobDescription(
            id=job.id,
            title=job.title,
            company=job.company_name or job.company,  # Use company_name if available
            description=job.description,
            requirements=job.requirements or [],
            preferred_skills=job.preferred_skills or [],
            responsibilities=job.responsibilities or [],
            benefits=job.benefits or [],
            location=job.location,
            salary_range=job.salary_range,
            job_type=job.job_type,
            work_arrangement=job.work_arrangement,
            experience_level=job.experience_level,
            priority=job.priority,
            status=job.status,
            expiry_date=job.expiry_date.isoformat() if job.expiry_date else None,
            applicants_count=job.applicants_count,
            debugging_challenge=job.debugging_challenge,
            created_at=job.created_at.isoformat() if job.created_at else None,
            created_by=job.created_by
        )
        for job in jobs
    ]

@router.get("/{job_id}", response_model=JobDescription)
async def get_job(job_id: str, db: Session = Depends(get_db)):
    """Get job details by ID."""
    job = db.query(JobDB).filter(JobDB.id == job_id).first()
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return JobDescription(
        id=job.id,
        title=job.title,
        company=job.company_name or "Unknown Company",
        description=job.description,
        requirements=job.requirements or [],
        preferred_skills=job.preferred_skills or [],
        responsibilities=job.responsibilities or [],
        benefits=job.benefits or [],
        location=job.location,
        salary_range=job.salary_range,
        job_type=job.job_type,
        work_arrangement=job.work_arrangement,
        experience_level=job.experience_level,
        priority=job.priority,
        status=job.status,
        expiry_date=job.expiry_date.isoformat() if job.expiry_date else None,
        applicants_count=job.applicants_count,
        debugging_challenge=job.debugging_challenge
    )

@router.put("/{job_id}", response_model=JobDescription)
async def update_job(
    job_id: str, 
    job: JobDescription, 
    current_user: RecruiterDB = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update an existing job (only by creator or admin)."""
    job_db = db.query(JobDB).filter(JobDB.id == job_id).first()
    
    if not job_db:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Check permissions: must be from same company
    if job_db.company_id != str(current_user.company_id):
        raise HTTPException(status_code=403, detail="You don't have access to this job")
    
    # Only admin or the creator can update
    if current_user.role != "admin" and job_db.created_by_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Only the creator or admin can update this job")
    
    # Update fields (but don't change company or creator info)
    for field in ['title', 'description', 'requirements', 'preferred_skills', 
                  'responsibilities', 'benefits', 'location', 'salary_range', 'job_type',
                  'work_arrangement', 'experience_level', 'priority', 'status', 
                  'applicants_count', 'debugging_challenge']:
        if hasattr(job, field):
            setattr(job_db, field, getattr(job, field))
    
    # Handle expiry date
    if job.expiry_date:
        if job.expiry_date.isdigit():
            job_db.expiry_date = datetime.utcnow() + timedelta(days=int(job.expiry_date))
        else:
            job_db.expiry_date = datetime.fromisoformat(job.expiry_date.replace('Z', '+00:00'))
    
    db.commit()
    db.refresh(job_db)
    
    # Return with company name
    job.company = job_db.company_name or job_db.company
    return job

@router.delete("/{job_id}")
async def delete_job(
    job_id: str, 
    current_user: RecruiterDB = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Soft delete a job posting (admin only) - sets status to 'deleted'."""
    job = db.query(JobDB).filter(JobDB.id == job_id).first()
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Check permissions: must be from same company
    if job.company_id != str(current_user.company_id):
        raise HTTPException(status_code=403, detail="You don't have access to this job")
    
    # Only admin can delete jobs
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only administrators can delete jobs")
    
    # Soft delete: set status to 'closed' instead of removing from database
    job.status = "closed"
    db.commit()
    
    return {"message": "Job closed successfully"}

@router.post("/{job_id}/apply")
async def record_application(job_id: str, request: dict, db: Session = Depends(get_db)):
    """Record a job application (called by candidate backend)."""
    try:
        job = db.query(JobDB).filter(JobDB.id == job_id).first()
        
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        # Increment applicants count
        job.applicants_count = (job.applicants_count or 0) + 1
        db.commit()
        
        return {"success": True, "message": "Application recorded", "applicants_count": job.applicants_count}
    except Exception as e:
        logger.error(f"Error recording application: {str(e)}")
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to record application: {str(e)}")