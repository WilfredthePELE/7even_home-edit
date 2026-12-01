/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Search map with property markers.
 * Uses OpenStreetMap via iframe (free, no API key needed).
 */

import React from 'react';
import { MapPin, AlertTriangle } from 'lucide-react';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const HAS_KEY = !!API_KEY && !API_KEY.includes('DUMMY') && API_KEY.length > 20;

interface SearchMapProps {
  properties: any[];
}

export default function SearchMap({ properties }: SearchMapProps) {
  const validProps = properties.filter(p => p.lat && p.lng);

  // No properties
  if (validProps.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-gray-50 p-8 text-center">
        <MapPin size={48} className="text-gray-300 mb-4" />
        <p className="text-sm text-gray-500">No properties to display</p>
      </div>
    );
  }

  // Calculate center from all properties
  const avgLat = validProps.reduce((s, p) => s + p.lat, 0) / validProps.length;
  const avgLng = validProps.reduce((s, p) => s + p.lng, 0) / validProps.length;

  // Build OpenStreetMap URL with all markers
  const markers = validProps.map(p => `marker=${p.lat}%2C${p.lng}`).join('&');
  const bbox = `${avgLng - 0.05}%2C${avgLat - 0.05}%2C${avgLng + 0.05}%2C${avgLat + 0.05}`;
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&${markers}`;

  // Build Google Maps URL with markers
  const googleMarkers = validProps.map(p => `markers=color:red%7Clabel:%7C${p.lat},${p.lng}`).join('%7C');
  const googleUrl = `https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d1000!2d${avgLng}!3d${avgLat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2sng!4v1`;

  const embedUrl = HAS_KEY ? googleUrl : osmUrl;

  return (
    <div className="h-full relative">
      <iframe
        src={embedUrl}
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        title="Property Map"
      />

      {/* Source badge */}
      <div className="absolute top-3 left-3 bg-white/80 backdrop-blur-sm px-2 py-1 rounded-full">
        <span className="text-[10px] font-medium text-gray-500">
          {!HAS_KEY ? 'OpenStreetMap' : 'Google Maps'}
        </span>
      </div>

      {/* Property count */}
      <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full">
        <span className="text-xs font-bold text-gray-700">{validProps.length} properties</span>
      </div>
    </div>
  );
}
