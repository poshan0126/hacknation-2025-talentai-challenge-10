import axios from 'axios';
import { authService } from './auth-api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8002';

// Types
export interface Company {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  website?: string;
  logo_url?: string;
  industry: string;
  company_size: 'startup' | 'small' | 'medium' | 'large' | 'enterprise';
  founded_year?: number;
  headquarters_location?: string;
  locations?: string[];
  culture_values?: string[];
  benefits?: string[];
  tech_stack?: string[];
  linkedin_url?: string;
  twitter_url?: string;
  github_url?: string;
  is_verified: boolean;
  is_active: boolean;
  subscription_tier: string;
  created_at: string;
  updated_at?: string;
  total_recruiters?: number;
  active_jobs?: number;
  total_hires?: number;
}

export interface Department {
  id: string;
  company_id: string;
  name: string;
  description?: string;
  head_count: number;
  created_at: string;
  updated_at?: string;
}

export interface CompanyStats {
  total_recruiters: number;
  total_departments: number;
  active_jobs: number;
  total_hires: number;
}

// Company service class
class CompanyService {
  // Get authorization headers
  private getHeaders() {
    return authService.getAuthHeaders();
  }

  // Create new company
  async createCompany(data: Partial<Company>): Promise<Company> {
    const response = await axios.post<Company>(
      `${API_BASE_URL}/api/companies`,
      data,
      { headers: this.getHeaders() }
    );
    return response.data;
  }

  // List all companies
  async listCompanies(skip = 0, limit = 100): Promise<Company[]> {
    const response = await axios.get<Company[]>(
      `${API_BASE_URL}/api/companies`,
      {
        params: { skip, limit }
      }
    );
    return response.data;
  }

  // Get company by ID
  async getCompany(companyId: string): Promise<Company> {
    const response = await axios.get<Company>(
      `${API_BASE_URL}/api/companies/${companyId}`,
      { headers: this.getHeaders() }
    );
    return response.data;
  }

  // Get public company info
  async getCompanyPublic(companyId: string): Promise<Company> {
    const response = await axios.get<Company>(
      `${API_BASE_URL}/api/companies/${companyId}/public`
    );
    return response.data;
  }

  // Update company
  async updateCompany(companyId: string, data: Partial<Company>): Promise<Company> {
    const response = await axios.put<Company>(
      `${API_BASE_URL}/api/companies/${companyId}`,
      data,
      { headers: this.getHeaders() }
    );
    return response.data;
  }

  // Delete company (soft delete)
  async deleteCompany(companyId: string): Promise<void> {
    await axios.delete(
      `${API_BASE_URL}/api/companies/${companyId}`,
      { headers: this.getHeaders() }
    );
  }

  // Get company statistics
  async getCompanyStats(companyId: string): Promise<CompanyStats> {
    const response = await axios.get<CompanyStats>(
      `${API_BASE_URL}/api/companies/${companyId}/stats`,
      { headers: this.getHeaders() }
    );
    return response.data;
  }

  // Department operations
  // Create department
  async createDepartment(companyId: string, data: Partial<Department>): Promise<Department> {
    const response = await axios.post<Department>(
      `${API_BASE_URL}/api/companies/${companyId}/departments`,
      data,
      { headers: this.getHeaders() }
    );
    return response.data;
  }

  // List company departments
  async listDepartments(companyId: string): Promise<Department[]> {
    const response = await axios.get<Department[]>(
      `${API_BASE_URL}/api/companies/${companyId}/departments`
    );
    return response.data;
  }

  // Get department by ID
  async getDepartment(departmentId: string): Promise<Department> {
    const response = await axios.get<Department>(
      `${API_BASE_URL}/api/companies/departments/${departmentId}`
    );
    return response.data;
  }

  // Update department
  async updateDepartment(departmentId: string, data: Partial<Department>): Promise<Department> {
    const response = await axios.put<Department>(
      `${API_BASE_URL}/api/companies/departments/${departmentId}`,
      data,
      { headers: this.getHeaders() }
    );
    return response.data;
  }

  // Delete department
  async deleteDepartment(departmentId: string): Promise<void> {
    await axios.delete(
      `${API_BASE_URL}/api/companies/departments/${departmentId}`,
      { headers: this.getHeaders() }
    );
  }
}

// Export singleton instance
export const companyService = new CompanyService();
export default companyService;