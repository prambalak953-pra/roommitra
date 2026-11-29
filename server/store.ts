import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type StoredRole = 'student' | 'landlord' | 'admin';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  phoneVerified: boolean;
  role: StoredRole;
  passwordHash: string;
  ownerVerified: boolean;
  verificationRequested: boolean;
  suspended: boolean;
  collegeOrCity: string;
  createdAt: string;
}

export interface StoredRoom {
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
  roomType: 'Single Room' | 'Shared Room' | 'PG' | 'Flat';
  genderPreference: 'Any' | 'Boys' | 'Girls';
  facilities: string[];
  availability: 'Available' | 'Occupied';
  approvalStatus: 'Approved' | 'Pending' | 'Removed';
  photos: string[];
  views: number;
  createdAt: string;
}

export interface StoredMeeting {
  id: string;
  roomId: string;
  studentId: string;
  ownerId: string;
  date: string;
  time: string;
  note: string;
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Completed' | 'Cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface StoredMessage {
  id: string;
  roomId: string;
  senderId: string;
  receiverId: string;
  text: string;
  read: boolean;
  createdAt: string;
}

export interface StoredFavorite {
  id: string;
  userId: string;
  roomId: string;
  createdAt: string;
}

export interface StoredReview {
  id: string;
  roomId: string;
  studentId: string;
  studentName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface StoredComplaint {
  id: string;
  reporterId: string;
  roomId: string;
  reason: string;
  status: 'Open' | 'Resolved' | 'Dismissed';
  createdAt: string;
}

export interface StoredNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'meeting' | 'message' | 'system';
  read: boolean;
  linkPage: string;
  relatedId?: string;
  createdAt: string;
}

export interface OtpRecord {
  userId: string;
  phone: string;
  code: string;
  expiresAt: number;
}

export interface DatabaseState {
  users: StoredUser[];
  rooms: StoredRoom[];
  meetings: StoredMeeting[];
  messages: StoredMessage[];
  favorites: StoredFavorite[];
  reviews: StoredReview[];
  complaints: StoredComplaint[];
  notifications: StoredNotification[];
  otpCodes: OtpRecord[];
  adminClaimed: boolean;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || EPHEMERAL_SESSION_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');
  if (derivedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

export function createSessionToken(userId: string, role: StoredRole): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      role,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string): { sub: string; role: StoredRole } | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub: string;
      role: StoredRole;
      exp: number;
    };
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return { sub: parsed.sub, role: parsed.role };
  } catch {
    return null;
  }
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return '******';
  return `+91 ${digits.slice(-10, -8)}*** **${digits.slice(-3)}`;
}

function createSeedState(): DatabaseState {
  const now = new Date().toISOString();
  return {
    adminClaimed: false,
    users: [
      {
        id: 'OWNER001',
        name: 'Rajesh Sharma',
        email: 'rajesh.sharma.owner@roommitra.local',
        phone: '+91 98260 41210',
        phoneVerified: true,
        role: 'landlord',
        passwordHash: '',
        ownerVerified: true,
        verificationRequested: false,
        suspended: false,
        collegeOrCity: 'MP Nagar, Bhopal',
        createdAt: now,
      },
      {
        id: 'OWNER002',
        name: 'Sunita Verma',
        email: 'sunita.verma.owner@roommitra.local',
        phone: '+91 94250 77832',
        phoneVerified: true,
        role: 'landlord',
        passwordHash: '',
        ownerVerified: true,
        verificationRequested: false,
        suspended: false,
        collegeOrCity: 'Arera Colony, Bhopal',
        createdAt: now,
      },
      {
        id: 'OWNER003',
        name: 'Amitabh Joshi',
        email: 'amitabh.joshi.owner@roommitra.local',
        phone: '+91 97550 18394',
        phoneVerified: true,
        role: 'landlord',
        passwordHash: '',
        ownerVerified: true,
        verificationRequested: false,
        suspended: false,
        collegeOrCity: 'Bhawarkuan, Indore',
        createdAt: now,
      },
      {
        id: 'OWNER004',
        name: 'Meena Rathore',
        email: 'meena.rathore.owner@roommitra.local',
        phone: '+91 98290 55421',
        phoneVerified: true,
        role: 'landlord',
        passwordHash: '',
        ownerVerified: false,
        verificationRequested: true,
        suspended: false,
        collegeOrCity: 'Rajeev Gandhi Nagar, Kota',
        createdAt: now,
      },
    ],
    rooms: [
      {
        id: 'ROOM001',
        ownerId: 'OWNER001',
        title: 'Affordable Student Room near Zone-II Coaching',
        description:
          'Quiet, sunlit single study room on the second floor within 400 meters of MP Nagar Zone-II coaching centers and Habibganj Metro station. Includes solid wood study table, fiber WiFi, and 24-hour water supply.',
        city: 'Bhopal',
        area: 'MP Nagar',
        address: 'Plot 42, Zone-II, MP Nagar, Bhopal, Madhya Pradesh 462011',
        lat: 23.2332,
        lng: 77.4343,
        rent: 5000,
        securityDeposit: 5000,
        roomType: 'Single Room',
        genderPreference: 'Any',
        facilities: ['WiFi', 'Water', 'Electricity', 'Study Table', 'Bed', 'Fan', 'Attached Bathroom'],
        availability: 'Available',
        approvalStatus: 'Approved',
        photos: [
          '/src/assets/images/room_single_study_1795598502646.jpg',
          '/src/assets/images/hero_student_room_1795598500232.jpg',
        ],
        views: 148,
        createdAt: '2026-11-18T09:30:00.000Z',
      },
      {
        id: 'ROOM002',
        ownerId: 'OWNER002',
        title: 'Bright Girls PG with Home-Style Kitchen Access',
        description:
          'Safe, well-ventilated twin-sharing PG in peaceful E-4 Arera Colony. Dedicated wooden wardrobes, dual study desks, high-speed broadband, and inverter backup for late-night exam prep.',
        city: 'Bhopal',
        area: 'Arera Colony',
        address: 'E-4/118, Arera Colony, Bhopal, Madhya Pradesh 462016',
        lat: 23.2156,
        lng: 77.4305,
        rent: 4500,
        securityDeposit: 4500,
        roomType: 'PG',
        genderPreference: 'Girls',
        facilities: ['WiFi', 'Water', 'Electricity', 'Study Table', 'Bed', 'Fan'],
        availability: 'Available',
        approvalStatus: 'Approved',
        photos: [
          '/src/assets/images/room_shared_twin_1795598504543.jpg',
          '/src/assets/images/room_pg_deluxe_1795598501644.jpg',
        ],
        views: 112,
        createdAt: '2026-11-19T11:15:00.000Z',
      },
      {
        id: 'ROOM003',
        ownerId: 'OWNER001',
        title: 'Furnished 1BHK Student Flat near BHEL Gate',
        description:
          'Independent sunlit 1BHK flat with private balcony, sofa seating, study workspace, and attached bathroom. Ideal for engineering seniors at LNCT, Oriental, or MANIT interns.',
        city: 'Bhopal',
        area: 'Indrapuri',
        address: 'Sector C-21, Indrapuri, Raisen Road, Bhopal 462022',
        lat: 23.2494,
        lng: 77.4628,
        rent: 8500,
        securityDeposit: 10000,
        roomType: 'Flat',
        genderPreference: 'Any',
        facilities: ['WiFi', 'Water', 'Electricity', 'Study Table', 'Bed', 'Fan', 'Attached Bathroom'],
        availability: 'Available',
        approvalStatus: 'Approved',
        photos: [
          '/src/assets/images/room_modern_flat_1795598502929.jpg',
          '/src/assets/images/hero_student_room_1795598500232.jpg',
        ],
        views: 96,
        createdAt: '2026-11-20T14:00:00.000Z',
      },
      {
        id: 'ROOM004',
        ownerId: 'OWNER002',
        title: 'Deluxe AC Single Room on Kolar Main Road',
        description:
          'Modern private room with attached tiled bathroom, ergonomic chair, bookshelf, and zero owner interference. Walking distance to bus rapid transit corridor.',
        city: 'Bhopal',
        area: 'Kolar Road',
        address: 'Shirdipuram Lane 3, Kolar Road, Bhopal 462042',
        lat: 23.1755,
        lng: 77.4192,
        rent: 6500,
        securityDeposit: 6500,
        roomType: 'Single Room',
        genderPreference: 'Boys',
        facilities: ['WiFi', 'Water', 'Electricity', 'Study Table', 'Bed', 'Attached Bathroom'],
        availability: 'Available',
        approvalStatus: 'Approved',
        photos: [
          '/src/assets/images/room_pg_deluxe_1795598501644.jpg',
          '/src/assets/images/room_single_study_1795598502646.jpg',
        ],
        views: 84,
        createdAt: '2026-11-21T08:45:00.000Z',
      },
      {
        id: 'ROOM005',
        ownerId: 'OWNER003',
        title: 'Twin Sharing Study Room near Bhawarkuan Square',
        description:
          '2 minutes walk from DAVV and major MPPSC coaching institutes. Spacious twin-sharing setup with individual reading lamps, RO drinking water, and daily housekeeping.',
        city: 'Indore',
        area: 'Bhawarkuan',
        address: '14 Vishnupuri Annex, Bhawarkuan, Indore, MP 452001',
        lat: 22.6904,
        lng: 75.8648,
        rent: 4200,
        securityDeposit: 4000,
        roomType: 'Shared Room',
        genderPreference: 'Boys',
        facilities: ['WiFi', 'Water', 'Electricity', 'Study Table', 'Bed', 'Fan'],
        availability: 'Available',
        approvalStatus: 'Approved',
        photos: [
          '/src/assets/images/room_shared_twin_1795598504543.jpg',
          '/src/assets/images/room_single_study_1795598502646.jpg',
        ],
        views: 131,
        createdAt: '2026-11-21T16:20:00.000Z',
      },
      {
        id: 'ROOM006',
        ownerId: 'OWNER003',
        title: 'Studio Student Flat in Vijay Nagar Scheme 54',
        description:
          'Clean independent studio flat near IIM-Indore transit stop and Vijay Nagar cafes. Includes balcony, wooden wardrobe, high-speed fiber, and 24x7 security gate.',
        city: 'Indore',
        area: 'Vijay Nagar',
        address: 'Scheme 54 PU4, Vijay Nagar, Indore, MP 452010',
        lat: 22.7533,
        lng: 75.8937,
        rent: 9200,
        securityDeposit: 12000,
        roomType: 'Flat',
        genderPreference: 'Girls',
        facilities: ['WiFi', 'Water', 'Electricity', 'Study Table', 'Bed', 'Fan', 'Attached Bathroom'],
        availability: 'Available',
        approvalStatus: 'Approved',
        photos: [
          '/src/assets/images/room_modern_flat_1795598502929.jpg',
          '/src/assets/images/room_pg_deluxe_1795598501644.jpg',
        ],
        views: 74,
        createdAt: '2026-11-22T10:10:00.000Z',
      },
      {
        id: 'ROOM007',
        ownerId: 'OWNER004',
        title: 'Quiet JEE/NEET Study Room in Rajeev Gandhi Nagar',
        description:
          'Sound-insulated single student room walking distance from Allen & Resonance campuses. Includes pinboard, desk lamp, attached bath, and filtered water.',
        city: 'Kota',
        area: 'Rajeev Gandhi Nagar',
        address: 'B-19, Rajeev Gandhi Nagar, Kota, Rajasthan 324005',
        lat: 25.1489,
        lng: 75.8473,
        rent: 5800,
        securityDeposit: 5000,
        roomType: 'PG',
        genderPreference: 'Any',
        facilities: ['WiFi', 'Water', 'Electricity', 'Study Table', 'Bed', 'Fan', 'Attached Bathroom'],
        availability: 'Available',
        approvalStatus: 'Approved',
        photos: [
          '/src/assets/images/hero_student_room_1795598500232.jpg',
          '/src/assets/images/room_pg_deluxe_1795598501644.jpg',
        ],
        views: 109,
        createdAt: '2026-11-23T07:30:00.000Z',
      },
      {
        id: 'ROOM008',
        ownerId: 'OWNER004',
        title: 'Budget Shared Student Room in Talwandi',
        description:
          'Clean two-bed student accommodation with generous sunlight, study desks, and ceiling fans. Close to tiffin services and book markets.',
        city: 'Kota',
        area: 'Talwandi',
        address: 'Sector 2, Talwandi, Kota, Rajasthan 324005',
        lat: 25.1565,
        lng: 75.8414,
        rent: 3800,
        securityDeposit: 3800,
        roomType: 'Shared Room',
        genderPreference: 'Boys',
        facilities: ['Water', 'Electricity', 'Study Table', 'Bed', 'Fan'],
        availability: 'Occupied',
        approvalStatus: 'Approved',
        photos: ['/src/assets/images/room_single_study_1795598502646.jpg'],
        views: 53,
        createdAt: '2026-11-23T12:00:00.000Z',
      },
    ],
    meetings: [],
    messages: [],
    favorites: [],
    reviews: [
      {
        id: 'REV001',
        roomId: 'ROOM001',
        studentId: 'SEED_STU_1',
        studentName: 'Aarav Tiwari',
        rating: 5,
        comment:
          'Very peaceful for study. Rajesh ji is transparent about electricity charges and metro station is a 5-minute walk.',
        createdAt: '2026-11-20T18:00:00.000Z',
      },
      {
        id: 'REV002',
        roomId: 'ROOM002',
        studentId: 'SEED_STU_2',
        studentName: 'Priya Dubey',
        rating: 5,
        comment:
          'Clean rooms, strong WiFi for online classes, and safe neighborhood in Arera Colony.',
        createdAt: '2026-11-21T19:15:00.000Z',
      },
      {
        id: 'REV003',
        roomId: 'ROOM005',
        studentId: 'SEED_STU_3',
        studentName: 'Karan Patidar',
        rating: 4,
        comment:
          'Great location right next to Bhawarkuan coaching lanes. Good value at ₹4,200.',
        createdAt: '2026-11-22T15:40:00.000Z',
      },
    ],
    complaints: [],
    notifications: [],
    otpCodes: [],
  };
}

let cachedState: DatabaseState | null = null;
let writeQueue: Promise<void> = Promise.resolve();

export function loadDb(): DatabaseState {
  if (cachedState) return cachedState;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    cachedState = createSeedState();
    fs.writeFileSync(DB_PATH, JSON.stringify(cachedState, null, 2), 'utf8');
    return cachedState;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    const seed = createSeedState();
    cachedState = {
      users: Array.isArray(parsed.users) ? parsed.users : seed.users,
      rooms: Array.isArray(parsed.rooms) ? parsed.rooms : seed.rooms,
      meetings: Array.isArray(parsed.meetings) ? parsed.meetings : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : seed.reviews,
      complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      otpCodes: Array.isArray(parsed.otpCodes) ? parsed.otpCodes : [],
      adminClaimed: Boolean(parsed.adminClaimed),
    };
    return cachedState;
  } catch {
    cachedState = createSeedState();
    fs.writeFileSync(DB_PATH, JSON.stringify(cachedState, null, 2), 'utf8');
    return cachedState;
  }
}

export async function saveDb(state: DatabaseState): Promise<void> {
  cachedState = state;
  const serialized = JSON.stringify(state, null, 2);
  writeQueue = writeQueue.then(async () => {
    if (!fs.existsSync(DATA_DIR)) {
      await fs.promises.mkdir(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${DB_PATH}.tmp`;
    await fs.promises.writeFile(tmpPath, serialized, 'utf8');
    await fs.promises.rename(tmpPath, DB_PATH);
  });
  await writeQueue;
}

export function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    phoneVerified: user.phoneVerified,
    role: user.role,
    ownerVerified: user.ownerVerified,
    verificationRequested: user.verificationRequested,
    suspended: user.suspended,
    collegeOrCity: user.collegeOrCity,
    createdAt: user.createdAt,
  };
}

export function nextRoomId(rooms: StoredRoom[]): string {
  let max = 0;
  for (const r of rooms) {
    const m = /^ROOM(\d+)$/i.exec(r.id);
    if (m) {
      const n = Number(m[1]);
      if (n > max) max = n;
    }
  }
  return `ROOM${String(max + 1).padStart(3, '0')}`;
}
