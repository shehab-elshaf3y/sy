import PptxGenJS from 'pptxgenjs';
import type {
  CatalogItem,
  Hospital,
  RoleDefinition,
  SurgeryOrder,
  WorkflowRules,
} from '../types/factory';
import { PRODUCT_CATEGORY_LABELS, WORKFLOW_STAGES } from '../types/factory';
import {
  formatArabicCurrency,
  formatArabicDate,
  toArabicDigits,
} from './arabicFormat';

export interface WorkedExampleItem {
  code: string;
  name: string;
  categoryLabel: string;
  spec: string;
  lotNumber: string;
  sentQty: number;
  consumedQty: number;
  returnedQty: number;
  unitPrice: number;
}

export interface WorkedExampleCase {
  orderNumber: string;
  hospitalName: string;
  surgeonName: string;
  patientReference: string;
  surgeryType: string;
  surgeryDateText: string;
  surgeryTime: string;
  urgencyLabel: string;
  kitBoxCode: string;

  // المرحلة ١
  receivedBy: string;
  rawRequestNotes: string;

  // المرحلة ٢
  reviewedBy: string;
  reviewNotes: string;

  // المرحلة ٣
  warehouseKeeper: string;
  warehouseNotes: string;

  // المرحلة ٤
  deliveryRep: string;
  hospitalReceiverName: string;
  deliveryProofName: string;
  deliveryNotes: string;

  // المرحلة ٥
  technicalRep: string;
  operatingRoomNumber: string;
  surgeryNotes: string;

  // المرحلة ٦
  consumptionCertName: string;
  consumptionNotes: string;

  // المرحلة ٧
  returnRep: string;
  returnReceivedBy: string;
  returnNotes: string;

  items: WorkedExampleItem[];
  totalSentPieces: number;
  totalConsumedPieces: number;
  totalReturnedPieces: number;
  totalConsumedValue: number;
}

export interface PptxExportInput {
  orders: SurgeryOrder[];
  catalog: CatalogItem[];
  hospitals: Hospital[];
  roles: RoleDefinition[];
  workflowRules: WorkflowRules;
  selectedOrderId?: string;
}

const DEFAULT_WORKED_ITEMS: WorkedExampleItem[] = [
  {
    code: 'كسر-١٠٤',
    name: 'شريحة مقفولة لأعلى عظمة الساق (تيتانيوم)',
    categoryLabel: 'شرائح الكسور',
    spec: '٨ ثقوب · يمين · تيتانيوم طبي',
    lotNumber: 'تشغيلة-٢٦٠٤١',
    sentQty: 2,
    consumedQty: 1,
    returnedQty: 1,
    unitPrice: 4800,
  },
  {
    code: 'مس-٢٠٨',
    name: 'مسمار مقفول تيتانيوم مقاس ٤.٥ مم',
    categoryLabel: 'المسامير وشانز',
    spec: 'أطوال متنوعة ٣٢–٥٠ مم',
    lotNumber: 'تشغيلة-٢٦٠٤٨',
    sentQty: 12,
    consumedQty: 7,
    returnedQty: 5,
    unitPrice: 320,
  },
  {
    code: 'مس-٢٠٢',
    name: 'مسمار قشري تيتانيوم مقاس ٤.٥ مم',
    categoryLabel: 'المسامير وشانز',
    spec: 'أطوال ٣٤–٤٦ مم',
    lotNumber: 'تشغيلة-٢٦٠٥٢',
    sentQty: 8,
    consumedQty: 2,
    returnedQty: 6,
    unitPrice: 210,
  },
  {
    code: 'آل-٥٠١',
    name: 'طقم آلات تركيب شرائح الكسور الكبيرة',
    categoryLabel: 'أطقم الآلات',
    spec: 'صندوق كامل مع مفكات وبنط (إعارة)',
    lotNumber: 'طقم-آل-١٢',
    sentQty: 1,
    consumedQty: 0,
    returnedQty: 1,
    unitPrice: 0,
  },
];

export function buildWorkedExampleCase(
  orders: SurgeryOrder[],
  selectedOrderId?: string
): WorkedExampleCase {
  const chosen =
    (selectedOrderId ? orders.find((o) => o.id === selectedOrderId) : undefined) ||
    orders.find((o) => o.stage === 'completed' && o.items.length > 0) ||
    orders.find((o) => o.items.length > 0);

  if (!chosen) {
    const totalSentPieces = DEFAULT_WORKED_ITEMS.reduce((s, i) => s + i.sentQty, 0);
    const totalConsumedPieces = DEFAULT_WORKED_ITEMS.reduce(
      (s, i) => s + i.consumedQty,
      0
    );
    const totalReturnedPieces = DEFAULT_WORKED_ITEMS.reduce(
      (s, i) => s + i.returnedQty,
      0
    );
    const totalConsumedValue = DEFAULT_WORKED_ITEMS.reduce(
      (s, i) => s + i.consumedQty * i.unitPrice,
      0
    );

    return {
      orderNumber: 'ط-٢٠٢٦-١٠٤',
      hospitalName: 'مستشفى دار الفؤاد التخصصي',
      surgeonName: 'د. كريم المنشاوي — استشاري جراحة العظام',
      patientReference: 'حالة رقم ٤٨٢١',
      surgeryType: 'تثبيت كسر أعلى عظمة الساق بشريحة مقفولة',
      surgeryDateText: 'الأربعاء ١٦ ديسمبر ٢٠٢٦',
      surgeryTime: '٠٩:٣٠ صباحاً',
      urgencyLabel: 'حالة عاجلة',
      kitBoxCode: 'صندوق-٣٠٤',
      receivedBy: 'أ. سارة محمود',
      rawRequestNotes:
        'طلب عاجل من د. كريم المنشاوي لتجهيز شريحة مقفولة لأعلى عظمة الساق يمين ٨ ثقوب مع مجموعة مسامير مقفولة وقشرية مقاس ٤.٥ مم وطقم الآلات الكامل.',
      reviewedBy: 'م. أحمد الشاذلي',
      reviewNotes:
        'تمت مطابقة الأشعة وتحويل الطلب لأكواد المخزن مع إضافة شريحة احتياطية مقاس بديل تحسباً لحالة الكسر داخل العمليات.',
      warehouseKeeper: 'أ. مصطفى عبد الرحمن',
      warehouseNotes:
        'تم جرد وتجهيز كامل البنود وتسجيل أرقام التشغيلات وإغلاق الصندوق بختم الأمان مع خصم الكميات تلقائياً من رصيد المخزن.',
      deliveryRep: 'أ. حسن إبراهيم',
      hospitalReceiverName: 'أ. محمود فتحي — مسؤول التعقيم المركزي',
      deliveryProofName: 'إيصال_استلام_مستشفى_دار_الفؤاد_٣٠٤.صورة',
      deliveryNotes:
        'تم التسليم لقسم التعقيم المركزي قبل موعد الجراحة بـ ١٢ ساعة واستلام الإيصال الموقع والمختوم.',
      technicalRep: 'م. طارق السيد',
      operatingRoomNumber: 'غرفة عمليات رقم ٣',
      surgeryNotes:
        'اكتمل التعقيم البخاري بنجاح، وحضر المندوب الفني كامل الجراحة لتوفير المقاسات الدقيقة للجراح دون أي تأخير.',
      consumptionCertName: 'شهادة_إدارية_مستهلك_عملية_١٠٤.مستند',
      consumptionNotes:
        'تم توقيع الشهادة الإدارية من الجراح وإدارة العمليات وتسجيل المستهلك الفعلي على النظام لحساب المرتجع والقيمة المالية.',
      returnRep: 'أ. حسن إبراهيم',
      returnReceivedBy: 'أ. مصطفى عبد الرحمن',
      returnNotes:
        'تمت مطابقة الشريحة الاحتياطية و١١ مسماراً غير مستهلك وطقم الآلات بالكامل وإعادة التوريد تلقائياً لرصيد المخزن.',
      items: DEFAULT_WORKED_ITEMS,
      totalSentPieces,
      totalConsumedPieces,
      totalReturnedPieces,
      totalConsumedValue,
    };
  }

  const mappedItems: WorkedExampleItem[] =
    chosen.items.length > 0
      ? chosen.items.map((item, idx) => {
          const isInst = item.category === 'instrument';
          const consumedQty =
            chosen.stage === 'completed' || chosen.stage === 'consumption_cert'
              ? item.consumedQty
              : isInst
                ? 0
                : Math.max(1, Math.min(item.requestedQty, Math.ceil(item.requestedQty * 0.5)));
          const returnedQty = Math.max(0, item.requestedQty - consumedQty);
          return {
            code: item.code,
            name: item.name,
            categoryLabel: PRODUCT_CATEGORY_LABELS[item.category],
            spec: item.spec,
            lotNumber: item.lotNumber || `تشغيلة-٢٦٠${toArabicDigits(idx + 1)}`,
            sentQty: item.requestedQty,
            consumedQty,
            returnedQty,
            unitPrice: item.unitPrice,
          };
        })
      : DEFAULT_WORKED_ITEMS;

  const totalSentPieces = mappedItems.reduce((s, i) => s + i.sentQty, 0);
  const totalConsumedPieces = mappedItems.reduce((s, i) => s + i.consumedQty, 0);
  const totalReturnedPieces = mappedItems.reduce((s, i) => s + i.returnedQty, 0);
  const totalConsumedValue = mappedItems.reduce(
    (s, i) => s + i.consumedQty * i.unitPrice,
    0
  );

  return {
    orderNumber: chosen.orderNumber,
    hospitalName: chosen.hospitalName,
    surgeonName: chosen.surgeonName,
    patientReference: chosen.patientReference || 'ملف حالة جراحية',
    surgeryType: chosen.surgeryType,
    surgeryDateText: formatArabicDate(chosen.surgeryDate),
    surgeryTime: chosen.surgeryTime || '٠٩:٠٠ صباحاً',
    urgencyLabel: chosen.urgency === 'urgent' ? 'حالة طارئة' : 'عملية مجدولة',
    kitBoxCode: chosen.kitBoxCode || 'صندوق-٣٠٤',
    receivedBy: chosen.receivedBy || 'مسؤول خدمة العملاء',
    rawRequestNotes: chosen.rawRequestNotes,
    reviewedBy: chosen.reviewedBy || 'مراجع الطلبات الفنية',
    reviewNotes:
      chosen.reviewNotes ||
      'تمت مراجعة تفاصيل العملية وتحويلها لأكواد ومقاسات دقيقة لأمين المخزن مع توفير مقاسات احتياطية.',
    warehouseKeeper: chosen.warehouseKeeper || 'أمين المخزن الرئيسي',
    warehouseNotes:
      chosen.warehouseNotes ||
      'تم تجهيز جميع الشرائح والمسامير وتسجيل أرقام التشغيلات وإغلاق الصندوق بختم الأمان وخصم الكميات تلقائياً.',
    deliveryRep: chosen.deliveryRep || 'مندوب التوصيل المعتمد',
    hospitalReceiverName:
      chosen.hospitalReceiverName || 'مسؤول التعقيم المركزي بالمستشفى',
    deliveryProofName:
      chosen.deliveryProof?.fileName || `إثبات_تسليم_${chosen.orderNumber}.صورة`,
    deliveryNotes:
      chosen.deliveryNotes ||
      'تم تسليم الصندوق لقسم التعقيم بالمستشفى ورفع صورة إيصال الاستلام الموقع على النظام.',
    technicalRep: chosen.technicalRep || 'المندوب الفني للعمليات',
    operatingRoomNumber: chosen.operatingRoomNumber || 'غرفة عمليات رقم ٢',
    surgeryNotes:
      chosen.surgeryNotes ||
      'تم تأكيد استلام وتعقيم الطقم بالكامل وحضور المندوب الفني داخل غرفة العمليات طوال فترة التثبيت.',
    consumptionCertName:
      chosen.consumptionCertDoc?.fileName ||
      `شهادة_إدارية_مستهلك_${chosen.orderNumber}.مستند`,
    consumptionNotes:
      chosen.consumptionNotes ||
      'تم رفع الشهادة الإدارية الموقعة وتسجيل الكميات المستهلكة فعلياً على النظام وحساب المرتجع آلياً.',
    returnRep: chosen.returnRep || chosen.deliveryRep || 'مندوب الاستلام والمرتجع',
    returnReceivedBy:
      chosen.returnReceivedBy || chosen.warehouseKeeper || 'أمين المخزن الرئيسي',
    returnNotes:
      chosen.returnNotes ||
      'تمت مطابقة كافة الأصناف غير المستهلكة وطقم الآلات وإعادة توريدها تلقائياً لرصيد المخزن وإغلاق الطلب.',
    items: mappedItems,
    totalSentPieces,
    totalConsumedPieces,
    totalReturnedPieces,
    totalConsumedValue,
  };
}

async function fetchImageAsDataUri(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('failed'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadPowerPointPresentation(
  input: PptxExportInput
): Promise<string> {
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_16x9';
  pres.rtlMode = true;
  pres.author = 'سمارت تك سوليوشن';
  pres.company = 'سمارت تك سوليوشن للصناعات الطبية';
  pres.subject = 'عرض تقديمي ومثال عملي لإدارة طلبات الشرائح والمسامير';
  pres.title = 'منظومة سمارت تك سوليوشن — عرض عملي للمراحل السبع';

  const logoData = await fetchImageAsDataUri(
    '/assets/brand/smarttech-logo-color.png'
  );
  const example = buildWorkedExampleCase(input.orders, input.selectedOrderId);

  const FONT = 'Arial';
  const NAVY = '153587';
  const DEEP_NAVY = '0C1F52';
  const BLUE = '007CC3';
  const SKY = '0095EB';
  const LIGHT_BG = 'F4F6FA';
  const WHITE = 'FFFFFF';
  const INK = '161922';
  const MUTED = '475569';
  const SUBTLE = '64748B';
  const BORDER = 'CBD5E1';
  const GREEN = '047857';
  const GREEN_BG = 'ECFDF5';
  const RED = 'B91C1C';
  const RED_BG = 'FEF2F2';
  const AMBER = 'B45309';

  const TOTAL_SLIDES = 12;

  const addStandardChrome = (
    slide: PptxGenJS.Slide,
    slideNo: number,
    kicker: string,
    title: string,
    subtitle: string
  ) => {
    slide.background = { color: LIGHT_BG };

    // شريط علوي رفيع بألوان الهوية
    slide.addShape(pres.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 10,
      h: 0.08,
      fill: { color: NAVY },
      line: { type: 'none' },
    });
    slide.addShape(pres.ShapeType.rect, {
      x: 6.8,
      y: 0,
      w: 3.2,
      h: 0.08,
      fill: { color: SKY },
      line: { type: 'none' },
    });

    // ترويسة بيضاء
    slide.addShape(pres.ShapeType.rect, {
      x: 0,
      y: 0.08,
      w: 10,
      h: 1.05,
      fill: { color: WHITE },
      line: { color: 'E2E8F0', pt: 0.75 },
    });

    if (logoData) {
      slide.addImage({
        data: logoData,
        x: 0.35,
        y: 0.28,
        w: 1.55,
        h: 0.56,
      });
    }

    slide.addText(kicker, {
      x: 2.1,
      y: 0.16,
      w: 7.55,
      h: 0.24,
      fontFace: FONT,
      fontSize: 10,
      bold: true,
      color: BLUE,
      align: 'right',
      rtlMode: true,
    });

    slide.addText(title, {
      x: 2.1,
      y: 0.38,
      w: 7.55,
      h: 0.36,
      fontFace: FONT,
      fontSize: 18,
      bold: true,
      color: INK,
      align: 'right',
      rtlMode: true,
    });

    slide.addText(subtitle, {
      x: 2.1,
      y: 0.76,
      w: 7.55,
      h: 0.28,
      fontFace: FONT,
      fontSize: 10.5,
      color: SUBTLE,
      align: 'right',
      rtlMode: true,
    });

    // التذييل
    slide.addShape(pres.ShapeType.line, {
      x: 0.4,
      y: 5.25,
      w: 9.2,
      h: 0,
      line: { color: 'E2E8F0', pt: 0.75 },
    });
    slide.addText(
      'سمارت تك سوليوشن — منظومة إدارة طلبات الشرائح والمسامير للعمليات الجراحية',
      {
        x: 2.2,
        y: 5.3,
        w: 7.4,
        h: 0.25,
        fontFace: FONT,
        fontSize: 9,
        color: SUBTLE,
        align: 'right',
        rtlMode: true,
      }
    );
    slide.addText(
      `شريحة ${toArabicDigits(slideNo)} من ${toArabicDigits(TOTAL_SLIDES)}`,
      {
        x: 0.4,
        y: 5.3,
        w: 1.8,
        h: 0.25,
        fontFace: FONT,
        fontSize: 9,
        bold: true,
        color: NAVY,
        align: 'left',
        rtlMode: true,
      }
    );
  };

  // شريط تقدم مصغر للخطوات الـ 7 داخل شرائح المثال العملي
  const addStepProgressStrip = (
    slide: PptxGenJS.Slide,
    activeStep: number
  ) => {
    const startX = 0.4;
    const totalW = 9.2;
    const gap = 0.08;
    const w = (totalW - gap * 6) / 7;
    WORKFLOW_STAGES.forEach((st, idx) => {
      const stepNum = idx + 1;
      // من اليمين إلى اليسار (الخطوة ١ أقصى اليمين)
      const x = startX + (6 - idx) * (w + gap);
      const isDone = stepNum < activeStep;
      const isActive = stepNum === activeStep;

      slide.addShape(pres.ShapeType.roundRect, {
        x,
        y: 1.25,
        w,
        h: 0.44,
        rectRadius: 0.06,
        fill: {
          color: isActive ? NAVY : isDone ? 'E0F2FE' : WHITE,
        },
        line: {
          color: isActive ? NAVY : isDone ? '7DD3FC' : BORDER,
          pt: 0.75,
        },
      });

      slide.addText(`${toArabicDigits(stepNum)}. ${st.shortTitle}`, {
        x: x + 0.04,
        y: 1.28,
        w: w - 0.08,
        h: 0.38,
        fontFace: FONT,
        fontSize: 8,
        bold: isActive || isDone,
        color: isActive ? WHITE : isDone ? NAVY : SUBTLE,
        align: 'center',
        valign: 'middle',
        rtlMode: true,
      });
    });
  };

  // ==================== الشريحة ١: الغلاف التنفيذي ====================
  {
    const s = pres.addSlide();
    s.background = { color: NAVY };
    s.addShape(pres.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 10,
      h: 0.12,
      fill: { color: SKY },
      line: { type: 'none' },
    });
    s.addShape(pres.ShapeType.rect, {
      x: 0,
      y: 4.35,
      w: 10,
      h: 1.28,
      fill: { color: DEEP_NAVY },
      line: { type: 'none' },
    });

    // بطاقة بيضاء للشعار الرسمي
    s.addShape(pres.ShapeType.roundRect, {
      x: 7.25,
      y: 0.45,
      w: 2.35,
      h: 0.88,
      rectRadius: 0.1,
      fill: { color: WHITE },
      line: { type: 'none' },
    });
    if (logoData) {
      s.addImage({
        data: logoData,
        x: 7.45,
        y: 0.56,
        w: 1.95,
        h: 0.66,
      });
    }

    s.addText('عرض تقديمي تنفيذي + مثال عملي متكامل', {
      x: 0.5,
      y: 1.58,
      w: 9.1,
      h: 0.34,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: '7DD3FC',
      align: 'right',
      rtlMode: true,
    });

    s.addText(
      'منظومة إدارة طلبات الشرائح والمسامير\nللعمليات الجراحية والمخزن',
      {
        x: 0.5,
        y: 1.98,
        w: 9.1,
        h: 1.3,
        fontFace: FONT,
        fontSize: 30,
        bold: true,
        color: WHITE,
        align: 'right',
        rtlMode: true,
      }
    );

    s.addText(
      'شرح عملي خطوة بخطوة لرحلة طلب عملية جراحية حقيقية عبر المراحل السبع الكاملة — من استلام الطلب وحتى إرجاع باقي البضاعة للمخزن',
      {
        x: 1.2,
        y: 3.35,
        w: 8.4,
        h: 0.72,
        fontFace: FONT,
        fontSize: 13,
        color: 'E0F2FE',
        align: 'right',
        rtlMode: true,
      }
    );

    // مؤشرات سريعة في شريط الغلاف السفلي
    const coverStats = [
      { k: 'مراحل التشغيل', v: '٧ مراحل موثقة' },
      { k: 'كتالوج المصنع', v: `${toArabicDigits(input.catalog.length)} منتج طبي` },
      { k: 'المستشفيات المسجلة', v: `${toArabicDigits(input.hospitals.length)} مستشفيات` },
      { k: 'نظام الحوكمة', v: `${toArabicDigits(input.roles.length)} أدوار تشغيلية` },
    ];
    coverStats.forEach((st, idx) => {
      const boxW = 2.15;
      const gap = 0.2;
      const x = 9.6 - boxW - idx * (boxW + gap);
      s.addShape(pres.ShapeType.roundRect, {
        x,
        y: 4.55,
        w: boxW,
        h: 0.85,
        rectRadius: 0.08,
        fill: { color: NAVY },
        line: { color: BLUE, pt: 0.75 },
      });
      s.addText(st.k, {
        x: x + 0.1,
        y: 4.64,
        w: boxW - 0.2,
        h: 0.25,
        fontFace: FONT,
        fontSize: 9.5,
        color: 'BAE6FD',
        align: 'right',
        rtlMode: true,
      });
      s.addText(st.v, {
        x: x + 0.1,
        y: 4.92,
        w: boxW - 0.2,
        h: 0.36,
        fontFace: FONT,
        fontSize: 14,
        bold: true,
        color: WHITE,
        align: 'right',
        rtlMode: true,
      });
    });

    s.addNotes(
      'الشريحة الافتتاحية: رحب بالعميل وأوضح أن العرض يجمع بين الرؤية الإدارية ومثال عملي كامل لعملية جراحية حقيقية من الخطوة ١ إلى الخطوة ٧.'
    );
  }

  // ==================== الشريحة ٢: التحديات والحل الرقمي ====================
  {
    const s = pres.addSlide();
    addStandardChrome(
      s,
      2,
      'لماذا نحتاج هذه المنظومة؟',
      'التحديات التشغيلية الحالية وكيف يعالجها النظام',
      'انتقال عملي من المتابعة الهاتفية والورقية إلى تتبع لحظي محكوم بالمستندات والأرقام'
    );

    const rows = [
      [
        'الاعتماد على الهاتف أو الواتساب لاستلام الطلب مما يؤدي لأخطاء مقاسات',
        'تسجيل منظم ومراجعة فنية تحول الطلب إلى كشف واضح بأكواد المخزن',
      ],
      [
        'صعوبة إثبات تسليم الأطقم للمستشفى وتأخر استلام الشهادة الإدارية',
        'إلزام رفع صورة إثبات التسليم والشهادة الإدارية مباشرة داخل سجل العملية',
      ],
      [
        'فقدان القطع المرتجعة أو عدم تطابق رصيد الشرائح والمسامير بالمخزن',
        'خصم تلقائي عند التجهيز وحساب فوري للمستهلك وإعادة المرتجع للرصيد آلياً',
      ],
      [
        'تداخل المسؤوليات وعدم معرفة موضع كل طلب في أي لحظة',
        '٧ مراحل واضحة بصلاحيات منفصلة لكل دور وسجل زمني موثق بالتاريخ والوقت',
      ],
    ];

    rows.forEach((pair, idx) => {
      const y = 1.35 + idx * 0.94;
      // التحدي (يمين)
      s.addShape(pres.ShapeType.roundRect, {
        x: 5.2,
        y,
        w: 4.4,
        h: 0.8,
        rectRadius: 0.08,
        fill: { color: RED_BG },
        line: { color: 'FECACA', pt: 0.75 },
      });
      s.addText(`التحدي ${toArabicDigits(idx + 1)}`, {
        x: 5.35,
        y: y + 0.07,
        w: 4.1,
        h: 0.22,
        fontFace: FONT,
        fontSize: 9.5,
        bold: true,
        color: RED,
        align: 'right',
        rtlMode: true,
      });
      s.addText(pair[0], {
        x: 5.35,
        y: y + 0.3,
        w: 4.1,
        h: 0.44,
        fontFace: FONT,
        fontSize: 10.5,
        color: INK,
        align: 'right',
        rtlMode: true,
      });

      // سهم
      s.addText('←', {
        x: 4.75,
        y: y + 0.16,
        w: 0.45,
        h: 0.48,
        fontFace: FONT,
        fontSize: 20,
        bold: true,
        color: BLUE,
        align: 'center',
        valign: 'middle',
      });

      // الحل (يسار)
      s.addShape(pres.ShapeType.roundRect, {
        x: 0.4,
        y,
        w: 4.35,
        h: 0.8,
        rectRadius: 0.08,
        fill: { color: WHITE },
        line: { color: 'BAE6FD', pt: 0.75 },
      });
      s.addText('الحل داخل المنظومة', {
        x: 0.55,
        y: y + 0.07,
        w: 4.05,
        h: 0.22,
        fontFace: FONT,
        fontSize: 9.5,
        bold: true,
        color: NAVY,
        align: 'right',
        rtlMode: true,
      });
      s.addText(pair[1], {
        x: 0.55,
        y: y + 0.3,
        w: 4.05,
        h: 0.44,
        fontFace: FONT,
        fontSize: 10.5,
        bold: true,
        color: INK,
        align: 'right',
        rtlMode: true,
      });
    });

    s.addNotes(
      'اشرح للعميل أن النظام لم يُصمم بشكل عام، بل خُصص لحل المشكلات اليومية الأربع في مصانع الشرائح والمسامير.'
    );
  }

  // ==================== الشريحة ٣: بطاقة تعريف المثال العملي ====================
  {
    const s = pres.addSlide();
    addStandardChrome(
      s,
      3,
      'مثال عملي متكامل داخل المنظومة',
      `بطاقة الحالة العملية: طلب رقم ${example.orderNumber}`,
      'سنتابع هذه العملية الجراحية الحقيقية خطوة بخطوة عبر الشرائح السبع القادمة'
    );

    // بطاقة تعريف العملية (يمين)
    s.addShape(pres.ShapeType.roundRect, {
      x: 4.65,
      y: 1.35,
      w: 4.95,
      h: 3.7,
      rectRadius: 0.1,
      fill: { color: WHITE },
      line: { color: BORDER, pt: 0.75 },
    });
    s.addShape(pres.ShapeType.rect, {
      x: 4.65,
      y: 1.35,
      w: 4.95,
      h: 0.48,
      fill: { color: NAVY },
      line: { type: 'none' },
    });
    s.addText('البيانات الأساسية لطلب العملية', {
      x: 4.85,
      y: 1.44,
      w: 4.55,
      h: 0.32,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: WHITE,
      align: 'right',
      rtlMode: true,
    });

    const caseDetails: [string, string][] = [
      ['رقم الطلب', `${example.orderNumber}  (${example.urgencyLabel})`],
      ['المستشفى', example.hospitalName],
      ['الطبيب الجراح', example.surgeonName],
      ['نوع العملية', example.surgeryType],
      ['موعد الجراحة', `${example.surgeryDateText} · الساعة ${example.surgeryTime}`],
      ['رقم الصندوق / الطقم', example.kitBoxCode],
    ];

    caseDetails.forEach(([label, val], idx) => {
      const y = 1.98 + idx * 0.48;
      s.addText(label, {
        x: 7.7,
        y,
        w: 1.75,
        h: 0.38,
        fontFace: FONT,
        fontSize: 10.5,
        bold: true,
        color: SUBTLE,
        align: 'right',
        rtlMode: true,
      });
      s.addText(val, {
        x: 4.8,
        y,
        w: 2.85,
        h: 0.38,
        fontFace: FONT,
        fontSize: 10.5,
        bold: idx === 0 || idx === 1,
        color: idx === 0 ? NAVY : INK,
        align: 'right',
        rtlMode: true,
      });
      if (idx < caseDetails.length - 1) {
        s.addShape(pres.ShapeType.line, {
          x: 4.85,
          y: y + 0.42,
          w: 4.55,
          h: 0,
          line: { color: 'F1F5F9', pt: 0.75 },
        });
      }
    });

    // بطاقة الفريق المشارك في المثال (يسار)
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.4,
      y: 1.35,
      w: 4.0,
      h: 3.7,
      rectRadius: 0.1,
      fill: { color: WHITE },
      line: { color: BORDER, pt: 0.75 },
    });
    s.addText('الفريق المشارك في تنفيذ الطلب', {
      x: 0.6,
      y: 1.5,
      w: 3.6,
      h: 0.34,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: NAVY,
      align: 'right',
      rtlMode: true,
    });

    const teamRows: [string, string][] = [
      ['١. مستلم الطلب الأولي', example.receivedBy],
      ['٢. مراجع البيانات الفنية', example.reviewedBy],
      ['٣. أمين المخزن (التجهيز والمرتجع)', example.warehouseKeeper],
      ['٤. مندوب التوصيل والاستلام', example.deliveryRep],
      ['٥. المندوب الفني (حضور العمليات)', example.technicalRep],
    ];
    teamRows.forEach(([role, person], idx) => {
      const y = 1.98 + idx * 0.56;
      s.addShape(pres.ShapeType.roundRect, {
        x: 0.6,
        y,
        w: 3.6,
        h: 0.46,
        rectRadius: 0.06,
        fill: { color: 'F8FAFC' },
        line: { color: 'E2E8F0', pt: 0.5 },
      });
      s.addText(role, {
        x: 1.9,
        y: y + 0.05,
        w: 2.2,
        h: 0.36,
        fontFace: FONT,
        fontSize: 9.5,
        color: SUBTLE,
        align: 'right',
        valign: 'middle',
        rtlMode: true,
      });
      s.addText(person, {
        x: 0.7,
        y: y + 0.05,
        w: 1.25,
        h: 0.36,
        fontFace: FONT,
        fontSize: 9.5,
        bold: true,
        color: INK,
        align: 'left',
        valign: 'middle',
        rtlMode: true,
      });
    });

    s.addNotes(
      `قدّم المثال العملي للعميل: سنأخذ طلب ${example.orderNumber} لمستشفى ${example.hospitalName} ونرى كيف يمر بالنظام من أول لحظة وحتى عودة باقي البضاعة.`
    );
  }

  // ==================== الشريحة ٤: الخطوة ١ (استلام الطلب) ====================
  {
    const s = pres.addSlide();
    addStandardChrome(
      s,
      4,
      'المثال العملي — الخطوة ١ من ٧',
      'المرحلة ١: استلام طلب شرائح ومسامير من أجل عملية',
      'تسجيل الطلب فور وروده من المستشفى أو الطبيب الجراح مع تحديد الأولوية والمرفقات'
    );
    addStepProgressStrip(s, 1);

    // البطاقة الرئيسية للخطوة
    s.addShape(pres.ShapeType.roundRect, {
      x: 3.5,
      y: 1.88,
      w: 6.1,
      h: 3.15,
      rectRadius: 0.1,
      fill: { color: WHITE },
      line: { color: BORDER, pt: 0.75 },
    });
    s.addText('البيانات المسجلة لحظة الاستلام', {
      x: 3.7,
      y: 2.02,
      w: 5.7,
      h: 0.32,
      fontFace: FONT,
      fontSize: 12.5,
      bold: true,
      color: NAVY,
      align: 'right',
      rtlMode: true,
    });

    const step1Info = [
      `المستشفى والطبيب: ${example.hospitalName} — ${example.surgeonName}`,
      `نوع العملية والموعد: ${example.surgeryType} (${example.surgeryDateText} · ${example.surgeryTime})`,
      `المستلم للطلب: ${example.receivedBy}   |   حالة الأولوية: ${example.urgencyLabel}`,
    ];
    step1Info.forEach((line, i) => {
      s.addText(line, {
        x: 3.7,
        y: 2.45 + i * 0.36,
        w: 5.7,
        h: 0.32,
        fontFace: FONT,
        fontSize: 10.5,
        color: INK,
        align: 'right',
        rtlMode: true,
      });
    });

    s.addShape(pres.ShapeType.roundRect, {
      x: 3.7,
      y: 3.62,
      w: 5.7,
      h: 1.2,
      rectRadius: 0.08,
      fill: { color: 'F8FAFC' },
      line: { color: 'E2E8F0', pt: 0.75 },
    });
    s.addText('نص طلب الطبيب الأولي المسجل على النظام:', {
      x: 3.88,
      y: 3.7,
      w: 5.34,
      h: 0.25,
      fontFace: FONT,
      fontSize: 9.5,
      bold: true,
      color: BLUE,
      align: 'right',
      rtlMode: true,
    });
    s.addText(example.rawRequestNotes, {
      x: 3.88,
      y: 3.98,
      w: 5.34,
      h: 0.75,
      fontFace: FONT,
      fontSize: 10,
      color: MUTED,
      align: 'right',
      rtlMode: true,
    });

    // بطاقة المخرجات والرقابة (يسار)
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.4,
      y: 1.88,
      w: 2.9,
      h: 3.15,
      rectRadius: 0.1,
      fill: { color: 'EEF6FC' },
      line: { color: 'BAE6FD', pt: 0.75 },
    });
    s.addText('مخرجات الخطوة ١', {
      x: 0.55,
      y: 2.02,
      w: 2.6,
      h: 0.32,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: NAVY,
      align: 'right',
      rtlMode: true,
    });
    const out1 = [
      `توليد رقم تتبع تلقائي (${example.orderNumber})`,
      'إمكانية إرفاق صورة الأشعة أو ورقة الطلب',
      'توجيه فوري لقسم المراجعة الفنية',
      'توثيق توقيت الاستلام في سجل الحركة',
    ];
    out1.forEach((txt, i) => {
      s.addText(`✓  ${txt}`, {
        x: 0.55,
        y: 2.48 + i * 0.58,
        w: 2.6,
        h: 0.5,
        fontFace: FONT,
        fontSize: 10,
        color: INK,
        align: 'right',
        rtlMode: true,
      });
    });

    s.addNotes(
      'في الخطوة ١ يوثق موظف الاستقبال الطلب الخام من المستشفى أو الطبيب مع إرفاق صورة الأشعة ليحصل الطلب فوراً على رقم تتبع.'
    );
  }

  // ==================== الشريحة ٥: الخطوة ٢ (المراجعة وتحويل البيانات للمخزن) ====================
  {
    const s = pres.addSlide();
    addStandardChrome(
      s,
      5,
      'المثال العملي — الخطوة ٢ من ٧',
      'المرحلة ٢: مراجعة الطلب وتحويل البيانات لمعلومات واضحة للمخزن',
      `المراجع الفني: ${example.reviewedBy} · الصندوق المخصص: ${example.kitBoxCode}`
    );
    addStepProgressStrip(s, 2);

    // جدول الأصناف المعتمدة للمخزن
    const tableHeader: PptxGenJS.TableRow = [
      {
        text: 'الكمية',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'center', fontSize: 10, fontFace: FONT },
      },
      {
        text: 'المواصفات الفنية',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'right', fontSize: 10, fontFace: FONT },
      },
      {
        text: 'الفئة',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'center', fontSize: 10, fontFace: FONT },
      },
      {
        text: 'اسم الشريحة / المسمار',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'right', fontSize: 10, fontFace: FONT },
      },
      {
        text: 'الكود',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'center', fontSize: 10, fontFace: FONT },
      },
    ];

    const tableRows: PptxGenJS.TableRow[] = example.items.slice(0, 5).map((item, idx) => {
      const bg = idx % 2 === 0 ? WHITE : 'F8FAFC';
      return [
        {
          text: toArabicDigits(item.sentQty),
          options: { fill: { color: bg }, color: NAVY, bold: true, align: 'center', fontSize: 10, fontFace: FONT },
        },
        {
          text: item.spec,
          options: { fill: { color: bg }, color: MUTED, align: 'right', fontSize: 9.5, fontFace: FONT },
        },
        {
          text: item.categoryLabel,
          options: { fill: { color: bg }, color: BLUE, align: 'center', fontSize: 9.5, fontFace: FONT },
        },
        {
          text: item.name,
          options: { fill: { color: bg }, color: INK, bold: true, align: 'right', fontSize: 10, fontFace: FONT },
        },
        {
          text: item.code,
          options: { fill: { color: bg }, color: INK, bold: true, align: 'center', fontSize: 9.5, fontFace: FONT },
        },
      ];
    });

    s.addTable([tableHeader, ...tableRows], {
      x: 0.4,
      y: 1.88,
      w: 9.2,
      colW: [0.9, 2.5, 1.35, 3.35, 1.1],
      border: { type: 'solid', color: 'E2E8F0', pt: 0.75 },
      rowH: 0.46,
    });

    // ملاحظات المراجع لأمين المخزن
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.4,
      y: 4.32,
      w: 9.2,
      h: 0.78,
      rectRadius: 0.08,
      fill: { color: WHITE },
      line: { color: 'BAE6FD', pt: 0.75 },
    });
    s.addText(`توجيهات المراجع (${example.reviewedBy}) إلى أمين المخزن:`, {
      x: 0.6,
      y: 4.4,
      w: 8.8,
      h: 0.24,
      fontFace: FONT,
      fontSize: 9.5,
      bold: true,
      color: NAVY,
      align: 'right',
      rtlMode: true,
    });
    s.addText(example.reviewNotes, {
      x: 0.6,
      y: 4.66,
      w: 8.8,
      h: 0.36,
      fontFace: FONT,
      fontSize: 10,
      color: MUTED,
      align: 'right',
      rtlMode: true,
    });

    s.addNotes(
      'في الخطوة ٢ يحول المراجع الفني طلب الطبيب إلى قائمة أصناف محددة بأكواد مخزن سمارت تك سوليوشن وكود الصندوق حتى لا يحدث أي لبس في المخزن.'
    );
  }

  // ==================== الشريحة ٦: الخطوة ٣ (تجهيز المخزن) ====================
  {
    const s = pres.addSlide();
    addStandardChrome(
      s,
      6,
      'المثال العملي — الخطوة ٣ من ٧',
      'المرحلة ٣: قيام المخزن بتجهيز المطلوب وتسجيل أرقام التشغيلات',
      `أمين المخزن: ${example.warehouseKeeper} · الصندوق: ${example.kitBoxCode}`
    );
    addStepProgressStrip(s, 3);

    const header3: PptxGenJS.TableRow = [
      {
        text: 'حالة التجهيز',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'center', fontSize: 10, fontFace: FONT },
      },
      {
        text: 'رقم التشغيلة (إلزامي)',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'center', fontSize: 10, fontFace: FONT },
      },
      {
        text: 'الكمية المجهزة',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'center', fontSize: 10, fontFace: FONT },
      },
      {
        text: 'الصنف',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'right', fontSize: 10, fontFace: FONT },
      },
    ];

    const rows3: PptxGenJS.TableRow[] = example.items.slice(0, 5).map((item, idx) => {
      const bg = idx % 2 === 0 ? WHITE : 'F8FAFC';
      return [
        {
          text: '✓ تم التجهيز والخصم',
          options: { fill: { color: bg }, color: GREEN, bold: true, align: 'center', fontSize: 9.5, fontFace: FONT },
        },
        {
          text: item.lotNumber,
          options: { fill: { color: bg }, color: BLUE, bold: true, align: 'center', fontSize: 9.5, fontFace: FONT },
        },
        {
          text: `${toArabicDigits(item.sentQty)} قطعة`,
          options: { fill: { color: bg }, color: INK, bold: true, align: 'center', fontSize: 10, fontFace: FONT },
        },
        {
          text: `${item.code} · ${item.name}`,
          options: { fill: { color: bg }, color: INK, align: 'right', fontSize: 10, fontFace: FONT },
        },
      ];
    });

    s.addTable([header3, ...rows3], {
      x: 0.4,
      y: 1.88,
      w: 9.2,
      colW: [1.8, 1.85, 1.35, 4.2],
      border: { type: 'solid', color: 'E2E8F0', pt: 0.75 },
      rowH: 0.46,
    });

    // بطاقة الأثر المخزني والرقابي
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.4,
      y: 4.3,
      w: 9.2,
      h: 0.82,
      rectRadius: 0.08,
      fill: { color: GREEN_BG },
      line: { color: 'A7F3D0', pt: 0.75 },
    });
    s.addText(
      `الأثر التلقائي على المخزن: تم خصم ${toArabicDigits(example.totalSentPieces)} قطعة مؤقتاً ونقلها لحالة «خارج المخزن الآن»`,
      {
        x: 0.6,
        y: 4.4,
        w: 8.8,
        h: 0.28,
        fontFace: FONT,
        fontSize: 10.5,
        bold: true,
        color: GREEN,
        align: 'right',
        rtlMode: true,
      }
    );
    s.addText(example.warehouseNotes, {
      x: 0.6,
      y: 4.7,
      w: 8.8,
      h: 0.34,
      fontFace: FONT,
      fontSize: 9.5,
      color: INK,
      align: 'right',
      rtlMode: true,
    });

    s.addNotes(
      'في الخطوة ٣ يلتزم أمين المخزن بقاعدة إدخال رقم التشغيلة لكل صنف والتأشير على تجهيزه، ويخصم النظام الكميات تلقائياً من الرصيد المتاح.'
    );
  }

  // ==================== الشريحة ٧: الخطوة ٤ (التوصيل ورفع إثبات التسليم) ====================
  {
    const s = pres.addSlide();
    addStandardChrome(
      s,
      7,
      'المثال العملي — الخطوة ٤ من ٧',
      'المرحلة ٤: توصيل الطلب للمستشفى ورفع ما يثبت التسليم',
      'توثيق انتقال العهدة من المصنع إلى المستشفى بمستند رسمي مرفوع داخل الطلب'
    );
    addStepProgressStrip(s, 4);

    // بطاقة بيانات التسليم (يمين)
    s.addShape(pres.ShapeType.roundRect, {
      x: 4.75,
      y: 1.9,
      w: 4.85,
      h: 3.15,
      rectRadius: 0.1,
      fill: { color: WHITE },
      line: { color: BORDER, pt: 0.75 },
    });
    s.addText('بيانات التوصيل والاستلام بالمستشفى', {
      x: 4.95,
      y: 2.06,
      w: 4.45,
      h: 0.34,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: NAVY,
      align: 'right',
      rtlMode: true,
    });

    const delivFields: [string, string][] = [
      ['مندوب التوصيل', example.deliveryRep],
      ['جهة التسليم', example.hospitalName],
      ['المستلم داخل المستشفى', example.hospitalReceiverName],
      ['الصندوق المسلّم', `${example.kitBoxCode} (${toArabicDigits(example.totalSentPieces)} قطعة)`],
    ];
    delivFields.forEach(([k, v], i) => {
      const y = 2.52 + i * 0.48;
      s.addText(`${k}:`, {
        x: 7.75,
        y,
        w: 1.65,
        h: 0.36,
        fontFace: FONT,
        fontSize: 10,
        bold: true,
        color: SUBTLE,
        align: 'right',
        rtlMode: true,
      });
      s.addText(v, {
        x: 4.95,
        y,
        w: 2.75,
        h: 0.36,
        fontFace: FONT,
        fontSize: 10,
        bold: true,
        color: INK,
        align: 'right',
        rtlMode: true,
      });
    });

    s.addText(example.deliveryNotes, {
      x: 4.95,
      y: 4.48,
      w: 4.45,
      h: 0.45,
      fontFace: FONT,
      fontSize: 9.5,
      color: MUTED,
      align: 'right',
      rtlMode: true,
    });

    // بطاقة توثيق المستند المرفوع (يسار)
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.4,
      y: 1.9,
      w: 4.1,
      h: 3.15,
      rectRadius: 0.1,
      fill: { color: WHITE },
      line: { color: BLUE, pt: 1 },
    });
    s.addShape(pres.ShapeType.rect, {
      x: 0.4,
      y: 1.9,
      w: 4.1,
      h: 0.46,
      fill: { color: BLUE },
      line: { type: 'none' },
    });
    s.addText('إثبات التسليم الموثق على النظام', {
      x: 0.55,
      y: 1.98,
      w: 3.8,
      h: 0.3,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: WHITE,
      align: 'right',
      rtlMode: true,
    });

    s.addShape(pres.ShapeType.roundRect, {
      x: 0.65,
      y: 2.55,
      w: 3.6,
      h: 1.25,
      rectRadius: 0.08,
      fill: { color: 'F8FAFC' },
      line: { color: BORDER, pt: 0.75, dashType: 'dash' },
    });
    s.addText('✓ تم رفع صورة إيصال الاستلام الموقع', {
      x: 0.8,
      y: 2.75,
      w: 3.3,
      h: 0.32,
      fontFace: FONT,
      fontSize: 10.5,
      bold: true,
      color: GREEN,
      align: 'center',
      rtlMode: true,
    });
    s.addText(example.deliveryProofName, {
      x: 0.8,
      y: 3.15,
      w: 3.3,
      h: 0.42,
      fontFace: FONT,
      fontSize: 9.5,
      color: MUTED,
      align: 'center',
      rtlMode: true,
    });

    s.addText(
      'قاعدة رقابية مفعلة: لا يسمح النظام بإغلاق مرحلة التوصيل إلا بعد إرفاق ما يثبت استلام المستشفى للطقم.',
      {
        x: 0.65,
        y: 4.02,
        w: 3.6,
        h: 0.8,
        fontFace: FONT,
        fontSize: 9.5,
        color: NAVY,
        align: 'right',
        rtlMode: true,
      }
    );

    s.addNotes(
      'في الخطوة ٤ يستلم مندوب التوصيل الصندوق ويسلمه للمستشفى ويرفع صورة إذن التسليم الموقع من المستلم، وهو ما يحمي المصنع قانونياً ومالياً.'
    );
  }

  // ==================== الشريحة ٨: الخطوة ٥ (التعقيم وحضور العمليات) ====================
  {
    const s = pres.addSlide();
    addStandardChrome(
      s,
      8,
      'المثال العملي — الخطوة ٥ من ٧',
      'المرحلة ٥: تعقيم المستشفى وحضور المندوب الفني في العمليات',
      'تأكيد جاهزية التعقيم وتسجيل الحضور الفني للمصنع داخل غرفة العمليات'
    );
    addStepProgressStrip(s, 5);

    const cards5 = [
      {
        title: '١. استلام وتعقيم المستشفى',
        color: GREEN,
        bg: GREEN_BG,
        border: 'A7F3D0',
        body: `تم تأكيد استلام ${example.kitBoxCode} داخل قسم التعقيم المركزي بمستشفى ${example.hospitalName} وإتمام دورة التعقيم بنجاح قبل بدء الجراحة.`,
      },
      {
        title: '٢. حضور المندوب الفني بالعملية',
        color: NAVY,
        bg: WHITE,
        border: 'BAE6FD',
        body: `المندوب الفني الحاضر: ${example.technicalRep}\nموقع الجراحة: ${example.operatingRoomNumber}\nالدعم الفني الكامل للجراح أثناء تركيب الشرائح والمسامير.`,
      },
      {
        title: '٣. ملاحظات سير العملية',
        color: BLUE,
        bg: WHITE,
        border: BORDER,
        body: example.surgeryNotes,
      },
    ];

    cards5.forEach((c, idx) => {
      const w = 2.92;
      const gap = 0.22;
      const x = 9.6 - w - idx * (w + gap);
      s.addShape(pres.ShapeType.roundRect, {
        x,
        y: 1.95,
        w,
        h: 3.05,
        rectRadius: 0.1,
        fill: { color: c.bg },
        line: { color: c.border, pt: 0.9 },
      });
      s.addText(c.title, {
        x: x + 0.18,
        y: 2.15,
        w: w - 0.36,
        h: 0.4,
        fontFace: FONT,
        fontSize: 12,
        bold: true,
        color: c.color,
        align: 'right',
        rtlMode: true,
      });
      s.addShape(pres.ShapeType.line, {
        x: x + 0.18,
        y: 2.6,
        w: w - 0.36,
        h: 0,
        line: { color: c.border, pt: 0.75 },
      });
      s.addText(c.body, {
        x: x + 0.18,
        y: 2.75,
        w: w - 0.36,
        h: 2.05,
        fontFace: FONT,
        fontSize: 10.5,
        color: INK,
        align: 'right',
        rtlMode: true,
      });
    });

    s.addNotes(
      'في الخطوة ٥ يؤكد المندوب الفني إتمام التعقيم في المستشفى ويسجل حضوره داخل غرفة العمليات، مما يتيح للإدارة لاحقاً قياس نشاط كل مندوب فني بدقة.'
    );
  }

  // ==================== الشريحة ٩: الخطوة ٦ (الشهادة الإدارية وتسجيل المستهلك) ====================
  {
    const s = pres.addSlide();
    addStandardChrome(
      s,
      9,
      'المثال العملي — الخطوة ٦ من ٧',
      'المرحلة ٦: رفع الشهادة الإدارية وتسجيل المستهلك على النظام',
      `المندوب الفني: ${example.technicalRep} · الشهادة المرفقة: ${example.consumptionCertName}`
    );
    addStepProgressStrip(s, 6);

    const header6: PptxGenJS.TableRow = [
      {
        text: 'قيمة المستهلك',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'center', fontSize: 9.5, fontFace: FONT },
      },
      {
        text: 'الباقي للإرجاع',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'center', fontSize: 9.5, fontFace: FONT },
      },
      {
        text: 'المُستهلك فعلياً',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'center', fontSize: 9.5, fontFace: FONT },
      },
      {
        text: 'المُرسَل',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'center', fontSize: 9.5, fontFace: FONT },
      },
      {
        text: 'الصنف',
        options: { fill: { color: NAVY }, color: WHITE, bold: true, align: 'right', fontSize: 9.5, fontFace: FONT },
      },
    ];

    const rows6: PptxGenJS.TableRow[] = example.items.slice(0, 5).map((item, idx) => {
      const bg = idx % 2 === 0 ? WHITE : 'F8FAFC';
      const val = item.consumedQty * item.unitPrice;
      return [
        {
          text: val > 0 ? formatArabicCurrency(val) : 'إعارة تُعاد',
          options: { fill: { color: bg }, color: NAVY, bold: true, align: 'center', fontSize: 9.5, fontFace: FONT },
        },
        {
          text: toArabicDigits(item.returnedQty),
          options: { fill: { color: bg }, color: AMBER, bold: true, align: 'center', fontSize: 10, fontFace: FONT },
        },
        {
          text: toArabicDigits(item.consumedQty),
          options: { fill: { color: bg }, color: BLUE, bold: true, align: 'center', fontSize: 10, fontFace: FONT },
        },
        {
          text: toArabicDigits(item.sentQty),
          options: { fill: { color: bg }, color: INK, align: 'center', fontSize: 10, fontFace: FONT },
        },
        {
          text: `${item.code} · ${item.name}`,
          options: { fill: { color: bg }, color: INK, align: 'right', fontSize: 9.5, fontFace: FONT },
        },
      ];
    });

    s.addTable([header6, ...rows6], {
      x: 0.4,
      y: 1.85,
      w: 9.2,
      colW: [1.55, 1.2, 1.25, 0.9, 4.3],
      border: { type: 'solid', color: 'E2E8F0', pt: 0.75 },
      rowH: 0.44,
    });

    // ملخص الحساب الآلي للمستهلك والمرتجع
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.4,
      y: 4.28,
      w: 9.2,
      h: 0.84,
      rectRadius: 0.08,
      fill: { color: NAVY },
      line: { type: 'none' },
    });
    s.addText(
      `إجمالي المستهلك المعتمد: ${toArabicDigits(example.totalConsumedPieces)} قطعة   |   القيمة المالية للفوترة: ${formatArabicCurrency(example.totalConsumedValue)}   |   المطلوب إرجاعه للمخزن: ${toArabicDigits(example.totalReturnedPieces)} قطعة`,
      {
        x: 0.6,
        y: 4.38,
        w: 8.8,
        h: 0.34,
        fontFace: FONT,
        fontSize: 11,
        bold: true,
        color: WHITE,
        align: 'center',
        rtlMode: true,
      }
    );
    s.addText(
      `✓ تم إرفاق الشهادة الإدارية الموقعة (${example.consumptionCertName}) وتحديث كشف المرتجع تلقائياً`,
      {
        x: 0.6,
        y: 4.74,
        w: 8.8,
        h: 0.28,
        fontFace: FONT,
        fontSize: 9.5,
        color: 'BAE6FD',
        align: 'center',
        rtlMode: true,
      }
    );

    s.addNotes(
      'هذه أهم مرحلة مالياً: بمجرد إدخال الكميات المستهلكة ورفع الشهادة الإدارية يحسب النظام تلقائياً قيمة الفاتورة والكميات المطلوب عودتها للمخزن بدقة تامة.'
    );
  }

  // ==================== الشريحة ١٠: الخطوة ٧ (إرجاع باقي البضاعة للمخزن والإغلاق) ====================
  {
    const s = pres.addSlide();
    addStandardChrome(
      s,
      10,
      'المثال العملي — الخطوة ٧ من ٧ (الإغلاق النهائي)',
      'المرحلة ٧: استلام باقي البضاعة وإرجاعها للمخزن ومطابقة الرصيد',
      `مندوب الاستلام: ${example.returnRep} · أمين المخزن المستلم: ${example.returnReceivedBy}`
    );
    addStepProgressStrip(s, 7);

    // بطاقة مطابقة المرتجع (يمين)
    s.addShape(pres.ShapeType.roundRect, {
      x: 3.6,
      y: 1.88,
      w: 6.0,
      h: 3.18,
      rectRadius: 0.1,
      fill: { color: WHITE },
      line: { color: BORDER, pt: 0.75 },
    });
    s.addText('كشف مطابقة المرتجع قبل إغلاق الطلب', {
      x: 3.8,
      y: 2.02,
      w: 5.6,
      h: 0.32,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: NAVY,
      align: 'right',
      rtlMode: true,
    });

    example.items.slice(0, 4).forEach((item, idx) => {
      const y = 2.45 + idx * 0.54;
      s.addShape(pres.ShapeType.roundRect, {
        x: 3.8,
        y,
        w: 5.6,
        h: 0.45,
        rectRadius: 0.06,
        fill: { color: 'F8FAFC' },
        line: { color: 'E2E8F0', pt: 0.5 },
      });
      s.addText(`✓ ${item.code} · ${item.name}`, {
        x: 5.65,
        y: y + 0.05,
        w: 3.6,
        h: 0.34,
        fontFace: FONT,
        fontSize: 9.5,
        bold: true,
        color: INK,
        align: 'right',
        valign: 'middle',
        rtlMode: true,
      });
      s.addText(`أُعيد للمخزن: ${toArabicDigits(item.returnedQty)} قطعة`, {
        x: 3.92,
        y: y + 0.05,
        w: 1.7,
        h: 0.34,
        fontFace: FONT,
        fontSize: 9.5,
        bold: true,
        color: GREEN,
        align: 'left',
        valign: 'middle',
        rtlMode: true,
      });
    });

    // بطاقة نتيجة الإغلاق (يسار)
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.4,
      y: 1.88,
      w: 3.0,
      h: 3.18,
      rectRadius: 0.1,
      fill: { color: GREEN_BG },
      line: { color: '6EE7B7', pt: 1 },
    });
    s.addText('✓ اكتمل الطلب وأُغلق بنجاح', {
      x: 0.55,
      y: 2.08,
      w: 2.7,
      h: 0.36,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: GREEN,
      align: 'right',
      rtlMode: true,
    });
    const finalPoints = [
      `أُعيدت ${toArabicDigits(example.totalReturnedPieces)} قطعة تلقائياً إلى رصيد المخزن المتاح.`,
      `تم توثيق استهلاك بقيمة ${formatArabicCurrency(example.totalConsumedValue)} مع الشهادة الإدارية.`,
      'أُغلق الصندوق وسُجل كامل مسار الطلب في الأرشيف وتقارير إكسل.',
    ];
    finalPoints.forEach((pt, idx) => {
      s.addText(pt, {
        x: 0.55,
        y: 2.6 + idx * 0.78,
        w: 2.7,
        h: 0.7,
        fontFace: FONT,
        fontSize: 10,
        color: INK,
        align: 'right',
        rtlMode: true,
      });
    });

    s.addNotes(
      'في الخطوة ٧ يستلم المندوب باقي البضاعة والأطقم ويسلمها لأمين المخزن الذي يطابق كل بند، وبمجرد التأكيد يعود الرصيد للمخزن تلقائياً ويُغلق الطلب.'
    );
  }

  // ==================== الشريحة ١١: لوحة التحكم والمخزن والصلاحيات ====================
  {
    const s = pres.addSlide();
    addStandardChrome(
      s,
      11,
      'التحكم الإداري والحوكمة',
      'لوحة التحكم، مخزن سمارت تك سوليوشن، ونظام الصلاحيات والقواعد',
      'ملخص الإمكانيات الإدارية التي تدعم المراحل السبعة وتضمن الانضباط الكامل'
    );

    const pillars = [
      {
        title: 'لوحة التحكم والتقارير',
        accent: NAVY,
        bullets: [
          'رسوم بيانية تفاعلية لتوزيع الطلبات على المراحل السبع',
          'متابعة قيمة المستهلك الفعلي والقطع خارج المخزن',
          'تحليل أداء المستشفيات ونشاط المناديب الفنيين',
          'تصدير فوري لكشوفات العمليات (إكسل) ونسخ احتياطي',
        ],
      },
      {
        title: 'مخزن سمارت تك سوليوشن',
        accent: BLUE,
        bullets: [
          `كتالوج محمّل بـ ${toArabicDigits(input.catalog.length)} منتج طبي فعلي للمصنع`,
          'كسور · مسامير وشانز · عمود فقري · مثبتات وإليزاروف · آلات',
          'خصم آلي عند التجهيز وإعادة توريد تلقائية للمرتجع',
          `تنبيه تلقائي عند انخفاض الرصيد عن ${toArabicDigits(input.workflowRules.lowStockAlertThreshold)} قطعة`,
        ],
      },
      {
        title: 'الصلاحيات وقواعد التشغيل',
        accent: GREEN,
        bullets: [
          `${toArabicDigits(input.roles.length)} أدوار تشغيلية مع إمكانية إضافة أدوار مخصصة`,
          'فصل كامل بين المراجع وأمين المخزن والتوصيل والفني',
          'إلزام أرقام التشغيلات وإثبات التسليم والشهادة الإدارية',
          'منع حذف الطلبات أو تعديل الأرصدة لغير المصرح لهم',
        ],
      },
    ];

    pillars.forEach((p, idx) => {
      const w = 2.92;
      const gap = 0.22;
      const x = 9.6 - w - idx * (w + gap);

      s.addShape(pres.ShapeType.roundRect, {
        x,
        y: 1.38,
        w,
        h: 3.68,
        rectRadius: 0.1,
        fill: { color: WHITE },
        line: { color: BORDER, pt: 0.75 },
      });
      s.addShape(pres.ShapeType.rect, {
        x,
        y: 1.38,
        w,
        h: 0.46,
        fill: { color: p.accent },
        line: { type: 'none' },
      });
      s.addText(p.title, {
        x: x + 0.14,
        y: 1.46,
        w: w - 0.28,
        h: 0.32,
        fontFace: FONT,
        fontSize: 11.5,
        bold: true,
        color: WHITE,
        align: 'right',
        rtlMode: true,
      });

      p.bullets.forEach((b, bi) => {
        s.addText(`•  ${b}`, {
          x: x + 0.16,
          y: 2.02 + bi * 0.72,
          w: w - 0.32,
          h: 0.65,
          fontFace: FONT,
          fontSize: 10,
          color: INK,
          align: 'right',
          rtlMode: true,
        });
      });
    });

    s.addNotes(
      'وضّح للإدارة أن المنظومة لا تكتفي بتسجيل الطلبات، بل تقدم لوحة مؤشرات حية، وربطاً مخزنياً بمنتجات سمارت تك سوليوشن، وحوكمة كاملة بالصلاحيات.'
    );
  }

  // ==================== الشريحة ١٢: الخلاصة وخطوات التشغيل ====================
  {
    const s = pres.addSlide();
    s.background = { color: NAVY };
    s.addShape(pres.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 10,
      h: 0.12,
      fill: { color: SKY },
      line: { type: 'none' },
    });

    s.addShape(pres.ShapeType.roundRect, {
      x: 3.85,
      y: 0.55,
      w: 2.3,
      h: 0.84,
      rectRadius: 0.1,
      fill: { color: WHITE },
      line: { type: 'none' },
    });
    if (logoData) {
      s.addImage({
        data: logoData,
        x: 4.02,
        y: 0.65,
        w: 1.95,
        h: 0.64,
      });
    }

    s.addText('جاهزون لبدء التشغيل الفوري داخل مصنعكم', {
      x: 0.6,
      y: 1.68,
      w: 8.8,
      h: 0.56,
      fontFace: FONT,
      fontSize: 26,
      bold: true,
      color: WHITE,
      align: 'center',
      rtlMode: true,
    });

    s.addText(
      'واجهة عربية ١٠٠٪  ·  تغطية كاملة للمراحل السبعة  ·  توثيق إثبات التسليم والشهادة الإدارية  ·  رقابة لحظية على المخزون',
      {
        x: 0.6,
        y: 2.32,
        w: 8.8,
        h: 0.4,
        fontFace: FONT,
        fontSize: 12,
        color: 'BAE6FD',
        align: 'center',
        rtlMode: true,
      }
    );

    const launchSteps = [
      { n: '١', t: 'مراجعة الكتالوج والأدوار', d: 'اعتماد قائمة منتجات المصنع وتوزيع حسابات الفريق' },
      { n: '٢', t: 'تدريب الفريق في يوم واحد', d: 'تجربة عملية لكل دور على واجهة عربية مبسطة' },
      { n: '٣', t: 'الإطلاق والمتابعة الحية', d: 'تشغيل فعلي على العمليات اليومية وتقارير إكسل فورية' },
    ];
    launchSteps.forEach((st, idx) => {
      const w = 2.8;
      const gap = 0.25;
      const x = 9.45 - w - idx * (w + gap);
      s.addShape(pres.ShapeType.roundRect, {
        x,
        y: 3.05,
        w,
        h: 1.5,
        rectRadius: 0.1,
        fill: { color: DEEP_NAVY },
        line: { color: BLUE, pt: 0.9 },
      });
      s.addText(`${st.n}. ${st.t}`, {
        x: x + 0.16,
        y: 3.22,
        w: w - 0.32,
        h: 0.36,
        fontFace: FONT,
        fontSize: 11.5,
        bold: true,
        color: '7DD3FC',
        align: 'right',
        rtlMode: true,
      });
      s.addText(st.d, {
        x: x + 0.16,
        y: 3.66,
        w: w - 0.32,
        h: 0.72,
        fontFace: FONT,
        fontSize: 10,
        color: WHITE,
        align: 'right',
        rtlMode: true,
      });
    });

    s.addText('شكراً لحسن استماعكم — سمارت تك سوليوشن (الجودة التي تثق بها)', {
      x: 0.6,
      y: 4.95,
      w: 8.8,
      h: 0.34,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: 'E0F2FE',
      align: 'center',
      rtlMode: true,
    });

    s.addNotes(
      'اختم العرض بدعوة العميل لتجربة النظام حياً الآن من خلال الجولة التفاعلية أو إدخال طلب عملية حقيقي أمامه.'
    );
  }

  const fileName = `عرض_باوربوينت_سمارت_تك_مثال_عملي_${example.orderNumber}.pptx`;
  await pres.writeFile({ fileName });
  return fileName;
}
