import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  Calendar,
  Clock,
  Package,
  Plus,
} from 'lucide-react';
import type {
  CatalogItem,
  Hospital,
  NavPage,
  OrderStage,
  StaffDirectory,
  SurgeryOrder,
} from '../types/factory';
import { STAGE_MAP, WORKFLOW_STAGES } from '../types/factory';
import {
  formatArabicCurrency,
  formatArabicDate,
  formatRelativeTime,
  getStageTextClass,
  toArabicDigits,
} from '../utils/arabicFormat';

interface FactoryDashboardProps {
  orders: SurgeryOrder[];
  catalog: CatalogItem[];
  hospitals: Hospital[];
  staff: StaffDirectory;
  lowStockThreshold: number;
  canCreateOrder: boolean;
  onSelectOrder: (orderId: string) => void;
  onOpenNewOrder: () => void;
  onJumpToStage: (stage: 'all' | OrderStage) => void;
  onNavigate: (page: NavPage) => void;
}

type DashboardScope = 'all' | 'today' | 'week' | 'urgent';

export function FactoryDashboard({
  orders,
  catalog,
  hospitals,
  staff,
  lowStockThreshold,
  canCreateOrder,
  onSelectOrder,
  onOpenNewOrder,
  onJumpToStage,
  onNavigate,
}: FactoryDashboardProps) {
  const [scope, setScope] = useState<DashboardScope>('all');
  const [hoveredStage, setHoveredStage] = useState<OrderStage | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  const scopedOrders = useMemo(() => {
    const nowMs = Date.now();
    const weekAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;
    return orders.filter((o) => {
      if (scope === 'today') return o.surgeryDate === todayIso;
      if (scope === 'week') return new Date(o.createdAt).getTime() >= weekAgoMs;
      if (scope === 'urgent') return o.urgency === 'urgent';
      return true;
    });
  }, [orders, scope, todayIso]);

  const activeOrders = scopedOrders.filter((o) => o.stage !== 'completed');
  const completedOrders = scopedOrders.filter((o) => o.stage === 'completed');
  const urgentActive = activeOrders.filter((o) => o.urgency === 'urgent');

  const completionRate =
    scopedOrders.length > 0
      ? Math.round((completedOrders.length / scopedOrders.length) * 100)
      : 0;

  // إحصاءات القطع (المُرسَل / المُستهلك / المرتجع / قيد التشغيل)
  const pieceStats = useMemo(() => {
    let consumed = 0;
    let returned = 0;
    let inField = 0;
    let consumedValue = 0;

    for (const o of scopedOrders) {
      const isOut =
        o.stockDeducted && !o.returnRestocked && o.stage !== 'completed';
      for (const item of o.items) {
        consumed += item.consumedQty;
        consumedValue += item.consumedQty * item.unitPrice;
        if (o.stage === 'completed') {
          returned += item.returnedQty;
        } else if (isOut) {
          inField += Math.max(0, item.requestedQty - item.consumedQty);
        }
      }
    }
    return {
      consumed,
      returned,
      inField,
      total: consumed + returned + inField,
      consumedValue,
    };
  }, [scopedOrders]);

  // بيانات الرسم البياني للأعمدة (المراحل السبع + المكتمل)
  const stageBars = useMemo(() => {
    const stages = [
      ...WORKFLOW_STAGES.map((s) => ({
        id: s.id as OrderStage,
        stepLabel: toArabicDigits(s.stepNumber),
        shortTitle: s.shortTitle,
        role: s.responsibleRole,
        count: scopedOrders.filter((o) => o.stage === s.id).length,
      })),
      {
        id: 'completed' as OrderStage,
        stepLabel: '✓',
        shortTitle: 'مكتمل ومغلق',
        role: 'أُعيد للمخزن',
        count: completedOrders.length,
      },
    ];
    const maxCount = Math.max(1, ...stages.map((s) => s.count));
    return { stages, maxCount };
  }, [scopedOrders, completedOrders.length]);

  // تحليل الاستهلاك والطلبات حسب المستشفى
  const hospitalChartRows = useMemo(() => {
    const rows = hospitals.map((h) => {
      const hOrders = scopedOrders.filter((o) => o.hospitalId === h.id);
      const consumedPieces = hOrders.reduce(
        (s, o) => s + o.items.reduce((is, i) => is + i.consumedQty, 0),
        0
      );
      const value = hOrders.reduce(
        (s, o) =>
          s + o.items.reduce((is, i) => is + i.consumedQty * i.unitPrice, 0),
        0
      );
      return {
        id: h.id,
        name: h.name,
        city: h.city,
        ordersCount: hOrders.length,
        consumedPieces,
        value,
      };
    });
    const sorted = rows.sort(
      (a, b) => b.value - a.value || b.ordersCount - a.ordersCount
    );
    const maxMetric = Math.max(
      1,
      ...sorted.map((r) => (r.value > 0 ? r.value : r.ordersCount * 1000))
    );
    return { rows: sorted.slice(0, 5), maxMetric };
  }, [hospitals, scopedOrders]);

  // تنبيهات رصيد المخزن المنخفض
  const lowStockItems = useMemo(
    () =>
      [...catalog]
        .filter((c) => c.availableStock <= lowStockThreshold)
        .sort((a, b) => a.availableStock - b.availableStock)
        .slice(0, 5),
    [catalog, lowStockThreshold]
  );

  // نشاط المناديب الفنيين
  const topTechReps = useMemo(
    () =>
      staff.technicalReps
        .map((rep) => ({
          rep,
          count: scopedOrders.filter((o) => o.technicalRep === rep).length,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 4),
    [staff.technicalReps, scopedOrders]
  );

  // قائمة العمليات ذات الأولوية
  const priorityOrders = useMemo(
    () =>
      [...activeOrders]
        .sort((a, b) => {
          if (a.urgency !== b.urgency) {
            return a.urgency === 'urgent' ? -1 : 1;
          }
          return a.surgeryDate.localeCompare(b.surgeryDate);
        })
        .slice(0, 6),
    [activeOrders]
  );

  // حساب زوايا الرسم الدائري (نسبة المستهلك والمرتجع وقيد التشغيل)
  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const totalTracked = Math.max(1, pieceStats.total);
  const consumedLen = (pieceStats.consumed / totalTracked) * ringCircumference;
  const returnedLen = (pieceStats.returned / totalTracked) * ringCircumference;
  const inFieldLen = (pieceStats.inField / totalTracked) * ringCircumference;

  return (
    <div className="space-y-6">
      {/* الترويسة وشريط نطاق العرض */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            لوحة التحكم والإحصائيات
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            نظرة تحليلية مباشرة على مراحل طلبات الشرائح والمسامير، الاستهلاك، والمرتجع للمخزن
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'كل الفترات' },
                { id: 'today', label: 'عمليات اليوم' },
                { id: 'week', label: 'آخر ٧ أيام' },
                { id: 'urgent', label: 'الطارئ فقط' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scope === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!canCreateOrder}
            title={
              canCreateOrder
                ? undefined
                : 'الدور النشط لا يملك صلاحية استلام وتسجيل طلب جديد'
            }
            onClick={onOpenNewOrder}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>استلام طلب جديد</span>
          </button>
        </div>
      </div>

      {/* شريط المؤشرات الرئيسية الأربعة */}
      <section className="bg-white border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">إجمالي طلبات العمليات</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#161922] tabular-nums">
              {toArabicDigits(scopedOrders.length)}
            </span>
            <span className="text-xs text-[#007cc3] font-medium tabular-nums">
              نسبة الإغلاق {toArabicDigits(completionRate)}٪
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {toArabicDigits(activeOrders.length)} قيد التنفيذ ·{' '}
            {toArabicDigits(completedOrders.length)} مكتمل بالمخزن
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">قيمة المستهلك الفعلي</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#153587] tabular-nums">
              {formatArabicCurrency(pieceStats.consumedValue)}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            إجمالي القطع المستهلكة: {toArabicDigits(pieceStats.consumed)} قطعة
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">
            أطقم وقطع خارج المخزن الآن
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-700 tabular-nums">
              {toArabicDigits(pieceStats.inField)}
            </span>
            <span className="text-xs text-slate-500">قطعة بالمستشفيات</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            حالات طارئة نشطة:{' '}
            <strong className={urgentActive.length > 0 ? 'text-red-700' : 'text-slate-700'}>
              {toArabicDigits(urgentActive.length)}
            </strong>
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">أصناف منخفضة الرصيد</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tabular-nums ${
                lowStockItems.length > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {toArabicDigits(lowStockItems.length)}
            </span>
            <span className="text-xs text-slate-500">
              من أصل {toArabicDigits(catalog.length)} صنف
            </span>
          </div>
          <div className="mt-2">
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-medium text-[#007cc3] hover:text-[#153587] cursor-pointer"
            >
              مراجعة رصيد المخزن
            </button>
          </div>
        </div>
      </section>

      {/* الرسم البياني العمودي التفاعلي لتوزيع الطلبات على المراحل السبع */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              توزيع الطلبات عبر المراحل السبعة
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              اضغط على أي عمود للانتقال مباشرة إلى الطلبات الموجودة في تلك المرحلة
            </p>
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {hoveredStage
              ? `${STAGE_MAP[hoveredStage].shortTitle}: ${toArabicDigits(
                  scopedOrders.filter((o) => o.stage === hoveredStage).length
                )} طلب (${STAGE_MAP[hoveredStage].responsibleRole})`
              : `الإجمالي المعروض: ${toArabicDigits(scopedOrders.length)} طلب`}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 items-end pt-2">
          {stageBars.stages.map((bar) => {
            const heightPct =
              bar.count === 0
                ? 6
                : Math.max(18, Math.round((bar.count / stageBars.maxCount) * 100));
            const isCompleted = bar.id === 'completed';
            const isHovered = hoveredStage === bar.id;
            return (
              <button
                key={bar.id}
                type="button"
                onClick={() => onJumpToStage(bar.id)}
                onMouseEnter={() => setHoveredStage(bar.id)}
                onMouseLeave={() => setHoveredStage(null)}
                className="group flex flex-col items-stretch text-center cursor-pointer focus:outline-none"
              >
                {/* رقم العداد فوق العمود */}
                <span
                  className={`text-sm font-bold tabular-nums mb-1.5 transition-colors ${
                    bar.count > 0
                      ? isCompleted
                        ? 'text-emerald-700'
                        : 'text-[#161922] group-hover:text-[#153587]'
                      : 'text-slate-300'
                  }`}
                >
                  {toArabicDigits(bar.count)}
                </span>

                {/* مساحة العمود */}
                <div className="h-32 bg-slate-50 border border-slate-100 rounded-md p-1.5 flex items-end justify-center">
                  <div
                    className={`w-full rounded-sm transition-all duration-200 ${
                      bar.count === 0
                        ? 'bg-slate-200'
                        : isCompleted
                          ? isHovered
                            ? 'bg-emerald-700'
                            : 'bg-emerald-600'
                          : isHovered
                            ? 'bg-[#007cc3]'
                            : 'bg-[#153587]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>

                {/* التسمية أسفل العمود */}
                <div className="mt-2">
                  <div className="text-[11px] font-semibold text-slate-800 leading-tight truncate">
                    {bar.stepLabel}. {bar.shortTitle}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                    {bar.role}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* الصف التحليلي: المستشفيات + الرسم الدائري للمستهلك والمرتجع */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* المستشفيات الأكثر طلباً واستهلاكاً */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  أداء الطلبات والاستهلاك حسب المستشفى
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  مقارنة عدد العمليات وقيمة الشرائح والمسامير المستهلكة
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('hospitals')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#007cc3] hover:text-[#153587] cursor-pointer whitespace-nowrap"
              >
                <span>دليل المستشفيات</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-4">
              {hospitalChartRows.rows.map((row) => {
                const metric = row.value > 0 ? row.value : row.ordersCount * 1000;
                const widthPct =
                  row.ordersCount === 0
                    ? 0
                    : Math.max(
                        10,
                        Math.round((metric / hospitalChartRows.maxMetric) * 100)
                      );
                return (
                  <div key={row.id}>
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-semibold text-slate-800 truncate">
                        {row.name}
                      </span>
                      <span className="text-slate-600 tabular-nums shrink-0">
                        {toArabicDigits(row.ordersCount)} عملية ·{' '}
                        <strong className="text-[#153587]">
                          {formatArabicCurrency(row.value)}
                        </strong>
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-[#007cc3] transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>عدد المستشفيات المتعاقدة</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {toArabicDigits(hospitals.length)} مستشفى
            </span>
          </div>
        </section>

        {/* الرسم الدائري: المستهلك مقابل المرتجع وقيد التشغيل */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              حركة القطع (المستهلك مقابل المرتجع)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              توزيع الشرائح والمسامير المرسلة للعمليات الجراحية
            </p>

            <div className="mt-5 flex flex-col sm:flex-row items-center gap-6">
              {/* SVG Donut Chart */}
              <div className="relative w-36 h-36 shrink-0">
                <svg
                  viewBox="0 0 140 140"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label="رسم دائري يوضح نسبة القطع المستهلكة والمرتجعة"
                >
                  <circle
                    cx="70"
                    cy="70"
                    r={ringRadius}
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="16"
                  />
                  {pieceStats.total > 0 && (
                    <>
                      <circle
                        cx="70"
                        cy="70"
                        r={ringRadius}
                        fill="none"
                        stroke="#153587"
                        strokeWidth="16"
                        strokeDasharray={`${consumedLen} ${ringCircumference}`}
                        strokeDashoffset={0}
                      />
                      <circle
                        cx="70"
                        cy="70"
                        r={ringRadius}
                        fill="none"
                        stroke="#0095eb"
                        strokeWidth="16"
                        strokeDasharray={`${returnedLen} ${ringCircumference}`}
                        strokeDashoffset={-consumedLen}
                      />
                      <circle
                        cx="70"
                        cy="70"
                        r={ringRadius}
                        fill="none"
                        stroke="#b89788"
                        strokeWidth="16"
                        strokeDasharray={`${inFieldLen} ${ringCircumference}`}
                        strokeDashoffset={-(consumedLen + returnedLen)}
                      />
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-bold text-[#161922] tabular-nums">
                    {toArabicDigits(pieceStats.total)}
                  </span>
                  <span className="text-[11px] text-slate-500">إجمالي القطع</span>
                </div>
              </div>

              {/* مفتاح الرسم الدائري بدون حبوب */}
              <div className="flex-1 w-full divide-y divide-slate-100 text-xs">
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#153587] font-semibold">مستهلك بالعمليات</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {toArabicDigits(pieceStats.consumed)} قطعة
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#007cc3] font-medium">مرتجع للمخزن</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {toArabicDigits(pieceStats.returned)} قطعة
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-amber-700 font-medium">خارج المخزن حالياً</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {toArabicDigits(pieceStats.inField)} قطعة
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>لتصدير كشوفات الاستهلاك الكاملة</span>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="font-medium text-[#007cc3] hover:text-[#153587] cursor-pointer"
            >
              فتح التقارير
            </button>
          </div>
        </section>
      </div>

      {/* الصف التشغيلي السفلي: جدول العمليات الجارية + تنبيهات المخزن والمناديب */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* جدول العمليات الجارية */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                الطلبات الجارية المطلوب متابعتها
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                اضغط على أي طلب لتنفيذ مرحلته التالية ورفع الشهادات أو إثبات التسليم
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToStage('all')}
              className="text-xs font-medium text-[#007cc3] hover:text-[#153587] whitespace-nowrap cursor-pointer"
            >
              عرض كل الطلبات
            </button>
          </div>

          {priorityOrders.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">
                لا توجد طلبات نشطة ضمن النطاق المحدد
              </p>
              <button
                type="button"
                onClick={() => setScope('all')}
                className="mt-3 text-xs font-medium text-[#007cc3] hover:text-[#153587] cursor-pointer"
              >
                عرض جميع الفترات
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4 text-start font-medium whitespace-nowrap">
                      الرقم
                    </th>
                    <th className="py-2.5 px-4 text-start font-medium">
                      المستشفى والعملية
                    </th>
                    <th className="py-2.5 px-4 text-start font-medium whitespace-nowrap">
                      موعد العملية
                    </th>
                    <th className="py-2.5 px-4 text-start font-medium whitespace-nowrap">
                      المرحلة الحالية
                    </th>
                    <th className="py-2.5 px-4 text-end font-medium whitespace-nowrap">
                      آخر تحديث
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {priorityOrders.map((order) => {
                    const meta = STAGE_MAP[order.stage];
                    return (
                      <tr
                        key={order.id}
                        onClick={() => onSelectOrder(order.id)}
                        className="hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 text-xs font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                          <div>{order.orderNumber}</div>
                          {order.urgency === 'urgent' && (
                            <div className="text-[11px] text-red-700 font-medium mt-0.5">
                              طارئ
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="font-medium text-slate-900 truncate">
                            {order.hospitalName}
                          </div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {order.surgeonName} · {order.surgeryType}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {formatArabicDate(order.surgeryDate)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <div className={getStageTextClass(order.stage)}>
                            {toArabicDigits(meta.stepNumber)}. {meta.shortTitle}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {meta.responsibleRole}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 text-end whitespace-nowrap tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {formatRelativeTime(order.updatedAt)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* عمود التنبيهات: المخزن + المناديب الفنيون */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {/* تنبيهات المخزن */}
          <div className="p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-1.5">
                <Package className="w-4 h-4 text-[#007cc3]" />
                <span>أصناف تحتاج إعادة تزويد</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className="text-xs font-medium text-[#007cc3] hover:text-[#153587] cursor-pointer"
              >
                المخزن
              </button>
            </div>
            {lowStockItems.length === 0 ? (
              <p className="text-xs text-slate-500">
                أرصدة جميع الشرائح والمسامير في المستوى الآمن.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {lowStockItems.map((item) => (
                  <div
                    key={item.id}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {item.code} · {item.spec}
                      </div>
                    </div>
                    <span
                      className={`font-bold tabular-nums shrink-0 inline-flex items-center gap-1 ${
                        item.availableStock <= 10 ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {item.availableStock <= 10 && (
                        <AlertTriangle className="w-3 h-3" />
                      )}
                      {toArabicDigits(item.availableStock)} متاح
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* نشاط المناديب الفنيين */}
          <div className="p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                حضور المناديب الفنيين بالعمليات
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('hospitals')}
                className="text-xs font-medium text-[#007cc3] hover:text-[#153587] cursor-pointer"
              >
                الفريق
              </button>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {topTechReps.map((row) => (
                <div
                  key={row.rep}
                  className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                >
                  <span className="text-slate-700 font-medium">{row.rep}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {toArabicDigits(row.count)} عملية
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
