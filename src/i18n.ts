import type { Language } from './types';

export const FACILITIES_LIST = [
  'WiFi',
  'Water',
  'Electricity',
  'Study Table',
  'Bed',
  'Fan',
  'Attached Bathroom',
] as const;

export const ROOM_TYPES = ['Single Room', 'Shared Room', 'PG', 'Flat'] as const;
export const GENDER_PREFS = ['Any', 'Boys', 'Girls'] as const;

export const CITY_COORDS: Record<string, { lat: number; lng: number; areas: Record<string, { lat: number; lng: number }> }> = {
  Bhopal: {
    lat: 23.2599,
    lng: 77.4126,
    areas: {
      'MP Nagar': { lat: 23.2332, lng: 77.4343 },
      'Arera Colony': { lat: 23.2156, lng: 77.4305 },
      Indrapuri: { lat: 23.2494, lng: 77.4628 },
      'Kolar Road': { lat: 23.1755, lng: 77.4192 },
      'TT Nagar': { lat: 23.2371, lng: 77.3991 },
    },
  },
  Indore: {
    lat: 22.7196,
    lng: 75.8577,
    areas: {
      Bhawarkuan: { lat: 22.6904, lng: 75.8648 },
      'Vijay Nagar': { lat: 22.7533, lng: 75.8937 },
      Palasia: { lat: 22.7244, lng: 75.8839 },
    },
  },
  Kota: {
    lat: 25.2138,
    lng: 75.8648,
    areas: {
      'Rajeev Gandhi Nagar': { lat: 25.1489, lng: 75.8473 },
      Talwandi: { lat: 25.1565, lng: 75.8414 },
      'Vigyan Nagar': { lat: 25.1578, lng: 75.8588 },
    },
  },
};

type Dict = Record<string, string>;

const en: Dict = {
  brand: 'RoomMitra',
  tagline: 'Find Your Perfect Student Room',
  heroSubtitle:
    'Verified single rooms, twin PGs, and student flats directly from trusted owners. Zero brokerage, transparent monthly rent, and instant visit scheduling.',
  searchPlaceholder: 'Search area, college, or room title...',
  city: 'City',
  allCities: 'All Cities',
  area: 'Area',
  allAreas: 'All Areas',
  minRent: 'Min Rent (₹)',
  maxRent: 'Max Rent (₹)',
  roomType: 'Room Type',
  allTypes: 'All Types',
  genderPref: 'Gender Preference',
  facilities: 'Facilities',
  availability: 'Availability',
  availableOnly: 'Available Only',
  allAvailability: 'All Statuses',
  sortBy: 'Sort By',
  lowestRent: 'Lowest Rent',
  highestRent: 'Highest Rent',
  nearestLocation: 'Nearest Location',
  recentlyAdded: 'Recently Added',
  findRooms: 'Find Rooms',
  dashboard: 'Dashboard',
  meetings: 'Meetings',
  messages: 'Messages',
  favorites: 'Favorites',
  adminPanel: 'Admin Panel',
  profile: 'Profile',
  signIn: 'Sign In',
  listRoom: 'List Room',
  signOut: 'Sign Out',
  featuredTitle: 'Verified Student Rooms Ready to Move In',
  featuredSubtitle: 'Curated accommodations near major coaching hubs and university campuses.',
  browseAllRooms: 'Browse All Rooms',
  perMonth: '/month',
  deposit: 'Security Deposit',
  ownerVerified: 'Verified Owner',
  phoneVerified: 'Verified Phone',
  pendingVerification: 'Verification Pending',
  viewDetails: 'View Details',
  bookMeeting: 'Book Visit',
  chatLandlord: 'Chat with Owner',
  callOwner: 'Call Owner',
  saveRoom: 'Save Room',
  saved: 'Saved',
  reviews: 'Student Reviews',
  writeReview: 'Write a Review',
  submitReview: 'Submit Review',
  reportListing: 'Report Issue',
  listView: 'List View',
  mapView: 'Map View',
  resetFilters: 'Reset Filters',
  noRoomsTitle: 'No matching rooms found',
  noRoomsDesc: 'Try widening your budget range or clearing a facility filter.',
  howItWorks: 'How RoomMitra Works',
  step1Title: 'Filter by Campus & Budget',
  step1Desc: 'Compare monthly rent, security deposit, and essential study facilities side by side.',
  step2Title: 'Schedule Direct Visit',
  step2Desc: 'Pick a date and time slot to inspect the room in person before paying a single rupee.',
  step3Title: 'Chat & Move In Zero-Brokerage',
  step3Desc: 'Message verified room owners directly and confirm your stay with full transparency.',
  studentPortal: 'Student Dashboard',
  landlordPortal: 'Landlord Dashboard',
  addNewRoom: 'Add New Room',
  myFavorites: 'My Favorites',
  myMeetings: 'My Meetings',
  languageLabel: 'Language',
  english: 'English',
  hindi: 'हिन्दी',
  statVerified: 'Owner-Verified Listings',
  statBrokerage: 'Zero Student Brokerage',
  statDirect: 'Direct Visit Scheduling',
  statCities: 'Bhopal · Indore · Kota',
  available: 'Available',
  occupied: 'Occupied',
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  completed: 'Completed',
  cancelled: 'Cancelled',
  approved: 'Approved',
  removed: 'Removed',
};

const hi: Dict = {
  brand: 'RoomMitra',
  tagline: 'अपना परफेक्ट स्टूडेंट रूम खोजें',
  heroSubtitle:
    'सत्यापित मकान मालिकों से सीधे सिंगल रूम, पीजी और स्टूडेंट फ्लैट। जीरो ब्रोकरेज, पारदर्शी मासिक किराया और तुरंत विजिट बुकिंग।',
  searchPlaceholder: 'एरिया, कॉलेज या रूम खोजें...',
  city: 'शहर',
  allCities: 'सभी शहर',
  area: 'क्षेत्र',
  allAreas: 'सभी क्षेत्र',
  minRent: 'न्यूनतम किराया (₹)',
  maxRent: 'अधिकतम किराया (₹)',
  roomType: 'रूम का प्रकार',
  allTypes: 'सभी प्रकार',
  genderPref: 'पसंद (लड़के/लड़कियां)',
  facilities: 'सुविधाएं',
  availability: 'उपलब्धता',
  availableOnly: 'केवल उपलब्ध',
  allAvailability: 'सभी स्थिति',
  sortBy: 'क्रमबद्ध करें',
  lowestRent: 'सबसे कम किराया',
  highestRent: 'सबसे अधिक किराया',
  nearestLocation: 'सबसे नजदीकी स्थान',
  recentlyAdded: 'हाल ही में जोड़े गए',
  findRooms: 'रूम खोजें',
  dashboard: 'डैशबोर्ड',
  meetings: 'मीटिंग्स',
  messages: 'संदेश',
  favorites: 'पसंदीदा',
  adminPanel: 'एडमिन पैनल',
  profile: 'प्रोफ़ाइल',
  signIn: 'लॉगिन करें',
  listRoom: 'रूम जोड़ें',
  signOut: 'लॉगआउट',
  featuredTitle: 'सत्यापित स्टूडेंट रूम्स',
  featuredSubtitle: 'प्रमुख कोचिंग और विश्वविद्यालय परिसरों के पास सुरक्षित आवास।',
  browseAllRooms: 'सभी रूम देखें',
  perMonth: '/माह',
  deposit: 'सिक्योरिटी डिपॉजिट',
  ownerVerified: 'सत्यापित मालिक',
  phoneVerified: 'सत्यापित फ़ोन',
  pendingVerification: 'सत्यापन लंबित',
  viewDetails: 'विवरण देखें',
  bookMeeting: 'विजिट बुक करें',
  chatLandlord: 'मालिक से चैट करें',
  callOwner: 'कॉल करें',
  saveRoom: 'सेव करें',
  saved: 'सेव किया गया',
  reviews: 'छात्र समीक्षाएं',
  writeReview: 'समीक्षा लिखें',
  submitReview: 'समीक्षा सबमिट करें',
  reportListing: 'शिकायत दर्ज करें',
  listView: 'लिस्ट व्यू',
  mapView: 'मैप व्यू',
  resetFilters: 'फ़िल्टर रीसेट करें',
  noRoomsTitle: 'कोई उपयुक्त रूम नहीं मिला',
  noRoomsDesc: 'अपना बजट बढ़ाएं या कुछ फ़िल्टर हटाकर फिर से खोजें।',
  howItWorks: 'RoomMitra कैसे काम करता है',
  step1Title: 'कैंपस और बजट से खोजें',
  step1Desc: 'किराया, डिपॉजिट और पढ़ाई की सुविधाओं की तुलना एक साथ करें।',
  step2Title: 'सीधी विजिट बुक करें',
  step2Desc: 'तारीख और समय चुनें और बिना किसी शुल्क के कमरा स्वयं देखें।',
  step3Title: 'सीधे बात करें और शिफ्ट हों',
  step3Desc: 'सत्यापित मालिकों से सीधे चैट करें और पारदर्शी बुकिंग पाएं।',
  studentPortal: 'स्टूडेंट डैशबोर्ड',
  landlordPortal: 'मकान मालिक डैशबोर्ड',
  addNewRoom: 'नया रूम जोड़ें',
  myFavorites: 'मेरे पसंदीदा रूम',
  myMeetings: 'मेरी मीटिंग्स',
  languageLabel: 'भाषा',
  english: 'English',
  hindi: 'हिन्दी',
  statVerified: 'सत्यापित मकान मालिक',
  statBrokerage: 'जीरो ब्रोकरेज शुल्क',
  statDirect: 'डायरेक्ट विजिट बुकिंग',
  statCities: 'भोपाल · इंदौर · कोटा',
  available: 'उपलब्ध',
  occupied: 'भरा हुआ',
  pending: 'लंबित',
  accepted: 'स्वीकृत',
  rejected: 'अस्वीकृत',
  completed: 'पूर्ण',
  cancelled: 'रद्द',
  approved: 'स्वीकृत',
  removed: 'हटाया गया',
};

const FACILITY_HI: Record<string, string> = {
  WiFi: 'वाई-फाई',
  Water: 'पानी 24x7',
  Electricity: 'बिजली बैकअप',
  'Study Table': 'स्टडी टेबल',
  Bed: 'बेड',
  Fan: 'पंखा',
  'Attached Bathroom': 'अटैच्ड बाथरूम',
};

const ROOM_TYPE_HI: Record<string, string> = {
  'Single Room': 'सिंगल रूम',
  'Shared Room': 'शेयर्ड रूम',
  PG: 'पीजी (PG)',
  Flat: 'फ्लैट',
};

const GENDER_HI: Record<string, string> = {
  Any: 'सभी के लिए',
  Boys: 'केवल लड़के',
  Girls: 'केवल लड़कियां',
};

export function t(lang: Language, key: string): string {
  return (lang === 'hi' ? hi[key] : en[key]) || en[key] || key;
}

export function tFacility(lang: Language, facility: string): string {
  return lang === 'hi' ? FACILITY_HI[facility] || facility : facility;
}

export function tRoomType(lang: Language, roomType: string): string {
  return lang === 'hi' ? ROOM_TYPE_HI[roomType] || roomType : roomType;
}

export function tGender(lang: Language, gender: string): string {
  return lang === 'hi' ? GENDER_HI[gender] || gender : gender;
}

export function formatINR(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}
