import React from 'react';
import { STORE_CONTACT } from '../types';

export function TikTokIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle authentic TikTok cyan offset */}
      <path
        d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-1.82-2.47V9.77a5.65 5.65 0 1 0 4.91 5.63V8.76a7.36 7.36 0 0 0 4.3 1.38V7.05a4.28 4.28 0 0 1-3.24-1.23Z"
        fill="#25F4EE"
        transform="translate(-0.7 -0.6)"
        opacity="0.92"
      />
      {/* Subtle authentic TikTok rose/magenta offset */}
      <path
        d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-1.82-2.47V9.77a5.65 5.65 0 1 0 4.91 5.63V8.76a7.36 7.36 0 0 0 4.3 1.38V7.05a4.28 4.28 0 0 1-3.24-1.23Z"
        fill="#FE2C55"
        transform="translate(0.7 0.6)"
        opacity="0.92"
      />
      {/* Official crisp white TikTok mark */}
      <path
        d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-1.82-2.47V9.77a5.65 5.65 0 1 0 4.91 5.63V8.76a7.36 7.36 0 0 0 4.3 1.38V7.05a4.28 4.28 0 0 1-3.24-1.23Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function TikTokIconMono({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-1.82-2.47V9.77a5.65 5.65 0 1 0 4.91 5.63V8.76a7.36 7.36 0 0 0 4.3 1.38V7.05a4.28 4.28 0 0 1-3.24-1.23Z" />
    </svg>
  );
}

export function FloatingTikTokButton() {
  return (
    <a
      href={STORE_CONTACT.tiktokUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="المحادثة عبر TikTok"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 group flex items-center gap-2.5 animate-tiktok-enter focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e0be6f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0b0d] rounded-full"
    >
      {/* Desktop luxury obsidian & gold pill */}
      <span className="hidden sm:inline-flex items-center gap-2.5 pl-4 pr-3.5 py-2.5 rounded-full bg-[#0d0d10]/95 border border-[#c9a24b]/45 text-[#f7f3ea] shadow-[0_14px_34px_rgba(0,0,0,0.72)] backdrop-blur-md transition-all duration-300 group-hover:border-[#e0be6f] group-hover:bg-[#141419] group-hover:-translate-y-0.5 whitespace-nowrap">
        <span
          className="w-2 h-2 rounded-full bg-[#e0be6f] shadow-[0_0_8px_rgba(224,190,111,0.85)]"
          aria-hidden="true"
        />
        <span className="flex flex-col leading-none text-right">
          <span className="text-[11px] text-[#c9a24b] font-medium mb-0.5">حساب المتجر الرسمي</span>
          <span className="text-sm font-bold text-[#f7f3ea] group-hover:text-[#f3dca0] transition-colors">
            المحادثة عبر TikTok
          </span>
        </span>
      </span>

      {/* Luxury obsidian & gold TikTok orb with subtle ambient halo */}
      <span className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full animate-soft-float shrink-0">
        {/* Ambient expanding halo */}
        <span
          className="absolute inset-0 rounded-full border border-[#e0be6f]/50 bg-[#c9a24b]/10 animate-tiktok-halo pointer-events-none"
          aria-hidden="true"
        />
        {/* Outer dark-gold bezel ring */}
        <span
          className="absolute -inset-1 rounded-full bg-[#0b0b0d]/95 border border-[#c9a24b]/55 shadow-[0_12px_28px_rgba(0,0,0,0.78)] transition-all duration-300 group-hover:border-[#e0be6f] group-hover:shadow-[0_16px_34px_rgba(201,162,75,0.28)] pointer-events-none"
          aria-hidden="true"
        />
        {/* Core TikTok luxury orb */}
        <span className="relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full tiktok-float-btn text-white">
          <span
            className="absolute inset-0 rounded-full ring-1 ring-white/15 pointer-events-none"
            aria-hidden="true"
          />
          <TikTokIcon className="w-6 h-6 sm:w-7 sm:h-7 drop-shadow-[0_1.5px_4px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-110" />
        </span>
      </span>
    </a>
  );
}
