import sqlite3
from pathlib import Path
import logging

logger = logging.getLogger(__name__)

# Get the database path - use the same database as other modules
DB_PATH = Path(__file__).parent.parent.parent / "data" / "talentai.db"
DB_PATH.parent.mkdir(parents=True, exist_ok=True)


def get_db():
    """Get database connection."""
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_auth_tables():
    """Initialize authentication tables if they don't exist."""
    conn = get_db()
    cursor = conn.cursor()
    
    # Create candidates table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS candidates (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            hashed_password TEXT NOT NULL,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            phone TEXT,
            avatar_url TEXT,
            current_title TEXT,
            years_of_experience INTEGER DEFAULT 0,
            bio TEXT,
            location TEXT,
            remote_preference TEXT DEFAULT 'hybrid',
            skills TEXT,  -- JSON string
            industries TEXT,  -- JSON string
            certifications TEXT,  -- JSON string
            education TEXT,  -- JSON string
            resume_url TEXT,
            portfolio_url TEXT,
            github_url TEXT,
            linkedin_url TEXT,
            personal_website TEXT,
            desired_salary_min INTEGER,
            desired_salary_max INTEGER,
            job_type_preference TEXT DEFAULT 'full-time',
            willing_to_relocate BOOLEAN DEFAULT 0,
            profile_completion REAL DEFAULT 0.0,
            challenges_completed INTEGER DEFAULT 0,
            total_score INTEGER DEFAULT 0,
            rank INTEGER,
            anonymous_mode BOOLEAN DEFAULT 1,
            show_name BOOLEAN DEFAULT 0,
            show_contact BOOLEAN DEFAULT 0,
            is_active BOOLEAN DEFAULT 1,
            is_email_verified BOOLEAN DEFAULT 0,
            is_profile_public BOOLEAN DEFAULT 1,
            actively_looking BOOLEAN DEFAULT 1,
            notification_preferences TEXT,  -- JSON string
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_login TIMESTAMP
        )
    """)
    
    # Create index on email for faster lookups
    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_candidates_email 
        ON candidates(email)
    """)
    
    conn.commit()
    conn.close()
    logger.info(f"Auth tables initialized at {DB_PATH}")