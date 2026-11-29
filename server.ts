import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  createSessionToken,
  hashPassword,
  loadDb,
  maskPhone,
  nextRoomId,
  sanitizeUser,
  saveDb,
  verifyPassword,
  verifySessionToken,
} from './server/store.ts';
import type {
  StoredComplaint,
  StoredMeeting,
  StoredMessage,
  StoredNotification,
  StoredReview,
  StoredRoom,
  StoredUser,
} from './server/store.ts';

interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function asString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function asPositiveNumber(val: unknown, fallback = 0): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function safeTimingEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function enrichRoom(room: StoredRoom, viewer: StoredUser | undefined) {
  const db = loadDb();
  const owner = db.users.find((u) => u.id === room.ownerId);
  const roomReviews = db.reviews.filter((r) => r.roomId === room.id);
  const avgRating =
    roomReviews.length > 0
      ? Math.round((roomReviews.reduce((acc, r) => acc + r.rating, 0) / roomReviews.length) * 10) / 10
      : 0;

  const canSeeFullPhone = Boolean(viewer);
  return {
    ...room,
    averageRating: avgRating,
    reviewCount: roomReviews.length,
    owner: owner
      ? {
          id: owner.id,
          name: owner.name,
          phone: canSeeFullPhone ? owner.phone : maskPhone(owner.phone),
          phoneMasked: maskPhone(owner.phone),
          phoneVerified: owner.phoneVerified,
          ownerVerified: owner.ownerVerified,
          collegeOrCity: owner.collegeOrCity,
        }
      : undefined,
  };
}

const wsClients = new Map<string, Set<WebSocket>>();

function pushWsEvent(userId: string, type: string, payload: unknown): void {
  const sockets = wsClients.get(userId);
  if (!sockets) return;
  const frame = JSON.stringify({ type, payload });
  for (const sock of sockets) {
    if (sock.readyState === WebSocket.OPEN) {
      sock.send(frame);
    }
  }
}

async function createNotification(
  userId: string,
  title: string,
  body: string,
  type: 'meeting' | 'message' | 'system',
  linkPage: string,
  relatedId?: string
): Promise<StoredNotification> {
  const db = loadDb();
  const notif: StoredNotification = {
    id: `NTF_${crypto.randomUUID().slice(0, 8)}`,
    userId,
    title,
    body,
    type,
    read: false,
    linkPage,
    relatedId,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(notif);
  if (db.notifications.length > 500) {
    db.notifications = db.notifications.slice(0, 500);
  }
  await saveDb(db);
  pushWsEvent(userId, 'notification:new', notif);
  return notif;
}

function extractAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified) {
      const db = loadDb();
      const found = db.users.find((u) => u.id === verified.sub);
      if (found && !found.suspended) {
        req.authUser = found;
      }
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  loadDb();

  const app = express();
  app.use(express.json({ limit: '6mb' }));
  app.use(extractAuth);

  // Serve uploaded room photos safely
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'RoomMitra' });
  });

  // Expose public client config (maps key if provided via server env without VITE_ prefix)
  app.get('/api/config', (_req, res) => {
    const mapsKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
    res.json({ mapsApiKey: mapsKey });
  });

  // -------- AUTH ROUTES --------
  app.post('/api/auth/register', async (req: AuthedRequest, res: Response) => {
    const name = asString(req.body?.name, 80);
    const email = asString(req.body?.email, 120).toLowerCase();
    const phone = asString(req.body?.phone, 20);
    const password = asString(req.body?.password, 128);
    const collegeOrCity = asString(req.body?.collegeOrCity, 100);
    const roleRaw = asString(req.body?.role, 20);
    const role = roleRaw === 'landlord' ? 'landlord' : 'student';

    if (!name || !email || !phone || password.length < 6) {
      res.status(400).json({ error: 'Name, email, phone, and a password (min 6 chars) are required.' });
      return;
    }

    const db = loadDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const prefix = role === 'landlord' ? 'OWNER' : 'STU';
    const user: StoredUser = {
      id: `${prefix}_${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      name,
      email,
      phone,
      phoneVerified: false,
      role,
      passwordHash: hashPassword(password),
      ownerVerified: false,
      verificationRequested: false,
      suspended: false,
      collegeOrCity: collegeOrCity || 'Bhopal',
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    await saveDb(db);
    const token = createSessionToken(user.id, user.role);
    res.status(201).json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/login', async (req: AuthedRequest, res: Response) => {
    const identifier = asString(req.body?.identifier || req.body?.email, 120).toLowerCase();
    const password = asString(req.body?.password, 128);

    if (!identifier || !password) {
      res.status(400).json({ error: 'Email/phone and password are required.' });
      return;
    }

    const db = loadDb();
    const normalizedDigits = identifier.replace(/\D/g, '');
    const user = db.users.find(
      (u) =>
        u.email.toLowerCase() === identifier ||
        (normalizedDigits.length >= 8 && u.phone.replace(/\D/g, '').endsWith(normalizedDigits.slice(-10)))
    );

    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    if (user.suspended) {
      res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      return;
    }

    const token = createSessionToken(user.id, user.role);
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  app.put('/api/auth/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const name = asString(req.body?.name, 80);
    const collegeOrCity = asString(req.body?.collegeOrCity, 100);
    const requestOwnerVerification = Boolean(req.body?.requestOwnerVerification);

    if (name) user.name = name;
    if (collegeOrCity) user.collegeOrCity = collegeOrCity;
    if (requestOwnerVerification && user.role === 'landlord' && !user.ownerVerified) {
      user.verificationRequested = true;
    }

    await saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  // Phone verification OTP flow
  app.post('/api/auth/send-otp', requireAuth, async (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const phone = asString(req.body?.phone, 20) || user.phone;
    if (phone.replace(/\D/g, '').length < 10) {
      res.status(400).json({ error: 'Please provide a valid 10-digit Indian mobile number.' });
      return;
    }
    user.phone = phone;
    const code = String(crypto.randomInt(100000, 999999));
    db.otpCodes = db.otpCodes.filter((o) => o.userId !== user.id);
    db.otpCodes.push({
      userId: user.id,
      phone,
      code,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    await saveDb(db);
    res.json({
      sent: true,
      maskedPhone: maskPhone(phone),
      verificationCodeHint: code,
    });
  });

  app.post('/api/auth/verify-otp', requireAuth, async (req: AuthedRequest, res: Response) => {
    const code = asString(req.body?.code, 10);
    const db = loadDb();
    const record = db.otpCodes.find((o) => o.userId === req.authUser!.id);
    if (!record || record.expiresAt < Date.now()) {
      res.status(400).json({ error: 'Verification code expired. Please request a new code.' });
      return;
    }
    if (!safeTimingEqualStrings(record.code, code)) {
      res.status(400).json({ error: 'Incorrect verification code.' });
      return;
    }
    const user = db.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.phoneVerified = true;
    db.otpCodes = db.otpCodes.filter((o) => o.userId !== user.id);
    await saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  // -------- ADMIN AUTH & FIRST-RUN CLAIM --------
  app.get('/api/admin/status', (_req, res) => {
    const db = loadDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const hasClaimedAdmin = db.adminClaimed || db.users.some((u) => u.role === 'admin');
    res.json({
      hasEnvPasscode: envPasscode.length > 0,
      hasClaimedAdmin,
    });
  });

  app.post('/api/auth/admin-claim', async (req: Request, res: Response) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const db = loadDb();
    if (envPasscode.length > 0 || db.adminClaimed || db.users.some((u) => u.role === 'admin')) {
      res.status(403).json({ error: 'Admin setup is already claimed or configured via environment secret.' });
      return;
    }
    const name = asString(req.body?.name, 80) || 'RoomMitra Admin';
    const email = asString(req.body?.email, 120).toLowerCase();
    const password = asString(req.body?.password, 128);
    if (!email || password.length < 6) {
      res.status(400).json({ error: 'Admin email and password (min 6 chars) are required.' });
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'Email already registered. Choose an unused admin email.' });
      return;
    }
    const adminUser: StoredUser = {
      id: `ADM_${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      name,
      email,
      phone: '+91 90000 00001',
      phoneVerified: true,
      role: 'admin',
      passwordHash: hashPassword(password),
      ownerVerified: true,
      verificationRequested: false,
      suspended: false,
      collegeOrCity: 'Bhopal HQ',
      createdAt: new Date().toISOString(),
    };
    db.users.push(adminUser);
    db.adminClaimed = true;
    await saveDb(db);
    const token = createSessionToken(adminUser.id, 'admin');
    res.status(201).json({ token, user: sanitizeUser(adminUser) });
  });

  app.post('/api/auth/admin-login', async (req: Request, res: Response) => {
    const email = asString(req.body?.email, 120).toLowerCase();
    const password = asString(req.body?.password, 128);
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const db = loadDb();

    if (envPasscode.length > 0 && safeTimingEqualStrings(password, envPasscode)) {
      let adminUser = db.users.find((u) => u.role === 'admin');
      if (!adminUser) {
        adminUser = {
          id: 'ADM_ENV',
          name: 'RoomMitra Admin',
          email: email || 'admin@roommitra.local',
          phone: '+91 90000 00001',
          phoneVerified: true,
          role: 'admin',
          passwordHash: '',
          ownerVerified: true,
          verificationRequested: false,
          suspended: false,
          collegeOrCity: 'HQ',
          createdAt: new Date().toISOString(),
        };
        db.users.push(adminUser);
        await saveDb(db);
      }
      const token = createSessionToken(adminUser.id, 'admin');
      res.json({ token, user: sanitizeUser(adminUser) });
      return;
    }

    const adminUser = db.users.find((u) => u.role === 'admin' && (!email || u.email.toLowerCase() === email));
    if (!adminUser || !adminUser.passwordHash || !verifyPassword(password, adminUser.passwordHash)) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    const token = createSessionToken(adminUser.id, 'admin');
    res.json({ token, user: sanitizeUser(adminUser) });
  });

  // -------- UPLOAD PHOTO --------
  app.post('/api/upload', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (req.authUser!.role !== 'landlord' && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Only landlords or admins can upload room photos.' });
      return;
    }
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Invalid image format. Use JPEG, PNG, or WebP.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be 3 MB or smaller.' });
      return;
    }
    const filename = `room_${crypto.randomUUID().slice(0, 12)}.${ext}`;
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    await fs.promises.writeFile(resolved, buf);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // -------- ROOMS --------
  app.get('/api/rooms', (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const q = asString(req.query.q, 100).toLowerCase();
    const city = asString(req.query.city, 60);
    const area = asString(req.query.area, 60);
    const minRent = req.query.minRent ? asPositiveNumber(req.query.minRent, 0) : 0;
    const maxRent = req.query.maxRent ? asPositiveNumber(req.query.maxRent, Number.MAX_SAFE_INTEGER) : Number.MAX_SAFE_INTEGER;
    const roomType = asString(req.query.roomType, 40);
    const genderPreference = asString(req.query.genderPreference, 20);
    const availability = asString(req.query.availability, 20);
    const facilitiesRaw = asString(req.query.facilities, 300);
    const reqFacilities = facilitiesRaw
      ? facilitiesRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const ownerIdFilter = asString(req.query.ownerId, 40);
    const includeAll = req.query.includeAll === 'true';
    const sort = asString(req.query.sort, 30) || 'recent';
    const refLat = req.query.lat ? Number(req.query.lat) : 23.2332;
    const refLng = req.query.lng ? Number(req.query.lng) : 77.4343;

    const canViewUnapproved =
      includeAll &&
      req.authUser &&
      (req.authUser.role === 'admin' || (ownerIdFilter && ownerIdFilter === req.authUser.id));

    let items = db.rooms.filter((r) => {
      if (!canViewUnapproved && r.approvalStatus !== 'Approved') return false;
      if (r.approvalStatus === 'Removed' && req.authUser?.role !== 'admin') return false;
      if (ownerIdFilter && r.ownerId !== ownerIdFilter) return false;
      if (city && city !== 'All' && r.city.toLowerCase() !== city.toLowerCase()) return false;
      if (area && area !== 'All' && r.area.toLowerCase() !== area.toLowerCase()) return false;
      if (r.rent < minRent || r.rent > maxRent) return false;
      if (roomType && roomType !== 'All' && r.roomType !== roomType) return false;
      if (genderPreference && genderPreference !== 'All' && r.genderPreference !== genderPreference) return false;
      if (availability && availability !== 'All' && r.availability !== availability) return false;
      if (reqFacilities.length > 0 && !reqFacilities.every((f) => r.facilities.includes(f))) return false;
      if (q) {
        const hay = `${r.id} ${r.title} ${r.city} ${r.area} ${r.address} ${r.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const enriched = items.map((r) => ({
      ...enrichRoom(r, req.authUser),
      distanceKm: haversineKm(refLat, refLng, r.lat, r.lng),
    }));

    if (sort === 'lowest_rent') {
      enriched.sort((a, b) => a.rent - b.rent);
    } else if (sort === 'highest_rent') {
      enriched.sort((a, b) => b.rent - a.rent);
    } else if (sort === 'nearest') {
      enriched.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    } else {
      enriched.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    res.json({ rooms: enriched });
  });

  app.get('/api/rooms/:id', async (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const room = db.rooms.find((r) => r.id === req.params.id);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    const isOwnerOrAdmin = req.authUser && (req.authUser.id === room.ownerId || req.authUser.role === 'admin');
    if (room.approvalStatus !== 'Approved' && !isOwnerOrAdmin) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    room.views += 1;
    await saveDb(db);
    const reviews = db.reviews
      .filter((rv) => rv.roomId === room.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ room: enrichRoom(room, req.authUser), reviews });
  });

  app.post('/api/rooms', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (req.authUser!.role !== 'landlord' && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Only landlord or admin accounts can add room listings.' });
      return;
    }

    const title = asString(req.body?.title, 120);
    const description = asString(req.body?.description, 1500);
    const city = asString(req.body?.city, 60);
    const area = asString(req.body?.area, 80);
    const address = asString(req.body?.address, 250);
    const rent = asPositiveNumber(req.body?.rent, 0);
    const securityDeposit = asPositiveNumber(req.body?.securityDeposit, 0);
    const lat = Number(req.body?.lat) || 23.2332;
    const lng = Number(req.body?.lng) || 77.4343;
    const roomTypeRaw = asString(req.body?.roomType, 30);
    const genderRaw = asString(req.body?.genderPreference, 20);
    const availRaw = asString(req.body?.availability, 20);

    const validTypes = ['Single Room', 'Shared Room', 'PG', 'Flat'];
    const validGender = ['Any', 'Boys', 'Girls'];
    const roomType = (validTypes.includes(roomTypeRaw) ? roomTypeRaw : 'Single Room') as StoredRoom['roomType'];
    const genderPreference = (validGender.includes(genderRaw) ? genderRaw : 'Any') as StoredRoom['genderPreference'];
    const availability = (availRaw === 'Occupied' ? 'Occupied' : 'Available') as StoredRoom['availability'];

    const facilities = Array.isArray(req.body?.facilities)
      ? req.body.facilities.filter((f: unknown): f is string => typeof f === 'string').slice(0, 12)
      : [];

    const photos = Array.isArray(req.body?.photos)
      ? req.body.photos
          .filter(
            (p: unknown): p is string =>
              typeof p === 'string' && (p.startsWith('/uploads/') || p.startsWith('/src/assets/'))
          )
          .slice(0, 6)
      : [];

    if (!title || !city || !area || !address || rent < 500) {
      res.status(400).json({ error: 'Title, city, area, full address, and rent (₹500+) are required.' });
      return;
    }

    const db = loadDb();
    const room: StoredRoom = {
      id: nextRoomId(db.rooms),
      ownerId: req.authUser!.id,
      title,
      description: description || `${roomType} available in ${area}, ${city}.`,
      city,
      area,
      address,
      lat,
      lng,
      rent,
      securityDeposit,
      roomType,
      genderPreference,
      facilities,
      availability,
      approvalStatus: req.authUser!.ownerVerified || req.authUser!.role === 'admin' ? 'Approved' : 'Pending',
      photos: photos.length > 0 ? photos : ['/src/assets/images/room_single_study_1795598502646.jpg'],
      views: 0,
      createdAt: new Date().toISOString(),
    };

    db.rooms.unshift(room);
    await saveDb(db);
    res.status(201).json({ room: enrichRoom(room, req.authUser) });
  });

  app.patch('/api/rooms/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const room = db.rooms.find((r) => r.id === req.params.id);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    if (room.ownerId !== req.authUser!.id && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to edit this listing.' });
      return;
    }

    if (req.body?.title) room.title = asString(req.body.title, 120);
    if (req.body?.description) room.description = asString(req.body.description, 1500);
    if (req.body?.rent !== undefined) {
      const r = asPositiveNumber(req.body.rent, room.rent);
      if (r >= 500) room.rent = r;
    }
    if (req.body?.securityDeposit !== undefined) {
      room.securityDeposit = asPositiveNumber(req.body.securityDeposit, room.securityDeposit);
    }
    if (req.body?.availability === 'Available' || req.body?.availability === 'Occupied') {
      room.availability = req.body.availability;
    }
    await saveDb(db);
    res.json({ room: enrichRoom(room, req.authUser) });
  });

  app.delete('/api/rooms/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.rooms.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    const room = db.rooms[idx];
    if (room.ownerId !== req.authUser!.id && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    db.rooms.splice(idx, 1);
    db.favorites = db.favorites.filter((f) => f.roomId !== room.id);
    await saveDb(db);
    res.json({ deleted: true });
  });

  // -------- FAVORITES --------
  app.get('/api/favorites', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const favRoomIds = db.favorites.filter((f) => f.userId === req.authUser!.id).map((f) => f.roomId);
    const rooms = db.rooms
      .filter((r) => favRoomIds.includes(r.id) && r.approvalStatus === 'Approved')
      .map((r) => enrichRoom(r, req.authUser));
    res.json({ favoriteIds: favRoomIds, rooms });
  });

  app.post('/api/favorites/toggle', requireAuth, async (req: AuthedRequest, res: Response) => {
    const roomId = asString(req.body?.roomId, 40);
    const db = loadDb();
    const room = db.rooms.find((r) => r.id === roomId && r.approvalStatus !== 'Removed');
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    const idx = db.favorites.findIndex((f) => f.userId === req.authUser!.id && f.roomId === roomId);
    let saved = false;
    if (idx >= 0) {
      db.favorites.splice(idx, 1);
      saved = false;
    } else {
      db.favorites.push({
        id: `FAV_${crypto.randomUUID().slice(0, 8)}`,
        userId: req.authUser!.id,
        roomId,
        createdAt: new Date().toISOString(),
      });
      saved = true;
    }
    await saveDb(db);
    const favoriteIds = db.favorites.filter((f) => f.userId === req.authUser!.id).map((f) => f.roomId);
    res.json({ saved, favoriteIds });
  });

  // -------- MEETINGS --------
  app.get('/api/meetings', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const user = req.authUser!;
    const filtered =
      user.role === 'admin'
        ? db.meetings
        : db.meetings.filter((m) => m.studentId === user.id || m.ownerId === user.id);

    const enriched = filtered
      .map((m) => {
        const room = db.rooms.find((r) => r.id === m.roomId);
        const student = db.users.find((u) => u.id === m.studentId);
        const owner = db.users.find((u) => u.id === m.ownerId);
        return {
          ...m,
          roomTitle: room?.title || m.roomId,
          roomArea: room?.area || '',
          roomCity: room?.city || '',
          roomRent: room?.rent || 0,
          roomPhoto: room?.photos[0] || '',
          studentName: student?.name || 'Student',
          studentPhone: student?.phone || '',
          ownerName: owner?.name || 'Owner',
          ownerPhone: owner?.phone || '',
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({ meetings: enriched });
  });

  app.post('/api/meetings', requireAuth, async (req: AuthedRequest, res: Response) => {
    const roomId = asString(req.body?.roomId, 40);
    const date = asString(req.body?.date, 20);
    const time = asString(req.body?.time, 30);
    const note = asString(req.body?.note, 400);

    if (!roomId || !date || !time) {
      res.status(400).json({ error: 'Room, date, and time slot are required.' });
      return;
    }

    const db = loadDb();
    const room = db.rooms.find((r) => r.id === roomId && r.approvalStatus === 'Approved');
    if (!room) {
      res.status(404).json({ error: 'Room listing not found.' });
      return;
    }
    if (room.ownerId === req.authUser!.id) {
      res.status(400).json({ error: 'You cannot book a meeting on your own listing.' });
      return;
    }

    const now = new Date().toISOString();
    const meeting: StoredMeeting = {
      id: `MTG_${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      roomId: room.id,
      studentId: req.authUser!.id,
      ownerId: room.ownerId,
      date,
      time,
      note,
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
    };

    db.meetings.unshift(meeting);
    await saveDb(db);

    await createNotification(
      room.ownerId,
      'New Room Visit Request',
      `${req.authUser!.name} requested a visit for "${room.title}" on ${date} at ${time}.`,
      'meeting',
      'meetings',
      meeting.id
    );
    pushWsEvent(room.ownerId, 'meeting:updated', meeting);

    res.status(201).json({ meeting });
  });

  app.patch('/api/meetings/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    const nextStatus = asString(req.body?.status, 20) as StoredMeeting['status'];
    const db = loadDb();
    const meeting = db.meetings.find((m) => m.id === req.params.id);
    if (!meeting) {
      res.status(404).json({ error: 'Meeting not found.' });
      return;
    }

    const user = req.authUser!;
    const isStudent = meeting.studentId === user.id;
    const isOwner = meeting.ownerId === user.id;
    const isAdmin = user.role === 'admin';

    if (!isStudent && !isOwner && !isAdmin) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const allowedOwnerStatuses = ['Accepted', 'Rejected', 'Completed', 'Cancelled'];
    const allowedStudentStatuses = ['Cancelled'];

    if (!isAdmin) {
      if (isOwner && !allowedOwnerStatuses.includes(nextStatus)) {
        res.status(400).json({ error: 'Invalid status transition.' });
        return;
      }
      if (isStudent && !isOwner && !allowedStudentStatuses.includes(nextStatus)) {
        res.status(403).json({ error: 'Students can only cancel their meeting requests.' });
        return;
      }
    }

    meeting.status = nextStatus;
    meeting.updatedAt = new Date().toISOString();
    await saveDb(db);

    const room = db.rooms.find((r) => r.id === meeting.roomId);
    const targetUserId = user.id === meeting.studentId ? meeting.ownerId : meeting.studentId;
    await createNotification(
      targetUserId,
      `Meeting ${nextStatus}`,
      `Visit for "${room?.title || meeting.roomId}" on ${meeting.date} is now ${nextStatus}.`,
      'meeting',
      'meetings',
      meeting.id
    );
    pushWsEvent(meeting.studentId, 'meeting:updated', meeting);
    pushWsEvent(meeting.ownerId, 'meeting:updated', meeting);

    res.json({ meeting });
  });

  // -------- MESSAGES & THREADS --------
  app.get('/api/messages/threads', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const uid = req.authUser!.id;
    const relevant = db.messages.filter((m) => m.senderId === uid || m.receiverId === uid);

    const threadMap = new Map<
      string,
      {
        roomId: string;
        otherUserId: string;
        lastMessage: string;
        lastMessageAt: string;
        unreadCount: number;
      }
    >();

    for (const msg of relevant) {
      const otherUserId = msg.senderId === uid ? msg.receiverId : msg.senderId;
      const key = `${msg.roomId}::${otherUserId}`;
      const existing = threadMap.get(key);
      const isUnread = msg.receiverId === uid && !msg.read;
      if (!existing) {
        threadMap.set(key, {
          roomId: msg.roomId,
          otherUserId,
          lastMessage: msg.text,
          lastMessageAt: msg.createdAt,
          unreadCount: isUnread ? 1 : 0,
        });
      } else {
        if (new Date(msg.createdAt).getTime() >= new Date(existing.lastMessageAt).getTime()) {
          existing.lastMessage = msg.text;
          existing.lastMessageAt = msg.createdAt;
        }
        if (isUnread) existing.unreadCount += 1;
      }
    }

    const threads = Array.from(threadMap.entries())
      .map(([threadKey, info]) => {
        const room = db.rooms.find((r) => r.id === info.roomId);
        const other = db.users.find((u) => u.id === info.otherUserId);
        return {
          threadKey,
          roomId: info.roomId,
          roomTitle: room?.title || info.roomId,
          roomArea: room?.area || '',
          roomRent: room?.rent || 0,
          roomPhoto: room?.photos[0] || '',
          otherUserId: info.otherUserId,
          otherUserName: other?.name || 'User',
          otherUserRole: other?.role || 'landlord',
          otherUserVerified: Boolean(other?.ownerVerified || other?.phoneVerified),
          otherUserPhone: other?.phone || '',
          lastMessage: info.lastMessage,
          lastMessageAt: info.lastMessageAt,
          unreadCount: info.unreadCount,
        };
      })
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());

    res.json({ threads });
  });

  app.get('/api/messages', requireAuth, async (req: AuthedRequest, res: Response) => {
    const roomId = asString(req.query.roomId, 40);
    const otherUserId = asString(req.query.otherUserId, 40);
    const db = loadDb();
    const uid = req.authUser!.id;

    let changed = false;
    const messages = db.messages
      .filter((m) => {
        const matchParticipants =
          (m.senderId === uid && m.receiverId === otherUserId) ||
          (m.senderId === otherUserId && m.receiverId === uid);
        const matchRoom = !roomId || m.roomId === roomId;
        return matchParticipants && matchRoom;
      })
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    for (const m of messages) {
      if (m.receiverId === uid && !m.read) {
        m.read = true;
        changed = true;
      }
    }
    if (changed) await saveDb(db);

    res.json({ messages });
  });

  app.post('/api/messages', requireAuth, async (req: AuthedRequest, res: Response) => {
    const roomId = asString(req.body?.roomId, 40);
    const receiverId = asString(req.body?.receiverId, 40);
    const text = asString(req.body?.text, 1000);

    if (!roomId || !receiverId || !text) {
      res.status(400).json({ error: 'Room, recipient, and message text are required.' });
      return;
    }

    const db = loadDb();
    const recipient = db.users.find((u) => u.id === receiverId);
    if (!recipient) {
      res.status(404).json({ error: 'Recipient not found.' });
      return;
    }

    const msg: StoredMessage = {
      id: `MSG_${crypto.randomUUID().slice(0, 8)}`,
      roomId,
      senderId: req.authUser!.id,
      receiverId,
      text,
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.messages.push(msg);
    await saveDb(db);

    pushWsEvent(receiverId, 'chat:message', msg);
    pushWsEvent(req.authUser!.id, 'chat:message', msg);

    await createNotification(
      receiverId,
      `New message from ${req.authUser!.name}`,
      text.slice(0, 100),
      'message',
      'messages',
      roomId
    );

    res.status(201).json({ message: msg });
  });

  // -------- NOTIFICATIONS --------
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const notifications = db.notifications.filter((n) => n.userId === req.authUser!.id).slice(0, 30);
    res.json({ notifications });
  });

  app.post('/api/notifications/read', requireAuth, async (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const id = asString(req.body?.id, 40);
    for (const n of db.notifications) {
      if (n.userId === req.authUser!.id && (!id || n.id === id)) {
        n.read = true;
      }
    }
    await saveDb(db);
    res.json({ ok: true });
  });

  // -------- REVIEWS --------
  app.post('/api/reviews', requireAuth, async (req: AuthedRequest, res: Response) => {
    const roomId = asString(req.body?.roomId, 40);
    const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating) || 5)));
    const comment = asString(req.body?.comment, 600);
    if (!roomId || !comment) {
      res.status(400).json({ error: 'Room ID and review comment are required.' });
      return;
    }
    const db = loadDb();
    const room = db.rooms.find((r) => r.id === roomId && r.approvalStatus === 'Approved');
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }

    const review: StoredReview = {
      id: `REV_${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      roomId,
      studentId: req.authUser!.id,
      studentName: req.authUser!.name,
      rating,
      comment,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    await saveDb(db);
    res.status(201).json({ review });
  });

  // -------- COMPLAINTS --------
  app.post('/api/complaints', requireAuth, async (req: AuthedRequest, res: Response) => {
    const roomId = asString(req.body?.roomId, 40);
    const reason = asString(req.body?.reason, 500);
    if (!roomId || !reason) {
      res.status(400).json({ error: 'Room ID and reason are required.' });
      return;
    }
    const db = loadDb();
    const complaint: StoredComplaint = {
      id: `CMP_${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      reporterId: req.authUser!.id,
      roomId,
      reason,
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    db.complaints.unshift(complaint);
    await saveDb(db);
    res.status(201).json({ complaint });
  });

  // -------- ADMIN PANEL ROUTES --------
  app.get('/api/admin/overview', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const students = db.users.filter((u) => u.role === 'student').map(sanitizeUser);
    const landlords = db.users.filter((u) => u.role === 'landlord').map(sanitizeUser);
    const rooms = db.rooms.map((r) => enrichRoom(r, req.authUser));
    const complaints = db.complaints.map((c) => {
      const reporter = db.users.find((u) => u.id === c.reporterId);
      const room = db.rooms.find((r) => r.id === c.roomId);
      return {
        ...c,
        reporterName: reporter?.name || 'User',
        roomTitle: room?.title || c.roomId,
      };
    });
    const meetings = db.meetings.map((m) => {
      const room = db.rooms.find((r) => r.id === m.roomId);
      const student = db.users.find((u) => u.id === m.studentId);
      const owner = db.users.find((u) => u.id === m.ownerId);
      return {
        ...m,
        roomTitle: room?.title || m.roomId,
        studentName: student?.name || 'Student',
        ownerName: owner?.name || 'Owner',
      };
    });
    res.json({ students, landlords, rooms, complaints, meetings });
  });

  app.patch('/api/admin/users/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (typeof req.body?.ownerVerified === 'boolean') {
      target.ownerVerified = req.body.ownerVerified;
      if (target.ownerVerified) {
        target.verificationRequested = false;
        await createNotification(
          target.id,
          'Owner Account Verified',
          'Your RoomMitra landlord profile is now verified. New listings go live immediately.',
          'system',
          'landlord-dashboard'
        );
      }
    }
    if (typeof req.body?.suspended === 'boolean') {
      target.suspended = req.body.suspended;
    }
    await saveDb(db);
    res.json({ user: sanitizeUser(target) });
  });

  app.patch('/api/admin/rooms/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
    const status = asString(req.body?.approvalStatus, 20) as StoredRoom['approvalStatus'];
    if (!['Approved', 'Pending', 'Removed'].includes(status)) {
      res.status(400).json({ error: 'Invalid approval status.' });
      return;
    }
    const db = loadDb();
    const room = db.rooms.find((r) => r.id === req.params.id);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    room.approvalStatus = status;
    await saveDb(db);
    await createNotification(
      room.ownerId,
      `Listing ${status}`,
      `Your room "${room.title}" status was updated to ${status} by RoomMitra moderation.`,
      'system',
      'landlord-dashboard',
      room.id
    );
    res.json({ room: enrichRoom(room, req.authUser) });
  });

  app.patch('/api/admin/complaints/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
    const status = asString(req.body?.status, 20) as StoredComplaint['status'];
    if (!['Open', 'Resolved', 'Dismissed'].includes(status)) {
      res.status(400).json({ error: 'Invalid complaint status.' });
      return;
    }
    const db = loadDb();
    const complaint = db.complaints.find((c) => c.id === req.params.id);
    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }
    complaint.status = status;
    await saveDb(db);
    res.json({ complaint });
  });

  // -------- VITE / STATIC SERVING --------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (socket, req) => {
    const reqUrl = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
    const token = reqUrl.searchParams.get('token') || '';
    const verified = verifySessionToken(token);
    if (!verified) {
      socket.close(1008, 'Unauthorized');
      return;
    }
    const userId = verified.sub;
    if (!wsClients.has(userId)) {
      wsClients.set(userId, new Set());
    }
    wsClients.get(userId)!.add(socket);

    socket.on('close', () => {
      const set = wsClients.get(userId);
      if (set) {
        set.delete(socket);
        if (set.size === 0) wsClients.delete(userId);
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`RoomMitra server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RoomMitra server:', err);
  process.exit(1);
});
