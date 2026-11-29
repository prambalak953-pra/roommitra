import { useState } from 'react';
import { Heart, ShieldCheck, Star, Building2 } from 'lucide-react';
import type { Language, RoomListing } from '../types';
import { formatINR, t, tGender, tRoomType } from '../i18n';

interface RoomCardProps {
  room: RoomListing;
  lang: Language;
  isFavorite: boolean;
  onToggleFavorite: (roomId: string) => void;
  onSelectRoom: (roomId: string) => void;
}

export function RoomCard({
  room,
  lang,
  isFavorite,
  onToggleFavorite,
  onSelectRoom,
}: RoomCardProps) {
  const [imgError, setImgError] = useState(false);
  const photo = room.photos[0] || '';

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col">
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        {!imgError && photo ? (
          <img
            src={photo}
            alt={room.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            onClick={() => onSelectRoom(room.id)}
            className="w-full h-full object-cover cursor-pointer transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            onClick={() => onSelectRoom(room.id)}
            className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 cursor-pointer p-4 text-center"
          >
            <Building2 className="w-8 h-8 mb-2 text-slate-400" />
            <span className="text-xs font-medium">{room.title}</span>
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(room.id);
          }}
          aria-label={isFavorite ? t(lang, 'saved') : t(lang, 'saveRoom')}
          className={`absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
            isFavorite
              ? 'bg-[#2563EB] text-white border-[#2563EB]'
              : 'bg-white/95 text-slate-700 border-slate-200 hover:text-[#2563EB]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
          <div className="flex items-center gap-1.5 truncate">
            <span className="font-medium text-slate-700">{room.city}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{room.area}</span>
            <span aria-hidden="true">·</span>
            <span>{tRoomType(lang, room.roomType)}</span>
          </div>
          {room.averageRating ? (
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-700 shrink-0">
              <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
              {room.averageRating.toFixed(1)}
            </span>
          ) : null}
        </div>

        <h3
          onClick={() => onSelectRoom(room.id)}
          className="text-base font-semibold text-[#0F172A] leading-snug mb-2 line-clamp-2 cursor-pointer hover:text-[#2563EB] transition-colors"
        >
          {room.title}
        </h3>

        <div className="text-xs text-slate-500 mb-3 flex items-center gap-1.5 flex-wrap">
          <span>{tGender(lang, room.genderPreference)}</span>
          <span aria-hidden="true">·</span>
          <span>{room.facilities.slice(0, 3).join(', ')}</span>
          {room.distanceKm !== undefined && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{room.distanceKm} km</span>
            </>
          )}
        </div>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#0F172A]">
              {formatINR(room.rent)}
              <span className="text-xs font-sans font-normal text-slate-500">
                {t(lang, 'perMonth')}
              </span>
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1">
              {room.owner?.ownerVerified ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{t(lang, 'ownerVerified')}</span>
                </>
              ) : (
                <span>
                  {room.availability === 'Available' ? t(lang, 'available') : t(lang, 'occupied')}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectRoom(room.id)}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(lang, 'viewDetails')}
          </button>
        </div>
      </div>
    </article>
  );
}
