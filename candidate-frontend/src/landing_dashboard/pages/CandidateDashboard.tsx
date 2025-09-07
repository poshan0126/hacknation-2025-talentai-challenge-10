import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ProfileSection from '../components/Profile/ProfileSection';
import LeaderboardSection from '../components/Leaderboard/LeaderboardSection';
import ChallengeCard from '../components/ChallengeSection/ChallengeCard';
import { useAuth } from '../../contexts/AuthContext';
import jobRecommendationService, { JobRecommendation } from '../../services/jobRecommendationService';

interface ResumeUploadCardProps {
  title: string;
  subtitle: string;
  acceptedTypes: string;
  icon: string;
  color: string;
  userId: string;
  onUploadSuccess?: (data: any) => void;
}

const ResumeUploadCard: React.FC<ResumeUploadCardProps> = ({ title, subtitle, acceptedTypes, icon, color, userId, onUploadSuccess }) => {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedData, setUploadedData] = useState<any>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      await uploadFile(file);
    }
  };

  const uploadFile = async (file: File) => {
    // Only upload resume/CV files to backend
    if (title.includes('Resume') && (file.name.endsWith('.pdf') || file.name.endsWith('.md') || file.name.endsWith('.txt'))) {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      
      try {
        const response = await fetch(`/resume/api/user-resume/upload/${authUser.id}`, {
          method: 'POST',
          body: formData
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            setUploadedFile(file);
            setUploadedData(result.data);
            if (onUploadSuccess) {
              onUploadSuccess(result.data);
            }
            alert('Resume uploaded and parsed successfully!');
          }
        } else {
          alert('Failed to upload resume');
        }
      } catch (error) {
        console.error('Error uploading resume:', error);
        alert('Error uploading resume');
      } finally {
        setIsUploading(false);
      }
    } else {
      // For portfolio and non-PDF files, just store locally
      setUploadedFile(file);
    }
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      await uploadFile(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  return (
    <div style={{ 
      border: `2px dashed ${isDragging ? color : '#d1d5db'}`,
      borderRadius: '0.75rem',
      padding: '1.5rem',
      textAlign: 'center',
      backgroundColor: isDragging ? `${color}10` : uploadedFile ? '#f0fdf4' : '#ffffff',
      transition: 'all 0.3s ease',
      cursor: 'pointer',
      position: 'relative'
    }}
    onDrop={handleDrop}
    onDragOver={handleDragOver}
    onDragLeave={handleDragLeave}
    >
      <input
        type="file"
        accept={acceptedTypes}
        onChange={handleFileUpload}
        style={{ display: 'none' }}
        id={`upload-${title.replace(/\s+/g, '-').toLowerCase()}`}
      />
      
      {uploadedFile ? (
        <div>
          <div style={{ fontSize: '3rem', marginBottom: '1rem', color: '#22c55e' }}>✅</div>
          <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#166534', margin: '0 0 0.5rem 0' }}>
            File Uploaded Successfully!
          </h3>
          <p style={{ fontSize: '0.875rem', color: '#166534', margin: '0 0 1rem 0', wordBreak: 'break-word' }}>
            📎 {uploadedFile.name}
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button
              onClick={() => setUploadedFile(null)}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#ef4444',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                fontSize: '0.75rem',
                fontWeight: '500'
              }}
            >
              🗑️ Remove
            </button>
            <label
              htmlFor={`upload-${title.replace(/\s+/g, '-').toLowerCase()}`}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: color,
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                fontSize: '0.75rem',
                fontWeight: '500',
                display: 'inline-block'
              }}
            >
              🔄 Replace
            </label>
          </div>
        </div>
      ) : (
        <label htmlFor={`upload-${title.replace(/\s+/g, '-').toLowerCase()}`} style={{ cursor: 'pointer' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{icon}</div>
          <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', margin: '0 0 0.5rem 0' }}>
            {title}
          </h3>
          <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0 0 1rem 0' }}>
            {subtitle}
          </p>
          <div style={{
            display: 'inline-block',
            padding: '0.75rem 1.5rem',
            backgroundColor: color,
            color: 'white',
            borderRadius: '0.5rem',
            fontSize: '0.875rem',
            fontWeight: '500',
            transition: 'all 0.2s'
          }}>
            {isUploading ? '⏳ Uploading...' : '📤 Upload File'}
          </div>
        </label>
      )}
    </div>
  );
};

interface ChallengeHistory {
  challenge_id: string;
  title: string;
  difficulty: string;
  language: string;
  attempts: number;
  best_score: number;
  completed: boolean;
  created_at: string;
  last_attempted: string | null;
  time_spent_seconds: number;
  best_submission?: {
    score: number;
    bugs_found: number;
    bugs_missed: number;
    submitted_at: string;
  };
}

interface UserHistory {
  user_id: string;
  display_name: string;
  email: string;
  statistics: {
    total_score: number;
    challenges_completed: number;
    challenges_attempted: number;
    average_score: number;
    highest_score: number;
    total_bugs_found: number;
    total_bugs_missed: number;
    average_time_seconds: number;
    member_since: string;
    last_active: string;
  };
  history: ChallengeHistory[];
}

const CandidateDashboard: React.FC = () => {
  const { user: authUser } = useAuth();
  const navigate = useNavigate();
  
  // Initialize activeTab from localStorage or default to 'dashboard'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'profile' | 'history' | 'jobs'>(() => {
    const savedTab = localStorage.getItem('talentai_active_tab');
    return (savedTab as 'dashboard' | 'profile' | 'history' | 'jobs') || 'dashboard';
  });
  
  const [userHistory, setUserHistory] = useState<UserHistory | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [userStats, setUserStats] = useState<any>(null);
  const [userRank, setUserRank] = useState<number | null>(null);
  const [resumeData, setResumeData] = useState<any>(null);
  const [hasResume, setHasResume] = useState(false);
  const [jobRecommendations, setJobRecommendations] = useState<JobRecommendation[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [topRecruiters, setTopRecruiters] = useState<any[]>([]);
  const [isLoadingRecruiters, setIsLoadingRecruiters] = useState(false);

  // Save active tab to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('talentai_active_tab', activeTab);
  }, [activeTab]);

  // Handle first-time users - ensure they start on dashboard
  useEffect(() => {
    if (authUser) {
      const savedTab = localStorage.getItem('talentai_active_tab');
      const hasVisitedBefore = localStorage.getItem('talentai_user_visited');
      
      if (!hasVisitedBefore && !savedTab) {
        // Truly first-time user - set dashboard and mark as visited
        localStorage.setItem('talentai_user_visited', 'true');
        setActiveTab('dashboard');
      }
      // For all other cases, the useState initialization handles tab persistence
    }
  }, [authUser]);

  useEffect(() => {
    if (authUser) {
      // Clear cached data when user changes
      setUserStats(null);
      setUserRank(null);
      setUserHistory(null);
      setResumeData(null);
      setHasResume(false);
      
      fetchUserStats();
      fetchUserRank();
      fetchResumeStatus();
      fetchTopRecruiters();
    }
  }, [authUser]);

  const fetchUserStats = async () => {
    if (!authUser) return;
    try {
      // Since we now have the user data from auth, we can use it directly
      setUserStats({
        total_score: authUser.total_score,
        challenges_completed: authUser.challenges_completed,
        challenges_attempted: 0, // Not in auth model yet
        average_score: 0, // Calculate if needed
        highest_score: 0, // Not tracked yet
        total_bugs_found: 0, // Not tracked yet
        total_bugs_missed: 0, // Not tracked yet
        average_time_seconds: 0, // Not tracked yet
        member_since: authUser.created_at || '',
        last_active: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error setting user stats:', error);
    }
  };

  const fetchUserRank = async () => {
    if (!authUser) return;
    try {
      // Use the rank from auth user data
      setUserRank(authUser.rank || null);
    } catch (error) {
      console.error('Error setting user rank:', error);
    }
  };

  const fetchResumeStatus = async () => {
    if (!authUser) return;
    try {
      // Check resume API directly for user's resume data
      const response = await fetch(`/resume/api/user-resume/profile/${authUser.id}`);
      if (response.ok) {
        const resumeResult = await response.json();
        if (resumeResult.success && resumeResult.has_resume && resumeResult.data) {
          // Use actual saved resume data
          setResumeData(resumeResult.data);
          setHasResume(true);
          // Fetch job recommendations when resume is available
          fetchJobRecommendations(resumeResult.data);
        } else {
          // No resume found, set up default state
          setHasResume(false);
          setResumeData(null);
        }
      } else {
        // API call failed, fallback to checking auth user
        if (authUser.resume_url) {
          setResumeData({
            // Create mock resume data structure from auth user
            summary: `${authUser.first_name} ${authUser.last_name} - ${authUser.current_title || 'Professional'}`,
            skills: authUser.skills || [],
            experience: authUser.years_of_experience || 0,
            education: authUser.education || []
          });
          setHasResume(true);
          // Fetch job recommendations when resume is available
          fetchJobRecommendations({
            summary: `${authUser.first_name} ${authUser.last_name} - ${authUser.current_title || 'Professional'}`,
            skills: authUser.skills || [],
            experience: authUser.years_of_experience || 0,
            education: authUser.education || []
          });
        } else {
          setHasResume(false);
        }
      }
    } catch (error) {
      console.error('Error fetching resume status:', error);
      setHasResume(false);
    }
  };

  const fetchJobRecommendations = async (resume: any) => {
    if (!authUser || !resume) return;
    setIsLoadingJobs(true);
    try {
      const recommendations = await jobRecommendationService.getJobRecommendations(
        authUser.id,
        resume
      );
      setJobRecommendations(recommendations);
    } catch (error) {
      console.error('Error fetching job recommendations:', error);
    } finally {
      setIsLoadingJobs(false);
    }
  };

  const handleResumeUploadSuccess = async (data: any) => {
    setResumeData(data);
    setHasResume(true);
    
    // Resume is already saved by the new upload endpoint
    console.log('Resume uploaded and saved successfully');
    
    // Fetch job recommendations after resume upload
    fetchJobRecommendations(data);
  };

  const fetchTopRecruiters = async () => {
    setIsLoadingRecruiters(true);
    try {
      const response = await fetch('/api/jobs/top-recruiters?limit=6');
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.companies) {
          setTopRecruiters(data.companies);
        }
      }
    } catch (error) {
      console.error('Error fetching top recruiters:', error);
    } finally {
      setIsLoadingRecruiters(false);
    }
  };

  const handleTabChange = (tab: 'dashboard' | 'profile' | 'history' | 'jobs') => {
    setActiveTab(tab);
    if (tab === 'history' && !userHistory) {
      fetchUserHistory();
    }
    // Fetch job recommendations when switching to jobs tab (only if has resume)
    if (tab === 'jobs' && hasResume && jobRecommendations.length === 0) {
      fetchJobRecommendations(resumeData);
    }
  };


  const fetchUserHistory = async () => {
    if (!authUser) return;
    setIsLoadingHistory(true);
    try {
      // Since we don't have history in auth system yet, return empty
      setUserHistory({
        user_id: authUser.id,
        display_name: `${authUser.first_name} ${authUser.last_name}`,
        email: authUser.email || '',
        statistics: {
          total_score: authUser.total_score,
          challenges_completed: authUser.challenges_completed,
          challenges_attempted: 0,
          average_score: 0,
          highest_score: 0,
          total_bugs_found: 0,
          total_bugs_missed: 0,
          average_time_seconds: 0,
          member_since: authUser.created_at || '',
          last_active: new Date().toISOString()
        },
        history: []
      });
      setIsLoadingHistory(false);
      return;
      const response = await fetch(`/debug/api/users/${authUser.id}/history`);
      if (response.ok) {
        const data = await response.json();
        setUserHistory(data);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const formatTime = (seconds: number): string => {
    if (!seconds) return '0m';
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    }
    return `${minutes}m`;
  };

  const formatDate = (dateStr: string | null): string => {
    if (!dateStr) return 'Not attempted';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!authUser) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        backgroundColor: '#f9fafb',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
          <p style={{ fontSize: '1.125rem', color: '#6b7280' }}>Loading user data...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#f9fafb'
    }}>
      {/* Header */}
      <header style={{ 
        backgroundColor: 'white', 
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
        marginBottom: '2rem'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1rem 2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div>
                <h1 style={{ 
                  fontSize: '2rem', 
                  fontWeight: 'bold', 
                  color: '#667eea', 
                  margin: 0,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  display: 'inline-block',
                  minWidth: 'max-content'
                }}>
                  {authUser?.first_name}'s Dashboard
                </h1>
                <p style={{ color: '#6b7280', margin: '0.25rem 0 0 0' }}>
                  Welcome back! Track your progress and take new challenges
                </p>
              </div>
            </div>
            
            {/* Navigation Tabs */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              {/* Navigation Tabs */}
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => handleTabChange('dashboard')}
                  style={{
                    width: '90px',
                    padding: '0.75rem 0',
                    borderRadius: '0.5rem',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: '500',
                    backgroundColor: activeTab === 'dashboard' ? '#667eea' : '#e5e7eb',
                    color: activeTab === 'dashboard' ? 'white' : '#374151',
                    transition: 'all 0.2s',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}
                >
                  <span style={{ fontSize: '1.25rem' }}>🏠</span>
                  <span style={{ fontSize: '0.75rem' }}>Dashboard</span>
                </button>
                <button
                  onClick={() => handleTabChange('profile')}
                  style={{
                    width: '90px',
                    padding: '0.75rem 0',
                    borderRadius: '0.5rem',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: '500',
                    backgroundColor: activeTab === 'profile' ? '#667eea' : '#e5e7eb',
                    color: activeTab === 'profile' ? 'white' : '#374151',
                    transition: 'all 0.2s',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}
                >
                  <span style={{ fontSize: '1.25rem' }}>👤</span>
                  <span style={{ fontSize: '0.75rem' }}>Profile</span>
                </button>
                <button
                  onClick={() => handleTabChange('history')}
                  style={{
                    width: '90px',
                    padding: '0.75rem 0',
                    borderRadius: '0.5rem',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: '500',
                    backgroundColor: activeTab === 'history' ? '#667eea' : '#e5e7eb',
                    color: activeTab === 'history' ? 'white' : '#374151',
                    transition: 'all 0.2s',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}
                >
                  <span style={{ fontSize: '1.25rem' }}>📊</span>
                  <span style={{ fontSize: '0.75rem' }}>History</span>
                </button>
                <button
                  onClick={() => handleTabChange('jobs')}
                  style={{
                    width: '90px',
                    padding: '0.75rem 0',
                    borderRadius: '0.5rem',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: '500',
                    backgroundColor: activeTab === 'jobs' ? '#667eea' : '#e5e7eb',
                    color: activeTab === 'jobs' ? 'white' : '#374151',
                    transition: 'all 0.2s',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}
                >
                  <span style={{ fontSize: '1.25rem' }}>💼</span>
                  <span style={{ fontSize: '0.75rem' }}>Top Jobs</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ 
        maxWidth: '1200px', 
        width: '100%',
        margin: '0 auto', 
        padding: '0 2rem',
        boxSizing: 'border-box'
      }}>
        {activeTab === 'dashboard' && (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: '2fr 1fr', 
            gap: '2rem',
            minHeight: '500px' // Prevent layout shift
          }}>
            {/* Left Column */}
            <div style={{ 
              minWidth: '0', // Allow flex shrinking
              width: '100%'   // Maintain consistent width
            }}>
              {/* Combined Progress and Position */}
              <div style={{ 
                backgroundColor: 'white', 
                borderRadius: '1rem', 
                padding: '1.5rem', 
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                marginBottom: '2rem',
                background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
                border: '1px solid #e2e8f0'
              }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#1f2937', margin: '0 0 1rem 0' }}>
                  📊 Your Performance Overview
                </h3>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '1rem' }}>
                  {/* Progress Stats */}
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '0.75rem 0.5rem', 
                    backgroundColor: '#f0f9ff', 
                    borderRadius: '0.5rem',
                    border: '1px solid #bae6fd'
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0ea5e9', marginBottom: '0.25rem' }}>
                      {userStats ? userStats.challenges_completed : 0}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.625rem', color: '#0c4a6e', fontWeight: '500' }}>
                      Completed
                    </p>
                  </div>
                  
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '0.75rem 0.5rem', 
                    backgroundColor: '#f0fdf4', 
                    borderRadius: '0.5rem',
                    border: '1px solid #bbf7d0'
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#22c55e', marginBottom: '0.25rem' }}>
                      {userStats ? Math.round(userStats.total_score) : 0}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.625rem', color: '#14532d', fontWeight: '500' }}>
                      Total Points
                    </p>
                  </div>
                  
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '0.75rem 0.5rem', 
                    backgroundColor: '#fef3c7', 
                    borderRadius: '0.5rem',
                    border: '1px solid #fde68a'
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f59e0b', marginBottom: '0.25rem' }}>
                      {userStats ? `${Math.round(userStats.average_score)}%` : '0%'}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.625rem', color: '#92400e', fontWeight: '500' }}>
                      Avg Score
                    </p>
                  </div>

                  {/* Position Stats */}
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '0.75rem 0.5rem', 
                    backgroundColor: '#f3e8ff', 
                    borderRadius: '0.5rem',
                    border: '1px solid #c4b5fd'
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#8b5cf6', marginBottom: '0.25rem' }}>
                      {userRank ? `#${userRank}` : 'N/A'}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.625rem', color: '#581c87', fontWeight: '500' }}>
                      Global Rank
                    </p>
                  </div>

                  <div style={{ 
                    textAlign: 'center', 
                    padding: '0.75rem 0.5rem', 
                    backgroundColor: '#fee2e2', 
                    borderRadius: '0.5rem',
                    border: '1px solid #fecaca'
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#ef4444', marginBottom: '0.25rem' }}>
                      {userStats ? userStats.total_bugs_found : 0}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.625rem', color: '#991b1b', fontWeight: '500' }}>
                      Bugs Found
                    </p>
                  </div>

                  <div style={{ 
                    textAlign: 'center', 
                    padding: '0.75rem 0.5rem', 
                    backgroundColor: '#e0f2fe', 
                    borderRadius: '0.5rem',
                    border: '1px solid #7dd3fc'
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0284c7', marginBottom: '0.25rem' }}>
                      {userStats ? userStats.challenges_attempted : 0}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.625rem', color: '#075985', fontWeight: '500' }}>
                      Attempted
                    </p>
                  </div>
                </div>
              </div>

              <ChallengeCard />
              
              {/* Top Recruiters - Moved to left column */}
              <div style={{ 
                backgroundColor: 'white', 
                borderRadius: '1rem', 
                padding: '2rem', 
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                marginBottom: '2rem'
              }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1f2937', margin: '0 0 1.5rem 0' }}>
                  🎯 Top Recruiters Hiring Now
                </h2>
                
                {isLoadingRecruiters ? (
                  <div style={{ textAlign: 'center', padding: '3rem', backgroundColor: '#f9fafb', borderRadius: '0.75rem' }}>
                    <div style={{ fontSize: '1.25rem', color: '#6b7280' }}>Loading companies...</div>
                  </div>
                ) : topRecruiters.length > 0 ? (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                      {topRecruiters.slice(0, 6).map((recruiter, index) => (
                      <div key={index} style={{ 
                        display: 'flex', 
                        alignItems: 'flex-start', 
                        padding: '1rem',
                        backgroundColor: '#f9fafb',
                        borderRadius: '0.75rem',
                        border: '1px solid #e5e7eb',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        position: 'relative'
                      }}
                      onClick={() => navigate(`/company/${encodeURIComponent(recruiter.company)}`)}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#f3f4f6';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#f9fafb';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                      >
                        {recruiter.hot && (
                          <div style={{ 
                            position: 'absolute',
                            top: '-0.5rem',
                            right: '-0.5rem',
                            backgroundColor: '#ef4444',
                            color: 'white',
                            padding: '0.125rem 0.5rem',
                            borderRadius: '1rem',
                            fontSize: '0.625rem',
                            fontWeight: '600'
                          }}>
                            🔥 HOT
                          </div>
                        )}
                        
                        <div style={{ 
                          fontSize: '2rem', 
                          marginRight: '1rem',
                          backgroundColor: 'white',
                          padding: '0.5rem',
                          borderRadius: '0.5rem',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                        }}>
                          {recruiter.logo}
                        </div>
                        
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                            <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: '600', color: '#1f2937' }}>
                              {recruiter.company}
                            </h4>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <span style={{ fontSize: '0.625rem', color: '#fbbf24' }}>⭐</span>
                              <span style={{ fontSize: '0.625rem', fontWeight: '600', color: '#374151' }}>
                                {recruiter.rating}
                              </span>
                            </div>
                          </div>
                          
                          <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.625rem', color: '#6b7280' }}>
                            {recruiter.industry}
                          </p>
                          
                          <div style={{ display: 'flex', gap: '1rem', fontSize: '0.625rem', color: '#9ca3af' }}>
                            <span>👥 {recruiter.employees}</span>
                            <span style={{ fontWeight: '600', color: '#667eea' }}>
                              {recruiter.openings} openings
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div style={{ 
                    marginTop: '1rem', 
                    textAlign: 'center',
                    padding: '0.75rem',
                    backgroundColor: '#f0f9ff',
                    borderRadius: '0.5rem',
                    border: '1px solid #bae6fd'
                  }}>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#0c4a6e' }}>
                      💡 <strong>Tip:</strong> Upload your resume to get matched with relevant opportunities
                    </p>
                  </div>
                </>
                ) : (
                  <div style={{ textAlign: 'center', padding: '3rem', backgroundColor: '#f9fafb', borderRadius: '0.75rem' }}>
                    <p style={{ color: '#6b7280' }}>No companies are currently hiring</p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column */}
            <div style={{ 
              minWidth: '300px', // Minimum width to prevent compression
              maxWidth: '400px'  // Maximum width to prevent expansion
            }}>
              {/* Resume Upload Section - Compact */}
              <div style={{ 
                backgroundColor: 'white', 
                borderRadius: '1rem', 
                padding: '1.25rem', 
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                marginBottom: '1.5rem',
                border: '1px solid #e2e8f0'
              }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', color: '#1f2937', margin: '0 0 0.75rem 0' }}>
                  📄 Resume Upload
                </h3>
                
                {/* Resume Upload Status */}
                {!hasResume ? (
                  <div style={{ 
                    marginBottom: '1rem', 
                    padding: '0.75rem', 
                    backgroundColor: '#fef2f2', 
                    borderRadius: '0.5rem',
                    border: '1px solid #fecaca',
                    fontSize: '0.75rem'
                  }}>
                    <p style={{ margin: 0, fontWeight: '600', color: '#991b1b' }}>
                      ⚠️ Resume Not Uploaded
                    </p>
                    <p style={{ margin: '0.25rem 0 0 0', color: '#dc2626' }}>
                      Upload your resume to improve profile visibility
                    </p>
                  </div>
                ) : (
                  <div style={{ 
                    marginBottom: '1rem', 
                    padding: '0.75rem', 
                    backgroundColor: '#f0fdf4', 
                    borderRadius: '0.5rem',
                    border: '1px solid #bbf7d0',
                    fontSize: '0.75rem'
                  }}>
                    <p style={{ margin: 0, fontWeight: '600', color: '#14532d' }}>
                      ✅ Resume Uploaded
                    </p>
                    <p style={{ margin: '0.25rem 0 0 0', color: '#15803d' }}>
                      Profile updated with resume data
                    </p>
                  </div>
                )}

                {/* Compact Resume Upload Card */}
                <ResumeUploadCard 
                  title="Upload Resume"
                  subtitle="PDF, MD, or TXT"
                  acceptedTypes=".pdf,.md,.txt"
                  icon="📄"
                  color="#667eea"
                  userId={authUser?.id || ''}
                  onUploadSuccess={handleResumeUploadSuccess}
                />
                
                {/* Profile Completion */}
                <div style={{ marginTop: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Profile Completion</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: '600', color: '#667eea' }}>
                      {hasResume ? '85%' : '65%'}
                    </span>
                  </div>
                  <div style={{ backgroundColor: '#e0e7ff', borderRadius: '1rem', height: '0.375rem', overflow: 'hidden' }}>
                    <div style={{ 
                      width: hasResume ? '85%' : '65%', 
                      height: '100%', 
                      backgroundColor: '#667eea',
                      borderRadius: '1rem',
                      transition: 'width 0.5s ease'
                    }} />
                  </div>
                </div>
              </div>

              <LeaderboardSection />
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center',
            width: '100%'
          }}>
            <ProfileSection />
          </div>
        )}

        {activeTab === 'jobs' && (
          <div>
            {/* Header with status */}
            <div style={{ 
              marginBottom: '2rem',
              padding: '1.5rem',
              backgroundColor: 'white',
              borderRadius: '1rem',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              <h2 style={{ 
                fontSize: '1.5rem', 
                fontWeight: 'bold', 
                color: '#1f2937', 
                margin: '0 0 1rem 0' 
              }}>
                💼 Top Job Recommendations
              </h2>
              
              {!hasResume && jobRecommendations.length > 0 ? (
                <div style={{ 
                  padding: '1rem', 
                  backgroundColor: '#fef3c7', 
                  borderRadius: '0.5rem',
                  border: '1px solid #fde68a'
                }}>
                  <p style={{ margin: 0, color: '#92400e', fontWeight: '500' }}>
                    💡 These are general job recommendations. Upload your resume for personalized matches!
                  </p>
                </div>
              ) : isLoadingJobs ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
                  <p style={{ color: '#6b7280' }}>Loading job recommendations...</p>
                </div>
              ) : jobRecommendations.length > 0 ? (
                <p style={{ margin: 0, color: '#6b7280' }}>
                  Found {jobRecommendations.length} jobs matching your profile
                </p>
              ) : (
                <p style={{ margin: 0, color: '#6b7280' }}>
                  No recommendations available at the moment
                </p>
              )}
            </div>

            {/* Job Cards Grid */}
            {jobRecommendations.length > 0 ? (
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', 
                gap: '1.5rem'
              }}>
                {jobRecommendations.map((job, index) => {
                  const matchPercentage = Math.round(job.match_score * 100);
                  const scoreColors = jobRecommendationService.getMatchScoreColor(job.match_score);
                  const salaryDisplay = jobRecommendationService.formatSalary(job.salary_range);
                  
                  return (
                    <div key={job.job_id || index} style={{ 
                      backgroundColor: 'white', 
                      borderRadius: '1rem', 
                      padding: '1.5rem', 
                      boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                      border: '1px solid #e5e7eb',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = '0 8px 12px rgba(0,0,0,0.15)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
                    }}
                    >
                      {/* Header with Title and Match Score */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                        <h3 style={{ 
                          fontSize: '1.125rem', 
                          fontWeight: '600', 
                          color: '#111827', 
                          margin: 0,
                          flex: 1,
                          paddingRight: '1rem'
                        }}>
                          {job.title}
                        </h3>
                        <span style={{
                          padding: '0.375rem 0.75rem',
                          borderRadius: '0.5rem',
                          backgroundColor: scoreColors.bg,
                          color: scoreColors.text,
                          fontSize: '0.875rem',
                          fontWeight: '600',
                          whiteSpace: 'nowrap'
                        }}>
                          {matchPercentage}%
                        </span>
                      </div>
                      
                      {/* Company Name - Full Width */}
                      <div style={{ 
                        fontSize: '1rem', 
                        fontWeight: '500', 
                        color: '#4f46e5',
                        marginBottom: '0.5rem'
                      }}>
                        {job.company}
                      </div>

                      {/* Location and Type */}
                      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                        {job.location && (
                          <span style={{ fontSize: '0.875rem', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            📍 {job.location}
                          </span>
                        )}

                        {job.job_type && (
                          <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                            {job.job_type.charAt(0).toUpperCase() + job.job_type.slice(1)}
                          </span>
                        )}
                        <span style={{ fontSize: '0.875rem', color: '#059669', fontWeight: '500' }}>
                          {salaryDisplay}
                        </span>
                      </div>

                      {/* Matching Skills - Limited to 5 */}
                      {job.skills_match && job.skills_match.length > 0 && (
                        <div style={{ marginBottom: '1rem' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            {job.skills_match.slice(0, 5).map((skill, idx) => (
                              <span key={idx} style={{ 
                                padding: '0.25rem 0.625rem',
                                backgroundColor: '#eff6ff',
                                color: '#1e40af',
                                borderRadius: '0.375rem',
                                fontSize: '0.75rem',
                                fontWeight: '500'
                              }}>
                                {skill}
                              </span>
                            ))}
                            {job.skills_match.length > 5 && (
                              <span style={{ 
                                padding: '0.25rem 0.625rem',
                                backgroundColor: '#f3f4f6',
                                color: '#6b7280',
                                borderRadius: '0.375rem',
                                fontSize: '0.75rem'
                              }}>
                                +{job.skills_match.length - 5} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Job Summary */}
                      <p style={{ 
                        fontSize: '0.875rem', 
                        color: '#4b5563', 
                        margin: '0 0 1rem 0',
                        lineHeight: '1.5',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}>
                        {job.summary}
                      </p>

                      {/* Action Button */}
                      <div style={{ 
                        display: 'flex', 
                        justifyContent: 'flex-end',
                        paddingTop: '0.75rem',
                        borderTop: '1px solid #f3f4f6'
                      }}>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/job/${job.job_id}`);
                          }}
                          style={{
                            padding: '0.5rem 1.25rem',
                            backgroundColor: '#4f46e5',
                            color: 'white',
                            border: 'none',
                            borderRadius: '0.5rem',
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            fontWeight: '500',
                            transition: 'background-color 0.2s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#4338ca'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#4f46e5'}
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : !hasResume && jobRecommendations.length === 0 ? (
              /* Show upload prompt when no resume and no default jobs */
              <div style={{ 
                textAlign: 'center', 
                padding: '4rem 2rem',
                backgroundColor: 'white',
                borderRadius: '1rem',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
              }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📄</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#1f2937', margin: '0 0 1rem 0' }}>
                  Upload Your Resume
                </h3>
                <p style={{ color: '#6b7280', margin: '0 0 2rem 0', maxWidth: '400px', marginLeft: 'auto', marginRight: 'auto' }}>
                  Get personalized job recommendations based on your skills, experience, and career goals
                </p>
                <button
                  onClick={() => setActiveTab('dashboard')}
                  style={{
                    padding: '0.75rem 2rem',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.75rem',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: '500'
                  }}
                >
                  Go to Dashboard →
                </button>
              </div>
            ) : !isLoadingJobs && jobRecommendations.length === 0 ? (
              /* No recommendations available */
              <div style={{ 
                textAlign: 'center', 
                padding: '4rem 2rem',
                backgroundColor: 'white',
                borderRadius: '1rem',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
              }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🔍</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#1f2937', margin: '0 0 1rem 0' }}>
                  No Recommendations Available
                </h3>
                <p style={{ color: '#6b7280', margin: '0', maxWidth: '400px', marginLeft: 'auto', marginRight: 'auto' }}>
                  We're working on finding the best job matches for your profile. Please check back later!
                </p>
              </div>
            ) : null}
          </div>
        )}


        {activeTab === 'history' && (
          <div>
            {/* Statistics Summary */}
            {userHistory && (
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(4, 1fr)', 
                gap: '1.5rem',
                marginBottom: '2rem'
              }}>
                <div style={{ 
                  backgroundColor: 'white',
                  padding: '1.5rem', 
                  borderRadius: '0.75rem',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                  textAlign: 'center',
                  background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                  border: '1px solid #bae6fd'
                }}>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#0ea5e9', marginBottom: '0.5rem' }}>
                    {userHistory.statistics.challenges_attempted}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.875rem', color: '#0c4a6e', fontWeight: '500' }}>
                    Challenges Attempted
                  </p>
                </div>
                
                <div style={{ 
                  backgroundColor: 'white',
                  padding: '1.5rem', 
                  borderRadius: '0.75rem',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                  textAlign: 'center',
                  background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                  border: '1px solid #bbf7d0'
                }}>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#22c55e', marginBottom: '0.5rem' }}>
                    {userHistory.statistics.challenges_completed}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.875rem', color: '#14532d', fontWeight: '500' }}>
                    Completed
                  </p>
                </div>
                
                <div style={{ 
                  backgroundColor: 'white',
                  padding: '1.5rem', 
                  borderRadius: '0.75rem',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                  textAlign: 'center',
                  background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                  border: '1px solid #fcd34d'
                }}>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#f59e0b', marginBottom: '0.5rem' }}>
                    {Math.round(userHistory.statistics.average_score)}%
                  </div>
                  <p style={{ margin: 0, fontSize: '0.875rem', color: '#92400e', fontWeight: '500' }}>
                    Average Score
                  </p>
                </div>
                
                <div style={{ 
                  backgroundColor: 'white',
                  padding: '1.5rem', 
                  borderRadius: '0.75rem',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                  textAlign: 'center',
                  background: 'linear-gradient(135deg, #f3e8ff 0%, #e9d5ff 100%)',
                  border: '1px solid #c4b5fd'
                }}>
                  <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#8b5cf6', marginBottom: '0.5rem' }}>
                    {userHistory.statistics.total_bugs_found}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.875rem', color: '#581c87', fontWeight: '500' }}>
                    Bugs Found
                  </p>
                </div>
              </div>
            )}

            {/* Challenge History Table */}
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '1rem', 
              padding: '2rem', 
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1f2937', margin: '0 0 1.5rem 0' }}>
                📊 Challenge History
              </h2>
              
              {isLoadingHistory ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
                  <p style={{ color: '#6b7280' }}>Loading your challenge history...</p>
                </div>
              ) : userHistory && userHistory.history.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                        <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Status</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Challenge</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Difficulty</th>
                        <th style={{ padding: '0.75rem', textAlign: 'center', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Best Score</th>
                        <th style={{ padding: '0.75rem', textAlign: 'center', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Attempts</th>
                        <th style={{ padding: '0.75rem', textAlign: 'center', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Bugs Found</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Last Attempted</th>
                      </tr>
                    </thead>
                    <tbody>
                      {userHistory.history.map((challenge) => (
                        <tr key={challenge.challenge_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                          <td style={{ padding: '1rem 0.75rem' }}>
                            <span style={{ fontSize: '1.5rem' }}>
                              {challenge.completed ? '✅' : challenge.attempts > 0 ? '🔄' : '⭕'}
                            </span>
                          </td>
                          <td style={{ padding: '1rem 0.75rem' }}>
                            <div>
                              <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: '500', color: '#1f2937' }}>
                                {challenge.title}
                              </p>
                              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: '#6b7280' }}>
                                {challenge.language.toUpperCase()}
                              </p>
                            </div>
                          </td>
                          <td style={{ padding: '1rem 0.75rem' }}>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '1rem',
                              fontSize: '0.75rem',
                              fontWeight: '500',
                              backgroundColor: 
                                challenge.difficulty === 'easy' ? '#dcfce7' :
                                challenge.difficulty === 'medium' ? '#fed7aa' :
                                '#fecaca',
                              color:
                                challenge.difficulty === 'easy' ? '#166534' :
                                challenge.difficulty === 'medium' ? '#92400e' :
                                '#991b1b'
                            }}>
                              {challenge.difficulty.toUpperCase()}
                            </span>
                          </td>
                          <td style={{ padding: '1rem 0.75rem', textAlign: 'center' }}>
                            <span style={{ 
                              fontSize: '1.125rem', 
                              fontWeight: '600',
                              color: challenge.best_score >= 80 ? '#22c55e' : 
                                     challenge.best_score >= 50 ? '#f59e0b' : '#ef4444'
                            }}>
                              {Math.round(challenge.best_score)}
                            </span>
                            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>/100</span>
                          </td>
                          <td style={{ padding: '1rem 0.75rem', textAlign: 'center' }}>
                            <span style={{ 
                              padding: '0.25rem 0.5rem',
                              backgroundColor: '#f3f4f6',
                              borderRadius: '0.375rem',
                              fontSize: '0.875rem',
                              fontWeight: '500',
                              color: '#374151'
                            }}>
                              {challenge.attempts}
                            </span>
                          </td>
                          <td style={{ padding: '1rem 0.75rem', textAlign: 'center' }}>
                            {challenge.best_submission ? (
                              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                                <span style={{ color: '#22c55e', fontWeight: '500' }}>
                                  {challenge.best_submission.bugs_found}
                                </span>
                                <span style={{ color: '#6b7280' }}>/</span>
                                <span style={{ color: '#ef4444', fontWeight: '500' }}>
                                  {challenge.best_submission.bugs_missed}
                                </span>
                              </div>
                            ) : (
                              <span style={{ color: '#9ca3af' }}>-</span>
                            )}
                          </td>
                          <td style={{ padding: '1rem 0.75rem' }}>
                            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                              {formatDate(challenge.last_attempted)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📝</div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '600', margin: '0 0 1rem 0' }}>
                    No Challenges Yet
                  </h3>
                  <p style={{ margin: '0 0 1.5rem 0' }}>
                    Start taking challenges to build your history and track your progress!
                  </p>
                  <button
                    onClick={() => handleTabChange('dashboard')}
                    style={{
                      padding: '0.75rem 2rem',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '0.75rem',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      fontWeight: '500'
                    }}
                  >
                    🚀 Take Your First Challenge
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default CandidateDashboard;