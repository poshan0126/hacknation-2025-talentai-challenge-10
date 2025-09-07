from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, func
from typing import List, Optional
from datetime import datetime
import logging

from ..database.connection import get_db
from ..database.models import JobDB, CandidateDB, JobCandidateDB
from ..models.candidate import CandidateStatus, CandidateResponse, UpdateCandidateStatus
import uuid

router = APIRouter(prefix="/api/jobs", tags=["candidates"])
logger = logging.getLogger(__name__)

@router.get("/{job_id}/candidates", response_model=List[CandidateResponse])
async def get_all_candidates(
    job_id: str,
    db: Session = Depends(get_db)
):
    """Get all candidates for a specific job (all statuses)"""
    try:
        # Verify job exists
        job = db.query(JobDB).filter(JobDB.id == job_id).first()
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        # Get all candidates for this job
        job_candidates = db.query(JobCandidateDB).filter(
            JobCandidateDB.job_id == job_id
        ).all()
        
        candidates = []
        for jc in job_candidates:
            candidate = db.query(CandidateDB).filter(CandidateDB.id == jc.candidate_id).first()
            if candidate:
                candidates.append(CandidateResponse(
                    id=candidate.id,
                    anonymous_id=candidate.anonymous_id,
                    title=candidate.title,
                    skills=candidate.skills or [],
                    experience_years=candidate.experience_years,
                    location=candidate.location,
                    summary=candidate.summary,
                    status=jc.status,
                    score=jc.score,
                    applied_at=jc.applied_at,
                    recommended_at=jc.recommended_at,
                    shortlisted_at=jc.shortlisted_at,
                    hired_at=jc.hired_at,
                    rejected_at=jc.rejected_at,
                    notes=jc.notes
                ))
        
        return candidates
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching candidates for job {job_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch candidates: {str(e)}")

@router.get("/{job_id}/candidates/applicants", response_model=List[CandidateResponse])
async def get_applicant_candidates(
    job_id: str,
    db: Session = Depends(get_db)
):
    """Get only applicant candidates for a specific job"""
    return await get_candidates_by_status(job_id, "applicant", db)

@router.get("/{job_id}/candidates/recommended", response_model=List[CandidateResponse])
async def get_recommended_candidates(
    job_id: str,
    db: Session = Depends(get_db)
):
    """Get only recommended candidates for a specific job"""
    return await get_candidates_by_status(job_id, "recommended", db)

@router.get("/{job_id}/candidates/shortlisted", response_model=List[CandidateResponse])
async def get_shortlisted_candidates(
    job_id: str,
    db: Session = Depends(get_db)
):
    """Get only shortlisted candidates for a specific job"""
    return await get_candidates_by_status(job_id, "shortlisted", db)

@router.get("/{job_id}/candidates/hired", response_model=List[CandidateResponse])
async def get_hired_candidates(
    job_id: str,
    db: Session = Depends(get_db)
):
    """Get only hired candidates for a specific job"""
    return await get_candidates_by_status(job_id, "hired", db)

async def get_candidates_by_status(job_id: str, status: str, db: Session):
    """Helper function to get candidates by status"""
    try:
        # Verify job exists
        job = db.query(JobDB).filter(JobDB.id == job_id).first()
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        # Get candidates with specific status for this job
        job_candidates = db.query(JobCandidateDB).filter(
            and_(
                JobCandidateDB.job_id == job_id,
                JobCandidateDB.status == status
            )
        ).all()
        
        candidates = []
        for jc in job_candidates:
            candidate = db.query(CandidateDB).filter(CandidateDB.id == jc.candidate_id).first()
            if candidate:
                candidates.append(CandidateResponse(
                    id=candidate.id,
                    anonymous_id=candidate.anonymous_id,
                    title=candidate.title,
                    skills=candidate.skills or [],
                    experience_years=candidate.experience_years,
                    location=candidate.location,
                    summary=candidate.summary,
                    status=jc.status,
                    score=jc.score,
                    applied_at=jc.applied_at,
                    recommended_at=jc.recommended_at,
                    shortlisted_at=jc.shortlisted_at,
                    hired_at=jc.hired_at,
                    rejected_at=jc.rejected_at,
                    notes=jc.notes
                ))
        
        return candidates
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching {status} candidates for job {job_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch {status} candidates: {str(e)}")

@router.post("/{job_id}/candidates/{candidate_id}/status")
async def update_candidate_status(
    job_id: str,
    candidate_id: str,
    status_update: UpdateCandidateStatus,
    db: Session = Depends(get_db)
):
    """Update a candidate's status for a specific job"""
    try:
        # Find the job-candidate relationship
        job_candidate = db.query(JobCandidateDB).filter(
            and_(
                JobCandidateDB.job_id == job_id,
                JobCandidateDB.candidate_id == candidate_id
            )
        ).first()
        
        if not job_candidate:
            raise HTTPException(status_code=404, detail="Candidate not found for this job")
        
        # Update status and relevant timestamp
        job_candidate.status = status_update.status
        if status_update.notes:
            job_candidate.notes = status_update.notes
        
        # Update timestamps based on status
        now = datetime.utcnow()
        if status_update.status == "applicant":
            job_candidate.applied_at = now
        elif status_update.status == "recommended":
            job_candidate.recommended_at = now
        elif status_update.status == "shortlisted":
            job_candidate.shortlisted_at = now
        elif status_update.status == "hired":
            job_candidate.hired_at = now
        elif status_update.status == "rejected":
            job_candidate.rejected_at = now
        
        job_candidate.updated_at = now
        
        db.commit()
        return {"message": f"Candidate status updated to {status_update.status}"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error updating candidate status: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update candidate status: {str(e)}")

@router.post("/{job_id}/candidates/add")
async def add_candidate_to_job(
    job_id: str,
    candidate_id: str = Query(...),
    status: str = Query("applicant"),
    score: Optional[float] = Query(None),
    db: Session = Depends(get_db)
):
    """Add a candidate to a job with initial status"""
    try:
        # Check if relationship already exists
        existing = db.query(JobCandidateDB).filter(
            and_(
                JobCandidateDB.job_id == job_id,
                JobCandidateDB.candidate_id == candidate_id
            )
        ).first()
        
        if existing:
            # If already exists, just update the status
            existing.status = status
            if score is not None:
                existing.score = score
            
            # Update timestamps based on status
            now = datetime.utcnow()
            if status == "shortlisted":
                existing.shortlisted_at = now
            elif status == "hired":
                existing.hired_at = now
            elif status == "rejected":
                existing.rejected_at = now
            existing.updated_at = now
            
            db.commit()
            return {"message": f"Candidate status updated to {status}"}
        
        # Check if candidate exists in database, if not create a basic entry
        candidate = db.query(CandidateDB).filter(CandidateDB.id == candidate_id).first()
        if not candidate:
            # Create a basic candidate entry for tracking
            candidate = CandidateDB(
                id=candidate_id,
                anonymous_id=f"ANON_{candidate_id[:8]}",
                title="Candidate",
                created_at=datetime.utcnow()
            )
            db.add(candidate)
        
        # Create new job-candidate relationship
        job_candidate = JobCandidateDB(
            id=str(uuid.uuid4()),
            job_id=job_id,
            candidate_id=candidate_id,
            status=status,
            score=score
        )
        
        # Set initial timestamp based on status
        now = datetime.utcnow()
        if status == "applicant":
            job_candidate.applied_at = now
        elif status == "recommended":
            job_candidate.recommended_at = now
        elif status == "shortlisted":
            job_candidate.shortlisted_at = now
        elif status == "hired":
            job_candidate.hired_at = now
        
        db.add(job_candidate)
        db.commit()
        
        return {"message": f"Candidate added to job as {status}"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error adding candidate to job: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to add candidate to job: {str(e)}")