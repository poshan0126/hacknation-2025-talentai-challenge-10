import axios from 'axios';
import config from '../config';

// Types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
  current_title?: string;
  years_of_experience?: number;
  location?: string;
  skills?: string[];
  anonymous_mode?: boolean;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  candidate: Candidate;
}

export interface Candidate {
  id: string;
  email?: string;
  first_name: string;
  last_name: string;
  phone?: string;
  avatar_url?: string;
  current_title?: string;
  years_of_experience: number;
  bio?: string;
  location?: string;
  remote_preference: string;
  skills: string[];
  industries: string[];
  certifications: any[];
  education: any[];
  resume_url?: string;
  portfolio_url?: string;
  github_url?: string;
  linkedin_url?: string;
  personal_website?: string;
  desired_salary_min?: number;
  desired_salary_max?: number;
  job_type_preference: string;
  willing_to_relocate: boolean;
  profile_completion: number;
  challenges_completed: number;
  total_score: number;
  rank?: number;
  anonymous_mode: boolean;
  is_active: boolean;
  actively_looking: boolean;
  created_at?: string;
  updated_at?: string;
  notification_preferences?: {
    email_notifications: boolean;
    job_recommendations: boolean;
    challenge_updates: boolean;
    recruiter_messages: boolean;
    weekly_digest: boolean;
  };
}

// Auth service class
class AuthService {
  private token: string | null = null;

  constructor() {
    // Load token from localStorage on initialization
    this.token = localStorage.getItem('auth_token');
  }

  // Store token
  private setToken(token: string) {
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  // Clear token
  private clearToken() {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  // Get authorization headers
  getAuthHeaders() {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!this.token;
  }

  // Login
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await axios.post<AuthResponse>(
        `${config.CANDIDATE_BACKEND_URL}/api/auth/login`,
        credentials
      );
      
      if (response.data.access_token) {
        this.setToken(response.data.access_token);
      }
      
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  // Register new candidate
  async register(data: RegisterData): Promise<Candidate> {
    try {
      const response = await axios.post<Candidate>(
        `${config.CANDIDATE_BACKEND_URL}/api/auth/register`,
        data
      );
      return response.data;
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  }

  // Get current candidate profile
  async getCurrentProfile(): Promise<Candidate> {
    const response = await axios.get<Candidate>(
      `${config.CANDIDATE_BACKEND_URL}/api/auth/me`,
      { headers: this.getAuthHeaders() }
    );
    return response.data;
  }

  // Update current candidate profile
  async updateProfile(data: Partial<Candidate>): Promise<Candidate> {
    const response = await axios.put<Candidate>(
      `${config.CANDIDATE_BACKEND_URL}/api/auth/me`,
      data,
      { headers: this.getAuthHeaders() }
    );
    return response.data;
  }

  // Change password
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await axios.put(
      `${config.CANDIDATE_BACKEND_URL}/api/auth/me/password`,
      {
        current_password: currentPassword,
        new_password: newPassword
      },
      { headers: this.getAuthHeaders() }
    );
  }

  // Logout
  async logout(): Promise<void> {
    try {
      await axios.post(
        `${config.CANDIDATE_BACKEND_URL}/api/auth/logout`,
        {},
        { headers: this.getAuthHeaders() }
      );
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearToken();
    }
  }

  // Get token
  getToken(): string | null {
    return this.token;
  }
}

// Export singleton instance
export const authService = new AuthService();
export default authService;