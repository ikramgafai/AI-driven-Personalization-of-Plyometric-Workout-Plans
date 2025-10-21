// API Configuration
export const API_BASE = "http://127.0.0.1:8000";

// API endpoints
export const API_ENDPOINTS = {
  AUTH: {
    SIGNUP: `${API_BASE}/api/auth/signup`,
    LOGIN: `${API_BASE}/api/auth/login`,
  },
  USER: {
    ME: `${API_BASE}/api/users/me`,
  },
  WORKOUT: {
    PREDICT: `${API_BASE}/predict`,
    HISTORY: `${API_BASE}/history`,
    LATEST: `${API_BASE}/latest`,
    COMPLETE: `${API_BASE}/complete-workout`,
  },
} as const;
