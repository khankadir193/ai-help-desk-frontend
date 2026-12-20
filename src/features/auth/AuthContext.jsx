import { useEffect, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AuthContext, AUTH_QUERY_KEY } from './authContextInstance';
import authService from './services/authService';

export default function AuthProvider({ children }) {
  const queryClient = useQueryClient();

  // Fetch session profile on app load & restore session
  const {
    data: user = null,
    isLoading,
  } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      try {
        return await authService.getMe();
      } catch (err) {
        // If unauthenticated (401), resolve cleanly to null without throwing
        if (err?.status === 401 || err?.response?.status === 401) {
          return null;
        }
        throw err;
      }
    },
    staleTime: 1000 * 60 * 2, // 2 minutes for mount deduplication
    retry: false,
    // Refresh effective permissions on focus/interval only while authenticated
    // so unauthenticated screens do not repeatedly fire /auth/me -> 401.
    refetchOnWindowFocus: (query) => (query.state.data ? 'always' : false),
    refetchInterval: (query) => (query.state.data ? 1000 * 60 * 3 : false),
  });

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: authService.login,
    onSuccess: (res) => {
      // Only hydrate user cache when authentication completed (not pending 2FA challenge)
      if (res && !res.requires_2fa && res.id) {
        queryClient.setQueryData(AUTH_QUERY_KEY, res);
      }
    },
  });

  const verify2faMutation = useMutation({
    mutationFn: authService.verifyLogin2fa,
    onSuccess: (res) => {
      if (res?.user?.id) {
        queryClient.setQueryData(AUTH_QUERY_KEY, res.user);
      }
    },
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: authService.logout,
    onSettled: () => {
      // Clear server state cache and reset user to null
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      queryClient.clear();
    },
  });

  // Compute initials from name or fallback
  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // Adapter methods for backward compatibility with components using signIn, signUp, signOut
  const signIn = useCallback(
    async (email, password) => {
      try {
        const res = await loginMutation.mutateAsync({ email, password });
        if (res?.requires_2fa) {
          return { ok: true, requires2fa: true, method: res.method || 'totp' };
        }
        return { ok: true, user: res };
      } catch (err) {
        const errorMsg =
          err?.userMessage ||
          err?.response?.data?.message ||
          'Invalid email or password.';
        return { ok: false, error: errorMsg };
      }
    },
    [loginMutation]
  );

  const verify2faLogin = useCallback(
    async (code) => {
      try {
        const res = await verify2faMutation.mutateAsync(code);
        return {
          ok: true,
          user: res.user,
          usedRecoveryCode: res.used_recovery_code,
          recoveryCodesRemaining: res.recovery_codes_remaining,
        };
      } catch (err) {
        const errorMsg =
          err?.userMessage ||
          err?.response?.data?.message ||
          'Invalid verification code.';
        return { ok: false, error: errorMsg };
      }
    },
    [verify2faMutation]
  );

  const signUp = useCallback(
    async ({ name, email, password }) => {
      try {
        const registeredUser = await authService.register({ name, email, password });
        // Attempt immediate login after registration
        const loggedInUser = await loginMutation.mutateAsync({ email, password });
        return { ok: true, user: loggedInUser || registeredUser };
      } catch (err) {
        const errorMsg =
          err?.userMessage ||
          err?.response?.data?.message ||
          'Registration failed.';
        return { ok: false, error: errorMsg };
      }
    },
    [loginMutation]
  );

  const signOut = useCallback(async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // Handled in mutation
    }
  }, [logoutMutation]);

  // Listen to session expiry, permission-denied, and window focus events
  useEffect(() => {
    const handleSessionExpired = () => {
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      queryClient.clear();
    };

    const handlePermissionDenied = () => {
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    };

    let lastFocusRefreshAt = 0;
    const handleWindowFocus = () => {
      if (!queryClient.getQueryData(AUTH_QUERY_KEY)) return;
      const now = Date.now();
      if (now - lastFocusRefreshAt < 2000) return;
      lastFocusRefreshAt = now;
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    };

    window.addEventListener('auth:session-expired', handleSessionExpired);
    window.addEventListener('auth:permission-denied', handlePermissionDenied);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.removeEventListener('auth:session-expired', handleSessionExpired);
      window.removeEventListener('auth:permission-denied', handlePermissionDenied);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [queryClient]);

  // Enhanced user object with initials
  const userWithInitials = useMemo(() => {
    if (!user) return null;
    return {
      ...user,
      initials: user.initials || getInitials(user.name),
    };
  }, [user]);

  const value = useMemo(
    () => ({
      user: userWithInitials,
      role: userWithInitials?.role || null,
      isAuthenticated: Boolean(userWithInitials),
      isLoading,
      signIn,
      verify2faLogin,
      signUp,
      signOut,
    }),
    [userWithInitials, isLoading, signIn, verify2faLogin, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { AuthProvider };
