/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import * as Marzipano from 'marzipano';
import { Maximize2, Loader2, Box, Camera, Compass } from 'lucide-react';
import { api } from '@/services/api';
import ThreeDWalkthrough, { WalkthroughPropertySpec } from './ThreeDWalkthrough';
import { cn } from '@/lib/utils';
import './room-studio.css';

interface TourScene {
  id: string;
  property_id?: string;
  room_name: string;
  image_url: string;
  sort_order?: number;
}

export default function TourViewer({
  propertyId,
  property,
  defaultMode = '3d',
  mode,
  hideModeBar = false,
  onFallbackToPhotos,
}: {
  propertyId?: string;
  property?: WalkthroughPropertySpec;
  defaultMode?: '3d' | 'panorama';
  mode?: '3d' | 'panorama';
  hideModeBar?: boolean;
  onFallbackToPhotos?: () => void;
}) {
  const [viewMode, setViewMode] = useState<'3d' | 'panorama'>(defaultMode);
  const activeMode = mode ?? viewMode;
  const [scenes, setScenes] = useState<TourScene[]>([]);
  const [fetchedProp, setFetchedProp] = useState<WalkthroughPropertySpec | undefined>(property);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [imageError, setImageError] = useState(false);

  const shell = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);

  useEffect(() => {
    setFetchedProp(property);
  }, [property]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setScenes([]);
    setIndex(0);
    if (!propertyId) {
      setLoading(false);
      return;
    }
    api
      .getTourScenes(propertyId)
      .then((d: any) => {
        if (!active) return;
        const list = Array.isArray(d?.scenes) ? d.scenes : [];
        setScenes(list);
        if (d?.property && !property) {
          setFetchedProp(d.property);
        }
      })
      .catch((e: any) => {
        if (!active) return;
        setError(e?.message || 'Tour could not load.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [propertyId, retry, property]);

  const effectiveProp = fetchedProp || property;
  const effectiveScenes = useMemo<TourScene[]>(() => {
    if (scenes.length > 0) return scenes;
    const isVillaOrHouse = ['villa', 'house'].includes((effectiveProp?.type || '').toLowerCase());
    return [
      { id: 'synth-1', room_name: 'Living Lounge', image_url: '/images/ph-penthouse-living.jpg' },
      { id: 'synth-2', room_name: 'Kitchen & Dining', image_url: '/images/ph-kitchen-dining.jpg' },
      { id: 'synth-3', room_name: 'Master Suite', image_url: '/images/ph-bedroom-suite.jpg' },
      {
        id: 'synth-4',
        room_name: isVillaOrHouse ? 'Pool & Terrace' : 'Spa Bath & Balcony',
        image_url: isVillaOrHouse ? '/images/ph-courtyard-terrace.jpg' : '/images/ph-spa-bathroom.jpg',
      },
    ];
  }, [scenes, effectiveProp?.type]);

  const scene = effectiveScenes[index] || effectiveScenes[0];
  const spherical = Boolean(scene?.image_url?.includes('#projection=equirectangular'));

  useEffect(() => {
    if (activeMode !== 'panorama') return;
    setImageError(false);
    if (surface.current) surface.current.scrollLeft = 0;
    if (!spherical || !surface.current || !scene?.image_url) return;
    let disposed = false;
    let viewer: any;
    const img = new Image();
    img.onload = () => {
      if (disposed || !surface.current) return;
      try {
        if (Math.abs(img.width / img.height - 2) > 0.05) {
          throw new Error('Invalid spherical image');
        }
        viewer = new Marzipano.Viewer(surface.current, { stageType: 'webgl' });
        const view = new Marzipano.RectilinearView(
          { yaw: 0, pitch: 0, fov: Math.PI / 2 },
          Marzipano.RectilinearView.limit.traditional(img.width, (Math.PI * 2) / 3)
        );
        viewer
          .createScene({
            source: Marzipano.ImageUrlSource.fromString(scene.image_url),
            geometry: new Marzipano.EquirectGeometry([{ width: img.width }]),
            view,
            pinFirstLevel: true,
          })
          .switchTo();
      } catch {
        setImageError(true);
      }
    };
    img.onerror = () => {
      if (!disposed) setImageError(true);
    };
    img.src = scene.image_url;
    return () => {
      disposed = true;
      img.onload = null;
      img.onerror = null;
      viewer?.destroy();
    };
  }, [scene?.image_url, spherical, retry, activeMode]);

  if (loading && !effectiveProp) {
    return (
      <div className="tv-status" role="status">
        <Loader2 className="rs-spin text-[#7B1E32]" />
        <span>Preparing 3D walkthrough…</span>
      </div>
    );
  }

  if (error && !effectiveProp && effectiveScenes.length === 0) {
    return (
      <div className="tv-status" role="alert">
        <p>{error}</p>
        <button className="rs-secondary" onClick={() => setRetry((v) => v + 1)}>
          Retry tour
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3" ref={shell}>
      {!hideModeBar && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-xs font-semibold cursor-pointer transition-colors border whitespace-nowrap shrink-0',
                activeMode === '3d'
                  ? 'bg-[#7B1E32] text-white border-[#7B1E32]'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-[#F8F7F4]'
              )}
            >
              <Box size={14} />
              <span>Interactive 3D Walkthrough</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('panorama')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-xs font-semibold cursor-pointer transition-colors border whitespace-nowrap shrink-0',
                activeMode === 'panorama'
                  ? 'bg-[#7B1E32] text-white border-[#7B1E32]'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-[#F8F7F4]'
              )}
            >
              <Camera size={14} />
              <span>Room Panoramas ({effectiveScenes.length})</span>
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-gray-500 font-medium">
            <Compass size={13} className="text-[#7B1E32]" />
            {effectiveScenes.length} rooms mapped
          </span>
        </div>
      )}

      {activeMode === '3d' ? (
        <ThreeDWalkthrough
          property={effectiveProp}
          scenes={effectiveScenes.map((s) => ({
            id: s.id,
            name: s.room_name,
            imageUrl: s.image_url,
          }))}
          onFallbackToPhotos={onFallbackToPhotos || (() => setViewMode('panorama'))}
        />
      ) : (
        <div className="tv-shell">
          <div className="tv-bar">
            <div>
              <h3>{scene.room_name}</h3>
              <p>
                {spherical
                  ? 'Drag to look around in 360°'
                  : 'Drag or scroll horizontally to explore this room'}
              </p>
            </div>
            {typeof document !== 'undefined' && document.fullscreenEnabled && (
              <button
                aria-label="Toggle tour fullscreen"
                onClick={() => {
                  void (document.fullscreenElement
                    ? document.exitFullscreen()
                    : shell.current?.requestFullscreen()
                  )?.catch(() => setError('Fullscreen is unavailable in this browser.'));
                }}
              >
                <Maximize2 size={17} />
              </button>
            )}
          </div>
          {imageError ? (
            <div className="tv-status" role="alert">
              <p>This room image could not be displayed.</p>
              <button className="rs-secondary" onClick={() => setRetry((v) => v + 1)}>
                Retry image
              </button>
            </div>
          ) : null}
          <div
            ref={surface}
            className="tv-surface"
            role="region"
            aria-label={`${scene.room_name} panorama`}
            tabIndex={0}
            style={imageError ? { display: 'none' } : undefined}
            onPointerDown={(e) => {
              if (!spherical && e.pointerType === 'mouse') {
                drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft };
                e.currentTarget.setPointerCapture(e.pointerId);
              }
            }}
            onPointerMove={(e) => {
              if (drag.current) {
                e.currentTarget.scrollLeft = drag.current.left + drag.current.x - e.clientX;
              }
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          >
            {!spherical && (
              <img
                key={scene.image_url + retry}
                src={scene.image_url}
                alt={`${scene.room_name} panorama`}
                draggable={false}
                onError={() => setImageError(true)}
              />
            )}
          </div>
          <nav className="tv-rooms" aria-label="Tour rooms">
            {effectiveScenes.map((s, i) => (
              <button
                key={s.id}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              >
                {s.room_name}
              </button>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
