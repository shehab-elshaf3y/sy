import { useState } from 'react';
import { Building2, Lock, Phone, Plus, UserPlus } from 'lucide-react';
import type {
  Hospital,
  StaffDirectory,
  SurgeryOrder,
} from '../types/factory';
import type { CreateHospitalPayload } from '../store/useFactoryStore';
import { toArabicDigits } from '../utils/arabicFormat';

interface HospitalsStaffViewProps {
  hospitals: Hospital[];
  staff: StaffDirectory;
  orders: SurgeryOrder[];
  canManage: boolean;
  onAddHospital: (payload: CreateHospitalPayload) => Hospital;
  onAddStaff: (role: keyof StaffDirectory, name: string) => void;
}

const ROLE_LABELS: Record<keyof StaffDirectory, string> = {
  reviewers: 'مراجعو الطلبات وتحويل البيانات',
  warehouseKeepers: 'أمناء المخزن والتجهيز والمرتجع',
  deliveryReps: 'مناديب التوصيل والاستلام',
  technicalReps: 'المناديب الفنيون (حضور العمليات)',
};

export function HospitalsStaffView({
  hospitals,
  staff,
  orders,
  canManage,
  onAddHospital,
  onAddStaff,
}: HospitalsStaffViewProps) {
  const [hospName, setHospName] = useState('');
  const [hospCity, setHospCity] = useState('');
  const [hospPhone, setHospPhone] = useState('');
  const [hospContact, setHospContact] = useState('');

  const [staffRole, setStaffRole] = useState<keyof StaffDirectory>('technicalReps');
  const [staffName, setStaffName] = useState('');

  const handleCreateHospital = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hospName.trim()) return;
    onAddHospital({
      name: hospName,
      city: hospCity,
      phone: hospPhone,
      contactPerson: hospContact,
    });
    setHospName('');
    setHospCity('');
    setHospPhone('');
    setHospContact('');
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) return;
    onAddStaff(staffRole, staffName);
    setStaffName('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          المستشفيات وفريق العمل والمناديب
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          إدارة المستشفيات المتعاقدة وأعضاء الفريق المسؤولين عن تنفيذ المراحل السبع
        </p>
      </div>

      {/* قسم المستشفيات */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            دليل المستشفيات ({toArabicDigits(hospitals.length)})
          </h2>
        </div>

        <div className="divide-y divide-slate-100">
          {hospitals.map((h) => {
            const totalOrders = orders.filter((o) => o.hospitalId === h.id).length;
            const activeOrders = orders.filter(
              (o) => o.hospitalId === h.id && o.stage !== 'completed'
            ).length;
            return (
              <div
                key={h.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#007cc3] shrink-0" />
                    <span>{h.name}</span>
                    {h.city && (
                      <span className="text-slate-400 font-normal">· {h.city}</span>
                    )}
                  </div>
                  <div className="text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                    {h.phone && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {h.phone}
                      </span>
                    )}
                    {h.contactPerson && <span>{h.contactPerson}</span>}
                  </div>
                </div>
                <div className="text-slate-600 tabular-nums shrink-0">
                  إجمالي الطلبات: <strong className="text-slate-900">{toArabicDigits(totalOrders)}</strong>
                  {' · '}
                  نشط حالياً: <strong className="text-[#153587]">{toArabicDigits(activeOrders)}</strong>
                </div>
              </div>
            );
          })}
        </div>

        {/* إضافة مستشفى */}
        {canManage ? (
          <form
            onSubmit={handleCreateHospital}
            className="p-4 bg-slate-50/70 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
          >
            <input
              type="text"
              value={hospName}
              onChange={(e) => setHospName(e.target.value)}
              placeholder="اسم المستشفى الجديد *"
              className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
            />
            <input
              type="text"
              value={hospCity}
              onChange={(e) => setHospCity(e.target.value)}
              placeholder="المدينة"
              className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
            />
            <input
              type="text"
              value={hospPhone}
              onChange={(e) => setHospPhone(e.target.value)}
              placeholder="رقم الهاتف"
              className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
            />
            <input
              type="text"
              value={hospContact}
              onChange={(e) => setHospContact(e.target.value)}
              placeholder="مسؤول العمليات أو التعقيم"
              className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
            />
            <button
              type="submit"
              disabled={!hospName.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة مستشفى</span>
            </button>
          </form>
        ) : (
          <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-200 text-xs text-slate-500 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-700" />
            <span>وضع العرض فقط — إضافة مستشفى جديد تتطلب صلاحية إدارة المستشفيات وفريق العمل.</span>
          </div>
        )}
      </section>

      {/* قسم فريق العمل والمناديب */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              فريق التشغيل والمناديب حسب الدور
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              الأسماء المسجلة هنا تظهر مباشرة في قوائم الاختيار داخل المراحل السبع
            </p>
          </div>
          {canManage ? (
            <form onSubmit={handleCreateStaff} className="flex flex-wrap items-center gap-2">
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as keyof StaffDirectory)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              >
                {(Object.keys(ROLE_LABELS) as (keyof StaffDirectory)[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="اسم الموظف أو المندوب..."
                className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              />
              <button
                type="submit"
                disabled={!staffName.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>إضافة</span>
              </button>
            </form>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Lock className="w-3.5 h-3.5 text-amber-700" />
              <span>للعرض فقط</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-slate-200">
          {(Object.keys(ROLE_LABELS) as (keyof StaffDirectory)[]).map((roleKey) => (
            <div key={roleKey} className="p-5 border-b border-slate-100 last:border-b-0">
              <div className="text-xs font-semibold text-slate-900 mb-2.5">
                {ROLE_LABELS[roleKey]} ({toArabicDigits(staff[roleKey].length)})
              </div>
              <div className="space-y-1.5 text-xs text-slate-700">
                {staff[roleKey].map((member) => (
                  <div
                    key={member}
                    className="py-1.5 border-b border-slate-100 last:border-b-0"
                  >
                    {member}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
