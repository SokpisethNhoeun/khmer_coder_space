'use client';

import { useCallback, useState } from 'react';
import { apiPost } from '@/lib/client/fetcher';

/** Staff logout: POST /api/auth/logout, then a full page load to the staff login. */
export function useLogout() {
  const [pending, setPending] = useState(false);
  const logout = useCallback(async () => {
    if (pending) return;
    setPending(true);
    try {
      await apiPost<unknown>('/api/auth/logout', {});
      window.location.assign('/staff/login');
    } catch {
      setPending(false);
    }
  }, [pending]);
  return { logout, pending };
}
