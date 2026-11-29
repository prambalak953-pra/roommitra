import { useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import type { Language, PageId, RoomFilters, RoomListing } from '../types';
import { CITY_COORDS, ROOM_TYPES, t, tRoomType } from '../i18n';
import { RoomCard } from '../components/RoomCard';

interface HomePageProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  rooms: RoomListing[];
  favoriteIds: string[];
  onToggleFavorite: (roomId: string) => void;
  onSelectRoom: (roomId: string) => void;
  onSearchNavigate: (partial: Partial<RoomFilters>) => void;
  onNavigate: (page: PageId) => void;
}

export function HomePage({
  lang,
  onChangeLang,
  rooms,
  favoriteIds,
  onToggleFavorite,
  onSelectRoom,
  onSearchNavigate,
  onNavigate,
}: HomePageProps) {
  const [city, setCity] = useState('All');
  const [maxRent, setMaxRent] = useState('');
  const [roomType, setRoomType] = useState('All');
  const [q, setQ] = useState('');

  const featuredRooms = rooms.filter((r) => r.availability === 'Available').slice(0, 6);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchNavigate({
      city,
      maxRent,
      roomType,
      q,
    });
  };

  return (
    <main>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10">
        <div className="flex items-center justify-between gap-4 mb-6">
          <p className="text-xs font-medium text-slate-500">
            Bhopal · Indore · Kota · {t(lang, 'statBrokerage')}
          </p>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                lang === 'en' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('hi')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                lang === 'hi' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              हिन्दी
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-10">
            <div>
              <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.1] tracking-tight text-[#0F172A] text-balance mb-4">
                {t(lang, 'tagline')}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
                {t(lang, 'heroSubtitle')}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 pt-4 border-t border-slate-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={t(lang, 'searchPlaceholder')}
                    className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="All">{t(lang, 'allCities')}</option>
                  {Object.keys(CITY_COORDS).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="All">{t(lang, 'allTypes')}</option>
                  {ROOM_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {tRoomType(lang, rt)}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={maxRent}
                  onChange={(e) => setMaxRent(e.target.value)}
                  placeholder={t(lang, 'maxRent')}
                  className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="submit"
                  className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t(lang, 'findRooms')}
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[280px]">
            <img
              src="/src/assets/images/hero_student_room_1795598500232.jpg"
              alt="Sunlit student study room in Bhopal"
              referrerPolicy="no-referrer"
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
        </div>

        {/* Full-width 4-column metric strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A]">100%</p>
            <p className="text-xs text-slate-600 mt-1">{t(lang, 'statVerified')}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xl font-bold font-mono tabular-nums text-[#2563EB]">₹0</p>
            <p className="text-xs text-slate-600 mt-1">{t(lang, 'statBrokerage')}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xl font-bold font-mono tabular-nums text-[#0F172A]">24h</p>
            <p className="text-xs text-slate-600 mt-1">{t(lang, 'statDirect')}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xl font-bold text-[#0F172A]">MP &amp; RJ</p>
            <p className="text-xs text-slate-600 mt-1">{t(lang, 'statCities')}</p>
          </div>
        </div>
      </section>

      {/* Featured Rooms Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              {t(lang, 'featuredTitle')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">{t(lang, 'featuredSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('find-rooms')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(lang, 'browseAllRooms')} <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredRooms.map((room) => (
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
      </section>

      {/* How RoomMitra Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-slate-200">
        <h2 className="text-2xl font-bold text-[#0F172A] mb-8">{t(lang, 'howItWorks')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <p className="text-sm font-mono font-semibold text-[#2563EB] mb-2">01.</p>
            <h3 className="text-lg font-semibold text-[#0F172A] mb-2">{t(lang, 'step1Title')}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t(lang, 'step1Desc')}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <p className="text-sm font-mono font-semibold text-[#2563EB] mb-2">02.</p>
            <h3 className="text-lg font-semibold text-[#0F172A] mb-2">{t(lang, 'step2Title')}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t(lang, 'step2Desc')}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <p className="text-sm font-mono font-semibold text-[#2563EB] mb-2">03.</p>
            <h3 className="text-lg font-semibold text-[#0F172A] mb-2">{t(lang, 'step3Title')}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t(lang, 'step3Desc')}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
