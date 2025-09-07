"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MapPin,
  Calendar,
  Users,
  Clock,
  Building2,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Star,
  UserCheck,
  UserX,
  Award,
  BriefcaseIcon,
  FileText,
  Mail,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Sparkles,
  Loader2,
  RefreshCw,
  Play,
  Pause,
  Archive,
  Eye,
} from "lucide-react";
import axios from "axios";
import { authService } from "@/services/auth-api";
import { cn } from "@/lib/utils";
import { apiConfig } from "@/config/api";
import { 
  RecommendationAPIClient, 
  convertCandidateToUIFormat,
  type JobDescription as APIJobDescription,
  type RecommendationRequest 
} from "@/services/recommendation-api";

interface Candidate {
  id: string;
  score: number;
  skills: string[];
  experience: number;
  status: "applicants" | "recommended" | "shortlisted" | "rejected" | "hired";
  appliedDate: string;
  assessmentScore?: number;
  title?: string;
  location?: string;
  summary?: string;
  anonymous_id?: string;
  name?: string;
}

interface JobDetails {
  id: string;
  title: string;
  department: string;
  location: string;
  type: "full-time" | "part-time" | "contract" | "internship";
  salary: string;
  postedDate: string;
  expiryDate: string;
  applicants: number;
  status: "draft" | "active" | "paused" | "filled" | "closed";
  urgency: "high" | "medium" | "low" | "urgent";
  description: string;
  requirements: string[];
  responsibilities: string[];
  benefits: string[];
}

export default function JobDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const backTab = searchParams.get('tab') || 'active';
  const initialFilter = searchParams.get('filter') as "applicants" | "recommended" | "shortlisted" | "hired" | null;
  const [isDescriptionMinimized, setIsDescriptionMinimized] = useState(false);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedCandidates, setSelectedCandidates] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"applicants" | "recommended" | "shortlisted" | "hired">(initialFilter || "applicants");
  const [expiredFilter, setExpiredFilter] = useState<"all" | "hired" | "shortlisted">("all");
  
  // API integration states
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(false);
  const [recommendationError, setRecommendationError] = useState<string | null>(null);
  const [hasSearchedCandidates, setHasSearchedCandidates] = useState(false);
  const [job, setJob] = useState<JobDetails | null>(null);
  const [isLoadingJob, setIsLoadingJob] = useState(true);

  // Fetch job details from API
  useEffect(() => {
    const fetchJobDetails = async () => {
      if (!params.id) return;
      
      try {
        setIsLoadingJob(true);
        const response = await axios.get(
          `${apiConfig.endpoints.jobs}/${params.id}`,
          { headers: authService.getAuthHeaders() }
        );
        const apiJob = response.data;
        
        const jobDetails: JobDetails = {
          id: apiJob.id,
          title: apiJob.title,
          department: apiJob.company || 'Unknown Department',
          location: apiJob.location,
          type: apiJob.job_type,
          salary: apiJob.salary_range ? 
            `$${apiJob.salary_range.min}k - $${apiJob.salary_range.max}k` : 'Not specified',
          postedDate: apiJob.created_at ? 
            new Date(apiJob.created_at).toISOString().split('T')[0] : '',
          expiryDate: apiJob.expiry_date ? 
            new Date(apiJob.expiry_date).toISOString().split('T')[0] : '',
          applicants: apiJob.applicants_count || 0,
          status: apiJob.status,
          urgency: apiJob.priority,
          description: apiJob.description,
          requirements: apiJob.requirements || [],
          responsibilities: apiJob.responsibilities || [],
          benefits: apiJob.benefits || []
        };
        
        setJob(jobDetails);
      } catch (error) {
        console.error('Error fetching job details:', error);
      } finally {
        setIsLoadingJob(false);
      }
    };
    
    fetchJobDetails();
  }, [params.id]);

  // Function to fetch candidates based on filter
  const fetchCandidates = async (candidateFilter?: string) => {
    if (!job) return;
    
    setIsLoadingCandidates(true);
    setRecommendationError(null);
    
    try {
      // Determine which API endpoint to call based on filter
      const filterToUse = candidateFilter || filter;
      
      // Use recommendation engine for "recommended" tab
      if (filterToUse === 'recommended') {
        // Convert job details to API format for recommendation engine
        // The API expects ALL job fields, not just a subset
        const apiJob: any = {
          id: job.id,
          title: job.title,
          company: job.department,
          description: job.description || "",
          requirements: job.requirements || [],
          preferred_skills: job.benefits || [],
          responsibilities: job.responsibilities || [],
          benefits: job.benefits || [],
          location: job.location || "",
          salary_range: job.salary?.includes('$') 
            ? { 
                min: parseInt(job.salary.match(/\$(\d+)k/)?.[1] || '120'),
                max: parseInt(job.salary.match(/- \$(\d+)k/)?.[1] || '180'),
                currency: 'USD' 
              }
            : { min: 0, max: 0, currency: 'USD' },
          job_type: job.type || "full-time",
          work_arrangement: "hybrid",
          experience_level: "senior",
          priority: job.urgency || "medium",
          status: job.status || "active",
          applicants_count: job.applicants || 0
        };

        // Create recommendation request
        const request: any = {
          job: apiJob,
          top_n: 10,
          include_summary: true,
        };

        console.log('🔍 Fetching recommended candidates from AI engine for job:', apiJob.title);
        
        // Call recommendation API (static method)
        const response = await RecommendationAPIClient.searchCandidates(request);
        
        if (response.candidates && response.candidates.length > 0) {
          const convertedCandidates = response.candidates.map((c: any, index: number) => 
            convertCandidateToUIFormat(c, index)
          );
          setCandidates(convertedCandidates);
          setHasSearchedCandidates(true);
        } else {
          setCandidates([]);
          setHasSearchedCandidates(true);
        }
      } else {
        // Use database API for other tabs (applicants, shortlisted, hired)
        let endpoint = `${apiConfig.endpoints.jobs}/${job.id}/candidates`;
        
        // Add specific endpoint based on filter
        if (filterToUse === 'applicants') {
          endpoint += '/applicants';
        } else if (filterToUse === 'shortlisted') {
          endpoint += '/shortlisted';
        } else if (filterToUse === 'hired') {
          endpoint += '/hired';
        }
        
        // Fetch candidates from the appropriate endpoint
        const response = await axios.get(endpoint, {
          headers: authService.getAuthHeaders()
        });
        
        // Map the response to our UI format
        const fetchedCandidates = response.data.map((candidate: any) => ({
          id: candidate.id,
          score: candidate.score || 0,
          skills: candidate.skills || [],
          experience: candidate.experience_years || 0,
          status: candidate.status,
          location: candidate.location,
          title: candidate.title,
          summary: candidate.summary,
          anonymous_id: candidate.anonymous_id,
          appliedDate: candidate.applied_at || candidate.recommended_at || new Date().toISOString()
        }));
        
        setCandidates(fetchedCandidates);
        setHasSearchedCandidates(true);
      }
    } catch (error: any) {
      console.error('Error fetching candidates:', error);
      
      // If no candidates found, set empty array
      if (error.response?.status === 404) {
        setCandidates([]);
        setHasSearchedCandidates(true);
      } else {
        setRecommendationError(error.response?.data?.detail || error.message || 'Failed to fetch candidates');
        setCandidates([]);
      }
    } finally {
      setIsLoadingCandidates(false);
    }
  };
  
  // Legacy function for compatibility - redirects to new function
  const fetchRecommendedCandidates = async () => {
    await fetchCandidates('recommended');
  };


  // Update URL when filter changes
  const updateFilterInUrl = (newFilter: typeof filter) => {
    const current = new URLSearchParams(searchParams.toString());
    current.set('filter', newFilter);
    if (backTab) {
      current.set('tab', backTab);
    }
    // Use replace to avoid adding to history stack
    router.replace(`/jobs/${params.id}?${current.toString()}`, { scroll: false });
    setFilter(newFilter);
  };

  // useEffect to trigger candidate loading when job or filter changes
  useEffect(() => {
    if (job && (job.status === 'active' || job.status === 'filled' || job.status === 'closed')) {
      console.log('📋 Job Details Page Loading - Job Status:', job.status);
      console.log(`🔥 FETCHING ${filter.toUpperCase()} CANDIDATES FROM DATABASE API!`);
      fetchCandidates(filter);
    }
  }, [job, filter]);

  // Set appropriate filter based on job status (only if no filter in URL)
  useEffect(() => {
    if (job && !initialFilter) {
      let defaultFilter: typeof filter = 'recommended';
      if (job.status === 'closed' || job.status === 'filled') {
        defaultFilter = 'shortlisted'; // Default to shortlisted for closed and filled jobs
      } else if (job.status === 'active') {
        defaultFilter = 'recommended'; // Default to AI recommendations for active jobs
      }
      
      // Update the URL with the default filter
      const current = new URLSearchParams(searchParams.toString());
      current.set('filter', defaultFilter);
      if (backTab) {
        current.set('tab', backTab);
      }
      router.replace(`/jobs/${params.id}?${current.toString()}`, { scroll: false });
      setFilter(defaultFilter);
    }
  }, [job?.status, initialFilter, searchParams, backTab, params.id, router]);

  const handleShortlist = async (candidateId: string) => {
    try {
      // Find the candidate from current list
      const candidate = candidates.find(c => c.id === candidateId);
      if (!candidate) return;
      
      const newStatus = candidate.status === "shortlisted" ? "recommended" : "shortlisted";
      
      // If candidate is from recommendation API, first add them to the job
      if (filter === 'recommended' && candidate.status === 'recommended') {
        // First, add candidate to the job in database
        await axios.post(
          `${apiConfig.endpoints.jobs}/${job?.id}/candidates/add?candidate_id=${candidateId}&status=shortlisted&score=${candidate.score}`,
          {},
          { headers: authService.getAuthHeaders() }
        );
      } else {
        // Update existing candidate status in database
        await axios.post(
          `${apiConfig.endpoints.jobs}/${job?.id}/candidates/${candidateId}/status`,
          { status: newStatus },
          { headers: authService.getAuthHeaders() }
        );
      }
      
      // Update local state
      setCandidates(prev =>
        prev.map(c =>
          c.id === candidateId
            ? { ...c, status: newStatus }
            : c
        )
      );
    } catch (error: any) {
      console.error('Error updating candidate status:', error);
      setRecommendationError(error.response?.data?.detail || 'Failed to update candidate status');
    }
  };

  const handleReject = (candidateId: string) => {
    setCandidates(prev =>
      prev.map(c =>
        c.id === candidateId
          ? { ...c, status: "rejected" }
          : c
      )
    );
  };

  const handleHire = (candidateId: string) => {
    setCandidates(prev =>
      prev.map(c =>
        c.id === candidateId
          ? { ...c, status: "hired" }
          : c
      )
    );
  };

  const handleBulkShortlist = async () => {
    try {
      // Update each selected candidate in the database
      const updatePromises = Array.from(selectedCandidates).map(candidateId => {
        const candidate = candidates.find(c => c.id === candidateId);
        
        // If candidate is from recommendation API, first add them to the job
        if (filter === 'recommended' && candidate?.status === 'recommended') {
          return axios.post(
            `${apiConfig.endpoints.jobs}/${job?.id}/candidates/add?candidate_id=${candidateId}&status=shortlisted&score=${candidate?.score || 0}`,
            {},
            { headers: authService.getAuthHeaders() }
          );
        } else {
          // Update existing candidate status
          return axios.post(
            `${apiConfig.endpoints.jobs}/${job?.id}/candidates/${candidateId}/status`,
            { status: "shortlisted" },
            { headers: authService.getAuthHeaders() }
          );
        }
      });
      
      await Promise.all(updatePromises);
      
      // Update local state
      setCandidates(prev =>
        prev.map(c =>
          selectedCandidates.has(c.id)
            ? { ...c, status: "shortlisted" }
            : c
        )
      );
      setSelectedCandidates(new Set());
    } catch (error: any) {
      console.error('Error bulk shortlisting candidates:', error);
      setRecommendationError(error.response?.data?.detail || 'Failed to shortlist selected candidates');
    }
  };

  // Handle job status changes
  const updateJobStatus = async (newStatus: string) => {
    if (!job) return;
    
    try {
      const salaryRange = job.salary.includes('$') 
        ? { 
            min: parseInt(job.salary.match(/\$(\d+)k/)?.[1] || '120'),
            max: parseInt(job.salary.match(/- \$(\d+)k/)?.[1] || '180'),
            currency: 'USD' 
          }
        : { min: 0, max: 0, currency: 'USD' };

      const updatedJobData = {
        id: job.id,
        title: job.title,
        company: job.department,
        description: job.description,
        requirements: job.requirements,
        preferred_skills: job.benefits, // Map benefits to preferred skills for now
        responsibilities: job.responsibilities,
        benefits: job.benefits,
        location: job.location,
        salary_range: salaryRange,
        job_type: job.type,
        work_arrangement: 'hybrid',
        experience_level: 'senior',
        priority: job.urgency,
        status: newStatus,
        expiry_date: job.expiryDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        applicants_count: job.applicants
      };
      
      await axios.put(
        `${apiConfig.endpoints.jobs}/${job.id}`,
        updatedJobData,
        { headers: authService.getAuthHeaders() }
      );
      
      setJob({ ...job, status: newStatus as any });
      
      // If moved to active, fetch candidates
      if (newStatus === 'active') {
        fetchRecommendedCandidates();
      } else {
        // Clear candidates for non-active jobs (except closed which can show candidates)
        if (newStatus !== 'closed') {
          setCandidates([]);
          setHasSearchedCandidates(false);
        }
      }
    } catch (error) {
      console.error('Error updating job status:', error);
    }
  };

  const toggleCandidateSelection = (candidateId: string) => {
    const newSelection = new Set(selectedCandidates);
    if (newSelection.has(candidateId)) {
      newSelection.delete(candidateId);
    } else {
      newSelection.add(candidateId);
    }
    setSelectedCandidates(newSelection);
  };

  const filteredCandidates = candidates.filter(c => {
    if (!job) return false;
    
    if (job.status === "closed" || job.status === "filled") {
      // For closed and filled jobs, only show hired and shortlisted candidates
      return c.status === filter && (filter === "hired" || filter === "shortlisted");
    } else {
      return c.status === filter;
    }
  });

  const getStatusIcon = (status: Candidate["status"]) => {
    switch (status) {
      case "hired":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case "shortlisted":
        return <Star className="h-4 w-4 text-amber-600" />;
      case "rejected":
        return <XCircle className="h-4 w-4 text-red-600" />;
      case "applicants":
        return <Users className="h-4 w-4 text-blue-600" />;
      default:
        return <Sparkles className="h-4 w-4 text-[#667eea]" />;
    }
  };

  const getStatusBadge = (status: Candidate["status"]) => {
    const styles = {
      hired: "border-green-200 bg-green-50 text-green-700",
      shortlisted: "border-amber-200 bg-amber-50 text-amber-700",
      rejected: "border-red-200 bg-red-50 text-red-700",
      recommended: "border-[#667eea]/20 bg-[#667eea]/10 text-[#667eea]",
      applicants: "border-blue-200 bg-blue-50 text-blue-700",
    };

    return (
      <Badge className={cn("rounded-md px-2 py-0.5 text-xs capitalize", styles[status])}>
        {status}
      </Badge>
    );
  };

  if (isLoadingJob) {
    return (
      <div className="px-8 py-6">
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[#667eea]" />
            <p className="text-sm text-gray-600">Loading job details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="px-8 py-6">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Job not found</p>
            <Button 
              onClick={() => router.push(`/dashboard?tab=${backTab}`)}
              className="mt-4 rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:opacity-90"
            >
              Go Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-8 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-lg hover:bg-gray-100"
            onClick={() => router.push(`/dashboard?tab=${backTab}`)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
            <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
              <span className="flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" />
                {job.department}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {job.location}
              </span>
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                {job.applicants} applicants
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge className={cn(
            "rounded-md px-3 py-1.5 capitalize",
            job.status === "active" ? "border-green-200 bg-green-50 text-green-700" :
            job.status === "draft" ? "border-yellow-200 bg-yellow-50 text-yellow-700" :
            job.status === "paused" ? "border-orange-200 bg-orange-50 text-orange-700" :
            job.status === "filled" ? "border-blue-200 bg-blue-50 text-blue-700" :
            "border-gray-200 bg-gray-50 text-gray-600"
          )}>
            {job.status}
          </Badge>
          
          {/* Status transition buttons */}
          {job.status === "draft" && (
            <>
              <Button 
                onClick={() => router.push(`/jobs/new?edit=${job.id}`)}
                variant="outline"
                className="rounded-lg"
              >
                <FileText className="h-4 w-4 mr-2" />
                Edit Job
              </Button>
              <Button 
                onClick={() => updateJobStatus("active")}
                className="rounded-lg bg-green-600 text-white hover:bg-green-700"
              >
                <Play className="h-4 w-4 mr-2" />
                Activate Job
              </Button>
            </>
          )}
          
          {job.status === "active" && (
            <>
              <Button 
                onClick={() => updateJobStatus("paused")}
                variant="outline"
                className="rounded-lg border-orange-300 text-orange-600 hover:bg-orange-50"
              >
                <Pause className="h-4 w-4 mr-2" />
                Pause Job
              </Button>
              <Button 
                onClick={() => updateJobStatus("filled")}
                variant="outline"
                className="rounded-lg border-blue-300 text-blue-600 hover:bg-blue-50"
              >
                Mark as Filled
              </Button>
              <Button 
                onClick={() => updateJobStatus("closed")}
                variant="outline"
                className="rounded-lg border-gray-300 text-gray-600 hover:bg-gray-50"
              >
                <Archive className="h-4 w-4 mr-2" />
                Close Job
              </Button>
              <Button 
                onClick={() => updateJobStatus("draft")}
                variant="outline"
                className="rounded-lg"
              >
                Move to Draft
              </Button>
            </>
          )}
          
          {job.status === "paused" && (
            <>
              <Button 
                onClick={() => updateJobStatus("active")}
                className="rounded-lg bg-green-600 text-white hover:bg-green-700"
              >
                <Play className="h-4 w-4 mr-2" />
                Resume Job
              </Button>
              <Button 
                onClick={() => updateJobStatus("filled")}
                variant="outline"
                className="rounded-lg border-blue-300 text-blue-600 hover:bg-blue-50"
              >
                Mark as Filled
              </Button>
              <Button 
                onClick={() => updateJobStatus("closed")}
                variant="outline"
                className="rounded-lg border-gray-300 text-gray-600 hover:bg-gray-50"
              >
                <Archive className="h-4 w-4 mr-2" />
                Close Job
              </Button>
              <Button 
                onClick={() => updateJobStatus("draft")}
                variant="outline"
                className="rounded-lg"
              >
                Move to Draft
              </Button>
            </>
          )}
          
          {job.status === "filled" && (
            <Button 
              onClick={() => updateJobStatus("closed")}
              variant="outline"
              className="rounded-lg border-gray-300 text-gray-600 hover:bg-gray-50"
            >
              <Archive className="h-4 w-4 mr-2" />
              Close Job
            </Button>
          )}
          
          {job.status === "closed" && (
            <Button 
              onClick={() => updateJobStatus("active")}
              variant="outline"
              className="rounded-lg border-green-300 text-green-600 hover:bg-green-50"
            >
              <Play className="h-4 w-4 mr-2" />
              Reopen Job
            </Button>
          )}
        </div>
      </div>

      {/* Job Description Card */}
      <Card className="mb-6 border-gray-200 bg-white shadow-sm">
        <CardHeader 
          className="cursor-pointer border-b border-gray-200 bg-gradient-to-r from-[#667eea]/5 to-[#764ba2]/5"
          onClick={() => setIsDescriptionMinimized(!isDescriptionMinimized)}
        >
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <FileText className="h-4 w-4 text-[#667eea]" />
              Job Description
            </CardTitle>
            {isDescriptionMinimized ? (
              <ChevronDown className="h-5 w-5 text-gray-600" />
            ) : (
              <ChevronUp className="h-5 w-5 text-gray-600" />
            )}
          </div>
        </CardHeader>
        
        {!isDescriptionMinimized && (
          <CardContent className="p-6 space-y-6">
            {/* Overview */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Overview</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{job.description}</p>
            </div>

            {/* Key Details */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-lg border border-gray-200 p-3">
                <p className="text-xs text-gray-500 mb-1">Type</p>
                <p className="text-sm font-semibold text-gray-900 capitalize">{job.type.replace("-", " ")}</p>
              </div>
              <div className="rounded-lg border border-gray-200 p-3">
                <p className="text-xs text-gray-500 mb-1">Salary Range</p>
                <p className="text-sm font-semibold text-gray-900">{job.salary}</p>
              </div>
              <div className="rounded-lg border border-gray-200 p-3">
                <p className="text-xs text-gray-500 mb-1">Posted Date</p>
                <p className="text-sm font-semibold text-gray-900">{new Date(job.postedDate).toLocaleDateString()}</p>
              </div>
              <div className="rounded-lg border border-gray-200 p-3">
                <p className="text-xs text-gray-500 mb-1">Expiry Date</p>
                <p className="text-sm font-semibold text-gray-900">{new Date(job.expiryDate).toLocaleDateString()}</p>
              </div>
            </div>

            {/* Requirements */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Requirements</h3>
              <ul className="space-y-1">
                {job.requirements.map((req, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                    <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Responsibilities */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Responsibilities</h3>
              <ul className="space-y-1">
                {job.responsibilities.map((resp, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                    <BriefcaseIcon className="h-4 w-4 text-[#667eea] mt-0.5 flex-shrink-0" />
                    <span>{resp}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Benefits */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Benefits</h3>
              <div className="flex flex-wrap gap-2">
                {job.benefits.map((benefit, index) => (
                  <Badge key={index} variant="secondary" className="rounded-lg px-3 py-1">
                    {benefit}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Candidates Section - Show for active, filled, and closed jobs */}
      {(job.status === "active" || job.status === "filled" || job.status === "closed") && (
      <div>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-semibold text-gray-900">
              Candidates
            </h2>
            
            {/* Loading indicator */}
            {isLoadingCandidates && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Fetching candidates from AI...</span>
              </div>
            )}
            
            {job.status === "active" ? (
              <div className="flex rounded-lg border border-gray-200 bg-white p-1">
                {(["applicants", "recommended", "shortlisted", "hired"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => updateFilterInUrl(f)}
                    className={cn(
                      "px-3 py-1 rounded-md text-sm font-medium capitalize transition-all",
                      filter === f
                        ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white"
                        : "text-gray-600 hover:text-gray-900"
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            ) : (job.status === "closed" || job.status === "filled") ? (
              <div className="flex rounded-lg border border-gray-200 bg-white p-1">
                {(["shortlisted", "hired"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => updateFilterInUrl(f)}
                    className={cn(
                      "px-3 py-1 rounded-md text-sm font-medium capitalize transition-all",
                      filter === f
                        ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white"
                        : "text-gray-600 hover:text-gray-900"
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex rounded-lg border border-gray-200 bg-white p-1">
                <button
                  onClick={() => setExpiredFilter("all")}
                  className={cn(
                    "px-3 py-1 rounded-md text-sm font-medium transition-all",
                    expiredFilter === "all"
                      ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white"
                      : "text-gray-600 hover:text-gray-900"
                  )}
                >
                  All ({candidates.length})
                </button>
                <button
                  onClick={() => setExpiredFilter("hired")}
                  className={cn(
                    "px-3 py-1 rounded-md text-sm font-medium transition-all",
                    expiredFilter === "hired"
                      ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white"
                      : "text-gray-600 hover:text-gray-900"
                  )}
                >
                  Hired ({candidates.filter(c => c.status === "hired").length})
                </button>
                <button
                  onClick={() => setExpiredFilter("shortlisted")}
                  className={cn(
                    "px-3 py-1 rounded-md text-sm font-medium transition-all",
                    expiredFilter === "shortlisted"
                      ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white"
                      : "text-gray-600 hover:text-gray-900"
                  )}
                >
                  Shortlisted ({candidates.filter(c => c.status === "shortlisted").length})
                </button>
              </div>
            )}
          </div>
          
          {job.status === "active" && selectedCandidates.size > 0 && (
            <Button 
              onClick={handleBulkShortlist}
              className="rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:opacity-90"
            >
              Shortlist Selected ({selectedCandidates.size})
            </Button>
          )}
        </div>

        {/* Error message */}
        {recommendationError && (
          <Card className="border-red-200 bg-red-50 mb-4">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-red-700">
                <AlertCircle className="h-5 w-5" />
                <div>
                  <p className="font-medium">Recommendation Service Error</p>
                  <p className="text-sm text-red-600">{recommendationError}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchRecommendedCandidates}
                    className="mt-2 border-red-200 text-red-600 hover:bg-red-100"
                  >
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Try Again
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Loading skeleton */}
        {isLoadingCandidates && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, index) => (
              <Card key={index} className="border-gray-200 bg-white shadow-sm">
                <CardContent className="p-5">
                  <div className="animate-pulse">
                    <div className="flex items-center justify-between mb-4">
                      <div className="h-4 bg-gray-200 rounded w-24"></div>
                      <div className="h-6 bg-gray-200 rounded w-20"></div>
                    </div>
                    <div className="mb-4">
                      <div className="h-4 bg-gray-200 rounded w-20 mb-2"></div>
                      <div className="h-2 bg-gray-200 rounded w-full"></div>
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="h-3 bg-gray-200 rounded w-32"></div>
                      <div className="h-3 bg-gray-200 rounded w-28"></div>
                    </div>
                    <div className="flex gap-1 mb-4">
                      <div className="h-6 bg-gray-200 rounded w-16"></div>
                      <div className="h-6 bg-gray-200 rounded w-20"></div>
                      <div className="h-6 bg-gray-200 rounded w-14"></div>
                    </div>
                    <div className="flex gap-2">
                      <div className="h-8 bg-gray-200 rounded flex-1"></div>
                      <div className="h-8 bg-gray-200 rounded flex-1"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Candidates Grid */}
        {!isLoadingCandidates && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCandidates.map((candidate) => (
            <Card 
              key={candidate.id} 
              className={cn(
                "border-gray-200 bg-white shadow-sm hover:shadow-md transition-all",
                selectedCandidates.has(candidate.id) && "ring-2 ring-[#667eea]"
              )}
            >
              <CardContent className="p-5">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {job.status === "active" && candidate.status !== "hired" && (
                      <input
                        type="checkbox"
                        checked={selectedCandidates.has(candidate.id)}
                        onChange={() => toggleCandidateSelection(candidate.id)}
                        className="rounded border-gray-300 text-[#667eea] focus:ring-[#667eea]"
                      />
                    )}
                    <div>
                      <p className="font-semibold text-gray-900">{candidate.id}</p>
                      <p className="text-xs text-gray-500">
                        {candidate.status === "recommended" ? "Recommended" : "Applied"} {
                          candidate.appliedDate 
                            ? new Date(candidate.appliedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                            : "Recently"
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(candidate.status)}
                    {getStatusBadge(candidate.status)}
                  </div>
                </div>

                {/* Match Score */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-gray-600">Match Score</span>
                    <span className="text-lg font-bold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">
                      {candidate.score}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-200">
                    <div 
                      className="h-full rounded-full bg-gradient-to-r from-[#667eea] to-[#764ba2]"
                      style={{ width: `${candidate.score}%` }}
                    />
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Award className="h-3.5 w-3.5" />
                    <span>{candidate.experience} years experience</span>
                  </div>
                  {candidate.assessmentScore && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <FileText className="h-3.5 w-3.5" />
                      <span>Assessment: {candidate.assessmentScore}%</span>
                    </div>
                  )}
                </div>

                {/* Skills */}
                <div className="mb-4">
                  <p className="text-xs text-gray-500 mb-2">Top Skills</p>
                  <div className="flex flex-wrap gap-1">
                    {candidate.skills.slice(0, 3).map((skill, index) => (
                      <Badge 
                        key={index} 
                        variant="secondary" 
                        className="rounded-md px-2 py-0.5 text-xs"
                      >
                        {skill}
                      </Badge>
                    ))}
                    {candidate.skills.length > 3 && (
                      <Badge 
                        variant="secondary" 
                        className="rounded-md px-2 py-0.5 text-xs"
                      >
                        +{candidate.skills.length - 3}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Actions */}
                {job.status === "active" && candidate.status !== "hired" && (
                  <div className="flex gap-2">
                    {candidate.status !== "shortlisted" && (
                      <Button
                        size="sm"
                        onClick={() => handleShortlist(candidate.id)}
                        className="flex-1 rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:opacity-90"
                      >
                        <UserCheck className="h-3.5 w-3.5 mr-1" />
                        Shortlist
                      </Button>
                    )}
                    {candidate.status === "shortlisted" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => router.push(`/candidates/${candidate.id}?job=${job.id}&filter=${filter}&tab=${backTab}`)}
                          className="flex-1 rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:opacity-90"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Show Details
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleShortlist(candidate.id)}
                          className="flex-1 rounded-lg"
                        >
                          Unshortlist
                        </Button>
                      </>
                    )}
                    {candidate.status !== "rejected" && candidate.status !== "shortlisted" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReject(candidate.id)}
                        className="flex-1 rounded-lg border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <UserX className="h-3.5 w-3.5 mr-1" />
                        Reject
                      </Button>
                    )}
                  </div>
                )}
                
                {candidate.status === "hired" && (
                  <div className="text-center">
                    <Badge className="w-full justify-center rounded-lg border-green-200 bg-green-50 text-green-700 py-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      Hired Candidate
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoadingCandidates && filteredCandidates.length === 0 && !recommendationError && (
          <Card className="border-gray-200 bg-gray-50">
            <CardContent className="p-12 text-center">
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {hasSearchedCandidates 
                  ? "No candidates found for the selected filter." 
                  : "Click refresh to search for candidates."}
              </p>
              {!hasSearchedCandidates && job.status === "active" && (
                <Button 
                  onClick={fetchRecommendedCandidates}
                  className="mt-4 rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:opacity-90"
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  Find Candidates
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
      )}
    </div>
  );
}
