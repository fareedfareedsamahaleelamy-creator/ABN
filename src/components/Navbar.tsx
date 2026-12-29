import React, { useState } from 'react';
import { Menu, Search, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import type { Product } from '../types';
import { STORE_ASSETS, STORE_CONTACT, resolveAssetUrl } from '../types';

export type NavTarget = 'home' | 'all' | 'originals' | 'simulated' | 'contact';

interface NavbarProps {
  products: Product[];
  cartCount: number;
  activeNav: NavTarget;
  onNavigateSection: (target: NavTarget) => void;
  onSelectProduct: (product: Product) => void;
  onOpenCart: () => void;
  onOpenAdmin: () => void;
  onOpenSearch: () => void;
}

const FIXED_PERFUME_ORDER = [
  { slug: 'baccarat-rouge', label: 'بكرات روج' },
  { slug: 'madawi-arabian-oud', label: 'مضاوي العربية للعود' },
  { slug: 'jimmy-choo', label: 'جمي شو' },
  { slug: 'sauvage', label: 'سوفاج' },
  { slug: 'invictus', label: 'إنفكتوس' },
  { slug: 'invictus-rouge', label: 'إنفكتوس روج' },
  { slug: 'accento', label: 'أكسنتو' },
  { slug: 'rosendo-mateu-5', label: 'روسيندو ماتيو 5' },
];

export function Navbar({
  products,
  cartCount,
  activeNav,
  onNavigateSection,
  onSelectProduct,
  onOpenCart,
  onOpenAdmin,
  onOpenSearch,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const sectionLinks: Array<{ id: NavTarget; label: string }> = [
    { id: 'home', label: 'الرئيسية' },
    { id: 'all', label: 'جميع العطور' },
    { id: 'originals', label: 'العطور الأصلية' },
    { id: 'simulated', label: 'محاكاة الأوريجينال' },
    { id: 'contact', label: 'تواصل معنا' },
  ];

  // Show the exact 8 ordered products first, plus any newly added simulated products
  const perfumeShortcutItems = React.useMemo(() => {
    const items: Array<{ label: string; product: Product }> = [];
    const seenIds = new Set<string>();
    for (const ref of FIXED_PERFUME_ORDER) {
      const match = products.find(
        (p) => p.slug === ref.slug || p.nameAr === ref.label
      );
      if (match && !seenIds.has(match.id)) {
        seenIds.add(match.id);
        items.push({ label: match.nameAr, product: match });
      }
    }
    for (const p of products) {
      if (p.categoryId === 'simulated' && !seenIds.has(p.id)) {
        seenIds.add(p.id);
        items.push({ label: p.nameAr, product: p });
      }
    }
    return items;
  }, [products]);

  const handleSectionClick = (id: NavTarget) => {
    setMobileOpen(false);
    onNavigateSection(id);
  };

  const handleProductClick = (product: Product) => {
    setMobileOpen(false);
    onSelectProduct(product);
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#0b0b0d]/95 backdrop-blur-md border-b border-[#c9a24b]/20">
        {/* Main Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Wordmark with Unified Identity Bottle */}
          <button
            type="button"
            onClick={() => handleSectionClick('home')}
            className="flex items-center gap-3 text-right shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a24b] rounded-sm"
            aria-label={STORE_CONTACT.brandAr}
          >
            <span className="w-10 h-10 rounded-md overflow-hidden border border-[#c9a24b]/55 bg-[#0b0b0d] shrink-0 shadow-[0_2px_10px_rgba(201,162,75,0.25)]">
              <img
                src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                alt={`هوية ${STORE_CONTACT.brandAr}`}
                className="w-full h-full object-cover object-center"
              />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-display text-lg sm:text-xl font-bold text-[#f7f3ea] whitespace-nowrap">
                {STORE_CONTACT.brandAr}
              </span>
              <span className="text-[10px] tracking-[0.18em] text-[#c9a24b] font-medium whitespace-nowrap">
                {STORE_CONTACT.brandEn}
              </span>
            </span>
          </button>

          {/* Desktop Primary Links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
          >
            {sectionLinks.map((link) => {
              const isActive = activeNav === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleSectionClick(link.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a24b] rounded-sm ${
                    isActive
                      ? 'text-[#e0be6f]'
                      : 'text-[#d9d1c2] hover:text-[#f7f3ea]'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span className="absolute bottom-0 inset-x-0 h-[1.5px] bg-[#c9a24b]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="بحث عن عطر"
              className="w-10 h-10 inline-flex items-center justify-center text-[#d9d1c2] hover:text-[#e0be6f] transition-colors rounded-md hover:bg-[#1a1a21] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a24b]"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              aria-label="لوحة الإدارة"
              title="لوحة الإدارة"
              className="w-10 h-10 inline-flex items-center justify-center text-[#d9d1c2] hover:text-[#e0be6f] transition-colors rounded-md hover:bg-[#1a1a21] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a24b]"
            >
              <ShieldCheck className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`سلة المشتريات (${cartCount} منتج)`}
              className="relative h-10 px-3 inline-flex items-center gap-2 bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7f3ea]"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              <span className="hidden sm:inline">السلة</span>
              <span className="tabular-nums min-w-[20px] h-5 px-1 inline-flex items-center justify-center rounded-sm bg-[#0b0b0d] text-[#e0be6f] text-xs font-bold">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="فتح القائمة"
              className="lg:hidden w-10 h-10 inline-flex items-center justify-center text-[#f7f3ea] hover:text-[#e0be6f] rounded-md border border-[#c9a24b]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a24b]"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Desktop Direct Perfume Shortcuts Strip */}
        {perfumeShortcutItems.length > 0 && (
          <div className="hidden lg:block border-t border-[#c9a24b]/15 bg-[#101014]/95">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 h-10 flex items-center justify-center gap-5 overflow-x-auto">
              {perfumeShortcutItems.map((item) => (
                <button
                  key={item.product.id}
                  type="button"
                  onClick={() => handleProductClick(item.product)}
                  className="text-xs font-medium text-[#c8c0b0] hover:text-[#e0be6f] transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-none focus-visible:text-[#e0be6f]"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Mobile RTL Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="قائمة التنقل"
        >
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute top-0 right-0 bottom-0 w-[85vw] max-w-sm bg-[#101014] border-l border-[#c9a24b]/25 shadow-2xl flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#c9a24b]/20">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-md overflow-hidden border border-[#c9a24b]/50 bg-[#0b0b0d] shrink-0">
                  <img
                    src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                    alt={`هوية ${STORE_CONTACT.brandAr}`}
                    className="w-full h-full object-cover object-center"
                  />
                </span>
                <div className="flex flex-col leading-tight">
                  <span className="font-display text-lg font-bold text-[#f7f3ea]">
                    {STORE_CONTACT.brandAr}
                  </span>
                  <span className="text-[10px] tracking-[0.16em] text-[#c9a24b]">
                    {STORE_CONTACT.brandEn}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="إغلاق القائمة"
                className="w-10 h-10 inline-flex items-center justify-center text-[#d9d1c2] hover:text-[#e0be6f] rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-6 space-y-7">
              <div>
                <p className="text-xs font-medium text-[#c9a24b] mb-3">
                  أقسام المتجر
                </p>
                <div className="flex flex-col divide-y divide-[#c9a24b]/10">
                  {sectionLinks.map((link) => (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => handleSectionClick(link.id)}
                      className={`py-3 text-right text-base font-medium transition-colors flex items-center justify-between ${
                        activeNav === link.id
                          ? 'text-[#e0be6f]'
                          : 'text-[#f7f3ea] hover:text-[#e0be6f]'
                      }`}
                    >
                      <span>{link.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {perfumeShortcutItems.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#c9a24b] mb-3">
                    عطور محاكاة الأوريجينال
                  </p>
                  <div className="flex flex-col divide-y divide-[#c9a24b]/10">
                    {perfumeShortcutItems.map((item) => (
                      <button
                        key={item.product.id}
                        type="button"
                        onClick={() => handleProductClick(item.product)}
                        className="py-2.5 text-right text-sm text-[#d9d1c2] hover:text-[#e0be6f] transition-colors flex items-center justify-between"
                      >
                        <span>{item.label}</span>
                        <span className="text-xs text-[#9d9586] tabular-nums">
                          من {item.product.price50} ج.م
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-[#c9a24b]/15">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAdmin();
                  }}
                  className="w-full py-3 px-4 rounded-md border border-[#c9a24b]/35 text-[#e0be6f] hover:bg-[#c9a24b]/10 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>لوحة الإدارة</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
