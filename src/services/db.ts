import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  setDoc,
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  limit,
  onSnapshot, 
  orderBy, 
  serverTimestamp, 
  Timestamp 
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { getLocalDateString, parseLocalDateTime } from '../utils/date';

// Interfaces
export interface Member {
  id?: string;
  admissionNumber: string;
  name: string;
  class: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
}

export interface Meeting {
  id?: string;
  meetingTitle: string;
  description: string;
  venue: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  attendanceOpen: boolean;
  createdAt: any;
}

export interface Attendance {
  id?: string;
  meetingId: string;
  memberId: string;
  admissionNumber: string;
  name: string;
  meetingTitle: string;
  timestamp: any;
  status: 'present';
  deviceInfo: string;
}

export interface AppSettings {
  allowOutsideHours: boolean;
  defaultSessionDuration: number;
}

export interface EmailAlertConfig {
  enabled: boolean;
  serviceId: string;
  templateId: string;
  publicKey: string;
  senderName: string;
}

export interface AlertLog {
  id?: string;
  meetingId: string;
  meetingTitle: string;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  sentAt: any;
  triggeredBy: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  allowOutsideHours: false,
  defaultSessionDuration: 60
};

export const DEFAULT_EMAIL_CONFIG: EmailAlertConfig = {
  enabled: true,
  serviceId: '',
  templateId: '',
  publicKey: '',
  senderName: 'init() Department Association'
};

// ----------------------------------------------------
// DEMO MOCK DATA & STORES (LOCAL STORAGE)
// ----------------------------------------------------
const SEED_MEMBERS: Member[] = [
  { id: 'm1', admissionNumber: 'CS22B1001', name: 'Albin Joseph', class: 'CS-A', email: 'albin@init.org', phone: '9876543210', status: 'active' },
  { id: 'm2', admissionNumber: 'CS22B1002', name: 'Bincy Mol', class: 'CS-A', email: 'bincy@init.org', phone: '9876543211', status: 'active' },
  { id: 'm3', admissionNumber: 'CS22B1003', name: 'Chris Evans', class: 'CS-B', email: 'chris@init.org', phone: '9876543212', status: 'active' },
  { id: 'm4', admissionNumber: 'CS22B1004', name: 'Devika Raj', class: 'CS-B', email: 'devika@init.org', phone: '9876543213', status: 'active' },
  { id: 'm5', admissionNumber: 'CS22B1005', name: 'Ebin Suresh', class: 'CS-C', email: 'ebin@init.org', phone: '9876543214', status: 'active' },
  { id: 'm6', admissionNumber: 'CS22B1006', name: 'Fathima R', class: 'CS-C', email: 'fathima@init.org', phone: '9876543215', status: 'active' },
  { id: 'm7', admissionNumber: 'CS22B1007', name: 'Gautham S', class: 'CS-A', email: 'gautham@init.org', phone: '9876543216', status: 'active' },
  { id: 'm8', admissionNumber: 'CS22B1008', name: 'Hari Prasad', class: 'CS-B', email: 'hari@init.org', phone: '9876543217', status: 'active' },
  { id: 'm9', admissionNumber: 'CS22B1009', name: 'Irene K', class: 'CS-C', email: 'irene@init.org', phone: '9876543218', status: 'active' },
  { id: 'm10', admissionNumber: 'CS22B1010', name: 'Jatin Dev', class: 'CS-A', email: 'jatin@init.org', phone: '9876543219', status: 'inactive' }
];

const SEED_MEETINGS: Meeting[] = [
  {
    id: 'meet1',
    meetingTitle: 'Inaugural Session & Tech Talk',
    description: 'Welcome new members and initial orientation session',
    venue: 'Seminar Hall 1',
    date: getLocalDateString(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)),
    startTime: '14:00',
    endTime: '16:00',
    attendanceOpen: false,
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'meet2',
    meetingTitle: 'Web Development Workshop',
    description: 'Introduction to React and Vite frameworks',
    venue: 'CS Lab 3',
    date: getLocalDateString(new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)),
    startTime: '10:00',
    endTime: '12:30',
    attendanceOpen: false,
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'meet3',
    meetingTitle: 'Competitive Coding Hackathon',
    description: 'Internal coding sprint with algorithmic problems',
    venue: 'Mini Conference Room',
    date: getLocalDateString(new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)),
    startTime: '09:30',
    endTime: '13:00',
    attendanceOpen: false,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'meet_today',
    meetingTitle: 'Monthly Review & Core Sync',
    description: 'Discussion of project progress and upcoming initiatives',
    venue: 'Seminar Hall 2',
    date: getLocalDateString(),
    startTime: '09:00',
    endTime: '17:00',
    attendanceOpen: true,
    createdAt: new Date().toISOString()
  }
];

const SEED_ATTENDANCE: Attendance[] = [
  { meetingId: 'meet1', memberId: 'm1', admissionNumber: 'CS22B1001', name: 'Albin Joseph', meetingTitle: 'Inaugural Session & Tech Talk', timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / Windows' },
  { meetingId: 'meet1', memberId: 'm2', admissionNumber: 'CS22B1002', name: 'Bincy Mol', meetingTitle: 'Inaugural Session & Tech Talk', timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Safari / iPhone' },
  { meetingId: 'meet1', memberId: 'm3', admissionNumber: 'CS22B1003', name: 'Chris Evans', meetingTitle: 'Inaugural Session & Tech Talk', timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Firefox / Linux' },
  { meetingId: 'meet1', memberId: 'm4', admissionNumber: 'CS22B1004', name: 'Devika Raj', meetingTitle: 'Inaugural Session & Tech Talk', timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / Android' },
  { meetingId: 'meet1', memberId: 'm5', admissionNumber: 'CS22B1005', name: 'Ebin Suresh', meetingTitle: 'Inaugural Session & Tech Talk', timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / MacOS' },
  { meetingId: 'meet1', memberId: 'm6', admissionNumber: 'CS22B1006', name: 'Fathima R', meetingTitle: 'Inaugural Session & Tech Talk', timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Edge / Windows' },
  { meetingId: 'meet1', memberId: 'm7', admissionNumber: 'CS22B1007', name: 'Gautham S', meetingTitle: 'Inaugural Session & Tech Talk', timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / Windows' },
  { meetingId: 'meet1', memberId: 'm8', admissionNumber: 'CS22B1008', name: 'Hari Prasad', meetingTitle: 'Inaugural Session & Tech Talk', timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Safari / iPhone' },
  { meetingId: 'meet2', memberId: 'm1', admissionNumber: 'CS22B1001', name: 'Albin Joseph', meetingTitle: 'Web Development Workshop', timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / Windows' },
  { meetingId: 'meet2', memberId: 'm2', admissionNumber: 'CS22B1002', name: 'Bincy Mol', meetingTitle: 'Web Development Workshop', timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Safari / iPhone' },
  { meetingId: 'meet2', memberId: 'm4', admissionNumber: 'CS22B1004', name: 'Devika Raj', meetingTitle: 'Web Development Workshop', timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / Android' },
  { meetingId: 'meet2', memberId: 'm5', admissionNumber: 'CS22B1005', name: 'Ebin Suresh', meetingTitle: 'Web Development Workshop', timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / MacOS' },
  { meetingId: 'meet2', memberId: 'm6', admissionNumber: 'CS22B1006', name: 'Fathima R', meetingTitle: 'Web Development Workshop', timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Edge / Windows' },
  { meetingId: 'meet2', memberId: 'm9', admissionNumber: 'CS22B1009', name: 'Irene K', meetingTitle: 'Web Development Workshop', timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Safari / MacOS' },
  { meetingId: 'meet3', memberId: 'm1', admissionNumber: 'CS22B1001', name: 'Albin Joseph', meetingTitle: 'Competitive Coding Hackathon', timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / Windows' },
  { meetingId: 'meet3', memberId: 'm3', admissionNumber: 'CS22B1003', name: 'Chris Evans', meetingTitle: 'Competitive Coding Hackathon', timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Firefox / Linux' },
  { meetingId: 'meet3', memberId: 'm4', admissionNumber: 'CS22B1004', name: 'Devika Raj', meetingTitle: 'Competitive Coding Hackathon', timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / Android' },
  { meetingId: 'meet3', memberId: 'm7', admissionNumber: 'CS22B1007', name: 'Gautham S', meetingTitle: 'Competitive Coding Hackathon', timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / Windows' },
  { meetingId: 'meet3', memberId: 'm8', admissionNumber: 'CS22B1008', name: 'Hari Prasad', meetingTitle: 'Competitive Coding Hackathon', timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Safari / iPhone' },
  { meetingId: 'meet_today', memberId: 'm1', admissionNumber: 'CS22B1001', name: 'Albin Joseph', meetingTitle: 'Monthly Review & Core Sync', timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Chrome / Windows' },
  { meetingId: 'meet_today', memberId: 'm2', admissionNumber: 'CS22B1002', name: 'Bincy Mol', meetingTitle: 'Monthly Review & Core Sync', timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(), status: 'present', deviceInfo: 'Safari / iPhone' }
];

const initializeLocalStorage = () => {
  if (isFirebaseConfigured) return;
  if (!localStorage.getItem('init_members')) {
    localStorage.setItem('init_members', JSON.stringify(SEED_MEMBERS));
  }
  if (!localStorage.getItem('init_meetings')) {
    localStorage.setItem('init_meetings', JSON.stringify(SEED_MEETINGS));
  }
  if (!localStorage.getItem('init_attendance')) {
    localStorage.setItem('init_attendance', JSON.stringify(SEED_ATTENDANCE));
  }
};

initializeLocalStorage();

const getLocalCollection = (key: string): any[] => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
};

const saveLocalCollection = (key: string, data: any[]) => {
  localStorage.setItem(key, JSON.stringify(data));
  window.dispatchEvent(new Event(`local_storage_update_${key}`));
};

const toIsoTimestamp = (value: any): string => {
  if (!value) return new Date().toISOString();
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value?.toDate === 'function') return value.toDate().toISOString();
  return value;
};

const normalizeMeeting = (id: string, data: any): Meeting => ({
  id,
  ...data,
  createdAt: toIsoTimestamp(data.createdAt)
});

const normalizeAttendance = (id: string, data: any): Attendance => ({
  id,
  ...data,
  timestamp: toIsoTimestamp(data.timestamp)
});

const hasFirestoreDb = (): boolean => isFirebaseConfigured && !!db;

// ----------------------------------------------------
// DATABASE SERVICE IMPLEMENTATION
// ----------------------------------------------------

export const dbService = {
  // ==========================================
  // SETTINGS METHODS
  // ==========================================

  getSettings: async (): Promise<AppSettings> => {
    if (hasFirestoreDb()) {
      try {
        const snap = await getDoc(doc(db, 'settings', 'general'));
        if (snap.exists()) {
          const data = snap.data();
          return {
            allowOutsideHours: Boolean(data.allowOutsideHours),
            defaultSessionDuration: Number(data.defaultSessionDuration) || 60
          };
        }
      } catch (err) {
        console.warn('Could not fetch settings from Firestore, using defaults:', err);
      }
      return DEFAULT_SETTINGS;
    }

    try {
      const saved = localStorage.getItem('init_settings');
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore malformed localStorage
    }
    return DEFAULT_SETTINGS;
  },

  saveSettings: async (settings: AppSettings): Promise<void> => {
    if (hasFirestoreDb()) {
      await setDoc(doc(db, 'settings', 'general'), settings, { merge: true });
    } else {
      localStorage.setItem('init_settings', JSON.stringify(settings));
    }
  },

  getEmailConfig: async (): Promise<EmailAlertConfig> => {
    if (hasFirestoreDb()) {
      try {
        const snap = await getDoc(doc(db, 'settings', 'email'));
        if (snap.exists()) {
          return { ...DEFAULT_EMAIL_CONFIG, ...snap.data() } as EmailAlertConfig;
        }
      } catch (err) {
        console.warn('Could not fetch email config from Firestore:', err);
      }
      return DEFAULT_EMAIL_CONFIG;
    }

    try {
      const saved = localStorage.getItem('init_email_config');
      if (saved) {
        return { ...DEFAULT_EMAIL_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore malformed localStorage
    }
    return DEFAULT_EMAIL_CONFIG;
  },

  saveEmailConfig: async (config: EmailAlertConfig): Promise<void> => {
    const sanitized: EmailAlertConfig = {
      enabled: Boolean(config.enabled),
      serviceId: config.serviceId.trim(),
      templateId: config.templateId.trim(),
      publicKey: config.publicKey.trim(),
      senderName: config.senderName.trim() || DEFAULT_EMAIL_CONFIG.senderName
    };
    if (hasFirestoreDb()) {
      await setDoc(doc(db, 'settings', 'email'), sanitized, { merge: true });
    } else {
      localStorage.setItem('init_email_config', JSON.stringify(sanitized));
    }
  },

  // ==========================================
  // ALERT LOGS METHODS
  // ==========================================

  logMeetingAlert: async (entry: Omit<AlertLog, 'id' | 'sentAt'>): Promise<void> => {
    const payload = {
      ...entry,
      sentAt: hasFirestoreDb() ? serverTimestamp() : new Date().toISOString()
    };
    if (hasFirestoreDb()) {
      await addDoc(collection(db, 'alertLogs'), payload);
    } else {
      const current = getLocalCollection('init_alert_logs');
      current.unshift({ id: 'alert_' + Math.random().toString(36).substring(2, 10), ...payload });
      saveLocalCollection('init_alert_logs', current);
    }
  },

  getAlertLogs: async (): Promise<AlertLog[]> => {
    if (hasFirestoreDb()) {
      const q = query(collection(db, 'alertLogs'), orderBy('sentAt', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
          sentAt: toIsoTimestamp(data.sentAt)
        } as AlertLog;
      });
    }
    return getLocalCollection('init_alert_logs');
  },

  // ==========================================
  // MEMBERS DATABASE METHODS
  // ==========================================

  getMembers: async (): Promise<Member[]> => {
    if (hasFirestoreDb()) {
      const q = query(collection(db, 'members'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as Member));
    }
    return getLocalCollection('init_members');
  },

  findMemberByAdmissionNumber: async (admissionNumber: string): Promise<Member | null> => {
    const normalized = admissionNumber.trim().toUpperCase();
    if (!normalized) return null;

    if (hasFirestoreDb()) {
      const q = query(
        collection(db, 'members'),
        where('admissionNumber', '==', normalized),
        limit(1)
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const docSnap = snapshot.docs[0];
        return { id: docSnap.id, ...docSnap.data() } as Member;
      }
      return null;
    }

    const members = getLocalCollection('init_members') as Member[];
    return members.find(m => m.admissionNumber.trim().toUpperCase() === normalized) || null;
  },

  addMember: async (member: Omit<Member, 'id'>): Promise<string> => {
    const normalizedMember: Omit<Member, 'id'> = {
      ...member,
      admissionNumber: member.admissionNumber.trim().toUpperCase(),
      name: member.name.trim(),
      class: member.class.trim(),
      email: member.email.trim(),
      phone: member.phone.trim()
    };

    // Validate uniqueness of admission number
    const members = await dbService.getMembers();
    const exists = members.some(m => m.admissionNumber.trim().toUpperCase() === normalizedMember.admissionNumber);
    if (exists) {
      throw new Error(`Member with Admission Number ${normalizedMember.admissionNumber} already exists.`);
    }

    if (hasFirestoreDb()) {
      const docRef = await addDoc(collection(db, 'members'), normalizedMember);
      return docRef.id;
    }

    const current = getLocalCollection('init_members');
    const newId = 'm_' + Math.random().toString(36).substring(2, 11);
    current.push({ id: newId, ...normalizedMember });
    saveLocalCollection('init_members', current);
    return newId;
  },

  updateMember: async (id: string, member: Partial<Member>): Promise<void> => {
    const sanitized: Partial<Member> = { ...member };
    if (sanitized.admissionNumber !== undefined) {
      sanitized.admissionNumber = sanitized.admissionNumber.trim().toUpperCase();
    }
    if (sanitized.name !== undefined) {
      sanitized.name = sanitized.name.trim();
    }

    if (hasFirestoreDb()) {
      const docRef = doc(db, 'members', id);
      await updateDoc(docRef, sanitized as any);
    } else {
      const current = getLocalCollection('init_members');
      const idx = current.findIndex(m => m.id === id);
      if (idx !== -1) {
        current[idx] = { ...current[idx], ...sanitized };
        saveLocalCollection('init_members', current);
      }
    }
  },

  deleteMember: async (id: string): Promise<void> => {
    if (hasFirestoreDb()) {
      await deleteDoc(doc(db, 'members', id));
    } else {
      const filtered = getLocalCollection('init_members').filter(m => m.id !== id);
      saveLocalCollection('init_members', filtered);
    }
  },

  importMembersFromCSV: async (imported: Omit<Member, 'id'>[]): Promise<{ added: number; skipped: number }> => {
    let added = 0;
    let skipped = 0;
    const existing = await dbService.getMembers();
    const existingAdmissions = new Set(existing.map(m => m.admissionNumber.trim().toUpperCase()));

    if (hasFirestoreDb()) {
      for (const m of imported) {
        const adm = m.admissionNumber.trim().toUpperCase();
        if (!existingAdmissions.has(adm)) {
          await addDoc(collection(db, 'members'), {
            ...m,
            admissionNumber: adm,
            name: m.name.trim()
          });
          existingAdmissions.add(adm);
          added++;
        } else {
          skipped++;
        }
      }
    } else {
      const current = getLocalCollection('init_members');
      for (const m of imported) {
        const adm = m.admissionNumber.trim().toUpperCase();
        if (!existingAdmissions.has(adm)) {
          const newId = 'm_' + Math.random().toString(36).substring(2, 11);
          current.push({ id: newId, ...m, admissionNumber: adm, name: m.name.trim() });
          existingAdmissions.add(adm);
          added++;
        } else {
          skipped++;
        }
      }
      saveLocalCollection('init_members', current);
    }
    return { added, skipped };
  },

  // ==========================================
  // MEETING MANAGEMENT METHODS
  // ==========================================

  getMeetings: async (): Promise<Meeting[]> => {
    if (hasFirestoreDb()) {
      const q = query(collection(db, 'meetings'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => normalizeMeeting(docSnap.id, docSnap.data()));
    }
    const meetings = getLocalCollection('init_meetings');
    return meetings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  getMeetingById: async (id: string): Promise<Meeting | null> => {
    if (hasFirestoreDb()) {
      const snapshot = await getDoc(doc(db, 'meetings', id));
      if (snapshot.exists()) {
        return normalizeMeeting(snapshot.id, snapshot.data());
      }
      return null;
    }
    const meetings = getLocalCollection('init_meetings');
    return meetings.find(m => m.id === id) || null;
  },

  createMeeting: async (meeting: Omit<Meeting, 'id' | 'createdAt' | 'attendanceOpen'>): Promise<string> => {
    const newMeeting = {
      ...meeting,
      attendanceOpen: true,
      createdAt: hasFirestoreDb() ? serverTimestamp() : new Date().toISOString()
    };

    if (hasFirestoreDb()) {
      const docRef = await addDoc(collection(db, 'meetings'), newMeeting);
      return docRef.id;
    }

    const current = getLocalCollection('init_meetings');
    const newId = 'meet_' + Math.random().toString(36).substring(2, 11);
    current.push({ id: newId, ...newMeeting });
    saveLocalCollection('init_meetings', current);
    return newId;
  },

  updateMeeting: async (id: string, meeting: Partial<Meeting>): Promise<void> => {
    if (hasFirestoreDb()) {
      await updateDoc(doc(db, 'meetings', id), meeting as any);
    } else {
      const current = getLocalCollection('init_meetings');
      const idx = current.findIndex(m => m.id === id);
      if (idx !== -1) {
        current[idx] = { ...current[idx], ...meeting };
        saveLocalCollection('init_meetings', current);
      }
    }
  },

  deleteMeeting: async (id: string): Promise<void> => {
    if (hasFirestoreDb()) {
      await deleteDoc(doc(db, 'meetings', id));
      const attendances = await dbService.getAttendanceForMeeting(id);
      for (const att of attendances) {
        if (att.id) await deleteDoc(doc(db, 'attendance', att.id));
      }
    } else {
      const meetings = getLocalCollection('init_meetings').filter(m => m.id !== id);
      saveLocalCollection('init_meetings', meetings);

      const attendance = getLocalCollection('init_attendance').filter(a => a.meetingId !== id);
      saveLocalCollection('init_attendance', attendance);
    }
  },

  toggleAttendanceOpen: async (id: string, isOpen: boolean): Promise<void> => {
    await dbService.updateMeeting(id, { attendanceOpen: isOpen });
  },

  // ==========================================
  // ATTENDANCE LOGGING & VERIFICATION
  // ==========================================

  getAttendanceLogs: async (): Promise<Attendance[]> => {
    if (hasFirestoreDb()) {
      const q = query(collection(db, 'attendance'), orderBy('timestamp', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => normalizeAttendance(docSnap.id, docSnap.data()));
    }
    const att = getLocalCollection('init_attendance');
    return att.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  getAttendanceForMeeting: async (meetingId: string): Promise<Attendance[]> => {
    if (hasFirestoreDb()) {
      const q = query(collection(db, 'attendance'), where('meetingId', '==', meetingId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(docSnap => normalizeAttendance(docSnap.id, docSnap.data()));
    }
    return getLocalCollection('init_attendance').filter(a => a.meetingId === meetingId);
  },

  clearAttendanceLogs: async (): Promise<void> => {
    if (hasFirestoreDb()) {
      const snapshot = await getDocs(collection(db, 'attendance'));
      for (const docSnap of snapshot.docs) {
        await deleteDoc(doc(db, 'attendance', docSnap.id));
      }
    } else {
      saveLocalCollection('init_attendance', []);
    }
  },

  resetDemoDatabase: (): void => {
    if (hasFirestoreDb()) return;
    localStorage.removeItem('init_meetings');
    localStorage.removeItem('init_attendance');
    localStorage.removeItem('init_members');
    localStorage.removeItem('init_settings');
  },

  markAttendance: async (
    meetingId: string, 
    admissionNumber: string, 
    name: string, 
    deviceInfo: string
  ): Promise<string> => {
    const normalizedAdm = admissionNumber.trim().toUpperCase();

    // 1. Fetch meeting
    const meeting = await dbService.getMeetingById(meetingId);
    if (!meeting) {
      throw new Error("Meeting not found.");
    }

    // Rule: Expiry check - Is attendance open?
    if (!meeting.attendanceOpen) {
      throw new Error("Attendance is closed for this meeting.");
    }

    // Rule: Allowed only during meeting time bounds (unless admin enabled bypass)
    const settings = await dbService.getSettings();
    if (!settings.allowOutsideHours) {
      const now = new Date();
      const startTimeObj = parseLocalDateTime(meeting.date, meeting.startTime);
      const endTimeObj = parseLocalDateTime(meeting.date, meeting.endTime);

      if (now.getTime() < startTimeObj.getTime() || now.getTime() > endTimeObj.getTime()) {
        throw new Error("Attendance is allowed only during meeting hours.");
      }
    }

    // 2. Fetch member from DB by admissionNumber
    const member = await dbService.findMemberByAdmissionNumber(normalizedAdm);

    // Rule: If member not found
    if (!member) {
      throw new Error("Member not found.");
    }

    if (member.status === 'inactive') {
      throw new Error("Member account is inactive. Please contact an admin.");
    }

    // Rule: If Name does not match admission number (case-insensitive, space-tolerant check)
    const cleanDbName = member.name.trim().toLowerCase().replace(/\s+/g, '');
    const cleanInputName = name.trim().toLowerCase().replace(/\s+/g, '');
    if (cleanDbName !== cleanInputName) {
      throw new Error("Details do not match our records.");
    }

    // 3. Prevent duplicate attendance
    const deterministicId = `${meetingId}_${normalizedAdm.replace(/[^A-Z0-9_-]/g, '_')}`;

    if (hasFirestoreDb()) {
      const existingDoc = await getDoc(doc(db, 'attendance', deterministicId));
      if (existingDoc.exists()) {
        throw new Error("Attendance already marked.");
      }
    } else {
      const attendanceRecords = await dbService.getAttendanceForMeeting(meetingId);
      const alreadyMarked = attendanceRecords.some(
        r => r.admissionNumber.trim().toUpperCase() === normalizedAdm
      );
      if (alreadyMarked) {
        throw new Error("Attendance already marked.");
      }
    }

    // 4. Save attendance
    const attendanceRecord: Omit<Attendance, 'id'> = {
      meetingId,
      memberId: member.id || "",
      admissionNumber: member.admissionNumber,
      name: member.name,
      meetingTitle: meeting.meetingTitle,
      timestamp: hasFirestoreDb() ? serverTimestamp() : new Date().toISOString(),
      status: 'present',
      deviceInfo
    };

    if (hasFirestoreDb()) {
      await setDoc(doc(db, 'attendance', deterministicId), attendanceRecord);
      return deterministicId;
    }

    const current = getLocalCollection('init_attendance');
    current.push({
      id: deterministicId,
      ...attendanceRecord,
      timestamp: new Date().toISOString()
    });
    saveLocalCollection('init_attendance', current);
    return deterministicId;
  },

  // Real-Time subscriptions for dashboard updates
  subscribeToAttendance: (
    callback: (logs: Attendance[]) => void,
    onError?: (error: Error) => void
  ): (() => void) => {
    if (hasFirestoreDb()) {
      const q = query(collection(db, 'attendance'), orderBy('timestamp', 'desc'));
      return onSnapshot(
        q,
        (snapshot) => {
          const logs = snapshot.docs.map(docSnap => normalizeAttendance(docSnap.id, docSnap.data()));
          callback(logs);
        },
        (error) => {
          console.error('Attendance subscription error:', error);
          onError?.(error);
        }
      );
    }

    const emitLocal = () => {
      const att = getLocalCollection('init_attendance') as Attendance[];
      callback(att.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
    };
    emitLocal();

    window.addEventListener('local_storage_update_init_attendance', emitLocal);
    return () => {
      window.removeEventListener('local_storage_update_init_attendance', emitLocal);
    };
  },

  subscribeToMeetings: (
    callback: (meetings: Meeting[]) => void,
    onError?: (error: Error) => void
  ): (() => void) => {
    if (hasFirestoreDb()) {
      const q = query(collection(db, 'meetings'), orderBy('createdAt', 'desc'));
      return onSnapshot(
        q,
        (snapshot) => {
          const meetings = snapshot.docs.map(docSnap => normalizeMeeting(docSnap.id, docSnap.data()));
          callback(meetings);
        },
        (error) => {
          console.error('Meetings subscription error:', error);
          onError?.(error);
        }
      );
    }

    const emitLocal = () => {
      const meets = getLocalCollection('init_meetings') as Meeting[];
      callback(meets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    };
    emitLocal();

    window.addEventListener('local_storage_update_init_meetings', emitLocal);
    return () => {
      window.removeEventListener('local_storage_update_init_meetings', emitLocal);
    };
  }
};
