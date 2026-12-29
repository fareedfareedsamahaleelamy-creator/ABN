import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

const BOTTLE_PNG_PATH = '/assets/aistudio/image_97a7f8a2.png';
const LEGACY_BOTTLE_PATH = '/src/assets/images/ebn_masr_bottle.png';
const BACCARAT_ROUGE_PNG = '/assets/aistudio/baccarat_rouge_transparent.png';
const MADAWI_PNG = '/assets/aistudio/madawi_arabian_oud_transparent.png';
const JIMMY_CHOO_PNG = '/assets/aistudio/jimmy_choo_transparent.png';
const SAUVAGE_PNG = '/assets/aistudio/sauvage_transparent.png';
const ACCENTO_PNG = '/assets/aistudio/accento_transparent.png';
const INVICTUS_PNG = '/assets/aistudio/invictus_transparent.png';
const INVICTUS_ROUGE_PNG = '/assets/aistudio/invictus_rouge_transparent.png';
const ROSENDO_MATEU_5_PNG = '/assets/aistudio/rosendo_mateu_5_transparent.png';

type PerfumeSize = '50' | '100';
type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

interface StoredCategory {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  description: string;
  isSystem: boolean;
  sortOrder: number;
}

interface StoredProduct {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  categoryId: string;
  price50: number;
  price100: number;
  description: string;
  imageUrl: string;
  stock50: number;
  stock100: number;
  inStock: boolean;
  featured: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface StoredOrderItem {
  productId: string;
  nameAr: string;
  categoryId: string;
  size: PerfumeSize;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

interface StoredOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  notes: string;
  items: StoredOrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

interface AdminAuthRecord {
  email?: string;
  salt: string;
  hash: string;
  createdAt: string;
}

interface StoredVisitEvent {
  id: string;
  visitorId: string;
  page: string;
  productId?: string;
  productName?: string;
  source: string;
  timestamp: string;
}

interface StoredLoginLog {
  id: string;
  timestamp: string;
  email: string;
  status: 'success' | 'failed';
  reason: string;
  ipMasked: string;
  userAgentShort: string;
}

interface StoredAuditLog {
  id: string;
  timestamp: string;
  actorEmail: string;
  action: string;
  target: string;
  details: string;
}

type AnalyticsRange = 'today' | '7d' | '30d';

interface StoreData {
  categories: StoredCategory[];
  products: StoredProduct[];
  orders: StoredOrder[];
  nextOrderSeq: number;
  adminAuth: AdminAuthRecord | null;
  visits: StoredVisitEvent[];
  loginLogs: StoredLoginLog[];
  auditLogs: StoredAuditLog[];
}

function nowIso(): string {
  return new Date().toISOString();
}

function createInitialStore(): StoreData {
  const ts = nowIso();
  return {
    categories: [
      {
        id: 'originals',
        slug: 'originals',
        nameAr: 'العطور الأصلية',
        nameEn: 'Original Perfumes',
        description: 'قسم مستقل مخصص للعطور الأصلية المعتمدة بصورها ومواصفاتها الحقيقية.',
        isSystem: true,
        sortOrder: 1,
      },
      {
        id: 'simulated',
        slug: 'simulated',
        nameAr: 'محاكاة الأوريجينال',
        nameEn: 'Inspired Originals',
        description: 'مجموعة عطور ابن مصر المختارة بأحجام 50 مل و100 مل.',
        isSystem: true,
        sortOrder: 2,
      },
    ],
    products: [
      {
        id: 'baccarat-rouge',
        slug: 'baccarat-rouge',
        nameAr: 'بكرات روج',
        nameEn: 'Baccarat Rouge',
        categoryId: 'simulated',
        price50: 450,
        price100: 800,
        description: '',
        imageUrl: BACCARAT_ROUGE_PNG,
        stock50: 25,
        stock100: 25,
        inStock: true,
        featured: true,
        sortOrder: 1,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'madawi-arabian-oud',
        slug: 'madawi-arabian-oud',
        nameAr: 'مضاوي العربية للعود',
        nameEn: 'Madawi Arabian Oud',
        categoryId: 'simulated',
        price50: 375,
        price100: 650,
        description: '',
        imageUrl: MADAWI_PNG,
        stock50: 25,
        stock100: 25,
        inStock: true,
        featured: true,
        sortOrder: 2,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'jimmy-choo',
        slug: 'jimmy-choo',
        nameAr: 'جمي شو',
        nameEn: 'Jimmy Choo',
        categoryId: 'simulated',
        price50: 300,
        price100: 500,
        description: '',
        imageUrl: JIMMY_CHOO_PNG,
        stock50: 25,
        stock100: 25,
        inStock: true,
        featured: false,
        sortOrder: 3,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'sauvage',
        slug: 'sauvage',
        nameAr: 'سوفاج',
        nameEn: 'Sauvage',
        categoryId: 'simulated',
        price50: 300,
        price100: 550,
        description: '',
        imageUrl: SAUVAGE_PNG,
        stock50: 25,
        stock100: 25,
        inStock: true,
        featured: true,
        sortOrder: 4,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'invictus',
        slug: 'invictus',
        nameAr: 'إنفكتوس',
        nameEn: 'Invictus',
        categoryId: 'simulated',
        price50: 300,
        price100: 550,
        description: '',
        imageUrl: INVICTUS_PNG,
        stock50: 25,
        stock100: 25,
        inStock: true,
        featured: false,
        sortOrder: 5,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'invictus-rouge',
        slug: 'invictus-rouge',
        nameAr: 'إنفكتوس روج',
        nameEn: 'Invictus Rouge',
        categoryId: 'simulated',
        price50: 300,
        price100: 550,
        description: '',
        imageUrl: INVICTUS_ROUGE_PNG,
        stock50: 25,
        stock100: 25,
        inStock: true,
        featured: false,
        sortOrder: 6,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'accento',
        slug: 'accento',
        nameAr: 'أكسنتو',
        nameEn: 'Accento',
        categoryId: 'simulated',
        price50: 400,
        price100: 700,
        description: '',
        imageUrl: ACCENTO_PNG,
        stock50: 25,
        stock100: 25,
        inStock: true,
        featured: false,
        sortOrder: 7,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'rosendo-mateu-5',
        slug: 'rosendo-mateu-5',
        nameAr: 'روسيندو ماتيو 5',
        nameEn: 'Rosendo Mateu 5',
        categoryId: 'simulated',
        price50: 650,
        price100: 1100,
        description: '',
        imageUrl: ROSENDO_MATEU_5_PNG,
        stock50: 25,
        stock100: 25,
        inStock: true,
        featured: true,
        sortOrder: 8,
        createdAt: ts,
        updatedAt: ts,
      },
    ],
    orders: [],
    nextOrderSeq: 1001,
    adminAuth: null,
    visits: [],
    loginLogs: [],
    auditLogs: [],
  };
}

function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function saveStore(data: StoreData): void {
  ensureDirectories();
  const tmpFile = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

function loadStore(): StoreData {
  ensureDirectories();
  if (!fs.existsSync(STORE_FILE)) {
    const initial = createInitialStore();
    saveStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.products)) {
      throw new Error('Invalid store structure');
    }
    const loaded: StoreData = {
      categories: parsed.categories,
      products: parsed.products,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      nextOrderSeq: typeof parsed.nextOrderSeq === 'number' && parsed.nextOrderSeq > 0 ? parsed.nextOrderSeq : 1001,
      adminAuth: parsed.adminAuth ?? null,
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
      loginLogs: Array.isArray(parsed.loginLogs) ? parsed.loginLogs : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
    let migrated = false;
    for (const p of loaded.products) {
      if (p.id === 'baccarat-rouge' && p.imageUrl !== BACCARAT_ROUGE_PNG) {
        p.imageUrl = BACCARAT_ROUGE_PNG;
        migrated = true;
      } else if (p.id === 'madawi-arabian-oud' && p.imageUrl !== MADAWI_PNG) {
        p.imageUrl = MADAWI_PNG;
        migrated = true;
      } else if (p.id === 'jimmy-choo' && p.imageUrl !== JIMMY_CHOO_PNG) {
        p.imageUrl = JIMMY_CHOO_PNG;
        migrated = true;
      } else if (p.id === 'sauvage' && p.imageUrl !== SAUVAGE_PNG) {
        p.imageUrl = SAUVAGE_PNG;
        migrated = true;
      } else if (p.id === 'accento' && p.imageUrl !== ACCENTO_PNG) {
        p.imageUrl = ACCENTO_PNG;
        migrated = true;
      } else if (p.id === 'invictus' && p.imageUrl !== INVICTUS_PNG) {
        p.imageUrl = INVICTUS_PNG;
        migrated = true;
      } else if (p.id === 'invictus-rouge' && p.imageUrl !== INVICTUS_ROUGE_PNG) {
        p.imageUrl = INVICTUS_ROUGE_PNG;
        migrated = true;
      } else if (p.id === 'rosendo-mateu-5' && p.imageUrl !== ROSENDO_MATEU_5_PNG) {
        p.imageUrl = ROSENDO_MATEU_5_PNG;
        migrated = true;
      } else if (
        p.categoryId === 'simulated' &&
        p.id !== 'baccarat-rouge' &&
        p.id !== 'madawi-arabian-oud' &&
        p.id !== 'jimmy-choo' &&
        p.id !== 'sauvage' &&
        p.id !== 'accento' &&
        p.id !== 'invictus' &&
        p.id !== 'invictus-rouge' &&
        p.id !== 'rosendo-mateu-5' &&
        (!p.imageUrl || p.imageUrl === LEGACY_BOTTLE_PATH)
      ) {
        p.imageUrl = BOTTLE_PNG_PATH;
        migrated = true;
      }
    }
    if (migrated) {
      saveStore(loaded);
    }
    return loaded;
  } catch {
    const fallback = createInitialStore();
    saveStore(fallback);
    return fallback;
  }
}

let store: StoreData = loadStore();

// In-memory session tokens (never persisted in browser localStorage/sessionStorage)
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_VISITS_LOG = 5000;
const MAX_LOGIN_LOGS = 500;
const MAX_AUDIT_LOGS = 500;

interface ActiveSession {
  expiresAt: number;
  email: string;
}

const activeSessions = new Map<string, ActiveSession>();

// In-memory per-IP sliding-window rate limiter for login attempts
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILED_PER_WINDOW = 8;
const failedLoginAttempts = new Map<string, number[]>();

// Simple rate limiter for visit tracking endpoint
const VISIT_WINDOW_MS = 60 * 1000;
const VISIT_MAX_PER_WINDOW = 60;
const visitRateMap = new Map<string, number[]>();

function cleanExpiredSessions(): void {
  const now = Date.now();
  for (const [token, session] of activeSessions.entries()) {
    if (session.expiresAt <= now) {
      activeSessions.delete(token);
    }
  }
}

function issueSessionToken(email: string): string {
  cleanExpiredSessions();
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, {
    expiresAt: Date.now() + SESSION_TTL_MS,
    email: email || 'owner',
  });
  return token;
}

function getSessionEmail(req: Request): string {
  const token = getBearerToken(req);
  if (!token) return 'owner';
  return activeSessions.get(token)?.email || 'owner';
}

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPasswordHash(password: string, record: AdminAuthRecord): boolean {
  const candidate = crypto.scryptSync(password, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function getEnvAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
}

function normalizeEmail(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase().slice(0, 160);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function getClientIpRaw(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim().slice(0, 64);
  }
  return (req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function maskIp(ip: string): string {
  if (!ip || ip === 'unknown') return 'غير معروف';
  const cleaned = ip.replace(/^::ffff:/, '');
  if (cleaned === '127.0.0.1' || cleaned === '::1') return 'localhost';
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(cleaned)) {
    const parts = cleaned.split('.');
    return `${parts[0]}.${parts[1]}.***.***`;
  }
  const digest = crypto.createHash('sha256').update(cleaned).digest('hex').slice(0, 8);
  return `ip-${digest}`;
}

function summarizeUserAgent(req: Request): string {
  const ua = String(req.headers['user-agent'] || '').slice(0, 240);
  if (!ua) return 'غير معروف';
  let device = 'كمبيوتر';
  if (/mobile|android|iphone|ipad/i.test(ua)) device = 'هاتف';
  let browser = 'متصفح';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/chrome\//i.test(ua)) browser = 'Chrome';
  else if (/firefox\//i.test(ua)) browser = 'Firefox';
  else if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) browser = 'Safari';
  return `${browser} · ${device}`;
}

function isRateLimited(map: Map<string, number[]>, key: string, windowMs: number, maxCount: number): boolean {
  const now = Date.now();
  const timestamps = (map.get(key) || []).filter((ts) => now - ts < windowMs);
  map.set(key, timestamps);
  return timestamps.length >= maxCount;
}

function pushRateEvent(map: Map<string, number[]>, key: string, windowMs: number): void {
  const now = Date.now();
  const timestamps = (map.get(key) || []).filter((ts) => now - ts < windowMs);
  timestamps.push(now);
  map.set(key, timestamps);
}

function clearFailedLogins(key: string): void {
  failedLoginAttempts.delete(key);
}

function recordLoginLog(params: {
  req: Request;
  email: string;
  status: 'success' | 'failed';
  reason: string;
}): void {
  const entry: StoredLoginLog = {
    id: crypto.randomUUID(),
    timestamp: nowIso(),
    email: params.email || '—',
    status: params.status,
    reason: params.reason.slice(0, 120),
    ipMasked: maskIp(getClientIpRaw(params.req)),
    userAgentShort: summarizeUserAgent(params.req),
  };
  store.loginLogs.unshift(entry);
  if (store.loginLogs.length > MAX_LOGIN_LOGS) {
    store.loginLogs = store.loginLogs.slice(0, MAX_LOGIN_LOGS);
  }
}

function recordAuditLog(req: Request, action: string, target: string, details = ''): void {
  const entry: StoredAuditLog = {
    id: crypto.randomUUID(),
    timestamp: nowIso(),
    actorEmail: getSessionEmail(req),
    action: action.slice(0, 100),
    target: target.slice(0, 140),
    details: details.slice(0, 220),
  };
  store.auditLogs.unshift(entry);
  if (store.auditLogs.length > MAX_AUDIT_LOGS) {
    store.auditLogs = store.auditLogs.slice(0, MAX_AUDIT_LOGS);
  }
}

function sanitizeVisitSource(raw: unknown): string {
  if (typeof raw !== 'string') return 'مباشر';
  const cleaned = raw.trim().toLowerCase().slice(0, 120);
  if (!cleaned || cleaned === 'direct') return 'مباشر';
  if (cleaned.includes('facebook') || cleaned.includes('fb.com') || cleaned === 'fb') return 'Facebook';
  if (cleaned.includes('tiktok')) return 'TikTok';
  if (cleaned.includes('instagram') || cleaned === 'ig') return 'Instagram';
  if (cleaned.includes('whatsapp') || cleaned.includes('wa.me')) return 'WhatsApp';
  if (cleaned.includes('google')) return 'Google';
  if (cleaned.includes('youtube')) return 'YouTube';
  if (cleaned.includes('twitter') || cleaned.includes('x.com') || cleaned === 't.co') return 'X / Twitter';
  const domainMatch = cleaned.match(/^(?:https?:\/\/)?([a-z0-9.-]+\.[a-z]{2,})/i);
  if (domainMatch) return domainMatch[1].slice(0, 48);
  return cleaned.replace(/[^a-z0-9\u0600-\u06ff._-\s]/gi, '').trim().slice(0, 40) || 'مباشر';
}

function sanitizeVisitPage(raw: unknown): string {
  if (typeof raw !== 'string') return '/';
  const cleaned = raw.trim().slice(0, 120);
  if (!cleaned.startsWith('/')) return '/';
  return cleaned.split('?')[0].split('#')[0] || '/';
}

function dateKeyLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hourKeyLocal(date: Date): string {
  return `${dateKeyLocal(date)}-${String(date.getHours()).padStart(2, '0')}`;
}

function formatArabicDayLabel(date: Date): string {
  return `${date.getDate()}/${date.getMonth() + 1}`;
}

function getBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  cleanExpiredSessions();
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول كمدير للمتابعة.' });
    return;
  }
  const session = activeSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    activeSessions.delete(token);
    res.status(401).json({ error: 'انتهت جلسة المدير. يرجى تسجيل الدخول مرة أخرى.' });
    return;
  }
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  next();
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeSlug(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return cleaned || `item-${crypto.randomBytes(4).toString('hex')}`;
}

function sanitizeImageUrl(value: unknown, fallbackCategoryId: string): string {
  if (typeof value !== 'string') {
    return fallbackCategoryId === 'simulated' ? BOTTLE_PNG_PATH : '';
  }
  const trimmed = value.trim().slice(0, 500);
  if (!trimmed) {
    return fallbackCategoryId === 'simulated' ? BOTTLE_PNG_PATH : '';
  }
  if (
    (trimmed.startsWith('/assets/aistudio/') ||
      trimmed.startsWith('/src/assets/images/') ||
      trimmed.startsWith('/api/uploads/')) &&
    !trimmed.includes('..')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return fallbackCategoryId === 'simulated' ? BOTTLE_PNG_PATH : '';
  }
  return fallbackCategoryId === 'simulated' ? BOTTLE_PNG_PATH : '';
}

function sanitizePositiveNumber(value: unknown, min = 0, max = 1_000_000): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return Math.round(num * 100) / 100;
}

function sanitizeNonNegInt(value: unknown, max = 100_000): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > max) return null;
  return Math.floor(num);
}

const ALLOWED_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'new',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
]);

const ALLOWED_UPLOAD_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

function matchesImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function getSafePublicProducts(): StoredProduct[] {
  return [...store.products].sort((a, b) => a.sortOrder - b.sortOrder);
}

function getSafePublicCategories(): StoredCategory[] {
  return [...store.categories].sort((a, b) => a.sortOrder - b.sortOrder);
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.use('/api/uploads', express.json({ limit: '6mb' }));
  app.use(express.json({ limit: '1mb' }));

  // Public Store Data
  app.get('/api/store', (_req, res) => {
    res.json({
      categories: getSafePublicCategories(),
      products: getSafePublicProducts(),
    });
  });

  // Safe Uploaded Image Serving
  app.get('/api/uploads/:filename', (req, res) => {
    const filename = req.params.filename;
    if (!/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(filename)) {
      res.status(400).json({ error: 'اسم ملف غير صالح.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'الملف غير موجود.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolved);
  });

  // Public Order Creation (authoritative server-side price calculation)
  app.post('/api/orders', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const customerName = sanitizeString(body.customerName, 120);
    const customerPhone = sanitizeString(body.customerPhone, 30);
    const customerAddress = sanitizeString(body.customerAddress, 300);
    const notes = sanitizeString(body.notes, 500);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 2) {
      res.status(400).json({ error: 'يرجى إدخال الاسم بالكامل.' });
      return;
    }
    if (!/^[0-9+\-\s]{8,20}$/.test(customerPhone)) {
      res.status(400).json({ error: 'يرجى إدخال رقم هاتف صحيح.' });
      return;
    }
    if (customerAddress.length < 5) {
      res.status(400).json({ error: 'يرجى إدخال عنوان التوصيل بالتفصيل.' });
      return;
    }
    if (rawItems.length === 0 || rawItems.length > 50) {
      res.status(400).json({ error: 'سلة المشتريات فارغة أو غير صالحة.' });
      return;
    }

    const orderItems: StoredOrderItem[] = [];
    let total = 0;

    for (const rawItem of rawItems) {
      if (!rawItem || typeof rawItem !== 'object') {
        res.status(400).json({ error: 'بيانات أحد المنتجات غير صالحة.' });
        return;
      }
      const itemObj = rawItem as Record<string, unknown>;
      const productId = sanitizeString(itemObj.productId, 120);
      const size: PerfumeSize = itemObj.size === '100' ? '100' : itemObj.size === '50' ? '50' : ('' as PerfumeSize);
      const quantity = sanitizeNonNegInt(itemObj.quantity, 99);

      if (!size || !quantity || quantity < 1) {
        res.status(400).json({ error: 'حجم أو كمية غير صالحة.' });
        return;
      }

      const product = store.products.find((p) => p.id === productId);
      if (!product) {
        res.status(400).json({ error: `المنتج غير موجود في الكتالوج الحالي.` });
        return;
      }
      if (!product.inStock) {
        res.status(400).json({ error: `العطر «${product.nameAr}» غير متوفر حاليًا.` });
        return;
      }
      const availableStock = size === '50' ? product.stock50 : product.stock100;
      if (availableStock < quantity) {
        res.status(400).json({
          error: `الكمية المتوفرة من «${product.nameAr}» (${size} مل) هي ${availableStock} فقط.`,
        });
        return;
      }

      const unitPrice = size === '50' ? product.price50 : product.price100;
      const lineTotal = unitPrice * quantity;
      total += lineTotal;

      orderItems.push({
        productId: product.id,
        nameAr: product.nameAr,
        categoryId: product.categoryId,
        size,
        unitPrice,
        quantity,
        lineTotal,
      });
    }

    // Deduct stock atomically after all validations pass
    const ts = nowIso();
    for (const item of orderItems) {
      const product = store.products.find((p) => p.id === item.productId);
      if (product) {
        if (item.size === '50') {
          product.stock50 = Math.max(0, product.stock50 - item.quantity);
        } else {
          product.stock100 = Math.max(0, product.stock100 - item.quantity);
        }
        product.inStock = product.stock50 > 0 || product.stock100 > 0;
        product.updatedAt = ts;
      }
    }

    const orderNumber = `EM-${store.nextOrderSeq}`;
    store.nextOrderSeq += 1;

    const newOrder: StoredOrder = {
      id: crypto.randomUUID(),
      orderNumber,
      customerName,
      customerPhone,
      customerAddress,
      notes,
      items: orderItems,
      total,
      status: 'new',
      createdAt: ts,
      updatedAt: ts,
    };

    store.orders.unshift(newOrder);
    saveStore(store);

    res.status(201).json({ order: newOrder });
  });

  // Public Store Visit Tracking (anonymous, non-PII, rate-limited)
  app.post('/api/analytics/visit', (req, res) => {
    const ipRaw = getClientIpRaw(req);
    if (isRateLimited(visitRateMap, ipRaw, VISIT_WINDOW_MS, VISIT_MAX_PER_WINDOW)) {
      res.status(429).json({ ok: false });
      return;
    }
    pushRateEvent(visitRateMap, ipRaw, VISIT_WINDOW_MS);

    const ua = String(req.headers['user-agent'] || '');
    if (/bot|crawler|spider|headless|slurp/i.test(ua)) {
      res.json({ ok: true, ignored: true });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const page = sanitizeVisitPage(body.page);
    if (page.startsWith('/admin')) {
      res.json({ ok: true, ignored: true });
      return;
    }

    const rawVisitorId = sanitizeString(body.visitorId, 80).replace(/[^a-zA-Z0-9_-]/g, '');
    const visitorHash = crypto
      .createHash('sha256')
      .update(rawVisitorId || `${ipRaw}:${ua.slice(0, 60)}`)
      .digest('hex')
      .slice(0, 16);

    const productIdRaw = sanitizeString(body.productId, 120);
    const matchedProduct = productIdRaw
      ? store.products.find((p) => p.id === productIdRaw)
      : undefined;

    const visit: StoredVisitEvent = {
      id: crypto.randomUUID(),
      visitorId: visitorHash,
      page,
      productId: matchedProduct?.id,
      productName: matchedProduct?.nameAr,
      source: sanitizeVisitSource(body.source),
      timestamp: nowIso(),
    };

    store.visits.push(visit);
    if (store.visits.length > MAX_VISITS_LOG) {
      store.visits = store.visits.slice(-MAX_VISITS_LOG);
    }
    saveStore(store);

    res.json({ ok: true });
  });

  // Admin Auth Status (NEVER leaks owner email or credential hashes)
  app.get('/api/admin/status', (_req, res) => {
    const envPassword = getEnvAdminPassword();
    const envEmail = getEnvAdminEmail();
    const envManaged = envPassword.length > 0;
    const configured = envManaged || Boolean(store.adminAuth);
    const ownerEmailConfigured = envManaged
      ? envEmail.length > 0
      : Boolean(store.adminAuth?.email);
    res.json({
      configured,
      needsSetup: !configured,
      envManaged,
      ownerEmailConfigured,
    });
  });

  // First-Run Admin Owner Account Claim (locked once claimed or when ADMIN_PASSWORD is set)
  app.post('/api/admin/setup', (req, res) => {
    if (getEnvAdminPassword().length > 0 || store.adminAuth) {
      res.status(403).json({ error: 'تم إعداد حساب مالك المتجر مسبقًا.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const email = normalizeEmail(body.email);
    const password = sanitizeString(body.password, 128);

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح لحساب المالك.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    store.adminAuth = { email, salt, hash, createdAt: nowIso() };
    recordLoginLog({
      req,
      email,
      status: 'success',
      reason: 'إعداد حساب المالك لأول مرة',
    });
    const token = issueSessionToken(email);
    store.auditLogs.unshift({
      id: crypto.randomUUID(),
      timestamp: nowIso(),
      actorEmail: email,
      action: 'إنشاء حساب المالك',
      target: 'لوحة الإدارة',
      details: 'تم تأمين لوحة الإدارة بنجاح وإغلاق التسجيل الأولي.',
    });
    saveStore(store);

    res.status(201).json({ token, email });
  });

  // Admin Login (Email + Password, rate limited, logged without plaintext passwords)
  app.post('/api/admin/login', (req, res) => {
    const ipRaw = getClientIpRaw(req);
    if (isRateLimited(failedLoginAttempts, ipRaw, LOGIN_WINDOW_MS, LOGIN_MAX_FAILED_PER_WINDOW)) {
      recordLoginLog({
        req,
        email: normalizeEmail((req.body as Record<string, unknown>)?.email),
        status: 'failed',
        reason: 'تم حظر المحاولات مؤقتًا لتكرار الفشل',
      });
      saveStore(store);
      res.status(429).json({
        error: 'تم تجاوز عدد محاولات الدخول المسموح بها. يرجى الانتظار 15 دقيقة والمحاولة مرة أخرى.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const email = normalizeEmail(body.email);
    const password = sanitizeString(body.password, 128);
    const envPassword = getEnvAdminPassword();
    const envEmail = getEnvAdminEmail();

    if (!envPassword && !store.adminAuth) {
      res.status(400).json({ error: 'يرجى إعداد حساب مالك المتجر أولًا من شاشة الإعداد.' });
      return;
    }

    if (!email || !isValidEmail(email) || !password) {
      pushRateEvent(failedLoginAttempts, ipRaw, LOGIN_WINDOW_MS);
      recordLoginLog({
        req,
        email: email || 'غير محدد',
        status: 'failed',
        reason: 'بيانات دخول ناقصة أو غير صالحة',
      });
      saveStore(store);
      res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
      return;
    }

    let valid = false;
    if (envPassword.length > 0) {
      const passwordOk = safeEqualStrings(password, envPassword);
      const emailOk = envEmail.length > 0 ? safeEqualStrings(email, envEmail) : true;
      valid = passwordOk && emailOk;
    } else if (store.adminAuth) {
      const passwordOk = verifyPasswordHash(password, store.adminAuth);
      const emailOk = store.adminAuth.email
        ? safeEqualStrings(email, store.adminAuth.email.toLowerCase())
        : true;
      valid = passwordOk && emailOk;
    }

    if (!valid) {
      pushRateEvent(failedLoginAttempts, ipRaw, LOGIN_WINDOW_MS);
      recordLoginLog({
        req,
        email,
        status: 'failed',
        reason: 'بيانات الدخول غير مطابقة',
      });
      saveStore(store);
      res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
      return;
    }

    clearFailedLogins(ipRaw);
    recordLoginLog({
      req,
      email,
      status: 'success',
      reason: 'تسجيل دخول ناجح',
    });
    saveStore(store);

    const token = issueSessionToken(email);
    res.json({ token, email });
  });

  // Admin Logout
  app.post('/api/admin/logout', requireAdmin, (req, res) => {
    recordAuditLog(req, 'تسجيل خروج', 'لوحة الإدارة', '');
    saveStore(store);
    const token = getBearerToken(req);
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  // Admin Session Check
  app.get('/api/admin/me', requireAdmin, (req, res) => {
    res.json({ authenticated: true, email: getSessionEmail(req) });
  });

  // Admin Real Analytics Endpoint (strictly computed from persisted visits, orders, loginLogs, auditLogs)
  app.get('/api/admin/analytics', requireAdmin, (req, res) => {
    const rawRange = sanitizeString(req.query.range, 16);
    const range: AnalyticsRange =
      rawRange === 'today' || rawRange === '7d' || rawRange === '30d' ? rawRange : '7d';

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const last7Start = startOfToday - 6 * 24 * 60 * 60 * 1000;
    const last30Start = startOfToday - 29 * 24 * 60 * 60 * 1000;
    const rangeStart = range === 'today' ? startOfToday : range === '7d' ? last7Start : last30Start;

    const allVisits = store.visits || [];
    const uniqueAllSet = new Set<string>();
    let todayVisits = 0;
    let last7Visits = 0;
    let last30Visits = 0;

    const rangeVisits: StoredVisitEvent[] = [];
    const uniqueRangeSet = new Set<string>();
    const pageCounts = new Map<string, number>();
    const productViewCounts = new Map<string, { nameAr: string; views: number }>();
    const sourceCounts = new Map<string, number>();

    for (const v of allVisits) {
      const ts = new Date(v.timestamp).getTime();
      if (!Number.isFinite(ts)) continue;
      uniqueAllSet.add(v.visitorId);
      if (ts >= startOfToday) todayVisits += 1;
      if (ts >= last7Start) last7Visits += 1;
      if (ts >= last30Start) last30Visits += 1;

      if (ts >= rangeStart) {
        rangeVisits.push(v);
        uniqueRangeSet.add(v.visitorId);
        pageCounts.set(v.page, (pageCounts.get(v.page) || 0) + 1);
        sourceCounts.set(v.source || 'مباشر', (sourceCounts.get(v.source || 'مباشر') || 0) + 1);
        if (v.productId) {
          const live = store.products.find((p) => p.id === v.productId);
          const nameAr = live?.nameAr || v.productName || v.productId;
          const cur = productViewCounts.get(v.productId) || { nameAr, views: 0 };
          cur.views += 1;
          productViewCounts.set(v.productId, cur);
        }
      }
    }

    // Build time series buckets (hourly for 'today', daily for '7d'/'30d')
    const visitBuckets = new Map<string, { label: string; visits: number; unique: Set<string> }>();
    const salesBuckets = new Map<string, { label: string; sales: number; orders: number }>();

    if (range === 'today') {
      for (let h = 0; h <= now.getHours(); h += 1) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h);
        const key = hourKeyLocal(d);
        const label = `${String(h).padStart(2, '0')}:00`;
        visitBuckets.set(key, { label, visits: 0, unique: new Set() });
        salesBuckets.set(key, { label, sales: 0, orders: 0 });
      }
    } else {
      const days = range === '7d' ? 7 : 30;
      for (let i = days - 1; i >= 0; i -= 1) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const key = dateKeyLocal(d);
        const label = formatArabicDayLabel(d);
        visitBuckets.set(key, { label, visits: 0, unique: new Set() });
        salesBuckets.set(key, { label, sales: 0, orders: 0 });
      }
    }

    for (const v of rangeVisits) {
      const d = new Date(v.timestamp);
      const key = range === 'today' ? hourKeyLocal(d) : dateKeyLocal(d);
      const bucket = visitBuckets.get(key);
      if (bucket) {
        bucket.visits += 1;
        bucket.unique.add(v.visitorId);
      }
    }

    // Real sales aggregation from store.orders
    let totalSales = 0;
    let deliveredSales = 0;
    let inRangeSales = 0;
    let inRangeOrders = 0;
    const byStatus = { new: 0, preparing: 0, completed: 0, cancelled: 0 };
    const topSellingMap = new Map<string, { nameAr: string; quantity: number; revenue: number }>();

    for (const order of store.orders) {
      const orderTs = new Date(order.createdAt).getTime();
      if (order.status === 'new') byStatus.new += 1;
      else if (order.status === 'confirmed' || order.status === 'shipped') byStatus.preparing += 1;
      else if (order.status === 'delivered') byStatus.completed += 1;
      else if (order.status === 'cancelled') byStatus.cancelled += 1;

      if (order.status !== 'cancelled') {
        totalSales += order.total;
        if (order.status === 'delivered') {
          deliveredSales += order.total;
        }
        for (const item of order.items) {
          const cur = topSellingMap.get(item.productId) || {
            nameAr: item.nameAr,
            quantity: 0,
            revenue: 0,
          };
          cur.quantity += item.quantity;
          cur.revenue += item.lineTotal;
          topSellingMap.set(item.productId, cur);
        }
      }

      if (Number.isFinite(orderTs) && orderTs >= rangeStart) {
        inRangeOrders += 1;
        if (order.status !== 'cancelled') {
          inRangeSales += order.total;
        }
        const d = new Date(orderTs);
        const key = range === 'today' ? hourKeyLocal(d) : dateKeyLocal(d);
        const bucket = salesBuckets.get(key);
        if (bucket) {
          bucket.orders += 1;
          if (order.status !== 'cancelled') {
            bucket.sales += order.total;
          }
        }
      }
    }

    const loginLogs = store.loginLogs || [];
    const successfulLogins = loginLogs.filter((l) => l.status === 'success').length;
    const failedLogins = loginLogs.filter((l) => l.status === 'failed').length;
    const ownerAccountsCount = getEnvAdminPassword().length > 0 || Boolean(store.adminAuth) ? 1 : 0;

    res.json({
      range,
      generatedAt: nowIso(),
      visits: {
        totalAllTime: allVisits.length,
        uniqueAllTime: uniqueAllSet.size,
        today: todayVisits,
        last7Days: last7Visits,
        last30Days: last30Visits,
        inRange: rangeVisits.length,
        uniqueInRange: uniqueRangeSet.size,
        series: Array.from(visitBuckets.entries()).map(([key, b]) => ({
          key,
          label: b.label,
          visits: b.visits,
          uniqueVisitors: b.unique.size,
        })),
        topPages: Array.from(pageCounts.entries())
          .map(([page, views]) => ({ page, views }))
          .sort((a, b) => b.views - a.views)
          .slice(0, 8),
        topProducts: Array.from(productViewCounts.entries())
          .map(([productId, data]) => ({ productId, nameAr: data.nameAr, views: data.views }))
          .sort((a, b) => b.views - a.views)
          .slice(0, 8),
        sources: Array.from(sourceCounts.entries())
          .map(([source, visits]) => ({ source, visits }))
          .sort((a, b) => b.visits - a.visits)
          .slice(0, 8),
      },
      sales: {
        totalSales,
        deliveredSales,
        orderCount: store.orders.length,
        inRangeSales,
        inRangeOrders,
        byStatus,
        series: Array.from(salesBuckets.entries()).map(([key, b]) => ({
          key,
          label: b.label,
          sales: b.sales,
          orders: b.orders,
        })),
        topProducts: Array.from(topSellingMap.entries())
          .map(([productId, data]) => ({
            productId,
            nameAr: data.nameAr,
            quantity: data.quantity,
            revenue: data.revenue,
          }))
          .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
          .slice(0, 8),
        recentOrders: store.orders.slice(0, 20),
      },
      security: {
        ownerAccountsCount,
        totalLoginAttempts: loginLogs.length,
        successfulLogins,
        failedLogins,
        loginLogs: loginLogs.slice(0, 100),
        auditLogs: (store.auditLogs || []).slice(0, 100),
      },
    });
  });

  // Admin Image Upload
  app.post('/api/uploads', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const mimeType = sanitizeString(body.mimeType, 40).toLowerCase();
    const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';

    const ext = ALLOWED_UPLOAD_MIME[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'نوع الصورة غير مدعوم. المسموح: PNG, JPG, WebP.' });
      return;
    }

    const cleanedBase64 = dataBase64.replace(/^data:image\/[a-z+]+;base64,/i, '');
    if (!cleanedBase64 || cleanedBase64.length > 5_600_000) {
      res.status(400).json({ error: 'حجم الصورة يتجاوز الحد المسموح (4 ميجابايت).' });
      return;
    }

    let buf: Buffer;
    try {
      buf = Buffer.from(cleanedBase64, 'base64');
    } catch {
      res.status(400).json({ error: 'تعذر قراءة بيانات الصورة.' });
      return;
    }

    if (buf.length === 0 || buf.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'حجم الصورة غير صالح (الحد الأقصى 4 ميجابايت).' });
      return;
    }

    if (!matchesImageMagicBytes(buf, mimeType)) {
      res.status(400).json({ error: 'محتوى الملف لا يطابق نوع الصورة المحدد.' });
      return;
    }

    const filename = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'مسار غير صالح.' });
      return;
    }

    ensureDirectories();
    fs.writeFileSync(targetPath, buf);
    res.status(201).json({ url: `/api/uploads/${filename}` });
  });

  // Admin Products CRUD
  app.post('/api/products', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const nameAr = sanitizeString(body.nameAr, 100);
    const nameEn = sanitizeString(body.nameEn, 100);
    const categoryId = sanitizeString(body.categoryId, 80);
    const price50 = sanitizePositiveNumber(body.price50, 1, 500_000);
    const price100 = sanitizePositiveNumber(body.price100, 1, 500_000);
    const stock50 = sanitizeNonNegInt(body.stock50 ?? 20) ?? 0;
    const stock100 = sanitizeNonNegInt(body.stock100 ?? 20) ?? 0;
    const description = sanitizeString(body.description, 1000);

    if (!nameAr) {
      res.status(400).json({ error: 'اسم العطر بالعربية مطلوب.' });
      return;
    }
    if (!store.categories.some((c) => c.id === categoryId)) {
      res.status(400).json({ error: 'القسم المحدد غير موجود.' });
      return;
    }
    if (price50 === null || price100 === null) {
      res.status(400).json({ error: 'يرجى إدخال سعرين صحيحين لحجم 50 مل و100 مل.' });
      return;
    }

    const baseSlug = sanitizeSlug(nameEn || nameAr);
    let uniqueId = baseSlug;
    let counter = 2;
    while (store.products.some((p) => p.id === uniqueId)) {
      uniqueId = `${baseSlug}-${counter}`;
      counter += 1;
    }

    const ts = nowIso();
    const maxSort = store.products.reduce((max, p) => Math.max(max, p.sortOrder), 0);
    const imageUrl =
      categoryId === 'simulated'
        ? sanitizeImageUrl(body.imageUrl, 'simulated') || BOTTLE_PNG_PATH
        : sanitizeImageUrl(body.imageUrl, 'originals');

    const newProduct: StoredProduct = {
      id: uniqueId,
      slug: uniqueId,
      nameAr,
      nameEn,
      categoryId,
      price50,
      price100,
      description,
      imageUrl,
      stock50,
      stock100,
      inStock: body.inStock !== false && (stock50 > 0 || stock100 > 0),
      featured: Boolean(body.featured),
      sortOrder: maxSort + 1,
      createdAt: ts,
      updatedAt: ts,
    };

    store.products.push(newProduct);
    recordAuditLog(req, 'إضافة منتج', newProduct.nameAr, `50مل: ${newProduct.price50} / 100مل: ${newProduct.price100}`);
    saveStore(store);
    res.status(201).json({ product: newProduct });
  });

  app.put('/api/products/:id', requireAdmin, (req, res) => {
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'المنتج غير موجود.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    if (body.nameAr !== undefined) {
      const nameAr = sanitizeString(body.nameAr, 100);
      if (!nameAr) {
        res.status(400).json({ error: 'اسم العطر بالعربية لا يمكن أن يكون فارغًا.' });
        return;
      }
      product.nameAr = nameAr;
    }
    if (body.nameEn !== undefined) {
      product.nameEn = sanitizeString(body.nameEn, 100);
    }
    if (body.categoryId !== undefined) {
      const categoryId = sanitizeString(body.categoryId, 80);
      if (!store.categories.some((c) => c.id === categoryId)) {
        res.status(400).json({ error: 'القسم المحدد غير موجود.' });
        return;
      }
      product.categoryId = categoryId;
    }
    if (body.price50 !== undefined) {
      const price50 = sanitizePositiveNumber(body.price50, 1, 500_000);
      if (price50 === null) {
        res.status(400).json({ error: 'سعر حجم 50 مل غير صالح.' });
        return;
      }
      product.price50 = price50;
    }
    if (body.price100 !== undefined) {
      const price100 = sanitizePositiveNumber(body.price100, 1, 500_000);
      if (price100 === null) {
        res.status(400).json({ error: 'سعر حجم 100 مل غير صالح.' });
        return;
      }
      product.price100 = price100;
    }
    if (body.stock50 !== undefined) {
      const stock50 = sanitizeNonNegInt(body.stock50);
      if (stock50 === null) {
        res.status(400).json({ error: 'مخزون 50 مل غير صالح.' });
        return;
      }
      product.stock50 = stock50;
    }
    if (body.stock100 !== undefined) {
      const stock100 = sanitizeNonNegInt(body.stock100);
      if (stock100 === null) {
        res.status(400).json({ error: 'مخزون 100 مل غير صالح.' });
        return;
      }
      product.stock100 = stock100;
    }
    if (body.description !== undefined) {
      product.description = sanitizeString(body.description, 1000);
    }
    if (body.imageUrl !== undefined) {
      product.imageUrl = sanitizeImageUrl(body.imageUrl, product.categoryId);
    }
    if (body.featured !== undefined) {
      product.featured = Boolean(body.featured);
    }
    if (body.inStock !== undefined) {
      product.inStock = Boolean(body.inStock);
    }
    if (body.sortOrder !== undefined) {
      const sortOrder = sanitizeNonNegInt(body.sortOrder, 10_000);
      if (sortOrder !== null) product.sortOrder = sortOrder;
    }

    product.updatedAt = nowIso();
    recordAuditLog(req, 'تعديل منتج', product.nameAr, `50مل: ${product.price50} / 100مل: ${product.price100}`);
    saveStore(store);
    res.json({ product });
  });

  app.delete('/api/products/:id', requireAdmin, (req, res) => {
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'المنتج غير موجود.' });
      return;
    }
    const [removed] = store.products.splice(idx, 1);
    recordAuditLog(req, 'حذف منتج', removed?.nameAr || req.params.id, '');
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin Products Import / Export
  app.get('/api/products/export', requireAdmin, (req, res) => {
    recordAuditLog(req, 'تصدير بيانات', 'كتالوج المنتجات (JSON)', `${store.products.length} منتج`);
    saveStore(store);
    res.json({
      exportedAt: nowIso(),
      categories: getSafePublicCategories(),
      products: getSafePublicProducts(),
    });
  });

  app.post('/api/products/import', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const rawProducts = Array.isArray(body.products) ? body.products : [];
    const mode = body.mode === 'replace' ? 'replace' : 'merge';

    if (rawProducts.length === 0 || rawProducts.length > 200) {
      res.status(400).json({ error: 'ملف الاستيراد يجب أن يحتوي على منتج واحد على الأقل (حد أقصى 200).' });
      return;
    }

    const ts = nowIso();
    const validProducts: StoredProduct[] = [];
    for (let i = 0; i < rawProducts.length; i += 1) {
      const raw = rawProducts[i];
      if (!raw || typeof raw !== 'object') continue;
      const obj = raw as Record<string, unknown>;
      const nameAr = sanitizeString(obj.nameAr, 100);
      const categoryId = sanitizeString(obj.categoryId, 80);
      const price50 = sanitizePositiveNumber(obj.price50, 1, 500_000);
      const price100 = sanitizePositiveNumber(obj.price100, 1, 500_000);

      if (!nameAr || price50 === null || price100 === null) continue;
      const resolvedCategory = store.categories.some((c) => c.id === categoryId) ? categoryId : 'simulated';
      const id = sanitizeSlug(sanitizeString(obj.id, 80) || sanitizeString(obj.nameEn, 80) || nameAr);

      validProducts.push({
        id,
        slug: id,
        nameAr,
        nameEn: sanitizeString(obj.nameEn, 100),
        categoryId: resolvedCategory,
        price50,
        price100,
        description: sanitizeString(obj.description, 1000),
        imageUrl: sanitizeImageUrl(obj.imageUrl, resolvedCategory),
        stock50: sanitizeNonNegInt(obj.stock50 ?? 25) ?? 25,
        stock100: sanitizeNonNegInt(obj.stock100 ?? 25) ?? 25,
        inStock: obj.inStock !== false,
        featured: Boolean(obj.featured),
        sortOrder: i + 1,
        createdAt: ts,
        updatedAt: ts,
      });
    }

    if (validProducts.length === 0) {
      res.status(400).json({ error: 'لم يتم العثور على منتجات صالحة داخل الملف.' });
      return;
    }

    if (mode === 'replace') {
      store.products = validProducts;
    } else {
      for (const incoming of validProducts) {
        const existingIdx = store.products.findIndex((p) => p.id === incoming.id);
        if (existingIdx >= 0) {
          store.products[existingIdx] = {
            ...incoming,
            createdAt: store.products[existingIdx].createdAt,
            updatedAt: ts,
          };
        } else {
          store.products.push(incoming);
        }
      }
    }

    recordAuditLog(req, 'استيراد بيانات', `وضع ${mode === 'replace' ? 'الاستبدال' : 'الدمج'}`, `${validProducts.length} منتج`);
    saveStore(store);
    res.json({ imported: validProducts.length, products: getSafePublicProducts() });
  });

  // Admin Categories CRUD
  app.post('/api/categories', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const nameAr = sanitizeString(body.nameAr, 80);
    const nameEn = sanitizeString(body.nameEn, 80);
    const description = sanitizeString(body.description, 300);

    if (!nameAr) {
      res.status(400).json({ error: 'اسم القسم بالعربية مطلوب.' });
      return;
    }

    const baseId = sanitizeSlug(nameEn || nameAr);
    let uniqueId = baseId;
    let counter = 2;
    while (store.categories.some((c) => c.id === uniqueId)) {
      uniqueId = `${baseId}-${counter}`;
      counter += 1;
    }

    const maxSort = store.categories.reduce((max, c) => Math.max(max, c.sortOrder), 0);
    const category: StoredCategory = {
      id: uniqueId,
      slug: uniqueId,
      nameAr,
      nameEn,
      description,
      isSystem: false,
      sortOrder: maxSort + 1,
    };

    store.categories.push(category);
    recordAuditLog(req, 'إضافة قسم', category.nameAr, '');
    saveStore(store);
    res.status(201).json({ category });
  });

  app.put('/api/categories/:id', requireAdmin, (req, res) => {
    const category = store.categories.find((c) => c.id === req.params.id);
    if (!category) {
      res.status(404).json({ error: 'القسم غير موجود.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    if (body.nameAr !== undefined) {
      const nameAr = sanitizeString(body.nameAr, 80);
      if (!nameAr) {
        res.status(400).json({ error: 'اسم القسم لا يمكن أن يكون فارغًا.' });
        return;
      }
      category.nameAr = nameAr;
    }
    if (body.nameEn !== undefined) category.nameEn = sanitizeString(body.nameEn, 80);
    if (body.description !== undefined) category.description = sanitizeString(body.description, 300);
    recordAuditLog(req, 'تعديل قسم', category.nameAr, '');
    saveStore(store);
    res.json({ category });
  });

  app.delete('/api/categories/:id', requireAdmin, (req, res) => {
    const category = store.categories.find((c) => c.id === req.params.id);
    if (!category) {
      res.status(404).json({ error: 'القسم غير موجود.' });
      return;
    }
    if (category.isSystem) {
      res.status(400).json({ error: 'لا يمكن حذف الأقسام الأساسية للمتجر.' });
      return;
    }
    const hasProducts = store.products.some((p) => p.categoryId === category.id);
    if (hasProducts) {
      res.status(400).json({ error: 'لا يمكن حذف قسم يحتوي على منتجات. انقل المنتجات أو احذفها أولًا.' });
      return;
    }
    store.categories = store.categories.filter((c) => c.id !== category.id);
    recordAuditLog(req, 'حذف قسم', category.nameAr, '');
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin Orders Management (PII protected behind requireAdmin)
  app.get('/api/orders', requireAdmin, (_req, res) => {
    res.json({ orders: store.orders });
  });

  app.patch('/api/orders/:id', requireAdmin, (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'الطلب غير موجود.' });
      return;
    }
    const status = sanitizeString((req.body as Record<string, unknown>)?.status, 30) as OrderStatus;
    if (!ALLOWED_ORDER_STATUSES.has(status)) {
      res.status(400).json({ error: 'حالة الطلب غير صالحة.' });
      return;
    }
    const prevStatus = order.status;
    order.status = status;
    order.updatedAt = nowIso();
    recordAuditLog(req, 'تحديث حالة طلب', order.orderNumber, `${prevStatus} ← ${status}`);
    saveStore(store);
    res.json({ order });
  });

  app.delete('/api/orders/:id', requireAdmin, (req, res) => {
    const idx = store.orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'الطلب غير موجود.' });
      return;
    }
    const [removedOrder] = store.orders.splice(idx, 1);
    recordAuditLog(req, 'حذف طلب', removedOrder?.orderNumber || req.params.id, '');
    saveStore(store);
    res.json({ ok: true });
  });

  // Fallback for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'المسار غير موجود.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EBN MASR PERFUMES server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
