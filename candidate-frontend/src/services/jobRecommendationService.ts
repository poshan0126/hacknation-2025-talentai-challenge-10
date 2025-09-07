/**
 * Service for fetching job recommendations from the backend API
 */

import config from '../config';
import { authService } from './authService';

interface JobRecommendation {
  job_id: string;
  title: string;
  company: string;
  location: string | null;
  match_score: number;
  skills_match: string[];
  summary: string;
  job_type: string | null;
  salary_range: {
    min: number;
    max: number;
  } | null;
}

interface JobRecommendationResponse {
  success: boolean;
  recommendations: JobRecommendation[] | null;
  error: string | null;
  processing_time: number;
  total_jobs_analyzed: number;
  total_recommendations: number;
}


class JobRecommendationService {
  // In development, use relative URL to leverage Vite proxy
  // In production, use full URL from config
  private baseUrl = config.IS_DEVELOPMENT 
    ? '/api/jobs' 
    : config.buildApiPath('api/jobs', 'candidate');

  /**
   * Get job recommendations based on user's resume data
   */
  async getJobRecommendations(userId: string, resumeData?: any): Promise<JobRecommendation[]> {
    try {
      // If no resume data, return empty array - NO STATIC DATA
      if (!resumeData) {
        console.log('No resume data available');
        return [];
      }

      // Backend now fetches jobs directly from recruiter backend
      const requestData = {
        resume_data: resumeData,
        top_n: 6
      };

      const response = await fetch(`${this.baseUrl}/recommend-from-resume`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authService.getAuthHeaders()
        },
        body: JSON.stringify(requestData)
      });

      if (!response.ok) {
        // If API fails, return empty - NO STATIC DATA
        console.warn('API request failed');
        return [];
      }

      const result: JobRecommendationResponse = await response.json();
      
      if (result.success && result.recommendations) {
        return result.recommendations;
      } else {
        console.warn('API returned no recommendations');
        return []; // NO FALLBACK - return empty
      }
    } catch (error) {
      console.error('Error fetching job recommendations:', error);
      // Return empty array - NO STATIC DATA
      return [];
    }
  }


  /**
   * Format salary range for display
   */
  formatSalary(salaryRange: { min: number; max: number } | null): string {
    if (!salaryRange) return 'Competitive';
    
    const min = Math.floor(salaryRange.min / 1000);
    const max = Math.floor(salaryRange.max / 1000);
    
    return `$${min}k - $${max}k`;
  }

  /**
   * Get match score color based on percentage
   */
  getMatchScoreColor(score: number): { bg: string; text: string } {
    const percentage = score * 100;
    
    if (percentage >= 85) {
      return { bg: '#dcfce7', text: '#166534' }; // Green
    } else if (percentage >= 70) {
      return { bg: '#fef3c7', text: '#92400e' }; // Yellow
    } else {
      return { bg: '#fee2e2', text: '#991b1b' }; // Red
    }
  }

}

export default new JobRecommendationService();
export type { JobRecommendation, JobRecommendationResponse };