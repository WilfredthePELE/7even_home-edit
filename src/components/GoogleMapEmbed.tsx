/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Google Maps embed using iframe — reliable, no JS API loading issues.
 * Falls back to OpenStreetMap if no valid API key.
 */

import React, { useState } from 'react';
import { Maximize2, Minimize2, MapPin, Navigation } from 'lucide-react';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const HAS_KEY = !!API_KEY && !API_KEY.includes('DUMMY') && API_KEY.length > 20;

interface MapMarker {
  lat: number;
  lng: number;
  title?: string;
}

interface GoogleMapEmbedProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  markers?: MapMarker[];
  height?: string;
  className?: string;
}

export default function GoogleMapEmbed({
  center = { lat: 4.8156, lng: 7.0498 },
  zoom = 13,
  markers = [],
  height = '500px',
  className = '',
}: GoogleMapEmbedProps) {
  const [expanded, setExpanded] = useState(false);

  const buildGoogleEmbedUrl = () => {
    if (markers.length > 0) {
      const m = markers[0];
      return `https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d12000!2d${m.lng}!3d${m.lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f${zoom}.1!5e0!3m2!1sen!2sng!4v1`;
    }
    return `https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d12000!2d${center.lng}!3d${center.lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f${zoom}.1!5e0!3m2!1sen!2sng!4v1`;
  };

  const buildOsmUrl = () => {
    const ll = markers.length > 0 ? markers[0] : center;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${ll.lng - 0.01}%2C${ll.lat - 0.01}%2C${ll.lng + 0.01}%2C${ll.lat + 0.01}&layer=mapnik&marker=${ll.lat}%2C${ll.lng}`;
  };

  const openExternalMap = () => {
    const ll = markers.length > 0 ? markers[0] : center;
    window.open(`https://www.google.com/maps/search/?api=1&query=${ll.lat},${ll.lng}`, '_blank');
  };

  const embedUrl = HAS_KEY ? buildGoogleEmbedUrl() : buildOsmUrl();

  return (
    <div
      className={`relative overflow-hidden border border-gray-200 ${className} ${expanded ? 'fixed inset-0 z-[100] !rounded-none' : 'rounded-3xl'}`}
      style={{ height: expanded ? '100vh' : height }}
    >
      <iframe
        src={embedUrl}
        width="100%"
        height="100%"
        style={{ border: 0 }}
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        title="Property Location"
      />

      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <button
          onClick={() => setExpanded(!expanded)}
          className="bg-white/90 backdrop-blur-sm hover:bg-white p-2.5 rounded-full shadow-lg border border-gray-200 transition-all"
        >
          {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
        <button
          onClick={openExternalMap}
          className="bg-white/90 backdrop-blur-sm hover:bg-white p-2.5 rounded-full shadow-lg border border-gray-200 transition-all"
        >
          <Navigation size={18} />
        </button>
      </div>

      <div className="absolute bottom-4 left-4 z-10 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm border border-gray-200">
        <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
          <MapPin size={12} className="text-orange-500" />
          {markers.length > 0 && markers[0].title ? markers[0].title : 'Port Harcourt, NG'}
        </div>
      </div>
    </div>
  );
}
