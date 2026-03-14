'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Next.js
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom colored icons based on status
const createIcon = (color) => {
  return new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });
};

const ICONS = {
  'Pending': createIcon('orange'),
  'In Progress': createIcon('blue'),
  'Resolved': createIcon('green'),
  'Rejected': createIcon('red'),
  'Default': createIcon('violet')
};

function LocationPicker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      if (setPosition) {
        setPosition(e.latlng);
      }
    },
  });

  return position ? (
    <Marker position={position} icon={ICONS['Default']}>
      <Popup>Selected Location</Popup>
    </Marker>
  ) : null;
}

const ZONE_COORDINATES = {
  "Secunderabad Zone": [17.4447, 78.4984],
  "Khairatabad Zone": [17.4107, 78.4528],
  "Kukatpally Zone": [17.4849, 78.4069],
  "LB Nagar Zone": [17.3488, 78.5524],
  "Charminar Zone": [17.3616, 78.4747],
  "Serilingampally Zone": [17.4414, 78.3582]
};

export default function MapWrapper({ 
  complaints = [], 
  center = [17.385, 78.4867], // Hyderabad default
  zoom = 11,
  height = '400px',
  pickerMode = false,
  selectedPosition = null,
  onPositionSelect = null
}) {
  
  return (
    <div className="map-container" style={{ height, width: '100%' }}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {pickerMode && (
          <LocationPicker position={selectedPosition} setPosition={onPositionSelect} />
        )}

        {!pickerMode && complaints.map((complaint) => {
          // Provide fallback coordinates near the complaint's specific Zone if not pinned by user
          // Add slight jitter (approx 1-2km) so multiple unpinned complaints in the same zone don't fully overlap
          const baseLat = ZONE_COORDINATES[complaint.zone]?.[0] || 17.385;
          const baseLng = ZONE_COORDINATES[complaint.zone]?.[1] || 78.4867;
          
          const lat = complaint.latitude || (baseLat + (Math.random() - 0.5) * 0.02);
          const lng = complaint.longitude || (baseLng + (Math.random() - 0.5) * 0.02);
          
          return (
            <Marker 
              key={`${complaint.complaint_id}-${complaint.status}`} 
              position={[lat, lng]}
              icon={ICONS[complaint.status] || ICONS['Default']}
            >
              <Popup>
                <div style={{ maxWidth: '200px' }}>
                  <h4 style={{ margin: '0 0 5px 0', fontSize: '14px' }}>{complaint.title}</h4>
                  <p style={{ margin: '0 0 5px 0', fontSize: '12px' }}>{complaint.locality}, {complaint.zone}</p>
                  <div style={{ 
                    display: 'inline-block', 
                    padding: '2px 8px', 
                    borderRadius: '12px',
                    fontSize: '11px',
                    backgroundColor: complaint.status === 'Resolved' ? '#d1fae5' : 
                                   complaint.status === 'Pending' ? '#fef3c7' : '#dbeafe',
                    color: complaint.status === 'Resolved' ? '#065f46' : 
                           complaint.status === 'Pending' ? '#92400e' : '#1e40af'
                  }}>
                    {complaint.status}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
