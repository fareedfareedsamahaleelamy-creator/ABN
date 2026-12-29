import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Download,
  FolderPlus,
  ImagePlus,
  Lock,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AdminAnalyticsResponse,
  AdminStatus,
  AnalyticsRange,
  Category,
  Order,
  OrderStatus,
  Product,
} from '../types';
import {
  ORDER_STATUS_LABELS,
  STORE_ASSETS,
  STORE_CONTACT,
  apiUrl,
  buildOrderMessage,
  copyTextToClipboard,
  isSafeMediaUrl,
  resolveAssetUrl,
} from '../types';
import { TikTokIcon } from './TikTokButton';
import { AdminOverviewSection, AdminSecurityLogsSection } from './AdminAnalyticsView';

interface AdminDashboardProps {
  categories: Category[];
  products: Product[];
  onExitToStore: () => void;
  onRefreshStore: () => Promise<void>;
}

type AdminTab = 'overview' | 'orders' | 'security' | 'products' | 'categories' | 'io';

interface ProductFormState {
  id: string | null;
  nameAr: string;
  nameEn: string;
  categoryId: string;
  price50: string;
  price100: string;
  stock50: string;
  stock100: string;
  description: string;
  imageUrl: string;
  inStock: boolean;
  featured: boolean;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  id: null,
  nameAr: '',
  nameEn: '',
  categoryId: 'originals',
  price50: '',
  price100: '',
  stock50: '10',
  stock100: '10',
  description: '',
  imageUrl: '',
  inStock: true,
  featured: false,
};

function formatDateTimeAr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminDashboard({
  categories,
  products,
  onExitToStore,
  onRefreshStore,
}: AdminDashboardProps) {
  // Keep admin token strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [ownerEmailDisplay, setOwnerEmailDisplay] = useState('');
  const [adminStatus, setAdminStatus] = useState<AdminStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [staticHostMode, setStaticHostMode] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [range, setRange] = useState<AnalyticsRange>('7d');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Product editor
  const [editingProduct, setEditingProduct] = useState<ProductFormState | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [productFilterCat, setProductFilterCat] = useState<string>('all');

  // Category editor
  const [catNameAr, setCatNameAr] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Import/Export
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importing, setImporting] = useState(false);

  const showToast = useCallback((type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const authHeaders = useCallback(
    (): Record<string, string> => ({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token]
  );

  const fetchAdminStatus = useCallback(async () => {
    setLoadingStatus(true);
    setAuthError('');
    try {
      const res = await fetch(apiUrl('/api/admin/status'));
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        setStaticHostMode(true);
        setAdminStatus(null);
        return;
      }
      const data = (await res.json()) as AdminStatus;
      setStaticHostMode(false);
      setAdminStatus(data);
    } catch {
      setStaticHostMode(true);
      setAdminStatus(null);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  const fetchAnalytics = useCallback(
    async (selectedRange: AnalyticsRange = range) => {
      if (!token) return;
      setLoadingAnalytics(true);
      try {
        const res = await fetch(
          apiUrl(`/api/admin/analytics?range=${encodeURIComponent(selectedRange)}`),
          { headers: authHeaders() }
        );
        if (res.status === 401) {
          setToken(null);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as AdminAnalyticsResponse;
          setAnalytics(data);
        } else {
          showToast('err', 'تعذر تحميل الإحصائيات.');
        }
      } catch {
        showToast('err', 'تعذر الاتصال بالخادم لجلب الإحصائيات.');
      } finally {
        setLoadingAnalytics(false);
      }
    },
    [token, range, authHeaders, showToast]
  );

  const fetchOrders = useCallback(async () => {
    if (!token) return;
    setLoadingOrders(true);
    try {
      const res = await fetch(apiUrl('/api/orders'), { headers: authHeaders() });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { orders?: Order[] };
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      }
    } catch {
      showToast('err', 'تعذر تحميل الطلبات.');
    } finally {
      setLoadingOrders(false);
    }
  }, [token, authHeaders, showToast]);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([
      onRefreshStore(),
      fetchAnalytics(range),
      fetchOrders(),
    ]);
    showToast('ok', 'تم تحديث جميع البيانات بنجاح.');
  }, [onRefreshStore, fetchAnalytics, fetchOrders, range, showToast]);

  useEffect(() => {
    void fetchAdminStatus();
  }, [fetchAdminStatus]);

  useEffect(() => {
    if (token) {
      void fetchAnalytics(range);
    }
  }, [token, range, fetchAnalytics]);

  useEffect(() => {
    if (token && tab === 'orders') {
      void fetchOrders();
    }
  }, [token, tab, fetchOrders]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const cleanedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanedEmail)) {
      setAuthError('يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }
    if (password.length < 8) {
      setAuthError('يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('كلمتا المرور غير متطابقتين.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch(apiUrl('/api/admin/setup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanedEmail, password }),
      });
      const data = (await res.json()) as { token?: string; email?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'تعذر إنشاء حساب المالك.');
        return;
      }
      setToken(data.token);
      setOwnerEmailDisplay(data.email || cleanedEmail);
      setPassword('');
      setConfirmPassword('');
      setAdminStatus({
        configured: true,
        needsSetup: false,
        envManaged: false,
        ownerEmailConfigured: true,
      });
      showToast('ok', 'تم إنشاء حساب مالك المتجر وتأمين لوحة الإدارة بنجاح.');
    } catch {
      setAuthError('تعذر الاتصال بالخادم.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail || !password) {
      setAuthError('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch(apiUrl('/api/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanedEmail, password }),
      });
      const data = (await res.json()) as { token?: string; email?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'البريد الإلكتروني أو كلمة المرور غير صحيحة.');
        return;
      }
      setToken(data.token);
      setOwnerEmailDisplay(data.email || cleanedEmail);
      setPassword('');
      showToast('ok', 'تم تسجيل الدخول إلى لوحة الإدارة بنجاح.');
    } catch {
      setAuthError('تعذر الاتصال بالخادم.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (token) {
        await fetch(apiUrl('/api/admin/logout'), { method: 'POST', headers: authHeaders() });
      }
    } finally {
      setToken(null);
      setOwnerEmailDisplay('');
      setAnalytics(null);
      setOrders([]);
      setEditingProduct(null);
      setTab('overview');
    }
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct({
      id: product.id,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      categoryId: product.categoryId,
      price50: String(product.price50),
      price100: String(product.price100),
      stock50: String(product.stock50),
      stock100: String(product.stock100),
      description: product.description,
      imageUrl: product.imageUrl,
      inStock: product.inStock,
      featured: product.featured,
    });
  };

  const handleUploadImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    e.target.value = '';

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('err', 'يرجى اختيار صورة بصيغة PNG أو JPG أو WebP.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast('err', 'الحد الأقصى لحجم الصورة هو 4 ميجابايت.');
      return;
    }

    setUploadingImage(true);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(file);
      });

      const res = await fetch(apiUrl('/api/uploads'), {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64,
        }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        showToast('err', data.error || 'تعذر رفع الصورة.');
        return;
      }
      setEditingProduct((prev) => (prev ? { ...prev, imageUrl: data.url! } : prev));
      showToast('ok', 'تم رفع الصورة وحفظها بنجاح.');
    } catch {
      showToast('err', 'حدث خطأ أثناء رفع الصورة.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingProduct(true);
    try {
      const payload = {
        nameAr: editingProduct.nameAr.trim(),
        nameEn: editingProduct.nameEn.trim(),
        categoryId: editingProduct.categoryId,
        price50: Number(editingProduct.price50),
        price100: Number(editingProduct.price100),
        stock50: Number(editingProduct.stock50),
        stock100: Number(editingProduct.stock100),
        description: editingProduct.description.trim(),
        imageUrl:
          editingProduct.categoryId === 'simulated'
            ? editingProduct.imageUrl.trim() || STORE_ASSETS.bottlePng
            : editingProduct.imageUrl.trim(),
        inStock: editingProduct.inStock,
        featured: editingProduct.featured,
      };

      const url = apiUrl(
        editingProduct.id
          ? `/api/products/${encodeURIComponent(editingProduct.id)}`
          : '/api/products'
      );
      const method = editingProduct.id ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast('err', data.error || 'تعذر حفظ المنتج.');
        return;
      }
      await Promise.all([onRefreshStore(), fetchAnalytics(range)]);
      setEditingProduct(null);
      showToast('ok', editingProduct.id ? 'تم تحديث المنتج بنجاح.' : 'تمت إضافة المنتج بنجاح.');
    } catch {
      showToast('err', 'تعذر الاتصال بالخادم.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    const res = await fetch(apiUrl(`/api/products/${encodeURIComponent(product.id)}`), {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.status === 401) {
      setToken(null);
      return;
    }
    if (res.ok) {
      await Promise.all([onRefreshStore(), fetchAnalytics(range)]);
      showToast('ok', `تم حذف «${product.nameAr}».`);
    } else {
      const data = (await res.json()) as { error?: string };
      showToast('err', data.error || 'تعذر حذف المنتج.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await fetch(apiUrl(`/api/orders/${encodeURIComponent(orderId)}`), {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status }),
    });
    if (res.status === 401) {
      setToken(null);
      return;
    }
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      void fetchAnalytics(range);
      showToast('ok', 'تم تحديث حالة الطلب.');
    } else {
      showToast('err', 'تعذر تحديث حالة الطلب.');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    const res = await fetch(apiUrl(`/api/orders/${encodeURIComponent(orderId)}`), {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.status === 401) {
      setToken(null);
      return;
    }
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      void fetchAnalytics(range);
      showToast('ok', 'تم حذف الطلب.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNameAr.trim()) return;
    setSavingCat(true);
    try {
      const res = await fetch(apiUrl('/api/categories'), {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          nameAr: catNameAr.trim(),
          nameEn: catNameEn.trim(),
          description: catDesc.trim(),
        }),
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast('err', data.error || 'تعذر إضافة القسم.');
        return;
      }
      setCatNameAr('');
      setCatNameEn('');
      setCatDesc('');
      await Promise.all([onRefreshStore(), fetchAnalytics(range)]);
      showToast('ok', 'تمت إضافة القسم بنجاح.');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    const res = await fetch(apiUrl(`/api/categories/${encodeURIComponent(cat.id)}`), {
      method: 'DELETE',
      headers: authHeaders(),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast('err', data.error || 'تعذر حذف القسم.');
      return;
    }
    await Promise.all([onRefreshStore(), fetchAnalytics(range)]);
    showToast('ok', `تم حذف قسم «${cat.nameAr}».`);
  };

  const handleExportJson = async () => {
    const res = await fetch(apiUrl('/api/products/export'), { headers: authHeaders() });
    if (!res.ok) {
      showToast('err', 'تعذر تصدير البيانات.');
      return;
    }
    const json = await res.text();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ebn-masr-catalog-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    void fetchAnalytics(range);
    showToast('ok', 'تم تحميل ملف النسخة الاحتياطية JSON.');
  };

  const handleExportCsv = () => {
    const headers = ['id', 'nameAr', 'nameEn', 'categoryId', 'price50', 'price100', 'stock50', 'stock100', 'inStock'];
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = [
      headers.join(','),
      ...products.map((p) =>
        [p.id, p.nameAr, p.nameEn, p.categoryId, p.price50, p.price100, p.stock50, p.stock100, p.inStock]
          .map(escapeCsv)
          .join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ebn-masr-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ok', 'تم تحميل ملف CSV بنجاح.');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const incomingProducts = Array.isArray(parsed)
        ? parsed
        : (parsed as { products?: unknown[] })?.products;
      if (!Array.isArray(incomingProducts)) {
        showToast('err', 'صيغة الملف غير صحيحة. يجب أن يحتوي على قائمة products.');
        return;
      }
      const res = await fetch(apiUrl('/api/products/import'), {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ products: incomingProducts, mode: importMode }),
      });
      const data = (await res.json()) as { imported?: number; error?: string };
      if (!res.ok) {
        showToast('err', data.error || 'تعذر استيراد المنتجات.');
        return;
      }
      await Promise.all([onRefreshStore(), fetchAnalytics(range)]);
      showToast('ok', `تم استيراد ${data.imported ?? 0} منتج بنجاح.`);
    } catch {
      showToast('err', 'تعذر قراءة ملف JSON.');
    } finally {
      setImporting(false);
    }
  };

  const filteredProducts =
    productFilterCat === 'all'
      ? products
      : products.filter((p) => p.categoryId === productFilterCat);

  const getCategoryName = (id: string) =>
    categories.find((c) => c.id === id)?.nameAr || id;

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'نظرة عامة والإحصائيات', icon: BarChart3 },
    { id: 'orders', label: 'المبيعات والطلبات', icon: ShoppingBag },
    { id: 'security', label: 'تسجيلات الدخول وسجل الإدارة', icon: ShieldCheck },
    { id: 'products', label: 'المنتجات والمخزون', icon: Package },
    { id: 'categories', label: 'الأقسام', icon: FolderPlus },
    { id: 'io', label: 'استيراد وتصدير', icon: Download },
  ];

  const activeNavLabel = navItems.find((i) => i.id === tab)?.label || 'لوحة الإدارة';

  // Sales summary computed from live orders
  const orderStats = orders.reduce(
    (acc, o) => {
      if (o.status === 'new') acc.new += 1;
      else if (o.status === 'confirmed' || o.status === 'shipped') acc.preparing += 1;
      else if (o.status === 'delivered') {
        acc.completed += 1;
        acc.deliveredRevenue += o.total;
      } else if (o.status === 'cancelled') acc.cancelled += 1;
      if (o.status !== 'cancelled') acc.totalSales += o.total;
      return acc;
    },
    { totalSales: 0, deliveredRevenue: 0, new: 0, preparing: 0, completed: 0, cancelled: 0 }
  );

  // UNAUTHENTICATED STANDALONE LOGIN / FIRST-RUN OWNER SETUP PAGE
  if (!token) {
    return (
      <div className="min-h-screen bg-[#0b0b0d] text-[#f7f3ea] flex flex-col">
        <header className="h-16 px-5 sm:px-8 border-b border-[#c9a24b]/20 bg-[#0d0d11]/95 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-md overflow-hidden border border-[#c9a24b]/50 bg-[#0b0b0d] shrink-0">
              <img
                src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                alt={STORE_CONTACT.brandAr}
                className="w-full h-full object-cover"
              />
            </span>
            <div className="leading-tight">
              <p className="font-display text-lg font-bold text-[#f7f3ea]">لوحة إدارة {STORE_CONTACT.brandAr}</p>
              <p className="text-[10px] tracking-[0.16em] text-[#c9a24b]">{STORE_CONTACT.brandEn}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitToStore}
            className="h-9 px-3.5 rounded-md border border-[#c9a24b]/35 text-xs sm:text-sm text-[#e0be6f] hover:bg-[#c9a24b]/10 inline-flex items-center gap-2 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للمتجر</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-5 sm:p-10 relative overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none opacity-35"
            style={{
              background:
                'radial-gradient(circle at 50% 30%, rgba(201,162,75,0.22) 0%, rgba(11,11,13,0) 62%)',
            }}
            aria-hidden="true"
          />

          <div className="relative w-full max-w-md bg-[#121216] border border-[#c9a24b]/30 rounded-2xl p-6 sm:p-9 shadow-[0_24px_64px_rgba(0,0,0,0.72)]">
            {loadingStatus ? (
              <div className="py-10 text-center text-sm text-[#b8ae9c]">جاري التحقق من حالة الأمان...</div>
            ) : staticHostMode ? (
              <div className="space-y-5 text-center py-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-[#c9a24b]/12 border border-[#c9a24b]/40 inline-flex items-center justify-center text-[#e0be6f]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f7f3ea]">
                    لوحة الإدارة تحتاج إلى خادم الخلفية
                  </h1>
                  <p className="text-xs sm:text-sm text-[#c8c0b0] leading-relaxed">
                    عرض جميع منتجات المتجر والأقسام والأسعار يعمل حاليًا بشكل طبيعي على هذه النسخة الثابتة. أما تسجيل الدخول إلى لوحة الإدارة، وتعديل المنتجات، واستقبال الطلبات، والإحصائيات فتتطلب تشغيل خادم Node.js (<span dir="ltr">server.ts</span>) أو ضبط رابط الخادم عبر <span dir="ltr">VITE_API_BASE_URL</span>.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => void fetchAdminStatus()}
                    className="px-5 py-2.5 rounded-lg bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm transition-colors"
                  >
                    إعادة التحقق
                  </button>
                  <button
                    type="button"
                    onClick={onExitToStore}
                    className="px-5 py-2.5 rounded-lg border border-[#c9a24b]/35 text-[#e0be6f] hover:bg-[#c9a24b]/10 text-sm font-medium transition-colors"
                  >
                    العودة للمتجر
                  </button>
                </div>
              </div>
            ) : adminStatus?.needsSetup ? (
              <form onSubmit={handleSetup} className="space-y-5">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[#c9a24b]/12 border border-[#c9a24b]/40 inline-flex items-center justify-center text-[#e0be6f]">
                    <Lock className="w-5 h-5" />
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f7f3ea]">
                    إعداد حساب مالك المتجر
                  </h1>
                  <p className="text-xs sm:text-sm text-[#b8ae9c] leading-relaxed">
                    لأول مرة فقط: سجّل بريدك الإلكتروني وكلمة مرور قوية لحماية لوحة الإدارة. يُغلق هذا الإعداد نهائيًا فور الحفظ ولا يوجد تسجيل عام.
                  </p>
                </div>

                {authError && (
                  <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-red-200 text-xs sm:text-sm">
                    {authError}
                  </div>
                )}

                <div className="space-y-3.5">
                  <div>
                    <label htmlFor="admin-setup-email" className="block text-sm text-[#e8e1d3] mb-1">
                      البريد الإلكتروني للمالك
                    </label>
                    <input
                      id="admin-setup-email"
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@example.com"
                      autoComplete="username"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#0b0b0d] border border-[#c9a24b]/28 text-[#f7f3ea] text-right focus:outline-none focus:border-[#e0be6f]"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-setup-pass" className="block text-sm text-[#e8e1d3] mb-1">
                      كلمة المرور الجديدة
                    </label>
                    <input
                      id="admin-setup-pass"
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="8 أحرف على الأقل"
                      autoComplete="new-password"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#0b0b0d] border border-[#c9a24b]/28 text-[#f7f3ea] focus:outline-none focus:border-[#e0be6f]"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-setup-confirm" className="block text-sm text-[#e8e1d3] mb-1">
                      تأكيد كلمة المرور
                    </label>
                    <input
                      id="admin-setup-confirm"
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="أعد إدخال كلمة المرور"
                      autoComplete="new-password"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#0b0b0d] border border-[#c9a24b]/28 text-[#f7f3ea] focus:outline-none focus:border-[#e0be6f]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 rounded-lg bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm transition-colors disabled:opacity-60"
                >
                  {authBusy ? 'جاري التفعيل...' : 'حفظ وتأمين لوحة الإدارة'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[#c9a24b]/12 border border-[#c9a24b]/40 inline-flex items-center justify-center text-[#e0be6f]">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f7f3ea]">
                    تسجيل دخول مالك المتجر
                  </h1>
                  <p className="text-xs sm:text-sm text-[#b8ae9c]">
                    منطقة محمية خاصة بالإدارة لمتابعة الزيارات والمبيعات وسجلات الأمان والمنتجات.
                  </p>
                </div>

                {authError && (
                  <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-red-200 text-xs sm:text-sm">
                    {authError}
                  </div>
                )}

                <div className="space-y-3.5">
                  <div>
                    <label htmlFor="admin-login-email" className="block text-sm text-[#e8e1d3] mb-1">
                      البريد الإلكتروني
                    </label>
                    <input
                      id="admin-login-email"
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@example.com"
                      autoComplete="username"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#0b0b0d] border border-[#c9a24b]/28 text-[#f7f3ea] text-right focus:outline-none focus:border-[#e0be6f]"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-login-pass" className="block text-sm text-[#e8e1d3] mb-1">
                      كلمة المرور
                    </label>
                    <input
                      id="admin-login-pass"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="أدخل كلمة مرور الإدارة"
                      autoComplete="current-password"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#0b0b0d] border border-[#c9a24b]/28 text-[#f7f3ea] focus:outline-none focus:border-[#e0be6f]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 rounded-lg bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm transition-colors disabled:opacity-60"
                >
                  {authBusy ? 'جاري التحقق...' : 'دخول آمن إلى لوحة الإدارة'}
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    );
  }

  // AUTHENTICATED STANDALONE ADMIN CONSOLE
  return (
    <div className="min-h-screen bg-[#0b0b0d] text-[#f7f3ea] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-72 shrink-0 flex-col bg-[#0e0e12] border-l border-[#c9a24b]/20 sticky top-0 h-screen">
        <div className="h-18 px-5 flex items-center gap-3 border-b border-[#c9a24b]/18">
          <span className="w-10 h-10 rounded-md overflow-hidden border border-[#c9a24b]/50 bg-[#0b0b0d] shrink-0">
            <img
              src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
              alt={STORE_CONTACT.brandAr}
              className="w-full h-full object-cover"
            />
          </span>
          <div className="min-w-0">
            <p className="font-display text-lg font-bold text-[#f7f3ea] truncate">
              {STORE_CONTACT.brandAr}
            </p>
            <p className="text-[10px] tracking-[0.16em] text-[#c9a24b] truncate">
              لوحة الإدارة الخاصة
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto" aria-label="أقسام لوحة الإدارة">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`w-full px-3.5 py-3 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors text-right ${
                  active
                    ? 'bg-[#c9a24b] text-[#0b0b0d] font-bold shadow-[0_8px_22px_rgba(201,162,75,0.25)]'
                    : 'text-[#d9d1c2] hover:bg-[#17171d] hover:text-[#e0be6f]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#c9a24b]/18 space-y-2.5">
          {ownerEmailDisplay && (
            <div className="px-3 py-2 rounded-lg bg-[#141418] border border-[#c9a24b]/15">
              <p className="text-[10px] text-[#a89f8e]">الحساب النشط</p>
              <p className="text-xs text-[#f7f3ea] truncate" dir="ltr">
                {ownerEmailDisplay}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={onExitToStore}
            className="w-full py-2.5 px-3 rounded-lg border border-[#c9a24b]/30 text-xs font-medium text-[#e0be6f] hover:bg-[#c9a24b]/10 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة للمتجر</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2.5 px-3 rounded-lg border border-red-500/30 text-xs font-medium text-red-200 hover:bg-red-500/10 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="absolute top-0 right-0 bottom-0 w-72 max-w-[85vw] bg-[#0e0e12] border-l border-[#c9a24b]/25 flex flex-col shadow-2xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#c9a24b]/20">
              <span className="font-display text-lg font-bold text-[#f7f3ea]">لوحة الإدارة</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center text-[#d9d1c2]"
                aria-label="إغلاق القائمة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setTab(id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full px-3.5 py-3 rounded-xl text-sm font-medium flex items-center gap-3 text-right ${
                      active
                        ? 'bg-[#c9a24b] text-[#0b0b0d] font-bold'
                        : 'text-[#d9d1c2] hover:bg-[#17171d]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#c9a24b]/18 space-y-2">
              <button
                type="button"
                onClick={onExitToStore}
                className="w-full py-2.5 px-3 rounded-lg border border-[#c9a24b]/30 text-xs font-medium text-[#e0be6f] inline-flex items-center justify-center gap-2"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>العودة للمتجر</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 px-3 rounded-lg border border-red-500/30 text-xs font-medium text-red-200 inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-[#0d0d11]/95 backdrop-blur-md border-b border-[#c9a24b]/20 px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="فتح قائمة الإدارة"
              className="lg:hidden w-10 h-10 rounded-lg border border-[#c9a24b]/30 inline-flex items-center justify-center text-[#f7f3ea]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#f7f3ea] truncate">
                {activeNavLabel}
              </h1>
              {analytics && (
                <p className="text-[11px] text-[#9d9586] tabular-nums">
                  آخر تحديث: {formatDateTimeAr(analytics.generatedAt)}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Timeframe Filter */}
            <div
              role="tablist"
              aria-label="تصفية الفترة الزمنية"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#141418] border border-[#c9a24b]/20"
            >
              {(
                [
                  { id: 'today', label: 'اليوم' },
                  { id: '7d', label: '7 أيام' },
                  { id: '30d', label: '30 يومًا' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={range === opt.id}
                  onClick={() => setRange(opt.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    range === opt.id
                      ? 'bg-[#c9a24b] text-[#0b0b0d] font-bold'
                      : 'text-[#c8c0b0] hover:text-[#f7f3ea]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleRefreshAll()}
              disabled={loadingAnalytics || loadingOrders}
              className="h-9 px-3.5 rounded-lg border border-[#c9a24b]/35 bg-[#141418] text-xs font-medium text-[#e0be6f] hover:bg-[#c9a24b]/12 inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingAnalytics || loadingOrders ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">تحديث البيانات</span>
            </button>
          </div>
        </header>

        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`px-6 py-2.5 text-sm border-b ${
              feedback.type === 'ok'
                ? 'bg-[#25d366]/10 border-[#25d366]/30 text-[#d7f7e2]'
                : 'bg-red-950/60 border-red-500/40 text-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Section Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {tab === 'overview' && (
            <AdminOverviewSection analytics={analytics} loading={loadingAnalytics} range={range} />
          )}

          {tab === 'security' && (
            <AdminSecurityLogsSection analytics={analytics} loading={loadingAnalytics} />
          )}

          {tab === 'orders' && (
            <div className="space-y-6">
              {/* Sales KPI Summary */}
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/25 p-4 col-span-2 lg:col-span-2">
                  <p className="text-xs text-[#a89f8e]">إجمالي قيمة المبيعات</p>
                  <p className="text-2xl font-bold text-[#e0be6f] tabular-nums mt-1">
                    {orderStats.totalSales.toLocaleString('en-US')} ج.م
                  </p>
                  <p className="text-[11px] text-[#9d9586] tabular-nums mt-0.5">
                    مكتملة ومسلّمة: {orderStats.deliveredRevenue.toLocaleString('en-US')} ج.م
                  </p>
                </div>
                <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/18 p-4">
                  <p className="text-xs text-[#a89f8e]">جديدة</p>
                  <p className="text-2xl font-bold text-[#f7f3ea] tabular-nums mt-1">{orderStats.new}</p>
                </div>
                <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/18 p-4">
                  <p className="text-xs text-[#a89f8e]">قيد التجهيز</p>
                  <p className="text-2xl font-bold text-[#f7f3ea] tabular-nums mt-1">{orderStats.preparing}</p>
                </div>
                <div className="rounded-xl bg-[#141418] border border-[#25d366]/25 p-4">
                  <p className="text-xs text-[#a89f8e]">مكتملة</p>
                  <p className="text-2xl font-bold text-[#8ff0b2] tabular-nums mt-1">{orderStats.completed}</p>
                </div>
                <div className="rounded-xl bg-[#141418] border border-red-500/25 p-4">
                  <p className="text-xs text-[#a89f8e]">ملغاة</p>
                  <p className="text-2xl font-bold text-red-200 tabular-nums mt-1">{orderStats.cancelled}</p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-[#f7f3ea]">
                  الطلبات المسجّلة ({orders.length})
                </h2>
                <button
                  type="button"
                  onClick={() => void fetchOrders()}
                  className="px-3.5 py-2 rounded-md border border-[#c9a24b]/30 text-xs text-[#e0be6f] inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                  <span>تحديث الطلبات</span>
                </button>
              </div>

              {loadingOrders && orders.length === 0 ? (
                <div className="p-10 text-center text-[#b8ae9c]">جاري تحميل الطلبات...</div>
              ) : orders.length === 0 ? (
                <div className="p-12 text-center rounded-2xl bg-[#141418] border border-[#c9a24b]/18 text-[#a89f8e] space-y-2">
                  <ShoppingBag className="w-8 h-8 mx-auto text-[#c9a24b]/50" />
                  <p className="text-sm font-medium text-[#d9d1c2]">لا توجد طلبات مسجّلة بعد.</p>
                  <p className="text-xs">ستظهر جميع طلبات العملاء الفعلية هنا مع إحصائيات المبيعات الحقيقية.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-xl bg-[#141418] border border-[#c9a24b]/22 p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c9a24b]/14 pb-3">
                        <div className="space-y-0.5">
                          <p className="font-bold text-[#e0be6f] tabular-nums">{order.orderNumber}</p>
                          <p className="text-xs text-[#a89f8e]">{formatDateTimeAr(order.createdAt)}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <select
                            aria-label={`حالة الطلب ${order.orderNumber}`}
                            value={order.status}
                            onChange={(e) =>
                              void handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                            }
                            className="h-9 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/30 text-xs text-[#f7f3ea]"
                          >
                            {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                          <a
                            href={STORE_CONTACT.tiktokUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() =>
                              copyTextToClipboard(
                                buildOrderMessage({
                                  orderNumber: order.orderNumber,
                                  customerName: order.customerName,
                                  customerPhone: order.customerPhone,
                                  customerAddress: order.customerAddress,
                                  notes: order.notes,
                                  items: order.items,
                                  total: order.total,
                                })
                              )
                            }
                            className="h-9 px-3 rounded-md bg-[#c9a24b]/15 border border-[#c9a24b]/40 text-[#f3dca0] text-xs inline-flex items-center gap-1.5 hover:bg-[#c9a24b]/25"
                          >
                            <TikTokIcon className="w-3.5 h-3.5" />
                            <span>TikTok</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleDeleteOrder(order.id)}
                            aria-label={`حذف الطلب ${order.orderNumber}`}
                            className="h-9 w-9 rounded-md border border-red-500/30 text-red-300 inline-flex items-center justify-center hover:bg-red-500/15"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="space-y-1 text-[#d9d1c2]">
                          <p>
                            <span className="text-[#a89f8e]">العميل: </span>
                            {order.customerName}
                          </p>
                          <p>
                            <span className="text-[#a89f8e]">الهاتف: </span>
                            <span dir="ltr" className="tabular-nums">{order.customerPhone}</span>
                          </p>
                          <p>
                            <span className="text-[#a89f8e]">العنوان: </span>
                            {order.customerAddress}
                          </p>
                          {order.notes && (
                            <p>
                              <span className="text-[#a89f8e]">ملاحظات: </span>
                              {order.notes}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          <ul className="space-y-1 text-xs text-[#d9d1c2]">
                            {order.items.map((item, idx) => (
                              <li key={`${item.productId}-${item.size}-${idx}`} className="flex justify-between gap-2">
                                <span>
                                  {item.nameAr} ({item.size} مل) × {item.quantity}
                                </span>
                                <span className="tabular-nums text-[#e0be6f]">
                                  {item.lineTotal.toLocaleString('en-US')} ج.م
                                </span>
                              </li>
                            ))}
                          </ul>
                          <div className="pt-2 border-t border-[#c9a24b]/15 flex justify-between font-bold text-sm">
                            <span>الإجمالي</span>
                            <span className="text-[#e0be6f] tabular-nums">
                              {order.total.toLocaleString('en-US')} ج.م
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-6">
              {editingProduct ? (
                <form
                  onSubmit={handleSaveProduct}
                  className="bg-[#141418] border border-[#c9a24b]/25 rounded-xl p-5 sm:p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#c9a24b]/15 pb-3">
                    <h3 className="font-display text-2xl font-bold text-[#f7f3ea]">
                      {editingProduct.id ? 'تعديل المنتج' : 'إضافة منتج جديد'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="text-xs text-[#b8ae9c] hover:text-[#f7f3ea]"
                    >
                      إلغاء
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-[#e8e1d3] mb-1">اسم العطر بالعربية</label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={editingProduct.nameAr}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, nameAr: e.target.value })
                        }
                        className="w-full h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-[#e8e1d3] mb-1">الاسم بالإنجليزية (اختياري)</label>
                      <input
                        type="text"
                        maxLength={100}
                        dir="ltr"
                        value={editingProduct.nameEn}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, nameEn: e.target.value })
                        }
                        className="w-full h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea] text-right"
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-[#e8e1d3] mb-1">القسم</label>
                      <select
                        value={editingProduct.categoryId}
                        onChange={(e) => {
                          const nextCat = e.target.value;
                          setEditingProduct({
                            ...editingProduct,
                            categoryId: nextCat,
                            imageUrl:
                              nextCat === 'simulated'
                                ? editingProduct.imageUrl || STORE_ASSETS.bottlePng
                                : editingProduct.imageUrl === STORE_ASSETS.bottlePng
                                ? ''
                                : editingProduct.imageUrl,
                          });
                        }}
                        className="w-full h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea]"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nameAr}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm text-[#e8e1d3] mb-1">سعر 50 مل (ج.م)</label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={editingProduct.price50}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, price50: e.target.value })
                          }
                          className="w-full h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-[#e8e1d3] mb-1">سعر 100 مل (ج.م)</label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={editingProduct.price100}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, price100: e.target.value })
                          }
                          className="w-full h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm text-[#e8e1d3] mb-1">مخزون 50 مل</label>
                        <input
                          type="number"
                          required
                          min={0}
                          value={editingProduct.stock50}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, stock50: e.target.value })
                          }
                          className="w-full h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-[#e8e1d3] mb-1">مخزون 100 مل</label>
                        <input
                          type="number"
                          required
                          min={0}
                          value={editingProduct.stock100}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, stock100: e.target.value })
                          }
                          className="w-full h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea] tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm text-[#e8e1d3] mb-1">صورة المنتج</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          value={editingProduct.imageUrl}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                          }
                          placeholder={
                            editingProduct.categoryId === 'simulated'
                              ? STORE_ASSETS.bottlePng
                              : 'رابط الصورة أو ارفع صورة'
                          }
                          className="flex-1 h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea] text-xs text-right"
                        />
                        <label className="h-11 px-3 rounded-md bg-[#c9a24b]/15 border border-[#c9a24b]/40 text-[#e0be6f] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#c9a24b]/25 shrink-0">
                          <ImagePlus className="w-4 h-4" />
                          <span>{uploadingImage ? 'جاري الرفع...' : 'رفع'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            disabled={uploadingImage}
                            onChange={handleUploadImageFile}
                          />
                        </label>
                      </div>
                      {editingProduct.imageUrl && isSafeMediaUrl(editingProduct.imageUrl) && (
                        <div className="mt-2 h-20 w-24 rounded-lg bg-[#0b0b0d] border border-[#c9a24b]/25 overflow-hidden flex items-center justify-center">
                          <img
                            src={resolveAssetUrl(editingProduct.imageUrl)}
                            alt="معاينة"
                            referrerPolicy="no-referrer"
                            className={
                              editingProduct.imageUrl === STORE_ASSETS.brandBottle
                                ? 'w-full h-full object-cover object-center'
                                : 'h-full w-auto object-contain p-1'
                            }
                          />
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm text-[#e8e1d3] mb-1">
                        وصف مختصر موثوق (اختياري)
                      </label>
                      <textarea
                        rows={2}
                        maxLength={1000}
                        value={editingProduct.description}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, description: e.target.value })
                        }
                        placeholder="اتركه فارغًا إن لم تتوفر بيانات موثوقة."
                        className="w-full p-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea]"
                      />
                    </div>

                    <div className="flex items-center gap-6 md:col-span-2">
                      <label className="inline-flex items-center gap-2 text-sm text-[#e8e1d3] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingProduct.inStock}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, inStock: e.target.checked })
                          }
                          className="accent-[#c9a24b] w-4 h-4"
                        />
                        <span>متاح للبيع</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-sm text-[#e8e1d3] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingProduct.featured}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, featured: e.target.checked })
                          }
                          className="accent-[#c9a24b] w-4 h-4"
                        />
                        <span>منتج مميز</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="px-6 py-2.5 rounded-md bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm"
                    >
                      {savingProduct ? 'جاري الحفظ...' : 'حفظ المنتج'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="px-5 py-2.5 rounded-md border border-[#c9a24b]/30 text-[#d9d1c2] text-sm"
                    >
                      إلغاء
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setProductFilterCat('all')}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                          productFilterCat === 'all'
                            ? 'bg-[#c9a24b] text-[#0b0b0d]'
                            : 'bg-[#141418] text-[#c8c0b0] hover:text-[#f7f3ea]'
                        }`}
                      >
                        الكل ({products.length})
                      </button>
                      {categories.map((cat) => {
                        const count = products.filter((p) => p.categoryId === cat.id).length;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setProductFilterCat(cat.id)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                              productFilterCat === cat.id
                                ? 'bg-[#c9a24b] text-[#0b0b0d]'
                                : 'bg-[#141418] text-[#c8c0b0] hover:text-[#f7f3ea]'
                            }`}
                          >
                            {cat.nameAr} ({count})
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...EMPTY_PRODUCT_FORM,
                          categoryId:
                            productFilterCat === 'all' ? 'originals' : productFilterCat,
                          imageUrl:
                            productFilterCat === 'simulated' ? STORE_ASSETS.bottlePng : '',
                        })
                      }
                      className="px-4 py-2 rounded-md bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm inline-flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة منتج</span>
                    </button>
                  </div>

                  {filteredProducts.length === 0 ? (
                    <div className="p-10 text-center rounded-xl bg-[#141418] border border-[#c9a24b]/18 text-[#b8ae9c]">
                      لا توجد منتجات في هذا القسم حاليًا. اضغط «إضافة منتج» لإضافة عطر حقيقي بصورته وأسعاره.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-[#c9a24b]/18">
                      <table className="w-full text-sm text-right">
                        <thead className="bg-[#141418] text-xs text-[#c9a24b] border-b border-[#c9a24b]/18">
                          <tr>
                            <th className="py-3 px-4 font-medium">العطر</th>
                            <th className="py-3 px-4 font-medium">القسم</th>
                            <th className="py-3 px-4 font-medium">50 مل</th>
                            <th className="py-3 px-4 font-medium">100 مل</th>
                            <th className="py-3 px-4 font-medium">المخزون</th>
                            <th className="py-3 px-4 font-medium">الحالة</th>
                            <th className="py-3 px-4 font-medium">إجراءات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#c9a24b]/12 bg-[#111115]">
                          {filteredProducts.map((p) => (
                            <tr key={p.id} className="hover:bg-[#191920]">
                              <td className="py-3 px-4 font-bold text-[#f7f3ea] whitespace-nowrap">
                                {p.nameAr}
                              </td>
                              <td className="py-3 px-4 text-[#c8c0b0] whitespace-nowrap">
                                {getCategoryName(p.categoryId)}
                              </td>
                              <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                                {p.price50} ج.م
                              </td>
                              <td className="py-3 px-4 tabular-nums whitespace-nowrap text-[#e0be6f] font-bold">
                                {p.price100} ج.م
                              </td>
                              <td className="py-3 px-4 tabular-nums whitespace-nowrap text-xs text-[#b8ae9c]">
                                50مل: {p.stock50} / 100مل: {p.stock100}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap text-xs">
                                {p.inStock ? 'متوفر' : 'غير متوفر'}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditProduct(p)}
                                    aria-label={`تعديل ${p.nameAr}`}
                                    className="p-2 rounded hover:bg-[#c9a24b]/15 text-[#e0be6f]"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteProduct(p)}
                                    aria-label={`حذف ${p.nameAr}`}
                                    className="p-2 rounded hover:bg-red-500/15 text-red-300"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === 'categories' && (
            <div className="space-y-6 max-w-3xl">
              <form
                onSubmit={handleAddCategory}
                className="rounded-xl bg-[#141418] border border-[#c9a24b]/22 p-5 space-y-4"
              >
                <h3 className="font-display text-xl font-bold text-[#f7f3ea]">إضافة قسم جديد</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={catNameAr}
                    onChange={(e) => setCatNameAr(e.target.value)}
                    placeholder="اسم القسم بالعربية"
                    className="h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-sm text-[#f7f3ea]"
                  />
                  <input
                    type="text"
                    maxLength={80}
                    dir="ltr"
                    value={catNameEn}
                    onChange={(e) => setCatNameEn(e.target.value)}
                    placeholder="Category Name (EN)"
                    className="h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-sm text-[#f7f3ea] text-right"
                  />
                </div>
                <input
                  type="text"
                  maxLength={300}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="وصف مختصر للقسم (اختياري)"
                  className="w-full h-11 px-3 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-sm text-[#f7f3ea]"
                />
                <button
                  type="submit"
                  disabled={savingCat}
                  className="px-5 py-2.5 rounded-md bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm"
                >
                  {savingCat ? 'جاري الإضافة...' : 'إضافة القسم'}
                </button>
              </form>

              <div className="divide-y divide-[#c9a24b]/14 rounded-xl border border-[#c9a24b]/20 bg-[#141418]">
                {categories.map((cat) => {
                  const count = products.filter((p) => p.categoryId === cat.id).length;
                  return (
                    <div
                      key={cat.id}
                      className="p-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-bold text-[#f7f3ea]">
                          {cat.nameAr}{' '}
                          <span className="text-xs font-normal text-[#a89f8e] tabular-nums">
                            ({count} منتج)
                          </span>
                        </p>
                        {cat.description && (
                          <p className="text-xs text-[#b8ae9c] mt-0.5">{cat.description}</p>
                        )}
                      </div>
                      {cat.isSystem ? (
                        <span className="text-xs text-[#c9a24b]">قسم أساسي</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleDeleteCategory(cat)}
                          className="p-2 rounded hover:bg-red-500/15 text-red-300"
                          aria-label={`حذف قسم ${cat.nameAr}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'io' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
              <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/22 p-6 space-y-4">
                <h3 className="font-display text-xl font-bold text-[#f7f3ea]">تصدير البيانات</h3>
                <p className="text-xs text-[#b8ae9c] leading-relaxed">
                  احتفظ بنسخة احتياطية من كتالوج العطور والأسعار والمخزون بصيغة JSON أو جدول CSV.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void handleExportJson()}
                    className="px-4 py-2.5 rounded-md bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm inline-flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>تصدير JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="px-4 py-2.5 rounded-md border border-[#c9a24b]/35 text-[#e0be6f] hover:bg-[#c9a24b]/10 font-medium text-sm inline-flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>تصدير CSV</span>
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/22 p-6 space-y-4">
                <h3 className="font-display text-xl font-bold text-[#f7f3ea]">استيراد منتجات (JSON)</h3>
                <p className="text-xs text-[#b8ae9c] leading-relaxed">
                  استورد قائمة منتجات من نسخة JSON احتياطية بوضع الدمج أو الاستبدال الكامل.
                </p>
                <div className="flex items-center gap-4 text-xs text-[#d9d1c2]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                      className="accent-[#c9a24b]"
                    />
                    <span>دمج مع الحالي</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                      className="accent-[#c9a24b]"
                    />
                    <span>استبدال الكل</span>
                  </label>
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#c9a24b]/40 bg-[#c9a24b]/12 text-[#e0be6f] text-sm font-medium cursor-pointer hover:bg-[#c9a24b]/20">
                  <Upload className="w-4 h-4" />
                  <span>{importing ? 'جاري الاستيراد...' : 'اختر ملف JSON'}</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    disabled={importing}
                    onChange={handleImportJson}
                  />
                </label>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
