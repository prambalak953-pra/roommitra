import { useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest } from './api';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { FindRoomsPage } from './pages/FindRoomsPage';
import { RoomDetailsPage } from './pages/RoomDetailsPage';
import { AuthPage } from './pages/AuthPage';
import {
  AddRoomPage,
  LandlordDashboardPage,
  StudentDashboardPage,
} from './pages/Dashboards';
import {
  AdminPanelPage,
  FavoritesPage,
  MeetingsPage,
  MessagesPage,
  ProfilePage,
} from './pages/WorkspacePages';
import type {
  AppNotification,
  ChatMessage,
  Language,
  Meeting,
  PageId,
  RoomFilters,
  RoomListing,
  User,
} from './types';

const DEFAULT_FILTERS: RoomFilters = {
  q: '',
  city: 'All',
  area: 'All',
  minRent: '',
  maxRent: '',
  roomType: 'All',
  genderPreference: 'All',
  facilities: [],
  availability: 'All',
  sort: 'recent',
};

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('ROOM001');

  // Auth held strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const [mapsApiKey, setMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  );
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [rooms, setRooms] = useState<RoomListing[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [filters, setFilters] = useState<RoomFilters>(DEFAULT_FILTERS);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [favoriteRooms, setFavoriteRooms] = useState<RoomListing[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const [draftChat, setDraftChat] = useState<{ room: RoomListing } | null>(null);
  const [incomingWsMessage, setIncomingWsMessage] = useState<ChatMessage | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'info' | 'error' } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);

  const showToast = useCallback((msg: string, type: 'info' | 'error' = 'info') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 4000);
  }, []);

  // Listen for Google Maps quota exceeded event
  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Fetch public config (in case Maps key is injected server-side without VITE_ prefix)
  useEffect(() => {
    if (!mapsApiKey) {
      apiRequest<{ mapsApiKey: string }>('/api/config')
        .then((cfg) => {
          if (cfg.mapsApiKey) setMapsApiKey(cfg.mapsApiKey);
        })
        .catch(() => {});
    }
  }, [mapsApiKey]);

  const fetchRooms = useCallback(async () => {
    setRoomsLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set('q', filters.q);
      if (filters.city !== 'All') params.set('city', filters.city);
      if (filters.area !== 'All') params.set('area', filters.area);
      if (filters.minRent) params.set('minRent', filters.minRent);
      if (filters.maxRent) params.set('maxRent', filters.maxRent);
      if (filters.roomType !== 'All') params.set('roomType', filters.roomType);
      if (filters.genderPreference !== 'All') params.set('genderPreference', filters.genderPreference);
      if (filters.availability !== 'All') params.set('availability', filters.availability);
      if (filters.facilities.length > 0) params.set('facilities', filters.facilities.join(','));
      params.set('sort', filters.sort);
      if (userCoords) {
        params.set('lat', String(userCoords.lat));
        params.set('lng', String(userCoords.lng));
      }
      const res = await apiRequest<{ rooms: RoomListing[] }>(`/api/rooms?${params.toString()}`, {
        token,
      });
      setRooms(res.rooms);
    } catch {
      // ignore
    } finally {
      setRoomsLoading(false);
    }
  }, [filters, userCoords, token]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const fetchUserWorkspace = useCallback(async () => {
    if (!token) {
      setFavoriteIds([]);
      setFavoriteRooms([]);
      setMeetings([]);
      setNotifications([]);
      setUnreadMessages(0);
      return;
    }
    try {
      const [favRes, mtgRes, ntfRes, msgRes] = await Promise.all([
        apiRequest<{ favoriteIds: string[]; rooms: RoomListing[] }>('/api/favorites', { token }),
        apiRequest<{ meetings: Meeting[] }>('/api/meetings', { token }),
        apiRequest<{ notifications: AppNotification[] }>('/api/notifications', { token }),
        apiRequest<{ threads: { unreadCount: number }[] }>('/api/messages/threads', { token }),
      ]);
      setFavoriteIds(favRes.favoriteIds);
      setFavoriteRooms(favRes.rooms);
      setMeetings(mtgRes.meetings);
      setNotifications(ntfRes.notifications);
      setUnreadMessages(msgRes.threads.reduce((sum, th) => sum + th.unreadCount, 0));
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    fetchUserWorkspace();
  }, [fetchUserWorkspace]);

  // Real-time WebSocket connection when authenticated
  useEffect(() => {
    if (!token) {
      wsRef.current?.close();
      wsRef.current = null;
      return;
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as { type: string; payload: unknown };
        if (parsed.type === 'chat:message') {
          setIncomingWsMessage(parsed.payload as ChatMessage);
          fetchUserWorkspace();
        } else if (parsed.type === 'notification:new') {
          const ntf = parsed.payload as AppNotification;
          setNotifications((prev) => [ntf, ...prev]);
          showToast(ntf.title);
        } else if (parsed.type === 'meeting:updated') {
          fetchUserWorkspace();
        }
      } catch {
        // ignore
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [token, fetchUserWorkspace, showToast]);

  const handleNavigate = (page: PageId) => {
    const authPages: PageId[] = [
      'student-dashboard',
      'landlord-dashboard',
      'add-room',
      'favorites',
      'meetings',
      'messages',
      'profile',
    ];
    if (authPages.includes(page) && !user) {
      showToast('Please sign in to access this page.');
      setCurrentPage('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectRoom = (roomId: string) => {
    setSelectedRoomId(roomId);
    setCurrentPage('room-details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavorite = async (roomId: string) => {
    if (!token || !user) {
      showToast('Sign in to save favorite rooms.');
      setCurrentPage('login');
      return;
    }
    try {
      const res = await apiRequest<{ saved: boolean; favoriteIds: string[] }>(
        '/api/favorites/toggle',
        {
          method: 'POST',
          token,
          body: { roomId },
        }
      );
      setFavoriteIds(res.favoriteIds);
      fetchUserWorkspace();
      showToast(res.saved ? 'Room added to My Favorites.' : 'Removed from My Favorites.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const handleUpdateMeeting = async (id: string, status: Meeting['status']) => {
    if (!token) return;
    try {
      await apiRequest(`/api/meetings/${id}`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      await fetchUserWorkspace();
      showToast(`Meeting marked ${status}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update meeting', 'error');
    }
  };

  const handleMarkNotificationsRead = async () => {
    if (!token) return;
    await apiRequest('/api/notifications/read', { method: 'POST', token, body: {} }).catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported in this browser.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        showToast('Sorted rooms nearest to your current location.');
      },
      () => {
        showToast('Location permission denied. Sorting from Bhopal city center.');
      }
    );
  };

  const handleAuthenticated = (newToken: string, authedUser: User) => {
    setToken(newToken);
    setUser(authedUser);
    if (authedUser.role === 'admin') {
      setCurrentPage('admin');
    } else if (authedUser.role === 'landlord') {
      setCurrentPage('landlord-dashboard');
    } else {
      setCurrentPage('student-dashboard');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setCurrentPage('home');
    showToast('Signed out.');
  };

  const unreadNotifications = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        user={user}
        lang={lang}
        unreadMessages={unreadMessages}
        unreadNotifications={unreadNotifications}
        onLogout={handleLogout}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            className={`px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center justify-between gap-3 ${
              toast.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-[#0F172A] border-slate-800 text-white'
            }`}
          >
            <span>{toast.msg}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <div className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            lang={lang}
            onChangeLang={setLang}
            rooms={rooms}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            onSelectRoom={handleSelectRoom}
            onSearchNavigate={(partial) => {
              setFilters((prev) => ({ ...prev, ...partial }));
              setCurrentPage('find-rooms');
            }}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'find-rooms' && (
          <FindRoomsPage
            lang={lang}
            rooms={rooms}
            loading={roomsLoading}
            filters={filters}
            onChangeFilters={setFilters}
            onResetFilters={() => setFilters(DEFAULT_FILTERS)}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            onSelectRoom={handleSelectRoom}
            mapsApiKey={mapsApiKey}
            userCoords={userCoords}
            onRequestLocation={handleRequestLocation}
          />
        )}

        {currentPage === 'room-details' && (
          <RoomDetailsPage
            roomId={selectedRoomId}
            lang={lang}
            user={user}
            token={token}
            mapsApiKey={mapsApiKey}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            onBack={() => handleNavigate('find-rooms')}
            onNavigate={handleNavigate}
            onOpenChat={(room) => {
              setDraftChat({ room });
              setCurrentPage('messages');
            }}
            onShowToast={showToast}
          />
        )}

        {currentPage === 'login' && (
          <AuthPage
            lang={lang}
            onAuthenticated={handleAuthenticated}
            onShowToast={showToast}
          />
        )}

        {currentPage === 'student-dashboard' && user && token && (
          <StudentDashboardPage
            lang={lang}
            user={user}
            token={token}
            favoriteRooms={favoriteRooms}
            favoriteIds={favoriteIds}
            meetings={meetings}
            notifications={notifications}
            onToggleFavorite={handleToggleFavorite}
            onSelectRoom={handleSelectRoom}
            onNavigate={handleNavigate}
            onUpdateMeeting={handleUpdateMeeting}
            onMarkNotificationsRead={handleMarkNotificationsRead}
          />
        )}

        {currentPage === 'landlord-dashboard' && user && token && (
          <LandlordDashboardPage
            lang={lang}
            user={user}
            token={token}
            meetings={meetings}
            onNavigate={handleNavigate}
            onSelectRoom={handleSelectRoom}
            onUpdateMeeting={handleUpdateMeeting}
            onRefreshRooms={fetchRooms}
            onUserUpdated={setUser}
            onShowToast={showToast}
          />
        )}

        {currentPage === 'add-room' && user && token && (
          <AddRoomPage
            lang={lang}
            token={token}
            mapsApiKey={mapsApiKey}
            onRoomCreated={(room) => {
              fetchRooms();
              setSelectedRoomId(room.id);
              setCurrentPage('landlord-dashboard');
            }}
            onCancel={() => handleNavigate('landlord-dashboard')}
            onShowToast={showToast}
          />
        )}

        {currentPage === 'favorites' && user && (
          <FavoritesPage
            lang={lang}
            rooms={favoriteRooms}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            onSelectRoom={handleSelectRoom}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'meetings' && user && (
          <MeetingsPage
            lang={lang}
            user={user}
            meetings={meetings}
            onUpdateMeeting={handleUpdateMeeting}
            onSelectRoom={handleSelectRoom}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'messages' && user && token && (
          <MessagesPage
            lang={lang}
            user={user}
            token={token}
            initialDraftThread={draftChat}
            incomingWsMessage={incomingWsMessage}
            onSelectRoom={handleSelectRoom}
            onShowToast={showToast}
            onThreadsUpdated={fetchUserWorkspace}
          />
        )}

        {currentPage === 'profile' && user && token && (
          <ProfilePage
            lang={lang}
            onChangeLang={setLang}
            user={user}
            token={token}
            onUserUpdated={setUser}
            onLogout={handleLogout}
            onNavigate={handleNavigate}
            onShowToast={showToast}
          />
        )}

        {currentPage === 'admin' && (
          <AdminPanelPage
            lang={lang}
            user={user}
            token={token}
            onAuthenticated={handleAuthenticated}
            onRefreshRooms={fetchRooms}
            onShowToast={showToast}
          />
        )}
      </div>

      <Footer lang={lang} onChangeLang={setLang} onNavigate={handleNavigate} user={user} />
    </div>
  );
}
