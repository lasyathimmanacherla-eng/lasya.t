'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import map components to avoid SSR issues
const Map = dynamic(
  () => import('./MapWrapper'),
  { 
    ssr: false,
    loading: () => <div className="loading-spinner"><div className="spinner"></div></div>
  }
);

export default function MapView(props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return <Map {...props} />;
}
