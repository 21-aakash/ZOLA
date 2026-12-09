import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { getStoredToken, isApiConfigured, setStoredToken } from '../lib/api/client';
import { fetchCurrentUser, type AuthUser } from '../lib/auth/authService';
import { getUserProfile } from '../lib/profile/profileService';
import type { UserProfileRow } from '../lib/supabase/types';

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: AuthUser | null;
  profile: UserProfileRow | null;
  setSessionUser: (user: AuthUser, token: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  configured: true,
  loading: true,
  user: null,
  profile: null,
  setSessionUser: async () => {},
  logout: () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isApiConfigured();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfileRow | null>(null);

  const refreshProfile = useCallback(async () => {
    try {
      const p = await getUserProfile();
      setProfile(p);
    } catch {
      setProfile(null);
    }
  }, []);

  const setSessionUser = useCallback(
    async (nextUser: AuthUser, token: string) => {
      setStoredToken(token);
      setUser(nextUser);
      await refreshProfile();
    },
    [refreshProfile],
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setProfile(null);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    fetchCurrentUser()
      .then(async (u) => {
        setUser(u);
        await refreshProfile();
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [refreshProfile]);

  return (
    <AuthContext.Provider
      value={{
        configured,
        loading,
        user,
        profile,
        setSessionUser,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
