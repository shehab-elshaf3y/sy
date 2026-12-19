import { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Lock,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Hospital, StaffDirectory, SurgeryOrder } from '../types/factory';
import { formatArabicCurrency, toArabicDigits } from '../utils/arabicFormat';

interface FactoryReportsViewProps {
  orders: SurgeryOrder[];
  hospitals: Hospital[];
  staff: StaffDirectory;
  canExport: boolean;
  onExportExcel: () => void;
  onExportBackup: () => void;
  onImportBackup: (text: string) => { ok: boolean; error?: string };
  onResetDemo: () => void;
  onClearOrders: () => void;
}

export function FactoryReportsView({
  orders,
  hospitals,
  staff,
  canExport,
  onExportExcel,
  onExportBackup,
  onImportBackup,
  onResetDemo,
  onClearOrders,
}: FactoryReportsViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [confirmClear, setConfirmClear] = useState(false);

  // الاستهلاك حسب المستشفى
  const hospitalSummary = hospitals.map((h) => {
    const hOrders = orders.filter((o) => o.hospitalId === h.id);
    const consumedPieces = hOrders.reduce(
      (s, o) => s + o.items.reduce((is, i) => is + i.consumedQty, 0),
      0
    );
    const consumedValue = hOrders.reduce(
      (s, o) => s + o.items.reduce((is, i) => is + i.consumedQty * i.unitPrice, 0),
      0
    );
    return {
      name: h.name,
      city: h.city,
      totalOrders: hOrders.length,
      consumedPieces,
      consumedValue,
    };
  });

  // حضور المناديب الفنيين للعمليات
  const techRepSummary = staff.technicalReps.map((rep) => {
    const attended = orders.filter((o) => o.technicalRep === rep);
    const certsUploaded = attended.filter((o) => Boolean(o.consumptionCertDoc)).length;
    return {
      rep,
      attendedCount: attended.length,
      certsUploaded,
    };
  });

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportBackup(String(reader.result || ''));
      setNotice(
        res.ok
          ? { kind: 'ok', text: 'تمت استعادة النسخة الاحتياطية بنجاح.' }
          : { kind: 'err', text: res.error || 'تعذر قراءة الملف.' }
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            تقارير الاستهلاك والتصدير والنسخ الاحتياطي
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            متابعة الاستهلاك الفعلي لكل مستشفى وأداء المناديب الفنيين وتصدير كشوفات العمليات
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canExport}
            title={
              canExport
                ? undefined
                : 'الدور النشط لا يملك صلاحية تصدير التقارير'
            }
            onClick={onExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>تصدير كشف العمليات (إكسل)</span>
          </button>
          <button
            type="button"
            disabled={!canExport}
            title={
              canExport
                ? undefined
                : 'الدور النشط لا يملك صلاحية حفظ النسخة الاحتياطية'
            }
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>حفظ نسخة احتياطية</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 text-xs font-medium rounded-lg border flex items-center justify-between ${
            notice.kind === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="underline cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* جدول الاستهلاك حسب المستشفى */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            ملخص الطلبات والمستهلك حسب المستشفى
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 text-start font-medium">المستشفى</th>
                <th className="py-2.5 px-4 text-start font-medium">المدينة</th>
                <th className="py-2.5 px-4 text-end font-medium">عدد العمليات</th>
                <th className="py-2.5 px-4 text-end font-medium">القطع المستهلكة</th>
                <th className="py-2.5 px-4 text-end font-medium">قيمة المستهلك</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hospitalSummary.map((row) => (
                <tr key={row.name}>
                  <td className="py-3 px-4 text-xs font-semibold text-slate-900">
                    {row.name}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{row.city || '—'}</td>
                  <td className="py-3 px-4 text-xs text-end tabular-nums text-slate-700">
                    {toArabicDigits(row.totalOrders)}
                  </td>
                  <td className="py-3 px-4 text-xs text-end tabular-nums text-[#153587] font-semibold">
                    {toArabicDigits(row.consumedPieces)}
                  </td>
                  <td className="py-3 px-4 text-xs text-end tabular-nums font-semibold text-slate-900">
                    {formatArabicCurrency(row.consumedValue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* أداء المناديب الفنيين */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            حضور المناديب الفنيين في العمليات ورفع الشهادات الإدارية
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 text-start font-medium">المندوب الفني</th>
                <th className="py-2.5 px-4 text-end font-medium">عدد العمليات المسندة</th>
                <th className="py-2.5 px-4 text-end font-medium">الشهادات الإدارية المرفوعة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {techRepSummary.map((row) => (
                <tr key={row.rep}>
                  <td className="py-3 px-4 text-xs font-semibold text-slate-900">
                    {row.rep}
                  </td>
                  <td className="py-3 px-4 text-xs text-end tabular-nums text-slate-700">
                    {toArabicDigits(row.attendedCount)}
                  </td>
                  <td className="py-3 px-4 text-xs text-end tabular-nums text-emerald-700 font-medium">
                    {toArabicDigits(row.certsUploaded)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* إدارة البيانات المحلية */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">إدارة البيانات المحفوظة</h2>
            <p className="text-xs text-slate-500 mt-1">
              يتم حفظ جميع الطلبات وأرصدة المخزن والمرفقات تلقائياً في متصفحك.
            </p>
          </div>
          {canExport ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>استعادة نسخة احتياطية</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setConfirmClear(false);
                  setNotice({ kind: 'ok', text: 'تمت استعادة البيانات التجريبية الافتراضية.' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة بيانات تجريبية</span>
              </button>
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>مسح سجل الطلبات</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearOrders();
                      setConfirmClear(false);
                      setNotice({ kind: 'ok', text: 'تم تفريغ سجل الطلبات للبدء ببياناتك الفعلية.' });
                    }}
                    className="px-3 py-2 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer"
                  >
                    تأكيد المسح
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              )}
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Lock className="w-3.5 h-3.5 text-amber-700" />
              <span>إدارة النسخ الاحتياطي تتطلب صلاحية التصدير</span>
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
