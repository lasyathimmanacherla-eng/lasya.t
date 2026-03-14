'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { getSocket } from '@/lib/socket';
import StatusBadge from '@/components/StatusBadge';

const formatDate = (dateString) => {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  }).format(new Date(dateString));
};

export default function TrackPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('phone'); // 'phone' or 'id'
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Single complaint view state
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [history, setHistory] = useState([]);

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    setError('');
    setResults(null);
    setSelectedComplaint(null);

    try {
      if (searchType === 'id') {
        const res = await fetch(`/api/complaints/find/${searchQuery.trim()}`);
        if (res.ok) {
          const data = await res.json();
          setSelectedComplaint(data.complaint);
          setHistory(data.history);
        } else {
          setError('Complaint not found. Please check the ID.');
        }
      } else {
        const res = await fetch(`/api/complaints/track/${searchQuery.trim()}`);
        if (res.ok) {
          const data = await res.json();
          if (data.complaints.length > 0) {
            setResults(data.complaints);
          } else {
            setError('No complaints found for this phone number.');
          }
        } else {
          setError('Failed to fetch complaints.');
        }
      }
    } catch (err) {
      setError('A network error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const viewDetails = async (id) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/complaints/find/${id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedComplaint(data.complaint);
        setHistory(data.history);
      }
    } catch (err) {
      setError('Failed to fetch details.');
    } finally {
      setLoading(false);
    }
  };

  // Real-time updates
  useEffect(() => {
    const socket = getSocket();
    
    socket.on('complaint-updated', ({ complaint_id, new_status, complaint }) => {
      // Update selected complaint if currently viewing
      if (selectedComplaint && selectedComplaint.complaint_id === complaint_id) {
        setSelectedComplaint(complaint);
        // Refresh history
        viewDetails(complaint_id);
      }
      
      // Update list if showing list
      if (results) {
        setResults(prev => prev.map(c => 
          c.complaint_id === complaint_id ? complaint : c
        ));
      }
    });

    return () => {
      socket.off('complaint-updated');
    };
  }, [selectedComplaint, results]);

  return (
    <div className="container" style={{ maxWidth: '800px' }}>
      <div className="track-search">
        <h1>Track Your Complaint</h1>
        <p>Enter your 10-digit mobile number or your unique Complaint ID to check the real-time status.</p>
        
        <form onSubmit={handleSearch} className="card" style={{ padding: '24px', margin: '0 auto', textAlign: 'left' }}>
          <div className="search-row">
            <select 
              className="form-select" 
              style={{ width: '160px' }}
              value={searchType}
              onChange={(e) => setSearchType(e.target.value)}
            >
              <option value="phone">Phone Number</option>
              <option value="id">Complaint ID</option>
            </select>
            
            <input 
              type={searchType === 'phone' ? 'tel' : 'text'}
              className="form-input"
              placeholder={searchType === 'phone' ? 'e.g., 9876543210' : 'e.g., FMC-2026-A1B2C3D4'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              required
            />
            
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Searching...' : 'Track Status'}
            </button>
          </div>
          {error && <div className="form-error" style={{ marginTop: '12px', textAlign: 'center' }}>{error}</div>}
        </form>
      </div>

      {loading && !results && !selectedComplaint && (
        <div className="loading-spinner"><div className="spinner"></div></div>
      )}

      {/* List View (search by phone) */}
      {results && !selectedComplaint && (
        <div>
          <h3 style={{ marginBottom: '16px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>
            Found {results.length} complaints for {searchQuery}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {results.map((complaint) => (
              <div key={complaint.complaint_id} className="card" style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.8rem', color: '#6b7280', fontFamily: 'monospace', marginBottom: '4px' }}>{complaint.complaint_id}</div>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '1.1rem' }}>{complaint.title}</h4>
                  <div style={{ display: 'flex', gap: '12px', fontSize: '0.85rem', color: '#6b7280' }}>
                    <span>📍 {complaint.locality}</span>
                    <span>📅 {formatDate(complaint.created_at)}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' }}>
                  <StatusBadge status={complaint.status} />
                  <button className="btn btn-outline btn-sm" onClick={() => viewDetails(complaint.complaint_id)}>
                    View Timeline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detail View (Timeline) */}
      {selectedComplaint && (
        <div>
          {results && (
            <button 
              className="btn btn-sm" 
              style={{ background: '#f3f4f6', color: '#374151', marginBottom: '16px' }}
              onClick={() => setSelectedComplaint(null)}
            >
              ← Back to list
            </button>
          )}

          <div className="card" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
              <div>
                <div style={{ fontSize: '0.85rem', color: '#6b7280', fontFamily: 'monospace', marginBottom: '8px' }}>
                  ID: {selectedComplaint.complaint_id}
                </div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 8px 0', color: '#1f2937' }}>
                  {selectedComplaint.title}
                </h2>
                <p style={{ color: '#4b5563', margin: 0 }}>Category: {selectedComplaint.category}</p>
              </div>
              <StatusBadge status={selectedComplaint.status} />
            </div>

            <div style={{ background: '#f9fafb', padding: '16px', borderRadius: '8px', marginBottom: '32px', display: 'flex', flexWrap: 'wrap', gap: '24px' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 }}>LOCATION</div>
                <div>{selectedComplaint.locality}, {selectedComplaint.zone}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 }}>ASSIGNED TO</div>
                <div>{selectedComplaint.department || 'Awaiting assignment'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280', fontWeight: 600 }}>REPORTED ON</div>
                <div>{formatDate(selectedComplaint.created_at)}</div>
              </div>
            </div>

            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '20px', color: '#1f2937' }}>
              Resolution Timeline
            </h3>

            {(selectedComplaint.status === 'Resolved' || selectedComplaint.status === 'Rejected') && (
              <div className={`toast ${selectedComplaint.status === 'Resolved' ? 'success' : 'error'}`} style={{ position: 'relative', bottom: 'auto', right: 'auto', marginBottom: '32px', maxWidth: '100%' }}>
                <span style={{ fontSize: '1.5rem' }}>{selectedComplaint.status === 'Resolved' ? '✅' : '❌'}</span>
                <div>
                  <div style={{ fontWeight: 700 }}>This issue has been {selectedComplaint.status.toLowerCase()}</div>
                  <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>{selectedComplaint.admin_remarks || 'No official remarks provided.'}</div>
                </div>
              </div>
            )}

            <div className="timeline">
              {history.slice().reverse().map((item, index) => (
                <div key={item.id} className={`timeline-item ${item.new_status.toLowerCase().replace(' ', '-')}`}>
                  <div className="timeline-date">{formatDate(item.created_at)}</div>
                  <div className="timeline-status">Status changed to: {item.new_status}</div>
                  {item.remarks && (
                    <div className="timeline-remarks">"{item.remarks}" - {item.changed_by}</div>
                  )}
                </div>
              ))}
            </div>

            {selectedComplaint.image_path && (
              <div style={{ marginTop: '32px' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '12px' }}>Attached Photo</h4>
                <img 
                  src={`http://localhost:3001${selectedComplaint.image_path}`} 
                  alt="Issue" 
                  style={{ maxWidth: '100%', borderRadius: '8px', border: '1px solid #e5e7eb' }} 
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
