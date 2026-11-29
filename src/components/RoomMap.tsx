import { useState, useCallback } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useAdvancedMarkerRef,
  Pin,
} from '@vis.gl/react-google-maps';
import type { MapMouseEvent } from '@vis.gl/react-google-maps';
import { MapPin, ExternalLink } from 'lucide-react';
import type { RoomListing, Language } from '../types';
import { formatINR, t, tRoomType } from '../i18n';

interface RoomMarkerItemProps {
  room: RoomListing;
  selected: boolean;
  lang: Language;
  onSelectRoom?: (roomId: string) => void;
}

function RoomMarkerItem({ room, selected, lang, onSelectRoom }: RoomMarkerItemProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  const handleClick = useCallback(() => {
    setOpen(true);
  }, []);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: room.lat, lng: room.lng }}
        onClick={handleClick}
        title={room.title}
      >
        <div
          className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold tabular-nums shadow-sm border transition-transform cursor-pointer ${
            selected || open
              ? 'bg-[#0F172A] text-white border-[#0F172A] scale-105'
              : 'bg-white text-[#0F172A] border-slate-300 hover:border-[#2563EB]'
          }`}
        >
          {formatINR(room.rent)}
        </div>
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} maxWidth={250} onCloseClick={() => setOpen(false)}>
          <div className="p-1 text-[#0F172A]">
            <p className="text-xs text-slate-500 mb-0.5">
              {room.area} · {tRoomType(lang, room.roomType)}
            </p>
            <p className="text-sm font-semibold leading-snug mb-1">{room.title}</p>
            <p className="text-sm font-mono font-semibold text-[#2563EB] tabular-nums mb-2">
              {formatINR(room.rent)}
              {t(lang, 'perMonth')}
            </p>
            {onSelectRoom && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSelectRoom(room.id);
                }}
                className="w-full px-3 py-1.5 bg-[#2563EB] text-white text-xs font-medium rounded-md hover:bg-blue-700 transition-colors cursor-pointer"
              >
                {t(lang, 'viewDetails')}
              </button>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface RoomMapProps {
  apiKey: string;
  rooms?: RoomListing[];
  center?: { lat: number; lng: number };
  zoom?: number;
  heightClass?: string;
  lang: Language;
  selectedRoomId?: string;
  onSelectRoom?: (roomId: string) => void;
  pickerMode?: boolean;
  pickedLocation?: { lat: number; lng: number };
  onPickLocation?: (coords: { lat: number; lng: number }) => void;
}

export function RoomMap({
  apiKey,
  rooms = [],
  center = { lat: 23.2332, lng: 77.4343 },
  zoom = 12,
  heightClass = 'h-80',
  lang,
  selectedRoomId,
  onSelectRoom,
  pickerMode = false,
  pickedLocation,
  onPickLocation,
}: RoomMapProps) {
  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      if (!pickerMode || !onPickLocation) return;
      const latLng = ev.detail.latLng;
      if (latLng) {
        onPickLocation({
          lat: Math.round(latLng.lat * 10000) / 10000,
          lng: Math.round(latLng.lng * 10000) / 10000,
        });
      }
    },
    [pickerMode, onPickLocation]
  );

  if (!apiKey) {
    const primary = rooms[0];
    const targetLat = pickedLocation?.lat ?? primary?.lat ?? center.lat;
    const targetLng = pickedLocation?.lng ?? primary?.lng ?? center.lng;
    return (
      <div
        className={`${heightClass} w-full rounded-xl border border-slate-200 bg-slate-100 flex flex-col items-center justify-center p-6 text-center`}
      >
        <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center mb-3 text-[#2563EB]">
          <MapPin className="w-5 h-5" />
        </div>
        <p className="text-sm font-semibold text-[#0F172A] mb-1">
          {primary ? `${primary.area}, ${primary.city}` : 'Location Pin Ready'}
        </p>
        <p className="text-xs font-mono text-slate-600 tabular-nums mb-3">
          {targetLat.toFixed(4)}° N, {targetLng.toFixed(4)}° E
        </p>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${targetLat},${targetLng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2563EB] bg-white border border-slate-200 rounded-md hover:border-[#2563EB] transition-colors"
        >
          Open in Google Maps <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className={`${heightClass} w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100`}>
      <APIProvider apiKey={apiKey} libraries={['marker']} language="en" region="IN">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={center}
          center={pickerMode && pickedLocation ? pickedLocation : undefined}
          defaultZoom={zoom}
          gestureHandling="greedy"
          onClick={handleMapClick}
          style={{ width: '100%', height: '100%' }}
        >
          {!pickerMode &&
            rooms.map((room) => (
              <RoomMarkerItem
                key={room.id}
                room={room}
                selected={room.id === selectedRoomId}
                lang={lang}
                onSelectRoom={onSelectRoom}
              />
            ))}

          {pickerMode && pickedLocation && (
            <AdvancedMarker position={pickedLocation} title="Selected Room Pin">
              <Pin background="#2563EB" borderColor="#1E40AF" glyphColor="#FFFFFF" />
            </AdvancedMarker>
          )}
        </GoogleMap>
      </APIProvider>
    </div>
  );
}
