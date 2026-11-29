import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { Language, PageId, User } from '../types';
import { t } from '../i18n';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  user: User | null;
  lang: Language;
  unreadMessages: number;
  unreadNotifications: number;
  onLogout: () => void;
}

export function Navbar({
  currentPage,
  onNavigate,
  user,
  lang,
  unreadMessages,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPage: PageId =
    user?.role === 'admin'
      ? 'admin'
      : user?.role === 'landlord'
      ? 'landlord-dashboard'
      : 'student-dashboard';

  const navItems: { id: PageId; label: string }[] = [
    { id: 'find-rooms', label: t(lang, 'findRooms') },
    { id: dashboardPage, label: t(lang, 'dashboard') },
    { id: 'meetings', label: t(lang, 'meetings') },
    {
      id: 'messages',
      label: unreadMessages > 0 ? `${t(lang, 'messages')} (${unreadMessages})` : t(lang, 'messages'),
    },
    user?.role === 'admin'
      ? { id: 'admin', label: t(lang, 'adminPanel') }
      : { id: 'favorites', label: t(lang, 'favorites') },
  ];

  const handleNav = (id: PageId) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  const primaryAction = () => {
    if (!user) {
      return (
        <button
          type="button"
          onClick={() => handleNav('login')}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t(lang, 'signIn')}
        </button>
      );
    }
    if (user.role === 'landlord') {
      return (
        <button
          type="button"
          onClick={() => handleNav('add-room')}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t(lang, 'listRoom')}
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => handleNav('profile')}
        className="px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {user.name.split(' ')[0]}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-xl font-bold tracking-tight text-[#0F172A] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          RoomMitra
        </button>

        {/* Zone 2: 5 clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id + item.label}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#2563EB] text-[#0F172A] font-semibold'
                    : 'border-transparent hover:text-[#0F172A] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:block">{primaryAction()}</div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id + item.label}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                currentPage === item.id
                  ? 'bg-blue-50 text-[#2563EB] font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
            {primaryAction()}
            {user && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleNav('profile')}
                  className="text-xs font-medium text-slate-600 hover:text-[#0F172A] cursor-pointer"
                >
                  {t(lang, 'profile')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                  className="text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                >
                  {t(lang, 'signOut')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
