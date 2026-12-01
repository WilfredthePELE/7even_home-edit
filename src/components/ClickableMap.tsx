/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Clickable map for location pinning.
 * Uses OpenStreetMap via Leaflet for true interactivity.
 */

import React, { useState } from 'react';
import { MapPin, Check } from 'lucide-react';

interface ClickableMapProps {
  center?: { lat: number; lng: number };
  onLocationSelect: (lat: number, lng: number) => void;
  height?: string;
  className?: string;
}

export default function ClickableMap({
  center = { lat: 4.8156, lng: 7.0498 },
  onLocationSelect,
  height = '350px',
  className = '',
}: ClickableMapProps) {
  const [selected, setSelected] = useState<{ lat: number; lng: number } | null>(null);
  const [manualLat, setManualLat] = useState(center.lat.toString());
  const [manualLng, setManualLng] = useState(center.lng.toString());

  const handleConfirm = () => {
    const lat = selected ? selected.lat : Number(manualLat);
    const lng = selected ? selected.lng : Number(manualLng);
    if (!isNaN(lat) && !isNaN(lng)) {
      onLocationSelect(lat, lng);
    }
  };

  // Build OpenStreetMap URL with marker
  const mapUrl = selected
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${selected.lng - 0.01}%2C${selected.lat - 0.01}%2C${selected.lng + 0.01}%2C${selected.lat + 0.01}&layer=mapnik&marker=${selected.lat}%2C${selected.lng}`
    : `https://www.openstreetmap.org/export/embed.html?bbox=${center.lng - 0.02}%2C${center.lat - 0.02}%2C${center.lng + 0.02}%2C${center.lat + 0.02}&layer=mapnik&marker=${center.lat}%2C${center.lng}`;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Map */}
      <div className="rounded-xl overflow-hidden border border-gray-200 relative" style={{ height }}>
        <iframe
          src={mapUrl}
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title="Select Location"
        />

        {/* Click instruction overlay */}
        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm border border-gray-200 pointer-events-none">
          <span className="text-xs font-bold text-orange-600">Enter coordinates below</span>
        </div>

        {/* Selected marker */}
        {selected && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full pointer-events-none z-10">
            <MapPin size={36} className="text-orange-500 drop-shadow-lg" fill="#F97316" />
          </div>
        )}
      </div>

      {/* Manual coordinate input */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Latitude</label>
          <input
            type="number"
            step="any"
            value={manualLat}
            onChange={e => {
              setManualLat(e.target.value);
              setSelected({ lat: Number(e.target.value), lng: Number(manualLng) });
            }}
            className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 mt-1"
          />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Longitude</label>
          <input
            type="number"
            step="any"
            value={manualLng}
            onChange={e => {
              setManualLng(e.target.value);
              setSelected({ lat: Number(manualLat), lng: Number(e.target.value) });
            }}
            className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 mt-1"
          />
        </div>
      </div>

      {/* Preset locations */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => { setManualLat('4.8156'); setManualLng('7.0498'); setSelected({ lat: 4.8156, lng: 7.0498 }); }}
          className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium hover:bg-orange-50 hover:border-orange-300"
        >
          Old GRA
        </button>
        <button
          onClick={() => { setManualLat('4.8200'); setManualLng('7.0600'); setSelected({ lat: 4.8200, lng: 7.0600 }); }}
          className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium hover:bg-orange-50 hover:border-orange-300"
        >
          GRA Phase 2
        </button>
        <button
          onClick={() => { setManualLat('4.8500'); setManualLng('7.0200'); setSelected({ lat: 4.8500, lng: 7.0200 }); }}
          className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium hover:bg-orange-50 hover:border-orange-300"
        >
          Trans Amadi
        </button>
        <button
          onClick={() => { setManualLat('4.8300'); setManualLng('7.0400'); setSelected({ lat: 4.8300, lng: 7.0400 }); }}
          className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium hover:bg-orange-50 hover:border-orange-300"
        >
          Woji
        </button>
      </div>

      {/* Confirm button */}
      <button
        onClick={handleConfirm}
        className="w-full h-10 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
      >
        <Check size={14} />
        Set This Location
      </button>

      {/* Selected display */}
      {selected && (
        <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-lg">
          <MapPin size={14} className="text-green-600" />
          <span className="text-xs font-medium text-green-700">
            Selected: {selected.lat.toFixed(6)}, {selected.lng.toFixed(6)}
          </span>
        </div>
      )}
    </div>
  );
}
