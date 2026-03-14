'use client';

import { useState, useEffect } from 'react';
import { getSocket } from '@/lib/socket';
import ComplaintCard from '@/components/ComplaintCard';
import MapView from '@/components/MapView';

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [categories, setCategories] = useState([]);
  const [zones, setZones] = useState([]);
  
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    zone: '',
    search: '',
    sort: 'newest'
  });
  
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'map'

  useEffect(() => {
    // Fetch config
    Promise.all([
      fetch('/api/config/categories').then(res => res.json()),
      fetch('/api/config/zones').then(res => res.json())
    ]).then(([catsData, zonesData]) => {
      setCategories(catsData.categories);
      setZones(zonesData.zones);
    });
  }, []);

  const fetchComplaints = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });
      
      const res = await fetch(`/api/complaints?${queryParams.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setComplaints(data.complaints);
      }
    } catch (err) {
      console.error('Failed to fetch complaints', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [filters]);

  useEffect(() => {
    const socket = getSocket();
    
    const handleNewComplaint = (complaint) => {
      // Background refresh without wiping the screen
      fetchComplaints(false);
    };

    const handleUpdatedComplaint = ({ complaint_id, complaint }) => {
      setComplaints(prev => prev.map(c => c.complaint_id === complaint_id ? complaint : c));
    };

    socket.on('new-complaint', handleNewComplaint);
    socket.on('complaint-updated', handleUpdatedComplaint);

    return () => {
      socket.off('new-complaint', handleNewComplaint);
      socket.off('complaint-updated', handleUpdatedComplaint);
    };
  }, [filters]); // Re-bind if filters change to ensure right closure, or just rely on fetch

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="container">
      <div className="section-header">
        <h2>Public Complaints Feed</h2>
        <p>Explore all reported civic issues across Hyderabad.</p>
      </div>

      <div className="filter-bar">
        <input 
          type="text" 
          className="form-input" 
          placeholder="Search issue or location..."
          value={filters.search}
          onChange={(e) => handleFilterChange('search', e.target.value)}
          style={{ flex: 1 }}
        />
        
        <select 
          className="form-select"
          value={filters.status}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select 
          className="form-select"
          value={filters.category}
          onChange={(e) => handleFilterChange('category', e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <select 
          className="form-select"
          value={filters.zone}
          onChange={(e) => handleFilterChange('zone', e.target.value)}
        >
          <option value="">All Zones</option>
          {zones.map(z => <option key={z.name} value={z.name}>{z.name}</option>)}
        </select>

        <select 
          className="form-select"
          value={filters.sort}
          onChange={(e) => handleFilterChange('sort', e.target.value)}
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>

        <div style={{ display: 'flex', background: '#f3f4f6', borderRadius: '8px', padding: '4px' }}>
          <button 
            className={`btn btn-sm ${viewMode === 'grid' ? '!bg-white shadow-sm' : ''}`}
            style={{ background: viewMode === 'grid' ? '#fff' : 'transparent', color: viewMode === 'grid' ? '#1f2937' : '#6b7280', border: 'none' }}
            onClick={() => setViewMode('grid')}
          >
            Grid View
          </button>
          <button 
            className={`btn btn-sm ${viewMode === 'map' ? '!bg-white shadow-sm' : ''}`}
            style={{ background: viewMode === 'map' ? '#fff' : 'transparent', color: viewMode === 'map' ? '#1f2937' : '#6b7280', border: 'none' }}
            onClick={() => setViewMode('map')}
          >
            Map View
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-spinner"><div className="spinner"></div></div>
      ) : complaints.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <h3>No complaints found</h3>
          <p>Try adjusting your search filters to find what you're looking for.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="complaints-grid">
          {complaints.map(complaint => (
            <ComplaintCard key={complaint.complaint_id} complaint={complaint} />
          ))}
        </div>
      ) : (
        <div style={{ height: '600px', borderRadius: '16px', overflow: 'hidden', border: '2px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
          <MapView complaints={complaints} height="600px" />
        </div>
      )}
    </div>
  );
}
