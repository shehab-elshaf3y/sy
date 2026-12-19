import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  FileCheck2,
  Lock,
  PackageCheck,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import type {
  CatalogItem,
  OrderItem,
  PermissionKey,
  StaffDirectory,
  SurgeryOrder,
  UploadedDocument,
  WorkflowRules,
} from '../types/factory';
import {
  PRODUCT_CATEGORY_LABELS,
  STAGE_MAP,
  STAGE_ORDER,
  WORKFLOW_STAGES,
} from '../types/factory';
import {
  formatArabicCurrency,
  formatArabicDate,
  formatArabicDateTime,
  getStageTextClass,
  readFileAsCompressedDataUrl,
  toArabicDigits,
} from '../utils/arabicFormat';

interface OrderExecutionPanelProps {
  order: SurgeryOrder | null;
  catalog: CatalogItem[];
  staff: StaffDirectory;
  workflowRules: WorkflowRules;
  activeRoleName: string;
  hasPermission: (perm: PermissionKey) => boolean;
  onClose: () => void;
  onCompleteReview: (
    orderId: string,
    data: {
      reviewedBy: string;
      kitBoxCode: string;
      reviewNotes: string;
      items: OrderItem[];
    }
  ) => void;
  onCompleteWarehousePrep: (
    orderId: string,
    data: {
      warehouseKeeper: string;
      warehouseNotes: string;
      items: OrderItem[];
    }
  ) => void;
  onCompleteDelivery: (
    orderId: string,
    data: {
      deliveryRep: string;
      hospitalReceiverName: string;
      deliveryNotes: string;
      deliveryProof: UploadedDocument;
    }
  ) => void;
  onCompleteSterilizationSurgery: (
    orderId: string,
    data: {
      technicalRep: string;
      operatingRoomNumber: string;
      sterilizationCompleted: boolean;
      surgeryNotes: string;
    }
  ) => void;
  onCompleteConsumption: (
    orderId: string,
    data: {
      technicalRep: string;
      consumptionCertDoc: UploadedDocument;
      consumptionNotes: string;
      items: OrderItem[];
    }
  ) => void;
  onCompleteReturn: (
    orderId: string,
    data: {
      returnRep: string;
      returnReceivedBy: string;
      returnNotes: string;
      items: OrderItem[];
    }
  ) => void;
  onDeleteOrder: (orderId: string) => void;
}

export function OrderExecutionPanel({
  order,
  catalog,
  staff,
  workflowRules,
  activeRoleName,
  hasPermission,
  onClose,
  onCompleteReview,
  onCompleteWarehousePrep,
  onCompleteDelivery,
  onCompleteSterilizationSurgery,
  onCompleteConsumption,
  onCompleteReturn,
  onDeleteOrder,
}: OrderExecutionPanelProps) {
  // حالة المرحلة ٢ (المراجعة وتجهيز البيانات للمخزن)
  const [reviewedBy, setReviewedBy] = useState(staff.reviewers[0] || '');
  const [kitBoxCode, setKitBoxCode] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [draftItems, setDraftItems] = useState<OrderItem[]>([]);
  const [selectedCatalogId, setSelectedCatalogId] = useState(catalog[0]?.id || '');
  const [addQty, setAddQty] = useState(1);

  // حالة المرحلة ٣ (تجهيز المخزن)
  const [warehouseKeeper, setWarehouseKeeper] = useState(
    staff.warehouseKeepers[0] || ''
  );
  const [warehouseNotes, setWarehouseNotes] = useState('');
  const [prepItems, setPrepItems] = useState<OrderItem[]>([]);

  // حالة المرحلة ٤ (التوصيل وإثبات التسليم)
  const [deliveryRep, setDeliveryRep] = useState(staff.deliveryReps[0] || '');
  const [hospitalReceiverName, setHospitalReceiverName] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryProofDoc, setDeliveryProofDoc] = useState<
    UploadedDocument | undefined
  >(undefined);

  // حالة المرحلة ٥ (التعقيم والعمليات)
  const [technicalRep, setTechnicalRep] = useState(staff.technicalReps[0] || '');
  const [operatingRoomNumber, setOperatingRoomNumber] = useState('');
  const [sterilizationConfirmed, setSterilizationConfirmed] = useState(true);
  const [surgeryNotes, setSurgeryNotes] = useState('');

  // حالة المرحلة ٦ (الشهادة الإدارية وتسجيل المستهلك)
  const [consumptionCertDoc, setConsumptionCertDoc] = useState<
    UploadedDocument | undefined
  >(undefined);
  const [consumptionNotes, setConsumptionNotes] = useState('');
  const [consumptionItems, setConsumptionItems] = useState<OrderItem[]>([]);

  // حالة المرحلة ٧ (إرجاع باقي البضاعة للمخزن)
  const [returnRep, setReturnRep] = useState(staff.deliveryReps[0] || '');
  const [returnReceivedBy, setReturnReceivedBy] = useState(
    staff.warehouseKeepers[0] || ''
  );
  const [returnNotes, setReturnNotes] = useState('');
  const [returnItems, setReturnItems] = useState<OrderItem[]>([]);

  const [stepError, setStepError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!order) return;
    setStepError('');
    setConfirmDelete(false);

    // تهيئة المرحلة ٢
    setReviewedBy(order.reviewedBy || staff.reviewers[0] || '');
    setKitBoxCode(order.kitBoxCode || `صندوق-${toArabicDigits(Math.floor(100 + Math.random() * 800))}`);
    setReviewNotes(order.reviewNotes || '');
    setDraftItems(order.items.length > 0 ? order.items : []);
    setSelectedCatalogId(catalog[0]?.id || '');
    setAddQty(1);

    // تهيئة المرحلة ٣
    setWarehouseKeeper(order.warehouseKeeper || staff.warehouseKeepers[0] || '');
    setWarehouseNotes(order.warehouseNotes || '');
    setPrepItems(
      order.items.map((i) => ({
        ...i,
        prepared: i.prepared,
        lotNumber: i.lotNumber || 'تشغيلة-٢٦٠١',
      }))
    );

    // تهيئة المرحلة ٤
    setDeliveryRep(order.deliveryRep || staff.deliveryReps[0] || '');
    setHospitalReceiverName(order.hospitalReceiverName || '');
    setDeliveryNotes(order.deliveryNotes || '');
    setDeliveryProofDoc(order.deliveryProof);

    // تهيئة المرحلة ٥
    setTechnicalRep(order.technicalRep || staff.technicalReps[0] || '');
    setOperatingRoomNumber(order.operatingRoomNumber || 'غرفة عمليات ١');
    setSterilizationConfirmed(true);
    setSurgeryNotes(order.surgeryNotes || '');

    // تهيئة المرحلة ٦
    setConsumptionCertDoc(order.consumptionCertDoc);
    setConsumptionNotes(order.consumptionNotes || '');
    setConsumptionItems(
      order.items.map((i) => ({
        ...i,
        consumedQty: i.consumedQty,
        returnedQty: Math.max(0, i.requestedQty - i.consumedQty),
      }))
    );

    // تهيئة المرحلة ٧
    setReturnRep(order.returnRep || order.deliveryRep || staff.deliveryReps[0] || '');
    setReturnReceivedBy(
      order.returnReceivedBy || order.warehouseKeeper || staff.warehouseKeepers[0] || ''
    );
    setReturnNotes(order.returnNotes || '');
    setReturnItems(
      order.items.map((i) => ({
        ...i,
        returnedQty: Math.max(0, i.requestedQty - i.consumedQty),
        returnVerified: i.returnVerified,
      }))
    );
  }, [order, catalog, staff]);

  if (!order) return null;

  const currentStageIdx = STAGE_ORDER.indexOf(order.stage);

  // إضافة بند في المرحلة ٢
  const handleAddItemFromCatalog = () => {
    const found = catalog.find((c) => c.id === selectedCatalogId);
    if (!found) return;
    const qty = Math.max(1, addQty);
    setDraftItems((prev) => {
      const existing = prev.find((p) => p.catalogId === found.id);
      if (existing) {
        return prev.map((p) =>
          p.catalogId === found.id
            ? { ...p, requestedQty: p.requestedQty + qty }
            : p
        );
      }
      return [
        ...prev,
        {
          id: `itm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          catalogId: found.id,
          code: found.code,
          name: found.name,
          category: found.category,
          spec: found.spec,
          requestedQty: qty,
          prepared: false,
          lotNumber: '',
          consumedQty: 0,
          returnedQty: 0,
          returnVerified: false,
          unitPrice: found.unitPrice,
        },
      ];
    });
    setAddQty(1);
    setStepError('');
  };

  const handleUploadDeliveryProof = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsCompressedDataUrl(file);
    setDeliveryProofDoc({
      id: `doc-${Date.now()}`,
      fileName: file.name,
      fileType: 'إثبات تسليم للمستشفى',
      dataUrl,
      uploadedAt: new Date().toISOString(),
      uploadedBy: deliveryRep,
    });
    setStepError('');
  };

  const handleUploadConsumptionCert = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsCompressedDataUrl(file);
    setConsumptionCertDoc({
      id: `doc-${Date.now()}`,
      fileName: file.name,
      fileType: 'شهادة إدارية بالمستهلك',
      dataUrl,
      uploadedAt: new Date().toISOString(),
      uploadedBy: order.technicalRep || technicalRep,
    });
    setStepError('');
  };

  // حفظ المرحلة ٢
  const submitStage2 = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftItems.length === 0) {
      setStepError('يرجى إضافة صنف واحد على الأقل من الشرائح أو المسامير لإرساله إلى المخزن.');
      return;
    }
    onCompleteReview(order.id, {
      reviewedBy,
      kitBoxCode,
      reviewNotes,
      items: draftItems,
    });
  };

  // حفظ المرحلة ٣
  const submitStage3 = (e: React.FormEvent) => {
    e.preventDefault();
    const allChecked = prepItems.every((i) => i.prepared);
    if (!allChecked) {
      setStepError('يرجى التأشير على تجهيز كافة البنود المطلوبة قبل تسليم الصندوق للمندوب.');
      return;
    }
    if (
      workflowRules.requireLotNumbers &&
      prepItems.some((i) => !i.lotNumber.trim())
    ) {
      setStepError('قواعد التشغيل تلزم إدخال رقم التشغيلة لكل صنف قبل إتمام التجهيز.');
      return;
    }
    onCompleteWarehousePrep(order.id, {
      warehouseKeeper,
      warehouseNotes,
      items: prepItems,
    });
  };

  // حفظ المرحلة ٤
  const submitStage4 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hospitalReceiverName.trim()) {
      setStepError('يرجى كتابة اسم المستلم داخل المستشفى.');
      return;
    }
    if (workflowRules.requireDeliveryProofFile && !deliveryProofDoc) {
      setStepError('قواعد التشغيل تلزم رفع صورة أو ملف إثبات التسليم قبل إتمام هذه المرحلة.');
      return;
    }
    const proof: UploadedDocument = deliveryProofDoc || {
      id: `doc-${Date.now()}`,
      fileName: `إثبات_تسليم_${order.orderNumber}.مستند`,
      fileType: 'إثبات تسليم موثق',
      uploadedAt: new Date().toISOString(),
      uploadedBy: deliveryRep,
      note: 'تم التوثيق اليدوي لسند الاستلام الموقع.',
    };
    onCompleteDelivery(order.id, {
      deliveryRep,
      hospitalReceiverName,
      deliveryNotes,
      deliveryProof: proof,
    });
  };

  // حفظ المرحلة ٥
  const submitStage5 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sterilizationConfirmed) {
      setStepError('يرجى تأكيد استلام المستشفى وتعقيم الطقم قبل إتمام هذه المرحلة.');
      return;
    }
    onCompleteSterilizationSurgery(order.id, {
      technicalRep,
      operatingRoomNumber,
      sterilizationCompleted: sterilizationConfirmed,
      surgeryNotes,
    });
  };

  // حفظ المرحلة ٦
  const submitStage6 = (e: React.FormEvent) => {
    e.preventDefault();
    if (workflowRules.requireConsumptionCertFile && !consumptionCertDoc) {
      setStepError('قواعد التشغيل تلزم رفع الشهادة الإدارية الموقعة قبل تسجيل المستهلك.');
      return;
    }
    const certDoc: UploadedDocument = consumptionCertDoc || {
      id: `doc-${Date.now()}`,
      fileName: `شهادة_إدارية_مستهلك_${order.orderNumber}.مستند`,
      fileType: 'شهادة إدارية بالمستهلك',
      uploadedAt: new Date().toISOString(),
      uploadedBy: order.technicalRep || technicalRep,
      note: 'تم تسجيل الشهادة الإدارية على النظام.',
    };
    onCompleteConsumption(order.id, {
      technicalRep: order.technicalRep || technicalRep,
      consumptionCertDoc: certDoc,
      consumptionNotes,
      items: consumptionItems,
    });
  };

  // حفظ المرحلة ٧
  const submitStage7 = (e: React.FormEvent) => {
    e.preventDefault();
    const allVerified = returnItems.every((i) => i.returnVerified);
    if (workflowRules.requireAllReturnVerification && !allVerified) {
      setStepError('قواعد التشغيل تلزم مطابقة وتأكيد استلام كافة الأصناف المرتجعة قبل إغلاق الطلب.');
      return;
    }
    onCompleteReturn(order.id, {
      returnRep,
      returnReceivedBy,
      returnNotes,
      items: returnItems,
    });
  };

  const renderPermissionBlockedCard = (stageTitle: string, suggestedRole: string) => (
    <div className="border border-slate-200 rounded-lg p-5 bg-slate-50/70 flex items-start gap-3">
      <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
      <div className="text-xs space-y-1">
        <div className="font-bold text-slate-900">
          لا تتوفر صلاحية تنفيذ {stageTitle}
        </div>
        <p className="text-slate-600 leading-relaxed">
          الدور النشط حالياً ({activeRoleName}) غير مخوّل لتنفيذ هذه المرحلة. يمكن
          تفعيل الصلاحية أو التبديل إلى دور «{suggestedRole}» من صفحة الصلاحيات والقواعد.
        </p>
      </div>
    </div>
  );

  const totalConsumedValue = (
    order.stage === 'sterilization_surgery' ? consumptionItems : order.items
  ).reduce((sum, i) => sum + i.consumedQty * i.unitPrice, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-3xl bg-white h-full border-s border-slate-200 flex flex-col overflow-hidden"
      >
        {/* ترويسة اللوحة */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-900 tabular-nums">
                {order.orderNumber}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className={getStageTextClass(order.stage)}>
                {STAGE_MAP[order.stage].shortTitle}
              </span>
              {order.urgency === 'urgent' && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-red-700 font-semibold">حالة طارئة</span>
                </>
              )}
              {order.kitBoxCode && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-slate-500">{order.kitBoxCode}</span>
                </>
              )}
            </div>
            <h2 className="text-base font-bold text-slate-900 mt-1 truncate">
              {order.hospitalName} — {order.surgeryType}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {order.surgeonName} · موعد العملية: {formatArabicDate(order.surgeryDate)}{' '}
              {order.surgeryTime ? `الساعة ${order.surgeryTime}` : ''}
              {order.patientReference ? ` · ${order.patientReference}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* محتوى اللوحة القابل للتمرير */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* شريط تقدم المراحل السبع */}
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-2.5">
              تقدم مراحل الطلب السبعة
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
              {WORKFLOW_STAGES.map((st, idx) => {
                const isDone = currentStageIdx > idx || order.stage === 'completed';
                const isCurrent = currentStageIdx === idx;
                return (
                  <div
                    key={st.id}
                    className={`p-2 rounded-lg border text-xs ${
                      isDone
                        ? 'bg-[#0095eb]/8 border-[#0095eb]/30 text-[#153587]'
                        : isCurrent
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-bold tabular-nums">
                        {toArabicDigits(st.stepNumber)}
                      </span>
                      {isDone && <Check className="w-3.5 h-3.5 text-[#007cc3]" />}
                    </div>
                    <div className="text-[11px] font-medium leading-tight">
                      {st.shortTitle}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* بيانات الطلب الأولي (المرحلة ١) */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">
                ١. تفاصيل الطلب الأولي المستلم
              </span>
              <span className="text-slate-500">المستلم: {order.receivedBy}</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {order.rawRequestNotes}
            </p>
            {order.initialAttachment && (
              <div className="pt-2 border-t border-slate-200/80 text-xs text-[#153587]">
                <span>مرفق الطلب: {order.initialAttachment.fileName}</span>
                {order.initialAttachment.dataUrl && (
                  <img
                    src={order.initialAttachment.dataUrl}
                    alt="مرفق طلب العملية"
                    className="mt-2 max-h-40 rounded-lg border border-slate-200 object-contain bg-white"
                  />
                )}
              </div>
            )}
          </div>

          {/* ==================== قسم تنفيذ المرحلة التالية ==================== */}

          {/* المرحلة ٢: مراجعة الطلب وتحويل البيانات للمخزن */}
          {order.stage === 'received' &&
            (!hasPermission('review_order') ? (
              renderPermissionBlockedCard('المرحلة ٢ (مراجعة الطلب وتحويله للمخزن)', 'مراجع الطلبات')
            ) : (
            <form
              onSubmit={submitStage2}
              className="border border-slate-200 rounded-lg p-5 space-y-4 bg-white"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  تنفيذ المرحلة ٢ — مراجعة الطلب وتحويل المعلومات لبيانات واضحة للمخزن
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  اختر الشرائح والمسامير والآلات المطلوبة بدقة ليبدأ المخزن في تجهيزها
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    الموظف المراجع
                  </label>
                  <select
                    value={reviewedBy}
                    onChange={(e) => setReviewedBy(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  >
                    {staff.reviewers.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    رقم الصندوق / الطقم المخصص
                  </label>
                  <input
                    type="text"
                    value={kitBoxCode}
                    onChange={(e) => setKitBoxCode(e.target.value)}
                    placeholder="مثال: صندوق-٣٠٥"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  />
                </div>
              </div>

              {/* إضافة أصناف من كتالوج المصنع */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  إضافة شرائح ومسامير وآلات لأمر التجهيز
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedCatalogId}
                    onChange={(e) => setSelectedCatalogId(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  >
                    {catalog.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.name} ({c.spec}) [المتاح: {toArabicDigits(c.availableStock)}]
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={addQty}
                    onChange={(e) => setAddQty(Number(e.target.value) || 1)}
                    aria-label="الكمية"
                    className="w-20 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-center tabular-nums focus:outline-none focus:border-[#153587]"
                  />
                  <button
                    type="button"
                    onClick={handleAddItemFromCatalog}
                    className="inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة البند</span>
                  </button>
                </div>

                {draftItems.length > 0 && (
                  <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-lg overflow-hidden">
                    {draftItems.map((item) => (
                      <div
                        key={item.id}
                        className="px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900">
                            {item.code} · {item.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {PRODUCT_CATEGORY_LABELS[item.category]} · {item.spec}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="number"
                            min={1}
                            value={item.requestedQty}
                            onChange={(e) => {
                              const nextVal = Math.max(1, Number(e.target.value) || 1);
                              setDraftItems((prev) =>
                                prev.map((p) =>
                                  p.id === item.id ? { ...p, requestedQty: nextVal } : p
                                )
                              );
                            }}
                            className="w-16 px-2 py-1 text-xs border border-slate-200 rounded text-center tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraftItems((prev) =>
                                prev.filter((p) => p.id !== item.id)
                              )
                            }
                            aria-label="حذف البند"
                            className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ملاحظات وتوجيهات لأمين المخزن
                </label>
                <textarea
                  rows={2}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="أي ملاحظات إضافية حول المقاسات الاحتياطية أو التجهيز..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587] resize-none"
                />
              </div>

              {stepError && (
                <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {stepError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer"
                >
                  اعتماد البيانات وإرسالها إلى المخزن
                </button>
              </div>
            </form>
            ))}

          {/* المرحلة ٣: قيام المخزن بتجهيز المطلوب */}
          {order.stage === 'reviewed' &&
            (!hasPermission('warehouse_prep') ? (
              renderPermissionBlockedCard('المرحلة ٣ (تجهيز المخزن)', 'أمين المخزن')
            ) : (
            <form
              onSubmit={submitStage3}
              className="border border-slate-200 rounded-lg p-5 space-y-4 bg-white"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    تنفيذ المرحلة ٣ — تجهيز المخزن للمطلوب
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    راجع كل بند وأدخل رقم التشغيلة ثم أكد تجهيزه لخصمه مؤقتاً من المخزن
                  </p>
                </div>
                <PackageCheck className="w-5 h-5 text-[#007cc3] shrink-0" />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  أمين المخزن القائم بالتجهيز
                </label>
                <select
                  value={warehouseKeeper}
                  onChange={(e) => setWarehouseKeeper(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                >
                  {staff.warehouseKeepers.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    قائمة تجهيز الصندوق ({order.kitBoxCode || 'طقم العملية'})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPrepItems((prev) => prev.map((i) => ({ ...i, prepared: true })))
                    }
                    className="text-[#007cc3] font-medium hover:text-[#153587] cursor-pointer"
                  >
                    تحديد الكل كجاهز
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {prepItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={item.prepared}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setPrepItems((prev) =>
                              prev.map((p) =>
                                p.id === item.id ? { ...p, prepared: checked } : p
                              )
                            );
                            setStepError('');
                          }}
                          className="mt-0.5 accent-[#153587] w-4 h-4 cursor-pointer"
                        />
                        <div>
                          <div className="font-medium text-slate-900">
                            {item.code} · {item.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {item.spec} · الكمية المطلوبة:{' '}
                            <strong className="text-slate-900 tabular-nums">
                              {toArabicDigits(item.requestedQty)}
                            </strong>
                          </div>
                        </div>
                      </label>
                      <input
                        type="text"
                        value={item.lotNumber}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPrepItems((prev) =>
                            prev.map((p) =>
                              p.id === item.id ? { ...p, lotNumber: val } : p
                            )
                          );
                        }}
                        placeholder="رقم التشغيلة"
                        className="sm:w-36 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ملاحظات المخزن عند التجهيز
                </label>
                <textarea
                  rows={2}
                  value={warehouseNotes}
                  onChange={(e) => setWarehouseNotes(e.target.value)}
                  placeholder="مثال: تم إغلاق الصندوق بختم الأمان وتسليم كشف المحتويات..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587] resize-none"
                />
              </div>

              {stepError && (
                <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {stepError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer"
                >
                  تأكيد التجهيز وتسليم الصندوق لمندوب التوصيل
                </button>
              </div>
            </form>
            ))}

          {/* المرحلة ٤: مندوب التوصيل يستلم ويسلم المستشفى ويرفع ما يثبت التسليم */}
          {order.stage === 'warehouse_prep' &&
            (!hasPermission('deliver_order') ? (
              renderPermissionBlockedCard('المرحلة ٤ (التوصيل ورفع إثبات التسليم)', 'مندوب التوصيل')
            ) : (
            <form
              onSubmit={submitStage4}
              className="border border-slate-200 rounded-lg p-5 space-y-4 bg-white"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    تنفيذ المرحلة ٤ — توصيل الطلب للمستشفى ورفع ما يثبت التسليم
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    سجل بيانات مندوب التوصيل والمستلم بالمستشفى وارفع صورة إذن الاستلام الموقع
                  </p>
                </div>
                <Truck className="w-5 h-5 text-[#007cc3] shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    مندوب التوصيل
                  </label>
                  <select
                    value={deliveryRep}
                    onChange={(e) => setDeliveryRep(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  >
                    {staff.deliveryReps.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    اسم المستلم في المستشفى *
                  </label>
                  <input
                    type="text"
                    value={hospitalReceiverName}
                    onChange={(e) => setHospitalReceiverName(e.target.value)}
                    placeholder="مثال: أ. محمود — مسؤول التعقيم المركزي"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  رفع ما يثبت التسليم (صورة إيصال الاستلام أو الختم)
                  {workflowRules.requireDeliveryProofFile ? ' *' : ''}
                </label>
                <label className="flex flex-col items-center justify-center gap-1.5 px-4 py-4 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100/80 transition-colors cursor-pointer text-xs text-slate-600">
                  <Upload className="w-5 h-5 text-[#007cc3]" />
                  <span className="font-medium text-slate-800">
                    {deliveryProofDoc
                      ? `تم اختيار الملف: ${deliveryProofDoc.fileName}`
                      : 'اضغط لرفع صورة إذن التسليم الموقع من المستشفى'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleUploadDeliveryProof}
                    className="hidden"
                  />
                </label>
                {deliveryProofDoc?.dataUrl && (
                  <img
                    src={deliveryProofDoc.dataUrl}
                    alt="معاينة إثبات التسليم"
                    className="mt-2.5 max-h-44 rounded-lg border border-slate-200 object-contain bg-slate-50"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ملاحظات التوصيل
                </label>
                <textarea
                  rows={2}
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="وقت التسليم أو أي ملاحظات من المستشفى..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587] resize-none"
                />
              </div>

              {stepError && (
                <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {stepError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer"
                >
                  تأكيد التسليم للمستشفى ورفع الإثبات
                </button>
              </div>
            </form>
            ))}

          {/* المرحلة ٥: تعقيم المستشفى وحضور المندوب الفني في العمليات */}
          {order.stage === 'delivery' &&
            (!hasPermission('attend_surgery') ? (
              renderPermissionBlockedCard('المرحلة ٥ (التعقيم وحضور العمليات)', 'المندوب الفني')
            ) : (
            <form
              onSubmit={submitStage5}
              className="border border-slate-200 rounded-lg p-5 space-y-4 bg-white"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    تنفيذ المرحلة ٥ — تعقيم المستشفى وحضور المندوب الفني في العمليات
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    تأكيد استلام المستشفى وتعقيم الطقم وتسجيل المندوب الفني الحاضر بالعملية
                  </p>
                </div>
                <ShieldCheck className="w-5 h-5 text-[#007cc3] shrink-0" />
              </div>

              <label className="flex items-center gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sterilizationConfirmed}
                  onChange={(e) => setSterilizationConfirmed(e.target.checked)}
                  className="w-4 h-4 accent-[#153587] cursor-pointer"
                />
                <span className="font-medium">
                  تم استلام المطلوب في المستشفى وإتمام دورة التعقيم بنجاح قبل بدء العملية
                </span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    المندوب الفني من المصنع (الحاضر في العمليات)
                  </label>
                  <select
                    value={technicalRep}
                    onChange={(e) => setTechnicalRep(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  >
                    {staff.technicalReps.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    غرفة العمليات
                  </label>
                  <input
                    type="text"
                    value={operatingRoomNumber}
                    onChange={(e) => setOperatingRoomNumber(e.target.value)}
                    placeholder="مثال: غرفة عمليات رقم ٢"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ملاحظات المندوب الفني أثناء العملية
                </label>
                <textarea
                  rows={2}
                  value={surgeryNotes}
                  onChange={(e) => setSurgeryNotes(e.target.value)}
                  placeholder="سجل أي ملاحظات فنية عن سير العملية أو استخدام الشرائح والمسامير..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587] resize-none"
                />
              </div>

              {stepError && (
                <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {stepError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer"
                >
                  تأكيد إتمام التعقيم والعملية والانتقال لتسجيل المستهلك
                </button>
              </div>
            </form>
            ))}

          {/* المرحلة ٦: رفع شهادة إدارية بالمستهلك وتسجيل المستهلك على النظام */}
          {order.stage === 'sterilization_surgery' &&
            (!hasPermission('record_consumption') ? (
              renderPermissionBlockedCard('المرحلة ٦ (رفع الشهادة الإدارية وتسجيل المستهلك)', 'المندوب الفني')
            ) : (
            <form
              onSubmit={submitStage6}
              className="border border-slate-200 rounded-lg p-5 space-y-4 bg-white"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    تنفيذ المرحلة ٦ — رفع الشهادة الإدارية وتسجيل المستهلك على النظام
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    يرفع المندوب الفني الشهادة الإدارية الموقعة ويسجل الكميات المستهلكة فعلياً لحساب المرتجع تلقائياً
                  </p>
                </div>
                <FileCheck2 className="w-5 h-5 text-[#007cc3] shrink-0" />
              </div>

              {/* رفع الشهادة الإدارية */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  رفع الشهادة الإدارية بما تم استهلاكه في العملية
                  {workflowRules.requireConsumptionCertFile ? ' *' : ''}
                </label>
                <label className="flex flex-col items-center justify-center gap-1.5 px-4 py-4 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100/80 transition-colors cursor-pointer text-xs text-slate-600">
                  <Upload className="w-5 h-5 text-[#007cc3]" />
                  <span className="font-medium text-slate-800">
                    {consumptionCertDoc
                      ? `تم إرفاق الشهادة: ${consumptionCertDoc.fileName}`
                      : 'اضغط لرفع صورة الشهادة الإدارية المعتمدة من المستشفى'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleUploadConsumptionCert}
                    className="hidden"
                  />
                </label>
                {consumptionCertDoc?.dataUrl && (
                  <img
                    src={consumptionCertDoc.dataUrl}
                    alt="معاينة الشهادة الإدارية"
                    className="mt-2.5 max-h-44 rounded-lg border border-slate-200 object-contain bg-slate-50"
                  />
                )}
              </div>

              {/* جدول تسجيل المستهلك الفعلي */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    تسجيل الكمية المستهلكة لكل صنف
                  </span>
                  <span className="font-semibold text-[#153587] tabular-nums">
                    إجمالي قيمة المستهلك: {formatArabicCurrency(totalConsumedValue)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 px-3 text-start font-medium">الصنف</th>
                        <th className="py-2 px-3 text-center font-medium">المُرسَل</th>
                        <th className="py-2 px-3 text-center font-medium">المُستهلك فعلياً</th>
                        <th className="py-2 px-3 text-center font-medium">الباقي للإرجاع</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {consumptionItems.map((item) => {
                        const remaining = Math.max(
                          0,
                          item.requestedQty - item.consumedQty
                        );
                        return (
                          <tr key={item.id}>
                            <td className="py-2.5 px-3">
                              <div className="font-medium text-slate-900">
                                {item.code} · {item.name}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {item.spec}
                                {item.unitPrice > 0
                                  ? ` · ${formatArabicCurrency(item.unitPrice)}`
                                  : ' · آلات تُعاد للمخزن'}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-center font-medium tabular-nums">
                              {toArabicDigits(item.requestedQty)}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              {item.category === 'instrument' ? (
                                <span className="text-slate-400">غير مستهلك</span>
                              ) : (
                                <input
                                  type="number"
                                  min={0}
                                  max={item.requestedQty}
                                  value={item.consumedQty}
                                  onChange={(e) => {
                                    const val = Math.min(
                                      item.requestedQty,
                                      Math.max(0, Number(e.target.value) || 0)
                                    );
                                    setConsumptionItems((prev) =>
                                      prev.map((p) =>
                                        p.id === item.id
                                          ? {
                                              ...p,
                                              consumedQty: val,
                                              returnedQty: p.requestedQty - val,
                                            }
                                          : p
                                      )
                                    );
                                  }}
                                  className="w-16 px-2 py-1 border border-slate-300 rounded text-center font-semibold text-[#153587] tabular-nums focus:outline-none focus:border-[#153587]"
                                />
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold text-slate-700 tabular-nums">
                              {toArabicDigits(remaining)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ملاحظات الشهادة الإدارية
                </label>
                <textarea
                  rows={2}
                  value={consumptionNotes}
                  onChange={(e) => setConsumptionNotes(e.target.value)}
                  placeholder="رقم الشهادة الإدارية أو أي ملاحظات إضافية من المستشفى..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587] resize-none"
                />
              </div>

              {stepError && (
                <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {stepError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer"
                >
                  حفظ الشهادة وتسجيل المستهلك على النظام
                </button>
              </div>
            </form>
            ))}

          {/* المرحلة ٧: استلام المندوب لباقي البضاعة وإرجاعها للمخزن */}
          {order.stage === 'consumption_cert' &&
            (!hasPermission('warehouse_return') ? (
              renderPermissionBlockedCard('المرحلة ٧ (استلام المرتجع وإغلاق الطلب)', 'أمين المخزن')
            ) : (
            <form
              onSubmit={submitStage7}
              className="border border-slate-200 rounded-lg p-5 space-y-4 bg-white"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    تنفيذ المرحلة ٧ — استلام باقي البضاعة وإرجاعها إلى المخزن
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    يتسلم المندوب القطع المتبقية والأطقم الجراحية ويسلمها لأمين المخزن لإعادتها للرصيد وإغلاق الطلب
                  </p>
                </div>
                <RotateCcw className="w-5 h-5 text-[#007cc3] shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    المندوب مستلم باقي البضاعة من المستشفى
                  </label>
                  <select
                    value={returnRep}
                    onChange={(e) => setReturnRep(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  >
                    {[...staff.deliveryReps, ...staff.technicalReps].map((rep) => (
                      <option key={rep} value={rep}>
                        {rep}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    أمين المخزن مستلم المرتجع
                  </label>
                  <select
                    value={returnReceivedBy}
                    onChange={(e) => setReturnReceivedBy(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  >
                    {staff.warehouseKeepers.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    كشف مطابقة باقي البضاعة المرتجعة للمخزن
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setReturnItems((prev) =>
                        prev.map((i) => ({ ...i, returnVerified: true }))
                      )
                    }
                    className="text-[#007cc3] font-medium hover:text-[#153587] cursor-pointer"
                  >
                    تأكيد مطابقة الكل
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {returnItems.map((item) => (
                    <label
                      key={item.id}
                      className="p-3 flex items-center justify-between gap-3 text-xs cursor-pointer hover:bg-slate-50"
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={item.returnVerified}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setReturnItems((prev) =>
                              prev.map((p) =>
                                p.id === item.id
                                  ? { ...p, returnVerified: checked }
                                  : p
                              )
                            );
                            setStepError('');
                          }}
                          className="mt-0.5 w-4 h-4 accent-[#153587] cursor-pointer"
                        />
                        <div>
                          <div className="font-medium text-slate-900">
                            {item.code} · {item.name}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            مُرسَل: {toArabicDigits(item.requestedQty)} · مُستهلك:{' '}
                            {toArabicDigits(item.consumedQty)}
                          </div>
                        </div>
                      </div>
                      <span className="font-bold text-[#153587] whitespace-nowrap tabular-nums">
                        مرتجع للمخزن: {toArabicDigits(item.returnedQty)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ملاحظات استلام المرتجع بالمخزن
                </label>
                <textarea
                  rows={2}
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="حالة الصندوق والآلات الجراحية عند العودة..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587] resize-none"
                />
              </div>

              {stepError && (
                <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {stepError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
                >
                  تأكيد إرجاع باقي البضاعة للمخزن وإغلاق الطلب
                </button>
              </div>
            </form>
            ))}

          {/* حالة الإغلاق الكامل */}
          {order.stage === 'completed' && (
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-lg flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <div className="font-bold text-emerald-900">
                  اكتملت جميع المراحل السبع وأُعيد باقي البضاعة إلى المخزن
                </div>
                <div className="text-emerald-800">
                  استلم المرتجع: {order.returnReceivedBy} عن طريق المندوب {order.returnRep} بتاريخ{' '}
                  {order.returnedAt ? formatArabicDateTime(order.returnedAt) : '—'}
                </div>
              </div>
            </div>
          )}

          {/* ملخص البنود والمستهلك والمرتجع (يظهر بعد المرحلة ٢) */}
          {order.items.length > 0 && order.stage !== 'sterilization_surgery' && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-700">
                  بيان الشرائح والمسامير والآلات ({order.kitBoxCode || 'طقم العملية'})
                </h3>
                {totalConsumedValue > 0 && (
                  <span className="text-xs font-semibold text-[#153587] tabular-nums">
                    قيمة المستهلك: {formatArabicCurrency(totalConsumedValue)}
                  </span>
                )}
              </div>
              <div className="border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="py-2 px-3 text-start font-medium">الصنف</th>
                      <th className="py-2 px-3 text-start font-medium">التشغيلة</th>
                      <th className="py-2 px-3 text-center font-medium">المُرسَل</th>
                      <th className="py-2 px-3 text-center font-medium">المُستهلك</th>
                      <th className="py-2 px-3 text-center font-medium">المرتجع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-slate-900">
                            {item.code} · {item.name}
                          </div>
                          <div className="text-[11px] text-slate-500">{item.spec}</div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {item.lotNumber || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-center tabular-nums">
                          {toArabicDigits(item.requestedQty)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-medium text-[#153587] tabular-nums">
                          {toArabicDigits(item.consumedQty)}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-700 tabular-nums">
                          {toArabicDigits(item.returnedQty)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* المستندات المرفوعة (إثبات التسليم + الشهادة الإدارية) */}
          {(order.deliveryProof || order.consumptionCertDoc) && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <h3 className="text-xs font-semibold text-slate-700">
                المستندات والشهادات المرفوعة
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {order.deliveryProof && (
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs">
                    <div className="font-semibold text-slate-900">
                      إثبات التسليم للمستشفى (المرحلة ٤)
                    </div>
                    <div className="text-slate-600 truncate">
                      {order.deliveryProof.fileName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      بواسطة: {order.deliveryProof.uploadedBy} · المستلم:{' '}
                      {order.hospitalReceiverName}
                    </div>
                    {order.deliveryProof.dataUrl && (
                      <img
                        src={order.deliveryProof.dataUrl}
                        alt="إثبات التسليم للمستشفى"
                        className="mt-2 max-h-36 rounded border border-slate-200 object-contain bg-white w-full"
                      />
                    )}
                  </div>
                )}

                {order.consumptionCertDoc && (
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs">
                    <div className="font-semibold text-slate-900">
                      الشهادة الإدارية بالمستهلك (المرحلة ٦)
                    </div>
                    <div className="text-slate-600 truncate">
                      {order.consumptionCertDoc.fileName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      بواسطة: {order.consumptionCertDoc.uploadedBy}
                    </div>
                    {order.consumptionCertDoc.dataUrl && (
                      <img
                        src={order.consumptionCertDoc.dataUrl}
                        alt="الشهادة الإدارية بالمستهلك"
                        className="mt-2 max-h-36 rounded border border-slate-200 object-contain bg-white w-full"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* سجل حركة الطلب الزمني */}
          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-700 mb-3">
              سجل حركة الطلب ({toArabicDigits(order.logs.length)})
            </h3>
            <div className="space-y-2.5">
              {[...order.logs].reverse().map((entry) => (
                <div
                  key={entry.id}
                  className="py-2 border-b border-slate-100 last:border-b-0 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">{entry.actor}</span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {formatArabicDateTime(entry.timestamp)}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1 leading-relaxed">{entry.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* تذييل اللوحة */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0">
          {!confirmDelete ? (
            <>
              <span className="text-xs text-slate-500 tabular-nums">
                آخر تحديث: {formatArabicDateTime(order.updatedAt)}
              </span>
              {hasPermission('delete_order') ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف الطلب</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Lock className="w-3 h-3" />
                  <span>الحذف يتطلب صلاحية إدارية</span>
                </span>
              )}
            </>
          ) : (
            <div className="w-full flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-red-700">
                تأكيد حذف هذا الطلب نهائياً؟
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteOrder(order.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer"
                >
                  نعم، احذف
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
