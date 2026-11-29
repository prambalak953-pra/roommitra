import { useState, useEffect } from 'react';
import {
  Bell,
  Check,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest, formatShortDate } from '../api';
import {
  CITY_COORDS,
  FACILITIES_LIST,
  GENDER_PREFS,
  ROOM_TYPES,
  formatINR,
  t,
  tFacility,
  tGender,
  tRoomType,
} from '../i18n';
import type {
  AppNotification,
  AvailabilityStatus,
  GenderPreference,
  Language,
  Meeting,
  PageId,
  RoomListing,
  RoomType,
  User,
} from '../types';
import { RoomCard } from '../components/RoomCard';
import { RoomMap } from '../components/RoomMap';

const SAMPLE_PHOTOS = [
  '/src/assets/images/room_single_study_1795598502646.jpg',
  '/src/assets/images/room_shared_twin_1795598504543.jpg',
  '/src/assets/images/room_modern_flat_1795598502929.jpg',
  '/src/assets/images/room_pg_deluxe_1795598501644.jpg',
];

interface StudentDashboardProps {
  lang: Language;
  user: User;
  token: string;
  favoriteRooms: RoomListing[];
  favoriteIds: string[];
  meetings: Meeting[];
  notifications: AppNotification[];
  onToggleFavorite: (roomId: string) => void;
  onSelectRoom: (roomId: string) => void;
  onNavigate: (page: PageId) => void;
  onUpdateMeeting: (id: string, status: Meeting['status']) => void;
  onMarkNotificationsRead: () => void;
}

export function StudentDashboardPage({
  lang,
  user,
  favoriteRooms,
  favoriteIds,
  meetings,
  notifications,
  onToggleFavorite,
  onSelectRoom,
  onNavigate,
  onUpdateMeeting,
  onMarkNotificationsRead,
}: StudentDashboardProps) {
  const pendingCount = meetings.filter((m) => m.status === 'Pending').length;
  const acceptedCount = meetings.filter((m) => m.status === 'Accepted').length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
            {t(lang, 'studentPortal')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {user.name} · {user.collegeOrCity} ·{' '}
            {user.phoneVerified ? t(lang, 'phoneVerified') : 'Phone unverified'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('find-rooms')}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t(lang, 'findRooms')}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Saved Rooms</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">
            {favoriteRooms.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Pending Visits</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#F59E0B] mt-1">
            {pendingCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Confirmed Visits</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {acceptedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Unread Alerts</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#2563EB] mt-1">
            {unreadNotifs}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F172A]">{t(lang, 'myMeetings')}</h2>
            <button
              type="button"
              onClick={() => onNavigate('meetings')}
              className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {meetings.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600 mb-4">
                You haven&apos;t scheduled any room visits yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('find-rooms')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg cursor-pointer"
              >
                Browse Verified Rooms
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {meetings.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectRoom(m.roomId)}
                      className="text-sm font-semibold text-[#0F172A] hover:text-[#2563EB] text-left cursor-pointer"
                    >
                      {m.roomTitle}
                    </button>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                      {m.date} · {m.time} · Owner: {m.ownerName}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-xs font-semibold ${
                        m.status === 'Accepted'
                          ? 'text-emerald-700'
                          : m.status === 'Rejected' || m.status === 'Cancelled'
                          ? 'text-red-600'
                          : 'text-amber-700'
                      }`}
                    >
                      {m.status}
                    </span>
                    {(m.status === 'Pending' || m.status === 'Accepted') && (
                      <button
                        type="button"
                        onClick={() => onUpdateMeeting(m.id, 'Cancelled')}
                        className="px-2.5 py-1 text-xs font-medium text-red-600 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Notifications */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#2563EB]" />
              Notifications
            </h2>
            {unreadNotifs > 0 && (
              <button
                type="button"
                onClick={onMarkNotificationsRead}
                className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No notifications yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {notifications.slice(0, 8).map((n) => (
                <div
                  key={n.id}
                  onClick={() => onNavigate(n.linkPage)}
                  className={`py-3 first:pt-0 last:pb-0 cursor-pointer ${
                    n.read ? 'opacity-70' : ''
                  }`}
                >
                  <p className="text-xs font-semibold text-[#0F172A]">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.body}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{formatShortDate(n.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {/* Saved Rooms Preview */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0F172A]">{t(lang, 'myFavorites')}</h2>
          <button
            type="button"
            onClick={() => onNavigate('favorites')}
            className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            View All
          </button>
        </div>

        {favoriteRooms.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-sm text-slate-600">No saved rooms yet. Click the heart icon on any room to shortlist it.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favoriteRooms.slice(0, 3).map((room) => (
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
    </main>
  );
}

interface LandlordDashboardProps {
  lang: Language;
  user: User;
  token: string;
  meetings: Meeting[];
  onNavigate: (page: PageId) => void;
  onSelectRoom: (roomId: string) => void;
  onUpdateMeeting: (id: string, status: Meeting['status']) => void;
  onRefreshRooms: () => void;
  onUserUpdated: (user: User) => void;
  onShowToast: (msg: string, type?: 'info' | 'error') => void;
}

export function LandlordDashboardPage({
  lang,
  user,
  token,
  meetings,
  onNavigate,
  onSelectRoom,
  onUpdateMeeting,
  onRefreshRooms,
  onUserUpdated,
  onShowToast,
}: LandlordDashboardProps) {
  const [myRooms, setMyRooms] = useState<RoomListing[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOwnerRooms = () => {
    setLoading(true);
    apiRequest<{ rooms: RoomListing[] }>(
      `/api/rooms?ownerId=${encodeURIComponent(user.id)}&includeAll=true`,
      { token }
    )
      .then((res) => setMyRooms(res.rooms))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOwnerRooms();
  }, [user.id, token]);

  const handleToggleAvailability = async (room: RoomListing) => {
    const nextAvail = room.availability === 'Available' ? 'Occupied' : 'Available';
    try {
      const res = await apiRequest<{ room: RoomListing }>(`/api/rooms/${room.id}`, {
        method: 'PATCH',
        token,
        body: { availability: nextAvail },
      });
      setMyRooms((prev) => prev.map((r) => (r.id === room.id ? res.room : r)));
      onRefreshRooms();
      onShowToast(`Listing marked as ${nextAvail}`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    try {
      await apiRequest(`/api/rooms/${roomId}`, { method: 'DELETE', token });
      setMyRooms((prev) => prev.filter((r) => r.id !== roomId));
      onRefreshRooms();
      onShowToast('Listing removed.');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleRequestVerification = async () => {
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/profile', {
        method: 'PUT',
        token,
        body: { requestOwnerVerification: true },
      });
      onUserUpdated(res.user);
      onShowToast('Verification request submitted for admin review.');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to request verification', 'error');
    }
  };

  const totalViews = myRooms.reduce((sum, r) => sum + (r.views || 0), 0);
  const pendingMeetings = meetings.filter((m) => m.status === 'Pending');

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
            {t(lang, 'landlordPortal')}
          </h1>
          <p className="text-sm text-slate-600 mt-1 flex items-center gap-2">
            <span>{user.name}</span>
            <span aria-hidden="true">·</span>
            {user.ownerVerified ? (
              <span className="inline-flex items-center gap-1 text-[#2563EB] font-medium">
                <ShieldCheck className="w-4 h-4" />
                {t(lang, 'ownerVerified')}
              </span>
            ) : (
              <span className="text-amber-700 font-medium">
                {user.verificationRequested ? 'Verification Under Review' : 'Unverified Landlord'}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!user.ownerVerified && !user.verificationRequested && (
            <button
              type="button"
              onClick={handleRequestVerification}
              className="px-4 py-2.5 text-xs font-semibold text-[#0F172A] bg-white border border-slate-200 rounded-lg hover:border-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Request Owner Verification
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('add-room')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t(lang, 'addNewRoom')}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">My Listings</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">
            {myRooms.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Pending Visit Requests</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#F59E0B] mt-1">
            {pendingMeetings.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Listing Views</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#2563EB] mt-1">
            {totalViews}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Confirmed Visits</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {meetings.filter((m) => m.status === 'Accepted').length}
          </p>
        </div>
      </div>

      {/* Incoming Meeting Requests */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#0F172A]">Incoming Visit Requests</h2>
        {meetings.length === 0 ? (
          <p className="text-sm text-slate-500">No student visit requests yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {meetings.map((m) => (
              <div
                key={m.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {m.studentName} · <span className="font-mono text-xs">{m.studentPhone}</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Room: {m.roomTitle} · <span className="font-mono">{m.date} at {m.time}</span>
                  </p>
                  {m.note && <p className="text-xs text-slate-500 mt-1">Note: &ldquo;{m.note}&rdquo;</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs font-semibold mr-2 ${
                      m.status === 'Accepted'
                        ? 'text-emerald-700'
                        : m.status === 'Rejected' || m.status === 'Cancelled'
                        ? 'text-red-600'
                        : 'text-amber-700'
                    }`}
                  >
                    {m.status}
                  </span>

                  {m.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpdateMeeting(m.id, 'Accepted')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateMeeting(m.id, 'Rejected')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {m.status === 'Accepted' && (
                    <button
                      type="button"
                      onClick={() => onUpdateMeeting(m.id, 'Completed')}
                      className="px-3 py-1.5 text-xs font-semibold text-[#2563EB] border border-blue-200 rounded-lg hover:bg-blue-50 cursor-pointer"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Room Listings Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#0F172A]">Manage Room Listings</h2>
        {loading ? (
          <div className="h-32 bg-slate-100 rounded-xl animate-pulse" />
        ) : myRooms.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-600 mb-4">You haven&apos;t listed any rooms yet.</p>
            <button
              type="button"
              onClick={() => onNavigate('add-room')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg cursor-pointer"
            >
              Add Your First Room
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">Room</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Rent</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4">Moderation</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {myRooms.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3.5 pr-4">
                      <button
                        type="button"
                        onClick={() => onSelectRoom(r.id)}
                        className="font-semibold text-[#0F172A] hover:text-[#2563EB] text-left cursor-pointer"
                      >
                        {r.title}
                      </button>
                      <p className="text-xs font-mono text-slate-500">{r.id}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {r.area}, {r.city}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatINR(r.rent)}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(r)}
                        className={`text-xs font-semibold underline cursor-pointer ${
                          r.availability === 'Available' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {r.availability}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                      {r.approvalStatus}
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteRoom(r.id)}
                        aria-label="Delete listing"
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

interface AddRoomPageProps {
  lang: Language;
  token: string;
  mapsApiKey: string;
  onRoomCreated: (room: RoomListing) => void;
  onCancel: () => void;
  onShowToast: (msg: string, type?: 'info' | 'error') => void;
}

export function AddRoomPage({
  lang,
  token,
  mapsApiKey,
  onRoomCreated,
  onCancel,
  onShowToast,
}: AddRoomPageProps) {
  const [title, setTitle] = useState('');
  const [city, setCity] = useState('Bhopal');
  const [area, setArea] = useState('MP Nagar');
  const [address, setAddress] = useState('');
  const [rent, setRent] = useState('5000');
  const [securityDeposit, setSecurityDeposit] = useState('5000');
  const [roomType, setRoomType] = useState<RoomType>('Single Room');
  const [genderPreference, setGenderPreference] = useState<GenderPreference>('Any');
  const [availability, setAvailability] = useState<AvailabilityStatus>('Available');
  const [facilities, setFacilities] = useState<string[]>(['WiFi', 'Water', 'Electricity', 'Study Table', 'Bed', 'Fan']);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([SAMPLE_PHOTOS[0]]);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: 23.2332, lng: 77.4343 });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const cityAreas = Object.keys(CITY_COORDS[city]?.areas || {});

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const firstArea = Object.keys(CITY_COORDS[nextCity]?.areas || {})[0] || '';
    setArea(firstArea);
    const areaCoord = CITY_COORDS[nextCity]?.areas[firstArea] || CITY_COORDS[nextCity];
    if (areaCoord) setCoords({ lat: areaCoord.lat, lng: areaCoord.lng });
  };

  const handleAreaChange = (nextArea: string) => {
    setArea(nextArea);
    const areaCoord = CITY_COORDS[city]?.areas[nextArea];
    if (areaCoord) setCoords({ lat: areaCoord.lat, lng: areaCoord.lng });
  };

  const toggleFacility = (fac: string) => {
    setFacilities((prev) =>
      prev.includes(fac) ? prev.filter((f) => f !== fac) : [...prev, fac]
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files).slice(0, 4)) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const uploaded = await apiRequest<{ url: string }>('/api/upload', {
          method: 'POST',
          token,
          body: { dataUrl },
        });
        setPhotos((prev) => [...prev.slice(0, 5), uploaded.url]);
      }
      onShowToast('Room photo uploaded!');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Photo upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ room: RoomListing }>('/api/rooms', {
        method: 'POST',
        token,
        body: {
          title,
          city,
          area,
          address,
          lat: coords.lat,
          lng: coords.lng,
          rent: Number(rent),
          securityDeposit: Number(securityDeposit),
          roomType,
          genderPreference,
          availability,
          facilities,
          description,
          photos,
        },
      });
      onShowToast('Room listing published!');
      onRoomCreated(res.room);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not publish room', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">{t(lang, 'addNewRoom')}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Add accurate monthly rent, security deposit, facilities, and pin location on the map.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-[#0F172A] cursor-pointer"
        >
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Room Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Affordable Student Room near Zone-II Coaching"
            className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t(lang, 'city')}</label>
            <select
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            >
              {Object.keys(CITY_COORDS).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t(lang, 'area')}</label>
            <select
              value={area}
              onChange={(e) => handleAreaChange(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            >
              {cityAreas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t(lang, 'roomType')}</label>
            <select
              value={roomType}
              onChange={(e) => setRoomType(e.target.value as RoomType)}
              className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            >
              {ROOM_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {tRoomType(lang, rt)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Street Address</label>
          <input
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House/Plot number, Street, Landmark, PIN"
            className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Monthly Rent (₹)</label>
            <input
              type="number"
              required
              min={500}
              value={rent}
              onChange={(e) => setRent(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Security Deposit (₹)</label>
            <input
              type="number"
              required
              min={0}
              value={securityDeposit}
              onChange={(e) => setSecurityDeposit(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t(lang, 'genderPref')}</label>
            <select
              value={genderPreference}
              onChange={(e) => setGenderPreference(e.target.value as GenderPreference)}
              className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            >
              {GENDER_PREFS.map((g) => (
                <option key={g} value={g}>
                  {tGender(lang, g)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t(lang, 'availability')}</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)}
              className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            >
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">{t(lang, 'facilities')}</label>
          <div className="flex flex-wrap gap-3">
            {FACILITIES_LIST.map((fac) => {
              const checked = facilities.includes(fac);
              return (
                <label
                  key={fac}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    checked
                      ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleFacility(fac)}
                    className="sr-only"
                  />
                  <span>{tFacility(lang, fac)}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mention walking distance to coaching/college, water timings, electricity meter details, or house rules..."
            className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        {/* Map Pin Picker */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-slate-700">
              Pin Exact Location (Click map to adjust)
            </label>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
            </span>
          </div>
          <RoomMap
            apiKey={mapsApiKey}
            center={coords}
            zoom={14}
            heightClass="h-64"
            lang={lang}
            pickerMode
            pickedLocation={coords}
            onPickLocation={setCoords}
          />
        </div>

        {/* Photos Upload */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700">Room Photos</label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F172A] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'Uploading...' : 'Upload Photos'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handlePhotoUpload}
                className="sr-only"
              />
            </label>
            <span className="text-xs text-slate-500">Or toggle curated sample interior photos:</span>
            {SAMPLE_PHOTOS.map((sp, i) => {
              const active = photos.includes(sp);
              return (
                <button
                  key={sp}
                  type="button"
                  onClick={() =>
                    setPhotos((prev) =>
                      prev.includes(sp) ? prev.filter((p) => p !== sp) : [...prev, sp]
                    )
                  }
                  className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                    active
                      ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  Photo {i + 1}
                </button>
              );
            })}
          </div>

          {photos.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-1">
              {photos.map((p) => (
                <div key={p} className="relative w-24 h-18 rounded-lg overflow-hidden border border-slate-200">
                  <img src={p} alt="Room preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotos((prev) => prev.filter((item) => item !== p))}
                    aria-label="Remove photo"
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center text-[10px] cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-[#0F172A] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Publishing...' : 'Publish Room Listing'}
          </button>
        </div>
      </form>
    </main>
  );
}
