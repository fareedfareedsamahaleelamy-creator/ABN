import React, { useState } from 'react';
import { ExternalLink, MapPin, Phone, Send } from 'lucide-react';
import { STORE_ASSETS, STORE_CONTACT, copyTextToClipboard, resolveAssetUrl } from '../types';
import { TikTokIcon } from './TikTokButton';

export function ContactSection() {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');

  const quickMessage = [
    `مرحبًا ${STORE_CONTACT.brandAr}`,
    name.trim() ? `الاسم: ${name.trim()}` : '',
    message.trim() || 'أرغب في الاستفسار عن العطور المتوفرة.',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <section
      id="contact"
      className="relative py-20 sm:py-24 border-t border-[#c9a24b]/20 bg-[#0d0d11]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium text-[#c9a24b]">تواصل معنا</p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#f7f3ea] leading-tight">
              نسعد بخدمتكم وطلباتكم
            </h2>
            <p className="text-base text-[#c8c0b0] leading-relaxed">
              تواصل معنا مباشرة عبر TikTok للطلبات والاستفسارات أو تابع صفحاتنا الرسمية.
            </p>
          </div>
          <div className="flex items-center gap-4 p-3 rounded-xl bg-[#141418] border border-[#c9a24b]/30 self-start md:self-auto shrink-0">
            <div className="w-24 aspect-[5/4] rounded-lg overflow-hidden border border-[#c9a24b]/40 bg-[#0b0b0d]">
              <img
                src={resolveAssetUrl(STORE_ASSETS.brandBottle)}
                alt={`زجاجة ${STORE_CONTACT.brandAr}`}
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="pl-2 space-y-0.5">
              <p className="font-display text-lg font-bold text-[#f7f3ea]">
                {STORE_CONTACT.brandAr}
              </p>
              <p className="text-[11px] tracking-[0.14em] text-[#c9a24b]">
                {STORE_CONTACT.brandEn}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Contact Details */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* TikTok Chat */}
            <a
              href={STORE_CONTACT.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-6 rounded-xl bg-[#141418] border border-[#c9a24b]/25 hover:border-[#e0be6f] transition-colors flex flex-col justify-between gap-4"
            >
              <div className="w-11 h-11 rounded-full bg-[#0b0b0d] border border-[#c9a24b]/45 flex items-center justify-center">
                <TikTokIcon className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-[#b8ae9c]">المحادثة المباشرة</p>
                <p
                  className="text-lg font-bold text-[#f7f3ea] group-hover:text-[#e0be6f] transition-colors text-right"
                  dir="ltr"
                >
                  @mostafaazmi26
                </p>
                <p className="text-xs text-[#c9a24b] inline-flex items-center gap-1 pt-1">
                  <span>المحادثة عبر TikTok</span>
                  <ExternalLink className="w-3 h-3" />
                </p>
              </div>
            </a>

            {/* Direct Phone */}
            <a
              href={`tel:${STORE_CONTACT.phone}`}
              className="group p-6 rounded-xl bg-[#141418] border border-[#c9a24b]/20 hover:border-[#c9a24b]/60 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="w-11 h-11 rounded-full bg-[#c9a24b]/15 text-[#e0be6f] flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-[#b8ae9c]">رقم المتجر</p>
                <p
                  className="text-lg font-bold text-[#f7f3ea] group-hover:text-[#e0be6f] transition-colors tabular-nums text-right"
                  dir="ltr"
                >
                  {STORE_CONTACT.phone}
                </p>
                <p className="text-xs text-[#b8ae9c] pt-1">مكالمات هاتفية</p>
              </div>
            </a>

            {/* Address */}
            <div className="sm:col-span-2 p-6 rounded-xl bg-[#141418] border border-[#c9a24b]/20 flex items-start gap-4">
              <div className="w-11 h-11 rounded-full bg-[#c9a24b]/15 text-[#e0be6f] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs text-[#b8ae9c]">العنوان</p>
                <p className="text-base sm:text-lg font-medium text-[#f7f3ea] leading-relaxed">
                  {STORE_CONTACT.address}
                </p>
              </div>
            </div>

            {/* Social Links */}
            <a
              href={STORE_CONTACT.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-5 rounded-xl bg-[#141418] border border-[#c9a24b]/20 hover:border-[#c9a24b]/60 transition-colors flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-[#1877f2]/15 text-[#5b9ff9] flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
                    <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.6V3.9c-.3 0-1.3-.1-2.5-.1-2.4 0-4.1 1.5-4.1 4.2V10H7.4v3H10v8h3.5z" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-[#f7f3ea] group-hover:text-[#e0be6f] transition-colors">
                    Facebook
                  </p>
                  <p className="text-xs text-[#b8ae9c]">تابع صفحة عطور ابن مصر</p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-[#9d9586] group-hover:text-[#e0be6f]" />
            </a>

            <a
              href={STORE_CONTACT.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-5 rounded-xl bg-[#141418] border border-[#c9a24b]/20 hover:border-[#c9a24b]/60 transition-colors flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-[#f7f3ea]/10 text-[#f7f3ea] flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-[#f7f3ea] group-hover:text-[#e0be6f] transition-colors">
                    TikTok
                  </p>
                  <p className="text-xs text-[#b8ae9c]">@mostafaazmi26</p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-[#9d9586] group-hover:text-[#e0be6f]" />
            </a>
          </div>

          {/* Quick TikTok Inquiry */}
          <form
            onSubmit={(e) => e.preventDefault()}
            className="lg:col-span-5 p-6 sm:p-8 rounded-xl bg-[#141418] border border-[#c9a24b]/25 flex flex-col gap-5 justify-between"
          >
            <div className="space-y-1.5">
              <h3 className="font-display text-2xl font-bold text-[#f7f3ea]">
                رسالة سريعة عبر TikTok
              </h3>
              <p className="text-sm text-[#b8ae9c]">
                اكتب استفسارك ليتم نسخه تلقائيًا ثم ينتقل بك مباشرة إلى حساب TikTok الرسمي للمتجر.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="contact-name" className="block text-sm text-[#e8e1d3]">
                  الاسم
                </label>
                <input
                  id="contact-name"
                  type="text"
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="اسمك الكريم"
                  className="w-full h-11 px-3.5 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea] placeholder:text-[#7c7568] focus:outline-none focus:border-[#e0be6f]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="contact-msg" className="block text-sm text-[#e8e1d3]">
                  استفسارك أو طلبك
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="اكتب اسم العطر والحجم أو سؤالك..."
                  className="w-full p-3.5 rounded-md bg-[#0b0b0d] border border-[#c9a24b]/25 text-[#f7f3ea] placeholder:text-[#7c7568] focus:outline-none focus:border-[#e0be6f]"
                />
              </div>
            </div>

            <a
              href={STORE_CONTACT.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => copyTextToClipboard(quickMessage)}
              className="w-full py-3 px-4 rounded-md bg-[#c9a24b] hover:bg-[#e0be6f] text-[#0b0b0d] font-bold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
            >
              <Send className="w-4 h-4" />
              <span>المحادثة عبر TikTok</span>
            </a>
          </form>
        </div>
      </div>
    </section>
  );
}
