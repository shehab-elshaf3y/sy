import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { NavPage } from '../types/factory';
import { toArabicDigits } from '../utils/arabicFormat';

export interface DemoTourStep {
  id: number;
  page: NavPage;
  openSampleOrder?: boolean;
  title: string;
  caption: string;
}

export const DEMO_TOUR_STEPS: DemoTourStep[] = [
  {
    id: 1,
    page: 'dashboard',
    title: 'لوحة التحكم والإحصائيات الحية',
    caption:
      'نبدأ من لوحة الإدارة: متابعة فورية لإجمالي العمليات، قيمة المستهلك، القطع خارج المخزن، وتوزيع الطلبات على المراحل السبع.',
  },
  {
    id: 2,
    page: 'orders',
    title: 'خط سير مراحل الطلبات السبعة',
    caption:
      'هنا تظهر جميع طلبات العمليات مصنفة حسب مرحلتها الحالية مع إمكانية البحث السريع والتصفية للحالات الطارئة.',
  },
  {
    id: 3,
    page: 'orders',
    openSampleOrder: true,
    title: 'تنفيذ طلب عملي وتوثيق المستندات',
    caption:
      'عند فتح أي طلب يظهر شريط التقدم السباعي مع خطوات التجهيز، رفع إثبات التسليم، الشهادة الإدارية، وحساب المرتجع تلقائياً.',
  },
  {
    id: 4,
    page: 'inventory',
    title: 'مخزن منتجات سمارت تك سوليوشن',
    caption:
      'كتالوج المصنع الفعلي للكسور والعمود الفقري والمثبتات وإليزاروف — يتحدث الرصيد لحظياً عند التجهيز وعند إرجاع باقي البضاعة.',
  },
  {
    id: 5,
    page: 'hospitals',
    title: 'المستشفيات وفريق العمل والمناديب',
    caption:
      'إدارة المستشفيات المتعاقدة وتوزيع فريق المراجعين وأمناء المخزن ومندوبي التوصيل والمناديب الفنيين.',
  },
  {
    id: 6,
    page: 'permissions',
    title: 'الصلاحيات والأدوار وقواعد التشغيل',
    caption:
      'تحكم كامل في صلاحيات كل دور وظيفي وقواعد الإلزام مثل رقم التشغيلة ورفع إثبات التسليم والشهادة الإدارية.',
  },
  {
    id: 7,
    page: 'reports',
    title: 'التقارير والتصدير والنسخ الاحتياطي',
    caption:
      'تقارير استهلاك تفصيلية لكل مستشفى ولكل مندوب فني مع تصدير فوري لملف إكسل وحفظ نسخة احتياطية كاملة.',
  },
];

interface LiveDemoTourBarProps {
  isActive: boolean;
  stepIndex: number;
  onChangeStep: (nextIndex: number) => void;
  onExit: () => void;
}

export function LiveDemoTourBar({
  isActive,
  stepIndex,
  onChangeStep,
  onExit,
}: LiveDemoTourBarProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  const currentStep = DEMO_TOUR_STEPS[stepIndex] || DEMO_TOUR_STEPS[0];
  const totalSteps = DEMO_TOUR_STEPS.length;
  const progressPct = Math.round(((stepIndex + 1) / totalSteps) * 100);

  // التشغيل التلقائي للمشاهد
  useEffect(() => {
    if (!isActive || !isPlaying) return;
    const timer = window.setInterval(() => {
      if (stepIndex >= totalSteps - 1) {
        setIsPlaying(false);
        return;
      }
      onChangeStep(stepIndex + 1);
    }, 8500);
    return () => window.clearInterval(timer);
  }, [isActive, isPlaying, stepIndex, totalSteps, onChangeStep]);

  // القراءة الصوتية العربية الاختيارية
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!isActive || !voiceEnabled) return;

    const utterance = new SpeechSynthesisUtterance(
      `${currentStep.title}. ${currentStep.caption}`
    );
    utterance.lang = 'ar-EG';
    utterance.rate = 0.96;
    const voices = window.speechSynthesis.getVoices();
    const arabicVoice = voices.find((v) => v.lang.startsWith('ar'));
    if (arabicVoice) {
      utterance.voice = arabicVoice;
    }
    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [isActive, voiceEnabled, currentStep]);

  useEffect(() => {
    if (!isActive) {
      setIsPlaying(true);
    }
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div
      role="region"
      aria-label="شريط الجولة التفاعلية للعرض"
      className="fixed bottom-4 inset-x-4 lg:inset-x-auto lg:start-72 lg:end-6 z-[60] bg-white border border-slate-300 rounded-xl shadow-lg overflow-hidden no-print"
    >
      {/* شريط التقدم العلوي */}
      <div className="h-1 bg-slate-100 w-full">
        <div
          className="h-full bg-[#007cc3] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] text-[#007cc3] font-semibold">
            <span className="tabular-nums">
              الجولة التفاعلية الحية · المشهد {toArabicDigits(stepIndex + 1)} من{' '}
              {toArabicDigits(totalSteps)}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-[#153587] font-bold truncate">
              {currentStep.title}
            </span>
          </div>
          <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
            {currentStep.caption}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onChangeStep(Math.max(0, stepIndex - 1))}
            disabled={stepIndex === 0}
            aria-label="المشهد السابق"
            className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-35 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#153587] hover:bg-[#102a6b] rounded-lg cursor-pointer whitespace-nowrap"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>إيقاف مؤقت</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>تشغيل</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeStep(Math.min(totalSteps - 1, stepIndex + 1))}
            disabled={stepIndex === totalSteps - 1}
            aria-label="المشهد التالي"
            className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            title={voiceEnabled ? 'إيقاف القراءة الصوتية' : 'تفعيل القراءة الصوتية بالعربية'}
            aria-label="تبديل القراءة الصوتية"
            className={`p-2 rounded-lg cursor-pointer ${
              voiceEnabled
                ? 'bg-[#007cc3]/15 text-[#153587]'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {voiceEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
              }
              onExit();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>إنهاء</span>
          </button>
        </div>
      </div>
    </div>
  );
}
