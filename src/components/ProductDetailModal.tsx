import React, { useEffect, useState } from 'react';
import { Check, ImageOff, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { PerfumeSize, Product } from '../types';
import {
  STORE_ASSETS,
  STORE_CONTACT,
  buildProductOrderMessage,
  copyTextToClipboard,
  isSafeMediaUrl,
  resolveAssetUrl,
} from '../types';
import { TikTokIcon } from './TikTokButton';

interface ProductDetailModalProps {
  product: Product | null;
  categoryName: string;
  initialSize: PerfumeSize;
  onClose: () => void;
  onAddToCart: (product: Product, size: PerfumeSize, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  categoryName,
  initialSize,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [size, setSize] = useState<PerfumeSize>(initialSize);
  const [quantity, setQuantity] = useState(1);
  const [imgError, setImgError] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setSize(initialSize);
    setQuantity(1);
    setImgError(false);
    setAdded(false);
  }, [product, initialSize]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const isSimulated = product.categoryId === 'simulated';
  const hasCustomProductImage =
    isSimulated &&
    isSafeMediaUrl(product.imageUrl) &&
    product.imageUrl !== STORE_ASSETS.brandBottle;
  const resolvedImageUrl = isSimulated
    ? isSafeMediaUrl(product.imageUrl)
      ? product.imageUrl
      : STORE_ASSETS.bottlePng
    : isSafeMediaUrl(product.imageUrl) && product.imageUrl !== STORE_ASSETS.bottlePng
    ? product.imageUrl
    : '';

  const unitPrice = size === '50' ? product.price50 : product.price100;
  const stock = size === '50' ? product.stock50 : product.stock100;
  const available = product.inStock && stock > 0;
  const total = unitPrice * quantity;

  const orderMessage = buildProductOrderMessage(product.nameAr, size, quantity, unitPrice);

  const handleAdd = () => {
    if (!available) return;
    onAddToCart(product, size, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`تفاصيل عطر ${product.nameAr}`}
    >
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-3xl bg-[#121216] border border-[#c9a24b]/30 rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 max-h-[92vh]">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="absolute top-3 left-3 z-10 w-10 h-10 inline-flex items-center justify-center rounded-full bg-[#0b0b0d]/85 text-[#f7f3ea] hover:text-[#e0be6f] border border-[#c9a24b]/30 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Image */}
        <div
          className="relative flex items-center justify-center min-h-[280px] md:min-h-[460px] overflow-hidden"
          style={{
            background: hasCustomProductImage
              ? 'radial-gradient(circle at 50% 45%, rgba(201,162,75,0.2) 0%, #141418 65%, #0c0c10 100%)'
              : '#0e0e12',
          }}
        >
          {resolvedImageUrl && !imgError ? (
            <>
              <img
                src={resolveAssetUrl(resolvedImageUrl)}
                alt={isSimulated ? `زجاجة عطور ابن مصر - ${product.nameAr}` : product.nameAr}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className={
                  hasCustomProductImage
                    ? 'max-h-[400px] w-auto max-w-[90%] object-contain object-center p-4 drop-shadow-[0_22px_36px_rgba(0,0,0,0.8)]'
                    : isSimulated
                    ? 'w-full h-full object-cover object-center'
                    : 'max-h-[380px] w-auto object-contain p-6'
                }
              />
              {isSimulated && !hasCustomProductImage && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(11,11,13,0.16) 0%, rgba(11,11,13,0) 30%, rgba(11,11,13,0) 72%, rgba(11,11,13,0.55) 100%)',
                  }}
                  aria-hidden="true"
                />
              )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 text-[#9d9586] p-8">
              <ImageOff className="w-12 h-12 text-[#c9a24b]/60" />
              <span className="text-sm">صورة المنتج غير مرفوعة بعد</span>
            </div>
          )}
        </div>

        {/* Details & Purchase Module */}
        <div className="p-6 sm:p-8 flex flex-col gap-5 overflow-y-auto">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#c9a24b]">
              <span>{categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>{available ? 'متوفر' : 'غير متوفر'}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#f7f3ea] leading-tight">
              {product.nameAr}
            </h2>
            {product.nameEn && (
              <p className="text-xs tracking-[0.12em] text-[#9d9586]">{product.nameEn}</p>
            )}
            <div className="flex items-center gap-2.5 pt-2">
              <img
                src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                alt="هوية عطور ابن مصر"
                className="w-7 h-7 rounded-sm object-cover object-center border border-[#c9a24b]/45 shrink-0"
              />
              <span className="text-xs text-[#c8c0b0]">
                {isSimulated
                  ? 'يُعبّأ في زجاجة عطور ابن مصر – EBN MASR PERFUMES'
                  : 'يُقدَّم عبر متجر عطور ابن مصر – EBN MASR PERFUMES'}
              </span>
            </div>
            {product.description.trim().length > 0 && (
              <p className="text-sm text-[#c8c0b0] leading-relaxed pt-2">
                {product.description}
              </p>
            )}
          </div>

          {/* Size Selection */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#b8ae9c]">اختر الحجم</p>
            <div className="grid grid-cols-2 gap-2.5">
              {(['50', '100'] as PerfumeSize[]).map((sz) => {
                const priceForSz = sz === '50' ? product.price50 : product.price100;
                const active = size === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setSize(sz);
                      setQuantity(1);
                    }}
                    className={`p-3 rounded-lg border text-right transition-colors ${
                      active
                        ? 'bg-[#c9a24b]/15 border-[#e0be6f] text-[#f7f3ea]'
                        : 'bg-[#0b0b0d] border-[#c9a24b]/20 text-[#c8c0b0] hover:border-[#c9a24b]/50'
                    }`}
                  >
                    <div className="text-sm font-bold tabular-nums">{sz} مل</div>
                    <div className="text-xs text-[#e0be6f] mt-0.5 tabular-nums">
                      {priceForSz.toLocaleString('en-US')} جنيه
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity */}
          <div className="flex items-center justify-between gap-4 py-3 border-y border-[#c9a24b]/15">
            <span className="text-sm text-[#c8c0b0]">الكمية</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="تقليل الكمية"
                className="w-9 h-9 rounded-md border border-[#c9a24b]/30 inline-flex items-center justify-center text-[#f7f3ea] hover:border-[#e0be6f]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center font-bold text-base tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, stock), q + 1))}
                aria-label="زيادة الكمية"
                className="w-9 h-9 rounded-md border border-[#c9a24b]/30 inline-flex items-center justify-center text-[#f7f3ea] hover:border-[#e0be6f]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Total */}
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-[#b8ae9c]">الإجمالي</span>
            <span className="text-2xl font-extrabold text-[#e0be6f] tabular-nums">
              {total.toLocaleString('en-US')}{' '}
              <span className="text-sm font-medium text-[#f7f3ea]">جنيه</span>
            </span>
          </div>

          {/* CTAs */}
          <div className="grid grid-cols-1 gap-2.5 mt-auto">
            <button
              type="button"
              onClick={handleAdd}
              disabled={!available}
              className={`w-full py-3 px-4 rounded-md text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                !available
                  ? 'bg-[#23232a] text-[#8d867a] cursor-not-allowed'
                  : added
                  ? 'bg-[#f7f3ea] text-[#0b0b0d]'
                  : 'bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d]'
              }`}
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>تمت الإضافة إلى السلة</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>{available ? 'إضافة إلى السلة' : 'غير متوفر حاليًا'}</span>
                </>
              )}
            </button>
            <a
              href={STORE_CONTACT.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => copyTextToClipboard(orderMessage)}
              className="w-full py-3 px-4 rounded-md text-sm font-medium inline-flex items-center justify-center gap-2 border border-[#c9a24b]/45 text-[#f7f3ea] hover:bg-[#c9a24b]/12 hover:border-[#e0be6f] hover:text-[#f3dca0] transition-all active:scale-[0.98]"
            >
              <TikTokIcon className="w-4 h-4" />
              <span>المحادثة عبر TikTok بالتفاصيل</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
