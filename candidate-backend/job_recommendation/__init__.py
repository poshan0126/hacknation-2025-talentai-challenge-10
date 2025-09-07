"""
Job Recommendation System for Candidates

This module provides job recommendations to candidates based on their profiles,
using semantic matching similar to the candidate recommendation system.
"""

from .job_recommender import JobRecommender
from .models import CandidateProfile, JobMatch

__all__ = ['JobRecommender', 'CandidateProfile', 'JobMatch']