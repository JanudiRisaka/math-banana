// Manages global user profile state and statistics, providing functions to fetch and update user data.
import { createContext, useCallback, useContext, useState } from 'react';
import axios from 'axios';

const UserContext = createContext();

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true
});

api.interceptors.response.use(undefined, error => Promise.reject(
  Object.assign(new Error(error.response?.data?.message || error.message), { status: error.response?.status })
));

export function UserProvider({ children }) {
  const [userProfile, setUserProfile] = useState(null);
  const [userStats, setUserStats] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchUserProfile = useCallback(async (signal) => {
    setLoading(true);
    setUserProfile(null);
    setUserStats(null);
    try {
      const { data } = await api.get('/api/user/profile', { signal });
      if (!data.success) {
        throw Object.assign(new Error(data.message || 'Please sign in again.'), { status: 401 });
      }
      if (signal?.aborted) return;
      setUserProfile(data.user);
      setUserStats(data.stats);
      return data;
    } catch (error) {
      if (signal?.aborted) return;
      throw error;
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  const validateAvatarUrl = (url) => {
    try {
      const validProtocols = ['http:', 'https:', 'data:'];
      const parsedUrl = new URL(url);
      return validProtocols.includes(parsedUrl.protocol);
    } catch {
      return false;
    }
  };

  const updateProfileData = async (updateData) => {
    setLoading(true);
    try {
      if (updateData.avatar && !validateAvatarUrl(updateData.avatar)) {
        throw new Error('Invalid avatar URL format');
      }

      const { data } = await api.put('/api/user/profile', updateData);
      setUserProfile(prev => ({ ...prev, ...data.user }));
      if (data.stats) setUserStats(data.stats);
      return data.user;
    } finally {
      setLoading(false);
    }
  };

  const updateAvatar = async (avatarUrl) => {
    return updateProfileData({ avatar: avatarUrl });
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
      clearUserData();
    } catch (err) {
      throw new Error(err.message || 'Logout failed');
    }
  };

  const deleteAccount = async () => {
    setLoading(true);
    try {
      await api.delete('/api/user/profile');
      clearUserData();
      return true;
    } catch (err) {
      throw new Error(err.message || 'Account deletion failed');
    } finally {
      setLoading(false);
    }
  };

  const clearUserData = () => {
    setUserProfile(null);
    setUserStats(null);
    ['user', 'token', 'gameState', 'gameProgress', 'lastGameSession'].forEach(
      key => localStorage.removeItem(key)
    );
  };

  const value = {
    userProfile,
    userStats,
    loading,
    fetchUserProfile,
    updateProfile: updateProfileData,
    updateAvatar,
    deleteAccount,
    logout
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}

export const useUser = () => useContext(UserContext);