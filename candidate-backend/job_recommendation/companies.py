"""
Service for fetching company information from recruiter backend.
"""

import aiohttp
import logging
from typing import List, Dict, Any, Optional
from .config import config

logger = logging.getLogger(__name__)

class CompaniesService:
    """
    Service to fetch company information from recruiter backend.
    """
    
    def __init__(self):
        """Initialize the companies service using configuration."""
        self.recruiter_backend_url = config.get_service_url("recruiter")
        self.timeout = aiohttp.ClientTimeout(total=config.API_TIMEOUT)
        logger.info(f"CompaniesService initialized with backend: {self.recruiter_backend_url}")
    
    async def fetch_top_recruiters(self, limit: int = 10) -> Dict[str, Any]:
        """
        Fetch top recruiting companies based on active job openings.
        
        Args:
            limit: Maximum number of companies to return
            
        Returns:
            Dictionary containing company information
        """
        try:
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                # Fetch all active jobs to aggregate by company
                url = f"{self.recruiter_backend_url}/api/jobs/"
                params = {
                    "filter_type": "all",
                    "status": "active",
                    "limit": config.MAX_JOBS_TO_FETCH
                }
                
                logger.debug(f"Fetching jobs from: {url} with params: {params}")
                
                async with session.get(url, params=params) as response:
                    if response.status == 200:
                        jobs = await response.json()
                        
                        # Aggregate by company
                        companies = self._aggregate_companies(jobs)
                        
                        # Sort by openings and limit
                        companies.sort(key=lambda x: x["openings"], reverse=True)
                        
                        return {
                            "success": True,
                            "companies": companies[:limit],
                            "total": len(companies)
                        }
                    else:
                        logger.error(f"Failed to fetch jobs: HTTP {response.status}")
                        return {
                            "success": False,
                            "companies": [],
                            "error": f"HTTP {response.status}"
                        }
                        
        except Exception as e:
            logger.error(f"Error fetching top recruiters: {e}")
            return {
                "success": False,
                "companies": [],
                "error": str(e)
            }
    
    def _aggregate_companies(self, jobs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Aggregate job data by company.
        
        Args:
            jobs: List of job dictionaries
            
        Returns:
            List of company dictionaries with statistics
        """
        company_stats = {}
        
        for job in jobs:
            company_name = job.get("company", "Unknown")
            
            if company_name not in company_stats:
                company_stats[company_name] = {
                    "company": company_name,
                    "openings": 0,
                    "jobs": [],
                    "locations": set(),
                    "job_types": set(),
                    "departments": set()
                }
            
            company_stats[company_name]["openings"] += 1
            company_stats[company_name]["jobs"].append({
                "id": job.get("id"),
                "title": job.get("title")
            })
            
            if job.get("location"):
                company_stats[company_name]["locations"].add(job.get("location"))
            if job.get("job_type"):
                company_stats[company_name]["job_types"].add(job.get("job_type"))
            if job.get("department"):
                company_stats[company_name]["departments"].add(job.get("department"))
        
        # Convert to list with additional metadata
        companies = []
        for company_name, stats in company_stats.items():
            companies.append({
                "company": company_name,
                "openings": stats["openings"],
                "locations": list(stats["locations"])[:3],
                "jobTypes": list(stats["job_types"]),
                "departments": list(stats["departments"])[:3],
                "hot": stats["openings"] >= 3,
                "topJobs": stats["jobs"][:3],  # Top 3 job listings
                # Generate company metadata
                **self._get_company_metadata(company_name, stats["openings"])
            })
        
        return companies
    
    async def fetch_company_details(self, company_name: str) -> Optional[Dict[str, Any]]:
        """
        Fetch detailed information about a specific company.
        
        Args:
            company_name: Name of the company
            
        Returns:
            Dictionary containing company details or None if not found
        """
        try:
            # First fetch all jobs to get company data
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                url = f"{self.recruiter_backend_url}/api/jobs/"
                params = {
                    "filter_type": "all",
                    "status": "active",
                    "limit": config.MAX_JOBS_TO_FETCH
                }
                
                async with session.get(url, params=params) as response:
                    if response.status == 200:
                        jobs = await response.json()
                        
                        # Filter jobs for this company
                        company_jobs = [job for job in jobs if job.get("company") == company_name]
                        
                        if not company_jobs:
                            return None
                        
                        # Build company details from job data
                        locations = set()
                        job_types = set()
                        departments = set()
                        
                        for job in company_jobs:
                            if job.get("location"):
                                locations.add(job.get("location"))
                            if job.get("job_type"):
                                job_types.add(job.get("job_type"))
                            if job.get("department"):
                                departments.add(job.get("department"))
                        
                        # Get company metadata
                        metadata = self._get_company_metadata(company_name, len(company_jobs))
                        
                        return {
                            "company": company_name,
                            "openings": len(company_jobs),
                            "locations": list(locations)[:5],
                            "jobTypes": list(job_types),
                            "departments": list(departments)[:5],
                            **metadata
                        }
                    else:
                        logger.error(f"Failed to fetch jobs: HTTP {response.status}")
                        return None
                        
        except Exception as e:
            logger.error(f"Error fetching company details: {e}")
            return None
    
    async def fetch_company_jobs(self, company_name: str) -> Dict[str, Any]:
        """
        Fetch all active job openings for a specific company.
        
        Args:
            company_name: Name of the company
            
        Returns:
            Dictionary containing list of jobs
        """
        try:
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                url = f"{self.recruiter_backend_url}/api/jobs/"
                params = {
                    "filter_type": "all",
                    "status": "active",
                    "limit": config.MAX_JOBS_TO_FETCH
                }
                
                async with session.get(url, params=params) as response:
                    if response.status == 200:
                        all_jobs = await response.json()
                        
                        # Filter jobs for this company
                        company_jobs = [
                            {
                                "id": job.get("id"),
                                "job_id": job.get("id"),  # Use id as job_id
                                "title": job.get("title"),
                                "company": job.get("company"),
                                "location": job.get("location"),
                                "job_type": job.get("job_type"),
                                "department": job.get("department"),
                                "salary_range": job.get("salary_range"),
                                "posted_date": job.get("posted_date"),
                                "description": job.get("description"),
                                "requirements": job.get("requirements", [])
                            }
                            for job in all_jobs 
                            if job.get("company") == company_name
                        ]
                        
                        return {
                            "success": True,
                            "jobs": company_jobs,
                            "total": len(company_jobs)
                        }
                    else:
                        logger.error(f"Failed to fetch jobs: HTTP {response.status}")
                        return {
                            "success": False,
                            "jobs": [],
                            "error": f"HTTP {response.status}"
                        }
                        
        except Exception as e:
            logger.error(f"Error fetching company jobs: {e}")
            return {
                "success": False,
                "jobs": [],
                "error": str(e)
            }
    
    def _get_company_metadata(self, company_name: str, openings: int) -> Dict[str, Any]:
        """
        Get or generate company metadata.
        
        In production, this would fetch from a company database.
        For now, generates consistent metadata based on company name.
        
        Args:
            company_name: Name of the company
            openings: Number of job openings
            
        Returns:
            Dictionary with company metadata
        """
        # Company profiles - in production, fetch from database
        company_profiles = {
            "Twenty Ideas Inc": {
                "logo": "💡",
                "logoUrl": "/images/companies/twenty-ideas.png",
                "backgroundColor": "#4f46e5",
                "industry": "Technology Innovation",
                "size": "500-1000",
                "founded": "2015"
            },
            "TechCorp Inc": {
                "logo": "🏢", 
                "logoUrl": "/images/companies/techcorp.png",
                "backgroundColor": "#0891b2",
                "industry": "Enterprise Software",
                "size": "10,000+",
                "founded": "1998"
            },
            "StartupXYZ": {
                "logo": "🚀",
                "logoUrl": "/images/companies/startupxyz.png", 
                "backgroundColor": "#dc2626",
                "industry": "Tech Startup",
                "size": "50-200",
                "founded": "2020"
            },
            "AI Innovations": {
                "logo": "🤖",
                "logoUrl": "/images/companies/ai-innovations.png",
                "backgroundColor": "#7c3aed",
                "industry": "Artificial Intelligence",
                "size": "200-500",
                "founded": "2018"
            }
        }
        
        # Default profile for unknown companies
        default_profile = {
            "logo": "🏢",
            "logoUrl": None,
            "backgroundColor": "#6b7280",
            "industry": "Technology",
            "size": "50-500",
            "founded": "Unknown"
        }
        
        profile = company_profiles.get(company_name, default_profile)
        
        # Generate consistent rating based on company name hash
        rating_base = 4.0
        rating_variance = (hash(company_name) % 10) / 10.0
        
        return {
            **profile,
            "rating": round(rating_base + rating_variance, 1),
            "employees": f"{profile['size']} employees"
        }

# Global instance
companies_service = CompaniesService()