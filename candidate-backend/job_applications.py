"""
API endpoints for job applications.
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import sqlite3
import json
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["job-applications"])

# Database helper functions
def get_db():
    """Get database connection."""
    conn = sqlite3.connect("../data/talentai.db")
    conn.row_factory = sqlite3.Row
    return conn

def init_applications_table():
    """Initialize applications table if it doesn't exist."""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            job_id TEXT NOT NULL,
            candidate_id TEXT NOT NULL,
            application_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'pending',
            cover_letter TEXT,
            resume_version TEXT,
            UNIQUE(job_id, candidate_id)
        )
    """)
    
    conn.commit()
    conn.close()

# Initialize table on startup
init_applications_table()

# Request/Response models
class ApplicationRequest(BaseModel):
    job_id: str
    candidate_id: str
    cover_letter: Optional[str] = ""
    status: Optional[str] = "pending"

class ApplicationResponse(BaseModel):
    success: bool
    message: str
    application_id: Optional[int] = None

class ApplicationStatus(BaseModel):
    has_applied: bool
    application_date: Optional[str] = None
    status: Optional[str] = None

@router.post("/applications/apply", response_model=ApplicationResponse)
async def apply_to_job(request: ApplicationRequest):
    """Submit a job application."""
    conn = get_db()
    cursor = conn.cursor()
    
    try:
        # Check if already applied
        cursor.execute("""
            SELECT id FROM applications 
            WHERE job_id = ? AND candidate_id = ?
        """, (request.job_id, request.candidate_id))
        
        existing = cursor.fetchone()
        if existing:
            return ApplicationResponse(
                success=False,
                message="You have already applied to this job"
            )
        
        # Insert application
        cursor.execute("""
            INSERT INTO applications (job_id, candidate_id, cover_letter, status)
            VALUES (?, ?, ?, ?)
        """, (request.job_id, request.candidate_id, request.cover_letter, request.status))
        
        application_id = cursor.lastrowid
        conn.commit()
        
        # Also update the recruiter's job applicants count (if connected)
        try:
            import aiohttp
            import asyncio
            
            async def update_recruiter_job():
                async with aiohttp.ClientSession() as session:
                    url = f"http://localhost:8002/api/jobs/{request.job_id}/apply"
                    await session.post(url, json={"candidate_id": request.candidate_id})
            
            # Run in background
            asyncio.create_task(update_recruiter_job())
        except Exception as e:
            logger.warning(f"Could not update recruiter backend: {e}")
        
        return ApplicationResponse(
            success=True,
            message="Application submitted successfully",
            application_id=application_id
        )
        
    except Exception as e:
        logger.error(f"Error submitting application: {e}")
        return ApplicationResponse(
            success=False,
            message=f"Failed to submit application: {str(e)}"
        )
    finally:
        conn.close()

@router.get("/applications/status/{job_id}/{candidate_id}", response_model=ApplicationStatus)
async def check_application_status(job_id: str, candidate_id: str):
    """Check if a candidate has applied to a job."""
    conn = get_db()
    cursor = conn.cursor()
    
    try:
        cursor.execute("""
            SELECT application_date, status 
            FROM applications 
            WHERE job_id = ? AND candidate_id = ?
        """, (job_id, candidate_id))
        
        result = cursor.fetchone()
        
        if result:
            return ApplicationStatus(
                has_applied=True,
                application_date=result["application_date"],
                status=result["status"]
            )
        else:
            return ApplicationStatus(has_applied=False)
            
    finally:
        conn.close()

@router.get("/applications/user/{candidate_id}")
async def get_user_applications(candidate_id: str):
    """Get all applications for a user."""
    conn = get_db()
    cursor = conn.cursor()
    
    try:
        cursor.execute("""
            SELECT * FROM applications 
            WHERE candidate_id = ?
            ORDER BY application_date DESC
        """, (candidate_id,))
        
        applications = []
        for row in cursor.fetchall():
            applications.append({
                "id": row["id"],
                "job_id": row["job_id"],
                "application_date": row["application_date"],
                "status": row["status"],
                "cover_letter": row["cover_letter"]
            })
        
        return applications
        
    finally:
        conn.close()

@router.put("/applications/{application_id}/withdraw")
async def withdraw_application(application_id: int):
    """Withdraw an application."""
    conn = get_db()
    cursor = conn.cursor()
    
    try:
        cursor.execute("""
            UPDATE applications 
            SET status = 'withdrawn'
            WHERE id = ?
        """, (application_id,))
        
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Application not found")
        
        conn.commit()
        return {"success": True, "message": "Application withdrawn"}
        
    finally:
        conn.close()

@router.get("/jobs/{job_id}")
async def get_job_details(job_id: str):
    """Get job details from recruiter backend."""
    import aiohttp
    
    try:
        async with aiohttp.ClientSession() as session:
            # First try to get from recruiter backend
            url = f"http://localhost:8002/api/jobs/{job_id}"
            async with session.get(url) as response:
                if response.status == 200:
                    job = await response.json()
                    
                    # Transform to our format with additional fields
                    return {
                        "job_id": job.get("id", job_id),
                        "title": job.get("title", ""),
                        "company": job.get("company", ""),
                        "location": job.get("location"),
                        "description": job.get("description", ""),
                        "requirements": job.get("requirements", []),
                        "responsibilities": job.get("responsibilities", []),
                        "benefits": job.get("benefits", []),
                        "preferred_skills": job.get("preferred_skills", []),
                        "job_type": job.get("job_type"),
                        "work_arrangement": job.get("work_arrangement"),
                        "experience_level": job.get("experience_level"),
                        "salary_range": job.get("salary_range"),
                        "posted_date": job.get("created_at"),
                        "applicants_count": job.get("applicants_count", 0),
                        "status": job.get("status", "active"),
                        "match_score": 0.85,  # This should come from recommendation engine
                        "skills_match": [],  # This should come from recommendation engine
                        "summary": job.get("description", "")[:200] + "..."
                    }
                else:
                    raise HTTPException(status_code=404, detail="Job not found")
    except Exception as e:
        logger.error(f"Error fetching job details: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch job details: {str(e)}")