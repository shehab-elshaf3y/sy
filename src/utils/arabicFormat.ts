import type { OrderStage } from '../types/factory';

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
}

export function formatArabicCurrency(amount: number): string {
  const formatted = new Intl.NumberFormat('ar-EG', {
    maximumFractionDigits: 0,
  }).format(amount);
  return `${formatted} ج.م`;
}

export function formatArabicDate(dateStr: string): string {
  if (!dateStr) return '—';
  try {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  } catch {
    return toArabicDigits(dateStr);
  }
}

export function formatArabicDateTime(isoString: string): string {
  if (!isoString) return '—';
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('ar-EG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return toArabicDigits(isoString);
  }
}

export function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${toArabicDigits(mins)} دقيقة`;
  if (hours < 24) return `منذ ${toArabicDigits(hours)} ساعة`;
  if (days < 7) return `منذ ${toArabicDigits(days)} يوم`;
  return formatArabicDate(isoString);
}

export function getStageTextClass(stage: OrderStage): string {
  switch (stage) {
    case 'received':
      return 'text-[#153587] font-semibold';
    case 'reviewed':
      return 'text-[#007cc3] font-medium';
    case 'warehouse_prep':
      return 'text-amber-700 font-medium';
    case 'delivery':
      return 'text-sky-700 font-medium';
    case 'sterilization_surgery':
      return 'text-indigo-700 font-medium';
    case 'consumption_cert':
      return 'text-orange-700 font-medium';
    case 'warehouse_return':
      return 'text-rose-700 font-medium';
    case 'completed':
      return 'text-emerald-700 font-medium';
  }
}

export function readFileAsCompressedDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/')) {
      resolve(undefined);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 900;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => resolve(undefined);
      img.src = String(reader.result);
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}
