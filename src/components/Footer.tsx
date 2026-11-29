import type { Language, PageId, User } from '../types';
import { t } from '../i18n';

interface FooterProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onNavigate: (page: PageId) => void;
  user: User | null;
}

export function Footer({ lang, onChangeLang, onNavigate, user }: FooterProps) {
  return (
    <footer className="bg-white border-t border-slate-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <p className="text-base font-bold text-[#0F172A] mb-1">RoomMitra</p>
          <p className="text-xs text-slate-500">
            {t(lang, 'tagline')} · Bhopal · Indore · Kota
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('find-rooms')}
            className="hover:text-[#0F172A] transition-colors cursor-pointer"
          >
            {t(lang, 'findRooms')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate(user?.role === 'landlord' ? 'add-room' : 'login')}
            className="hover:text-[#0F172A] transition-colors cursor-pointer"
          >
            {t(lang, 'listRoom')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="hover:text-[#0F172A] transition-colors cursor-pointer"
          >
            {t(lang, 'profile')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="hover:text-[#0F172A] transition-colors cursor-pointer"
          >
            {t(lang, 'adminPanel')}
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              lang === 'en' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('hi')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              lang === 'hi' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>
    </footer>
  );
}
