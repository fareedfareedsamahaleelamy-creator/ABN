export type PerfumeSize = '50' | '100';

export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface Category {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  description: string;
  isSystem: boolean;
  sortOrder: number;
}

export interface Product {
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

export interface CartItem {
  productId: string;
  slug: string;
  nameAr: string;
  categoryId: string;
  imageUrl: string;
  size: PerfumeSize;
  unitPrice: number;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  nameAr: string;
  categoryId: string;
  size: PerfumeSize;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  notes: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StoreContact {
  brandAr: string;
  brandEn: string;
  phone: string;
  facebookUrl: string;
  tiktokUrl: string;
  address: string;
}

export interface AdminStatus {
  configured: boolean;
  needsSetup: boolean;
  envManaged: boolean;
  ownerEmailConfigured?: boolean;
}

export type AnalyticsRange = 'today' | '7d' | '30d';

export interface VisitSeriesPoint {
  label: string;
  key: string;
  visits: number;
  uniqueVisitors: number;
}

export interface SalesSeriesPoint {
  label: string;
  key: string;
  sales: number;
  orders: number;
}

export interface TopPageEntry {
  page: string;
  views: number;
}

export interface TopProductViewEntry {
  productId: string;
  nameAr: string;
  views: number;
}

export interface TrafficSourceEntry {
  source: string;
  visits: number;
}

export interface TopSellingProductEntry {
  productId: string;
  nameAr: string;
  quantity: number;
  revenue: number;
}

export interface LoginLogEntry {
  id: string;
  timestamp: string;
  email: string;
  status: 'success' | 'failed';
  reason: string;
  ipMasked: string;
  userAgentShort: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorEmail: string;
  action: string;
  target: string;
  details: string;
}

export interface AdminAnalyticsResponse {
  range: AnalyticsRange;
  generatedAt: string;
  visits: {
    totalAllTime: number;
    uniqueAllTime: number;
    today: number;
    last7Days: number;
    last30Days: number;
    inRange: number;
    uniqueInRange: number;
    series: VisitSeriesPoint[];
    topPages: TopPageEntry[];
    topProducts: TopProductViewEntry[];
    sources: TrafficSourceEntry[];
  };
  sales: {
    totalSales: number;
    deliveredSales: number;
    orderCount: number;
    inRangeSales: number;
    inRangeOrders: number;
    byStatus: {
      new: number;
      preparing: number;
      completed: number;
      cancelled: number;
    };
    series: SalesSeriesPoint[];
    topProducts: TopSellingProductEntry[];
    recentOrders: Order[];
  };
  security: {
    ownerAccountsCount: number;
    totalLoginAttempts: number;
    successfulLogins: number;
    failedLogins: number;
    loginLogs: LoginLogEntry[];
    auditLogs: AuditLogEntry[];
  };
}

export const STORE_CONTACT: StoreContact = {
  brandAr: 'عطور ابن مصر',
  brandEn: 'EBN MASR PERFUMES',
  phone: '01111141951',
  facebookUrl: 'https://www.facebook.com/mstfy.zmy.hmad.mar?locale=ar_AR',
  tiktokUrl: 'https://www.tiktok.com/@mostafaazmi26?lang=ar',
  address: 'محافظة الفيوم، مركز أبشواي، قرية أبوكساه، منطقة الممر.',
};

export const STORE_ASSETS = {
  bottlePng: '/assets/aistudio/image_97a7f8a2.png',
  brandBottle: '/assets/aistudio/image_97a7f8a2.png',
  heroBackdrop: '/src/assets/images/hero_luxury_backdrop_1798502016328.jpg',
  originalsBanner: '/src/assets/images/originals_atelier_banner_1798502015771.jpg',
} as const;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'طلب جديد',
  confirmed: 'مؤكد',
  shipped: 'قيد الشحن',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
};

export function isSafeMediaUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('/assets/aistudio/') ||
    trimmed.startsWith('/src/assets/images/') ||
    trimmed.startsWith('/api/uploads/')
  ) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const base = String((import.meta as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  return base ? `${base}${normalized}` : normalized;
}

export function resolveAssetUrl(url: string): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/api/uploads/')) {
    return apiUrl(trimmed);
  }
  if (trimmed.startsWith('/')) {
    const base = String((import.meta as { env?: Record<string, string> }).env?.BASE_URL || '/');
    const prefix = base.endsWith('/') ? base.slice(0, -1) : base;
    return `${prefix}${trimmed}`;
  }
  return trimmed;
}

export function copyTextToClipboard(text: string): void {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
  } catch {
    // Clipboard unavailable; navigation to TikTok still proceeds
  }
}

export function buildProductOrderMessage(
  nameAr: string,
  size: PerfumeSize,
  quantity: number,
  unitPrice: number
): string {
  const total = unitPrice * quantity;
  return [
    'مرحبًا عطور ابن مصر، أرغب في طلب العطر التالي:',
    `اسم العطر: ${nameAr}`,
    `الحجم: ${size} مل`,
    `الكمية: ${quantity}`,
    `سعر العبوة: ${unitPrice} جنيه`,
    `الإجمالي: ${total} جنيه`,
  ].join('\n');
}

export function buildOrderMessage(params: {
  orderNumber?: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  notes?: string;
  items: Array<{ nameAr: string; size: PerfumeSize; quantity: number; unitPrice: number }>;
  total: number;
}): string {
  const lines: string[] = ['مرحبًا عطور ابن مصر، أرغب في تأكيد الطلب التالي:'];
  if (params.orderNumber) {
    lines.push(`رقم الطلب: ${params.orderNumber}`);
  }
  lines.push('---');
  params.items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.nameAr} (${item.size} مل) × ${item.quantity} = ${item.unitPrice * item.quantity} جنيه`
    );
  });
  lines.push('---');
  lines.push(`الإجمالي: ${params.total} جنيه`);
  if (params.customerName) lines.push(`الاسم: ${params.customerName}`);
  if (params.customerPhone) lines.push(`رقم الهاتف: ${params.customerPhone}`);
  if (params.customerAddress) lines.push(`العنوان: ${params.customerAddress}`);
  if (params.notes) lines.push(`ملاحظات: ${params.notes}`);
  return lines.join('\n');
}
