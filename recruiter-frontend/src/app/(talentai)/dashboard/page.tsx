"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  Plus,
  Download,
  Briefcase,
  Clock,
  CheckCircle,
  Loader2,
  Building2,
  TrendingUp,
} from "lucide-react";
import JobCard, { Job } from "../_components/recruiter/JobCard";
import { cn } from "@/lib/utils";
import axios from "axios";
import { authService, type Recruiter } from "@/services/auth-api";
import { companyService, type Company } from "@/services/company-api";
import { apiConfig } from "@/config/api";
import Link from "next/link";

export default function RecruiterDashboard() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as "draft" | "active" | "paused" | "filled" | "closed") || "active";
  const [jobTab, setJobTab] = useState<"draft" | "active" | "paused" | "filled" | "closed">(initialTab);
  const [draftJobs, setDraftJobs] = useState<Job[]>([]);
  const [activeJobs, setActiveJobs] = useState<Job[]>([]);
  const [pausedJobs, setPausedJobs] = useState<Job[]>([]);
  const [filledJobs, setFilledJobs] = useState<Job[]>([]);
  const [closedJobs, setClosedJobs] = useState<Job[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [user, setUser] = useState<Recruiter | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [companyStats, setCompanyStats] = useState<any>(null);

  // Load user and company data
  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const currentUser = await authService.getCurrentProfile();
      setUser(currentUser);
      
      if (currentUser.company_id) {
        const [companyData, stats] = await Promise.all([
          companyService.getCompany(currentUser.company_id),
          companyService.getCompanyStats(currentUser.company_id)
        ]);
        setCompany(companyData);
        setCompanyStats(stats);
      }
    } catch (error) {
      console.error("Failed to load user data:", error);
    }
  };

  // Fetch jobs from API
  useEffect(() => {
    const fetchJobs = async () => {
      setIsLoadingJobs(true);
      try {
        const response = await axios.get(apiConfig.endpoints.jobs, {
          headers: authService.getAuthHeaders()
        });
        const allJobs = response.data;
        
        // Map API jobs to UI format and separate by status
        const formattedJobs = allJobs.map((job: any) => ({
          id: job.id,
          title: job.title,
          department: job.company, // Using company as department
          location: job.location,
          type: job.job_type || "full-time",
          salary: job.salary_range ? `$${job.salary_range.min}k - $${job.salary_range.max}k` : "",
          postedDate: job.created_at ? new Date(job.created_at).toISOString().split('T')[0] : "",
          expiryDate: job.expiry_date ? new Date(job.expiry_date).toISOString().split('T')[0] : "",
          applicants: job.applicants_count,
          status: job.status,
          urgency: job.priority,
        }));

        // Separate jobs by status
        const draft = formattedJobs.filter((job: Job) => job.status === "draft");
        const active = formattedJobs.filter((job: Job) => job.status === "active");
        const paused = formattedJobs.filter((job: Job) => job.status === "paused");
        const filled = formattedJobs.filter((job: Job) => job.status === "filled");
        const closed = formattedJobs.filter((job: Job) => job.status === "closed");
        
        setDraftJobs(draft);
        setActiveJobs(active);
        setPausedJobs(paused);
        setFilledJobs(filled);
        setClosedJobs(closed);
      } catch (error) {
        console.error('Error fetching jobs:', error);
        // Fallback to empty arrays if API fails
        setDraftJobs([]);
        setActiveJobs([]);
        setPausedJobs([]);
        setFilledJobs([]);
        setClosedJobs([]);
      } finally {
        setIsLoadingJobs(false);
      }
    };

    fetchJobs();
  }, []);


  const displayJobs = jobTab === "draft" ? draftJobs : 
                     jobTab === "active" ? activeJobs : 
                     jobTab === "paused" ? pausedJobs :
                     jobTab === "filled" ? filledJobs : 
                     closedJobs;

  return (
    <div className="px-8 py-6">
      {/* Header */}
      <div className="mb-6">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">
            {company?.display_name || "Recruiter"} Dashboard
          </h1>
          <p className="mt-1 text-gray-600">
            Welcome back, {user?.first_name}! Manage your hiring pipeline with AI-powered insights
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-gray-200 bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Jobs</p>
                <p className="text-2xl font-bold text-gray-900">{activeJobs.length}</p>
              </div>
              <div className="rounded-xl bg-gradient-to-br from-[#667eea]/10 to-[#764ba2]/10 p-3">
                <Briefcase className="h-6 w-6 text-[#667eea]" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Applications</p>
                <p className="text-2xl font-bold text-gray-900">
                  {activeJobs.reduce((sum, job) => sum + job.applicants, 0)}
                </p>
              </div>
              <div className="rounded-xl bg-gradient-to-br from-emerald-500/10 to-emerald-600/10 p-3">
                <Users className="h-6 w-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Team Members</p>
                <p className="text-2xl font-bold text-gray-900">{companyStats?.total_recruiters || 0}</p>
              </div>
              <div className="rounded-xl bg-gradient-to-br from-amber-500/10 to-amber-600/10 p-3">
                <Users className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200 bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Hires</p>
                <p className="text-2xl font-bold text-gray-900">{user?.total_hires || 0}</p>
              </div>
              <div className="rounded-xl bg-gradient-to-br from-green-500/10 to-green-600/10 p-3">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Jobs Section */}
      <div className="mb-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-semibold text-gray-900">Job Postings</h2>
            
            {/* Tab Buttons */}
            <div className="flex rounded-lg border border-gray-200 bg-white p-1">
              <button
                onClick={() => setJobTab("draft")}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                  jobTab === "draft"
                    ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                Draft ({draftJobs.length})
              </button>
              <button
                onClick={() => setJobTab("active")}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                  jobTab === "active"
                    ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                Active ({activeJobs.length})
              </button>
              <button
                onClick={() => setJobTab("paused")}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                  jobTab === "paused"
                    ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                Paused ({pausedJobs.length})
              </button>
              <button
                onClick={() => setJobTab("filled")}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                  jobTab === "filled"
                    ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                Filled ({filledJobs.length})
              </button>
              <button
                onClick={() => setJobTab("closed")}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                  jobTab === "closed"
                    ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                Closed ({closedJobs.length})
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              onClick={() => window.location.href = '/jobs/new'}
              className="rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:opacity-90 transition-opacity"
            >
              <Plus className="mr-2 h-4 w-4" />
              Post New Job
            </Button>
            <Button variant="outline" className="rounded-lg border-gray-300 hover:bg-gray-50">
              <Download className="mr-2 h-4 w-4" />
              Export Data
            </Button>
          </div>
        </div>

        {/* Jobs Grid */}
        {isLoadingJobs ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-[#667eea]" />
              <p className="text-sm text-gray-600">Loading jobs from database...</p>
            </div>
          </div>
        ) : displayJobs.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No {jobTab} jobs found</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
            {displayJobs.map((job) => (
              <JobCard key={job.id} job={job} currentTab={jobTab} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}