import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { 
  Building,
  MapPin,
  Users,
  Calendar,
  ArrowLeft,
  Briefcase,
  Globe,
  Mail,
  Phone,
  DollarSign,
  Clock,
  Target,
  Award,
  TrendingUp,
  ChevronRight,
  Loader2
} from 'lucide-react';

interface CompanyDetails {
  company: string;
  industry: string;
  size: string;
  founded: string;
  logo: string;
  logoUrl?: string;
  backgroundColor: string;
  rating: number;
  employees: string;
  openings: number;
  locations: string[];
  jobTypes: string[];
  departments: string[];
  description?: string;
  website?: string;
  email?: string;
  phone?: string;
  benefits?: string[];
  culture?: string;
  mission?: string;
}

interface JobListing {
  id: string;
  job_id: string;
  title: string;
  company: string;
  location: string;
  job_type: string;
  department?: string;
  salary_range?: {
    min: number;
    max: number;
  };
  posted_date?: string;
  match_score?: number;
  description?: string;
  requirements?: string[];
}

const CompanyDetailsPage: React.FC = () => {
  const { companyName } = useParams<{ companyName: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Initialize active tab from location state or default to 'about'
  const [activeTab, setActiveTab] = useState<'about' | 'openings'>(
    location.state?.activeTab || 'about'
  );
  const [company, setCompany] = useState<CompanyDetails | null>(null);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [isLoadingCompany, setIsLoadingCompany] = useState(true);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);

  useEffect(() => {
    if (companyName) {
      fetchCompanyDetails();
      fetchCompanyJobs();
    }
  }, [companyName]);

  const fetchCompanyDetails = async () => {
    if (!companyName) return;
    
    setIsLoadingCompany(true);
    try {
      const response = await fetch(`/api/jobs/company/${encodeURIComponent(companyName)}`);
      if (response.ok) {
        const data = await response.json();
        setCompany(data);
      }
    } catch (error) {
      console.error('Error fetching company details:', error);
    } finally {
      setIsLoadingCompany(false);
    }
  };

  const fetchCompanyJobs = async () => {
    if (!companyName) return;
    
    setIsLoadingJobs(true);
    try {
      const response = await fetch(`/api/jobs/company/${encodeURIComponent(companyName)}/jobs`);
      if (response.ok) {
        const data = await response.json();
        setJobs(data.jobs || []);
      }
    } catch (error) {
      console.error('Error fetching company jobs:', error);
    } finally {
      setIsLoadingJobs(false);
    }
  };

  const formatSalary = (salary: { min: number; max: number } | null) => {
    if (!salary) return 'Competitive';
    return `$${(salary.min / 1000).toFixed(0)}k - $${(salary.max / 1000).toFixed(0)}k`;
  };

  const getTimeAgo = (date: string) => {
    const posted = new Date(date);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - posted.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Posted today';
    if (diffDays <= 7) return `${diffDays} days ago`;
    if (diffDays <= 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  if (isLoadingCompany) {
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
          <p style={{ marginTop: '1rem', color: '#6b7280' }}>Loading company details...</p>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: '#f9fafb'
      }}>
        <div style={{ textAlign: 'center' }}>
          <Building size={48} style={{ margin: '0 auto', color: '#6b7280' }} />
          <h2 style={{ marginTop: '1rem', fontSize: '1.5rem', fontWeight: '600' }}>Company Not Found</h2>
          <p style={{ marginTop: '0.5rem', color: '#6b7280' }}>The company you're looking for doesn't exist.</p>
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
            onClick={() => navigate('/')}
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
            Back to Dashboard
          </button>
        </div>
      </div>

      {/* Company Header */}
      <div style={{
        background: `linear-gradient(135deg, ${company.backgroundColor}22 0%, ${company.backgroundColor}11 100%)`,
        borderBottom: '1px solid #e5e7eb'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '3rem 2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
            <div style={{
              width: '120px',
              height: '120px',
              backgroundColor: 'white',
              borderRadius: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '4rem',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              {company.logo}
            </div>
            
            <div style={{ flex: 1 }}>
              <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                {company.company}
              </h1>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', color: '#6b7280' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Briefcase size={18} />
                  {company.industry}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Users size={18} />
                  {company.employees}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Calendar size={18} />
                  Founded {company.founded}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <TrendingUp size={18} />
                  {company.openings} open positions
                </span>
              </div>
              
              <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <span key={star} style={{ color: star <= company.rating ? '#fbbf24' : '#e5e7eb' }}>★</span>
                  ))}
                </div>
                <span style={{ fontWeight: '600' }}>{company.rating}/5.0</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ 
        backgroundColor: 'white',
        borderBottom: '1px solid #e5e7eb',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem' }}>
          <div style={{ display: 'flex', gap: '2rem' }}>
            <button
              onClick={() => setActiveTab('about')}
              style={{
                padding: '1rem 0',
                backgroundColor: 'transparent',
                border: 'none',
                borderBottom: activeTab === 'about' ? '2px solid #6366f1' : '2px solid transparent',
                color: activeTab === 'about' ? '#6366f1' : '#6b7280',
                fontWeight: activeTab === 'about' ? '600' : '400',
                cursor: 'pointer',
                fontSize: '1rem'
              }}
            >
              About Company
            </button>
            <button
              onClick={() => setActiveTab('openings')}
              style={{
                padding: '1rem 0',
                backgroundColor: 'transparent',
                border: 'none',
                borderBottom: activeTab === 'openings' ? '2px solid #6366f1' : '2px solid transparent',
                color: activeTab === 'openings' ? '#6366f1' : '#6b7280',
                fontWeight: activeTab === 'openings' ? '600' : '400',
                cursor: 'pointer',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              Job Openings
              {company.openings > 0 && (
                <span style={{
                  backgroundColor: '#6366f1',
                  color: 'white',
                  padding: '0.125rem 0.5rem',
                  borderRadius: '1rem',
                  fontSize: '0.75rem',
                  fontWeight: '600'
                }}>
                  {company.openings}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
        {activeTab === 'about' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
            {/* Left Column - Company Info */}
            <div>
              {/* About Section */}
              <div style={{
                backgroundColor: 'white',
                borderRadius: '1rem',
                padding: '2rem',
                marginBottom: '2rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
                  About {company.company}
                </h2>
                <p style={{ color: '#6b7280', lineHeight: '1.6' }}>
                  {company.description || `${company.company} is a leading company in the ${company.industry} industry. With ${company.employees} and a strong presence across multiple locations, we're committed to innovation and excellence in everything we do. Founded in ${company.founded}, we've grown to become a trusted name in our field.`}
                </p>
              </div>

              {/* Mission Section */}
              <div style={{
                backgroundColor: 'white',
                borderRadius: '1rem',
                padding: '2rem',
                marginBottom: '2rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
                  Our Mission
                </h2>
                <p style={{ color: '#6b7280', lineHeight: '1.6' }}>
                  {company.mission || `To deliver exceptional value to our customers while fostering innovation and creating meaningful opportunities for our employees to grow and thrive.`}
                </p>
              </div>

              {/* Culture Section */}
              <div style={{
                backgroundColor: 'white',
                borderRadius: '1rem',
                padding: '2rem',
                marginBottom: '2rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
                  Company Culture
                </h2>
                <p style={{ color: '#6b7280', lineHeight: '1.6' }}>
                  {company.culture || `We believe in creating an inclusive, collaborative environment where every team member can contribute their best work. Our culture emphasizes continuous learning, work-life balance, and making a positive impact in our community.`}
                </p>
              </div>

              {/* Benefits Section */}
              {company.benefits && company.benefits.length > 0 && (
                <div style={{
                  backgroundColor: 'white',
                  borderRadius: '1rem',
                  padding: '2rem',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
                    Benefits & Perks
                  </h2>
                  <ul style={{ margin: 0, paddingLeft: '1.5rem', color: '#6b7280' }}>
                    {company.benefits.map((benefit, index) => (
                      <li key={index} style={{ marginBottom: '0.5rem', lineHeight: '1.6' }}>
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right Column - Quick Info */}
            <div>
              {/* Company Stats */}
              <div style={{
                backgroundColor: 'white',
                borderRadius: '1rem',
                padding: '1.5rem',
                marginBottom: '1.5rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>
                  Company Information
                </h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Industry</div>
                    <div style={{ fontWeight: '600' }}>{company.industry}</div>
                  </div>
                  
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Company Size</div>
                    <div style={{ fontWeight: '600' }}>{company.employees}</div>
                  </div>
                  
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Founded</div>
                    <div style={{ fontWeight: '600' }}>{company.founded}</div>
                  </div>
                  
                  {company.website && (
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Website</div>
                      <a href={company.website} target="_blank" rel="noopener noreferrer" 
                         style={{ fontWeight: '600', color: '#6366f1', textDecoration: 'none' }}>
                        {company.website}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Locations */}
              {company.locations && company.locations.length > 0 && (
                <div style={{
                  backgroundColor: 'white',
                  borderRadius: '1rem',
                  padding: '1.5rem',
                  marginBottom: '1.5rem',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>
                    Office Locations
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {company.locations.map((location, index) => (
                      <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <MapPin size={16} style={{ color: '#6b7280' }} />
                        <span style={{ fontSize: '0.875rem' }}>{location}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Departments */}
              {company.departments && company.departments.length > 0 && (
                <div style={{
                  backgroundColor: 'white',
                  borderRadius: '1rem',
                  padding: '1.5rem',
                  marginBottom: '1.5rem',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>
                    Hiring Departments
                  </h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {company.departments.map((dept, index) => (
                      <span
                        key={index}
                        style={{
                          padding: '0.375rem 0.75rem',
                          backgroundColor: '#f3f4f6',
                          color: '#4b5563',
                          borderRadius: '0.375rem',
                          fontSize: '0.875rem'
                        }}
                      >
                        {dept}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Job Types */}
              {company.jobTypes && company.jobTypes.length > 0 && (
                <div style={{
                  backgroundColor: 'white',
                  borderRadius: '1rem',
                  padding: '1.5rem',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>
                    Employment Types
                  </h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {company.jobTypes.map((type, index) => (
                      <span
                        key={index}
                        style={{
                          padding: '0.375rem 0.75rem',
                          backgroundColor: '#eff6ff',
                          color: '#1e40af',
                          borderRadius: '0.375rem',
                          fontSize: '0.875rem'
                        }}
                      >
                        {type}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          // Job Openings Tab
          <div>
            {isLoadingJobs ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <Loader2 className="animate-spin" size={32} style={{ margin: '0 auto', color: '#6366f1' }} />
                <p style={{ marginTop: '1rem', color: '#6b7280' }}>Loading job openings...</p>
              </div>
            ) : jobs.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
                {jobs.map((job) => (
                  <Link
                    key={job.id || job.job_id}
                    to={`/job/${job.job_id || job.id}`}
                    state={{ fromCompany: true, companyName: company.company }}
                    style={{ textDecoration: 'none' }}
                  >
                    <div style={{
                      backgroundColor: 'white',
                      borderRadius: '1rem',
                      padding: '1.5rem',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                      border: '1px solid #e5e7eb',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
                      e.currentTarget.style.borderColor = '#6366f1';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
                      e.currentTarget.style.borderColor = '#e5e7eb';
                    }}
                    >
                      <div style={{ marginBottom: '1rem' }}>
                        <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#1f2937', marginBottom: '0.5rem' }}>
                          {job.title}
                        </h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.875rem', color: '#6b7280' }}>
                          {job.location && (
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <MapPin size={14} />
                              {job.location}
                            </span>
                          )}
                          {job.job_type && (
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Briefcase size={14} />
                              {job.job_type}
                            </span>
                          )}
                          {job.department && (
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Users size={14} />
                              {job.department}
                            </span>
                          )}
                        </div>
                      </div>

                      <p style={{ 
                        fontSize: '0.875rem', 
                        color: '#6b7280', 
                        lineHeight: '1.5',
                        marginBottom: '1rem',
                        flex: 1,
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical'
                      }}>
                        {job.description || 'Join our team and make an impact in this exciting role.'}
                      </p>

                      <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        paddingTop: '1rem',
                        borderTop: '1px solid #f3f4f6'
                      }}>
                        <div>
                          {job.salary_range ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#059669' }}>
                              <DollarSign size={14} />
                              <span style={{ fontWeight: '600', fontSize: '0.875rem' }}>
                                {formatSalary(job.salary_range)}
                              </span>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Competitive salary</span>
                          )}
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          {job.match_score && (
                            <span style={{
                              backgroundColor: '#f0fdf4',
                              color: '#16a34a',
                              padding: '0.25rem 0.5rem',
                              borderRadius: '0.375rem',
                              fontSize: '0.75rem',
                              fontWeight: '600'
                            }}>
                              {Math.round(job.match_score * 100)}% Match
                            </span>
                          )}
                          <ChevronRight size={16} style={{ color: '#6366f1' }} />
                        </div>
                      </div>

                      {job.posted_date && (
                        <div style={{ 
                          marginTop: '0.75rem',
                          fontSize: '0.75rem',
                          color: '#9ca3af',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}>
                          <Clock size={12} />
                          {getTimeAgo(job.posted_date)}
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div style={{
                backgroundColor: 'white',
                borderRadius: '1rem',
                padding: '3rem',
                textAlign: 'center',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <Briefcase size={48} style={{ margin: '0 auto', color: '#9ca3af' }} />
                <h3 style={{ marginTop: '1rem', fontSize: '1.25rem', fontWeight: '600', color: '#4b5563' }}>
                  No Open Positions
                </h3>
                <p style={{ marginTop: '0.5rem', color: '#6b7280' }}>
                  {company.company} doesn't have any open positions at the moment.
                </p>
                <p style={{ marginTop: '0.5rem', color: '#6b7280' }}>
                  Check back later for new opportunities!
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CompanyDetailsPage;