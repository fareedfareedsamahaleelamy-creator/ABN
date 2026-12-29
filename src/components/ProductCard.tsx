import React, { useState } from 'react';
import { Check, ImageOff, ShoppingBag } from 'lucide-react';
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

interface ProductCardProps {
  product: Product;
  categoryName: string;
  highlighted?: boolean;
  onAddToCart: (product: Product, size: PerfumeSize, quantity: number) => void;
  onOpenDetail: (product: Product, initialSize: PerfumeSize) => void;
}

export function ProductCard({
  product,
  categoryName,
  highlighted = false,
  onAddToCart,
  onOpenDetail,
}: ProductCardProps) {
  const [selectedSize, setSelectedSize] = useState<PerfumeSize>('50');
  const [imgError, setImgError] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const isSimulated = product.categoryId === 'simulated';
  // Enforce: Originals NEVER use the store identity bottle as a product substitute.
  // For simulated products, respect a product-specific uploaded/assigned bottle image when present (e.g. Baccarat Rouge transparent PNG), otherwise use the unified store bottle.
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

  const currentPrice = selectedSize === '50' ? product.price50 : product.price100;
  const currentStock = selectedSize === '50' ? product.stock50 : product.stock100;
  const isAvailable = product.inStock && currentStock > 0;

  const orderMessage = buildProductOrderMessage(product.nameAr, selectedSize, 1, currentPrice);

  const handleAdd = () => {
    if (!isAvailable) return;
    onAddToCart(product, selectedSize, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article
      id={`product-${product.slug}`}
      className={`group flex flex-col bg-[#141418] rounded-xl border transition-all duration-200 overflow-hidden ${
        highlighted
          ? 'border-[#e0be6f] shadow-[0_0_0_1px_rgba(224,190,111,0.45),0_20px_45px_rgba(0,0,0,0.65)]'
          : 'border-[#c9a24b]/20 hover:border-[#c9a24b]/55 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(0,0,0,0.5)]'
      }`}
    >
      {/* Image Showcase Stage */}
      <button
        type="button"
        onClick={() => onOpenDetail(product, selectedSize)}
        className="relative aspect-[5/4] w-full flex items-center justify-center overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#c9a24b]"
        style={{
          background: hasCustomProductImage
            ? 'radial-gradient(circle at 50% 45%, rgba(201,162,75,0.18) 0%, rgba(20,20,24,0.96) 62%, #0c0c10 100%)'
            : '#0e0e12',
        }}
        aria-label={`عرض تفاصيل عطر ${product.nameAr}`}
      >
        {resolvedImageUrl && !imgError ? (
          <>
            <img
              src={resolveAssetUrl(resolvedImageUrl)}
              alt={isSimulated ? `زجاجة عطور ابن مصر - ${product.nameAr}` : product.nameAr}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className={
                hasCustomProductImage
                  ? 'h-[92%] w-auto max-w-[92%] object-contain object-center drop-shadow-[0_14px_26px_rgba(0,0,0,0.75)] transition-transform duration-300 group-hover:scale-[1.04]'
                  : isSimulated
                  ? 'w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]'
                  : 'w-full h-full object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03]'
              }
            />
            {isSimulated && !hasCustomProductImage && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(11,11,13,0.18) 0%, rgba(11,11,13,0) 28%, rgba(11,11,13,0) 70%, rgba(20,20,24,0.68) 100%)',
                }}
                aria-hidden="true"
              />
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-center gap-3 text-[#9d9586] p-6">
            <ImageOff className="w-10 h-10 stroke-[1.4] text-[#c9a24b]/60" />
            <span className="text-xs">صورة المنتج الحقيقية غير مرفوعة بعد</span>
          </div>
        )}
      </button>

      {/* Content */}
      <div className="flex-1 flex flex-col p-5 pt-4 gap-4 border-t border-[#c9a24b]/18">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#b8ae9c]">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              {!isSimulated && (
                <img
                  src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                  alt="هوية عطور ابن مصر"
                  className="w-5 h-5 rounded-sm object-cover object-center border border-[#c9a24b]/45 shrink-0"
                />
              )}
              <span className="truncate">{categoryName}</span>
            </span>
            <span className={isAvailable ? 'text-[#c9a24b] shrink-0' : 'text-[#9d9586] shrink-0'}>
              {isAvailable ? 'متوفر' : 'غير متوفر'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpenDetail(product, selectedSize)}
            className="block text-right w-full focus-visible:outline-none focus-visible:text-[#e0be6f]"
          >
            <h3 className="font-display text-2xl font-bold text-[#f7f3ea] leading-snug group-hover:text-[#e0be6f] transition-colors">
              {product.nameAr}
            </h3>
          </button>

          {product.description.trim().length > 0 && (
            <p className="text-sm text-[#c8c0b0] leading-relaxed line-clamp-2">
              {product.description}
            </p>
          )}
        </div>

        {/* Size Selector (Updates price dynamically) */}
        <div className="space-y-2.5 mt-auto">
          <div
            role="group"
            aria-label={`اختر حجم ${product.nameAr}`}
            className="grid grid-cols-2 gap-1.5 p-1 bg-[#0b0b0d] rounded-lg border border-[#c9a24b]/18"
          >
            <button
              type="button"
              onClick={() => setSelectedSize('50')}
              className={`py-2 px-3 rounded-md text-xs font-bold transition-colors whitespace-nowrap tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a24b] ${
                selectedSize === '50'
                  ? 'bg-[#c9a24b] text-[#0b0b0d]'
                  : 'text-[#c8c0b0] hover:text-[#f7f3ea]'
              }`}
            >
              50 مل
            </button>
            <button
              type="button"
              onClick={() => setSelectedSize('100')}
              className={`py-2 px-3 rounded-md text-xs font-bold transition-colors whitespace-nowrap tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a24b] ${
                selectedSize === '100'
                  ? 'bg-[#c9a24b] text-[#0b0b0d]'
                  : 'text-[#c8c0b0] hover:text-[#f7f3ea]'
              }`}
            >
              100 مل
            </button>
          </div>

          {/* Dynamic Price */}
          <div className="flex items-baseline justify-between gap-2 pt-1">
            <span className="text-xs text-[#b8ae9c]">السعر ({selectedSize} مل)</span>
            <span className="text-xl font-extrabold text-[#f7f3ea] tabular-nums">
              {currentPrice.toLocaleString('en-US')}{' '}
              <span className="text-xs font-medium text-[#c9a24b]">جنيه</span>
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-1 gap-2 pt-1">
          <button
            type="button"
            onClick={handleAdd}
            disabled={!isAvailable}
            className={`w-full py-2.5 px-4 rounded-md text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7f3ea] ${
              !isAvailable
                ? 'bg-[#23232a] text-[#8d867a] cursor-not-allowed'
                : justAdded
                ? 'bg-[#f7f3ea] text-[#0b0b0d]'
                : 'bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>تمت الإضافة للسلة</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>{isAvailable ? 'إضافة إلى السلة' : 'غير متوفر حاليًا'}</span>
              </>
            )}
          </button>

          <a
            href={STORE_CONTACT.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => copyTextToClipboard(orderMessage)}
            className="w-full py-2.5 px-4 rounded-md text-sm font-medium inline-flex items-center justify-center gap-2 border border-[#c9a24b]/40 text-[#f7f3ea] hover:bg-[#c9a24b]/12 hover:border-[#e0be6f] hover:text-[#f3dca0] transition-all active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e0be6f]"
          >
            <TikTokIcon className="w-4 h-4" />
            <span>المحادثة عبر TikTok</span>
          </a>
        </div>
      </div>
    </article>
  );
}
