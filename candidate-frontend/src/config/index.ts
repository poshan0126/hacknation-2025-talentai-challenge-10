/**
 * Application configuration using environment variables
 * 
 * In production, these values come from:
 * - Docker environment variables
 * - Kubernetes ConfigMaps/Secrets
 * - CI/CD pipeline variables
 * - Cloud provider configuration (AWS Parameter Store, Azure Key Vault, etc.)
 */

interface Config {
  // API Endpoints
  CANDIDATE_BACKEND_URL: string;
  RECRUITER_BACKEND_URL: string;
  WS_URL: string;
  
  // Environment
  ENVIRONMENT: 'development' | 'staging' | 'production';
  IS_PRODUCTION: boolean;
  IS_DEVELOPMENT: boolean;
  
  // Feature Flags
  ENABLE_DEBUG_MODE: boolean;
  ENABLE_MOCK_DATA: boolean;
}

class AppConfig implements Config {
  // API Endpoints - Use Vite's import.meta.env for environment variables
  readonly CANDIDATE_BACKEND_URL = import.meta.env.VITE_CANDIDATE_BACKEND_URL || 'http://localhost:8001';
  readonly RECRUITER_BACKEND_URL = import.meta.env.VITE_RECRUITER_BACKEND_URL || 'http://localhost:8002';
  readonly WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8001';
  
  // Environment
  readonly ENVIRONMENT = (import.meta.env.VITE_ENVIRONMENT || 'development') as Config['ENVIRONMENT'];
  readonly IS_PRODUCTION = this.ENVIRONMENT === 'production';
  readonly IS_DEVELOPMENT = this.ENVIRONMENT === 'development';
  
  // Feature Flags
  readonly ENABLE_DEBUG_MODE = import.meta.env.VITE_ENABLE_DEBUG_MODE === 'true' || this.IS_DEVELOPMENT;
  readonly ENABLE_MOCK_DATA = import.meta.env.VITE_ENABLE_MOCK_DATA === 'true' || false;
  
  /**
   * Get API endpoint URL
   * This method allows for dynamic endpoint construction
   */
  getApiUrl(service: 'candidate' | 'recruiter' = 'candidate'): string {
    return service === 'recruiter' ? this.RECRUITER_BACKEND_URL : this.CANDIDATE_BACKEND_URL;
  }
  
  /**
   * Build API endpoint path
   */
  buildApiPath(path: string, service: 'candidate' | 'recruiter' = 'candidate'): string {
    const baseUrl = this.getApiUrl(service);
    // Remove trailing slash from base and leading slash from path
    const cleanBase = baseUrl.replace(/\/$/, '');
    const cleanPath = path.replace(/^\//, '');
    return `${cleanBase}/${cleanPath}`;
  }
  
  /**
   * Log configuration (excluding sensitive values)
   */
  logConfig(): void {
    if (this.IS_DEVELOPMENT) {
      console.log('='.repeat(50));
      console.log('App Configuration');
      console.log('='.repeat(50));
      console.log('Environment:', this.ENVIRONMENT);
      console.log('Candidate Backend:', this.CANDIDATE_BACKEND_URL);
      console.log('Recruiter Backend:', this.RECRUITER_BACKEND_URL);
      console.log('WebSocket URL:', this.WS_URL);
      console.log('Debug Mode:', this.ENABLE_DEBUG_MODE);
      console.log('='.repeat(50));
    }
  }
  
  /**
   * Validate configuration
   */
  validate(): void {
    const required = [
      { name: 'CANDIDATE_BACKEND_URL', value: this.CANDIDATE_BACKEND_URL },
      { name: 'WS_URL', value: this.WS_URL }
    ];
    
    for (const config of required) {
      if (!config.value) {
        throw new Error(`Required configuration ${config.name} is not set`);
      }
      
      // Validate URLs
      if (config.name.includes('URL')) {
        try {
          if (config.name === 'WS_URL') {
            new URL(config.value.replace('ws://', 'http://').replace('wss://', 'https://'));
          } else {
            new URL(config.value);
          }
        } catch {
          throw new Error(`Invalid URL for ${config.name}: ${config.value}`);
        }
      }
    }
  }
}

// Create and export singleton instance
const config = new AppConfig();

// Validate configuration on load
try {
  config.validate();
  config.logConfig();
} catch (error) {
  console.error('Configuration validation failed:', error);
}

export default config;