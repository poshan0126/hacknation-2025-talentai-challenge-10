"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Calendar,
  Award,
  Code,
  Globe,
  Github,
  Linkedin,
  FileText,
  Clock,
  CheckCircle2,
  Video,
  ClipboardList,
  Send,
  User,
  Building,
  GraduationCap,
  Loader2,
  Star,
  TrendingUp,
  BookOpen,
  Target,
} from "lucide-react";
import axios from "axios";
import { authService } from "@/services/auth-api";
import { apiConfig } from "@/config/api";
import { cn } from "@/lib/utils";

interface CandidateProfile {
  user_id: string;
  display_name: string;
  email: string;
  phone?: string;
  location?: string;
  title?: string;
  summary?: string;
  skills?: {
    technical?: string[];
    programming?: string[];
    general?: string[];
  };
  experience?: {
    company: string;
    position: string;
    duration: string;
    description?: string;
    start_date?: string;
    end_date?: string;
  }[];
  education?: {
    institution: string;
    degree: string;
    field?: string;
    graduation_year?: string;
    gpa?: string;
  }[];
  projects?: {
    name: string;
    description: string;
    technologies?: string[];
    url?: string;
    github_url?: string;
  }[];
  certifications?: {
    name: string;
    issuer: string;
    date?: string;
  }[];
  achievements?: string[];
  languages?: string[];
  statistics?: {
    challenges_completed?: number;
    average_score?: number;
    total_bugs_found?: number;
    success_rate?: number;
  };
  social_links?: {
    linkedin?: string;
    github?: string;
    portfolio?: string;
  };
}

export default function CandidateDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const candidateId = params.id as string;
  const jobId = searchParams.get('job');
  const filter = searchParams.get('filter');
  const tab = searchParams.get('tab');
  const [candidate, setCandidate] = useState<CandidateProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Interview scheduling state
  const [interviewDetails, setInterviewDetails] = useState({
    date: "",
    time: "",
    type: "video",
    notes: ""
  });
  
  // Challenge assignment state
  const [challengeDetails, setChallengeDetails] = useState({
    type: "coding",
    deadline: "",
    description: ""
  });

  useEffect(() => {
    if (candidateId) {
      fetchCandidateDetails();
    }
  }, [candidateId]);

  const fetchCandidateDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log("Fetching candidate details for ID:", candidateId);
      console.log("User Profile URL:", apiConfig.endpoints.candidateBackend.userProfile(candidateId));
      console.log("Resume Profile URL:", apiConfig.endpoints.candidateBackend.resumeProfile(candidateId));
      
      // Fetch user profile from candidate backend (required)
      const profileResponse = await axios.get(
        apiConfig.endpoints.candidateBackend.userProfile(candidateId)
      );
      
      const userProfile = profileResponse.data;
      console.log("User profile fetched:", userProfile);
      
      // Try to fetch resume data (optional - may not exist)
      let resumeData = null;
      try {
        const resumeResponse = await axios.get(
          apiConfig.endpoints.candidateBackend.resumeProfile(candidateId)
        );
        resumeData = resumeResponse.data;
        console.log("Resume data fetched:", resumeData);
      } catch (resumeError: any) {
        console.log("No resume data available for this candidate");
      }
      
      // Build the candidate profile from REAL API data only
      const candidateProfile: CandidateProfile = {
        user_id: userProfile.user_id,
        display_name: userProfile.display_name,
        email: userProfile.email,
        phone: resumeData?.data?.phone,
        location: resumeData?.data?.location,
        title: resumeData?.data?.professional_title,
        summary: resumeData?.data?.summary,
        skills: resumeData?.data?.skills ? {
          technical: Array.isArray(resumeData.data.skills) ? 
            resumeData.data.skills.filter((s: string) => 
              ['Software', 'Development', 'Debug', 'Test', 'DevOps', 'Cloud', 'API', 'Database'].some(t => s.includes(t))
            ) : [],
          programming: Array.isArray(resumeData.data.skills) ? 
            resumeData.data.skills.filter((s: string) => 
              ['Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C#', 'Go', 'Rust', 'React', 'Angular', 'Vue', 'Node', 'PHP', 'Ruby', 'Swift'].some(t => s.includes(t))
            ) : [],
          general: Array.isArray(resumeData.data.skills) ? 
            resumeData.data.skills.filter((s: string) => 
              !['Software', 'Development', 'Debug', 'Test', 'DevOps', 'Cloud', 'API', 'Database', 'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C#', 'Go', 'Rust', 'React', 'Angular', 'Vue', 'Node', 'PHP', 'Ruby', 'Swift'].some(t => s.includes(t))
            ) : []
        } : undefined,
        experience: resumeData?.data?.experience || [],
        education: resumeData?.data?.education || [],
        projects: [],
        statistics: {
          challenges_completed: userProfile.statistics?.challenges_completed || 0,
          average_score: userProfile.statistics?.average_score || 0,
          total_bugs_found: userProfile.statistics?.total_bugs_found || 0,
          success_rate: userProfile.statistics?.average_score || 0
        }
      };
      
      console.log("Setting candidate profile:", candidateProfile);
      setCandidate(candidateProfile);
      
    } catch (err: any) {
      console.error("Error fetching candidate details:", err);
      setError(`Failed to load candidate details: ${err.response?.data?.detail || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleInterview = async () => {
    try {
      // TODO: Implement interview scheduling API call
      console.log("Scheduling interview:", interviewDetails);
      alert("Interview scheduled successfully!");
    } catch (error) {
      console.error("Error scheduling interview:", error);
    }
  };

  const handleAssignChallenge = async () => {
    try {
      // TODO: Implement challenge assignment API call
      console.log("Assigning challenge:", challengeDetails);
      alert("Challenge assigned successfully!");
    } catch (error) {
      console.error("Error assigning challenge:", error);
    }
  };

  if (loading) {
    return (
      <div className="px-8 py-6">
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[#667eea]" />
            <p className="text-sm text-gray-600">Loading candidate details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-8 py-6">
        <div className="flex flex-col items-center justify-center py-12">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => router.back()} variant="outline">
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="px-8 py-6">
        <div className="flex flex-col items-center justify-center py-12">
          <p className="text-gray-600 mb-4">Candidate not found</p>
          <Button onClick={() => router.back()} variant="outline">
            Go Back
          </Button>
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
            onClick={() => {
              if (jobId) {
                const params = new URLSearchParams();
                if (filter) params.set('filter', filter);
                if (tab) params.set('tab', tab);
                router.push(`/jobs/${jobId}?${params.toString()}`);
              } else {
                router.back();
              }
            }}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Candidate Details</h1>
            <p className="text-sm text-gray-600">Complete profile and information</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            className="bg-green-600 text-white hover:bg-green-700"
            onClick={() => {
              // TODO: Implement hire functionality
              alert("Hiring candidate...");
            }}
          >
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Hire Candidate
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Profile Overview */}
        <div className="lg:col-span-1 space-y-6">
          {/* Basic Info Card */}
          <Card className="border-gray-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-[#667eea]" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <div className="h-20 w-20 rounded-full bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center text-white mx-auto mb-4">
                  <User className="h-10 w-10" />
                </div>
                <h3 className="text-xl font-semibold">{candidate.display_name}</h3>
                <p className="text-sm text-gray-600">{candidate.title || "Software Developer"}</p>
              </div>
              
              <div className="space-y-3">
                {candidate.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">{candidate.email}</span>
                  </div>
                )}
                {candidate.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">{candidate.phone}</span>
                  </div>
                )}
                {candidate.location && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">{candidate.location}</span>
                  </div>
                )}
              </div>

              {/* Social Links */}
              {candidate.social_links && (
                <div className="pt-4 border-t border-gray-200">
                  <p className="text-sm font-semibold text-gray-900 mb-3">Social Links</p>
                  <div className="flex gap-2">
                    {candidate.social_links.linkedin && (
                      <a
                        href={candidate.social_links.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                      >
                        <Linkedin className="h-4 w-4 text-gray-600" />
                      </a>
                    )}
                    {candidate.social_links.github && (
                      <a
                        href={candidate.social_links.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                      >
                        <Github className="h-4 w-4 text-gray-600" />
                      </a>
                    )}
                    {candidate.social_links.portfolio && (
                      <a
                        href={candidate.social_links.portfolio}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                      >
                        <Globe className="h-4 w-4 text-gray-600" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Statistics Card */}
          {candidate.statistics && (
            <Card className="border-gray-200 bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-[#667eea]" />
                  Performance Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {candidate.statistics.challenges_completed !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Challenges Completed</span>
                      <span className="font-semibold">{candidate.statistics.challenges_completed}</span>
                    </div>
                  )}
                  {candidate.statistics.average_score !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Average Score</span>
                      <span className="font-semibold">{candidate.statistics.average_score}%</span>
                    </div>
                  )}
                  {candidate.statistics.total_bugs_found !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Bugs Found</span>
                      <span className="font-semibold">{candidate.statistics.total_bugs_found}</span>
                    </div>
                  )}
                  {candidate.statistics.success_rate !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Success Rate</span>
                      <span className="font-semibold text-green-600">{candidate.statistics.success_rate}%</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Middle Column - Experience & Education */}
        <div className="lg:col-span-2 space-y-6">
          {/* Summary */}
          {candidate.summary && (
            <Card className="border-gray-200 bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-[#667eea]" />
                  Professional Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed">{candidate.summary}</p>
              </CardContent>
            </Card>
          )}

          {/* Skills */}
          {candidate.skills && (
            <Card className="border-gray-200 bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code className="h-5 w-5 text-[#667eea]" />
                  Skills
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {candidate.skills.technical && candidate.skills.technical.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-gray-900 mb-2">Technical Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {candidate.skills.technical.map((skill, index) => (
                        <Badge key={index} variant="secondary" className="rounded-lg">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {candidate.skills.programming && candidate.skills.programming.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-gray-900 mb-2">Programming Languages</p>
                    <div className="flex flex-wrap gap-2">
                      {candidate.skills.programming.map((skill, index) => (
                        <Badge key={index} className="rounded-lg bg-[#667eea]/10 text-[#667eea] border-[#667eea]/20">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {candidate.skills.general && candidate.skills.general.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-gray-900 mb-2">General Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {candidate.skills.general.map((skill, index) => (
                        <Badge key={index} variant="outline" className="rounded-lg">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Experience */}
          {candidate.experience && candidate.experience.length > 0 && (
            <Card className="border-gray-200 bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-[#667eea]" />
                  Work Experience
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {candidate.experience.map((exp, index) => (
                    <div key={index} className="relative pl-6 pb-4 border-l-2 border-gray-200 last:border-0">
                      <div className="absolute -left-2 top-0 h-4 w-4 rounded-full bg-[#667eea] border-2 border-white" />
                      <div>
                        <h4 className="font-semibold text-gray-900">{exp.position}</h4>
                        <p className="text-sm text-gray-600 flex items-center gap-2 mt-1">
                          <Building className="h-3.5 w-3.5" />
                          {exp.company}
                        </p>
                        <p className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {exp.duration}
                        </p>
                        {exp.description && (
                          <p className="text-sm text-gray-700 mt-2">{exp.description}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Education */}
          {candidate.education && candidate.education.length > 0 && (
            <Card className="border-gray-200 bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-[#667eea]" />
                  Education
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {candidate.education.map((edu, index) => (
                    <div key={index} className="flex items-start gap-4">
                      <div className="h-10 w-10 rounded-lg bg-[#667eea]/10 flex items-center justify-center flex-shrink-0">
                        <GraduationCap className="h-5 w-5 text-[#667eea]" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{edu.degree}</h4>
                        {edu.field && <p className="text-sm text-gray-600">{edu.field}</p>}
                        <p className="text-sm text-gray-600">{edu.institution}</p>
                        <div className="flex items-center gap-4 mt-1">
                          {edu.graduation_year && (
                            <span className="text-sm text-gray-500">Graduated: {edu.graduation_year}</span>
                          )}
                          {edu.gpa && (
                            <span className="text-sm text-gray-500">GPA: {edu.gpa}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Projects */}
          {candidate.projects && candidate.projects.length > 0 && (
            <Card className="border-gray-200 bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-[#667eea]" />
                  Projects
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {candidate.projects.map((project, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">{project.name}</h4>
                        <div className="flex gap-2">
                          {project.github_url && (
                            <a
                              href={project.github_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-gray-600 hover:text-[#667eea]"
                            >
                              <Github className="h-4 w-4" />
                            </a>
                          )}
                          {project.url && (
                            <a
                              href={project.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-gray-600 hover:text-[#667eea]"
                            >
                              <Globe className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-gray-700 mb-2">{project.description}</p>
                      {project.technologies && project.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {project.technologies.map((tech, techIndex) => (
                            <Badge key={techIndex} variant="outline" className="text-xs">
                              {tech}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions - Interview & Challenge */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Schedule Interview */}
            <Card className="border-gray-200 bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Video className="h-5 w-5 text-[#667eea]" />
                  Schedule Interview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="interview-date">Date</Label>
                  <Input
                    id="interview-date"
                    type="date"
                    value={interviewDetails.date}
                    onChange={(e) => setInterviewDetails({...interviewDetails, date: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="interview-time">Time</Label>
                  <Input
                    id="interview-time"
                    type="time"
                    value={interviewDetails.time}
                    onChange={(e) => setInterviewDetails({...interviewDetails, time: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="interview-type">Interview Type</Label>
                  <Select 
                    value={interviewDetails.type} 
                    onValueChange={(value) => setInterviewDetails({...interviewDetails, type: value})}
                  >
                    <SelectTrigger id="interview-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="video">Video Call</SelectItem>
                      <SelectItem value="phone">Phone Call</SelectItem>
                      <SelectItem value="onsite">On-site</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="interview-notes">Notes</Label>
                  <Textarea
                    id="interview-notes"
                    placeholder="Add interview details, meeting link, etc."
                    value={interviewDetails.notes}
                    onChange={(e) => setInterviewDetails({...interviewDetails, notes: e.target.value})}
                  />
                </div>
                <Button 
                  onClick={handleScheduleInterview}
                  className="w-full bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:opacity-90"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Send Interview Invitation
                </Button>
              </CardContent>
            </Card>

            {/* Assign Challenge */}
            <Card className="border-gray-200 bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-[#667eea]" />
                  Assign Challenge
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="challenge-type">Challenge Type</Label>
                  <Select 
                    value={challengeDetails.type} 
                    onValueChange={(value) => setChallengeDetails({...challengeDetails, type: value})}
                  >
                    <SelectTrigger id="challenge-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="coding">Coding Challenge</SelectItem>
                      <SelectItem value="design">Design Task</SelectItem>
                      <SelectItem value="case-study">Case Study</SelectItem>
                      <SelectItem value="presentation">Presentation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="challenge-deadline">Deadline</Label>
                  <Input
                    id="challenge-deadline"
                    type="datetime-local"
                    value={challengeDetails.deadline}
                    onChange={(e) => setChallengeDetails({...challengeDetails, deadline: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="challenge-description">Challenge Description</Label>
                  <Textarea
                    id="challenge-description"
                    placeholder="Describe the challenge requirements..."
                    rows={4}
                    value={challengeDetails.description}
                    onChange={(e) => setChallengeDetails({...challengeDetails, description: e.target.value})}
                  />
                </div>
                <Button 
                  onClick={handleAssignChallenge}
                  className="w-full bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:opacity-90"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Send Challenge
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}