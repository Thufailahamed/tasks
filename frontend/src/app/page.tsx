'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LandingPage } from './components/LandingPage';

export default function RootPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('tms_token');
    if (token) {
      router.replace('/dashboard');
    } else {
      setLoading(false);
    }
  }, [router]);

  if (loading) {
    return (
      <div className="authPageCenter" style={{ minHeight: '100vh' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>Loading AuraTask Workspace…</p>
      </div>
    );
  }

  return <LandingPage />;
}
