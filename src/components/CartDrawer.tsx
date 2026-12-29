import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, Order, PerfumeSize } from '../types';
import {
  STORE_ASSETS,
  STORE_CONTACT,
  apiUrl,
  buildOrderMessage,
  copyTextToClipboard,
  isSafeMediaUrl,
  resolveAssetUrl,
} from '../types';
import { TikTokIcon } from './TikTokButton';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, size: PerfumeSize, delta: number) => void;
  onRemoveItem: (productId: string, size: PerfumeSize) => void;
  onClearCart: () => void;
  onOrderCreated: (order: Order) => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && step === 'success' && items.length > 0) {
      setStep('cart');
      setConfirmedOrder(null);
    }
  }, [isOpen, items.length, step]);

  if (!isOpen) return null;

  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const directCartOrderMessage = buildOrderMessage({
    items,
    total,
    customerName: customerName.trim() || undefined,
    customerPhone: customerPhone.trim() || undefined,
    customerAddress: customerAddress.trim() || undefined,
    notes: notes.trim() || undefined,
  });

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (customerName.trim().length < 2) {
      setError('يرجى إدخال الاسم بالكامل.');
      return;
    }
    if (!/^[0-9+\-\s]{8,20}$/.test(customerPhone.trim())) {
      setError('يرجى إدخال رقم هاتف صحيح.');
      return;
    }
    if (customerAddress.trim().length < 5) {
      setError('يرجى إدخال عنوان التوصيل بالتفصيل.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/orders'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerAddress: customerAddress.trim(),
          notes: notes.trim(),
          items: items.map((i) => ({
            productId: i.productId,
            size: i.size,
            quantity: i.quantity,
          })),
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setError(
          'تسجيل الطلبات داخل الموقع غير مفعّل على الاستضافة الثابتة حاليًا. يمكنك إرسال طلبك مباشرة عبر زر «المحادثة عبر TikTok».'
        );
        return;
      }
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || 'تعذر تسجيل الطلب. يرجى المحاولة مرة أخرى.');
        return;
      }
      setConfirmedOrder(data.order);
      onOrderCreated(data.order);
      onClearCart();
      setStep('success');
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setNotes('');
    } catch {
      setError('تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى أو إرسال الطلب عبر TikTok.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (step === 'success') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="سلة المشتريات"
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={handleClose}
      />

      <aside className="absolute top-0 left-0 bottom-0 w-full max-w-md bg-[#101014] border-r border-[#c9a24b]/25 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#c9a24b]/20 shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#c9a24b]" />
            <h2 className="font-display text-xl font-bold text-[#f7f3ea]">
              {step === 'cart'
                ? `سلة المشتريات (${totalCount})`
                : step === 'checkout'
                ? 'إتمام الطلب'
                : 'تم تسجيل الطلب'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="إغلاق السلة"
            className="w-9 h-9 rounded-md inline-flex items-center justify-center text-[#d9d1c2] hover:text-[#e0be6f]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 'success' && confirmedOrder ? (
            <div className="space-y-6 py-4 text-center">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#25d366]/15 border border-[#25d366]/40 flex items-center justify-center text-[#25d366]">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-2xl font-bold text-[#f7f3ea]">
                  تم حفظ طلبك بنجاح
                </h3>
                <p className="text-sm text-[#c8c0b0]">
                  رقم الطلب:{' '}
                  <span className="font-bold text-[#e0be6f] tabular-nums">
                    {confirmedOrder.orderNumber}
                  </span>
                </p>
              </div>

              <div className="bg-[#16161b] border border-[#c9a24b]/20 rounded-xl p-4 text-right space-y-3 text-sm">
                <div className="space-y-1.5 border-b border-[#c9a24b]/15 pb-3">
                  {confirmedOrder.items.map((item, idx) => (
                    <div
                      key={`${item.productId}-${item.size}-${idx}`}
                      className="flex items-center justify-between gap-2 text-[#e8e1d3]"
                    >
                      <span className="truncate">
                        {item.nameAr} ({item.size} مل) × {item.quantity}
                      </span>
                      <span className="tabular-nums shrink-0 text-[#c9a24b]">
                        {item.lineTotal.toLocaleString('en-US')} ج.م
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between font-bold text-base">
                  <span>الإجمالي</span>
                  <span className="text-[#e0be6f] tabular-nums">
                    {confirmedOrder.total.toLocaleString('en-US')} جنيه
                  </span>
                </div>
                <div className="text-xs text-[#b8ae9c] space-y-1 pt-2 border-t border-[#c9a24b]/15">
                  <p>العميل: {confirmedOrder.customerName}</p>
                  <p className="tabular-nums">الهاتف: {confirmedOrder.customerPhone}</p>
                  <p>العنوان: {confirmedOrder.customerAddress}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <a
                  href={STORE_CONTACT.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    copyTextToClipboard(
                      buildOrderMessage({
                        orderNumber: confirmedOrder.orderNumber,
                        customerName: confirmedOrder.customerName,
                        customerPhone: confirmedOrder.customerPhone,
                        customerAddress: confirmedOrder.customerAddress,
                        notes: confirmedOrder.notes,
                        items: confirmedOrder.items,
                        total: confirmedOrder.total,
                      })
                    )
                  }
                  className="w-full py-3 px-4 rounded-md bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <TikTokIcon className="w-5 h-5" />
                  <span>المحادثة عبر TikTok وإرسال الطلب</span>
                </a>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-2.5 px-4 rounded-md border border-[#c9a24b]/30 text-[#f7f3ea] hover:bg-[#1a1a21] text-sm font-medium transition-colors"
                >
                  العودة للتسوق
                </button>
              </div>
            </div>
          ) : step === 'checkout' ? (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-red-200 text-sm"
                >
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="checkout-name" className="block text-sm text-[#e8e1d3]">
                  الاسم بالكامل
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  maxLength={120}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="أدخل اسمك بالكامل"
                  className="w-full h-11 px-3.5 rounded-md bg-[#16161b] border border-[#c9a24b]/25 text-[#f7f3ea] placeholder:text-[#7c7568] focus:outline-none focus:border-[#e0be6f]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="checkout-phone" className="block text-sm text-[#e8e1d3]">
                  رقم الهاتف للتواصل
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  maxLength={30}
                  dir="ltr"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-11 px-3.5 rounded-md bg-[#16161b] border border-[#c9a24b]/25 text-[#f7f3ea] placeholder:text-[#7c7568] text-right focus:outline-none focus:border-[#e0be6f] tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="checkout-address" className="block text-sm text-[#e8e1d3]">
                  عنوان التوصيل
                </label>
                <textarea
                  id="checkout-address"
                  required
                  rows={2}
                  maxLength={300}
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="المحافظة، المركز/المدينة، القرية/الشارع"
                  className="w-full p-3 rounded-md bg-[#16161b] border border-[#c9a24b]/25 text-[#f7f3ea] placeholder:text-[#7c7568] focus:outline-none focus:border-[#e0be6f]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="checkout-notes" className="block text-sm text-[#e8e1d3]">
                  ملاحظات إضافية (اختياري)
                </label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أي تفاصيل أخرى حول التوصيل أو الطلب"
                  className="w-full p-3 rounded-md bg-[#16161b] border border-[#c9a24b]/25 text-[#f7f3ea] placeholder:text-[#7c7568] focus:outline-none focus:border-[#e0be6f]"
                />
              </div>

              <div className="bg-[#16161b] border border-[#c9a24b]/18 rounded-lg p-3.5 space-y-2 text-sm">
                <p className="text-xs text-[#c9a24b] font-medium">ملخص الطلب</p>
                {items.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="flex items-center justify-between gap-2 text-[#e8e1d3]"
                  >
                    <span className="truncate">
                      {item.nameAr} ({item.size} مل) × {item.quantity}
                    </span>
                    <span className="tabular-nums shrink-0">
                      {(item.unitPrice * item.quantity).toLocaleString('en-US')} ج.م
                    </span>
                  </div>
                ))}
              </div>
            </form>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-4 py-16">
              <div className="w-24 h-20 rounded-xl overflow-hidden border border-[#c9a24b]/40 bg-[#0b0b0d] shadow-lg">
                <img
                  src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                  alt="هوية عطور ابن مصر"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="space-y-1">
                <p className="font-display text-xl font-bold text-[#f7f3ea]">
                  سلة المشتريات فارغة
                </p>
                <p className="text-sm text-[#b8ae9c]">
                  تصفّح العطور واختر الحجم المناسب لإضافته إلى السلة.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="px-6 py-2.5 rounded-md bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm transition-colors"
              >
                تصفح العطور
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const isCustomSimulated =
                  item.categoryId === 'simulated' &&
                  isSafeMediaUrl(item.imageUrl) &&
                  item.imageUrl !== STORE_ASSETS.brandBottle;
                const imgSrc =
                  item.categoryId === 'simulated'
                    ? isSafeMediaUrl(item.imageUrl)
                      ? item.imageUrl
                      : STORE_ASSETS.bottlePng
                    : isSafeMediaUrl(item.imageUrl)
                    ? item.imageUrl
                    : '';
                return (
                  <li
                    key={`${item.productId}-${item.size}`}
                    className="flex gap-3.5 p-3 rounded-xl bg-[#16161b] border border-[#c9a24b]/18"
                  >
                    <div className="w-20 h-16 rounded-lg bg-[#0d0d11] overflow-hidden border border-[#c9a24b]/25 flex items-center justify-center shrink-0">
                      {imgSrc && (
                        <img
                          src={resolveAssetUrl(imgSrc)}
                          alt={item.nameAr}
                          referrerPolicy="no-referrer"
                          className={
                            item.categoryId === 'simulated' && !isCustomSimulated
                              ? 'w-full h-full object-cover object-center'
                              : 'h-full w-auto object-contain p-1'
                          }
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-bold text-[#f7f3ea] truncate">
                            {item.nameAr}
                          </h3>
                          <p className="text-xs text-[#b8ae9c] tabular-nums">
                            {item.size} مل · {item.unitPrice.toLocaleString('en-US')} جنيه
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId, item.size)}
                          aria-label={`حذف ${item.nameAr}`}
                          className="p-1 text-[#9d9586] hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 bg-[#0b0b0d] rounded-md p-0.5 border border-[#c9a24b]/20">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.size, -1)}
                            aria-label="تقليل الكمية"
                            className="w-7 h-7 rounded inline-flex items-center justify-center text-[#f7f3ea] hover:text-[#e0be6f]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.size, 1)}
                            aria-label="زيادة الكمية"
                            className="w-7 h-7 rounded inline-flex items-center justify-center text-[#f7f3ea] hover:text-[#e0be6f]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-bold text-[#e0be6f] tabular-nums">
                          {(item.unitPrice * item.quantity).toLocaleString('en-US')} جنيه
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {step !== 'success' && items.length > 0 && (
          <div className="p-5 border-t border-[#c9a24b]/20 bg-[#0d0d11] space-y-3 shrink-0">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[#c8c0b0]">الإجمالي الكلي</span>
              <span className="text-2xl font-extrabold text-[#e0be6f] tabular-nums">
                {total.toLocaleString('en-US')}{' '}
                <span className="text-sm font-medium text-[#f7f3ea]">جنيه</span>
              </span>
            </div>

            {step === 'cart' ? (
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full py-3 px-4 rounded-md bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm transition-colors"
                >
                  إتمام الطلب
                </button>
                <a
                  href={STORE_CONTACT.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => copyTextToClipboard(directCartOrderMessage)}
                  className="w-full py-2.5 px-4 rounded-md border border-[#c9a24b]/45 text-[#f7f3ea] hover:bg-[#c9a24b]/12 hover:border-[#e0be6f] hover:text-[#f3dca0] text-sm font-medium inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <TikTokIcon className="w-4 h-4" />
                  <span>المحادثة عبر TikTok</span>
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-md bg-[#c9a24b] hover:bg-[#e0be6f] disabled:opacity-60 text-[#0b0b0d] font-bold text-sm transition-colors"
                >
                  {submitting ? 'جاري تسجيل الطلب...' : 'تأكيد وحفظ الطلب'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep('cart');
                  }}
                  className="w-full py-2 px-4 rounded-md text-xs text-[#c8c0b0] hover:text-[#f7f3ea]"
                >
                  الرجوع إلى السلة
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
