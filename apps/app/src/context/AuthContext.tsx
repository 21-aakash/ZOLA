import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getStoredToken, isApiConfigured, setStoredToken } from '../lib/api/client';
import { fetchCurrentUser, type AuthUser } from '../lib/auth/authService';
import { DEMO_USER, demoGetProfile, isDemoMode, setDemoMode } from '../lib/demo/demoStore';
import { getUserProfile } from '../lib/profile/profileService';
import { clearQueryCache } from '../lib/query/queryClient';
import type { UserProfileRow } from '../lib/supabase/types';

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: AuthUser | null;
  profile: UserProfileRow | null;
  setSessionUser: (user: AuthUser, token: string) => Promise<void>;
  enterDemoMode: () => void;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  configured: true,
  loading: true,
  user: null,
  profile: null,
  setSessionUser: async () => {},
  enterDemoMode: () => {},
  logout: () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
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

  const enterDemoMode = useCallback(() => {
    setDemoMode(true);
    setUser(DEMO_USER);
    setProfile(demoGetProfile());
  }, []);

  const logout = useCallback(() => {
    setDemoMode(false);
    setStoredToken(null);
    clearQueryCache(queryClient);
    setUser(null);
    setProfile(null);
  }, [queryClient]);

  useEffect(() => {
    if (isDemoMode()) {
      setUser(DEMO_USER);
      setProfile(demoGetProfile());
      setLoading(false);
      return;
    }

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
        enterDemoMode,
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
