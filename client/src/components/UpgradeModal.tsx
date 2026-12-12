import { useEffect } from 'react';
import { useRouter } from 'next/router';

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Compatibility wrapper: redirects all legacy UpgradeModal triggers
 * to the dedicated full-page /upgrade experience.
 */
export function UpgradeModal({ open, onOpenChange }: UpgradeModalProps) {
  const router = useRouter();

  useEffect(() => {
    router.prefetch('/upgrade');
  }, [router]);

  useEffect(() => {
    if (open) {
      onOpenChange(false);
      if (router.pathname !== '/upgrade') {
        router.push('/upgrade');
      }
    }
  }, [open, onOpenChange, router]);

  return null;
}
