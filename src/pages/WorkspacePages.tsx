import { useState, useEffect, useRef } from 'react';
import {
  Check,
  Phone,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest, formatShortDate, formatTimeShort } from '../api';
import { formatINR, t } from '../i18n';
import type {
  ChatMessage,
  ChatThread,
  Complaint,
  Language,
  Meeting,
  PageId,
  RoomListing,
  User,
} from '../types';
import { RoomCard } from '../components/RoomCard';

// ---------------- FAVORITES PAGE ----------------
interface FavoritesPageProps {
  lang: Language;
  rooms: RoomListing[];
  favoriteIds: string[];
  onToggleFavorite: (roomId: string) => void;
  onSelectRoom: (roomId: string) => void;
  onNavigate: (page: PageId) => void;
}

export function FavoritesPage({
  lang,
  rooms,
  favoriteIds,
  onToggleFavorite,
  onSelectRoom,
  onNavigate,
}: FavoritesPageProps) {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">{t(lang, 'myFavorites')}</h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">{rooms.length} saved rooms</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('find-rooms')}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 cursor-pointer"
        >
          {t(lang, 'findRooms')}
        </button>
      </div>

      {rooms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <p className="text-base font-semibold text-[#0F172A] mb-2">Your saved list is empty</p>
          <p className="text-sm text-slate-600 mb-6">
            Save rooms while browsing so you can compare rent, facilities, and schedule visits together.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('find-rooms')}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg cursor-pointer"
          >
            Browse Rooms
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
    </main>
  );
}

// ---------------- MEETINGS PAGE ----------------
interface MeetingsPageProps {
  lang: Language;
  user: User;
  meetings: Meeting[];
  onUpdateMeeting: (id: string, status: Meeting['status']) => void;
  onSelectRoom: (roomId: string) => void;
  onNavigate: (page: PageId) => void;
}

export function MeetingsPage({
  lang,
  user,
  meetings,
  onUpdateMeeting,
  onSelectRoom,
  onNavigate,
}: MeetingsPageProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | Meeting['status']>('All');

  const filtered =
    statusFilter === 'All' ? meetings : meetings.filter((m) => m.status === statusFilter);

  const statuses: ('All' | Meeting['status'])[] = [
    'All',
    'Pending',
    'Accepted',
    'Completed',
    'Rejected',
    'Cancelled',
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">{t(lang, 'myMeetings')}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Track visit requests, owner confirmations, and schedule updates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('find-rooms')}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 cursor-pointer self-start"
        >
          {t(lang, 'findRooms')}
        </button>
      </div>

      <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        {statuses.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              statusFilter === st ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-sm text-slate-600">No meetings in this category.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="divide-y divide-slate-100">
            {filtered.map((m) => {
              const isOwner = m.ownerId === user.id;
              const isStudent = m.studentId === user.id;
              return (
                <div
                  key={m.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                      <span>{m.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {m.date} at {m.time}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectRoom(m.roomId)}
                      className="text-base font-semibold text-[#0F172A] hover:text-[#2563EB] text-left cursor-pointer"
                    >
                      {m.roomTitle}
                    </button>
                    <p className="text-xs text-slate-600">
                      {isOwner
                        ? `Student: ${m.studentName} (${m.studentPhone})`
                        : `Owner: ${m.ownerName} (${m.ownerPhone})`}
                      {m.roomRent ? ` · ${formatINR(m.roomRent)}/mo` : ''}
                    </p>
                    {m.note && <p className="text-xs text-slate-500">Note: {m.note}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-semibold mr-2 ${
                        m.status === 'Accepted'
                          ? 'text-emerald-700'
                          : m.status === 'Completed'
                          ? 'text-[#2563EB]'
                          : m.status === 'Rejected' || m.status === 'Cancelled'
                          ? 'text-red-600'
                          : 'text-amber-700'
                      }`}
                    >
                      {m.status}
                    </span>

                    {isOwner && m.status === 'Pending' && (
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
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}

                    {isOwner && m.status === 'Accepted' && (
                      <button
                        type="button"
                        onClick={() => onUpdateMeeting(m.id, 'Completed')}
                        className="px-3 py-1.5 text-xs font-semibold text-[#2563EB] border border-blue-200 rounded-lg hover:bg-blue-50 cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}

                    {(isStudent || isOwner) &&
                      (m.status === 'Pending' || m.status === 'Accepted') && (
                        <button
                          type="button"
                          onClick={() => onUpdateMeeting(m.id, 'Cancelled')}
                          className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:border-red-300 hover:text-red-600 cursor-pointer"
                        >
                          Cancel Meeting
                        </button>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </main>
  );
}

// ---------------- MESSAGES PAGE ----------------
interface MessagesPageProps {
  lang: Language;
  user: User;
  token: string;
  initialDraftThread: { room: RoomListing } | null;
  incomingWsMessage: ChatMessage | null;
  onSelectRoom: (roomId: string) => void;
  onShowToast: (msg: string, type?: 'info' | 'error') => void;
  onThreadsUpdated: () => void;
}

export function MessagesPage({
  lang,
  user,
  token,
  initialDraftThread,
  incomingWsMessage,
  onSelectRoom,
  onShowToast,
  onThreadsUpdated,
}: MessagesPageProps) {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThread, setActiveThread] = useState<{
    roomId: string;
    otherUserId: string;
    otherUserName: string;
    otherUserPhone: string;
    roomTitle: string;
    roomRent: number;
  } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadThreads = async () => {
    try {
      const res = await apiRequest<{ threads: ChatThread[] }>('/api/messages/threads', { token });
      let list = res.threads;
      if (initialDraftThread) {
        const { room } = initialDraftThread;
        const otherId = room.ownerId;
        if (otherId !== user.id && !list.some((th) => th.roomId === room.id && th.otherUserId === otherId)) {
          const draft: ChatThread = {
            threadKey: `${room.id}::${otherId}`,
            roomId: room.id,
            roomTitle: room.title,
            roomArea: room.area,
            roomRent: room.rent,
            roomPhoto: room.photos[0] || '',
            otherUserId: otherId,
            otherUserName: room.owner?.name || 'Owner',
            otherUserRole: 'landlord',
            otherUserVerified: Boolean(room.owner?.ownerVerified),
            otherUserPhone: room.owner?.phone || '',
            lastMessage: 'Start a conversation',
            lastMessageAt: new Date().toISOString(),
            unreadCount: 0,
          };
          list = [draft, ...list];
        }
      }
      setThreads(list);
      if (!activeThread && list.length > 0) {
        const target = initialDraftThread
          ? list.find((th) => th.roomId === initialDraftThread.room.id) || list[0]
          : list[0];
        setActiveThread({
          roomId: target.roomId,
          otherUserId: target.otherUserId,
          otherUserName: target.otherUserName,
          otherUserPhone: target.otherUserPhone,
          roomTitle: target.roomTitle,
          roomRent: target.roomRent,
        });
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadThreads();
  }, [token, initialDraftThread]);

  useEffect(() => {
    if (!activeThread) return;
    apiRequest<{ messages: ChatMessage[] }>(
      `/api/messages?roomId=${encodeURIComponent(activeThread.roomId)}&otherUserId=${encodeURIComponent(
        activeThread.otherUserId
      )}`,
      { token }
    )
      .then((res) => {
        setMessages(res.messages);
        onThreadsUpdated();
      })
      .catch(() => {});
  }, [activeThread?.roomId, activeThread?.otherUserId, token]);

  useEffect(() => {
    if (!incomingWsMessage) return;
    if (
      activeThread &&
      incomingWsMessage.roomId === activeThread.roomId &&
      (incomingWsMessage.senderId === activeThread.otherUserId ||
        incomingWsMessage.senderId === user.id)
    ) {
      setMessages((prev) =>
        prev.some((m) => m.id === incomingWsMessage.id) ? prev : [...prev, incomingWsMessage]
      );
    }
    loadThreads();
  }, [incomingWsMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !text.trim()) return;
    setSending(true);
    try {
      const res = await apiRequest<{ message: ChatMessage }>('/api/messages', {
        method: 'POST',
        token,
        body: {
          roomId: activeThread.roomId,
          receiverId: activeThread.otherUserId,
          text: text.trim(),
        },
      });
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      setText('');
      loadThreads();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Message failed to send', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">{t(lang, 'messages')}</h1>
        <p className="text-sm text-slate-600 mt-1">Direct, real-time messaging between students and landlords.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
        {/* Threads List */}
        <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
          {threads.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No active conversations yet. Open any room listing and click &ldquo;Chat with Owner&rdquo;.
            </div>
          ) : (
            threads.map((th) => {
              const isSelected =
                activeThread?.roomId === th.roomId && activeThread?.otherUserId === th.otherUserId;
              return (
                <button
                  key={th.threadKey}
                  type="button"
                  onClick={() =>
                    setActiveThread({
                      roomId: th.roomId,
                      otherUserId: th.otherUserId,
                      otherUserName: th.otherUserName,
                      otherUserPhone: th.otherUserPhone,
                      roomTitle: th.roomTitle,
                      roomRent: th.roomRent,
                    })
                  }
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold text-[#0F172A] truncate">
                      {th.otherUserName}
                    </span>
                    {th.unreadCount > 0 && (
                      <span className="text-xs font-mono font-semibold text-[#2563EB]">
                        {th.unreadCount} new
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-slate-600 truncate">{th.roomTitle}</p>
                  <p className="text-xs text-slate-500 truncate mt-1">{th.lastMessage}</p>
                </button>
              );
            })
          )}
        </aside>

        {/* Active Chat Pane */}
        <section className="md:col-span-8 flex flex-col h-[540px]">
          {!activeThread ? (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-500">
              Select a conversation to start messaging.
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-[#F8FAFC]">
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{activeThread.otherUserName}</p>
                  <button
                    type="button"
                    onClick={() => onSelectRoom(activeThread.roomId)}
                    className="text-xs text-[#2563EB] hover:underline text-left cursor-pointer"
                  >
                    {activeThread.roomTitle} · {formatINR(activeThread.roomRent)}/mo
                  </button>
                </div>
                {activeThread.otherUserPhone && (
                  <a
                    href={`tel:${activeThread.otherUserPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-white border border-slate-200 rounded-lg hover:border-[#2563EB]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span className="font-mono">{activeThread.otherUserPhone}</span>
                  </a>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-white">
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center pt-10">
                    Ask about room availability, electricity rates, tiffin options, or visit timings.
                  </p>
                ) : (
                  messages.map((m) => {
                    const mine = m.senderId === user.id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] rounded-xl px-4 py-2.5 text-sm ${
                            mine
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-slate-100 text-[#0F172A]'
                          }`}
                        >
                          <p className="leading-relaxed">{m.text}</p>
                          <p
                            className={`text-[10px] mt-1 font-mono ${
                              mine ? 'text-blue-100' : 'text-slate-400'
                            }`}
                          >
                            {formatTimeShort(m.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={handleSend} className="p-4 border-t border-slate-200 flex items-center gap-3">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

// ---------------- PROFILE PAGE ----------------
interface ProfilePageProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  user: User;
  token: string;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
  onNavigate: (page: PageId) => void;
  onShowToast: (msg: string, type?: 'info' | 'error') => void;
}

export function ProfilePage({
  lang,
  onChangeLang,
  user,
  token,
  onUserUpdated,
  onLogout,
  onNavigate,
  onShowToast,
}: ProfilePageProps) {
  const [name, setName] = useState(user.name);
  const [collegeOrCity, setCollegeOrCity] = useState(user.collegeOrCity);
  const [phone, setPhone] = useState(user.phone);
  const [otpSentHint, setOtpSentHint] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/profile', {
        method: 'PUT',
        token,
        body: { name, collegeOrCity },
      });
      onUserUpdated(res.user);
      onShowToast('Profile updated.');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSendOtp = async () => {
    try {
      const res = await apiRequest<{ sent: boolean; verificationCodeHint: string }>('/api/auth/send-otp', {
        method: 'POST',
        token,
        body: { phone },
      });
      setOtpSentHint(res.verificationCodeHint);
      onShowToast('6-digit verification code sent.');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to send code', 'error');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/verify-otp', {
        method: 'POST',
        token,
        body: { code: otpCode },
      });
      onUserUpdated(res.user);
      setOtpSentHint(null);
      setOtpCode('');
      onShowToast('Phone number verified!');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Invalid code', 'error');
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">{t(lang, 'profile')}</h1>
          <p className="text-xs text-slate-500 mt-1">
            Account ID: <span className="font-mono">{user.id}</span> · Role: {user.role}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="px-4 py-2 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
        >
          {t(lang, 'signOut')}
        </button>
      </div>

      {/* Profile Edit */}
      <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-[#0F172A]">Account Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {user.role === 'student' ? 'College / Coaching' : 'City / Area'}
            </label>
            <input
              type="text"
              value={collegeOrCity}
              onChange={(e) => setCollegeOrCity(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>
        <p className="text-xs text-slate-500">Email: {user.email}</p>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Verified Phone */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Phone Verification</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified numbers earn higher trust with landlords and students.
            </p>
          </div>
          {user.phoneVerified && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              {t(lang, 'phoneVerified')}
            </span>
          )}
        </div>

        {!user.phoneVerified && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 px-3 py-2 text-sm font-mono bg-[#F8FAFC] border border-slate-200 rounded-lg"
              />
              <button
                type="button"
                onClick={handleSendOtp}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Send Verification Code
              </button>
            </div>

            {otpSentHint && (
              <form onSubmit={handleVerifyOtp} className="p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                <p className="text-xs text-slate-700">
                  Preview SMS Code: <span className="font-mono font-bold">{otpSentHint}</span>
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="flex-1 px-3 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded-md"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold text-white bg-[#2563EB] rounded-md cursor-pointer"
                  >
                    Verify
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Language & Admin */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">{t(lang, 'languageLabel')}</h2>
          <p className="text-xs text-slate-500">Switch interface between English and Hindi.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                lang === 'en' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('hi')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                lang === 'hi' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
              }`}
            >
              हिन्दी
            </button>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg hover:border-[#2563EB] cursor-pointer"
          >
            {t(lang, 'adminPanel')}
          </button>
        </div>
      </div>
    </main>
  );
}

// ---------------- ADMIN PANEL PAGE ----------------
interface AdminPanelPageProps {
  lang: Language;
  user: User | null;
  token: string | null;
  onAuthenticated: (token: string, user: User) => void;
  onRefreshRooms: () => void;
  onShowToast: (msg: string, type?: 'info' | 'error') => void;
}

export function AdminPanelPage({
  lang,
  user,
  token,
  onAuthenticated,
  onRefreshRooms,
  onShowToast,
}: AdminPanelPageProps) {
  const [adminStatus, setAdminStatus] = useState<{
    hasEnvPasscode: boolean;
    hasClaimedAdmin: boolean;
  } | null>(null);
  const [claimName, setClaimName] = useState('RoomMitra Admin');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState<string | null>(null);

  const [tab, setTab] = useState<'rooms' | 'landlords' | 'students' | 'complaints' | 'bookings'>('rooms');
  const [overview, setOverview] = useState<{
    students: User[];
    landlords: User[];
    rooms: RoomListing[];
    complaints: Complaint[];
    meetings: Meeting[];
  } | null>(null);

  useEffect(() => {
    apiRequest<{ hasEnvPasscode: boolean; hasClaimedAdmin: boolean }>('/api/admin/status')
      .then(setAdminStatus)
      .catch(() => {});
  }, []);

  const loadOverview = () => {
    if (!token || user?.role !== 'admin') return;
    apiRequest<{
      students: User[];
      landlords: User[];
      rooms: RoomListing[];
      complaints: Complaint[];
      meetings: Meeting[];
    }>('/api/admin/overview', { token })
      .then(setOverview)
      .catch(() => {});
  };

  useEffect(() => {
    loadOverview();
  }, [token, user?.role]);

  const handleAdminClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthErr(null);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/admin-claim', {
        method: 'POST',
        body: { name: claimName, email: claimEmail, password: claimPassword },
      });
      onAuthenticated(res.token, res.user);
      onShowToast('Admin account claimed and signed in!');
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Claim failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthErr(null);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/admin-login', {
        method: 'POST',
        body: { email: claimEmail, password: claimPassword },
      });
      onAuthenticated(res.token, res.user);
      onShowToast('Signed in to Admin Panel.');
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Invalid admin credentials');
    } finally {
      setAuthBusy(false);
    }
  };

  if (!user || user.role !== 'admin' || !token) {
    const showFirstRunClaim =
      adminStatus && !adminStatus.hasEnvPasscode && !adminStatus.hasClaimedAdmin;

    return (
      <main className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A]">{t(lang, 'adminPanel')}</h1>
            <p className="text-xs text-slate-600 mt-1">
              {showFirstRunClaim
                ? 'First-run setup: claim your administrator credentials to manage listings, owner verification, and complaints.'
                : 'Sign in with administrator credentials or configured ADMIN_PASSCODE.'}
            </p>
          </div>

          {authErr && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {authErr}
            </div>
          )}

          <form onSubmit={showFirstRunClaim ? handleAdminClaim : handleAdminLogin} className="space-y-4">
            {showFirstRunClaim && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Admin Name</label>
                <input
                  type="text"
                  required
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg"
                />
              </div>
            )}

            {(!adminStatus?.hasEnvPasscode || showFirstRunClaim) && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Admin Email</label>
                <input
                  type="email"
                  required={!adminStatus?.hasEnvPasscode}
                  value={claimEmail}
                  onChange={(e) => setClaimEmail(e.target.value)}
                  placeholder="admin@roommitra.in"
                  className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {adminStatus?.hasEnvPasscode ? 'Admin Passcode' : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={claimPassword}
                onChange={(e) => setClaimPassword(e.target.value)}
                placeholder="Enter password / passcode"
                className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              {authBusy
                ? 'Verifying...'
                : showFirstRunClaim
                ? 'Claim First-Run Admin Account'
                : 'Sign In to Admin Panel'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const updateRoomApproval = async (roomId: string, approvalStatus: RoomListing['approvalStatus']) => {
    try {
      await apiRequest(`/api/admin/rooms/${roomId}`, {
        method: 'PATCH',
        token,
        body: { approvalStatus },
      });
      loadOverview();
      onRefreshRooms();
      onShowToast(`Room ${roomId} updated to ${approvalStatus}`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const updateUserModeration = async (
    userId: string,
    payload: { ownerVerified?: boolean; suspended?: boolean }
  ) => {
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        token,
        body: payload,
      });
      loadOverview();
      onRefreshRooms();
      onShowToast('User status updated.');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const updateComplaint = async (id: string, status: Complaint['status']) => {
    try {
      await apiRequest(`/api/admin/complaints/${id}`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      loadOverview();
      onShowToast(`Complaint marked ${status}`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">{t(lang, 'adminPanel')}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Moderation console · Verify owners, approve listings, resolve complaints, and audit bookings.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        {(
          [
            ['rooms', `Listings (${overview?.rooms.length ?? 0})`],
            ['landlords', `Landlords (${overview?.landlords.length ?? 0})`],
            ['students', `Students (${overview?.students.length ?? 0})`],
            ['complaints', `Complaints (${overview?.complaints.length ?? 0})`],
            ['bookings', `Bookings (${overview?.meetings.length ?? 0})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === key ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {!overview ? (
        <div className="h-48 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      ) : tab === 'rooms' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto p-6">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 pr-4">Listing</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4 text-right">Rent</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {overview.rooms.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold text-[#0F172A]">{r.title}</p>
                    <p className="text-xs text-slate-500 font-mono">
                      {r.id} · {r.area}, {r.city}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">{r.owner?.name || r.ownerId}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                    {formatINR(r.rent)}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold">
                    <span
                      className={
                        r.approvalStatus === 'Approved'
                          ? 'text-emerald-700'
                          : r.approvalStatus === 'Removed'
                          ? 'text-red-600'
                          : 'text-amber-700'
                      }
                    >
                      {r.approvalStatus}
                    </span>
                  </td>
                  <td className="py-3.5 pl-4 text-right space-x-2 whitespace-nowrap">
                    {r.approvalStatus !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() => updateRoomApproval(r.id, 'Approved')}
                        className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 rounded-md cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    {r.approvalStatus !== 'Removed' && (
                      <button
                        type="button"
                        onClick={() => updateRoomApproval(r.id, 'Removed')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-600 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove Fake
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'landlords' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto p-6">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 pr-4">Landlord</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {overview.landlords.map((u) => (
                <tr key={u.id}>
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold text-[#0F172A]">{u.name}</p>
                    <p className="text-xs text-slate-500">
                      {u.email} · {u.collegeOrCity}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs">{u.phone}</td>
                  <td className="py-3.5 px-4 text-xs font-semibold">
                    {u.ownerVerified ? (
                      <span className="inline-flex items-center gap-1 text-[#2563EB]">
                        <ShieldCheck className="w-4 h-4" /> Verified Owner
                      </span>
                    ) : u.verificationRequested ? (
                      <span className="text-amber-700">Requested Verification</span>
                    ) : (
                      <span className="text-slate-500">Unverified</span>
                    )}
                  </td>
                  <td className="py-3.5 pl-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => updateUserModeration(u.id, { ownerVerified: !u.ownerVerified })}
                      className="px-3 py-1 text-xs font-semibold text-white bg-[#2563EB] rounded-md cursor-pointer"
                    >
                      {u.ownerVerified ? 'Revoke Verify' : 'Verify Owner'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateUserModeration(u.id, { suspended: !u.suspended })}
                      className="px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200 rounded-md cursor-pointer"
                    >
                      {u.suspended ? 'Reactivate' : 'Suspend'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'students' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto p-6">
          {overview.students.length === 0 ? (
            <p className="text-sm text-slate-500">No registered students yet.</p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">Student</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {overview.students.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-[#0F172A]">{u.name}</p>
                      <p className="text-xs text-slate-500">
                        {u.email} · {u.collegeOrCity}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs">
                      {u.phone} {u.phoneVerified ? '(Verified)' : ''}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">{formatShortDate(u.createdAt)}</td>
                    <td className="py-3.5 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => updateUserModeration(u.id, { suspended: !u.suspended })}
                        className="px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200 rounded-md cursor-pointer"
                      >
                        {u.suspended ? 'Reactivate' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : tab === 'complaints' ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          {overview.complaints.length === 0 ? (
            <p className="text-sm text-slate-500">No open complaints or reports.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {overview.complaints.map((c) => (
                <div key={c.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {c.roomTitle} ({c.roomId})
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Reported by {c.reporterName}: &ldquo;{c.reason}&rdquo;
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-slate-600 mr-2">{c.status}</span>
                    {c.status === 'Open' && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateComplaint(c.id, 'Resolved')}
                          className="px-3 py-1 text-xs font-semibold text-white bg-[#2563EB] rounded-md cursor-pointer"
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => updateComplaint(c.id, 'Dismissed')}
                          className="px-3 py-1 text-xs font-medium text-slate-600 border border-slate-200 rounded-md cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto p-6">
          {overview.meetings.length === 0 ? (
            <p className="text-sm text-slate-500">No meeting bookings recorded yet.</p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">Meeting ID</th>
                  <th className="py-3 px-4">Room</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 pl-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {overview.meetings.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 pr-4 font-mono text-xs">{m.id}</td>
                    <td className="py-3 px-4 text-xs font-medium">{m.roomTitle}</td>
                    <td className="py-3 px-4 text-xs">{m.studentName}</td>
                    <td className="py-3 px-4 text-xs">{m.ownerName}</td>
                    <td className="py-3 px-4 font-mono text-xs">
                      {m.date} {m.time}
                    </td>
                    <td className="py-3 pl-4 text-right text-xs font-semibold">{m.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </main>
  );
}
