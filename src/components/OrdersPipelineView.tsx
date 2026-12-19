import { useMemo, useState } from 'react';
import { Calendar, Inbox, Plus, Search, X } from 'lucide-react';
import type { OrderStage, SurgeryOrder } from '../types/factory';
import { STAGE_MAP, WORKFLOW_STAGES } from '../types/factory';
import {
  formatArabicDate,
  formatRelativeTime,
  getStageTextClass,
  toArabicDigits,
} from '../utils/arabicFormat';

interface OrdersPipelineViewProps {
  orders: SurgeryOrder[];
  initialStageFilter: 'all' | OrderStage;
  canCreateOrder: boolean;
  onSelectOrder: (orderId: string) => void;
  onOpenNewOrder: () => void;
}

function getNextStepHint(stage: OrderStage): string {
  switch (stage) {
    case 'received':
      return 'مطلوب مراجعة الطلب وتحديد الأصناف للمخزن';
    case 'reviewed':
      return 'مطلوب تجهيز الأصناف بالمخزن وتسجيل التشغيلة';
    case 'warehouse_prep':
      return 'مطلوب استلام المندوب للتوصيل ورفع إثبات التسليم';
    case 'delivery':
      return 'مطلوب تأكيد التعقيم وحضور المندوب الفني بالعملية';
    case 'sterilization_surgery':
      return 'مطلوب رفع الشهادة الإدارية وتسجيل المستهلك';
    case 'consumption_cert':
      return 'مطلوب استلام باقي البضاعة وإرجاعها للمخزن';
    case 'warehouse_return':
      return 'بانتظار مطابقة أمين المخزن وإغلاق الطلب';
    case 'completed':
      return 'تم إرجاع البضاعة للمخزن وإغلاق الطلب';
  }
}

export function OrdersPipelineView({
  orders,
  initialStageFilter,
  canCreateOrder,
  onSelectOrder,
  onOpenNewOrder,
}: OrdersPipelineViewProps) {
  const [stageFilter, setStageFilter] = useState<'all' | OrderStage>(
    initialStageFilter
  );
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | 'urgent' | 'normal'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (stageFilter !== 'all' && o.stage !== stageFilter) return false;
        if (urgencyFilter !== 'all' && o.urgency !== urgencyFilter) return false;
        if (q) {
          const text = [
            o.orderNumber,
            o.hospitalName,
            o.surgeonName,
            o.surgeryType,
            o.patientReference,
            o.kitBoxCode || '',
            o.deliveryRep || '',
            o.technicalRep || '',
            o.rawRequestNotes,
          ]
            .join(' ')
            .toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }, [orders, stageFilter, urgencyFilter, searchQuery]);

  const filterTabs: { id: 'all' | OrderStage; label: string; count: number }[] = [
    { id: 'all', label: 'الكل', count: orders.length },
    ...WORKFLOW_STAGES.map((s) => ({
      id: s.id,
      label: `${toArabicDigits(s.stepNumber)}. ${s.shortTitle}`,
      count: orders.filter((o) => o.stage === s.id).length,
    })),
    {
      id: 'completed',
      label: 'مكتمل ومغلق',
      count: orders.filter((o) => o.stage === 'completed').length,
    },
  ];

  const hasFilters =
    stageFilter !== 'all' || urgencyFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* الترويسة */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            متابعة مراحل طلبات العمليات
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            استعراض وتصفية كافة الطلبات عبر المراحل السبع وفتح أي طلب لتنفيذ خطوته التالية
          </p>
        </div>
        <button
          type="button"
          disabled={!canCreateOrder}
          title={
            canCreateOrder
              ? undefined
              : 'الدور النشط لا يملك صلاحية تسجيل طلب جديد'
          }
          onClick={onOpenNewOrder}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>تسجيل طلب جديد</span>
        </button>
      </div>

      {/* شريط التصفية والبحث */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        {/* أزرار المراحل */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStageFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                stageFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {toArabicDigits(tab.count)}
              </span>
            </button>
          ))}
        </div>

        {/* البحث والاستعجال */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-slate-100">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث برقم الطلب، اسم المستشفى، الطبيب الجراح، رقم الصندوق، أو اسم المندوب..."
              className="w-full ps-9 pe-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#153587]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={urgencyFilter}
            onChange={(e) =>
              setUrgencyFilter(e.target.value as 'all' | 'urgent' | 'normal')
            }
            aria-label="تصفية حسب الأولوية"
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#153587] cursor-pointer"
          >
            <option value="all">جميع الحالات (عادي وطارئ)</option>
            <option value="urgent">الحالات الطارئة فقط</option>
            <option value="normal">العمليات المجدولة العادية</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setStageFilter('all');
                setUrgencyFilter('all');
                setSearchQuery('');
              }}
              className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
            >
              إعادة الضبط
            </button>
          )}
        </div>
      </div>

      {/* جدول الطلبات */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Inbox className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900">
              لا توجد طلبات مطابقة في هذه القائمة
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              يمكنك اختيار مرحلة أخرى أو تسجيل طلب عملية جراحية جديد.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4 text-start font-medium whitespace-nowrap">
                    رقم الطلب
                  </th>
                  <th className="py-2.5 px-4 text-start font-medium">
                    المستشفى ونوع العملية
                  </th>
                  <th className="py-2.5 px-4 text-start font-medium whitespace-nowrap">
                    موعد العملية
                  </th>
                  <th className="py-2.5 px-4 text-start font-medium whitespace-nowrap">
                    المرحلة الحالية
                  </th>
                  <th className="py-2.5 px-4 text-start font-medium">
                    الإجراء التالي المطلوب
                  </th>
                  <th className="py-2.5 px-4 text-end font-medium whitespace-nowrap">
                    البنود / المستهلك
                  </th>
                  <th className="py-2.5 px-4 text-end font-medium whitespace-nowrap">
                    آخر تحديث
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const stageMeta = STAGE_MAP[order.stage];
                  const sentPieces = order.items.reduce(
                    (s, i) => s + i.requestedQty,
                    0
                  );
                  const consumedPieces = order.items.reduce(
                    (s, i) => s + i.consumedQty,
                    0
                  );

                  return (
                    <tr
                      key={order.id}
                      onClick={() => onSelectOrder(order.id)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 text-xs font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                        <div>{order.orderNumber}</div>
                        {order.urgency === 'urgent' ? (
                          <div className="text-[11px] text-red-700 font-medium mt-0.5">
                            طارئ
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 mt-0.5">عادي</div>
                        )}
                      </td>

                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-slate-900 truncate">
                          {order.hospitalName}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 truncate">
                          {order.surgeonName} · {order.surgeryType}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatArabicDate(order.surgeryDate)}</span>
                        </span>
                        {order.surgeryTime && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            الساعة {order.surgeryTime}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span className={getStageTextClass(order.stage)}>
                          {order.stage === 'completed'
                            ? stageMeta.shortTitle
                            : `${toArabicDigits(stageMeta.stepNumber)}. ${stageMeta.shortTitle}`}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {getNextStepHint(order.stage)}
                      </td>

                      <td className="py-3 px-4 text-xs text-end whitespace-nowrap tabular-nums text-slate-700">
                        {order.items.length === 0 ? (
                          <span className="text-slate-400">لم تُحدد بعد</span>
                        ) : (
                          <div>
                            <span>{toArabicDigits(sentPieces)} مرسل</span>
                            {consumedPieces > 0 && (
                              <span className="text-[#153587] font-semibold">
                                {' '}
                                · {toArabicDigits(consumedPieces)} مستهلك
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-500 text-end whitespace-nowrap tabular-nums">
                        {formatRelativeTime(order.updatedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
