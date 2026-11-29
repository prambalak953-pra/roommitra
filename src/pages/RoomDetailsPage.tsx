import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Star,
  Building2,
} from 'lucide-react';
import { apiRequest, formatShortDate } from '../api';
import { formatINR, t, tFacility, tGender, tRoomType } from '../i18n';
import type { Language, PageId, Review, RoomListing, User } from '../types';
import { RoomMap } from '../components/RoomMap';

interface RoomDetailsPageProps {
  roomId: string;
  lang: Language;
  user: User | null;
  token: string | null;
  mapsApiKey: string;
  favoriteIds: string[];
  onToggleFavorite: (roomId: string) => void;
  onBack: () => void;
  onNavigate: (page: PageId) => void;
  onOpenChat: (room: RoomListing) => void;
  onShowToast: (msg: string, type?: 'info' | 'error') => void;
}

const TIME_SLOTS = ['10:00 AM', '12:00 PM', '03:00 PM', '05:30 PM', '07:00 PM'];

export function RoomDetailsPage({
  roomId,
  lang,
  user,
  token,
  mapsApiKey,
  favoriteIds,
  onToggleFavorite,
  onBack,
  onNavigate,
  onOpenChat,
  onShowToast,
}: RoomDetailsPageProps) {
  const [room, setRoom] = useState<RoomListing | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [imgError, setImgError] = useState(false);

  // Meeting booking state
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [meetingDate, setMeetingDate] = useState(tomorrow);
  const [meetingTime, setMeetingTime] = useState(TIME_SLOTS[0]);
  const [meetingNote, setMeetingNote] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookedSuccess, setBookedSuccess] = useState(false);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  // Complaint state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setActivePhotoIdx(0);
    setImgError(false);
    setBookedSuccess(false);

    apiRequest<{ room: RoomListing; reviews: Review[] }>(`/api/rooms/${encodeURIComponent(roomId)}`, {
      token,
    })
      .then((data) => {
        if (!active) return;
        setRoom(data.room);
        setReviews(data.reviews);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load room details');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [roomId, token]);

  const handleBookMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      onShowToast('Please sign in to schedule a visit.', 'error');
      onNavigate('login');
      return;
    }
    if (!room) return;
    setBookingBusy(true);
    try {
      await apiRequest('/api/meetings', {
        method: 'POST',
        token,
        body: {
          roomId: room.id,
          date: meetingDate,
          time: meetingTime,
          note: meetingNote,
        },
      });
      setBookedSuccess(true);
      setMeetingNote('');
      onShowToast('Visit request sent to owner!');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not book visit', 'error');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      onShowToast('Please sign in to leave a review.', 'error');
      onNavigate('login');
      return;
    }
    if (!room || !reviewComment.trim()) return;
    setReviewBusy(true);
    try {
      const data = await apiRequest<{ review: Review }>('/api/reviews', {
        method: 'POST',
        token,
        body: {
          roomId: room.id,
          rating: reviewRating,
          comment: reviewComment.trim(),
        },
      });
      setReviews((prev) => [data.review, ...prev]);
      setReviewComment('');
      onShowToast('Review submitted!');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not submit review', 'error');
    } finally {
      setReviewBusy(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      onShowToast('Please sign in to report an issue.', 'error');
      onNavigate('login');
      return;
    }
    if (!room || !reportReason.trim()) return;
    setReportBusy(true);
    try {
      await apiRequest('/api/complaints', {
        method: 'POST',
        token,
        body: { roomId: room.id, reason: reportReason.trim() },
      });
      setReportOpen(false);
      setReportReason('');
      onShowToast('Report submitted to RoomMitra moderation.');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to submit report', 'error');
    } finally {
      setReportBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-96 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      </main>
    );
  }

  if (error || !room) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-lg font-semibold text-[#0F172A] mb-2">{error || 'Room not found'}</p>
          <button
            type="button"
            onClick={onBack}
            className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg cursor-pointer"
          >
            Back to Rooms
          </button>
        </div>
      </main>
    );
  }

  const isFav = favoriteIds.includes(room.id);
  const photos = room.photos.length > 0 ? room.photos : ['/src/assets/images/room_single_study_1795598502646.jpg'];
  const activePhoto = photos[activePhotoIdx] || photos[0];
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Listings
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Content Column */}
        <div className="lg:col-span-8 space-y-8">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="aspect-[16/10] bg-slate-100 rounded-2xl overflow-hidden border border-slate-200">
              {!imgError && activePhoto ? (
                <img
                  src={activePhoto}
                  alt={room.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-500">
                  <Building2 className="w-10 h-10 mb-2" />
                  <span className="text-sm">{room.title}</span>
                </div>
              )}
            </div>

            {photos.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {photos.map((src, idx) => (
                  <button
                    key={src + idx}
                    type="button"
                    onClick={() => {
                      setActivePhotoIdx(idx);
                      setImgError(false);
                    }}
                    className={`w-24 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      idx === activePhotoIdx ? 'border-[#2563EB]' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={src}
                      alt={`${room.title} view ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Room Header & Specs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                <span className="font-mono text-slate-700">{room.id}</span>
                <span aria-hidden="true">·</span>
                <span>{room.city}</span>
                <span aria-hidden="true">·</span>
                <span>{room.area}</span>
                <span aria-hidden="true">·</span>
                <span>{tRoomType(lang, room.roomType)}</span>
                <span aria-hidden="true">·</span>
                <span>{tGender(lang, room.genderPreference)}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] leading-tight text-balance">
                {room.title}
              </h1>

              <p className="text-sm text-slate-600 mt-2 flex items-start gap-1.5">
                <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                <span>{room.address}</span>
              </p>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <h2 className="text-base font-semibold text-[#0F172A] mb-2">About this Room</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{room.description}</p>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <h2 className="text-base font-semibold text-[#0F172A] mb-3">{t(lang, 'facilities')}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {room.facilities.map((fac) => (
                  <div
                    key={fac}
                    className="flex items-center gap-2 text-sm text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded-lg px-3 py-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span>{tFacility(lang, fac)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <h2 className="text-base font-semibold text-[#0F172A] mb-3">Location Map</h2>
              <RoomMap
                apiKey={mapsApiKey}
                rooms={[room]}
                center={{ lat: room.lat, lng: room.lng }}
                zoom={15}
                heightClass="h-72"
                lang={lang}
                selectedRoomId={room.id}
              />
            </div>
          </div>

          {/* Student Reviews */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">{t(lang, 'reviews')}</h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {reviews.length} reviews {avgRating ? `· ${avgRating} / 5.0 average` : ''}
                </p>
              </div>
              {avgRating && (
                <div className="flex items-center gap-1.5 text-lg font-bold font-mono tabular-nums text-[#0F172A]">
                  <Star className="w-5 h-5 fill-[#F59E0B] text-[#F59E0B]" />
                  {avgRating}
                </div>
              )}
            </div>

            <form onSubmit={handleSubmitReview} className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-[#0F172A]">{t(lang, 'writeReview')}</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-0.5 cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= reviewRating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your visit experience, landlord responsiveness, or neighborhood safety..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={reviewBusy || !reviewComment.trim()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {reviewBusy ? 'Submitting...' : t(lang, 'submitReview')}
                </button>
              </div>
            </form>

            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">No student reviews yet. Be the first to review after your visit.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-semibold text-[#0F172A]">{rev.studentName}</span>
                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        {rev.rating}/5 · {formatShortDate(rev.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Right Booking & Owner Module */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
                  {formatINR(room.rent)}
                  <span className="text-sm font-sans font-normal text-slate-500">{t(lang, 'perMonth')}</span>
                </p>
                <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                  {t(lang, 'deposit')}: {formatINR(room.securityDeposit)}
                </p>
              </div>
              <span
                className={`text-xs font-semibold ${
                  room.availability === 'Available' ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {room.availability === 'Available' ? t(lang, 'available') : t(lang, 'occupied')}
              </span>
            </div>

            {/* Owner Details */}
            {room.owner && (
              <div className="space-y-3 pb-4 border-b border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">Property Owner</p>
                    <p className="text-sm font-semibold text-[#0F172A]">{room.owner.name}</p>
                  </div>
                  {room.owner.ownerVerified && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB]">
                      <ShieldCheck className="w-4 h-4" />
                      {t(lang, 'ownerVerified')}
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-600 flex items-center justify-between">
                  <span className="font-mono tabular-nums">
                    {user ? room.owner.phone : room.owner.phoneMasked}
                  </span>
                  {room.owner.phoneVerified && (
                    <span className="text-emerald-700 font-medium">{t(lang, 'phoneVerified')}</span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        onShowToast('Please sign in to chat with the owner.', 'error');
                        onNavigate('login');
                        return;
                      }
                      onOpenChat(room);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {t(lang, 'chatLandlord')}
                  </button>

                  {user ? (
                    <a
                      href={`tel:${room.owner.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-slate-200 rounded-lg hover:border-[#2563EB] transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#2563EB]" />
                      {t(lang, 'callOwner')}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onShowToast('Sign in to view full owner phone number.');
                        onNavigate('login');
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-slate-200 rounded-lg hover:border-[#2563EB] transition-colors cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#2563EB]" />
                      {t(lang, 'callOwner')}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Book Visit Form */}
            <form onSubmit={handleBookMeeting} className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                <Calendar className="w-4 h-4 text-[#2563EB]" />
                <span>{t(lang, 'bookMeeting')}</span>
              </div>

              {bookedSuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  Meeting request sent! Track owner approval in{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('meetings')}
                    className="underline font-semibold cursor-pointer"
                  >
                    My Meetings
                  </button>
                  .
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Time Slot</label>
                  <select
                    value={meetingTime}
                    onChange={(e) => setMeetingTime(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={meetingNote}
                onChange={(e) => setMeetingNote(e.target.value)}
                placeholder="Optional note (e.g. arriving with parents)"
                className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />

              <button
                type="submit"
                disabled={bookingBusy || room.availability === 'Occupied'}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {bookingBusy
                  ? 'Sending Request...'
                  : room.availability === 'Occupied'
                  ? 'Currently Occupied'
                  : t(lang, 'bookMeeting')}
              </button>
            </form>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onToggleFavorite(room.id)}
                className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                  isFav ? 'text-[#2563EB]' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                {isFav ? t(lang, 'saved') : t(lang, 'saveRoom')}
              </button>

              <button
                type="button"
                onClick={() => setReportOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                {t(lang, 'reportListing')}
              </button>
            </div>

            {reportOpen && (
              <form onSubmit={handleReportSubmit} className="pt-3 border-t border-slate-100 space-y-2">
                <textarea
                  rows={2}
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Describe inaccurate rent, fake photos, or issue..."
                  className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-red-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reportBusy}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer"
                  >
                    {reportBusy ? 'Sending...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
