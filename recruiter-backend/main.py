from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from candidate_recommendation.api import recommendations
from candidate_recommendation.api import candidates
from candidate_recommendation.database.connection import init_db
from jobs import jobs_router

# Import org module routers
from org.api import auth as auth_router
from org.api import company as company_router
from org.api import recruiter as recruiter_router
from org.api import company_registration as company_registration_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(
    title="TalentAI Recruiter Backend",
    description="AI-powered talent matching platform for recruiters",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:3002", "http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(recommendations.router)
app.include_router(candidates.router)
app.include_router(jobs_router)

# Include org module routers
app.include_router(auth_router.router)
app.include_router(company_router.router)
app.include_router(recruiter_router.router)
app.include_router(company_registration_router.router)

@app.get("/")
async def root():
    return {
        "message": "TalentAI Recruiter Backend",
        "status": "operational",
        "endpoints": [
            "/api/recommendations",
            "/api/jobs",
            "/api/auth",
            "/api/companies",
            "/api/recruiters"
        ]
    }