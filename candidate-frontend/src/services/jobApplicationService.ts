/**
 * Service for handling job applications
 */

import config from '../config';
import { authService } from './authService';

interface ApplicationResult {
  success: boolean;
  message?: string;
  applicationId?: string;
}

interface ApplicationStatus {
  hasApplied: boolean;
  applicationDate?: string;
  status?: string;
}

class JobApplicationService {
  private baseUrl = config.IS_DEVELOPMENT 
    ? '/api/applications' 
    : config.buildApiPath('api/applications', 'candidate');

  /**
   * Apply to a job
   */
  async applyToJob(jobId: string): Promise<ApplicationResult> {
    try {
      // Get user ID from localStorage or session
      const userId = localStorage.getItem('userId') || 'user_001'; // Default for testing
      
      const response = await fetch(`${this.baseUrl}/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders()
        },
        body: JSON.stringify({
          job_id: jobId,
          candidate_id: userId,
          cover_letter: '', // Can be added later
          status: 'pending'
        })
      });

      if (response.ok) {
        const data = await response.json();
        return {
          success: true,
          message: 'Application submitted successfully',
          applicationId: data.application_id
        };
      } else if (response.status === 409) {
        return {
          success: false,
          message: 'You have already applied to this job'
        };
      } else {
        return {
          success: false,
          message: 'Failed to submit application'
        };
      }
    } catch (error) {
      console.error('Error applying to job:', error);
      return {
        success: false,
        message: 'An error occurred while submitting your application'
      };
    }
  }

  /**
   * Check if user has already applied to a job
   */
  async checkApplicationStatus(jobId: string): Promise<ApplicationStatus> {
    try {
      const userId = localStorage.getItem('userId') || 'user_001';
      
      const response = await fetch(`${this.baseUrl}/status/${jobId}/${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders()
        }
      });

      if (response.ok) {
        const data = await response.json();
        return {
          hasApplied: data.has_applied,
          applicationDate: data.application_date,
          status: data.status
        };
      } else {
        return {
          hasApplied: false
        };
      }
    } catch (error) {
      console.error('Error checking application status:', error);
      return {
        hasApplied: false
      };
    }
  }

  /**
   * Get all applications for the current user
   */
  async getUserApplications(): Promise<any[]> {
    try {
      const userId = localStorage.getItem('userId') || 'user_001';
      
      const response = await fetch(`${this.baseUrl}/user/${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders()
        }
      });

      if (response.ok) {
        return await response.json();
      } else {
        return [];
      }
    } catch (error) {
      console.error('Error fetching user applications:', error);
      return [];
    }
  }

  /**
   * Withdraw an application
   */
  async withdrawApplication(applicationId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/${applicationId}/withdraw`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders()
        }
      });

      return response.ok;
    } catch (error) {
      console.error('Error withdrawing application:', error);
      return false;
    }
  }
}

export default new JobApplicationService();