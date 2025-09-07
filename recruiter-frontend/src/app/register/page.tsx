"use client";

import "../login/login.css";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Loader2, 
  Building2, 
  User, 
  Mail, 
  Lock, 
  Globe, 
  MapPin,
  Calendar,
  Users,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles
} from "lucide-react";
import Link from "next/link";
import { companyService } from "@/services/company-api";
import { authService } from "@/services/auth-api";

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Company data
  const [companyData, setCompanyData] = useState({
    name: "",
    display_name: "",
    description: "",
    website: "",
    logo_url: "",
    industry: "technology",
    company_size: "startup" as "startup" | "small" | "medium" | "large" | "enterprise",
    founded_year: new Date().getFullYear(),
    headquarters_location: "",
    linkedin_url: "",
    twitter_url: "",
    github_url: "",
  });

  // Admin data
  const [adminData, setAdminData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    first_name: "",
    last_name: "",
    phone: "",
    job_title: "CEO",
  });

  const validateStep1 = () => {
    if (!companyData.display_name || !companyData.description || !companyData.website || !companyData.headquarters_location || !companyData.logo_url || !companyData.linkedin_url) {
      setError("Please fill in all required fields");
      return false;
    }
    if (companyData.name.includes(" ")) {
      setError("Company name should not contain spaces (use underscore or hyphen)");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!adminData.email || !adminData.password || !adminData.confirmPassword || !adminData.first_name || !adminData.last_name || !adminData.job_title || !adminData.phone) {
      setError("Please fill in all required fields");
      return false;
    }
    if (adminData.password !== adminData.confirmPassword) {
      setError("Passwords do not match");
      return false;
    }
    if (adminData.password.length < 8) {
      setError("Password must be at least 8 characters");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    setError(null);
    if (step === 1 && validateStep1()) {
      setStep(2);
    }
  };

  const handleBack = () => {
    setError(null);
    setStep(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateStep2()) {
      return;
    }

    setError(null);
    setLoading(true);

    try {
      // Use the new company registration endpoint that handles both company and admin creation
      const registrationData = {
        company: {
          name: companyData.name,
          display_name: companyData.display_name,
          description: companyData.description,
          website: companyData.website,
          logo_url: companyData.logo_url,
          industry: companyData.industry,
          company_size: companyData.company_size,
          founded_year: companyData.founded_year,
          headquarters_location: companyData.headquarters_location,
          locations: [companyData.headquarters_location].filter(Boolean),
          linkedin_url: companyData.linkedin_url,
          twitter_url: companyData.twitter_url || undefined,
          github_url: companyData.github_url || undefined,
          culture_values: [],
          benefits: [],
          tech_stack: [],
          is_verified: false,
          is_active: true,
          subscription_tier: "free",
        },
        admin: {
          email: adminData.email,
          password: adminData.password,
          first_name: adminData.first_name,
          last_name: adminData.last_name,
          phone: adminData.phone,
          job_title: adminData.job_title,
          bio: `${adminData.job_title} at ${companyData.display_name}`,
          specializations: [],
        }
      };

      // Register company with admin user
      const response = await fetch('http://localhost:8002/api/company-registration/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Registration failed');
      }

      const result = await response.json();
      console.log('Registration successful:', result);

      // Step 2: Login automatically
      await authService.login({
        email: adminData.email,
        password: adminData.password,
      });

      // Redirect to dashboard
      router.push("/dashboard");
    } catch (err: any) {
      console.error("Registration error:", err);
      let errorMessage = "Failed to create company and admin account";
      
      if (err.response?.data?.detail) {
        if (Array.isArray(err.response.data.detail)) {
          // Handle validation errors array
          errorMessage = err.response.data.detail.map((e: any) => e.msg || e.message || JSON.stringify(e)).join(", ");
        } else if (typeof err.response.data.detail === 'string') {
          errorMessage = err.response.data.detail;
        } else {
          errorMessage = JSON.stringify(err.response.data.detail);
        }
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50 flex items-center justify-center p-4">
      {/* Background Pattern */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-4 -right-4 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob"></div>
        <div className="absolute -bottom-8 -left-4 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      <div className="w-full max-w-2xl relative z-10">
        {/* Logo/Brand */}
        <div className="mb-8 flex items-center justify-center">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#667eea] to-[#764ba2] rounded-2xl shadow-2xl shadow-purple-500/25 transform hover:scale-105 transition-transform">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">
                TalentAI for Business
              </h1>
              <p className="text-gray-600 text-sm">Create your company account</p>
            </div>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center space-x-4">
            <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
              step >= 1 ? 'bg-[#667eea] text-white' : 'bg-gray-200 text-gray-500'
            }`}>
              1
            </div>
            <div className={`w-24 h-1 ${step >= 2 ? 'bg-[#667eea]' : 'bg-gray-200'}`} />
            <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
              step >= 2 ? 'bg-[#667eea] text-white' : 'bg-gray-200 text-gray-500'
            }`}>
              2
            </div>
          </div>
        </div>

        {/* Registration Card */}
        <Card className="border-0 shadow-2xl backdrop-blur-sm bg-white/90">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl font-bold text-center text-gray-800">
              {step === 1 ? "Company Information" : "Create Admin Account"}
            </CardTitle>
            <CardDescription className="text-center text-gray-600">
              {step === 1 
                ? "Tell us about your company" 
                : "Set up your administrator account"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              {step === 1 ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="display_name">Company Name *</Label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="display_name"
                        placeholder="My Company Inc."
                        value={companyData.display_name}
                        onChange={(e) => {
                          // Auto-generate the internal name from display name
                          const displayName = e.target.value;
                          const internalName = displayName.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
                          setCompanyData({
                            ...companyData, 
                            display_name: displayName,
                            name: internalName
                          });
                        }}
                        className="pl-10"
                        disabled={loading}
                        required
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description *</Label>
                    <Textarea
                      id="description"
                      placeholder="What does your company do?"
                      value={companyData.description}
                      onChange={(e) => setCompanyData({...companyData, description: e.target.value})}
                      disabled={loading}
                      rows={3}
                      autoComplete="off"
                      className=""
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="logo_url">Company Logo URL *</Label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="logo_url"
                        type="url"
                        placeholder="https://company.com/logo.png"
                        value={companyData.logo_url}
                        onChange={(e) => setCompanyData({...companyData, logo_url: e.target.value})}
                        disabled={loading}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="industry">Industry *</Label>
                      <Select
                        value={companyData.industry}
                        onValueChange={(value) => setCompanyData({...companyData, industry: value})}
                        disabled={loading}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="technology">Technology</SelectItem>
                          <SelectItem value="finance">Finance</SelectItem>
                          <SelectItem value="healthcare">Healthcare</SelectItem>
                          <SelectItem value="retail">Retail</SelectItem>
                          <SelectItem value="education">Education</SelectItem>
                          <SelectItem value="manufacturing">Manufacturing</SelectItem>
                          <SelectItem value="consulting">Consulting</SelectItem>
                          <SelectItem value="media">Media</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="company_size">Company Size *</Label>
                      <Select
                        value={companyData.company_size}
                        onValueChange={(value) => setCompanyData({...companyData, company_size: value as typeof companyData.company_size})}
                        disabled={loading}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="startup">Startup (1-50)</SelectItem>
                          <SelectItem value="small">Small (51-200)</SelectItem>
                          <SelectItem value="medium">Medium (201-1000)</SelectItem>
                          <SelectItem value="large">Large (1001-5000)</SelectItem>
                          <SelectItem value="enterprise">Enterprise (5000+)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="website">Website *</Label>
                      <div className="relative">
                        <Globe className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="website"
                          type="url"
                          placeholder="https://example.com"
                          value={companyData.website}
                          onChange={(e) => setCompanyData({...companyData, website: e.target.value})}
                          disabled={loading}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="founded_year">Founded Year *</Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="founded_year"
                          type="number"
                          placeholder="2024"
                          value={companyData.founded_year}
                          onChange={(e) => setCompanyData({...companyData, founded_year: parseInt(e.target.value)})}
                          disabled={loading}
                          min="1900"
                          max={new Date().getFullYear()}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="headquarters_location">Headquarters Location *</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="headquarters_location"
                        placeholder="San Francisco, CA"
                        value={companyData.headquarters_location}
                        onChange={(e) => setCompanyData({...companyData, headquarters_location: e.target.value})}
                        disabled={loading}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="linkedin_url">LinkedIn URL *</Label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="linkedin_url"
                        type="url"
                        placeholder="https://linkedin.com/company/yourcompany"
                        value={companyData.linkedin_url}
                        onChange={(e) => setCompanyData({...companyData, linkedin_url: e.target.value})}
                        disabled={loading}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="twitter_url">Twitter URL</Label>
                      <div className="relative">
                        <Globe className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="twitter_url"
                          type="url"
                          placeholder="https://twitter.com/yourcompany"
                          value={companyData.twitter_url}
                          onChange={(e) => setCompanyData({...companyData, twitter_url: e.target.value})}
                          disabled={loading}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="github_url">GitHub URL</Label>
                      <div className="relative">
                        <Globe className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="github_url"
                          type="url"
                          placeholder="https://github.com/yourcompany"
                          value={companyData.github_url}
                          onChange={(e) => setCompanyData({...companyData, github_url: e.target.value})}
                          disabled={loading}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="first_name">First Name *</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="first_name"
                          placeholder="John"
                          value={adminData.first_name}
                          onChange={(e) => setAdminData({...adminData, first_name: e.target.value})}
                          className="pl-10"
                          disabled={loading}
                          required
                          autoComplete="off"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="last_name">Last Name *</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="last_name"
                          placeholder="Doe"
                          value={adminData.last_name}
                          onChange={(e) => setAdminData({...adminData, last_name: e.target.value})}
                          className="pl-10"
                          disabled={loading}
                          required
                          autoComplete="off"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="admin@company.com"
                        value={adminData.email}
                        onChange={(e) => setAdminData({...adminData, email: e.target.value})}
                        className="pl-10"
                        disabled={loading}
                        required
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="password">Password *</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="password"
                          type="password"
                          placeholder="Min 8 characters"
                          value={adminData.password}
                          onChange={(e) => setAdminData({...adminData, password: e.target.value})}
                          className="pl-10"
                          disabled={loading}
                          required
                          autoComplete="new-password"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm Password *</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="confirmPassword"
                          type="password"
                          placeholder="Confirm password"
                          value={adminData.confirmPassword}
                          onChange={(e) => setAdminData({...adminData, confirmPassword: e.target.value})}
                          className="pl-10"
                          disabled={loading}
                          required
                          autoComplete="new-password"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="job_title">Job Title *</Label>
                      <Input
                        id="job_title"
                        placeholder="CEO"
                        value={adminData.job_title}
                        onChange={(e) => setAdminData({...adminData, job_title: e.target.value})}
                        disabled={loading}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+1 (555) 123-4567"
                        value={adminData.phone}
                        onChange={(e) => setAdminData({...adminData, phone: e.target.value})}
                        disabled={loading}
                        required
                      />
                    </div>
                  </div>

                  <Alert className="bg-blue-50 border-blue-200">
                    <Users className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-800">
                      You'll be the administrator for {companyData.display_name || "your company"}. 
                      You can add more team members after registration.
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {error && (
                <Alert variant="destructive" className="mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="flex justify-between mt-6">
                {step === 1 ? (
                  <>
                    <Link href="/login">
                      <Button type="button" variant="outline" disabled={loading}>
                        Already have an account?
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      onClick={handleNext}
                      disabled={loading}
                      className="bg-gradient-to-r from-[#667eea] to-[#764ba2] hover:opacity-90"
                    >
                      Next
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleBack}
                      disabled={loading}
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                    <Button
                      type="submit"
                      disabled={loading}
                      className="bg-gradient-to-r from-[#667eea] to-[#764ba2] hover:opacity-90"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        <>
                          Create Account
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-sm text-gray-500 mt-8">
          © 2025 TalentAI. All rights reserved.
        </p>
      </div>
    </div>
  );
}