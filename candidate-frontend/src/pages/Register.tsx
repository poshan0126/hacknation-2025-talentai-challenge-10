import "./login.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Alert, AlertDescription } from "../components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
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
  Sparkles,
  Phone,
  Briefcase
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function RegisterPage() {
  const { register, loading, error } = useAuth();
  
  // Candidate data
  const [candidateData, setCandidateData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    first_name: "",
    last_name: "",
    phone: "",
    current_title: "",
    years_of_experience: 0,
    location: "",
    skills: [] as string[],
    anonymous_mode: true
  });

  const [skillInput, setSkillInput] = useState("");

  const handleAddSkill = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && skillInput.trim()) {
      e.preventDefault();
      if (!candidateData.skills.includes(skillInput.trim())) {
        setCandidateData({
          ...candidateData,
          skills: [...candidateData.skills, skillInput.trim()]
        });
      }
      setSkillInput("");
    }
  };

  const removeSkill = (skill: string) => {
    setCandidateData({
      ...candidateData,
      skills: candidateData.skills.filter(s => s !== skill)
    });
  };

  const validateForm = () => {
    if (!candidateData.email || !candidateData.password || !candidateData.confirmPassword || 
        !candidateData.first_name || !candidateData.last_name) {
      setError("Please fill in all required fields");
      return false;
    }
    if (candidateData.password !== candidateData.confirmPassword) {
      setError("Passwords do not match");
      return false;
    }
    if (candidateData.password.length < 8) {
      setError("Password must be at least 8 characters");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      // Register the candidate (this will auto-login via AuthContext)
      await register({
        email: candidateData.email,
        password: candidateData.password,
        first_name: candidateData.first_name,
        last_name: candidateData.last_name,
        phone: candidateData.phone || undefined,
        current_title: candidateData.current_title || undefined,
        years_of_experience: candidateData.years_of_experience || 0,
        location: candidateData.location || undefined,
        skills: candidateData.skills,
        anonymous_mode: candidateData.anonymous_mode
      });
      // Navigation is handled by the AuthContext
    } catch (err: any) {
      console.error("Registration error:", err);
      // Error is handled by the AuthContext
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
                TalentAI
              </h1>
              <p className="text-gray-600 text-sm">Join the talent marketplace</p>
            </div>
          </div>
        </div>

        {/* Registration Card */}
        <Card className="border-0 shadow-2xl backdrop-blur-sm bg-white/90">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl font-bold text-center text-gray-800">
              Create Your Account
            </CardTitle>
            <CardDescription className="text-center text-gray-600">
              Join TalentAI to showcase your skills through anonymous challenges
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                {/* Personal Information */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="first_name">First Name *</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="first_name"
                        placeholder="John"
                        value={candidateData.first_name}
                        onChange={(e) => setCandidateData({...candidateData, first_name: e.target.value})}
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
                        value={candidateData.last_name}
                        onChange={(e) => setCandidateData({...candidateData, last_name: e.target.value})}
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
                      placeholder="you@example.com"
                      value={candidateData.email}
                      onChange={(e) => setCandidateData({...candidateData, email: e.target.value})}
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
                        value={candidateData.password}
                        onChange={(e) => setCandidateData({...candidateData, password: e.target.value})}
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
                        value={candidateData.confirmPassword}
                        onChange={(e) => setCandidateData({...candidateData, confirmPassword: e.target.value})}
                        className="pl-10"
                        disabled={loading}
                        required
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                </div>

                {/* Professional Information */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+1 (555) 123-4567"
                        value={candidateData.phone}
                        onChange={(e) => setCandidateData({...candidateData, phone: e.target.value})}
                        className="pl-10"
                        disabled={loading}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="location"
                        placeholder="San Francisco, CA"
                        value={candidateData.location}
                        onChange={(e) => setCandidateData({...candidateData, location: e.target.value})}
                        className="pl-10"
                        disabled={loading}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="current_title">Current Title</Label>
                    <div className="relative">
                      <Briefcase className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="current_title"
                        placeholder="Software Engineer"
                        value={candidateData.current_title}
                        onChange={(e) => setCandidateData({...candidateData, current_title: e.target.value})}
                        className="pl-10"
                        disabled={loading}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="years_of_experience">Years of Experience</Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="years_of_experience"
                        type="number"
                        placeholder="5"
                        value={candidateData.years_of_experience}
                        onChange={(e) => setCandidateData({...candidateData, years_of_experience: parseInt(e.target.value) || 0})}
                        className="pl-10"
                        disabled={loading}
                        min="0"
                        max="50"
                      />
                    </div>
                  </div>
                </div>

                {/* Skills */}
                <div className="space-y-2">
                  <Label htmlFor="skills">Skills (Press Enter to add)</Label>
                  <Input
                    id="skills"
                    placeholder="Type a skill and press Enter"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={handleAddSkill}
                    disabled={loading}
                  />
                  {candidateData.skills.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {candidateData.skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm flex items-center gap-1"
                        >
                          {skill}
                          <button
                            type="button"
                            onClick={() => removeSkill(skill)}
                            className="ml-1 hover:text-purple-900"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Anonymous Mode */}
                <Alert className="bg-blue-50 border-blue-200">
                  <Users className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800">
                    Your profile will be anonymous by default. Recruiters will see your skills and achievements, 
                    not your personal information, until you choose to reveal it.
                  </AlertDescription>
                </Alert>
              </div>

              {error && (
                <Alert variant="destructive" className="mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="flex justify-between mt-6">
                <Link to="/login">
                  <Button type="button" variant="outline" disabled={loading}>
                    Already have an account?
                  </Button>
                </Link>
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