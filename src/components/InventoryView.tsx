import { useMemo, useState } from 'react';
import { Lock, Package, Plus, Search, X } from 'lucide-react';
import type {
  CatalogItem,
  ProductCategory,
  SurgeryOrder,
} from '../types/factory';
import { PRODUCT_CATEGORY_LABELS } from '../types/factory';
import type { CreateCatalogPayload } from '../store/useFactoryStore';
import { formatArabicCurrency, toArabicDigits } from '../utils/arabicFormat';

interface InventoryViewProps {
  catalog: CatalogItem[];
  orders: SurgeryOrder[];
  canManageInventory: boolean;
  lowStockThreshold: number;
  onAddItem: (payload: CreateCatalogPayload) => void;
  onUpdateStock: (catalogId: string, newStock: number) => void;
}

export function InventoryView({
  catalog,
  orders,
  canManageInventory,
  lowStockThreshold,
  onAddItem,
  onUpdateStock,
}: InventoryViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('plate');
  const [spec, setSpec] = useState('');
  const [availableStock, setAvailableStock] = useState(10);
  const [unitPrice, setUnitPrice] = useState(0);
  const [formError, setFormError] = useState('');

  // حساب القطع الموجودة حالياً خارج المخزن لدى المستشفيات والمستهلك الإجمالي
  const usageStats = useMemo(() => {
    const outMap = new Map<string, number>();
    const consumedMap = new Map<string, number>();

    for (const order of orders) {
      const isOutAtHospital =
        order.stockDeducted && !order.returnRestocked && order.stage !== 'completed';
      for (const item of order.items) {
        if (!item.catalogId) continue;
        if (isOutAtHospital) {
          outMap.set(
            item.catalogId,
            (outMap.get(item.catalogId) || 0) + item.requestedQty
          );
        }
        if (item.consumedQty > 0) {
          consumedMap.set(
            item.catalogId,
            (consumedMap.get(item.catalogId) || 0) + item.consumedQty
          );
        }
      }
    }
    return { outMap, consumedMap };
  }, [orders]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.code} ${item.name} ${item.spec}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalog, categoryFilter, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      setFormError('يرجى إدخال كود الصنف واسم الشريحة أو المسمار.');
      return;
    }
    onAddItem({
      code,
      name,
      category,
      spec,
      availableStock,
      unitPrice,
    });
    setCode('');
    setName('');
    setSpec('');
    setAvailableStock(10);
    setUnitPrice(0);
    setFormError('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#161922]">
            مخزن منتجات سمارت تك سوليوشن
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            كتالوج الحوادث والكسور، العمود الفقري، والمثبتات الخارجية وإليزاروف — يتحدث الرصيد تلقائياً عند التجهيز والمرتجع
          </p>
        </div>
        {canManageInventory ? (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة منتج جديد</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 whitespace-nowrap">
            <Lock className="w-3.5 h-3.5 text-amber-700" />
            <span>وضع العرض فقط — التعديل يتطلب صلاحية إدارة المخزن</span>
          </span>
        )}
      </div>

      {/* شريط التصفية */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'plate', label: 'شرائح الكسور' },
              { id: 'screw', label: 'المسامير وشانز' },
              { id: 'spine', label: 'العمود الفقري' },
              { id: 'fixator', label: 'المثبتات الخارجية وإليزاروف' },
              { id: 'instrument', label: 'أطقم الآلات' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === tab.id
                  ? 'bg-white text-[#153587] shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بكود الصنف أو الاسم أو المقاس..."
            className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#153587]"
          />
        </div>
      </div>

      {/* جدول المخزون */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredCatalog.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-900">لا توجد أصناف مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4 text-start font-medium whitespace-nowrap">الكود</th>
                  <th className="py-2.5 px-4 text-start font-medium">اسم الصنف والمواصفات</th>
                  <th className="py-2.5 px-4 text-start font-medium whitespace-nowrap">الفئة</th>
                  <th className="py-2.5 px-4 text-end font-medium whitespace-nowrap">سعر الوحدة</th>
                  <th className="py-2.5 px-4 text-center font-medium whitespace-nowrap">المتاح بالمخزن</th>
                  <th className="py-2.5 px-4 text-center font-medium whitespace-nowrap">خارج المخزن الآن</th>
                  <th className="py-2.5 px-4 text-center font-medium whitespace-nowrap">إجمالي المستهلك</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCatalog.map((item) => {
                  const outCount = usageStats.outMap.get(item.id) || 0;
                  const consumedCount = usageStats.consumedMap.get(item.id) || 0;
                  const lowStock = item.availableStock <= lowStockThreshold;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-xs font-semibold text-slate-800 whitespace-nowrap">
                        {item.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-xs font-semibold text-slate-900">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{item.spec}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {PRODUCT_CATEGORY_LABELS[item.category]}
                      </td>
                      <td className="py-3 px-4 text-xs text-end tabular-nums text-slate-700 whitespace-nowrap">
                        {item.unitPrice > 0
                          ? formatArabicCurrency(item.unitPrice)
                          : 'إعارة للعملية'}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {canManageInventory && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateStock(item.id, item.availableStock - 1)
                              }
                              aria-label="إنقاص الرصيد"
                              className="w-6 h-6 text-xs bg-slate-100 hover:bg-slate-200 rounded text-slate-700 cursor-pointer"
                            >
                              -
                            </button>
                          )}
                          <span
                            className={`w-10 text-center text-xs font-bold tabular-nums ${
                              lowStock ? 'text-red-700' : 'text-slate-900'
                            }`}
                          >
                            {toArabicDigits(item.availableStock)}
                          </span>
                          {canManageInventory && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateStock(item.id, item.availableStock + 1)
                              }
                              aria-label="زيادة الرصيد"
                              className="w-6 h-6 text-xs bg-slate-100 hover:bg-slate-200 rounded text-slate-700 cursor-pointer"
                            >
                              +
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-center tabular-nums text-amber-700 font-medium">
                        {toArabicDigits(outCount)}
                      </td>
                      <td className="py-3 px-4 text-xs text-center tabular-nums text-[#153587] font-semibold">
                        {toArabicDigits(consumedCount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* نافذة إضافة صنف جديد */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div
            className="fixed inset-0"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                إضافة صنف جديد لمخزن المصنع
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="إغلاق"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    كود الصنف *
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="مثال: ش-١١٥"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    الفئة
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  >
                    {(Object.keys(PRODUCT_CATEGORY_LABELS) as ProductCategory[]).map(
                      (k) => (
                        <option key={k} value={k}>
                          {PRODUCT_CATEGORY_LABELS[k]}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    اسم الصنف *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: شريحة عضد مقفولة تيتانيوم"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    المقاس والمواصفات الفنية
                  </label>
                  <input
                    type="text"
                    value={spec}
                    onChange={(e) => setSpec(e.target.value)}
                    placeholder="مثال: ٧ ثقوب — يمين — تيتانيوم طبي"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    الرصيد الابتدائي بالمخزن
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={availableStock}
                    onChange={(e) => setAvailableStock(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-[#153587]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    سعر الوحدة عند الاستهلاك (ج.م)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-[#153587]"
                  />
                </div>
              </div>

              {formError && (
                <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {formError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer"
                >
                  حفظ الصنف بالمخزن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
