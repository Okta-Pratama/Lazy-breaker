import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { takePendingInvite } from '../lib/pending-invite';

/** Setelah masuk & onboarding, kembali ke tautan undangan yang dibuka sebelum login. */
export function PendingInviteRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    const token = takePendingInvite();
    if (token) void navigate(`/invite/${token}`, { replace: true });
  }, [navigate]);
  return null;
}
