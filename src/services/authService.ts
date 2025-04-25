// Use the cross-platform storage utility instead of directly using SecureStore
import { storage as CrossPlatformStorage } from '../utils/crossPlatformStorage';
import {
  TokenUpdatable,
  registerService,
  updateAllServicesTokens,
} from './serviceManager';
// Removed unused User import from types/user
// Removed unused axios, config, ValidationService, NetInfo imports

const ACCESS_TOKEN_KEY = 'access_token';
const USER_KEY = 'user'; // Keep for potential direct user data access if needed

// NOTE: The authApi instance and its interceptors are removed as API calls
// like login, signup, resetPassword are now handled by the Supabase SDK via AuthContext.

class AuthService implements TokenUpdatable {
  private static instance: AuthService;
  private currentToken: string | null = null;
  private initialized = false;
  private initializationPromise: Promise<void> | null = null;
  // Removed verifyInterval as token verification is handled by Supabase client / onAuthStateChange

  private constructor() {
    // Simplified initialization: just load the token if it exists.
    // Auth state checking is now primarily handled by AuthContext listener.
    this.initializationPromise = this.initializeToken();
    this.initializationPromise
      .then(() => {
        // Delay registration slightly using setTimeout
        registerService(this); // Register for token updates from other services if needed
        // setTimeout(() => {
        //   registerService(this); // Register for token updates from other services if needed
        //   console.log('AuthService (Supabase Migration) registered with serviceManager (delayed)');
        // }, 0);
      })
      .catch((error) => {
        console.error(
          'Failed to schedule registration for simplified AuthService:',
          error
        );
      });
  }

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  private async initializeToken(): Promise<void> {
    try {
      // Use cross-platform storage
      const token = await CrossPlatformStorage.getItem(ACCESS_TOKEN_KEY);
      this.currentToken = token;
      this.initialized = true;
      console.log('AuthService initialized (Supabase Migration):', {
        hasAccessToken: !!token,
      });
    } catch (error) {
      console.error('Failed to initialize AuthService token:', error);
      // Don't throw, allow app to continue, AuthContext will handle lack of auth
    }
  }

  // Removed startTokenVerification, isTokenExpired, verifyToken methods

  private async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      if (!this.initializationPromise) {
        this.initializationPromise = this.initializeToken();
      }
      await this.initializationPromise;
    }
  }

  // This method is still needed by serviceManager to update other services (like axiosService)
  async updateToken(token: string | null): Promise<void> {
    try {
      await this.ensureInitialized();
      console.log(
        `AuthService updateToken called with token: ${token ? 'present' : 'null'}`
      );
      this.currentToken = token;
      if (token) {
        // Use cross-platform storage
        await CrossPlatformStorage.setItem(ACCESS_TOKEN_KEY, token);
      } else {
        // Use cross-platform storage
        await CrossPlatformStorage.removeItem(ACCESS_TOKEN_KEY);
      }
      // Propagate token update to other registered services
      // await updateAllServicesTokens(token);
    } catch (error) {
      console.error('Error updating token in AuthService:', error);
      throw error;
    }
  }

  // Removed retryOperation, login, loginWithUsername, register/signup, resetPassword methods

  // This method is still needed by AuthContext to handle storing tokens/user data
  // It no longer needs to call updateAllServicesTokens itself, as updateToken does that.
  async handleAuthenticationSuccess(
    accessToken: string,
    refreshToken: string | null,
    user: any
  ): Promise<void> {
    try {
      console.log('AuthService handleAuthenticationSuccess called');
      // Store tokens and user data using cross-platform storage
      const promises = [
        this.updateToken(accessToken), // This will store access token and notify others
        CrossPlatformStorage.setItem(USER_KEY, JSON.stringify(user)),
      ];
      if (refreshToken) {
        promises.push(
          CrossPlatformStorage.setItem('refresh_token', refreshToken)
        );
      } else {
        promises.push(CrossPlatformStorage.removeItem('refresh_token')); // Ensure old refresh token is removed if null
      }
      await Promise.all(promises);
      console.log('Authentication success handled: Tokens and user stored.');
    } catch (error) {
      console.error(
        'Error handling authentication success in AuthService:',
        error
      );
      throw error;
    }
  }

  // Logout now primarily clears local state managed by this service instance
  // and tells other services the token is null. Supabase client handles server logout.
  async logout(): Promise<void> {
    try {
      console.log('AuthService logout called');
      await this.clearAuthState();
    } catch (error) {
      console.error('AuthService logout error:', error);
      throw error;
    }
  }

  async getAccessToken(): Promise<string | null> {
    try {
      await this.ensureInitialized();
      return this.currentToken;
    } catch (error) {
      console.error('Error getting access token:', error);
      return null;
    }
  }

  // Keep clearAuthState to remove local tokens/user and notify other services
  private async clearAuthState(): Promise<void> {
    console.log('AuthService clearAuthState called');
    await Promise.all([
      this.updateToken(null), // This notifies other services token is null
      // CrossPlatformStorage.removeItem(ACCESS_TOKEN_KEY), // updateToken(null) handles this
      CrossPlatformStorage.removeItem('refresh_token'),
      CrossPlatformStorage.removeItem(USER_KEY),
      // updateAllServicesTokens(null) // updateToken(null) handles this
    ]);
    console.log('Local auth state cleared.');
  }

  // Keep getUser for potential direct access if needed, though context should be preferred
  async getUser(): Promise<any | null> {
    // Use 'any' for now, refine if needed
    try {
      await this.ensureInitialized(); // Ensure token is loaded first if needed elsewhere
      // Use cross-platform storage
      const userStr = await CrossPlatformStorage.getItem(USER_KEY);
      return userStr ? JSON.parse(userStr) : null;
    } catch (error) {
      console.error('Error getting user from CrossPlatformStorage:', error);
      return null;
    }
  }

  // Removed isAuthenticated method as AuthContext uses Supabase listener now
}

export default AuthService.getInstance();
