import { useEffect, useState } from 'react';
import { Building2, Upload, X } from 'lucide-react';
import type {
  Hospital,
  OrderUrgency,
  UploadedDocument,
} from '../types/factory';
import { SURGERY_TYPES } from '../types/factory';
import type {
  CreateHospitalPayload,
  CreateOrderPayload,
} from '../store/useFactoryStore';
import { readFileAsCompressedDataUrl } from '../utils/arabicFormat';

interface NewOrderModalProps {
  isOpen: boolean;
  hospitals: Hospital[];
  reviewers: string[];
  onClose: () => void;
  onAddHospital: (payload: CreateHospitalPayload) => Hospital;
  onCreateOrder: (payload: CreateOrderPayload) => void;
}

export function NewOrderModal({
  isOpen,
  hospitals,
  reviewers,
  onClose,
  onAddHospital,
  onCreateOrder,
}: NewOrderModalProps) {
  const [hospitalMode, setHospitalMode] = useState<'existing' | 'new'>(
    hospitals.length > 0 ? 'existing' : 'new'
  );
  const [hospitalId, setHospitalId] = useState(hospitals[0]?.id || '');
  const [newHospName, setNewHospName] = useState('');
  const [newHospCity, setNewHospCity] = useState('');
  const [newHospPhone, setNewHospPhone] = useState('');
  const [newHospContact, setNewHospContact] = useState('');

  const [surgeonName, setSurgeonName] = useState('');
  const [patientReference, setPatientReference] = useState('');
  const [surgeryType, setSurgeryType] = useState(SURGERY_TYPES[0]);
  const [surgeryDate, setSurgeryDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [surgeryTime, setSurgeryTime] = useState('١٠:٠٠');
  const [urgency, setUrgency] = useState<OrderUrgency>('normal');
  const [receivedBy, setReceivedBy] = useState(reviewers[0] || '');
  const [rawRequestNotes, setRawRequestNotes] = useState('');
  const [attachment, setAttachment] = useState<UploadedDocument | undefined>(
    undefined
  );
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setHospitalMode(hospitals.length > 0 ? 'existing' : 'new');
    setHospitalId(hospitals[0]?.id || '');
    setNewHospName('');
    setNewHospCity('');
    setNewHospPhone('');
    setNewHospContact('');
    setSurgeonName('');
    setPatientReference('');
    setSurgeryType(SURGERY_TYPES[0]);
    setSurgeryDate(new Date().toISOString().slice(0, 10));
    setSurgeryTime('١٠:٠٠');
    setUrgency('normal');
    setReceivedBy(reviewers[0] || '');
    setRawRequestNotes('');
    setAttachment(undefined);
    setError('');
  }, [isOpen, hospitals, reviewers]);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsCompressedDataUrl(file);
    setAttachment({
      id: `doc-${Date.now()}`,
      fileName: file.name,
      fileType: 'مرفق طلب العملية',
      dataUrl,
      uploadedAt: new Date().toISOString(),
      uploadedBy: receivedBy || 'مسؤول الاستلام',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    let resolvedHospitalId = hospitalId;
    let resolvedHospitalName =
      hospitals.find((h) => h.id === hospitalId)?.name || '';

    if (hospitalMode === 'new') {
      if (!newHospName.trim()) {
        setError('يرجى إدخال اسم المستشفى.');
        return;
      }
      const created = onAddHospital({
        name: newHospName,
        city: newHospCity,
        phone: newHospPhone,
        contactPerson: newHospContact,
      });
      resolvedHospitalId = created.id;
      resolvedHospitalName = created.name;
    } else if (!resolvedHospitalId) {
      setError('يرجى اختيار المستشفى أو إضافة مستشفى جديد.');
      return;
    }

    if (!surgeonName.trim()) {
      setError('يرجى إدخال اسم الطبيب الجراح.');
      return;
    }
    if (!rawRequestNotes.trim()) {
      setError('يرجى كتابة تفاصيل طلب الشرائح والمسامير الوارد للعملية.');
      return;
    }

    onCreateOrder({
      hospitalId: resolvedHospitalId,
      hospitalName: resolvedHospitalName,
      surgeonName,
      patientReference,
      surgeryType,
      surgeryDate,
      surgeryTime,
      urgency,
      rawRequestNotes,
      receivedBy: receivedBy || 'مسؤول الاستلام',
      initialAttachment: attachment,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-2xl bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* الرأس */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              المرحلة ١ — استلام طلب شرائح ومسامير لعملية
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              سجل بيانات الطلب الوارد ليتم مراجعته وتحويله للمخزن في المرحلة التالية
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          {/* اختيار المستشفى */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700">المستشفى *</label>
              <button
                type="button"
                onClick={() =>
                  setHospitalMode((m) => (m === 'existing' ? 'new' : 'existing'))
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#007cc3] hover:text-[#153587] cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>
                  {hospitalMode === 'existing'
                    ? 'إضافة مستشفى جديد'
                    : 'اختيار من المستشفيات المسجلة'}
                </span>
              </button>
            </div>

            {hospitalMode === 'existing' ? (
              <select
                value={hospitalId}
                onChange={(e) => setHospitalId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} — {h.city}
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    اسم المستشفى *
                  </label>
                  <input
                    type="text"
                    value={newHospName}
                    onChange={(e) => setNewHospName(e.target.value)}
                    placeholder="مثال: مستشفى السلام الدولي"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    المدينة
                  </label>
                  <input
                    type="text"
                    value={newHospCity}
                    onChange={(e) => setNewHospCity(e.target.value)}
                    placeholder="مثال: القاهرة"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    رقم الهاتف
                  </label>
                  <input
                    type="text"
                    value={newHospPhone}
                    onChange={(e) => setNewHospPhone(e.target.value)}
                    placeholder="٠٢٢٠٠٠٠٠٠٠"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    مسؤول التواصل بالمستشفى
                  </label>
                  <input
                    type="text"
                    value={newHospContact}
                    onChange={(e) => setNewHospContact(e.target.value)}
                    placeholder="اسم منسق العمليات أو التعقيم"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* بيانات العملية الجراحية */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                اسم الطبيب الجراح *
              </label>
              <input
                type="text"
                value={surgeonName}
                onChange={(e) => setSurgeonName(e.target.value)}
                placeholder="مثال: د. محمد عبد الرحمن"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                نوع العملية / الكسر
              </label>
              <select
                value={surgeryType}
                onChange={(e) => setSurgeryType(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              >
                {SURGERY_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                تاريخ العملية
              </label>
              <input
                type="date"
                value={surgeryDate}
                onChange={(e) => setSurgeryDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                توقيت العملية
              </label>
              <input
                type="text"
                value={surgeryTime}
                onChange={(e) => setSurgeryTime(e.target.value)}
                placeholder="مثال: ١٠:٣٠ صباحاً"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                رقم ملف المريض / الغرفة (اختياري)
              </label>
              <input
                type="text"
                value={patientReference}
                onChange={(e) => setPatientReference(e.target.value)}
                placeholder="مثال: ملف ٤٥١٠ أو غرفة ٢٠٣"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                درجة الاستعجال
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setUrgency('normal')}
                  className={`py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    urgency === 'normal'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  عملية مجدولة
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency('urgent')}
                  className={`py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    urgency === 'urgent'
                      ? 'bg-white text-red-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  حالة طارئة
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                الموظف مستلم الطلب
              </label>
              <select
                value={receivedBy}
                onChange={(e) => setReceivedBy(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              >
                {reviewers.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* تفاصيل الطلب الأولية ومرفق الأشعة أو الطلب */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                تفاصيل طلب الطبيب / المطلوب للعملية *
              </label>
              <textarea
                rows={3}
                value={rawRequestNotes}
                onChange={(e) => setRawRequestNotes(e.target.value)}
                placeholder="اكتب الوصف الأولي الوارد من المستشفى أو الطبيب (مثال: كسر بعظمة الفخذ اليمنى، مطلوب شريحة مقفولة ومسامير مقاساتها الكاملة وطقم الآلات)..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587] resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                إرفاق صورة طلب العملية أو الأشعة (اختياري)
              </label>
              <label className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100/80 transition-colors cursor-pointer text-xs text-slate-600">
                <Upload className="w-4 h-4 text-slate-400" />
                <span>
                  {attachment ? attachment.fileName : 'اختر صورة أو ملف من جهازك'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {error && (
            <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer"
            >
              تسجيل استلام الطلب
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
