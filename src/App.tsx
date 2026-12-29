import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Search, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import type { CartItem, Category, PerfumeSize, Product } from './types';
import {
  STORE_ASSETS,
  STORE_CONTACT,
  apiUrl,
  resolveAssetUrl,
} from './types';
import { CATALOG_SNAPSHOT } from './data/catalogSnapshot';
import { Navbar, type NavTarget } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { ContactSection } from './components/ContactSection';
import { AdminDashboard } from './components/AdminDashboard';
import { FloatingTikTokButton, TikTokIcon } from './components/TikTokButton';

const CART_STORAGE_KEY = 'ebn_masr_cart_v1';
const VISITOR_STORAGE_KEY = 'ebn_masr_vid_v1';

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/');
}

function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    return '';
  }
}

function detectTrafficSource(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source');
    if (utmSource) return utmSource;
    if (document.referrer) {
      const refHost = new URL(document.referrer).hostname;
      if (refHost && refHost !== window.location.hostname) return refHost;
    }
  } catch {
    // Ignore malformed referrer/URL
  }
  return 'direct';
}

function sendVisitEvent(payload: { page: string; productId?: string }): void {
  if (isAdminPath()) return;
  try {
    void fetch(apiUrl('/api/analytics/visit'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        visitorId: getOrCreateVisitorId(),
        page: payload.page,
        productId: payload.productId,
        source: detectTrafficSource(),
      }),
    }).catch(() => {
      // Analytics failures must never affect storefront UX
    });
  } catch {
    // Ignore
  }
}

function loadSavedCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i): i is CartItem =>
        Boolean(i) &&
        typeof i.productId === 'string' &&
        (i.size === '50' || i.size === '100') &&
        typeof i.quantity === 'number' &&
        i.quantity > 0 &&
        typeof i.unitPrice === 'number'
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [cart, setCart] = useState<CartItem[]>(() => loadSavedCart());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => isAdminPath());
  const visitSentRef = useRef(false);
  const apiAvailableRef = useRef<boolean | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState<'all' | string>('all');
  const [activeNav, setActiveNav] = useState<NavTarget>('home');
  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);

  const [detailState, setDetailState] = useState<{
    product: Product;
    initialSize: PerfumeSize;
  } | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const fetchStore = useCallback(async () => {
    try {
      setLoadError('');
      const res = await fetch(apiUrl('/api/store'));
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('Store API unavailable');
      }
      const data = (await res.json()) as {
        categories?: Category[];
        products?: Product[];
      };
      if (!Array.isArray(data.categories) || !Array.isArray(data.products)) {
        throw new Error('Invalid store payload');
      }
      apiAvailableRef.current = true;
      setCategories(data.categories);
      setProducts(data.products);
    } catch {
      // On static deployments (e.g. GitHub Pages) where Express /api/store is not running,
      // serve the exact bundled mirror of data/store.json so all products still display cleanly.
      apiAvailableRef.current = false;
      setCategories(CATALOG_SNAPSHOT.categories);
      setProducts(CATALOG_SNAPSHOT.products);
      setLoadError('');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStore();
  }, [fetchStore]);

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(isAdminPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (isAdminRoute || loading || visitSentRef.current) return;
    if (apiAvailableRef.current === false) return;
    visitSentRef.current = true;
    sendVisitEvent({ page: '/' });
  }, [isAdminRoute, loading]);

  const openAdminRoute = useCallback(() => {
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminRoute(true);
    window.scrollTo({ top: 0 });
  }, []);

  const exitAdminRoute = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    window.scrollTo({ top: 0 });
  }, []);

  const openProductDetail = useCallback((product: Product, initialSize: PerfumeSize) => {
    setDetailState({ product, initialSize });
    if (apiAvailableRef.current !== false) {
      sendVisitEvent({ page: `/product/${product.slug}`, productId: product.id });
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  // Keep cart prices strictly synced with latest server catalog
  useEffect(() => {
    if (products.length === 0) return;
    setCart((prev) =>
      prev
        .map((item) => {
          const live = products.find((p) => p.id === item.productId);
          if (!live) return null;
          const unitPrice = item.size === '50' ? live.price50 : live.price100;
          return {
            ...item,
            nameAr: live.nameAr,
            categoryId: live.categoryId,
            imageUrl: live.imageUrl,
            unitPrice,
          };
        })
        .filter((i): i is CartItem => i !== null)
    );
  }, [products]);

  const handleAddToCart = useCallback(
    (product: Product, size: PerfumeSize, quantity: number) => {
      const unitPrice = size === '50' ? product.price50 : product.price100;
      const maxStock = size === '50' ? product.stock50 : product.stock100;
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.size === size
        );
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            unitPrice,
            quantity: Math.min(Math.max(1, maxStock), updated[idx].quantity + quantity),
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            nameAr: product.nameAr,
            categoryId: product.categoryId,
            imageUrl: product.imageUrl,
            size,
            unitPrice,
            quantity: Math.min(Math.max(1, maxStock), quantity),
          },
        ];
      });
    },
    []
  );

  const handleUpdateQty = useCallback(
    (productId: string, size: PerfumeSize, delta: number) => {
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? (size === '50' ? product.stock50 : product.stock100) : 99;
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.productId !== productId || item.size !== size) return item;
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            return { ...item, quantity: Math.min(Math.max(1, maxStock), nextQty) };
          })
          .filter((i): i is CartItem => i !== null)
      );
    },
    [products]
  );

  const handleRemoveItem = useCallback((productId: string, size: PerfumeSize) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.size === size))
    );
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const scrollToElement = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleNavigateSection = (target: NavTarget) => {
    setActiveNav(target);
    if (target === 'home') {
      setSectionFilter('all');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (target === 'all') {
      setSectionFilter('all');
      window.setTimeout(() => scrollToElement('catalog-top'), 40);
      return;
    }
    if (target === 'originals') {
      setSectionFilter('all');
      window.setTimeout(() => scrollToElement('section-originals'), 40);
      return;
    }
    if (target === 'simulated') {
      setSectionFilter('all');
      window.setTimeout(() => scrollToElement('section-simulated'), 40);
      return;
    }
    if (target === 'contact') {
      window.setTimeout(() => scrollToElement('contact'), 40);
    }
  };

  const handleSelectProductFromNav = (product: Product) => {
    setSectionFilter('all');
    setSearchQuery('');
    setActiveNav(product.categoryId === 'originals' ? 'originals' : 'simulated');
    setHighlightedSlug(product.slug);
    window.setTimeout(() => {
      const card = document.getElementById(`product-${product.slug}`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      openProductDetail(product, '50');
    }, 60);
    window.setTimeout(() => setHighlightedSlug(null), 2400);
  };

  const handleOpenSearch = () => {
    scrollToElement('catalog-top');
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 350);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (sectionFilter !== 'all' && p.categoryId !== sectionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.nameAr.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, sectionFilter]);

  const originalProducts = useMemo(
    () => filteredProducts.filter((p) => p.categoryId === 'originals'),
    [filteredProducts]
  );

  const simulatedProducts = useMemo(
    () => filteredProducts.filter((p) => p.categoryId === 'simulated'),
    [filteredProducts]
  );

  const customCategories = useMemo(
    () => categories.filter((c) => c.id !== 'originals' && c.id !== 'simulated'),
    [categories]
  );

  const getCategoryName = (id: string) =>
    categories.find((c) => c.id === id)?.nameAr || 'عطور ابن مصر';

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const showOriginalsSection = sectionFilter === 'all' || sectionFilter === 'originals';
  const showSimulatedSection = sectionFilter === 'all' || sectionFilter === 'simulated';

  if (isAdminRoute) {
    return (
      <AdminDashboard
        categories={categories}
        products={products}
        onExitToStore={exitAdminRoute}
        onRefreshStore={fetchStore}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-[#f7f3ea] flex flex-col">
      <Navbar
        products={products}
        cartCount={cartCount}
        activeNav={activeNav}
        onNavigateSection={handleNavigateSection}
        onSelectProduct={handleSelectProductFromNav}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAdmin={openAdminRoute}
        onOpenSearch={handleOpenSearch}
      />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section
          id="home"
          className="relative overflow-hidden border-b border-[#c9a24b]/20"
        >
          {/* Ambient Luxury Backdrop (No bottle baked in) */}
          <div className="absolute inset-0">
            <img
              src={resolveAssetUrl(STORE_ASSETS.heroBackdrop)}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-[#0b0b0d]/95 via-[#0b0b0d]/70 to-[#0b0b0d]/85" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0d] via-transparent to-[#0b0b0d]/40" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              {/* Text Column */}
              <div className="lg:col-span-7 space-y-6 text-center lg:text-right order-2 lg:order-1">
                <p className="text-xs sm:text-sm font-medium text-[#e0be6f] tracking-wide">
                  {STORE_CONTACT.brandEn}
                </p>

                <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold leading-[1.15] text-[#f7f3ea] [text-wrap:balance]">
                  فخامة <span className="gold-text-gradient">عطور ابن مصر</span> في كل رشة
                </h1>

                <p className="text-base sm:text-lg text-[#d9d1c2] leading-relaxed max-w-xl mx-auto lg:mx-0">
                  اختر بين قسم العطور الأصلية وقسم محاكاة الأوريجينال بأسعار واضحة لحجمي 50 مل و100 مل، مع الطلب المباشر عبر السلة أو المحادثة عبر TikTok.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                  <button
                    type="button"
                    onClick={() => handleNavigateSection('simulated')}
                    className="w-full sm:w-auto px-7 py-3.5 rounded-md bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors shadow-[0_10px_30px_rgba(201,162,75,0.28)]"
                  >
                    <ShoppingBag className="w-5 h-5" />
                    <span>تسوّق محاكاة الأوريجينال</span>
                  </button>

                  <a
                    href={STORE_CONTACT.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-7 py-3.5 rounded-md border border-[#c9a24b]/45 bg-[#121216]/80 hover:border-[#e0be6f] text-[#f7f3ea] hover:text-[#f3dca0] font-medium text-sm sm:text-base inline-flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] backdrop-blur-sm"
                  >
                    <TikTokIcon className="w-5 h-5" />
                    <span>المحادثة عبر TikTok</span>
                  </a>
                </div>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 pt-3 text-xs sm:text-sm text-[#c8c0b0]">
                  <span>أحجام 50 مل و100 مل</span>
                  <span aria-hidden="true" className="text-[#c9a24b]">·</span>
                  <span>قسمان منفصلان بوضوح</span>
                  <span aria-hidden="true" className="text-[#c9a24b]">·</span>
                  <span className="tabular-nums" dir="ltr">{STORE_CONTACT.phone}</span>
                </div>
              </div>

              {/* Signature Attached Bottle Showcase (Transparent PNG Cutout) */}
              <div className="lg:col-span-5 flex items-center justify-center order-1 lg:order-2">
                <div className="relative flex items-center justify-center w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] h-[340px] sm:h-[420px] lg:h-[480px]">
                  <div
                    className="absolute inset-6 rounded-full blur-3xl opacity-40 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(201,162,75,0.58) 0%, rgba(201,162,75,0.12) 55%, transparent 80%)',
                    }}
                    aria-hidden="true"
                  />
                  <img
                    src={resolveAssetUrl('/assets/aistudio/hero_bottle_transparent.png')}
                    alt="زجاجة عطور ابن مصر – EBN MASR PERFUMES"
                    className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain object-center animate-bottle-reveal drop-shadow-[0_28px_46px_rgba(0,0,0,0.85)]"
                  />
                </div>
              </div>
            </div>

            <div className="mt-10 hidden sm:flex justify-center">
              <button
                type="button"
                onClick={() => handleNavigateSection('all')}
                aria-label="الانتقال إلى الكتالوج"
                className="inline-flex items-center gap-2 text-xs text-[#c8c0b0] hover:text-[#e0be6f] transition-colors"
              >
                <span>تصفح جميع العطور</span>
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* SEARCH & SECTION FILTER TOOLBAR */}
        <section
          id="catalog-top"
          className="scroll-mt-28 bg-[#0f0f13] border-b border-[#c9a24b]/18"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex items-center gap-3 w-full md:max-w-md">
              <div className="hidden sm:block w-11 h-11 rounded-lg overflow-hidden border border-[#c9a24b]/40 bg-[#0b0b0d] shrink-0">
                <img
                  src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                  alt="هوية عطور ابن مصر"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              {/* Search Input */}
              <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#c9a24b] absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن اسم العطر (مثل: بكرات روج، سوفاج، روسيندو)..."
                aria-label="البحث عن العطور بالاسم"
                className="w-full h-11 pr-10 pl-10 rounded-lg bg-[#16161b] border border-[#c9a24b]/25 text-sm text-[#f7f3ea] placeholder:text-[#8f887b] focus:outline-none focus:border-[#e0be6f]"
              />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="مسح البحث"
                    className="absolute top-1/2 -translate-y-1/2 left-2.5 w-7 h-7 inline-flex items-center justify-center text-[#b8ae9c] hover:text-[#f7f3ea]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Category Filter Buttons */}
            <div
              role="tablist"
              aria-label="تصفية الأقسام"
              className="flex items-center gap-1.5 p-1 bg-[#16161b] rounded-lg border border-[#c9a24b]/18 overflow-x-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sectionFilter === 'all'}
                onClick={() => setSectionFilter('all')}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  sectionFilter === 'all'
                    ? 'bg-[#c9a24b] text-[#0b0b0d] font-bold'
                    : 'text-[#d9d1c2] hover:text-[#f7f3ea]'
                }`}
              >
                جميع العطور ({products.length})
              </button>
              {categories.map((cat) => {
                const count = products.filter((p) => p.categoryId === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={sectionFilter === cat.id}
                    onClick={() => setSectionFilter(cat.id)}
                    className={`px-4 py-2 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      sectionFilter === cat.id
                        ? 'bg-[#c9a24b] text-[#0b0b0d] font-bold'
                        : 'text-[#d9d1c2] hover:text-[#f7f3ea]'
                    }`}
                  >
                    {cat.nameAr} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Loading / Error states */}
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center text-[#b8ae9c]">
            جاري تحميل كتالوج عطور ابن مصر...
          </div>
        ) : loadError ? (
          <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
            <p className="text-red-300">{loadError}</p>
            <button
              type="button"
              onClick={() => void fetchStore()}
              className="px-6 py-2.5 rounded-md bg-[#c9a24b] text-[#0b0b0d] font-bold text-sm"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : (
          <>
            {/* SECTION 1: العطور الأصلية (Completely Separate — Never uses simulated bottle PNG) */}
            {showOriginalsSection && (
              <section
                id="section-originals"
                className="scroll-mt-28 py-16 sm:py-20 border-b border-[#c9a24b]/18 bg-[#0c0c10]"
              >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="space-y-2 max-w-2xl">
                      <p className="text-xs font-medium text-[#c9a24b]">القسم الأول</p>
                      <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#f7f3ea]">
                        العطور الأصلية
                      </h2>
                      <p className="text-sm sm:text-base text-[#c8c0b0] leading-relaxed">
                        قسم مستقل تمامًا مخصص للعطور الأصلية المعتمدة بصورها الحقيقية فقط، منفصل عن قسم محاكاة الأوريجينال.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#141418] border border-[#c9a24b]/30 self-start md:self-auto shrink-0">
                      <div className="w-16 aspect-[5/4] rounded-md overflow-hidden border border-[#c9a24b]/40 bg-[#0b0b0d]">
                        <img
                          src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                          alt="هوية متجر عطور ابن مصر"
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <div className="pl-1.5 space-y-0.5 text-xs">
                        <p className="font-bold text-[#f7f3ea]">هوية متجر عطور ابن مصر</p>
                        <p className="text-[#b8ae9c]">ليست صورة لمنتج أصلي</p>
                      </div>
                    </div>
                  </div>

                  {originalProducts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {originalProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          categoryName="العطور الأصلية"
                          highlighted={highlightedSlug === product.slug}
                          onAddToCart={handleAddToCart}
                          onOpenDetail={(p, sz) => openProductDetail(p, sz)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="relative overflow-hidden rounded-2xl border border-[#c9a24b]/25 bg-[#121216] min-h-[260px] flex items-center">
                      <img
                        src={resolveAssetUrl(STORE_ASSETS.originalsBanner)}
                        alt="مكونات عطرية فاخرة - قسم العطور الأصلية"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
                      />
                      <div className="absolute inset-0 bg-gradient-to-l from-[#0b0b0d]/95 via-[#0b0b0d]/80 to-[#0b0b0d]/35" />

                      <div className="relative z-10 p-8 sm:p-12 max-w-xl space-y-4">
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#f7f3ea]">
                          {searchQuery.trim()
                            ? 'لا توجد نتائج مطابقة في قسم العطور الأصلية'
                            : 'جاري إضافة العطور الأصلية وصورها الحقيقية'}
                        </h3>
                        <p className="text-sm sm:text-base text-[#d9d1c2] leading-relaxed">
                          {searchQuery.trim()
                            ? 'جرّب البحث باسم آخر أو تصفح قسم محاكاة الأوريجينال بالأسفل.'
                            : 'حرصًا على الأمانة وعدم خلط الأقسام أو استخدام صور غير حقيقية، لا يتم عرض أي منتجات تجريبية هنا. يمكن إضافة العطور الأصلية وصورها الحقيقية مباشرة من لوحة الإدارة أو الاستفسار عنها عبر TikTok.'}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <a
                            href={STORE_CONTACT.tiktokUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-5 py-2.5 rounded-md border border-[#c9a24b]/45 bg-[#0b0b0d]/80 text-[#f7f3ea] hover:border-[#e0be6f] hover:text-[#f3dca0] text-sm font-medium inline-flex items-center gap-2 transition-colors"
                          >
                            <TikTokIcon className="w-4 h-4" />
                            <span>استفسر عبر TikTok</span>
                          </a>
                          <button
                            type="button"
                            onClick={openAdminRoute}
                            className="px-5 py-2.5 rounded-md border border-[#c9a24b]/35 text-[#e0be6f] hover:bg-[#c9a24b]/10 text-sm font-medium inline-flex items-center gap-2 transition-colors"
                          >
                            <ShieldCheck className="w-4 h-4" />
                            <span>إضافة عبر لوحة الإدارة</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* SECTION 2: محاكاة الأوريجينال (All 8 exact products with transparent PNG bottle) */}
            {showSimulatedSection && (
              <section
                id="section-simulated"
                className="scroll-mt-28 py-16 sm:py-24 bg-[#0b0b0d]"
              >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="space-y-2 max-w-2xl">
                      <p className="text-xs font-medium text-[#c9a24b]">القسم الثاني</p>
                      <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#f7f3ea]">
                        محاكاة الأوريجينال
                      </h2>
                      <p className="text-sm sm:text-base text-[#c8c0b0] leading-relaxed">
                        تشكيلة عطور ابن مصر المتوفرة حاليًا بأحجام 50 مل و100 مل — تُقدَّم داخل عبوة عطور ابن مصر الموحدة.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#141418] border border-[#c9a24b]/30 self-start md:self-auto shrink-0">
                      <div className="w-16 aspect-[5/4] rounded-md overflow-hidden border border-[#c9a24b]/40 bg-[#0b0b0d]">
                        <img
                          src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                          alt="عبوة عطور ابن مصر"
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <div className="pl-1.5 space-y-0.5 text-xs">
                        <p className="font-bold text-[#f7f3ea]">عبوة المتجر الموحدة</p>
                        <p className="text-[#c9a24b] tabular-nums">عرض {simulatedProducts.length} عطر</p>
                      </div>
                    </div>
                  </div>

                  {simulatedProducts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {simulatedProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          categoryName="محاكاة الأوريجينال"
                          highlighted={highlightedSlug === product.slug}
                          onAddToCart={handleAddToCart}
                          onOpenDetail={(p, sz) => openProductDetail(p, sz)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="p-12 text-center rounded-2xl bg-[#141418] border border-[#c9a24b]/20 space-y-3">
                      <p className="font-display text-2xl font-bold text-[#f7f3ea]">
                        لم يتم العثور على عطور مطابقة للبحث
                      </p>
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="px-5 py-2 rounded-md bg-[#c9a24b] text-[#0b0b0d] font-bold text-sm"
                      >
                        عرض جميع العطور
                      </button>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Custom Admin-Created Categories (if added later) */}
            {customCategories.map((cat) => {
              if (sectionFilter !== 'all' && sectionFilter !== cat.id) return null;
              const catProducts = filteredProducts.filter((p) => p.categoryId === cat.id);
              if (catProducts.length === 0 && searchQuery.trim()) return null;
              return (
                <section
                  key={cat.id}
                  id={`section-${cat.slug}`}
                  className="scroll-mt-28 py-16 border-t border-[#c9a24b]/18 bg-[#0e0e12]"
                >
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                    <div className="space-y-1.5">
                      <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#f7f3ea]">
                        {cat.nameAr}
                      </h2>
                      {cat.description && (
                        <p className="text-sm text-[#c8c0b0]">{cat.description}</p>
                      )}
                    </div>
                    {catProducts.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {catProducts.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            categoryName={cat.nameAr}
                            highlighted={highlightedSlug === product.slug}
                            onAddToCart={handleAddToCart}
                            onOpenDetail={(p, sz) => openProductDetail(p, sz)}
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[#b8ae9c]">لا توجد منتجات في هذا القسم بعد.</p>
                    )}
                  </div>
                </section>
              );
            })}
          </>
        )}

        {/* CONTACT SECTION */}
        <ContactSection />
      </main>

      {/* FOOTER */}
      <footer className="bg-[#08080a] border-t border-[#c9a24b]/20 py-10 pb-24 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-right">
          <div className="flex items-center gap-3.5">
            <div className="w-12 aspect-[5/4] rounded-md overflow-hidden border border-[#c9a24b]/45 bg-[#0b0b0d] shrink-0">
              <img
                src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                alt={`هوية ${STORE_CONTACT.brandAr}`}
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="space-y-0.5 text-right">
              <p className="font-display text-xl font-bold text-[#f7f3ea]">
                {STORE_CONTACT.brandAr}
              </p>
              <p className="text-xs tracking-[0.16em] text-[#c9a24b]">
                {STORE_CONTACT.brandEn}
              </p>
            </div>
          </div>

          <div className="text-xs text-[#b8ae9c] space-y-1">
            <p>{STORE_CONTACT.address}</p>
            <p>
              جميع الحقوق محفوظة © {new Date().getFullYear()} {STORE_CONTACT.brandAr}
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <a
              href={STORE_CONTACT.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#c8c0b0] hover:text-[#e0be6f] transition-colors"
            >
              Facebook
            </a>
            <span aria-hidden="true" className="text-[#c9a24b]/40">·</span>
            <a
              href={STORE_CONTACT.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#c8c0b0] hover:text-[#e0be6f] transition-colors"
            >
              TikTok
            </a>
            <span aria-hidden="true" className="text-[#c9a24b]/40">·</span>
            <button
              type="button"
              onClick={openAdminRoute}
              className="text-[#c8c0b0] hover:text-[#e0be6f] transition-colors"
            >
              لوحة الإدارة
            </button>
          </div>
        </div>
      </footer>

      {/* Floating TikTok Button (Fixed Bottom-Right on ALL views) */}
      <FloatingTikTokButton />

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={detailState?.product ?? null}
        categoryName={
          detailState ? getCategoryName(detailState.product.categoryId) : ''
        }
        initialSize={detailState?.initialSize ?? '50'}
        onClose={() => setDetailState(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onOrderCreated={() => {
          void fetchStore();
        }}
      />
    </div>
  );
}
