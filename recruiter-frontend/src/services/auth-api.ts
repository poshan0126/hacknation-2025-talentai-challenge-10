import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8002';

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
  job_title: string;
  company_id: string;
  department_id?: string;
  role?: 'admin' | 'hiring_manager' | 'recruiter' | 'team_lead' | 'hr_manager';
  bio?: string;
  years_of_experience?: number;
  specializations?: string[];
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  recruiter: Recruiter;
}

export interface Recruiter {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  avatar_url?: string;
  job_title: string;
  role: 'admin' | 'hiring_manager' | 'recruiter' | 'team_lead' | 'hr_manager';
  bio?: string;
  years_of_experience?: number;
  company_id: string;
  department_id?: string;
  specializations?: string[];
  industries_expertise?: string[];
  timezone: string;
  working_hours?: string;
  linkedin_url?: string;
  personal_website?: string;
  calendar_link?: string;
  can_create_jobs: boolean;
  can_view_all_candidates: boolean;
  can_manage_recruiters: boolean;
  notification_preferences: {
    email_notifications: boolean;
    candidate_applications: boolean;
    interview_reminders: boolean;
    weekly_summary: boolean;
  };
  total_hires: number;
  active_jobs_count: number;
  avg_time_to_hire?: number;
  success_rate?: number;
  is_active: boolean;
  is_email_verified: boolean;
  last_login?: string;
  two_factor_enabled: boolean;
  created_at: string;
  updated_at?: string;
  company?: any;
  department?: any;
}

// Auth service class
class AuthService {
  private token: string | null = null;

  constructor() {
    // Load token from localStorage on initialization (only in browser)
    this.token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  }

  // Store token
  private setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
      // Also set as cookie for middleware
      document.cookie = `auth_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}`; // 7 days
    }
  }

  // Clear token
  private clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      // Clear cookie
      document.cookie = 'auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    }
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
        `${API_BASE_URL}/api/auth/login`,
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

  // Register new recruiter
  async register(data: RegisterData): Promise<Recruiter> {
    try {
      const response = await axios.post<Recruiter>(
        `${API_BASE_URL}/api/recruiters/register`,
        data
      );
      return response.data;
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  }

  // Verify token and get current user
  async verifyToken(): Promise<Recruiter | null> {
    if (!this.token) return null;

    try {
      const response = await axios.post<Recruiter>(
        `${API_BASE_URL}/api/auth/verify-token`,
        {},
        { headers: this.getAuthHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Token verification error:', error);
      this.clearToken();
      return null;
    }
  }

  // Get current recruiter profile
  async getCurrentProfile(): Promise<Recruiter> {
    const response = await axios.get<Recruiter>(
      `${API_BASE_URL}/api/recruiters/me`,
      { headers: this.getAuthHeaders() }
    );
    return response.data;
  }

  // Update current recruiter profile
  async updateProfile(data: Partial<Recruiter>): Promise<Recruiter> {
    const response = await axios.put<Recruiter>(
      `${API_BASE_URL}/api/recruiters/me`,
      data,
      { headers: this.getAuthHeaders() }
    );
    return response.data;
  }

  // Change password
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await axios.put(
      `${API_BASE_URL}/api/recruiters/me/password`,
      {
        current_password: currentPassword,
        new_password: newPassword
      },
      { headers: this.getAuthHeaders() }
    );
  }

  // Get recruiter stats
  async getMyStats(): Promise<any> {
    const response = await axios.get(
      `${API_BASE_URL}/api/recruiters/me/stats`,
      { headers: this.getAuthHeaders() }
    );
    return response.data;
  }

  // Logout
  async logout(): Promise<void> {
    try {
      await axios.post(
        `${API_BASE_URL}/api/auth/logout`,
        {},
        { headers: this.getAuthHeaders() }
      );
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearToken();
    }
  }
}

// Export singleton instance
export const authService = new AuthService();
export default authService;