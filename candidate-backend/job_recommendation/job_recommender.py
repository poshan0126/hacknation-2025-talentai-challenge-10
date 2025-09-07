"""
Job Recommender using semantic matching for candidates.

This module implements the reverse of candidate recommendation - 
it recommends jobs to candidates based on their profiles.
"""

import json
import re
from pathlib import Path
from typing import List, Dict, Any, Tuple, Optional
import numpy as np
from sentence_transformers import SentenceTransformer

from .models import CandidateProfile, Job, JobMatch

# Text processing utilities (same as candidate recommendation)
_STOP = set("""
the a an and or with to in of for on at by from your our you we they is are be this that will as
""".split())

_TOKEN_RE = re.compile(r"[a-z0-9+#.\-]+")

def _norm(s: str) -> str:
    if not s:
        return ""
    s = s.lower()
    return re.sub(r"\s+", " ", s).strip()

def _tokenize(s: str) -> List[str]:
    return _TOKEN_RE.findall(_norm(s))

def _cosine(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    """Calculate cosine similarity between embeddings."""
    A = A / (np.linalg.norm(A, axis=1, keepdims=True) + 1e-9)
    B = B / (np.linalg.norm(B, axis=1, keepdims=True) + 1e-9)
    return A @ B.T

def _jaccard(a: List[str], b: List[str]) -> float:
    """Calculate Jaccard similarity between two skill sets."""
    A, B = set(a), set(b)
    if not A and not B:
        return 0.0
    return len(A & B) / max(1, len(A | B))

def _title_align(candidate_title: str, job_title: str) -> float:
    """Calculate title alignment score."""
    if not candidate_title or not job_title:
        return 0.0
    a = set(_tokenize(candidate_title))
    b = set(_tokenize(job_title))
    if not a or not b:
        return 0.0
    return len(a & b) / max(3, len(b))

class JobRecommender:
    """
    Recommends jobs to candidates using semantic matching.
    
    This is the inverse of the candidate recommendation system:
    - Takes a candidate profile as input
    - Returns ranked list of matching jobs
    """
    
    def __init__(
        self,
        sbert_model: str = "sentence-transformers/all-mpnet-base-v2",
        device: Optional[str] = None,
        blend_alpha: float = 0.25,      # weight for skills Jaccard vs embedding similarity
        title_weight: float = 0.10,     # extra weight for title alignment
        location_weight: float = 0.05,  # weight for location preference matching
    ):
        self.model_name = sbert_model
        self.model = SentenceTransformer(self.model_name, device=device or None)
        self.blend_alpha = float(blend_alpha)
        self.title_weight = float(title_weight)
        self.location_weight = float(location_weight)
    
    def _build_candidate_text(self, profile: CandidateProfile) -> str:
        """Build text representation of candidate profile for embedding."""
        parts = []
        
        if profile.title:
            parts.append(f"Current Role: {profile.title}")
        
        if profile.summary:
            parts.append(profile.summary)
        
        if profile.experience:
            exp_text = []
            for exp in profile.experience[:3]:  # Use top 3 experiences
                if isinstance(exp, dict):
                    exp_text.append(f"{exp.get('title', '')} at {exp.get('company', '')}")
            if exp_text:
                parts.append("Experience: " + "; ".join(exp_text))
        
        if profile.skills:
            parts.append("Skills: " + ", ".join(profile.skills[:20]))
        
        if profile.education:
            edu_text = []
            for edu in profile.education[:2]:
                if isinstance(edu, dict):
                    degree = edu.get('degree', '')
                    field = edu.get('field', '')
                    edu_text.append(f"{degree} {field}".strip())
            if edu_text:
                parts.append("Education: " + "; ".join(edu_text))
        
        return "\n".join(parts).strip()
    
    def _build_job_text(self, job: Job) -> str:
        """Build text representation of job for embedding."""
        parts = [
            f"Job Title: {job.title}",
            f"Company: {job.company}",
            job.description,
            "Requirements:\n" + "\n".join(job.requirements),
        ]
        
        if job.preferred_skills:
            parts.append("Preferred Skills:\n" + "\n".join(job.preferred_skills))
        
        if job.location:
            parts.append(f"Location: {job.location}")
        
        if job.job_type:
            parts.append(f"Type: {job.job_type}")
        
        return "\n".join(parts).strip()
    
    def _extract_job_skills(self, job: Job) -> List[str]:
        """Extract skills from job posting."""
        text = "\n".join([
            job.title or "",
            job.description or "",
            "\n".join(job.requirements or []),
            "\n".join(job.preferred_skills or []),
        ])
        toks = [t for t in _tokenize(text) if t not in _STOP and not t.isdigit()]
        return sorted(set(toks))
    
    def _location_match(self, candidate_locations: List[str], job_location: str) -> float:
        """Calculate location preference match."""
        if not candidate_locations or not job_location:
            return 0.5  # Neutral score if no preference
        
        # Check for remote work
        if "remote" in [loc.lower() for loc in candidate_locations]:
            if "remote" in job_location.lower():
                return 1.0
        
        # Check for location match
        job_loc_lower = job_location.lower()
        for loc in candidate_locations:
            if loc.lower() in job_loc_lower or job_loc_lower in loc.lower():
                return 1.0
        
        return 0.0
    
    def recommend_jobs(
        self,
        candidate: CandidateProfile,
        jobs: List[Job],
        top_n: int = 10,
    ) -> List[JobMatch]:
        """
        Recommend jobs for a candidate profile.
        
        Args:
            candidate: The candidate's profile
            jobs: List of available jobs
            top_n: Number of top recommendations to return
        
        Returns:
            List of JobMatch objects sorted by match score
        """
        if not jobs:
            return []
        
        # Build candidate text representation
        candidate_text = self._build_candidate_text(candidate)
        if not candidate_text:
            return []
        
        # Build job texts
        job_texts = []
        valid_jobs = []
        for job in jobs:
            job_text = self._build_job_text(job)
            if job_text:
                job_texts.append(job_text)
                valid_jobs.append(job)
        
        if not job_texts:
            return []
        
        # Generate embeddings
        candidate_emb = self.model.encode([candidate_text], show_progress_bar=False)
        job_embs = self.model.encode(job_texts, batch_size=64, show_progress_bar=False)
        
        # Calculate cosine similarity
        sims = _cosine(job_embs, candidate_emb)[:, 0]  # shape (N,)
        
        # Calculate skills Jaccard similarity
        candidate_skills = [_norm(s) for s in candidate.skills]
        skill_sims = np.zeros(len(valid_jobs), dtype=float)
        for i, job in enumerate(valid_jobs):
            job_skills = self._extract_job_skills(job)
            skill_sims[i] = _jaccard(candidate_skills, job_skills)
        
        # Calculate title alignment
        title_sims = np.zeros(len(valid_jobs), dtype=float)
        if candidate.title:
            for i, job in enumerate(valid_jobs):
                title_sims[i] = _title_align(candidate.title, job.title)
        
        # Calculate location preference match
        location_sims = np.zeros(len(valid_jobs), dtype=float)
        for i, job in enumerate(valid_jobs):
            location_sims[i] = self._location_match(
                candidate.preferred_locations, 
                job.location
            )
        
        # Calculate final blended score
        final_scores = (
            (1.0 - self.blend_alpha) * sims + 
            self.blend_alpha * skill_sims + 
            self.title_weight * title_sims +
            self.location_weight * location_sims
        )
        
        # Sort and return top N
        ordered_idx = np.argsort(-final_scores)
        results = []
        
        for idx in ordered_idx[:top_n]:
            job = valid_jobs[idx]
            matched_skills = list(
                set(candidate_skills) & 
                set(self._extract_job_skills(job))
            )[:15]
            
            # Create job summary
            summary = job.description[:200] + "..." if len(job.description) > 200 else job.description
            
            results.append(
                JobMatch(
                    job_id=job.job_id,
                    title=job.title,
                    company=job.company,
                    location=job.location,
                    match_score=float(final_scores[idx]),
                    skills_match=matched_skills,
                    summary=summary,
                    job_type=job.job_type,
                    salary_range=job.salary_range
                )
            )
        
        return results
    
    def recommend_from_resume(
        self,
        resume_data: Dict[str, Any],
        jobs: List[Job],
        top_n: int = 10
    ) -> List[JobMatch]:
        """
        Recommend jobs based on parsed resume data.
        
        Args:
            resume_data: Parsed resume data (from resume parser)
            jobs: List of available jobs
            top_n: Number of recommendations
        
        Returns:
            List of job matches
        """
        # Handle both data formats: direct resume data or nested under 'data' key
        data = resume_data.get("data", resume_data)
        
        # Create candidate profile from resume data
        candidate = CandidateProfile(
            name=data.get("name", ""),
            email=data.get("email"),
            title=data.get("title"),
            summary=data.get("summary"),
            skills=data.get("skills", []) if isinstance(data.get("skills"), list) else [],
            experience=data.get("experience", []),
            education=data.get("education", [])
        )
        
        return self.recommend_jobs(candidate, jobs, top_n)