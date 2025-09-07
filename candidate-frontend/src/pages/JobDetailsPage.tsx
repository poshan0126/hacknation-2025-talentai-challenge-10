import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { 
  Briefcase, 
  MapPin, 
  DollarSign, 
  Clock, 
  Building,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Users,
  Calendar,
  Target,
  Award,
  Loader2
} from 'lucide-react';
import jobRecommendationService from '../services/jobRecommendationService';
import jobApplicationService from '../services/jobApplicationService';

interface JobDetails {
  job_id: string;
  title: string;
  company: string;
  location: string | null;
  match_score: number;
  skills_match: string[];
  summary: string;
  description?: string;
  requirements?: string[];
  responsibilities?: string[];
  benefits?: string[];
  job_type: string | null;
  salary_range: {
    min: number;
    max: number;
  } | null;
  experience_level?: string;
  work_arrangement?: string;
  posted_date?: string;
  application_deadline?: string;
  applicants_count?: number;
}

const JobDetailsPage: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [job, setJob] = useState<JobDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isApplying, setIsApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [applicationMessage, setApplicationMessage] = useState('');
  
  // Check if we came from a company page
  const fromCompany = location.state?.fromCompany;
  const companyName = location.state?.companyName;

  useEffect(() => {
    fetchJobDetails();
    checkApplicationStatus();
  }, [jobId]);

  const fetchJobDetails = async () => {
    if (!jobId) return;
    
    setIsLoading(true);
    try {
      // Get job details from backend
      const response = await fetch(`/api/jobs/${jobId}`);
      if (response.ok) {
        const data = await response.json();
        setJob(data);
      }
    } catch (error) {
      console.error('Error fetching job details:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkApplicationStatus = async () => {
    if (!jobId) return;
    
    try {
      const status = await jobApplicationService.checkApplicationStatus(jobId);
      setHasApplied(status.hasApplied);
    } catch (error) {
      console.error('Error checking application status:', error);
    }
  };

  const handleApply = async () => {
    if (!jobId || hasApplied) return;
    
    setIsApplying(true);
    setApplicationStatus('idle');
    
    try {
      const result = await jobApplicationService.applyToJob(jobId);
      
      if (result.success) {
        setHasApplied(true);
        setApplicationStatus('success');
        setApplicationMessage('Application submitted successfully! The recruiter will review your profile.');
      } else {
        setApplicationStatus('error');
        setApplicationMessage(result.message || 'Failed to submit application. Please try again.');
      }
    } catch (error) {
      setApplicationStatus('error');
      setApplicationMessage('An error occurred while submitting your application.');
    } finally {
      setIsApplying(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: '#f9fafb'
      }}>
        <div style={{ textAlign: 'center' }}>
          <Loader2 className="animate-spin" size={48} style={{ margin: '0 auto', color: '#6366f1' }} />
          <p style={{ marginTop: '1rem', color: '#6b7280' }}>Loading job details...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: '#f9fafb'
      }}>
        <div style={{ textAlign: 'center' }}>
          <AlertCircle size={48} style={{ margin: '0 auto', color: '#ef4444' }} />
          <h2 style={{ marginTop: '1rem', fontSize: '1.5rem', fontWeight: '600' }}>Job Not Found</h2>
          <p style={{ marginTop: '0.5rem', color: '#6b7280' }}>The job you're looking for doesn't exist.</p>
          <button
            onClick={() => navigate('/')}
            style={{
              marginTop: '1.5rem',
              padding: '0.75rem 1.5rem',
              backgroundColor: '#6366f1',
              color: 'white',
              border: 'none',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              fontSize: '1rem'
            }}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
      {/* Header */}
      <div style={{ 
        backgroundColor: 'white', 
        borderBottom: '1px solid #e5e7eb',
        padding: '1rem 0'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem' }}>
          <button
            onClick={() => {
              if (fromCompany && companyName) {
                // Navigate back to company page with openings tab selected
                navigate(`/company/${encodeURIComponent(companyName)}`, { 
                  state: { activeTab: 'openings' } 
                });
              } else {
                // Navigate back to dashboard
                navigate('/');
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              backgroundColor: 'transparent',
              border: '1px solid #e5e7eb',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              fontSize: '0.875rem',
              color: '#6b7280'
            }}
          >
            <ArrowLeft size={16} />
            {fromCompany && companyName ? `Back to ${companyName} Jobs` : 'Back to Dashboard'}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
          {/* Left Column - Job Details */}
          <div>
            {/* Job Header */}
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '1rem', 
              padding: '2rem',
              marginBottom: '2rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <div>
                  <h1 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                    {job.title}
                  </h1>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: '#6b7280' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Building size={16} />
                      {job.company}
                    </span>
                    {job.location && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <MapPin size={16} />
                        {job.location}
                      </span>
                    )}
                    {job.job_type && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Briefcase size={16} />
                        {job.job_type}
                      </span>
                    )}
                  </div>
                </div>
                
                {/* Match Score */}
                <div style={{ 
                  textAlign: 'center',
                  padding: '1rem',
                  backgroundColor: '#f0fdf4',
                  borderRadius: '0.5rem',
                  border: '1px solid #bbf7d0'
                }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#16a34a' }}>
                    {Math.round(job.match_score * 100)}%
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#15803d' }}>Match Score</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
                {hasApplied ? (
                  <div style={{
                    flex: 1,
                    padding: '1rem',
                    backgroundColor: '#f0fdf4',
                    borderRadius: '0.5rem',
                    border: '1px solid #bbf7d0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    color: '#16a34a'
                  }}>
                    <CheckCircle size={20} />
                    <span style={{ fontWeight: '600' }}>Applied Successfully</span>
                  </div>
                ) : (
                  <button
                    onClick={handleApply}
                    disabled={isApplying}
                    style={{
                      flex: 1,
                      padding: '1rem',
                      background: isApplying ? '#e5e7eb' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '0.5rem',
                      cursor: isApplying ? 'not-allowed' : 'pointer',
                      fontSize: '1rem',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    {isApplying ? (
                      <>
                        <Loader2 className="animate-spin" size={20} />
                        Applying...
                      </>
                    ) : (
                      <>
                        <Briefcase size={20} />
                        Apply Now
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Application Status Message */}
              {applicationStatus !== 'idle' && (
                <div style={{
                  marginTop: '1rem',
                  padding: '1rem',
                  backgroundColor: applicationStatus === 'success' ? '#f0fdf4' : '#fef2f2',
                  borderRadius: '0.5rem',
                  border: `1px solid ${applicationStatus === 'success' ? '#bbf7d0' : '#fecaca'}`,
                  color: applicationStatus === 'success' ? '#16a34a' : '#dc2626'
                }}>
                  {applicationMessage}
                </div>
              )}
            </div>

            {/* Job Description */}
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '1rem', 
              padding: '2rem',
              marginBottom: '2rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
                About the Role
              </h2>
              <p style={{ color: '#6b7280', lineHeight: '1.6' }}>
                {job.description || job.summary}
              </p>
            </div>

            {/* Requirements */}
            {job.requirements && job.requirements.length > 0 && (
              <div style={{ 
                backgroundColor: 'white', 
                borderRadius: '1rem', 
                padding: '2rem',
                marginBottom: '2rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
                  Requirements
                </h2>
                <ul style={{ margin: 0, paddingLeft: '1.5rem', color: '#6b7280' }}>
                  {job.requirements.map((req, index) => (
                    <li key={index} style={{ marginBottom: '0.5rem', lineHeight: '1.6' }}>
                      {req}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Responsibilities */}
            {job.responsibilities && job.responsibilities.length > 0 && (
              <div style={{ 
                backgroundColor: 'white', 
                borderRadius: '1rem', 
                padding: '2rem',
                marginBottom: '2rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
                  Responsibilities
                </h2>
                <ul style={{ margin: 0, paddingLeft: '1.5rem', color: '#6b7280' }}>
                  {job.responsibilities.map((resp, index) => (
                    <li key={index} style={{ marginBottom: '0.5rem', lineHeight: '1.6' }}>
                      {resp}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Benefits */}
            {job.benefits && job.benefits.length > 0 && (
              <div style={{ 
                backgroundColor: 'white', 
                borderRadius: '1rem', 
                padding: '2rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
                  Benefits
                </h2>
                <ul style={{ margin: 0, paddingLeft: '1.5rem', color: '#6b7280' }}>
                  {job.benefits.map((benefit, index) => (
                    <li key={index} style={{ marginBottom: '0.5rem', lineHeight: '1.6' }}>
                      {benefit}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Column - Sidebar */}
          <div>
            {/* Matching Skills */}
            {job.skills_match && job.skills_match.length > 0 && (
              <div style={{ 
                backgroundColor: 'white', 
                borderRadius: '1rem', 
                padding: '1.5rem',
                marginBottom: '1.5rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>
                  Your Matching Skills
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {job.skills_match.map((skill, index) => (
                    <span
                      key={index}
                      style={{
                        padding: '0.375rem 0.75rem',
                        backgroundColor: '#f0f9ff',
                        color: '#0369a1',
                        borderRadius: '0.375rem',
                        fontSize: '0.875rem',
                        border: '1px solid #bae6fd'
                      }}
                    >
                      ✓ {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Job Info */}
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '1rem', 
              padding: '1.5rem',
              marginBottom: '1.5rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}>
              <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>
                Job Information
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {job.salary_range && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <DollarSign size={18} style={{ color: '#6b7280' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Salary Range</div>
                      <div style={{ fontWeight: '600' }}>
                        {jobRecommendationService.formatSalary(job.salary_range)}
                      </div>
                    </div>
                  </div>
                )}
                
                {job.experience_level && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Award size={18} style={{ color: '#6b7280' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Experience Level</div>
                      <div style={{ fontWeight: '600' }}>{job.experience_level}</div>
                    </div>
                  </div>
                )}
                
                {job.work_arrangement && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Users size={18} style={{ color: '#6b7280' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Work Arrangement</div>
                      <div style={{ fontWeight: '600' }}>{job.work_arrangement}</div>
                    </div>
                  </div>
                )}
                
                {job.posted_date && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Calendar size={18} style={{ color: '#6b7280' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Posted Date</div>
                      <div style={{ fontWeight: '600' }}>
                        {new Date(job.posted_date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                )}
                
                {job.applicants_count !== undefined && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Users size={18} style={{ color: '#6b7280' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Total Applicants</div>
                      <div style={{ fontWeight: '600' }}>{job.applicants_count} candidates</div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* AI Recommendation Badge */}
            <div style={{ 
              backgroundColor: '#faf5ff', 
              borderRadius: '1rem', 
              padding: '1.5rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              border: '1px solid #e9d5ff'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <Target size={20} style={{ color: '#7c3aed' }} />
                <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#7c3aed', margin: 0 }}>
                  AI Recommended
                </h3>
              </div>
              <p style={{ fontSize: '0.875rem', color: '#6b2c91', margin: 0, lineHeight: '1.5' }}>
                This job was specifically recommended for you based on your skills, experience, and career preferences.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobDetailsPage;