import { useState } from 'react';
import { Search, SlidersHorizontal, Map as MapIcon, LayoutGrid, Navigation } from 'lucide-react';
import type { Language, RoomFilters, RoomListing } from '../types';
import {
  CITY_COORDS,
  FACILITIES_LIST,
  GENDER_PREFS,
  ROOM_TYPES,
  t,
  tFacility,
  tGender,
  tRoomType,
} from '../i18n';
import { RoomCard } from '../components/RoomCard';
import { RoomMap } from '../components/RoomMap';

interface FindRoomsPageProps {
  lang: Language;
  rooms: RoomListing[];
  loading: boolean;
  filters: RoomFilters;
  onChangeFilters: (next: RoomFilters) => void;
  onResetFilters: () => void;
  favoriteIds: string[];
  onToggleFavorite: (roomId: string) => void;
  onSelectRoom: (roomId: string) => void;
  mapsApiKey: string;
  userCoords: { lat: number; lng: number } | null;
  onRequestLocation: () => void;
}

export function FindRoomsPage({
  lang,
  rooms,
  loading,
  filters,
  onChangeFilters,
  onResetFilters,
  favoriteIds,
  onToggleFavorite,
  onSelectRoom,
  mapsApiKey,
  userCoords,
  onRequestLocation,
}: FindRoomsPageProps) {
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const cityEntry = filters.city !== 'All' ? CITY_COORDS[filters.city] : undefined;
  const availableAreas = cityEntry ? Object.keys(cityEntry.areas) : [];

  const toggleFacility = (fac: string) => {
    const exists = filters.facilities.includes(fac);
    const next = exists
      ? filters.facilities.filter((f) => f !== fac)
      : [...filters.facilities, fac];
    onChangeFilters({ ...filters, facilities: next });
  };

  const mapCenter = cityEntry
    ? { lat: cityEntry.lat, lng: cityEntry.lng }
    : rooms[0]
    ? { lat: rooms[0].lat, lng: rooms[0].lng }
    : { lat: 23.2332, lng: 77.4343 };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">{t(lang, 'findRooms')}</h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            {rooms.length} {lang === 'hi' ? 'सत्यापित रूम उपलब्ध' : 'verified rooms matching your criteria'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <button
            type="button"
            onClick={() => {
              onRequestLocation();
              onChangeFilters({ ...filters, sort: 'nearest' });
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border rounded-lg transition-colors cursor-pointer ${
              userCoords || filters.sort === 'nearest'
                ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            {t(lang, 'nearestLocation')}
          </button>

          <select
            value={filters.sort}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                sort: e.target.value as RoomFilters['sort'],
              })
            }
            aria-label={t(lang, 'sortBy')}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            <option value="recent">{t(lang, 'recentlyAdded')}</option>
            <option value="lowest_rent">{t(lang, 'lowestRent')}</option>
            <option value="highest_rent">{t(lang, 'highestRent')}</option>
            <option value="nearest">{t(lang, 'nearestLocation')}</option>
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              {t(lang, 'listView')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                viewMode === 'map' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              {t(lang, 'mapView')}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filter Sidebar */}
        <aside
          className={`lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 space-y-5 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0F172A]">Filters</h2>
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
            >
              {t(lang, 'resetFilters')}
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Search</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.q}
                onChange={(e) => onChangeFilters({ ...filters, q: e.target.value })}
                placeholder={t(lang, 'searchPlaceholder')}
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">{t(lang, 'city')}</label>
              <select
                value={filters.city}
                onChange={(e) => onChangeFilters({ ...filters, city: e.target.value, area: 'All' })}
                className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
              >
                <option value="All">{t(lang, 'allCities')}</option>
                {Object.keys(CITY_COORDS).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">{t(lang, 'area')}</label>
              <select
                value={filters.area}
                onChange={(e) => onChangeFilters({ ...filters, area: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
              >
                <option value="All">{t(lang, 'allAreas')}</option>
                {availableAreas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">{t(lang, 'minRent')}</label>
              <input
                type="number"
                min={0}
                step={500}
                value={filters.minRent}
                onChange={(e) => onChangeFilters({ ...filters, minRent: e.target.value })}
                placeholder="2000"
                className="w-full px-2.5 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">{t(lang, 'maxRent')}</label>
              <input
                type="number"
                min={0}
                step={500}
                value={filters.maxRent}
                onChange={(e) => onChangeFilters({ ...filters, maxRent: e.target.value })}
                placeholder="12000"
                className="w-full px-2.5 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">{t(lang, 'roomType')}</label>
            <select
              value={filters.roomType}
              onChange={(e) => onChangeFilters({ ...filters, roomType: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            >
              <option value="All">{t(lang, 'allTypes')}</option>
              {ROOM_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {tRoomType(lang, rt)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">{t(lang, 'genderPref')}</label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
              {['All', ...GENDER_PREFS].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, genderPreference: g })}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    filters.genderPreference === g
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {g === 'All' ? 'All' : tGender(lang, g)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">{t(lang, 'availability')}</label>
            <select
              value={filters.availability}
              onChange={(e) => onChangeFilters({ ...filters, availability: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            >
              <option value="All">{t(lang, 'allAvailability')}</option>
              <option value="Available">{t(lang, 'availableOnly')}</option>
              <option value="Occupied">{t(lang, 'occupied')}</option>
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">{t(lang, 'facilities')}</p>
            <div className="space-y-2">
              {FACILITIES_LIST.map((fac) => (
                <label key={fac} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.facilities.includes(fac)}
                    onChange={() => toggleFacility(fac)}
                    className="w-4 h-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  <span>{tFacility(lang, fac)}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Results Panel */}
        <section className="lg:col-span-9 space-y-6">
          {viewMode === 'map' && (
            <RoomMap
              apiKey={mapsApiKey}
              rooms={rooms}
              center={mapCenter}
              zoom={cityEntry ? 13 : 6}
              heightClass="h-[460px]"
              lang={lang}
              onSelectRoom={onSelectRoom}
            />
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <p className="text-lg font-semibold text-[#0F172A] mb-2">{t(lang, 'noRoomsTitle')}</p>
              <p className="text-sm text-slate-600 mb-6">{t(lang, 'noRoomsDesc')}</p>
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
              >
                {t(lang, 'resetFilters')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {rooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  lang={lang}
                  isFavorite={favoriteIds.includes(room.id)}
                  onToggleFavorite={onToggleFavorite}
                  onSelectRoom={onSelectRoom}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
