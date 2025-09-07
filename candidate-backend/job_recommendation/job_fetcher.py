"""
Service to fetch available jobs from the recruiter backend.

This service acts as a client to the recruiter backend API,
maintaining modularity through configuration-based service discovery.
"""

import aiohttp
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from .config import config

logger = logging.getLogger(__name__)

class JobFetcherService:
    """
    Fetches available jobs from the recruiter backend.
    
    This service maintains modularity by using configuration
    for service discovery, similar to production microservices.
    """
    
    def __init__(self):
        """Initialize the job fetcher service using configuration."""
        self.recruiter_backend_url = config.get_service_url("recruiter")
        self.cache = {}
        self.cache_ttl = timedelta(minutes=config.CACHE_TTL_MINUTES)
        self.last_cache_time = None
        self.timeout = aiohttp.ClientTimeout(total=config.API_TIMEOUT)
        
        logger.info(f"JobFetcherService initialized with backend: {self.recruiter_backend_url}")
    
    async def fetch_available_jobs(self, 
                                   status: Optional[str] = None,
                                   use_cache: bool = None) -> List[Dict[str, Any]]:
        """
        Fetch available jobs from the recruiter backend.
        
        Args:
            status: Job status filter (active, closed, draft)
            use_cache: Whether to use cached results (defaults to config)
            
        Returns:
            List of job dictionaries
        """
        # Use config defaults if not specified
        if use_cache is None:
            use_cache = config.CACHE_ENABLED
        
        # Check cache if enabled
        if use_cache and self._is_cache_valid():
            logger.debug("Returning cached jobs")
            return self.cache.get("jobs", [])
        
        # Retry logic for resilience
        for attempt in range(config.API_RETRY_COUNT):
            try:
                jobs = await self._fetch_jobs_from_api(status)
                
                # Update cache
                if config.CACHE_ENABLED:
                    self.cache["jobs"] = jobs
                    self.last_cache_time = datetime.now()
                
                return jobs
                
            except aiohttp.ClientError as e:
                logger.warning(f"Attempt {attempt + 1} failed: {e}")
                if attempt < config.API_RETRY_COUNT - 1:
                    await self._wait_before_retry(attempt)
                else:
                    # Last attempt failed, return cache if available
                    return self._get_fallback_jobs()
            except Exception as e:
                logger.error(f"Unexpected error fetching jobs: {e}")
                return self._get_fallback_jobs()
        
        return []
    
    async def _fetch_jobs_from_api(self, status: Optional[str]) -> List[Dict[str, Any]]:
        """Internal method to fetch jobs from API."""
        async with aiohttp.ClientSession(timeout=self.timeout) as session:
            url = f"{self.recruiter_backend_url}/api/jobs"
            params = {
                "limit": config.MAX_JOBS_TO_FETCH,
                "filter_type": "all"  # Get all active jobs across all companies
            }
            if status:
                params["status"] = status
            else:
                params["status"] = "active"  # Default to active jobs only
            
            logger.debug(f"Fetching jobs from: {url} with params: {params}")
            
            async with session.get(url, params=params) as response:
                response.raise_for_status()
                jobs = await response.json()
                
                # Transform jobs to our format
                transformed_jobs = []
                for job in jobs:
                    transformed_job = self._transform_job(job)
                    transformed_jobs.append(transformed_job)
                
                logger.info(f"Successfully fetched {len(transformed_jobs)} jobs")
                return transformed_jobs
    
    def _transform_job(self, job: Dict[str, Any]) -> Dict[str, Any]:
        """Transform job from recruiter format to our format."""
        return {
            "job_id": job.get("id", ""),
            "title": job.get("title", ""),
            "company": job.get("company", ""),
            "description": job.get("description", ""),
            "requirements": job.get("requirements", []),
            "preferred_skills": job.get("preferred_skills", []),
            "location": job.get("location"),
            "job_type": job.get("job_type", "full-time"),
            "salary_range": self._parse_salary_range(job.get("salary_range")),
            "status": job.get("status", "active"),
            "priority": job.get("priority", "normal"),
            "posted_date": job.get("created_at")
        }
    
    def _parse_salary_range(self, salary_range: Any) -> Optional[Dict[str, float]]:
        """Parse salary range from various formats."""
        if not salary_range:
            return None
        
        if isinstance(salary_range, dict):
            return {
                "min": float(salary_range.get("min", 0)),
                "max": float(salary_range.get("max", 0))
            }
        elif isinstance(salary_range, str):
            # Parse string format like "$100k-$150k"
            import re
            numbers = re.findall(r'\d+', salary_range)
            if len(numbers) >= 2:
                return {
                    "min": float(numbers[0]) * 1000,
                    "max": float(numbers[1]) * 1000
                }
        
        return None
    
    async def _wait_before_retry(self, attempt: int):
        """Wait before retrying with exponential backoff."""
        import asyncio
        wait_time = config.API_RETRY_DELAY * (2 ** attempt)
        logger.debug(f"Waiting {wait_time} seconds before retry")
        await asyncio.sleep(wait_time)
    
    def _is_cache_valid(self) -> bool:
        """Check if the cache is still valid."""
        if not config.CACHE_ENABLED:
            return False
        
        if not self.last_cache_time or "jobs" not in self.cache:
            return False
        
        age = datetime.now() - self.last_cache_time
        return age < self.cache_ttl
    
    def _get_fallback_jobs(self) -> List[Dict[str, Any]]:
        """Get fallback jobs when API is unavailable."""
        # Return cached data if available, even if expired
        if "jobs" in self.cache:
            logger.info("Returning stale cache as fallback")
            return self.cache["jobs"]
        
        # In production, you might return from a local database
        # or a static list of featured jobs
        logger.warning("No fallback jobs available")
        return []
    
    async def fetch_job_by_id(self, job_id: str) -> Optional[Dict[str, Any]]:
        """
        Fetch a specific job by ID.
        
        Args:
            job_id: The job ID to fetch
            
        Returns:
            Job dictionary or None if not found
        """
        try:
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                url = f"{self.recruiter_backend_url}/api/jobs/{job_id}"
                
                async with session.get(url) as response:
                    if response.status == 200:
                        job = await response.json()
                        return self._transform_job(job)
                    elif response.status == 404:
                        logger.warning(f"Job {job_id} not found")
                        return None
                    else:
                        response.raise_for_status()
                        
        except Exception as e:
            logger.error(f"Error fetching job {job_id}: {e}")
            return None
    
    def clear_cache(self):
        """Clear the jobs cache."""
        self.cache = {}
        self.last_cache_time = None
        logger.info("Jobs cache cleared")
    
    async def health_check(self) -> Dict[str, Any]:
        """Check health of the recruiter backend connection."""
        try:
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=5)) as session:
                # Check if the jobs API is accessible
                url = f"{self.recruiter_backend_url}/api/jobs"
                async with session.get(url, params={"limit": 1, "filter_type": "all"}) as response:
                    if response.status == 200:
                        return {
                            "status": "healthy",
                            "backend_url": self.recruiter_backend_url,
                            "cache_enabled": config.CACHE_ENABLED,
                            "cache_valid": self._is_cache_valid()
                        }
                    else:
                        return {
                            "status": "unhealthy",
                            "backend_url": self.recruiter_backend_url,
                            "error": f"HTTP {response.status}"
                        }
        except Exception as e:
            return {
                "status": "unhealthy",
                "backend_url": self.recruiter_backend_url,
                "error": str(e)
            }

# Global instance for easy access
job_fetcher = JobFetcherService()