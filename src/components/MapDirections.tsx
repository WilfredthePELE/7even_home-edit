/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useRef } from 'react';
import { Map as GoogleMap, AdvancedMarker, Pin, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { Navigation, Loader2, ExternalLink } from 'lucide-react';

interface MapDirectionsProps {
  destination: { lat: number, lng: number };
  title: string;
}

function RouteDisplay({ origin, destination, onRouteFound }: {
  origin: google.maps.LatLngLiteral;
  destination: google.maps.LatLngLiteral;
  onRouteFound: (data: { distance: string; duration: string }) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!routesLib || !map || !origin) return;
    polylinesRef.current.forEach(p => p.setMap(null));
    polylinesRef.current = [];

    routesLib.Route.computeRoutes({
      origin,
      destination,
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    }).then(({ routes }) => {
      if (routes?.[0]) {
        const route = routes[0];
        const newPolylines = route.createPolylines();
        newPolylines.forEach(p => {
          p.setOptions({ strokeColor: '#F97316', strokeWeight: 5, strokeOpacity: 0.8 });
          p.setMap(map);
        });
        polylinesRef.current = newPolylines;
        if (route.viewport) {
           map.fitBounds(route.viewport, { top: 50, right: 50, bottom: 50, left: 50 });
        }
        const distance = (route.distanceMeters / 1000).toFixed(1) + ' km';
        const rawDuration = route.durationMillis as unknown;
        const durationSeconds = typeof rawDuration === 'string' 
          ? parseFloat(rawDuration.replace('s', ''))
          : ((rawDuration as number) / 1000);
        const duration = Math.ceil(durationSeconds / 60) + ' min';
        onRouteFound({ distance, duration });
      }
    }).catch(err => {
      console.error('Routing failed:', err);
    });

    return () => polylinesRef.current.forEach(p => p.setMap(null));
  }, [routesLib, map, origin, destination]);

  return null;
}

export default function MapDirections({ destination, title }: MapDirectionsProps) {
  const map = useMap();
  const [userLocation, setUserLocation] = useState<google.maps.LatLngLiteral | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
          setLoading(false);
        },
        () => {
          setLoading(false);
          setUserLocation({ lat: 4.8156, lng: 7.0498 });
        }
      );
    } else {
      setLoading(false);
      setUserLocation({ lat: 4.8156, lng: 7.0498 });
    }
  }, []);

  const openInMaps = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}`;
    window.open(url, '_blank');
  };

  // Fallback when Google Maps isn't loaded (no API key) — just a simple button
  if (!map && !loading) {
    return (
      <div className="relative w-full h-[500px] sm:h-[600px] rounded-3xl overflow-hidden border border-gray-200 bg-gradient-to-br from-gray-100 to-gray-200 flex flex-col items-center justify-center">
        <button
          onClick={openInMaps}
          className="flex flex-col items-center gap-4 p-8 rounded-2xl hover:bg-white/60 transition-colors cursor-pointer group"
        >
          <div className="w-20 h-20 bg-white rounded-full shadow-lg flex items-center justify-center group-hover:scale-105 transition-transform">
            <Navigation size={32} className="text-orange-500" />
          </div>
          <span className="text-sm font-medium text-gray-600 group-hover:text-orange-600 transition-colors">
            Open in Google Maps
          </span>
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-full h-[400px] bg-gray-100 flex items-center justify-center rounded-2xl">
        <Loader2 className="animate-spin text-orange-500" size={28} />
      </div>
    );
  }

  return (
    <div className="relative w-full h-[500px] sm:h-[600px] rounded-3xl overflow-hidden border border-gray-200 group">
      <GoogleMap
        defaultCenter={destination}
        defaultZoom={14}
        mapId="7even_Homes_Estate_View"
        style={{ width: '100%', height: '100%' }}
        gestureHandling={'greedy'}
        disableDefaultUI={false}
      >
        {userLocation && (
          <AdvancedMarker position={userLocation}>
            <div className="relative flex items-center justify-center">
              <div className="absolute w-12 h-12 bg-blue-500/20 rounded-full animate-ping" />
              <div className="w-4 h-4 bg-blue-600 rounded-full border-2 border-white shadow-lg relative z-10" />
            </div>
          </AdvancedMarker>
        )}

        <AdvancedMarker position={destination}>
          <Pin background="#F97316" glyphColor="#fff" borderColor="#F97316" scale={1.2} />
        </AdvancedMarker>

        {userLocation && (
          <RouteDisplay 
            origin={userLocation} 
            destination={destination} 
            onRouteFound={setRouteInfo}
          />
        )}
      </GoogleMap>

      {/* Minimal travel info — bottom corner */}
      {routeInfo && (
        <div className="absolute bottom-6 left-6 z-10">
          <div className="bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg border border-gray-100 flex items-center gap-3 text-sm">
            <span className="font-bold text-gray-900">{routeInfo.duration}</span>
            <span className="w-px h-4 bg-gray-200" />
            <span className="font-bold text-orange-500">{routeInfo.distance}</span>
          </div>
        </div>
      )}

      {/* Navigate button — top right corner */}
      <button
        onClick={openInMaps}
        className="absolute top-6 right-6 z-10 bg-white/90 backdrop-blur-sm hover:bg-white px-4 py-2 rounded-full shadow-lg border border-gray-100 flex items-center gap-2 text-sm font-bold text-gray-900 hover:text-orange-600 transition-colors"
      >
        <Navigation size={14} />
        Navigate
      </button>
    </div>
  );
}
