import React from 'react';
import {
  Activity,
  Award,
  Clock,
  Eye,
  Globe,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AdminAnalyticsResponse, AnalyticsRange } from '../types';

const RANGE_LABELS: Record<AnalyticsRange, string> = {
  today: 'اليوم',
  '7d': 'آخر 7 أيام',
  '30d': 'آخر 30 يومًا',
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

function formatMoney(value: number): string {
  return `${Math.round(value).toLocaleString('en-US')} ج.م`;
}

function translatePageLabel(page: string): string {
  if (page === '/' || page === '') return 'الصفحة الرئيسية';
  if (page.startsWith('/product/')) {
    return `منتج: ${decodeURIComponent(page.replace('/product/', ''))}`;
  }
  return page;
}

interface OverviewProps {
  analytics: AdminAnalyticsResponse | null;
  loading: boolean;
  range: AnalyticsRange;
}

export function AdminOverviewSection({ analytics, loading, range }: OverviewProps) {
  if (loading && !analytics) {
    return (
      <div className="p-12 text-center rounded-2xl bg-[#141418] border border-[#c9a24b]/20 text-[#c8c0b0]">
        جاري تحميل الإحصائيات الفعلية من الخادم...
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="p-12 text-center rounded-2xl bg-[#141418] border border-[#c9a24b]/20 text-[#c8c0b0]">
        لا تتوفر بيانات إحصائية حاليًا. اضغط «تحديث البيانات» لإعادة المحاولة.
      </div>
    );
  }

  const hasVisitSeriesData = analytics.visits.series.some((p) => p.visits > 0);
  const hasSalesSeriesData = analytics.sales.series.some((p) => p.orders > 0 || p.sales > 0);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/25 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#c8c0b0]">إجمالي الزيارات</span>
            <span className="w-9 h-9 rounded-lg bg-[#c9a24b]/12 border border-[#c9a24b]/30 inline-flex items-center justify-center text-[#e0be6f]">
              <Eye className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#f7f3ea] tabular-nums">
            {analytics.visits.totalAllTime.toLocaleString('en-US')}
          </p>
          <p className="text-xs text-[#a89f8e] tabular-nums">
            زوار فريدون: {analytics.visits.uniqueAllTime.toLocaleString('en-US')} · {RANGE_LABELS[range]}: {analytics.visits.inRange.toLocaleString('en-US')}
          </p>
        </div>

        <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/25 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#c8c0b0]">الزيارات حسب الفترة</span>
            <span className="w-9 h-9 rounded-lg bg-[#c9a24b]/12 border border-[#c9a24b]/30 inline-flex items-center justify-center text-[#e0be6f]">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#f7f3ea] tabular-nums">
            {analytics.visits.today.toLocaleString('en-US')}
            <span className="text-xs font-normal text-[#c8c0b0] mr-2">اليوم</span>
          </p>
          <p className="text-xs text-[#a89f8e] tabular-nums">
            7 أيام: {analytics.visits.last7Days.toLocaleString('en-US')} · 30 يومًا: {analytics.visits.last30Days.toLocaleString('en-US')}
          </p>
        </div>

        <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/25 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#c8c0b0]">إجمالي المبيعات</span>
            <span className="w-9 h-9 rounded-lg bg-[#c9a24b]/12 border border-[#c9a24b]/30 inline-flex items-center justify-center text-[#e0be6f]">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#e0be6f] tabular-nums">
            {formatMoney(analytics.sales.totalSales)}
          </p>
          <p className="text-xs text-[#a89f8e] tabular-nums">
            مكتملة: {formatMoney(analytics.sales.deliveredSales)} · خلال الفترة: {formatMoney(analytics.sales.inRangeSales)}
          </p>
        </div>

        <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/25 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#c8c0b0]">إجمالي الطلبات</span>
            <span className="w-9 h-9 rounded-lg bg-[#c9a24b]/12 border border-[#c9a24b]/30 inline-flex items-center justify-center text-[#e0be6f]">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <p className="text-3xl font-bold text-[#f7f3ea] tabular-nums">
            {analytics.sales.orderCount.toLocaleString('en-US')}
          </p>
          <p className="text-xs text-[#a89f8e] tabular-nums">
            جديدة: {analytics.sales.byStatus.new} · قيد التجهيز: {analytics.sales.byStatus.preparing} · ملغاة: {analytics.sales.byStatus.cancelled}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Visits Area Chart */}
        <div className="rounded-2xl bg-[#141418] border border-[#c9a24b]/22 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-bold text-[#f7f3ea]">
                حركة الزيارات عبر الزمن
              </h3>
              <p className="text-xs text-[#a89f8e] mt-0.5">
                البيانات الفعلية المسجّلة خلال {RANGE_LABELS[range]}
              </p>
            </div>
            <Activity className="w-5 h-5 text-[#c9a24b] shrink-0" />
          </div>

          {hasVisitSeriesData ? (
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.visits.series} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="goldVisitFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c9a24b" stopOpacity={0.42} />
                      <stop offset="95%" stopColor="#c9a24b" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="ivoryUniqueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f7f3ea" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#f7f3ea" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(201,162,75,0.12)" />
                  <XAxis dataKey="label" stroke="#9d9586" fontSize={11} tickLine={false} />
                  <YAxis stroke="#9d9586" fontSize={11} allowDecimals={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0e0e12',
                      borderColor: 'rgba(201,162,75,0.4)',
                      borderRadius: '10px',
                      color: '#f7f3ea',
                      fontSize: '12px',
                    }}
                    formatter={(val, name) => [
                      val,
                      name === 'visits' ? 'الزيارات' : 'الزوار الفريدون',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="visits"
                    stroke="#e0be6f"
                    strokeWidth={2}
                    fill="url(#goldVisitFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="uniqueVisitors"
                    stroke="#d9d1c2"
                    strokeWidth={1.5}
                    fill="url(#ivoryUniqueFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 rounded-xl bg-[#0e0e12] border border-dashed border-[#c9a24b]/20 flex flex-col items-center justify-center text-center px-6 gap-2">
              <Eye className="w-7 h-7 text-[#c9a24b]/55" />
              <p className="text-sm font-medium text-[#d9d1c2]">لا توجد زيارات مسجّلة خلال هذه الفترة بعد</p>
              <p className="text-xs text-[#9d9586]">
                سيبدأ الرسم البياني بالظهور تلقائيًا بمجرد زيارة المتجر من العملاء دون أي بيانات وهمية.
              </p>
            </div>
          )}
        </div>

        {/* Sales Bar Chart */}
        <div className="rounded-2xl bg-[#141418] border border-[#c9a24b]/22 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-bold text-[#f7f3ea]">
                المبيعات الفعلية عبر الزمن
              </h3>
              <p className="text-xs text-[#a89f8e] mt-0.5">
                محسوبة حصريًا من الطلبات المسجّلة غير الملغاة ({RANGE_LABELS[range]})
              </p>
            </div>
            <TrendingUp className="w-5 h-5 text-[#c9a24b] shrink-0" />
          </div>

          {hasSalesSeriesData ? (
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.sales.series} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(201,162,75,0.12)" />
                  <XAxis dataKey="label" stroke="#9d9586" fontSize={11} tickLine={false} />
                  <YAxis stroke="#9d9586" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0e0e12',
                      borderColor: 'rgba(201,162,75,0.4)',
                      borderRadius: '10px',
                      color: '#f7f3ea',
                      fontSize: '12px',
                    }}
                    formatter={(val, name) => [
                      name === 'sales' ? `${Number(val).toLocaleString('en-US')} ج.م` : val,
                      name === 'sales' ? 'قيمة المبيعات' : 'عدد الطلبات',
                    ]}
                  />
                  <Bar dataKey="sales" fill="#c9a24b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 rounded-xl bg-[#0e0e12] border border-dashed border-[#c9a24b]/20 flex flex-col items-center justify-center text-center px-6 gap-2">
              <ShoppingBag className="w-7 h-7 text-[#c9a24b]/55" />
              <p className="text-sm font-medium text-[#d9d1c2]">لا توجد طلبات مسجّلة خلال هذه الفترة بعد</p>
              <p className="text-xs text-[#9d9586]">
                لا يتم احتساب الزيارات أو الإضافات للسلة كمبيعات — ستظهر القيم فقط عند إتمام طلبات حقيقية.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Breakdown Lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Top Pages */}
        <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/20 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-[#f7f3ea]">أكثر الصفحات زيارة</h4>
            <Globe className="w-4 h-4 text-[#c9a24b]" />
          </div>
          {analytics.visits.topPages.length === 0 ? (
            <p className="text-xs text-[#9d9586] py-4">لا توجد بيانات بعد.</p>
          ) : (
            <ul className="divide-y divide-[#c9a24b]/10 text-xs">
              {analytics.visits.topPages.map((row) => (
                <li key={row.page} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#d9d1c2] truncate">{translatePageLabel(row.page)}</span>
                  <span className="text-[#e0be6f] font-bold tabular-nums shrink-0">{row.views}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Most Viewed Perfumes */}
        <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/20 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-[#f7f3ea]">الأكثر مشاهدة</h4>
            <Eye className="w-4 h-4 text-[#c9a24b]" />
          </div>
          {analytics.visits.topProducts.length === 0 ? (
            <p className="text-xs text-[#9d9586] py-4">لا توجد مشاهدات منتجات مسجّلة بعد.</p>
          ) : (
            <ul className="divide-y divide-[#c9a24b]/10 text-xs">
              {analytics.visits.topProducts.map((row) => (
                <li key={row.productId} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#d9d1c2] truncate">{row.nameAr}</span>
                  <span className="text-[#e0be6f] font-bold tabular-nums shrink-0">{row.views}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Traffic Sources */}
        <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/20 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-[#f7f3ea]">مصادر الزيارات</h4>
            <Activity className="w-4 h-4 text-[#c9a24b]" />
          </div>
          {analytics.visits.sources.length === 0 ? (
            <p className="text-xs text-[#9d9586] py-4">لا توجد مصادر زيارات بعد.</p>
          ) : (
            <ul className="divide-y divide-[#c9a24b]/10 text-xs">
              {analytics.visits.sources.map((row) => (
                <li key={row.source} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#d9d1c2] truncate">{row.source}</span>
                  <span className="text-[#e0be6f] font-bold tabular-nums shrink-0">{row.visits}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Top Selling Perfumes */}
        <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/20 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-[#f7f3ea]">الأكثر مبيعًا</h4>
            <Award className="w-4 h-4 text-[#c9a24b]" />
          </div>
          {analytics.sales.topProducts.length === 0 ? (
            <p className="text-xs text-[#9d9586] py-4">لا توجد مبيعات مسجّلة بعد.</p>
          ) : (
            <ul className="divide-y divide-[#c9a24b]/10 text-xs">
              {analytics.sales.topProducts.map((row) => (
                <li key={row.productId} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#d9d1c2] truncate">{row.nameAr}</span>
                  <span className="text-[#e0be6f] font-bold tabular-nums shrink-0">
                    {row.quantity}× ({row.revenue.toLocaleString('en-US')})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

interface SecurityProps {
  analytics: AdminAnalyticsResponse | null;
  loading: boolean;
}

export function AdminSecurityLogsSection({ analytics, loading }: SecurityProps) {
  if (loading && !analytics) {
    return (
      <div className="p-12 text-center rounded-2xl bg-[#141418] border border-[#c9a24b]/20 text-[#c8c0b0]">
        جاري تحميل سجل الأمان وتسجيلات الدخول...
      </div>
    );
  }

  const security = analytics?.security;

  return (
    <div className="space-y-6">
      {/* Security KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/25 p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#c8c0b0]">حسابات المالك المسجّلة</span>
            <ShieldCheck className="w-4 h-4 text-[#e0be6f]" />
          </div>
          <p className="text-3xl font-bold text-[#f7f3ea] tabular-nums">
            {security?.ownerAccountsCount ?? 0}
          </p>
          <p className="text-xs text-[#9d9586]">حساب مدير واحد فقط (لا يوجد تسجيل عام)</p>
        </div>

        <div className="rounded-xl bg-[#141418] border border-[#c9a24b]/25 p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#c8c0b0]">إجمالي محاولات الدخول</span>
            <Clock className="w-4 h-4 text-[#e0be6f]" />
          </div>
          <p className="text-3xl font-bold text-[#f7f3ea] tabular-nums">
            {security?.totalLoginAttempts ?? 0}
          </p>
          <p className="text-xs text-[#9d9586]">تُسجّل المحاولات دون حفظ كلمات المرور</p>
        </div>

        <div className="rounded-xl bg-[#141418] border border-[#25d366]/30 p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#c8c0b0]">عمليات دخول ناجحة</span>
            <ShieldCheck className="w-4 h-4 text-[#25d366]" />
          </div>
          <p className="text-3xl font-bold text-[#d7f7e2] tabular-nums">
            {security?.successfulLogins ?? 0}
          </p>
        </div>

        <div className="rounded-xl bg-[#141418] border border-red-500/30 p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#c8c0b0]">محاولات دخول فاشلة</span>
            <ShieldAlert className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-3xl font-bold text-red-200 tabular-nums">
            {security?.failedLogins ?? 0}
          </p>
        </div>
      </div>

      {/* Login Attempts Table */}
      <div className="rounded-2xl bg-[#141418] border border-[#c9a24b]/22 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#c9a24b]/18 flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl font-bold text-[#f7f3ea]">سجل عمليات تسجيل الدخول</h3>
            <p className="text-xs text-[#9d9586]">
              يتم توثيق كل عملية دخول ناجحة أو فاشلة بالتاريخ والوقت دون عرض أو تخزين كلمات المرور.
            </p>
          </div>
        </div>

        {!security || security.loginLogs.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#9d9586]">
            لا توجد عمليات تسجيل دخول مسجّلة حتى الآن.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#101014] text-xs text-[#c9a24b] border-b border-[#c9a24b]/15">
                <tr>
                  <th className="py-3 px-4 font-medium">التاريخ والوقت</th>
                  <th className="py-3 px-4 font-medium">البريد الإلكتروني</th>
                  <th className="py-3 px-4 font-medium">الحالة</th>
                  <th className="py-3 px-4 font-medium">السبب</th>
                  <th className="py-3 px-4 font-medium">المتصفح / الجهاز</th>
                  <th className="py-3 px-4 font-medium">العنوان (مُقنّع)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c9a24b]/10 text-xs sm:text-sm">
                {security.loginLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#191920]">
                    <td className="py-3 px-4 whitespace-nowrap text-[#c8c0b0] tabular-nums">
                      {formatDateTimeAr(entry.timestamp)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#f7f3ea]" dir="ltr">
                      {entry.email}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          entry.status === 'success'
                            ? 'bg-[#25d366]/15 text-[#8ff0b2] border border-[#25d366]/35'
                            : 'bg-red-500/15 text-red-200 border border-red-500/35'
                        }`}
                      >
                        {entry.status === 'success' ? 'ناجحة' : 'فاشلة'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#d9d1c2]">{entry.reason}</td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#a89f8e]">{entry.userAgentShort}</td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#a89f8e] tabular-nums" dir="ltr">
                      {entry.ipMasked}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admin Audit Logs Table */}
      <div className="rounded-2xl bg-[#141418] border border-[#c9a24b]/22 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#c9a24b]/18">
          <h3 className="font-display text-xl font-bold text-[#f7f3ea]">سجل نشاط الإدارة (Audit Log)</h3>
          <p className="text-xs text-[#9d9586]">
            تعديلات المنتجات والأسعار والأقسام وتحديثات حالات الطلبات وعمليات التصدير والاستيراد.
          </p>
        </div>

        {!security || security.auditLogs.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#9d9586]">
            لا توجد أنشطة إدارية مسجّلة حتى الآن.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#101014] text-xs text-[#c9a24b] border-b border-[#c9a24b]/15">
                <tr>
                  <th className="py-3 px-4 font-medium">التاريخ والوقت</th>
                  <th className="py-3 px-4 font-medium">الحساب</th>
                  <th className="py-3 px-4 font-medium">الإجراء</th>
                  <th className="py-3 px-4 font-medium">العنصر</th>
                  <th className="py-3 px-4 font-medium">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c9a24b]/10 text-xs sm:text-sm">
                {security.auditLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#191920]">
                    <td className="py-3 px-4 whitespace-nowrap text-[#c8c0b0] tabular-nums">
                      {formatDateTimeAr(entry.timestamp)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#a89f8e]" dir="ltr">
                      {entry.actorEmail}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-bold text-[#e0be6f]">
                      {entry.action}
                    </td>
                    <td className="py-3 px-4 text-[#f7f3ea]">{entry.target}</td>
                    <td className="py-3 px-4 text-[#c8c0b0]">{entry.details || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
