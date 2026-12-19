import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileDown,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Presentation,
  Printer,
  ShieldCheck,
  Square,
  Video,
} from 'lucide-react';
import type {
  CatalogItem,
  Hospital,
  RoleDefinition,
  StaffDirectory,
  SurgeryOrder,
  WorkflowRules,
} from '../types/factory';
import { PRODUCT_CATEGORY_LABELS, WORKFLOW_STAGES } from '../types/factory';
import { formatArabicCurrency, toArabicDigits } from '../utils/arabicFormat';
import {
  buildWorkedExampleCase,
  downloadPowerPointPresentation,
} from '../utils/pptxPresentationGenerator';
import {
  generatePromoVideo,
  type PromoVideoResult,
} from '../utils/promoVideoGenerator';

interface ClientPresentationViewProps {
  orders: SurgeryOrder[];
  catalog: CatalogItem[];
  hospitals: Hospital[];
  staff: StaffDirectory;
  roles: RoleDefinition[];
  workflowRules: WorkflowRules;
  onStartLiveDemoTour: () => void;
}

type PitchTab = 'pptx' | 'slides' | 'video' | 'guide';

const SLIDE_META: {
  id: number;
  title: string;
  shortTitle: string;
  talkingPoint: string;
}[] = [
  {
    id: 1,
    title: 'الغلاف التنفيذي للمنظومة',
    shortTitle: 'الغلاف',
    talkingPoint:
      'نقدم لكم اليوم المنظومة الرقمية الخاصة بمصنع سمارت تك سوليوشن لإدارة طلبات الشرائح والمسامير للعمليات الجراحية بالكامل باللغة العربية، من أول اتصال من المستشفى وحتى عودة القطع غير المستهلكة إلى المخزن.',
  },
  {
    id: 2,
    title: 'التحديات التشغيلية والحل الرقمي',
    shortTitle: 'التحدي والحل',
    talkingPoint:
      'النظام يعالج أربع نقاط حرجة يواجهها أي مصنع مستلزمات جراحية: وضوح بيانات الطلب للمخزن، توثيق التسليم والشهادات الإدارية، منع عجز المخزون عبر المطابقة الآلية، وتحديد مسؤولية كل موظف بسجل زمني موثق.',
  },
  {
    id: 3,
    title: 'دورة حياة الطلب في ٧ مراحل مترابطة',
    shortTitle: 'المراحل السبعة',
    talkingPoint:
      'تم تصميم سير العمل ليطابق دورة العمل الفعلية داخل المصنع خطوة بخطوة: استلام الطلب، المراجعة، تجهيز المخزن، التوصيل ورفع الإثبات، التعقيم وحضور العمليات، الشهادة الإدارية والمستهلك، وأخيراً إرجاع باقي البضاعة للمخزن.',
  },
  {
    id: 4,
    title: 'لوحة التحكم والمؤشرات الحية',
    shortTitle: 'لوحة التحكم',
    talkingPoint:
      'الأرقام المعروضة أمامكم الآن هي أرقام حية مسحوبة مباشرة من بيانات النظام، وتمنح الإدارة رؤية فورية للطلبات النشطة، قيمة المستهلك الفعلي، الأطقم الموجودة حالياً بالمستشفيات، وتنبيهات الأصناف منخفضة الرصيد.',
  },
  {
    id: 5,
    title: 'مخزن سمارت تك سوليوشن والربط التلقائي',
    shortTitle: 'المخزن والكتالوج',
    talkingPoint:
      'تم تحميل منتجات سمارت تك سوليوشن الفعلية مقسمة بين شرائح الكسور، المسامير وشانز، العمود الفقري، المثبتات الخارجية وإليزاروف، وأطقم الآلات — مع خصم تلقائي عند خروج الطقم وإعادة تلقائية للمرتجع بعد الجراحة.',
  },
  {
    id: 6,
    title: 'الحوكمة والصلاحيات وقواعد التشغيل',
    shortTitle: 'الصلاحيات والقواعد',
    talkingPoint:
      'يضمن النظام أعلى درجات الانضباط التشغيلي بفصل الصلاحيات بين ستة أدوار وظيفية، مع قواعد تشغيل قابلة للتحكم تمنع تجاوز رقم التشغيلة أو إغلاق المرحلة دون رفع إثبات التسليم أو الشهادة الإدارية.',
  },
  {
    id: 7,
    title: 'القيمة المضافة وبدء العرض التفاعلي',
    shortTitle: 'الخلاصة والانطلاق',
    talkingPoint:
      'الآن يمكننا الانتقال مباشرة إلى الجولة التفاعلية الحية داخل التطبيق لمشاهدة كل مرحلة عملياً وتجربة التبديل بين الأدوار، أو تحميل الفيديو التعريفي لمشاركته مع فريق الإدارة.',
  },
];

export function ClientPresentationView({
  orders,
  catalog,
  hospitals,
  staff,
  roles,
  workflowRules,
  onStartLiveDemoTour,
}: ClientPresentationViewProps) {
  const [activeTab, setActiveTab] = useState<PitchTab>('pptx');
  const [slideIndex, setSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoPlaySlides, setAutoPlaySlides] = useState(false);

  // حالة تصدير الباوربوينت والمثال العملي
  const [selectedExampleOrderId, setSelectedExampleOrderId] = useState<string>('');
  const [isExportingPptx, setIsExportingPptx] = useState(false);
  const [pptxNotice, setPptxNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  const workedExample = useMemo(
    () => buildWorkedExampleCase(orders, selectedExampleOrderId || undefined),
    [orders, selectedExampleOrderId]
  );

  // حالة مولد الفيديو التعريفي
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoSceneLabel, setVideoSceneLabel] = useState('');
  const [videoError, setVideoError] = useState('');
  const [videoResult, setVideoResult] = useState<PromoVideoResult | null>(null);

  // حالة تسجيل الشاشة الحي (اختياري)
  const screenRecorderRef = useRef<MediaRecorder | null>(null);
  const [isRecordingScreen, setIsRecordingScreen] = useState(false);
  const [screenNotice, setScreenNotice] = useState('');

  const handleDownloadPptx = async () => {
    if (isExportingPptx) return;
    setIsExportingPptx(true);
    setPptxNotice(null);
    try {
      const fileName = await downloadPowerPointPresentation({
        orders,
        catalog,
        hospitals,
        roles,
        workflowRules,
        selectedOrderId: selectedExampleOrderId || undefined,
      });
      setPptxNotice({
        kind: 'ok',
        text: `تم تحميل ملف الباوربوينت بنجاح (${fileName}) — جاهز للفتح والتعديل مباشرة على برنامج باوربوينت.`,
      });
    } catch {
      setPptxNotice({
        kind: 'err',
        text: 'تعذر إنشاء ملف الباوربوينت في المتصفح الحالي، يرجى المحاولة مرة أخرى.',
      });
    } finally {
      setIsExportingPptx(false);
    }
  };

  const stats = useMemo(() => {
    const activeOrders = orders.filter((o) => o.stage !== 'completed').length;
    const completedOrders = orders.filter((o) => o.stage === 'completed').length;
    const consumedValue = orders.reduce(
      (sum, o) =>
        sum + o.items.reduce((is, i) => is + i.consumedQty * i.unitPrice, 0),
      0
    );
    const consumedPieces = orders.reduce(
      (sum, o) => sum + o.items.reduce((is, i) => is + i.consumedQty, 0),
      0
    );
    const inFieldPieces = orders.reduce((sum, o) => {
      if (o.stockDeducted && !o.returnRestocked && o.stage !== 'completed') {
        return (
          sum +
          o.items.reduce(
            (is, i) => is + Math.max(0, i.requestedQty - i.consumedQty),
            0
          )
        );
      }
      return sum;
    }, 0);
    const totalTeam =
      staff.reviewers.length +
      staff.warehouseKeepers.length +
      staff.deliveryReps.length +
      staff.technicalReps.length;
    const stageCounts = WORKFLOW_STAGES.map((s) => ({
      id: s.id,
      stepNumber: s.stepNumber,
      shortTitle: s.shortTitle,
      count: orders.filter((o) => o.stage === s.id).length,
    }));
    const categoryBreakdown = (
      ['plate', 'screw', 'spine', 'fixator', 'instrument'] as const
    ).map((cat) => {
      const items = catalog.filter((c) => c.category === cat);
      return {
        category: cat,
        label: PRODUCT_CATEGORY_LABELS[cat],
        count: items.length,
        totalStock: items.reduce((s, i) => s + i.availableStock, 0),
      };
    });

    return {
      activeOrders,
      completedOrders,
      consumedValue,
      consumedPieces,
      inFieldPieces,
      totalTeam,
      stageCounts,
      categoryBreakdown,
    };
  }, [orders, catalog, staff]);

  // اختصارات لوحة المفاتيح للتنقل بين الشرائح
  useEffect(() => {
    if (activeTab !== 'slides' && !isFullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === ' ') {
        e.preventDefault();
        setSlideIndex((i) => Math.min(SLIDE_META.length - 1, i + 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSlideIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        setAutoPlaySlides(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeTab, isFullscreen]);

  // تشغيل تلقائي للشرائح
  useEffect(() => {
    if (!autoPlaySlides) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => {
        if (prev >= SLIDE_META.length - 1) {
          setAutoPlaySlides(false);
          return prev;
        }
        return prev + 1;
      });
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoPlaySlides]);

  // تحرير رابط الفيديو القديم عند الاستبدال أو الخروج
  useEffect(() => {
    return () => {
      if (videoResult?.url) {
        URL.revokeObjectURL(videoResult.url);
      }
    };
  }, [videoResult]);

  const handleGeneratePromoVideo = async () => {
    if (isGeneratingVideo) return;
    setVideoError('');
    setVideoProgress(0);
    setVideoSceneLabel('جاري تهيئة مشاهد الفيديو...');
    if (videoResult?.url) {
      URL.revokeObjectURL(videoResult.url);
      setVideoResult(null);
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsGeneratingVideo(true);

    try {
      const res = await generatePromoVideo(
        { orders, catalog, hospitals, roles, workflowRules },
        previewCanvasRef.current,
        (pct, label) => {
          setVideoProgress(pct);
          setVideoSceneLabel(label);
        },
        controller.signal
      );
      setVideoResult(res);
    } catch (err) {
      setVideoError(
        err instanceof Error
          ? err.message
          : 'تعذر توليد الفيديو في المتصفح الحالي.'
      );
    } finally {
      setIsGeneratingVideo(false);
      abortRef.current = null;
    }
  };

  const handleCancelVideo = () => {
    abortRef.current?.abort();
  };

  const handleDownloadGeneratedVideo = () => {
    if (!videoResult) return;
    const a = document.createElement('a');
    a.href = videoResult.url;
    a.download = `عرض_منظومة_سمارت_تك_سوليوشن.${videoResult.extension}`;
    a.click();
  };

  const handleToggleScreenRecording = async () => {
    setScreenNotice('');
    if (isRecordingScreen && screenRecorderRef.current) {
      screenRecorderRef.current.stop();
      setIsRecordingScreen(false);
      return;
    }

    if (
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getDisplayMedia !== 'function'
    ) {
      setScreenNotice(
        'تسجيل الشاشة غير مدعوم داخل هذا الإطار؛ يمكنك استخدام «إنشاء وتحميل الفيديو التعريفي» أعلاه لإنتاج فيديو جاهز مباشرة بدون أذونات إضافية.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      screenRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'تسجيل_العرض_الحي_سمارت_تك.webm';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        setIsRecordingScreen(false);
        setScreenNotice('تم حفظ ملف تسجيل الشاشة بنجاح.');
      };
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      });

      recorder.start();
      setIsRecordingScreen(true);
      setScreenNotice(
        'جاري تسجيل الشاشة الآن — يمكنك بدء الجولة التفاعلية الحية ثم الضغط على «إيقاف وحفظ التسجيل» عند الانتهاء.'
      );
    } catch {
      setScreenNotice(
        'لم يتم تفعيل تسجيل الشاشة (قد يكون المتصفح أو نافذة المعاينة تقيّد التقاط الشاشة). استخدم أداة «إنشاء الفيديو التعريفي المباشر» أعلاه كبديل مضمون ١٠٠٪.'
      );
    }
  };

  // دالة رسم محتوى كل شريحة (تُستخدم للعرض التفاعلي ولطباعة الملف للعميل)
  const renderSlideBody = (idx: number, compactPrint = false) => {
    const maxStageCount = Math.max(1, ...stats.stageCounts.map((s) => s.count));

    if (idx === 0) {
      return (
        <div className="h-full w-full bg-gradient-to-bl from-[#0f2561] via-[#153587] to-[#007cc3] text-white p-8 sm:p-12 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4">
            <div className="bg-white px-5 py-3 rounded-lg inline-flex items-center">
              <img
                src="/assets/brand/smarttech-logo-color.png"
                alt="شعار سمارت تك سوليوشن"
                referrerPolicy="no-referrer"
                className="h-9 sm:h-11 w-auto object-contain"
              />
            </div>
            <div className="text-xs sm:text-sm text-sky-200 font-medium">
              عرض تقديمي تنفيذي للعميل
            </div>
          </div>

          <div className="max-w-3xl space-y-4 my-auto py-6">
            <div className="text-xs sm:text-sm font-semibold text-sky-300">
              سمارت تك سوليوشن · الجودة التي تثق بها منذ ٢٠٠٩
            </div>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">
              المنظومة الرقمية لإدارة طلبات الشرائح والمسامير للعمليات الجراحية
            </h2>
            <p className="text-sm sm:text-base text-sky-100/90 leading-relaxed max-w-2xl">
              منصة عربية متكاملة تربط بين المراجعة والمخزن ومندوبي التوصيل والمناديب الفنيين في غرف العمليات، لضمان دقة التجهيز وتوثيق الاستهلاك والمرتجع لحظة بلحظة.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/15">
            <div>
              <div className="text-[11px] text-sky-200">مراحل دورة الطلب</div>
              <div className="text-lg font-bold tabular-nums mt-0.5">٧ مراحل موثقة</div>
            </div>
            <div>
              <div className="text-[11px] text-sky-200">كتالوج المصنع</div>
              <div className="text-lg font-bold tabular-nums mt-0.5">
                {toArabicDigits(catalog.length)} منتج طبي
              </div>
            </div>
            <div>
              <div className="text-[11px] text-sky-200">المستشفيات المسجلة</div>
              <div className="text-lg font-bold tabular-nums mt-0.5">
                {toArabicDigits(hospitals.length)} مستشفيات
              </div>
            </div>
            <div>
              <div className="text-[11px] text-sky-200">الصلاحيات والحوكمة</div>
              <div className="text-lg font-bold tabular-nums mt-0.5">
                {toArabicDigits(roles.length)} أدوار وظيفية
              </div>
            </div>
          </div>
        </div>
      );
    }

    const slideHeader = (title: string, subtitle: string) => (
      <div className="pb-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
        <div>
          <div className="text-xs font-semibold text-[#007cc3]">
            الشريحة {toArabicDigits(idx + 1)} من {toArabicDigits(SLIDE_META.length)} ·{' '}
            {SLIDE_META[idx].shortTitle}
          </div>
          <h2 className="text-lg sm:text-2xl font-bold text-[#161922] mt-0.5">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <img
          src="/assets/brand/smarttech-logo-color.png"
          alt="سمارت تك سوليوشن"
          referrerPolicy="no-referrer"
          className="h-8 w-auto object-contain hidden sm:block shrink-0"
        />
      </div>
    );

    if (idx === 1) {
      const comparisons = [
        {
          challenge: 'الاعتماد على المكالمات والرسائل غير المنظمة عند طلب العملية',
          solution: 'نموذج استلام منظم ومراجعة دقيقة تحول الطلب إلى قائمة واضحة بأكواد المخزن',
        },
        {
          challenge: 'صعوبة إثبات استلام المستشفى للطقم أو تأخر الشهادة الإدارية بالمستهلك',
          solution: 'رفع إثبات التسليم والشهادة الإدارية مباشرة وإلزامياً داخل سجل كل طلب',
        },
        {
          challenge: 'عجز المخزون وفقدان الشرائح والمسامير المرتجعة بعد العمليات',
          solution: 'خصم آلي عند التجهيز ومطابقة فورية للمستهلك وإعادة المرتجع للرصيد تلقائياً',
        },
        {
          challenge: 'غياب الرؤية الموحدة لمسؤولية كل مرحلة وتأخر تقارير الإدارة',
          solution: 'سجل حركة زمني مفصل مع لوحة تحكم حية وتقارير إكسل فورية بضغطة زر',
        },
      ];
      return (
        <div className="h-full w-full bg-white p-6 sm:p-10 flex flex-col justify-between gap-5">
          {slideHeader(
            'التحديات التشغيلية وكيف تحلها المنظومة',
            'نقلة عملية من المتابعة اليدوية إلى سيطرة رقمية كاملة على حركة الشرائح والمسامير'
          )}

          <div className="flex-1 grid grid-cols-1 gap-3 content-center">
            {comparisons.map((row, i) => (
              <div
                key={i}
                className="grid grid-cols-1 md:grid-cols-2 border border-slate-200 rounded-lg overflow-hidden text-xs sm:text-sm"
              >
                <div className="p-3.5 sm:p-4 bg-slate-50/80 border-b md:border-b-0 md:border-e border-slate-200">
                  <div className="text-[11px] font-semibold text-red-700 mb-1">
                    التحدي التقليدي {toArabicDigits(i + 1)}
                  </div>
                  <div className="text-slate-700">{row.challenge}</div>
                </div>
                <div className="p-3.5 sm:p-4 bg-white">
                  <div className="text-[11px] font-semibold text-[#153587] mb-1">
                    الحل داخل نظام سمارت تك سوليوشن
                  </div>
                  <div className="text-slate-900 font-medium">{row.solution}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (idx === 2) {
      return (
        <div className="h-full w-full bg-white p-6 sm:p-10 flex flex-col justify-between gap-5">
          {slideHeader(
            'دورة حياة طلب العملية في ٧ مراحل مترابطة',
            'تغطية كاملة لخط سير العمل الفعلي داخل المصنع دون تخطي أي إجراء رقابي'
          )}

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 content-center">
            {WORKFLOW_STAGES.map((st) => (
              <div
                key={st.id}
                className="p-4 border border-slate-200 rounded-lg bg-slate-50/50 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-sm font-bold text-[#153587] tabular-nums">
                      المرحلة {toArabicDigits(st.stepNumber)}
                    </span>
                    <span className="text-[11px] text-[#007cc3] font-medium">
                      {st.responsibleRole}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">{st.shortTitle}</div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {st.description}
                  </p>
                </div>
              </div>
            ))}
            <div className="p-4 border border-emerald-200 rounded-lg bg-emerald-50/60 flex flex-col justify-center">
              <div className="text-sm font-bold text-emerald-900">
                الإغلاق النهائي والمطابقة
              </div>
              <p className="text-xs text-emerald-800 mt-1.5 leading-relaxed">
                بمجرد مطابقة أمين المخزن للقطع المرتجعة يعود الرصيد تلقائياً ويُوثق المستهلك المالي للفوترة.
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (idx === 3) {
      return (
        <div className="h-full w-full bg-white p-6 sm:p-10 flex flex-col justify-between gap-5">
          {slideHeader(
            'لوحة التحكم والمؤشرات الحية للإدارة',
            'بيانات حقيقية مسحوبة لحظياً من سجل العمليات والمخزون الحالي'
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200">
            <div className="p-4">
              <div className="text-xs text-slate-500">إجمالي الطلبات</div>
              <div className="text-2xl font-bold text-[#161922] tabular-nums mt-1">
                {toArabicDigits(orders.length)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                {toArabicDigits(stats.activeOrders)} نشط · {toArabicDigits(stats.completedOrders)} مكتمل
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">قيمة المستهلك الموثق</div>
              <div className="text-2xl font-bold text-[#153587] tabular-nums mt-1">
                {formatArabicCurrency(stats.consumedValue)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                {toArabicDigits(stats.consumedPieces)} قطعة مستهلكة بالعمليات
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">قطع خارج المخزن حالياً</div>
              <div className="text-2xl font-bold text-amber-700 tabular-nums mt-1">
                {toArabicDigits(stats.inFieldPieces)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                أطقم وشرائح لدى المستشفيات
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">فريق التشغيل الميداني</div>
              <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {toArabicDigits(stats.totalTeam)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                مراجعون · مخزن · توصيل · فنيون
              </div>
            </div>
          </div>

          <div className="flex-1 border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <div className="text-xs font-semibold text-slate-700 mb-3">
              توزيع الطلبات المباشر على المراحل السبع
            </div>
            <div className="grid grid-cols-7 gap-2.5 items-end flex-1 min-h-[140px]">
              {stats.stageCounts.map((st) => {
                const hPct =
                  st.count === 0
                    ? 8
                    : Math.max(22, Math.round((st.count / maxStageCount) * 100));
                return (
                  <div
                    key={st.id}
                    className="flex flex-col items-center justify-end h-full text-center"
                  >
                    <span className="text-xs font-bold text-slate-900 tabular-nums mb-1">
                      {toArabicDigits(st.count)}
                    </span>
                    <div className="w-full h-28 bg-slate-50 border border-slate-100 rounded p-1 flex items-end">
                      <div
                        className={`w-full rounded-sm ${
                          st.count === 0 ? 'bg-slate-200' : 'bg-[#153587]'
                        }`}
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1.5 truncate w-full">
                      {toArabicDigits(st.stepNumber)}. {st.shortTitle}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    if (idx === 4) {
      return (
        <div className="h-full w-full bg-white p-6 sm:p-10 flex flex-col justify-between gap-5">
          {slideHeader(
            'مخزن منتجات سمارت تك سوليوشن والربط اللحظي',
            'تغطية شاملة لخطوط إنتاج المصنع مع تحديث تلقائي للرصيد في مرحلتي التجهيز والمرتجع'
          )}

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
              <div className="text-sm font-bold text-slate-900 mb-3">
                توزيع الكتالوج الفعلي ({toArabicDigits(catalog.length)} صنف مسجل)
              </div>
              <div className="space-y-3.5">
                {stats.categoryBreakdown.map((cat) => {
                  const pct = Math.max(
                    12,
                    Math.round((cat.count / Math.max(1, catalog.length)) * 100)
                  );
                  return (
                    <div key={cat.category}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-800">{cat.label}</span>
                        <span className="text-slate-600 tabular-nums">
                          {toArabicDigits(cat.count)} صنف · رصيد{' '}
                          <strong className="text-[#153587]">
                            {toArabicDigits(cat.totalStock)}
                          </strong>
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-[#007cc3]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 border border-slate-200 rounded-lg p-5 bg-slate-50/70 flex flex-col justify-between space-y-3">
              <div className="text-sm font-bold text-[#153587]">
                دورة ضبط المخزون الآلية
              </div>
              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="pb-2.5 border-b border-slate-200">
                  <div className="font-semibold text-slate-900">
                    ١. خصم فوري عند تجهيز الصندوق
                  </div>
                  <p className="mt-0.5 text-slate-600">
                    بمجرد تأكيد أمين المخزن في المرحلة ٣ تُخصم القطع وتُسجل كـ «خارج المخزن» برقم التشغيلة.
                  </p>
                </div>
                <div className="pb-2.5 border-b border-slate-200">
                  <div className="font-semibold text-slate-900">
                    ٢. حساب المستهلك والمرتجع تلقائياً
                  </div>
                  <p className="mt-0.5 text-slate-600">
                    يدخل المندوب الفني الكميات المستهلكة من الشهادة الإدارية ليحسب النظام المرتجع المطلوب بدقة.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-900">
                    ٣. إعادة المرتجع وتنبيه الرصيد المنخفض
                  </div>
                  <p className="mt-0.5 text-slate-600">
                    تعود القطع غير المستهلكة للرصيد عند الإغلاق، مع تنبيه فوري عند وصول أي صنف إلى{' '}
                    {toArabicDigits(workflowRules.lowStockAlertThreshold)} قطعة أو أقل.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (idx === 5) {
      const ruleItems = [
        {
          label: 'إلزام تسجيل رقم التشغيلة لكل شريحة ومسمار قبل خروج الصندوق',
          active: workflowRules.requireLotNumbers,
        },
        {
          label: 'إلزام رفع صورة أو ملف إثبات التسليم الموقع من المستشفى',
          active: workflowRules.requireDeliveryProofFile,
        },
        {
          label: 'إلزام رفع الشهادة الإدارية المعتمدة قبل تسجيل المستهلك',
          active: workflowRules.requireConsumptionCertFile,
        },
        {
          label: 'إلزام مطابقة أمين المخزن لكل بند مرتجع قبل إغلاق الطلب',
          active: workflowRules.requireAllReturnVerification,
        },
        {
          label: 'التحديث التلقائي لأرصدة المخزن عند التجهيز والمرتجع',
          active: workflowRules.autoSyncInventory,
        },
      ];
      return (
        <div className="h-full w-full bg-white p-6 sm:p-10 flex flex-col justify-between gap-5">
          {slideHeader(
            'الحوكمة والصلاحيات وقواعد التشغيل',
            'توزيع دقيق للصلاحيات بين فريق المصنع يمنع التداخل ويفرض الانضباط الرقابي'
          )}

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            <div className="border border-slate-200 rounded-lg p-5 flex flex-col">
              <div className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#007cc3]" />
                <span>الأدوار الوظيفية المعرّفة ({toArabicDigits(roles.length)})</span>
              </div>
              <div className="divide-y divide-slate-100 text-xs flex-1">
                {roles.slice(0, 6).map((role) => (
                  <div
                    key={role.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900">{role.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {role.description}
                      </div>
                    </div>
                    <span className="text-[#153587] font-semibold tabular-nums shrink-0">
                      {toArabicDigits(role.permissions.length)} صلاحية
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg p-5 bg-slate-50/70 flex flex-col">
              <div className="text-sm font-bold text-slate-900 mb-3">
                قواعد التشغيل المطبقة حالياً على المراحل
              </div>
              <div className="divide-y divide-slate-200/80 text-xs flex-1">
                {ruleItems.map((r, i) => (
                  <div
                    key={i}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <span className="text-slate-700 leading-relaxed">{r.label}</span>
                    <span
                      className={`font-semibold shrink-0 ${
                        r.active ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {r.active ? 'مفعّل' : 'اختياري'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // الشريحة ٧: الخلاصة والخطوة التالية
    return (
      <div className="h-full w-full bg-gradient-to-bl from-[#153587] to-[#0c1f52] text-white p-8 sm:p-12 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-4">
          <div className="bg-white px-4 py-2.5 rounded-lg inline-flex items-center">
            <img
              src="/assets/brand/smarttech-logo-color.png"
              alt="سمارت تك سوليوشن"
              referrerPolicy="no-referrer"
              className="h-8 w-auto object-contain"
            />
          </div>
          <span className="text-xs text-sky-200">الخلاصة والخطوة التالية</span>
        </div>

        <div className="my-auto space-y-6">
          <h2 className="text-2xl sm:text-4xl font-bold leading-snug max-w-2xl">
            جاهزون للانتقال من العرض النظري إلى التجربة الحية داخل النظام
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded-lg bg-white/10 border border-white/15">
              <div className="font-bold text-sky-200 mb-1">١. تجربة سريعة بدون تعقيد</div>
              <p className="text-white/85 leading-relaxed">
                واجهة عربية بالكامل مصممة على مراحل المصنع السبعة لسهولة تدريب الفريق خلال يوم واحد.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-white/10 border border-white/15">
              <div className="font-bold text-sky-200 mb-1">٢. دقة المخزن والمستهلك</div>
              <p className="text-white/85 leading-relaxed">
                توثيق كامل للتشغيلة، إثبات التسليم، الشهادة الإدارية، وحساب فوري لقيمة المستهلك.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-white/10 border border-white/15">
              <div className="font-bold text-sky-200 mb-1">٣. جاهزية للتوسع والربط</div>
              <p className="text-white/85 leading-relaxed">
                قابلية إضافة مستشفيات ومنتجات وأدوار جديدة مع تصدير كشوفات إكسل ونسخ احتياطي كامل.
              </p>
            </div>
          </div>

          {!compactPrint && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  setAutoPlaySlides(false);
                  onStartLiveDemoTour();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#153587] bg-white rounded-lg hover:bg-sky-50 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>بدء الجولة التفاعلية الحية داخل التطبيق</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  setActiveTab('video');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium text-white bg-white/15 border border-white/25 rounded-lg hover:bg-white/25 cursor-pointer"
              >
                <Film className="w-4 h-4" />
                <span>إنشاء وتحميل الفيديو التعريفي</span>
              </button>
            </div>
          )}
        </div>

        <div className="text-xs text-sky-200/80 pt-3 border-t border-white/15 flex items-center justify-between">
          <span>سمارت تك سوليوشن — الجودة التي تثق بها</span>
          <span>شكراً لحسن استماعكم</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* الترويسة */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl font-bold text-[#161922]">
            العرض التقديمي والجولة التفاعلية والفيديو للعميل
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            أدوات متكاملة لعرض النظام على العميل: شرائح تنفيذية بملء الشاشة، جولة تفاعلية حية داخل التطبيق، وفيديو تعريفي جاهز للتحميل والمشاركة
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isExportingPptx}
            onClick={handleDownloadPptx}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            <span>
              {isExportingPptx
                ? 'جاري تجهيز ملف باوربوينت...'
                : 'تحميل عرض باوربوينت (١٢ شريحة)'}
            </span>
          </button>
          <button
            type="button"
            onClick={onStartLiveDemoTour}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#153587] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 text-[#007cc3]" />
            <span>الجولة التفاعلية الحية</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>طباعة الشرائح</span>
          </button>
        </div>
      </div>

      {pptxNotice && (
        <div
          className={`px-4 py-3 text-xs font-medium rounded-lg border flex items-center justify-between gap-3 no-print ${
            pptxNotice.kind === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{pptxNotice.text}</span>
          <button
            type="button"
            onClick={() => setPptxNotice(null)}
            className="underline cursor-pointer shrink-0"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* شريط التبويبات */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full no-print">
        {(
          [
            {
              id: 'pptx',
              label: 'باوربوينت والمثال العملي (٧ خطوات)',
              icon: FileDown,
            },
            { id: 'slides', label: 'العرض التفاعلي بملء الشاشة', icon: Presentation },
            { id: 'video', label: 'الفيديو التعريفي القابل للتحميل', icon: Film },
            { id: 'guide', label: 'خطة عرض الجلسة', icon: CheckCircle2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-[#153587] shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* التبويب ٠: ملف باوربوينت جاهز بمثال عملي كامل للخطوات السبع */}
      {activeTab === 'pptx' && (
        <div className="space-y-6 no-print">
          {/* شريط إعداد وتحميل الباوربوينت */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#007cc3]">
                ملف باوربوينت حقيقي قابل للتعديل · ١٢ شريحة عربية مع ملاحظات المقدم
              </div>
              <h2 className="text-base font-bold text-[#161922]">
                مثال عملي كامل: طلب {workedExample.orderNumber} — {workedExample.hospitalName}
              </h2>
              <p className="text-xs text-slate-500">
                يوضح كل خطوة من الخطوات السبع بالبيانات والأصناف وأرقام التشغيلات وإثبات التسليم وحساب المستهلك والمرتجع تلقائياً
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {orders.length > 0 && (
                <select
                  value={selectedExampleOrderId}
                  onChange={(e) => setSelectedExampleOrderId(e.target.value)}
                  aria-label="اختيار طلب للمثال العملي"
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-[#153587] cursor-pointer"
                >
                  <option value="">المثال العملي الافتراضي (مكتمل)</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderNumber} — {o.hospitalName}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                disabled={isExportingPptx}
                onClick={handleDownloadPptx}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <FileDown className="w-4 h-4" />
                <span>
                  {isExportingPptx ? 'جاري التحميل...' : 'تحميل ملف الباوربوينت الآن'}
                </span>
              </button>
            </div>
          </section>

          {/* بطاقة ملخص الحالة العملية المختارة */}
          <section className="bg-white border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-200">
            <div className="p-4">
              <div className="text-xs text-slate-500">المستشفى والطبيب الجراح</div>
              <div className="text-sm font-bold text-[#161922] mt-1">
                {workedExample.hospitalName}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {workedExample.surgeonName}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">نوع العملية والصندوق</div>
              <div className="text-sm font-bold text-[#153587] mt-1">
                {workedExample.surgeryType}
              </div>
              <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {workedExample.kitBoxCode} · {workedExample.surgeryDateText}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">حركة القطع في العملية</div>
              <div className="text-sm font-bold text-[#161922] mt-1 tabular-nums">
                {toArabicDigits(workedExample.totalSentPieces)} مُرسَل ·{' '}
                {toArabicDigits(workedExample.totalConsumedPieces)} مستهلك ·{' '}
                {toArabicDigits(workedExample.totalReturnedPieces)} مرتجع
              </div>
              <div className="text-xs text-emerald-700 font-medium mt-0.5">
                مطابقة ١٠٠٪ مع رصيد المخزن
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">القيمة المالية للمستهلك</div>
              <div className="text-lg font-bold text-[#153587] mt-1 tabular-nums">
                {formatArabicCurrency(workedExample.totalConsumedValue)}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                موثقة بالشهادة الإدارية
              </div>
            </div>
          </section>

          {/* استعراض الخطوات السبع للمثال العملي كما ستظهر داخل ملف الباوربوينت */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    معاينة خطوات المثال العملي السبع داخل شرائح الباوربوينت
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    كل خطوة مخصصة لها شريحة مستقلة داخل الملف بالبيانات والجدول والمستندات
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#007cc3] tabular-nums">
                  الشرائح ٤ إلى ١٠
                </span>
              </div>

              <div className="divide-y divide-slate-200">
                {[
                  {
                    step: 1,
                    slideNo: 4,
                    title: 'استلام طلب شرائح ومسامير من أجل عملية',
                    actor: `المستلم: ${workedExample.receivedBy}`,
                    detail: workedExample.rawRequestNotes,
                    outcome: `توليد رقم التتبع ${workedExample.orderNumber} وتحديد الأولوية (${workedExample.urgencyLabel}).`,
                  },
                  {
                    step: 2,
                    slideNo: 5,
                    title: 'مراجعة الطلب وتحويل البيانات لمعلومات واضحة للمخزن',
                    actor: `المراجع الفني: ${workedExample.reviewedBy}`,
                    detail: workedExample.reviewNotes,
                    outcome: `تحديد ${toArabicDigits(workedExample.items.length)} أصناف بأكواد المصنع وتخصيص ${workedExample.kitBoxCode}.`,
                  },
                  {
                    step: 3,
                    slideNo: 6,
                    title: 'قيام المخزن بتجهيز المطلوب وتسجيل التشغيلات',
                    actor: `أمين المخزن: ${workedExample.warehouseKeeper}`,
                    detail: workedExample.warehouseNotes,
                    outcome: `خصم ${toArabicDigits(workedExample.totalSentPieces)} قطعة مؤقتاً وتوثيق أرقام التشغيلات لكل صنف.`,
                  },
                  {
                    step: 4,
                    slideNo: 7,
                    title: 'توصيل الطلب للمستشفى ورفع ما يثبت التسليم',
                    actor: `مندوب التوصيل: ${workedExample.deliveryRep}`,
                    detail: `تسليم الصندوق إلى (${workedExample.hospitalReceiverName}) — ${workedExample.deliveryNotes}`,
                    outcome: `رفع إثبات التسليم الموثق: ${workedExample.deliveryProofName}.`,
                  },
                  {
                    step: 5,
                    slideNo: 8,
                    title: 'تعقيم المستشفى وحضور المندوب الفني في العمليات',
                    actor: `المندوب الفني: ${workedExample.technicalRep}`,
                    detail: workedExample.surgeryNotes,
                    outcome: `تأكيد إتمام التعقيم والحضور داخل ${workedExample.operatingRoomNumber}.`,
                  },
                  {
                    step: 6,
                    slideNo: 9,
                    title: 'رفع الشهادة الإدارية وتسجيل المستهلك على النظام',
                    actor: `المندوب الفني: ${workedExample.technicalRep}`,
                    detail: workedExample.consumptionNotes,
                    outcome: `توثيق ${toArabicDigits(workedExample.totalConsumedPieces)} قطعة مستهلكة بقيمة ${formatArabicCurrency(workedExample.totalConsumedValue)} مع إرفاق ${workedExample.consumptionCertName}.`,
                  },
                  {
                    step: 7,
                    slideNo: 10,
                    title: 'استلام باقي البضاعة وإرجاعها للمخزن وإغلاق الطلب',
                    actor: `المندوب: ${workedExample.returnRep} ← أمين المخزن: ${workedExample.returnReceivedBy}`,
                    detail: workedExample.returnNotes,
                    outcome: `إعادة توريد ${toArabicDigits(workedExample.totalReturnedPieces)} قطعة تلقائياً لرصيد المخزن وإغلاق الطلب نهائياً.`,
                  },
                ].map((st) => (
                  <div key={st.step} className="p-4 sm:p-5 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-md bg-[#153587] text-white font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {toArabicDigits(st.step)}
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {st.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        شريحة {toArabicDigits(st.slideNo)} · {st.actor}
                      </span>
                    </div>
                    <p className="text-slate-600 leading-relaxed ps-8">{st.detail}</p>
                    <div className="text-[#153587] font-semibold ps-8">
                      النتيجة بالنظام: {st.outcome}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* العمود الجانبي: جدول أصناف المثال العملي + فهرس الشرائح الـ 12 */}
            <div className="lg:col-span-4 space-y-5">
              <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3.5 border-b border-slate-200">
                  <h3 className="text-xs font-bold text-slate-900">
                    جدول أصناف المثال العملي (مُرسَل / مستهلك / مرتجع)
                  </h3>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {workedExample.items.map((item) => (
                    <div key={item.code + item.name} className="p-3.5 space-y-1">
                      <div className="font-semibold text-slate-900">
                        {item.code} · {item.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.lotNumber} · {item.spec}
                      </div>
                      <div className="flex items-center justify-between pt-1 text-[11px] tabular-nums">
                        <span className="text-slate-600">
                          مُرسَل: <strong>{toArabicDigits(item.sentQty)}</strong>
                        </span>
                        <span className="text-[#153587] font-semibold">
                          مستهلك: {toArabicDigits(item.consumedQty)}
                        </span>
                        <span className="text-emerald-700 font-semibold">
                          مرتجع: {toArabicDigits(item.returnedQty)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5 text-xs">
                <h3 className="font-bold text-slate-900">
                  محتوى ملف الباوربوينت الكامل (١٢ شريحة)
                </h3>
                <ol className="space-y-1.5 text-slate-600 tabular-nums">
                  <li>١. الغلاف التنفيذي بهوية سمارت تك سوليوشن</li>
                  <li>٢. التحديات التشغيلية والحل الرقمي</li>
                  <li>٣. بطاقة تعريف المثال العملي والفريق المشارك</li>
                  <li>٤–١٠. شرح تفصيلي للخطوات السبع على المثال العملي</li>
                  <li>١١. لوحة التحكم، المخزن اللحظي، والصلاحيات والقواعد</li>
                  <li>١٢. الخلاصة وخطة التدريب والتشغيل الفوري</li>
                </ol>
                <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                  كل شريحة مزودة بملاحظات مكتوبة للمقدم بالعربية تظهر تلقائياً في وضع العرض ببرنامج باوربوينت.
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* التبويب ١: شرائح العرض التقديمي */}
      {activeTab === 'slides' && (
        <div className="space-y-4 no-print">
          {/* إطار الشريحة (عادي أو ملء الشاشة) */}
          <div
            className={
              isFullscreen
                ? 'fixed inset-0 z-50 bg-slate-950 p-4 sm:p-6 flex flex-col justify-between gap-4'
                : 'bg-white border border-slate-200 rounded-lg overflow-hidden'
            }
          >
            {/* شريط تحكم الشرائح */}
            <div
              className={`px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
                isFullscreen
                  ? 'bg-slate-900 text-white rounded-lg border border-slate-800'
                  : 'bg-slate-50/80 border-b border-slate-200 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold tabular-nums">
                  شريحة {toArabicDigits(slideIndex + 1)} / {toArabicDigits(SLIDE_META.length)}
                </span>
                <span aria-hidden="true" className="opacity-40">·</span>
                <span className="font-medium truncate">
                  {SLIDE_META[slideIndex].title}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  disabled={slideIndex === 0}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md disabled:opacity-35 cursor-pointer ${
                    isFullscreen
                      ? 'bg-slate-800 text-white hover:bg-slate-700'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>السابقة</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex((i) => Math.min(SLIDE_META.length - 1, i + 1))
                  }
                  disabled={slideIndex === SLIDE_META.length - 1}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md disabled:opacity-35 cursor-pointer ${
                    isFullscreen
                      ? 'bg-slate-800 text-white hover:bg-slate-700'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>التالية</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setAutoPlaySlides((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    autoPlaySlides
                      ? 'bg-[#007cc3] text-white'
                      : isFullscreen
                        ? 'bg-slate-800 text-white hover:bg-slate-700'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {autoPlaySlides ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>إيقاف التلقائي</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>تشغيل تلقائي</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsFullscreen((v) => !v)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#153587] rounded-md hover:bg-[#102a6b] cursor-pointer"
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>خروج من ملء الشاشة</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>ملء الشاشة</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* مساحة الشريحة نفسها بنسبة 16:9 */}
            <div
              className={
                isFullscreen
                  ? 'flex-1 min-h-0 rounded-xl overflow-hidden border border-slate-800'
                  : 'min-h-[500px] lg:aspect-[16/9] w-full overflow-hidden'
              }
            >
              {renderSlideBody(slideIndex)}
            </div>

            {/* شريط التنقل السريع بين الشرائح */}
            <div
              className={`px-4 py-3 flex items-center gap-1.5 overflow-x-auto ${
                isFullscreen
                  ? 'bg-slate-900 rounded-lg border border-slate-800'
                  : 'bg-slate-50/70 border-t border-slate-200'
              }`}
            >
              {SLIDE_META.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    slideIndex === idx
                      ? 'bg-[#153587] text-white'
                      : isFullscreen
                        ? 'text-slate-300 hover:bg-slate-800'
                        : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {toArabicDigits(idx + 1)}. {s.shortTitle}
                </button>
              ))}
            </div>
          </div>

          {/* نص الحديث المقترح للمقدم أثناء الشرح للعميل */}
          <section className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-semibold text-[#153587] mb-1.5">
              نقاط الحديث المقترحة أثناء عرض الشريحة {toArabicDigits(slideIndex + 1)} للعميل
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {SLIDE_META[slideIndex].talkingPoint}
            </p>
          </section>
        </div>
      )}

      {/* التبويب ٢: توليد وتحميل الفيديو التعريفي */}
      {activeTab === 'video' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start no-print">
          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  إنشاء فيديو تعريفي عالي الدقة للعميل (٣١ ثانية)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  يولّد ملف فيديو عربي احترافي بشعار سمارت تك سوليوشن والأرقام الحية من النظام مباشرة — جاهز للتحميل والإرسال عبر البريد أو الواتساب
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!isGeneratingVideo ? (
                  <button
                    type="button"
                    onClick={handleGeneratePromoVideo}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer whitespace-nowrap"
                  >
                    <Film className="w-4 h-4" />
                    <span>
                      {videoResult ? 'إعادة إنشاء الفيديو' : 'إنشاء الفيديو الآن'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCancelVideo}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 cursor-pointer whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>إلغاء</span>
                  </button>
                )}
              </div>
            </div>

            {/* شريط التقدم أثناء توليد الفيديو */}
            {isGeneratingVideo && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">{videoSceneLabel}</span>
                  <span className="font-bold text-[#153587] tabular-nums">
                    {toArabicDigits(videoProgress)}٪
                  </span>
                </div>
                <div className="h-2 bg-slate-200 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#007cc3] transition-all duration-150"
                    style={{ width: `${videoProgress}%` }}
                  />
                </div>
              </div>
            )}

            {videoError && (
              <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {videoError}
              </div>
            )}

            {/* معاينة البث الحي أثناء الإنشاء أو مشغل الفيديو بعد الجاهزية */}
            <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-950 aspect-video relative flex items-center justify-center">
              <canvas
                ref={previewCanvasRef}
                width={1280}
                height={720}
                className={`w-full h-full object-contain ${
                  videoResult && !isGeneratingVideo ? 'hidden' : 'block'
                }`}
              />
              {!isGeneratingVideo && !videoResult && (
                <div className="absolute inset-0 bg-gradient-to-bl from-[#0f2561] to-[#153587] text-white flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <Film className="w-10 h-10 text-sky-300" />
                  <div className="text-base font-bold">
                    فيديو تعريفي كامل لمنظومة سمارت تك سوليوشن
                  </div>
                  <p className="text-xs text-sky-100/85 max-w-md leading-relaxed">
                    يستعرض الفيديو ٦ مشاهد متحركة بدقة ١٢٨٠×٧٢٠ تشمل الغلاف، التحدي والحل، المراحل السبعة، لوحة التحكم الحية، كتالوج المخزن، ونظام الصلاحيات.
                  </p>
                  <button
                    type="button"
                    onClick={handleGeneratePromoVideo}
                    className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#153587] bg-white rounded-lg hover:bg-sky-50 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>اضغط لبدء إنشاء الفيديو التعريفي</span>
                  </button>
                </div>
              )}

              {videoResult && !isGeneratingVideo && (
                <video
                  src={videoResult.url}
                  controls
                  className="w-full h-full object-contain bg-black"
                />
              )}
            </div>

            {videoResult && !isGeneratingVideo && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <div className="text-xs text-emerald-700 font-medium">
                  الفيديو جاهز للمشاهدة والتحميل (المدة {toArabicDigits(videoResult.durationSec)} ثانية · دقة عالية)
                </div>
                <button
                  type="button"
                  onClick={handleDownloadGeneratedVideo}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل ملف الفيديو للعميل</span>
                </button>
              </div>
            )}
          </section>

          {/* عمود خيارات التسجيل الإضافية */}
          <section className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                بدائل عرض وتوثيق إضافية
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                بجانب الفيديو التعريفي الآلي، يمكنك تسجيل جولتك التفاعلية الحية مباشرة أثناء تنقلك داخل التطبيق.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <button
                type="button"
                onClick={handleToggleScreenRecording}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg cursor-pointer ${
                  isRecordingScreen
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <Video className="w-4 h-4" />
                <span>
                  {isRecordingScreen
                    ? 'إيقاف وحفظ تسجيل الشاشة'
                    : 'تسجيل فيديو للشاشة أثناء الديمو الحي'}
                </span>
              </button>

              {screenNotice && (
                <div className="p-3 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg leading-relaxed">
                  {screenNotice}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
              <div className="font-semibold text-slate-900">
                ما الذي يناسب كل موقف مع العميل؟
              </div>
              <div className="py-1.5 border-b border-slate-100">
                <strong className="text-[#153587]">اجتماع مباشر أو أونلاين:</strong>{' '}
                ابدأ بشرائح العرض بملء الشاشة ثم انتقل للجولة التفاعلية الحية.
              </div>
              <div className="py-1.5 border-b border-slate-100">
                <strong className="text-[#153587]">إرسال سريع على واتساب:</strong>{' '}
                استخدم زر «إنشاء وتحميل الفيديو» لإرسال ملخص مرئي في ٣١ ثانية.
              </div>
              <div className="py-1.5">
                <strong className="text-[#153587]">ملف رسمي للإدارة العليا:</strong>{' '}
                اضغط «طباعة / حفظ الشرائح للعميل» لحفظ ملف الشرائح السبعة جاهزاً للطباعة.
              </div>
            </div>
          </section>
        </div>
      )}

      {/* التبويب ٣: خطة عرض الجلسة مع العميل */}
      {activeTab === 'guide' && (
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5 no-print">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                سيناريو الجلسة المقترح لعرض النظام على العميل (١٠ دقائق)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                تسلسل عملي يبرز القيمة التشغيلية لسمارت تك سوليوشن ويضمن إبهار العميل بالواقعية والتكامل
              </p>
            </div>
            <button
              type="button"
              onClick={onStartLiveDemoTour}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>تشغيل الجولة التفاعلية الآن</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {[
              {
                step: '١',
                time: 'دقيقتان',
                title: 'افتتاح العرض بالشرائح التنفيذية بملء الشاشة',
                detail:
                  'اعرض الشرائح ١ إلى ٣ لشرح كيف يعالج النظام مشكلات الطلبات الهاتفية وفقدان المرتجع ويوحد العمل في ٧ مراحل دقيقة.',
              },
              {
                step: '٢',
                time: 'دقيقتان',
                title: 'استعراض لوحة التحكم والرسوم البيانية التفاعلية',
                detail:
                  'أظهر للعميل توزيع الطلبات على المراحل السبع وقيمة المستهلك الفعلي، واضغط على أحد الأعمدة للانتقال الفوري للطلبات.',
              },
              {
                step: '٣',
                time: '٣ دقائق',
                title: 'فتح طلب عملي حي وتنفيذ مرحلة أمام العميل',
                detail:
                  'افتح أحد الطلبات الجارية واستعرض شريط المراحل السبع، رقم التشغيلة، رفع إثبات التسليم، وتسجيل المستهلك وحساب المرتجع تلقائياً.',
              },
              {
                step: '٤',
                time: 'دقيقتان',
                title: 'مخزن سمارت تك سوليوشن ونظام الصلاحيات والقواعد',
                detail:
                  'اعرض كتالوج المصنع المحمّل بالفعل، ثم بدّل الدور النشط من «مدير النظام» إلى «أمين المخزن» أو «مندوب التوصيل» ليرى العميل الإغلاق الفوري للمراحل غير المصرح بها.',
              },
              {
                step: '٥',
                time: 'دقيقة واحدة',
                title: 'تصدير كشف إكسل وتسليم الفيديو التعريفي',
                detail:
                  'اختم بتصدير تقرير إكسل حقيقي للعمليات، وأرسل للعميل ملف الفيديو التعريفي وملف الشرائح المطبوع للمراجعة الداخلية.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-md bg-[#153587] text-white font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {item.step}
                  </span>
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">
                      {item.title}
                    </div>
                    <p className="text-slate-600 mt-1 leading-relaxed">{item.detail}</p>
                  </div>
                </div>
                <span className="text-[#007cc3] font-semibold whitespace-nowrap shrink-0">
                  {item.time}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* نسخة الطباعة المخفية: تطبع جميع الشرائح السبع بصفحة مستقلة لكل شريحة */}
      <div className="hidden print-only-deck">
        {SLIDE_META.map((s, idx) => (
          <div key={s.id} className="print-slide-page">
            {renderSlideBody(idx, true)}
          </div>
        ))}
      </div>
    </div>
  );
}
