const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8002';
const CANDIDATE_API_URL = process.env.NEXT_PUBLIC_CANDIDATE_API_URL || 'http://localhost:8001';

export const apiConfig = {
  baseURL: API_BASE_URL,
  candidateBaseURL: CANDIDATE_API_URL,
  endpoints: {
    jobs: `${API_BASE_URL}/api/jobs`,
    auth: `${API_BASE_URL}/api/auth`,
    companies: `${API_BASE_URL}/api/companies`,
    candidates: `${API_BASE_URL}/api/candidates`,
    candidateBackend: {
      users: `/candidate-api/debug/api/users`,
      userProfile: (userId: string) => `/candidate-api/debug/api/users/${userId}/profile`,
      resumeProfile: (userId: string) => `/candidate-api/api/user-resume/profile/${userId}`,
    },
  },
};

export default apiConfig;