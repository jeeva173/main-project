import { createContext, useContext, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { authService } from '../services';
import { setUser as setReduxUser, setLoading as setReduxLoading, setError as setReduxError, logout as reduxLogout } from '../redux/slices/authSlice';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const { user, loading, error, isAuthenticated } = useSelector(state => state.auth);

  // Fetch fresh user data from API on mount to keep role and other fields in sync
  useEffect(() => {
    const syncUserData = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        dispatch(setReduxLoading(false));
        return;
      }
      
      try {
        const response = await authService.getCurrentUser();
        if (response.user) {
          dispatch(setReduxUser(response.user));
        }
      } catch (err) {
        // Token might be expired or invalid — log the user out
        console.error('Failed to sync user data:', err);
        dispatch(reduxLogout());
        authService.logout();
      } finally {
        dispatch(setReduxLoading(false));
      }
    };

    syncUserData();
  }, [dispatch]);

  // Login function
  const login = async (email, password) => {
    dispatch(setReduxLoading(true));
    dispatch(setReduxError(null));
    
    try {
      // Call the auth service login method
      const response = await authService.login(email, password);
      
      // Store user in Redux state
      dispatch(setReduxUser(response.user));
      
      return response.user;
    } catch (err) {
      dispatch(setReduxError(err.message || 'Failed to login'));
      throw err;
    } finally {
      dispatch(setReduxLoading(false));
    }
  };

  // Register function
  const register = async (userData) => {
    dispatch(setReduxLoading(true));
    dispatch(setReduxError(null));
    
    try {
      // Call the auth service register method
      const response = await authService.register(userData);
      return response;
    } catch (err) {
      dispatch(setReduxError(err.message || 'Failed to register'));
      throw err;
    } finally {
      dispatch(setReduxLoading(false));
    }
  };

  // Logout function
  const logout = () => {
    dispatch(reduxLogout());
    authService.logout();
  };

  // Google OAuth login/signup
  const googleLogin = async (idToken, college = null) => {
    dispatch(setReduxLoading(true));
    dispatch(setReduxError(null));
    try {
      const response = await authService.googleLogin(idToken, college);
      if (response.success && response.user) {
        dispatch(setReduxUser(response.user));
      }
      return response;
    } catch (err) {
      dispatch(setReduxError(err.message || 'Failed to login with Google'));
      throw err;
    } finally {
      dispatch(setReduxLoading(false));
    }
  };

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    isAuthenticated,
    googleLogin
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;