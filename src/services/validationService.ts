import { api } from './AxiosService';

export interface Country {
  code: string;
  name: string;
}

class ValidationService {
  private static instance: ValidationService;
  private inappropriateTerms: Set<string>;
  private reservedUsernames: Set<string>;

  private readonly MIN_AGE = 18;
  private readonly SUPPORTED_COUNTRY = 'US';
  private readonly COUNTRIES: Country[] = [
    { code: 'US', name: 'United States' },
    { code: 'CA', name: 'Canada' },
    { code: 'GB', name: 'United Kingdom' },
    { code: 'AU', name: 'Australia' },
    // Add more countries as needed
  ];

  private constructor() {
    // Common inappropriate terms and reserved usernames
    // In production, this should be loaded from a backend service
    this.inappropriateTerms = new Set([
      'admin', 'moderator', 'support', 'help',
      // Add more inappropriate terms here
    ]);

    this.reservedUsernames = new Set([
      'vestige', 'app', 'about', 'terms', 'privacy',
      'settings', 'profile', 'notifications', 'messages',
      // Add more reserved usernames here
    ]);
  }

  getCountries(): Country[] {
    return this.COUNTRIES;
  }

  validateAge(birthday: Date): {
    isValid: boolean;
    message?: string;
    restrictionType?: 'age';
  } {
    const today = new Date();
    const birthDate = new Date(birthday);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < this.MIN_AGE) {
      return {
        isValid: false,
        message: `You must be at least ${this.MIN_AGE} years old to use this app. You can appeal this restriction by emailing support@vestige.com`,
        restrictionType: 'age'
      };
    }

    return { isValid: true };
  }

  validateCountry(countryCode: string): {
    isValid: boolean;
    message?: string;
    restrictionType?: 'region';
  } {
    if (countryCode !== this.SUPPORTED_COUNTRY) {
      return {
        isValid: false,
        message: 'This service is currently only available in the United States. You can appeal this restriction by emailing support@vestige.com',
        restrictionType: 'region'
      };
    }

    return { isValid: true };
  }

  static getInstance(): ValidationService {
    if (!ValidationService.instance) {
      ValidationService.instance = new ValidationService();
    }
    return ValidationService.instance;
  }

  private isInappropriate(username: string): boolean {
    const lowercaseUsername = username.toLowerCase();
    return Array.from(this.inappropriateTerms).some(term => 
      lowercaseUsername.includes(term.toLowerCase())
    );
  }

  private isReserved(username: string): boolean {
    return this.reservedUsernames.has(username.toLowerCase());
  }

  async validateUsername(username: string, currentUsername?: string): Promise<{ 
    isValid: boolean; 
    message?: string;
  }> {
    try {
      // Skip validation if username hasn't changed
      if (username === currentUsername) {
        return { isValid: true };
      }

      // Basic validation
      if (username.length < 3) {
        return { isValid: false, message: 'Username must be at least 3 characters long' };
      }

      if (username.length > 30) {
        return { isValid: false, message: 'Username must be less than 30 characters' };
      }

      if (!/^[a-zA-Z0-9._]+$/.test(username)) {
        return { 
          isValid: false, 
          message: 'Username can only contain letters, numbers, dots and underscores' 
        };
      }

      if (this.isInappropriate(username)) {
        return { 
          isValid: false, 
          message: 'This username contains inappropriate terms' 
        };
      }

      if (this.isReserved(username)) {
        return { 
          isValid: false, 
          message: 'This username is reserved' 
        };
      }

      // Check if username exists in backend
      const response = await api.get(`/users/profile/validate-username/${username}`, {
        headers: {
          'Accept': 'application/json'
        }
      });
      
      if (response.data.exists && username !== currentUsername) {
        return { 
          isValid: false, 
          message: 'This username is already taken' 
        };
      }

      return { 
        isValid: true,
        message: 'Username is available and meets all requirements!' 
      };
    } catch (error) {
      console.error('Username validation error:', error);
      return { 
        isValid: false, 
        message: 'Unable to validate username. Please try again.' 
      };
    }
  }

  validatePassword(password: string): {
    isValid: boolean;
    message?: string;
  } {
    // Password requirements:
    // - At least 8 characters
    // - At least one uppercase letter
    // - At least one lowercase letter
    // - At least one number
    // - At least one special character
    if (password.length < 8) {
      return {
        isValid: false,
        message: 'Password must be at least 8 characters long'
      };
    }

    if (!/[A-Z]/.test(password)) {
      return {
        isValid: false,
        message: 'Password must contain at least one uppercase letter'
      };
    }

    if (!/[a-z]/.test(password)) {
      return {
        isValid: false,
        message: 'Password must contain at least one lowercase letter'
      };
    }

    if (!/[0-9]/.test(password)) {
      return {
        isValid: false,
        message: 'Password must contain at least one number'
      };
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      return {
        isValid: false,
        message: 'Password must contain at least one special character'
      };
    }

    return { isValid: true };
  }

  async validateEmail(email: string): Promise<{
    isValid: boolean;
    message?: string;
  }> {
    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { 
        isValid: false, 
        message: 'Please enter a valid email address' 
      };
    }

    try {
      // Check if email exists in backend
      const response = await api.post('auth/validate-email', { email: email.trim() });
      
      if (response.data.exists) {
        return { 
          isValid: false, 
          message: 'This email is already registered' 
        };
      }

      return { isValid: true };
    } catch (error: any) {
      // Handle 401 unauthorized error separately
      if (error.response?.status === 401) {
        return {
          isValid: false,
          message: 'Please try again'
        };
      }
      console.error('Email validation error:', error);
      return { 
        isValid: false, 
        message: error.response?.data?.message || 'Unable to validate email. Please try again.' 
      };
    }
  }
}

const validationService = ValidationService.getInstance();
export default validationService;
