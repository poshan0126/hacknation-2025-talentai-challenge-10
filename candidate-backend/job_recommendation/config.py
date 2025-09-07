"""
Configuration management for job recommendation service.

This module handles all configuration including service URLs,
following production best practices with environment variables
and default fallbacks.
"""

import os
from typing import Optional
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    """
    Configuration class for job recommendation service.
    
    Uses environment variables with sensible defaults.
    In production, these would come from:
    - Kubernetes ConfigMaps/Secrets
    - AWS Parameter Store
    - Azure Key Vault
    - HashiCorp Vault
    - Docker environment variables
    """
    
    # Service Discovery
    RECRUITER_BACKEND_URL: str = os.getenv(
        "RECRUITER_BACKEND_URL",
        "http://localhost:8002"
    )
    
    # In production, you might use service discovery
    # RECRUITER_BACKEND_URL = os.getenv(
    #     "RECRUITER_BACKEND_URL",
    #     "http://recruiter-backend-service:8002"  # Kubernetes service name
    # )
    
    # API Configuration
    API_TIMEOUT: int = int(os.getenv("API_TIMEOUT", "30"))  # seconds
    API_RETRY_COUNT: int = int(os.getenv("API_RETRY_COUNT", "3"))
    API_RETRY_DELAY: float = float(os.getenv("API_RETRY_DELAY", "1.0"))  # seconds
    
    # Cache Configuration
    CACHE_TTL_MINUTES: int = int(os.getenv("CACHE_TTL_MINUTES", "5"))
    CACHE_ENABLED: bool = os.getenv("CACHE_ENABLED", "true").lower() == "true"
    
    # Job Fetching Configuration
    MAX_JOBS_TO_FETCH: int = int(os.getenv("MAX_JOBS_TO_FETCH", "100"))
    DEFAULT_JOB_STATUS_FILTER: str = os.getenv("DEFAULT_JOB_STATUS_FILTER", None)
    
    # Recommendation Engine Configuration
    RECOMMENDATION_MODEL: str = os.getenv(
        "RECOMMENDATION_MODEL",
        "sentence-transformers/all-mpnet-base-v2"
    )
    BLEND_ALPHA: float = float(os.getenv("BLEND_ALPHA", "0.25"))
    TITLE_WEIGHT: float = float(os.getenv("TITLE_WEIGHT", "0.10"))
    LOCATION_WEIGHT: float = float(os.getenv("LOCATION_WEIGHT", "0.05"))
    
    # Feature Flags
    ENABLE_CACHING: bool = os.getenv("ENABLE_CACHING", "true").lower() == "true"
    
    # Logging
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    
    # Environment
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    
    @classmethod
    def is_production(cls) -> bool:
        """Check if running in production environment."""
        return cls.ENVIRONMENT.lower() == "production"
    
    @classmethod
    def is_development(cls) -> bool:
        """Check if running in development environment."""
        return cls.ENVIRONMENT.lower() in ["development", "dev"]
    
    @classmethod
    def get_service_url(cls, service_name: str) -> str:
        """
        Get service URL by name.
        
        In production, this could integrate with service discovery:
        - Consul
        - Eureka
        - Kubernetes DNS
        - AWS Service Discovery
        """
        service_urls = {
            "recruiter": cls.RECRUITER_BACKEND_URL,
            "candidate": os.getenv("CANDIDATE_BACKEND_URL", "http://localhost:8001"),
        }
        return service_urls.get(service_name, "")
    
    @classmethod
    def validate(cls):
        """
        Validate configuration on startup.
        Raises exception if critical config is missing.
        """
        critical_configs = [
            ("RECRUITER_BACKEND_URL", cls.RECRUITER_BACKEND_URL),
        ]
        
        for name, value in critical_configs:
            if not value:
                raise ValueError(f"Critical configuration {name} is not set")
        
        # Validate URLs
        if not cls.RECRUITER_BACKEND_URL.startswith(("http://", "https://")):
            raise ValueError("RECRUITER_BACKEND_URL must start with http:// or https://")
    
    @classmethod
    def log_config(cls):
        """Log configuration (hiding sensitive values)."""
        import logging
        logger = logging.getLogger(__name__)
        
        logger.info("=" * 50)
        logger.info("Job Recommendation Service Configuration")
        logger.info("=" * 50)
        logger.info(f"Environment: {cls.ENVIRONMENT}")
        logger.info(f"Recruiter Backend: {cls.RECRUITER_BACKEND_URL}")
        logger.info(f"Cache TTL: {cls.CACHE_TTL_MINUTES} minutes")
        logger.info(f"Cache Enabled: {cls.CACHE_ENABLED}")
        logger.info(f"Max Jobs to Fetch: {cls.MAX_JOBS_TO_FETCH}")
        logger.info("=" * 50)

# Create singleton instance
config = Config()

# Validate on import
try:
    config.validate()
except ValueError as e:
    import logging
    logging.error(f"Configuration validation failed: {e}")
    # In production, you might want to exit here
    # import sys
    # sys.exit(1)