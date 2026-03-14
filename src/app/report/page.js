'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import MapView from '@/components/MapView';

function ReportForm() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || '';

  const [categories, setCategories] = useState([]);
  const [zones, setZones] = useState([]);
  const [localities, setLocalities] = useState([]);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: initialCategory,
    zone: '',
    locality: '',
    reporter_name: '',
    reporter_phone: '',
    reporter_email: '',
  });
  
  const [position, setPosition] = useState(null);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Fetch categories and zones
    Promise.all([
      fetch('/api/config/categories').then(res => res.json()),
      fetch('/api/config/zones').then(res => res.json())
    ]).then(([catsData, zonesData]) => {
      setCategories(catsData.categories);
      setZones(zonesData.zones);
    }).catch(err => {
      console.error("Failed to load config", err);
    });
  }, []);

  const handleZoneChange = (e) => {
    const selectedZone = e.target.value;
    setFormData({ ...formData, zone: selectedZone, locality: '' });
    
    const zoneObj = zones.find(z => z.name === selectedZone);
    if (zoneObj) {
      setLocalities(zoneObj.localities);
    } else {
      setLocalities([]);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Image size must be less than 5MB');
        return;
      }
      setImage(file);
      setPreview(URL.createObjectURL(file));
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = new FormData();
      Object.keys(formData).forEach(key => {
        data.append(key, formData[key]);
      });
      
      if (position) {
        data.append('latitude', position.lat);
        data.append('longitude', position.lng);
      }
      
      if (image) {
        data.append('image', image);
      }

      const res = await fetch('/api/complaints', {
        method: 'POST',
        body: data,
      });

      const result = await res.json();

      if (res.ok) {
        setSuccess(result.complaint_id);
      } else {
        setError(result.detail || 'Failed to submit complaint');
      }
    } catch (err) {
      setError('A network error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="modal-overlay">
        <div className="modal">
          <div className="modal-icon">✅</div>
          <h2>Issue Reported Successfully!</h2>
          <p>Thank you for submitting your civic issue. Your complaint ID is:</p>
          <div className="complaint-id-display">{success}</div>
          <p>Please save this ID to track the status of your complaint.</p>
          <div style={{ marginTop: '24px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={() => window.location.href = '/track'}>
              Track Status
            </button>
            <button className="btn btn-outline" onClick={() => window.location.href = '/'}>
              Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '800px' }}>
      <div className="section-header text-center">
        <h2>Report a Civic Issue</h2>
        <p>Fill out the details below to notify municipal authorities.</p>
      </div>

      <div className="card">
        <form className="card-body" onSubmit={handleSubmit}>
          {error && (
            <div className="toast error" style={{ position: 'relative', bottom: 'auto', right: 'auto', marginBottom: '24px', width: '100%' }}>
              ⚠️ {error}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Issue Category *</label>
            <select 
              className="form-select" 
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              required
            >
              <option value="">Select Category</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Issue Title *</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="E.g., Large pothole on main road"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              required
              minLength={5}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea 
              className="form-textarea" 
              placeholder="Provide more details about the issue..."
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              required
              minLength={10}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Zone *</label>
              <select 
                className="form-select" 
                value={formData.zone}
                onChange={handleZoneChange}
                required
              >
                <option value="">Select Zone</option>
                {zones.map(z => <option key={z.name} value={z.name}>{z.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Locality *</label>
              <select 
                className="form-select" 
                value={formData.locality}
                onChange={(e) => setFormData({...formData, locality: e.target.value})}
                required
                disabled={!formData.zone}
              >
                <option value="">Select Locality</option>
                {localities.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Pin Location on Map (Optional)</label>
            <p style={{ fontSize: '0.8rem', color: '#6b7280', marginBottom: '8px' }}>
              Click on the map to place a pin at the exact issue location.
            </p>
            <div style={{ height: '300px', borderRadius: '10px', overflow: 'hidden', border: '2px solid #e5e7eb' }}>
              <MapView 
                pickerMode={true} 
                selectedPosition={position} 
                onPositionSelect={setPosition} 
                height="300px" 
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Upload Photo (Optional)</label>
            <label className={`file-upload ${preview ? 'has-file' : ''}`}>
              <input 
                type="file" 
                accept="image/*" 
                style={{ display: 'none' }} 
                onChange={handleImageChange}
              />
              {!preview ? (
                <>
                  <div className="file-upload-icon">📸</div>
                  <div className="file-upload-text">Click to upload a clear photo of the issue</div>
                  <div style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '4px' }}>Max 5MB</div>
                </>
              ) : (
                <div>
                  <div style={{ color: '#10b981', fontWeight: 'bold' }}>✓ Image Selected</div>
                  <img src={preview} alt="Preview" className="file-preview" />
                  <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '8px' }}>Click to change</div>
                </div>
              )}
            </label>
          </div>

          <hr style={{ margin: '32px 0', border: 0, borderTop: '1px solid #e5e7eb' }} />

          <h3 style={{ marginBottom: '16px', fontSize: '1.2rem', color: '#1f2937' }}>Your Details</h3>
          
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input 
              type="text" 
              className="form-input" 
              value={formData.reporter_name}
              onChange={(e) => setFormData({...formData, reporter_name: e.target.value})}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Mobile Number *</label>
              <input 
                type="tel" 
                className="form-input" 
                placeholder="10 digit number"
                pattern="[0-9]{10}"
                value={formData.reporter_phone}
                onChange={(e) => setFormData({...formData, reporter_phone: e.target.value})}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email (Optional)</label>
              <input 
                type="email" 
                className="form-input" 
                value={formData.reporter_email}
                onChange={(e) => setFormData({...formData, reporter_email: e.target.value})}
              />
            </div>
          </div>

          <div style={{ marginTop: '32px' }}>
            <button 
              type="submit" 
              className="btn btn-primary btn-lg" 
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div style={{ width: '20px', height: '20px', border: '3px solid #fff', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                  Submitting...
                </>
              ) : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<div className="loading-spinner"><div className="spinner"></div></div>}>
      <ReportForm />
    </Suspense>
  );
}
