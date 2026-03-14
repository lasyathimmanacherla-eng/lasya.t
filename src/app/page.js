'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ComplaintCard from '@/components/ComplaintCard';
import StatsCard from '@/components/StatsCard';
import { getSocket } from '@/lib/socket';

const CATEGORIES = [
  { name: 'Roads & Potholes', icon: '🛣️' },
  { name: 'Garbage / Sanitation', icon: '🗑️' },
  { name: 'Streetlights', icon: '💡' },
  { name: 'Water Supply / Leakage', icon: '🚰' },
  { name: 'Drainage / Sewage', icon: '🚽' },
  { name: 'Traffic & Signals', icon: '🚥' },
];

export default function Home() {
  const [stats, setStats] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('/api/admin/stats');
      if (res.ok) {
        const data = await res.json();
        setStats({
          total: data.total,
          pending: data.pending,
          in_progress: data.in_progress,
          resolved: data.resolved
        });
        setRecentComplaints(data.recent.slice(0, 3)); // Show top 3 recent
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    const socket = getSocket();
    
    socket.on('new-complaint', (complaint) => {
      setRecentComplaints(prev => [complaint, ...prev].slice(0, 3));
      setStats(prev => prev ? { ...prev, total: prev.total + 1, pending: prev.pending + 1 } : null);
    });

    socket.on('complaint-updated', ({ old_status, new_status, complaint }) => {
      setRecentComplaints(prev => 
        prev.map(c => c.complaint_id === complaint.complaint_id ? complaint : c)
      );
      
      setStats(prev => {
        if (!prev) return prev;
        const next = { ...prev };
        
        // Decrement old status count
        if (old_status === 'Pending') next.pending--;
        if (old_status === 'In Progress') next.in_progress--;
        if (old_status === 'Resolved') next.resolved--;
        
        // Increment new status count
        if (new_status === 'Pending') next.pending++;
        if (new_status === 'In Progress') next.in_progress++;
        if (new_status === 'Resolved') next.resolved++;
        
        return next;
      });
    });

    return () => {
      socket.off('new-complaint');
      socket.off('complaint-updated');
    };
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1><span>FixMyCity</span> Hyderabad</h1>
          <p>
            Your active participation makes the city better. Report local civic issues 
            instantly and track their resolution progress transparently.
          </p>
          <div className="hero-buttons">
            <Link href="/report" className="btn btn-primary btn-lg">
              Report an Issue
            </Link>
            <Link href="/complaints" className="btn btn-secondary btn-lg">
              View Public Feed
            </Link>
          </div>
        </div>
      </section>

      <div className="container" style={{ marginTop: '-40px', position: 'relative', zIndex: 10 }}>
        {loading ? (
          <div className="glass-card" style={{ padding: '24px', textAlign: 'center' }}>
            Chargement...
          </div>
        ) : stats ? (
          <div className="stats-grid" style={{ marginBottom: 0 }}>
            <StatsCard title="Total Reports" count={stats.total} type="total" />
            <StatsCard title="Pending" count={stats.pending} type="pending" />
            <StatsCard title="In Progress" count={stats.in_progress} type="in_progress" />
            <StatsCard title="Resolved" count={stats.resolved} type="resolved" />
          </div>
        ) : null}
      </div>

      <div className="container" style={{ marginTop: '64px' }}>
        <div className="section-header">
          <h2>Quick Report by Category</h2>
          <p>Select a category to start your report instantly.</p>
        </div>
        
        <div className="category-grid">
          {CATEGORIES.map((cat) => (
            <Link 
              href={`/report?category=${encodeURIComponent(cat.name)}`} 
              key={cat.name}
              className="category-card"
            >
              <div className="category-card-icon">{cat.icon}</div>
              <div className="category-card-name">{cat.name}</div>
            </Link>
          ))}
        </div>
      </div>

      <div className="container">
        <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <h2>Recent Reports</h2>
            <p>Live feed of civic issues reported by citizens across Hyderabad.</p>
          </div>
          <Link href="/complaints" className="btn btn-outline btn-sm">
            View All
          </Link>
        </div>

        {loading ? (
          <div className="loading-spinner"><div className="spinner"></div></div>
        ) : recentComplaints.length > 0 ? (
          <div className="complaints-grid">
            {recentComplaints.map(complaint => (
              <ComplaintCard key={complaint.complaint_id} complaint={complaint} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h3>No recent reports</h3>
            <p>Be the first to report an issue in your area.</p>
          </div>
        )}
      </div>
    </>
  );
}
