'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '@/lib/socket';
import StatsCard from '@/components/StatsCard';
import StatusBadge from '@/components/StatusBadge';
import MapView from '@/components/MapView';

const formatDate = (dateString) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  }).format(new Date(dateString));
};

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [statuses, setStatuses] = useState([]);

  // Auth guard
  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('admin_auth') !== 'true') {
      router.push('/admin');
    }
  }, [router]);

  useEffect(() => {
    fetch('/api/config/statuses')
      .then(res => res.json())
      .then(data => setStatuses(data.statuses));
      
    fetchData();

    // Setup Socket.IO
    const socket = getSocket();
    
    socket.on('new-complaint', () => {
      fetchData(); // Refresh all data on new complaint
    });

    socket.on('complaint-updated', ({ complaint_id, complaint }) => {
      // Don't auto-refresh the whole table to avoid losing admin's place, 
      // just update the specific row and stats
      setComplaints(prev => prev.map(c => c.complaint_id === complaint_id ? complaint : c));
      
      // Fetch just stats to keep them accurate
      fetch('/api/admin/stats')
        .then(res => res.json())
        .then(data => setStats(data));
    });

    return () => {
      socket.off('new-complaint');
      socket.off('complaint-updated');
    };
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, complaintsRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/complaints?limit=100') // Fetch top 100 for dashboard
      ]);
      
      if (statsRes.ok && complaintsRes.ok) {
        setStats(await statsRes.json());
        const cData = await complaintsRes.json();
        setComplaints(cData.complaints);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (complaintId, newStatus, currentRemarks) => {
    const defaultRemarks = {
      'In Progress': 'Assigned to field team. Inspection scheduled.',
      'Resolved': 'Issue has been successfully resolved.',
      'Rejected': 'Complaint rejected. Invalid or outside jurisdiction.',
      'Pending': 'Complaint received and awaiting assignment.'
    };
    
    // Provide a default remark if none is typed yet
    const finalRemarks = currentRemarks || defaultRemarks[newStatus] || 'Status updated automatically.';
    
    setUpdatingId(complaintId);
    try {
      const res = await fetch(`/api/complaints/${complaintId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          admin_remarks: finalRemarks
        })
      });
      
      if (!res.ok) {
        alert('Failed to update status');
      }
      // Socket will handle the UI update
    } catch (err) {
      alert('Network error while updating status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('admin_auth');
    router.push('/admin');
  };

  if (loading && !stats) {
    return <div className="loading-spinner"><div className="spinner"></div></div>;
  }

  return (
    <div className="container" style={{ maxWidth: '1400px' }}>
      <div className="admin-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, color: '#fff' }}>Admin Dashboard</h1>
          <p style={{ margin: '4px 0 0 0', color: '#c5cae9' }}>Hyderabad Municipal Corporation Portal Management</p>
        </div>
        <button onClick={handleLogout} className="btn btn-secondary btn-sm">
          Logout
        </button>
      </div>

      {stats && (
        <div className="stats-grid">
          <StatsCard title="Total Complaints" count={stats.total} type="total" />
          <StatsCard title="Pending" count={stats.pending} type="pending" />
          <StatsCard title="In Progress" count={stats.in_progress} type="in_progress" />
          <StatsCard title="Resolved" count={stats.resolved} type="resolved" />
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '32px', marginBottom: '32px' }}>
        <div className="card">
          <div className="card-body">
            <h3 style={{ marginBottom: '16px', color: '#1f2937' }}>City Overview</h3>
            <div style={{ height: '400px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e5e7eb' }}>
              {/* Only rendering map if complaints exist to avoid react-leaflet errors */}
              {complaints?.length > 0 ? (
                 <MapView complaints={complaints} height="400px" />
              ) : (
                <div style={{display:'flex', height:'100%', alignItems:'center', justifyContent:'center'}}>Loading Map...</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ color: '#1f2937' }}>Recent Complaints Management</h3>
            <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>Showing Top 100</span>
          </div>
          
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID / Date</th>
                  <th>Issue Details</th>
                  <th>Location</th>
                  <th>Contact</th>
                  <th>Status Workflow</th>
                  <th>Remarks (Editable)</th>
                </tr>
              </thead>
              <tbody>
                {complaints.map(complaint => (
                  <tr key={complaint.complaint_id}>
                    <td>
                      <div className="complaint-id">{complaint.complaint_id}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px' }}>
                        {formatDate(complaint.created_at)}
                      </div>
                    </td>
                    <td style={{ maxWidth: '250px' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '4px' }}>{complaint.title}</div>
                      <div style={{ fontSize: '0.8rem', color: '#4f46e5', fontWeight: 600 }}>{complaint.category}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.9rem' }}>{complaint.locality}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{complaint.zone}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem' }}>{complaint.reporter_name}</div>
                      <div style={{ fontSize: '0.8rem', color: '#6b7280', fontFamily: 'monospace' }}>{complaint.reporter_phone}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
                        <StatusBadge status={complaint.status} />
                        <select 
                          className="action-select"
                          value={complaint.status}
                          disabled={updatingId === complaint.complaint_id}
                          onChange={(e) => {
                            // Find the text input relative to this row for remarks
                            const tr = e.target.closest('tr');
                            const input = tr.querySelector('.remarks-input');
                            handleStatusUpdate(complaint.complaint_id, e.target.value, input.value);
                          }}
                        >
                          {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                    </td>
                    <td style={{ minWidth: '200px' }}>
                      <textarea 
                        className="remarks-input" 
                        rows="2" 
                        defaultValue={complaint.admin_remarks || ''}
                        placeholder="Add remarks before changing status..."
                        disabled={updatingId === complaint.complaint_id}
                        onBlur={(e) => {
                          if (e.target.value !== (complaint.admin_remarks || '')) {
                             // Optional: Auto-save remarks without changing status
                             fetch(`/api/complaints/${complaint.complaint_id}/status`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  status: complaint.status,
                                  admin_remarks: e.target.value
                                })
                              });
                          }
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
