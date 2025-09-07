"""
FastAPI endpoints for job recommendation system.
"""

import json
import logging
import time
from typing import Dict, List, Optional, Any
from datetime import datetime

from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel

from .models import CandidateProfile, Job, JobMatch
from .job_recommender import JobRecommender
from .job_fetcher import job_fetcher
from .companies import companies_service
from .config import config

# Configure logging
logger = logging.getLogger(__name__)

# Log configuration on startup
config.log_config()

# Create router for job recommendations
router = APIRouter(prefix="/api/jobs", tags=["Job Recommendations"])

# Initialize the job recommender
try:
    recommender = JobRecommender(
        sbert_model="sentence-transformers/all-mpnet-base-v2",
        device="cpu",
        blend_alpha=0.25,
        title_weight=0.10,
        location_weight=0.05
    )
    logger.info("✅ Job recommender initialized successfully")
except Exception as e:
    logger.error(f"❌ Failed to initialize job recommender: {e}")
    recommender = None

# Request/Response models
class JobRecommendationRequest(BaseModel):
    candidate_profile: Dict[str, Any]
    top_n: Optional[int] = 10

class JobRecommendationResponse(BaseModel):
    success: bool
    recommendations: Optional[List[Dict[str, Any]]] = None
    error: Optional[str] = None
    processing_time: float
    total_jobs_analyzed: int
    total_recommendations: int

class ResumeJobRecommendationRequest(BaseModel):
    resume_data: Dict[str, Any]
    top_n: Optional[int] = 10

@router.post("/recommend", response_model=JobRecommendationResponse)
async def recommend_jobs(request: JobRecommendationRequest):
    """
    Recommend jobs for a candidate profile.
    
    Takes a candidate profile and list of available jobs,
    returns ranked job recommendations.
    """
    if recommender is None:
        raise HTTPException(status_code=500, detail="Job recommender not available")
    
    start_time = time.time()
    
    try:
        # Parse candidate profile
        profile_data = request.candidate_profile
        candidate = CandidateProfile(
            name=profile_data.get("name", ""),
            email=profile_data.get("email"),
            title=profile_data.get("title"),
            summary=profile_data.get("summary"),
            skills=profile_data.get("skills", []),
            experience=profile_data.get("experience", []),
            education=profile_data.get("education", []),
            preferred_locations=profile_data.get("preferred_locations", []),
            preferred_job_types=profile_data.get("preferred_job_types", []),
            min_salary=profile_data.get("min_salary")
        )
        
        # Always fetch available jobs from recruiter backend
        logger.info("Fetching jobs from recruiter backend")
        job_data_list = await job_fetcher.fetch_available_jobs()
        
        if not job_data_list:
            logger.warning("No jobs available from recruiter backend")
            return JobRecommendationResponse(
                success=True,
                recommendations=[],
                error="No jobs available at the moment",
                processing_time=time.time() - start_time,
                total_jobs_analyzed=0,
                total_recommendations=0
            )
        
        # Parse jobs
        jobs = []
        for job_data in job_data_list:
            job = Job(
                job_id=job_data.get("job_id", str(len(jobs))),
                title=job_data.get("title", ""),
                company=job_data.get("company", ""),
                description=job_data.get("description", ""),
                requirements=job_data.get("requirements", []),
                preferred_skills=job_data.get("preferred_skills", []),
                location=job_data.get("location"),
                job_type=job_data.get("job_type"),
                salary_range=job_data.get("salary_range")
            )
            jobs.append(job)
        
        # Get recommendations
        matches = recommender.recommend_jobs(candidate, jobs, top_n=request.top_n)
        
        # Convert to response format
        recommendations = []
        for match in matches:
            recommendations.append({
                "job_id": match.job_id,
                "title": match.title,
                "company": match.company,
                "location": match.location,
                "match_score": match.match_score,
                "skills_match": match.skills_match,
                "summary": match.summary,
                "job_type": match.job_type,
                "salary_range": match.salary_range
            })
        
        processing_time = time.time() - start_time
        
        return JobRecommendationResponse(
            success=True,
            recommendations=recommendations,
            error=None,
            processing_time=processing_time,
            total_jobs_analyzed=len(jobs),
            total_recommendations=len(recommendations)
        )
        
    except Exception as e:
        logger.error(f"Error during job recommendation: {e}")
        processing_time = time.time() - start_time
        
        return JobRecommendationResponse(
            success=False,
            recommendations=None,
            error=str(e),
            processing_time=processing_time,
            total_jobs_analyzed=0,
            total_recommendations=0
        )

@router.post("/recommend-from-resume", response_model=JobRecommendationResponse)
async def recommend_jobs_from_resume(request: ResumeJobRecommendationRequest):
    """
    Recommend jobs based on parsed resume data.
    
    Fetches available jobs from recruiter backend and
    returns ranked job recommendations.
    """
    if recommender is None:
        raise HTTPException(status_code=500, detail="Job recommender not available")
    
    start_time = time.time()
    
    try:
        # Always fetch available jobs from recruiter backend
        logger.info("Fetching jobs from recruiter backend")
        job_data_list = await job_fetcher.fetch_available_jobs()
        
        if not job_data_list:
            logger.warning("No jobs available from recruiter backend")
            return JobRecommendationResponse(
                success=True,
                recommendations=[],
                error="No jobs available at the moment",
                processing_time=time.time() - start_time,
                total_jobs_analyzed=0,
                total_recommendations=0
            )
        
        # Parse jobs
        jobs = []
        for job_data in job_data_list:
            job = Job(
                job_id=job_data.get("job_id", str(len(jobs))),
                title=job_data.get("title", ""),
                company=job_data.get("company", ""),
                description=job_data.get("description", ""),
                requirements=job_data.get("requirements", []),
                preferred_skills=job_data.get("preferred_skills", []),
                location=job_data.get("location"),
                job_type=job_data.get("job_type"),
                salary_range=job_data.get("salary_range")
            )
            jobs.append(job)
        
        # Get recommendations from resume
        matches = recommender.recommend_from_resume(
            request.resume_data, 
            jobs, 
            top_n=request.top_n
        )
        
        # Convert to response format
        recommendations = []
        for match in matches:
            recommendations.append({
                "job_id": match.job_id,
                "title": match.title,
                "company": match.company,
                "location": match.location,
                "match_score": match.match_score,
                "skills_match": match.skills_match,
                "summary": match.summary,
                "job_type": match.job_type,
                "salary_range": match.salary_range
            })
        
        processing_time = time.time() - start_time
        
        return JobRecommendationResponse(
            success=True,
            recommendations=recommendations,
            error=None,
            processing_time=processing_time,
            total_jobs_analyzed=len(jobs),
            total_recommendations=len(recommendations)
        )
        
    except Exception as e:
        logger.error(f"Error during job recommendation from resume: {e}")
        processing_time = time.time() - start_time
        
        return JobRecommendationResponse(
            success=False,
            recommendations=None,
            error=str(e),
            processing_time=processing_time,
            total_jobs_analyzed=0,
            total_recommendations=0
        )

@router.post("/recommend-file")
async def recommend_jobs_file(
    candidate_file: UploadFile = File(...),
    jobs_file: UploadFile = File(...),
    top_n: Optional[int] = Form(10)
):
    """
    Recommend jobs from uploaded files.
    
    Accepts JSON files for candidate profile and jobs list.
    """
    if recommender is None:
        raise HTTPException(status_code=500, detail="Job recommender not available")
    
    start_time = time.time()
    
    try:
        # Read candidate file
        candidate_content = await candidate_file.read()
        try:
            profile_data = json.loads(candidate_content.decode('utf-8'))
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="Invalid candidate JSON file")
        
        # Read jobs file
        jobs_content = await jobs_file.read()
        try:
            jobs_data = json.loads(jobs_content.decode('utf-8'))
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="Invalid jobs JSON file")
        
        # Handle both single job and list of jobs
        if isinstance(jobs_data, dict):
            jobs_list = [jobs_data]
        else:
            jobs_list = jobs_data
        
        # Create candidate profile
        candidate = CandidateProfile(
            name=profile_data.get("name", ""),
            email=profile_data.get("email"),
            title=profile_data.get("title"),
            summary=profile_data.get("summary"),
            skills=profile_data.get("skills", []),
            experience=profile_data.get("experience", []),
            education=profile_data.get("education", []),
            preferred_locations=profile_data.get("preferred_locations", []),
            preferred_job_types=profile_data.get("preferred_job_types", []),
            min_salary=profile_data.get("min_salary")
        )
        
        # Parse jobs
        jobs = []
        for i, job_data in enumerate(jobs_list):
            job = Job(
                job_id=job_data.get("job_id", str(i)),
                title=job_data.get("title", ""),
                company=job_data.get("company", ""),
                description=job_data.get("description", ""),
                requirements=job_data.get("requirements", []),
                preferred_skills=job_data.get("preferred_skills", []),
                location=job_data.get("location"),
                job_type=job_data.get("job_type"),
                salary_range=job_data.get("salary_range")
            )
            jobs.append(job)
        
        # Get recommendations
        matches = recommender.recommend_jobs(candidate, jobs, top_n=top_n)
        
        # Convert to response format
        recommendations = []
        for match in matches:
            recommendations.append({
                "job_id": match.job_id,
                "title": match.title,
                "company": match.company,
                "location": match.location,
                "match_score": match.match_score,
                "skills_match": match.skills_match,
                "summary": match.summary,
                "job_type": match.job_type,
                "salary_range": match.salary_range
            })
        
        processing_time = time.time() - start_time
        
        return {
            "success": True,
            "recommendations": recommendations,
            "error": None,
            "processing_time": processing_time,
            "total_jobs_analyzed": len(jobs),
            "total_recommendations": len(recommendations)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error during file-based job recommendation: {e}")
        processing_time = time.time() - start_time
        
        return {
            "success": False,
            "recommendations": None,
            "error": str(e),
            "processing_time": processing_time,
            "total_jobs_analyzed": 0,
            "total_recommendations": 0
        }
@router.get("/recommendations/personal")
async def get_personal_recommendations(user_id: Optional[str] = None):
    """
    Get personalized job recommendations for a user.
    Returns general recommendations if no specific user profile is available.
    """
    if recommender is None:
        raise HTTPException(status_code=500, detail="Job recommender not available")
    
    start_time = time.time()
    
    try:
        # Always fetch available jobs from recruiter backend
        logger.info("Fetching jobs from recruiter backend for personal recommendations")
        job_data_list = await job_fetcher.fetch_available_jobs()
        
        if not job_data_list:
            logger.warning("No jobs available from recruiter backend")
            return {
                "success": True,
                "recommendations": [],
                "error": "No jobs available at the moment",
                "processing_time": time.time() - start_time,
                "total_jobs_analyzed": 0,
                "total_recommendations": 0
            }
        
        # Parse jobs
        jobs = []
        for job_data in job_data_list:
            job = Job(
                job_id=job_data.get("job_id", str(len(jobs))),
                title=job_data.get("title", ""),
                company=job_data.get("company", ""),
                description=job_data.get("description", ""),
                requirements=job_data.get("requirements", []),
                preferred_skills=job_data.get("preferred_skills", []),
                location=job_data.get("location"),
                job_type=job_data.get("job_type"),
                salary_range=job_data.get("salary_range")
            )
            jobs.append(job)
        
        # Return general job listings (without personalization for now)
        # This can be enhanced later with user-specific matching
        recommendations = []
        for job in jobs[:10]:  # Limit to top 10
            recommendations.append({
                "job_id": job.job_id,
                "title": job.title,
                "company": job.company,
                "location": job.location,
                "match_score": 0.8,  # General score since not personalized
                "skills_match": job.preferred_skills[:3],  # Top 3 skills
                "summary": job.description[:200] + "..." if len(job.description) > 200 else job.description,
                "job_type": job.job_type,
                "salary_range": job.salary_range
            })
        
        processing_time = time.time() - start_time
        
        return {
            "success": True,
            "recommendations": recommendations,
            "error": None,
            "processing_time": processing_time,
            "total_jobs_analyzed": len(jobs),
            "total_recommendations": len(recommendations)
        }
        
    except Exception as e:
        logger.error(f"Error during personal recommendations: {e}")
        processing_time = time.time() - start_time
        
        return {
            "success": False,
            "recommendations": None,
            "error": str(e),
            "processing_time": processing_time,
            "total_jobs_analyzed": 0,
            "total_recommendations": 0
        }

@router.get("/health")
async def health_check():
    """
    Health check endpoint with recruiter backend connectivity status.
    """
    health_status = await job_fetcher.health_check()
    
    return {
        "service": "job_recommendation",
        "status": "healthy",
        "recommender": "initialized" if recommender else "not_initialized",
        "recruiter_backend": health_status,
        "config": {
            "environment": config.ENVIRONMENT,
            "cache_enabled": config.CACHE_ENABLED
        }
    }

@router.get("/config")
async def get_config():
    """
    Get current configuration (non-sensitive values only).
    """
    return {
        "environment": config.ENVIRONMENT,
        "recruiter_backend_url": config.RECRUITER_BACKEND_URL,
        "cache_ttl_minutes": config.CACHE_TTL_MINUTES,
        "cache_enabled": config.CACHE_ENABLED,
        "max_jobs_to_fetch": config.MAX_JOBS_TO_FETCH
    }

@router.get("/top-recruiters")
async def get_top_recruiters(limit: int = 10):
    """
    Get top recruiting companies based on active job openings.
    
    Returns companies sorted by number of active job openings.
    """
    result = await companies_service.fetch_top_recruiters(limit=limit)
    
    if not result["success"]:
        logger.warning(f"Failed to fetch top recruiters: {result.get('error')}")
    
    return result

@router.get("/company/{company_name}")
async def get_company_details(company_name: str):
    """
    Get detailed information about a specific company.
    
    Args:
        company_name: Name of the company
        
    Returns:
        Company details including metadata and statistics
    """
    result = await companies_service.fetch_company_details(company_name)
    
    if not result:
        raise HTTPException(status_code=404, detail="Company not found")
    
    return result

@router.get("/company/{company_name}/jobs")
async def get_company_jobs(company_name: str):
    """
    Get all active job openings for a specific company.
    
    Args:
        company_name: Name of the company
        
    Returns:
        List of active job openings for the company
    """
    result = await companies_service.fetch_company_jobs(company_name)
    
    return result