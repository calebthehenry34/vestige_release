import { useAuth } from '../context/AuthContext';

export const useProtectedFetch = () => {
  const { accessToken } = useAuth();

  return async (url: string, options: RequestInit = {}) => {
    try {
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const headers = {
        ...options.headers,
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      };

      const response = await fetch(url, {
        ...options,
        headers
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Session expired. Please log in again.');
        }
        throw new Error(`Request failed with status ${response.status}`);
      }

      return response;
    } catch (error) {
      console.error('Protected fetch error:', error);
      throw error;
    }
  };
};
