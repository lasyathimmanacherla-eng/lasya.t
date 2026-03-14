'use client';

import { useState } from 'react';
import Link from 'next/link';
import StatusBadge from './StatusBadge';

const CATEGORY_ICONS = {
  'Roads & Potholes': '🛣️',
  'Garbage / Sanitation': '🗑️',
  'Streetlights': '💡',
  'Water Supply / Leakage': '🚰',
  'Drainage / Sewage': '🚽',
  'Illegal Encroachments': '🚧',
  'Parks & Public Spaces': '🌳',
  'Traffic & Signals': '🚥',
  'Stray Animals': '🐕',
  'Other': '⚠️'
};

export default function ComplaintCard({ complaint }) {
  if (!complaint) return null;
  
  const icon = CATEGORY_ICONS[complaint.category] || '📌';
  
  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(date);
    } catch (e) {
      return dateString;
    }
  };

  return (
    <div className="complaint-card">
      <div className="complaint-card-image">
        {complaint.image_path ? (
          <img src={`http://localhost:3001${complaint.image_path}`} alt={complaint.title} />
        ) : (
          <div>{icon}</div>
        )}
      </div>
      
      <div className="complaint-card-body">
        <div className="complaint-card-category">{complaint.category}</div>
        <h3 className="complaint-card-title">{complaint.title}</h3>
        
        <div className="complaint-card-location">
          <span>📍</span> {complaint.locality}, {complaint.zone}
        </div>
        
        <div className="complaint-card-footer">
          <StatusBadge status={complaint.status} />
          <div className="complaint-card-date">
            {formatDate(complaint.created_at)}
          </div>
        </div>
      </div>
    </div>
  );
}
