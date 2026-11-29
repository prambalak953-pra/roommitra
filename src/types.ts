export type Language = 'en' | 'hi';

export type UserRole = 'student' | 'landlord' | 'admin';

export type RoomType = 'Single Room' | 'Shared Room' | 'PG' | 'Flat';
export type GenderPreference = 'Any' | 'Boys' | 'Girls';
export type AvailabilityStatus = 'Available' | 'Occupied';
export type ApprovalStatus = 'Approved' | 'Pending' | 'Removed';
export type MeetingStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Completed' | 'Cancelled';

export type PageId =
  | 'home'
  | 'login'
  | 'student-dashboard'
  | 'landlord-dashboard'
  | 'find-rooms'
  | 'room-details'
  | 'add-room'
  | 'favorites'
  | 'meetings'
  | 'messages'
  | 'profile'
  | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  phoneVerified: boolean;
  role: UserRole;
  ownerVerified: boolean;
  verificationRequested?: boolean;
  suspended?: boolean;
  collegeOrCity: string;
  createdAt: string;
}

export interface RoomOwnerSummary {
  id: string;
  name: string;
  phone: string;
  phoneMasked: string;
  phoneVerified: boolean;
  ownerVerified: boolean;
  collegeOrCity: string;
}

export interface RoomListing {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  city: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  rent: number;
  securityDeposit: number;
  roomType: RoomType;
  genderPreference: GenderPreference;
  facilities: string[];
  availability: AvailabilityStatus;
  approvalStatus: ApprovalStatus;
  photos: string[];
  views: number;
  createdAt: string;
  owner?: RoomOwnerSummary;
  averageRating?: number;
  reviewCount?: number;
  distanceKm?: number;
}

export interface Meeting {
  id: string;
  roomId: string;
  roomTitle?: string;
  roomArea?: string;
  roomCity?: string;
  roomRent?: number;
  roomPhoto?: string;
  studentId: string;
  studentName?: string;
  studentPhone?: string;
  ownerId: string;
  ownerName?: string;
  ownerPhone?: string;
  date: string;
  time: string;
  note: string;
  status: MeetingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  receiverId: string;
  text: string;
  read: boolean;
  createdAt: string;
}

export interface ChatThread {
  threadKey: string;
  roomId: string;
  roomTitle: string;
  roomArea: string;
  roomRent: number;
  roomPhoto: string;
  otherUserId: string;
  otherUserName: string;
  otherUserRole: UserRole;
  otherUserVerified: boolean;
  otherUserPhone: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface Review {
  id: string;
  roomId: string;
  studentId: string;
  studentName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  reporterId: string;
  reporterName?: string;
  roomId: string;
  roomTitle?: string;
  reason: string;
  status: 'Open' | 'Resolved' | 'Dismissed';
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'meeting' | 'message' | 'system';
  read: boolean;
  linkPage: PageId;
  relatedId?: string;
  createdAt: string;
}

export interface RoomFilters {
  q: string;
  city: string;
  area: string;
  minRent: string;
  maxRent: string;
  roomType: string;
  genderPreference: string;
  facilities: string[];
  availability: string;
  sort: 'lowest_rent' | 'highest_rent' | 'nearest' | 'recent';
}
