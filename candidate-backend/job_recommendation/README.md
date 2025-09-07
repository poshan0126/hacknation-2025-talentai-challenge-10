# Job Recommendation System

This module provides AI-powered job recommendations for candidates using semantic matching technology, similar to the candidate recommendation system but in reverse.

## How It Works

The job recommendation system uses a **hybrid approach** combining:

1. **Semantic Embeddings (75% weight)**: Uses Sentence-BERT to understand the semantic meaning of candidate profiles and job descriptions
2. **Skills Matching (25% weight)**: Direct Jaccard similarity between candidate skills and job requirements
3. **Title Alignment (10% bonus)**: Additional weight for matching job titles with candidate's current role
4. **Location Preference (5% bonus)**: Matches candidate's location preferences with job locations

### Scoring Formula
```
final_score = (0.75 × semantic_similarity) + (0.25 × skills_jaccard) + (0.10 × title_alignment) + (0.05 × location_match)
```

## API Endpoints

### 1. Recommend Jobs for Candidate Profile
**POST** `/api/jobs/recommend`

```json
{
  "candidate_profile": {
    "name": "Jane Smith",
    "title": "Senior Software Engineer",
    "summary": "Experienced developer...",
    "skills": ["Python", "React", "AWS"],
    "experience": [...],
    "preferred_locations": ["Remote", "San Francisco"],
    "preferred_job_types": ["full-time", "remote"]
  },
  "jobs": [
    {
      "job_id": "job_001",
      "title": "Senior Full Stack Developer",
      "company": "TechCorp",
      "description": "Looking for...",
      "requirements": ["5+ years experience", "Python expert"],
      "location": "San Francisco, CA",
      "job_type": "full-time",
      "salary_range": {"min": 130000, "max": 180000}
    }
  ],
  "top_n": 10
}
```

### 2. Recommend Jobs from Resume
**POST** `/api/jobs/recommend-from-resume`

```json
{
  "resume_data": {
    "data": {
      "name": "John Doe",
      "title": "Data Scientist",
      "skills": ["Python", "Machine Learning"],
      ...
    }
  },
  "jobs": [...],
  "top_n": 10
}
```

### 3. Upload Files for Recommendation
**POST** `/api/jobs/recommend-file`
- Upload candidate profile JSON and jobs JSON files
- Returns ranked job recommendations

## Integration with TalentAI

### For Candidates
- After uploading resume, get personalized job recommendations
- Filter by location, job type, salary range
- See skill matches for each recommendation

### For Recruiters
- Use reverse matching to find candidates for jobs
- Understand why candidates match specific roles
- Reduce bias through semantic understanding

## Testing

Run the test script:
```bash
python test_job_recommendation.py
```

This will test:
- Job recommendations for a candidate profile
- Resume-based job recommendations
- API endpoint functionality

## Configuration

The system uses these default parameters (configurable via environment variables):
- `SBERT_MODEL`: "sentence-transformers/all-mpnet-base-v2"
- `BLEND_ALPHA`: 0.25 (skills weight vs embeddings)
- `TITLE_WEIGHT`: 0.10 (title alignment bonus)
- `LOCATION_WEIGHT`: 0.05 (location preference bonus)

## Performance

- Processes ~100 jobs in < 1 second
- Scales to thousands of jobs with batch processing
- No persistent storage required (stateless)
- Can be enhanced with vector database for large-scale deployments