import type {
  CatalogItem,
  Hospital,
  RoleDefinition,
  SurgeryOrder,
  WorkflowRules,
} from '../types/factory';
import { WORKFLOW_STAGES } from '../types/factory';
import { formatArabicCurrency, toArabicDigits } from './arabicFormat';

export interface PromoVideoMetrics {
  orders: SurgeryOrder[];
  catalog: CatalogItem[];
  hospitals: Hospital[];
  roles: RoleDefinition[];
  workflowRules: WorkflowRules;
}

export interface PromoVideoResult {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: string;
  durationSec: number;
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function pickSupportedMimeType(): { mimeType: string; extension: string } {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];
  for (const c of candidates) {
    if (
      typeof MediaRecorder !== 'undefined' &&
      MediaRecorder.isTypeSupported(c.mimeType)
    ) {
      return c;
    }
  }
  return { mimeType: '', extension: 'webm' };
}

export async function generatePromoVideo(
  metrics: PromoVideoMetrics,
  previewCanvas: HTMLCanvasElement | null,
  onProgress: (percent: number, sceneLabel: string) => void,
  signal?: AbortSignal
): Promise<PromoVideoResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('المتصفح الحالي لا يدعم إنشاء ملفات الفيديو مباشرة.');
  }

  // ضمان تحميل خط IBM Plex Sans Arabic قبل الرسم
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const logoImg = await loadImage('/assets/brand/smarttech-logo-color.png');

  const canvas = previewCanvas || document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر تهيئة محرك الرسم لإنشاء الفيديو.');
  }

  const W = 1280;
  const H = 720;
  const FONT = '"IBM Plex Sans Arabic", system-ui, sans-serif';

  // حساب الإحصائيات الحقيقية من النظام
  const totalOrders = metrics.orders.length;
  const completedOrders = metrics.orders.filter(
    (o) => o.stage === 'completed'
  ).length;
  const activeOrders = totalOrders - completedOrders;
  const consumedValue = metrics.orders.reduce(
    (sum, o) =>
      sum + o.items.reduce((is, i) => is + i.consumedQty * i.unitPrice, 0),
    0
  );
  const consumedPieces = metrics.orders.reduce(
    (sum, o) => sum + o.items.reduce((is, i) => is + i.consumedQty, 0),
    0
  );
  const catCounts = {
    plate: metrics.catalog.filter((c) => c.category === 'plate').length,
    screw: metrics.catalog.filter((c) => c.category === 'screw').length,
    spine: metrics.catalog.filter((c) => c.category === 'spine').length,
    fixator: metrics.catalog.filter((c) => c.category === 'fixator').length,
    instrument: metrics.catalog.filter((c) => c.category === 'instrument')
      .length,
  };
  const enabledRulesCount = [
    metrics.workflowRules.requireLotNumbers,
    metrics.workflowRules.requireDeliveryProofFile,
    metrics.workflowRules.requireConsumptionCertFile,
    metrics.workflowRules.requireAllReturnVerification,
    metrics.workflowRules.autoSyncInventory,
  ].filter(Boolean).length;

  const scenes: { durationSec: number; label: string }[] = [
    { durationSec: 4.5, label: 'المشهد ١: الغلاف والهوية' },
    { durationSec: 5.5, label: 'المشهد ٢: التحدي والحل الرقمي' },
    { durationSec: 6.5, label: 'المشهد ٣: المراحل السبعة للطلب' },
    { durationSec: 5.5, label: 'المشهد ٤: لوحة التحكم والمؤشرات الحية' },
    { durationSec: 5.0, label: 'المشهد ٥: مخزن المنتجات والصلاحيات' },
    { durationSec: 4.0, label: 'المشهد ٦: الخاتمة وجاهزية التشغيل' },
  ];
  const totalDurationSec = scenes.reduce((s, sc) => s + sc.durationSec, 0);

  const drawFrameBase = (
    sceneIdx: number,
    sceneTitle: string,
    sceneLocalProgress: number,
    globalProgress: number
  ) => {
    // خلفية نظيفة بهوية سمارت تك
    ctx.fillStyle = '#f4f6fa';
    ctx.fillRect(0, 0, W, H);

    // شريط علوي رفيع بألوان الهوية
    ctx.fillStyle = '#153587';
    ctx.fillRect(0, 0, W, 6);
    ctx.fillStyle = '#0095eb';
    ctx.fillRect(0, 0, W * 0.32, 6);

    // رأس الشريحة
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 6, W, 74);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 80, W, 1);

    // الشعار على اليمين
    if (logoImg) {
      const targetH = 42;
      const targetW = (logoImg.width / logoImg.height) * targetH;
      ctx.drawImage(logoImg, W - 48 - targetW, 22, targetW, targetH);
    } else {
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#153587';
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText('سمارت تك سوليوشن', W - 48, 50);
    }

    // عنوان القسم على اليسار
    ctx.direction = 'rtl';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(
      `${sceneTitle}   ·   ${toArabicDigits(sceneIdx + 1)} / ${toArabicDigits(scenes.length)}`,
      48,
      49
    );

    // شريط التقدم السفلي
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, H - 6, W, 6);
    ctx.fillStyle = '#007cc3';
    ctx.fillRect(W - W * globalProgress, H - 6, W * globalProgress, 6);

    // تذييل خفيف
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `500 14px ${FONT}`;
    ctx.fillText(
      'سمارت تك سوليوشن — منظومة إدارة طلبات الشرائح والمسامير للعمليات الجراحية',
      W - 48,
      H - 22
    );

    // fade لطيف عند بداية ونهاية كل مشهد
    const fadeIn = Math.min(1, sceneLocalProgress * 5);
    const fadeOut = Math.min(1, (1 - sceneLocalProgress) * 6);
    return Math.min(fadeIn, fadeOut);
  };

  const renderAtTime = (elapsedSec: number) => {
    let acc = 0;
    let sceneIdx = scenes.length - 1;
    let localSec = 0;
    for (let i = 0; i < scenes.length; i++) {
      if (elapsedSec <= acc + scenes[i].durationSec) {
        sceneIdx = i;
        localSec = elapsedSec - acc;
        break;
      }
      acc += scenes[i].durationSec;
    }
    const sc = scenes[sceneIdx];
    const p = Math.max(0, Math.min(1, localSec / sc.durationSec));
    const globalP = Math.max(0, Math.min(1, elapsedSec / totalDurationSec));

    if (sceneIdx === 0) {
      // المشهد ١: غلاف تنفيذي راقٍ
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#0f2561');
      grad.addColorStop(0.65, '#153587');
      grad.addColorStop(1, '#007cc3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // خطوط هندسية هادئة
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      for (let gx = 80; gx < W; gx += 120) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 80; gy < H; gy += 120) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      const anim = easeOutCubic(p * 2.2);
      ctx.save();
      ctx.globalAlpha = anim;

      // صندوق أبيض ناعم للشعار الرسمي
      drawRoundedRect(ctx, W - 360, 88 + (1 - anim) * 20, 290, 96, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      if (logoImg) {
        const lh = 62;
        const lw = (logoImg.width / logoImg.height) * lh;
        ctx.drawImage(
          logoImg,
          W - 360 + (290 - lw) / 2,
          88 + (1 - anim) * 20 + (96 - lh) / 2,
          lw,
          lh
        );
      }

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = `600 22px ${FONT}`;
      ctx.fillText(
        'العرض التعريفي التنفيذي للمنظومة الرقمية',
        W - 70,
        265 + (1 - anim) * 18
      );

      ctx.fillStyle = '#ffffff';
      ctx.font = `700 50px ${FONT}`;
      ctx.fillText(
        'نظام إدارة طلبات الشرائح والمسامير',
        W - 70,
        345 + (1 - anim) * 18
      );
      ctx.fillText('للعمليات الجراحية والمخزن', W - 70, 415 + (1 - anim) * 18);

      ctx.fillStyle = 'rgba(255,255,255,0.84)';
      ctx.font = `400 23px ${FONT}`;
      ctx.fillText(
        'تتبع متكامل من لحظة استلام الطلب وحتى التعقيم، الشهادة الإدارية، وإرجاع المرتجع للمخزن',
        W - 70,
        485 + (1 - anim) * 14
      );

      // شريط أرقام سفلي داخل الغلاف
      const statsY = 560;
      const boxW = 265;
      const gap = 24;
      const items = [
        { k: 'مراحل التشغيل', v: '٧ مراحل موثقة' },
        { k: 'كتالوج المصنع', v: `${toArabicDigits(metrics.catalog.length)} منتج طبي` },
        { k: 'المستشفيات المتعاقدة', v: `${toArabicDigits(metrics.hospitals.length)} مستشفيات` },
        { k: 'الحوكمة والأمان', v: `${toArabicDigits(metrics.roles.length)} أدوار تشغيلية` },
      ];
      items.forEach((it, idx) => {
        const bx = W - 70 - boxW - idx * (boxW + gap);
        drawRoundedRect(ctx, bx, statsY, boxW, 88, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.stroke();

        ctx.fillStyle = '#bae6fd';
        ctx.font = `500 15px ${FONT}`;
        ctx.fillText(it.k, bx + boxW - 20, statsY + 32);
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 22px ${FONT}`;
        ctx.fillText(it.v, bx + boxW - 20, statsY + 66);
      });

      ctx.restore();

      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(0, H - 6, W, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(W - W * globalP, H - 6, W * globalP, 6);
      return sc.label;
    }

    if (sceneIdx === 1) {
      // المشهد ٢: التحديات التشغيلية والحل الرقمي
      const alpha = drawFrameBase(sceneIdx, 'التحديات والحل الرقمي', p, globalP);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';

      ctx.fillStyle = '#161922';
      ctx.font = `700 34px ${FONT}`;
      ctx.fillText('كيف ينقل النظام عمليات المصنع إلى السيطرة الكاملة؟', W - 56, 145);

      ctx.fillStyle = '#64748b';
      ctx.font = `400 19px ${FONT}`;
      ctx.fillText(
        'مقارنة مباشرة بين التحديات الورقية التقليدية وبين آلية العمل داخل منظومة سمارت تك سوليوشن',
        W - 56,
        182
      );

      const pairs = [
        {
          oldText: 'طلبات غير منظمة عبر الهاتف تسبب أخطاء مقاسات أثناء التجهيز',
          newText: 'مرحلة مراجعة وتحويل واضحة للمخزن بكود الصندوق والمقاسات الدقيقة',
        },
        {
          oldText: 'صعوبة إثبات تسليم الأطقم للمستشفى وتأخر استلام الشهادة الإدارية',
          newText: 'رفع إثبات التسليم والشهادة الإدارية مباشرة داخل سجل كل عملية',
        },
        {
          oldText: 'عجز في رصيد المخزن بسبب عدم مطابقة القطع المستهلكة والمرتجعة',
          newText: 'خصم تلقائي عند التجهيز وحساب فوري للمرتجع وإعادته للمخزن',
        },
        {
          oldText: 'تداخل المسؤوليات وعدم وجود سجل زمني يحدد دور كل موظف',
          newText: 'صلاحيات مخصصة لكل دور وسجل حركة موثق بالتاريخ والوقت',
        },
      ];

      pairs.forEach((row, idx) => {
        const rowAnim = easeOutCubic((p - idx * 0.1) * 3.5);
        const y = 225 + idx * 106;
        ctx.save();
        ctx.globalAlpha = alpha * rowAnim;

        // عمود التحدي (يمين)
        drawRoundedRect(ctx, W - 56 - 540, y, 540, 86, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#fecaca';
        ctx.stroke();

        ctx.fillStyle = '#b91c1c';
        ctx.font = `700 15px ${FONT}`;
        ctx.fillText(`تحدي ${toArabicDigits(idx + 1)}`, W - 78, y + 30);
        ctx.fillStyle = '#334155';
        ctx.font = `500 17px ${FONT}`;
        ctx.fillText(row.oldText, W - 78, y + 60);

        // سهم التحول
        ctx.fillStyle = '#007cc3';
        ctx.font = `700 28px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('←', W / 2, y + 52);

        // عمود الحل (يسار)
        drawRoundedRect(ctx, 56, y, 540, 86, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#bae6fd';
        ctx.stroke();

        ctx.textAlign = 'right';
        ctx.fillStyle = '#153587';
        ctx.font = `700 15px ${FONT}`;
        ctx.fillText('الحل داخل المنظومة', 56 + 540 - 22, y + 30);
        ctx.fillStyle = '#0f172a';
        ctx.font = `600 17px ${FONT}`;
        ctx.fillText(row.newText, 56 + 540 - 22, y + 60);

        ctx.restore();
      });

      ctx.restore();
      return sc.label;
    }

    if (sceneIdx === 2) {
      // المشهد ٣: المراحل السبعة المترابطة
      const alpha = drawFrameBase(sceneIdx, 'دورة حياة الطلب السباعية', p, globalP);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';

      ctx.fillStyle = '#161922';
      ctx.font = `700 34px ${FONT}`;
      ctx.fillText('رحلة الطلب عبر ٧ مراحل متكاملة ومراقبة لحظياً', W - 56, 145);

      ctx.fillStyle = '#64748b';
      ctx.font = `400 19px ${FONT}`;
      ctx.fillText(
        'لا ينتقل الطلب إلى المرحلة التالية إلا بعد استيفاء كافة الاشتراطات والمستندات المقررة',
        W - 56,
        182
      );

      // الصف العلوي (١ إلى ٤) والصف السفلي (٥ إلى ٧)
      WORKFLOW_STAGES.forEach((st, idx) => {
        const appear = easeOutCubic((p - idx * 0.08) * 3.8);
        const isTop = idx < 4;
        const col = isTop ? idx : idx - 4;
        const colsInRow = isTop ? 4 : 3;
        const gap = 22;
        const totalRowW = W - 112;
        const cardW = (totalRowW - gap * (colsInRow - 1)) / colsInRow;
        const x = W - 56 - cardW - col * (cardW + gap);
        const y = isTop ? 226 : 448;
        const cardH = 192;

        ctx.save();
        ctx.globalAlpha = alpha * appear;

        drawRoundedRect(ctx, x, y + (1 - appear) * 14, cardW, cardH, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.stroke();

        // رقم المرحلة
        drawRoundedRect(ctx, x + cardW - 54, y + 18 + (1 - appear) * 14, 36, 36, 8);
        ctx.fillStyle = idx === 6 ? '#047857' : '#153587';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 18px ${FONT}`;
        ctx.fillText(
          toArabicDigits(st.stepNumber),
          x + cardW - 36,
          y + 42 + (1 - appear) * 14
        );

        // المسؤول
        ctx.textAlign = 'right';
        ctx.fillStyle = '#007cc3';
        ctx.font = `600 14px ${FONT}`;
        ctx.fillText(
          st.responsibleRole,
          x + cardW - 66,
          y + 41 + (1 - appear) * 14
        );

        // اسم المرحلة
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 19px ${FONT}`;
        ctx.fillText(st.shortTitle, x + cardW - 20, y + 92 + (1 - appear) * 14);

        // وصف قصير على سطرين
        ctx.fillStyle = '#475569';
        ctx.font = `400 15px ${FONT}`;
        const words = st.description.split(' ');
        let line1 = '';
        let line2 = '';
        for (const w of words) {
          if ((line1 + ' ' + w).length <= 34) {
            line1 = line1 ? `${line1} ${w}` : w;
          } else if ((line2 + ' ' + w).length <= 36) {
            line2 = line2 ? `${line2} ${w}` : w;
          }
        }
        ctx.fillText(line1, x + cardW - 20, y + 128 + (1 - appear) * 14);
        if (line2) {
          ctx.fillText(line2, x + cardW - 20, y + 154 + (1 - appear) * 14);
        }

        ctx.restore();
      });

      ctx.restore();
      return sc.label;
    }

    if (sceneIdx === 3) {
      // المشهد ٤: لوحة التحكم والمؤشرات الحية
      const alpha = drawFrameBase(sceneIdx, 'لوحة التحكم والتحليلات الحية', p, globalP);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';

      ctx.fillStyle = '#161922';
      ctx.font = `700 34px ${FONT}`;
      ctx.fillText('رؤية إدارية لحظية للطلبات والاستهلاك والمخزون', W - 56, 145);

      const kpis = [
        {
          label: 'إجمالي طلبات العمليات',
          val: `${toArabicDigits(totalOrders)} طلب`,
          sub: `${toArabicDigits(activeOrders)} نشط · ${toArabicDigits(completedOrders)} مكتمل`,
          color: '#153587',
        },
        {
          label: 'قيمة المستهلك الفعلي',
          val: formatArabicCurrency(consumedValue),
          sub: `إجمالي ${toArabicDigits(consumedPieces)} قطعة مستهلكة`,
          color: '#007cc3',
        },
        {
          label: 'منتجات كتالوج المصنع',
          val: `${toArabicDigits(metrics.catalog.length)} صنف`,
          sub: 'كسور · عمود فقري · مثبتات · آلات',
          color: '#0f172a',
        },
        {
          label: 'المستشفيات المتعاقدة',
          val: `${toArabicDigits(metrics.hospitals.length)} مستشفيات`,
          sub: 'متابعة مباشرة لمواعيد العمليات',
          color: '#047857',
        },
      ];

      const kw = 274;
      const kgap = 24;
      kpis.forEach((k, i) => {
        const kx = W - 56 - kw - i * (kw + kgap);
        drawRoundedRect(ctx, kx, 178, kw, 118, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.stroke();

        ctx.fillStyle = '#64748b';
        ctx.font = `500 15px ${FONT}`;
        ctx.fillText(k.label, kx + kw - 20, 212);
        ctx.fillStyle = k.color;
        ctx.font = `700 28px ${FONT}`;
        ctx.fillText(k.val, kx + kw - 20, 250);
        ctx.fillStyle = '#475569';
        ctx.font = `400 13px ${FONT}`;
        ctx.fillText(k.sub, kx + kw - 20, 278);
      });

      // رسم بياني متحرك لتوزيع المراحل
      drawRoundedRect(ctx, 56, 326, W - 112, 320, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText('توزيع الطلبات المباشر على المراحل السبع والإغلاق', W - 84, 368);

      const stageList = [
        ...WORKFLOW_STAGES.map((s) => ({
          label: `${toArabicDigits(s.stepNumber)}. ${s.shortTitle}`,
          count: metrics.orders.filter((o) => o.stage === s.id).length,
          done: false,
        })),
        { label: 'مكتمل بالمخزن', count: completedOrders, done: true },
      ];
      const maxC = Math.max(1, ...stageList.map((s) => s.count));
      const barAnim = easeOutCubic(p * 2);

      const areaW = W - 176;
      const barSlot = areaW / stageList.length;
      stageList.forEach((b, idx) => {
        const bx = W - 88 - (idx + 1) * barSlot + 14;
        const bw = barSlot - 28;
        const maxH = 165;
        const h = (b.count === 0 ? 12 : Math.max(28, (b.count / maxC) * maxH)) * barAnim;
        const by = 580 - h;

        drawRoundedRect(ctx, bx, by, bw, h, 6);
        ctx.fillStyle =
          b.count === 0 ? '#e2e8f0' : b.done ? '#059669' : '#153587';
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.fillStyle = b.count === 0 ? '#94a3b8' : '#0f172a';
        ctx.font = `700 18px ${FONT}`;
        ctx.fillText(toArabicDigits(b.count), bx + bw / 2, by - 10);

        ctx.fillStyle = '#475569';
        ctx.font = `600 13px ${FONT}`;
        ctx.fillText(b.label, bx + bw / 2, 610);
      });

      ctx.restore();
      return sc.label;
    }

    if (sceneIdx === 4) {
      // المشهد ٥: المخزن + الصلاحيات وقواعد التشغيل
      const alpha = drawFrameBase(sceneIdx, 'المخزن والحوكمة والصلاحيات', p, globalP);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';

      ctx.fillStyle = '#161922';
      ctx.font = `700 34px ${FONT}`;
      ctx.fillText('ربط مخزني لحظي + نظام صلاحيات وقواعد تشغيل صارمة', W - 56, 145);

      // بطاقة المخزن (يمين)
      drawRoundedRect(ctx, W - 56 - 565, 190, 565, 455, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.stroke();

      ctx.fillStyle = '#153587';
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText('كتالوج مخزن سمارت تك سوليوشن', W - 84, 236);
      ctx.fillStyle = '#64748b';
      ctx.font = `400 15px ${FONT}`;
      ctx.fillText(
        'خصم تلقائي عند تجهيز الصندوق وإعادة تلقائية لباقي القطع المرتجعة',
        W - 84,
        266
      );

      const catRows = [
        { name: 'شرائح الحوادث والكسور المقفولة', count: catCounts.plate },
        { name: 'المسامير القشرية والمقفولة ومسامير شانز', count: catCounts.screw },
        { name: 'نظام العمود الفقري تيتانيوم', count: catCounts.spine },
        { name: 'المثبتات الخارجية وحلقات إليزاروف', count: catCounts.fixator },
        { name: 'أطقم الآلات الجراحية المعارة للعمليات', count: catCounts.instrument },
      ];
      catRows.forEach((cr, i) => {
        const ry = 310 + i * 62;
        ctx.fillStyle = '#0f172a';
        ctx.font = `600 16px ${FONT}`;
        ctx.textAlign = 'right';
        ctx.fillText(cr.name, W - 84, ry);

        ctx.fillStyle = '#007cc3';
        ctx.font = `700 16px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(`${toArabicDigits(cr.count)} صنف`, W - 56 - 565 + 28, ry);

        // خط شريطي
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(W - 56 - 565 + 28, ry + 12, 509, 8);
        const pct = Math.min(1, cr.count / Math.max(1, metrics.catalog.length));
        ctx.fillStyle = '#153587';
        const bw = 509 * Math.max(0.12, pct) * easeOutCubic(p * 2.5);
        ctx.fillRect(W - 84 - bw, ry + 12, bw, 8);
      });

      // بطاقة الصلاحيات والقواعد (يسار)
      drawRoundedRect(ctx, 56, 190, 565, 455, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillStyle = '#153587';
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText('الأدوار والصلاحيات وقواعد التشغيل', 56 + 565 - 28, 236);
      ctx.fillStyle = '#64748b';
      ctx.font = `400 15px ${FONT}`;
      ctx.fillText(
        `${toArabicDigits(metrics.roles.length)} أدوار تشغيلية · ${toArabicDigits(enabledRulesCount)} قواعد إلزامية مفعلة الآن`,
        56 + 565 - 28,
        266
      );

      const ruleBullets = [
        'فصل تام للصلاحيات بين المراجع، أمين المخزن، مندوب التوصيل، والمندوب الفني',
        'إلزام تسجيل رقم التشغيلة لكل شريحة ومسمار قبل الخروج من المخزن',
        'منع إتمام التسليم أو المستهلك بدون رفع المستند الموثق والشهادة الإدارية',
        'تصدير فوري لكشوفات العمليات (إكسل) ونسخ احتياطي كامل للبيانات',
      ];
      ruleBullets.forEach((txt, idx) => {
        const ry = 324 + idx * 74;
        drawRoundedRect(ctx, 84, ry - 28, 509, 58, 8);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.stroke();

        ctx.fillStyle = '#047857';
        ctx.font = `700 18px ${FONT}`;
        ctx.fillText('✓', 56 + 565 - 42, ry + 6);
        ctx.fillStyle = '#1e293b';
        ctx.font = `500 15px ${FONT}`;
        ctx.fillText(txt, 56 + 565 - 70, ry + 6);
      });

      ctx.restore();
      return sc.label;
    }

    // المشهد ٦: الخاتمة
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#153587');
    grad.addColorStop(1, '#0c1f52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const anim = easeOutCubic(p * 2.2);
    ctx.save();
    ctx.globalAlpha = anim;

    drawRoundedRect(ctx, (W - 310) / 2, 130, 310, 102, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    if (logoImg) {
      const lh = 64;
      const lw = (logoImg.width / logoImg.height) * lh;
      ctx.drawImage(logoImg, (W - lw) / 2, 130 + (102 - lh) / 2, lw, lh);
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 44px ${FONT}`;
    ctx.fillText('منظومة جاهزة للتشغيل الفوري في مصنعكم', W / 2, 325);

    ctx.fillStyle = '#bae6fd';
    ctx.font = `400 23px ${FONT}`;
    ctx.fillText(
      'تحكم كامل في المراحل السبعة · دقة ١٠٠٪ في رصيد الشرائح والمسامير · تقارير فورية للإدارة',
      W / 2,
      382
    );

    drawRoundedRect(ctx, (W - 440) / 2, 445, 440, 74, 12);
    ctx.fillStyle = '#0095eb';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('سمارت تك سوليوشن — الجودة التي تثق بها', W / 2, 490);

    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, H - 6, W, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(W - W * globalP, H - 6, W * globalP, 6);
    return sc.label;
  };

  // بدء التسجيل الفعلي من الـ Canvas
  const { mimeType, extension } = pickSupportedMimeType();
  const stream = canvas.captureStream(30);
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 })
    : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const stoppedPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
    };
    recorder.onerror = () => {
      reject(new Error('حدث خطأ أثناء تسجيل ملف الفيديو.'));
    };
  });

  recorder.start(250);

  const startMs = performance.now();
  await new Promise<void>((resolve, reject) => {
    const tick = (nowMs: number) => {
      if (signal?.aborted) {
        recorder.stop();
        reject(new Error('تم إلغاء إنشاء الفيديو.'));
        return;
      }
      const elapsedSec = (nowMs - startMs) / 1000;
      const label = renderAtTime(Math.min(elapsedSec, totalDurationSec));
      const pct = Math.min(99, Math.round((elapsedSec / totalDurationSec) * 100));
      onProgress(pct, label);

      if (elapsedSec >= totalDurationSec) {
        renderAtTime(totalDurationSec);
        onProgress(100, 'اكتمل تجهيز الفيديو');
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  recorder.stop();
  stream.getTracks().forEach((t) => t.stop());

  const blob = await stoppedPromise;
  const url = URL.createObjectURL(blob);
  return {
    blob,
    url,
    mimeType: mimeType || 'video/webm',
    extension,
    durationSec: Math.round(totalDurationSec),
  };
}
