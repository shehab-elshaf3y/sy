import { useCallback, useState } from 'react';
import {
  BarChart3,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  Presentation,
  Shield,
  X,
} from 'lucide-react';
import { ClientPresentationView } from './components/ClientPresentationView';
import { FactoryDashboard } from './components/FactoryDashboard';
import { FactoryReportsView } from './components/FactoryReportsView';
import { HospitalsStaffView } from './components/HospitalsStaffView';
import { InventoryView } from './components/InventoryView';
import { DEMO_TOUR_STEPS, LiveDemoTourBar } from './components/LiveDemoTourBar';
import { NewOrderModal } from './components/NewOrderModal';
import { OrderExecutionPanel } from './components/OrderExecutionPanel';
import { OrdersPipelineView } from './components/OrdersPipelineView';
import { PermissionsView } from './components/PermissionsView';
import { useFactoryStore } from './store/useFactoryStore';
import type { NavPage, OrderStage } from './types/factory';
import { toArabicDigits } from './utils/arabicFormat';

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'لوحة التحكم والإحصائيات',
  orders: 'متابعة مراحل الطلبات',
  inventory: 'مخزن الشرائح والمسامير',
  hospitals: 'المستشفيات والمناديب',
  reports: 'التقارير والتصدير',
  permissions: 'الصلاحيات وقواعد التشغيل',
  presentation: 'العرض التقديمي والديمو للعميل',
};

export default function App() {
  const {
    orders,
    catalog,
    hospitals,
    staff,
    roles,
    workflowRules,
    systemUsers,
    activeRole,
    setActiveRoleId,
    hasPermission,
    toggleRolePermission,
    createCustomRole,
    deleteCustomRole,
    updateWorkflowRules,
    addSystemUser,
    updateUserRole,
    toggleUserActive,
    deleteSystemUser,
    resetPermissionsToDefault,
    createOrder,
    completeReviewStage,
    completeWarehousePrepStage,
    completeDeliveryStage,
    completeSterilizationSurgeryStage,
    completeConsumptionStage,
    completeReturnStage,
    deleteOrder,
    addCatalogItem,
    updateCatalogStock,
    addHospital,
    addStaffMember,
    exportExcelCsv,
    exportBackup,
    importBackup,
    resetDemoData,
    clearOrders,
  } = useFactoryStore();

  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [stageJumpFilter, setStageJumpFilter] = useState<'all' | OrderStage>('all');
  const [ordersViewKey, setOrdersViewKey] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [newOrderModalOpen, setNewOrderModalOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);

  const activeOrdersCount = orders.filter((o) => o.stage !== 'completed').length;
  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || null;

  const navigateTo = (page: NavPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const handleJumpToStage = (stage: 'all' | OrderStage) => {
    setStageJumpFilter(stage);
    setOrdersViewKey((k) => k + 1);
    setActivePage('orders');
    setMobileMenuOpen(false);
  };

  const applyTourStep = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(DEMO_TOUR_STEPS.length - 1, nextIndex));
      const step = DEMO_TOUR_STEPS[clamped];
      setTourStepIndex(clamped);
      setActivePage(step.page);
      setMobileMenuOpen(false);
      setNewOrderModalOpen(false);

      if (step.openSampleOrder) {
        const sampleOrder =
          orders.find(
            (o) =>
              o.stage === 'sterilization_surgery' ||
              o.stage === 'delivery' ||
              o.stage === 'warehouse_prep'
          ) || orders[0];
        setSelectedOrderId(sampleOrder ? sampleOrder.id : null);
      } else {
        setSelectedOrderId(null);
      }
    },
    [orders]
  );

  const handleStartLiveDemoTour = () => {
    setTourActive(true);
    applyTourStep(0);
  };

  const handleExitLiveDemoTour = () => {
    setTourActive(false);
    setSelectedOrderId(null);
    setActivePage('presentation');
  };

  const navItems: {
    id: NavPage;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { id: 'dashboard', label: 'لوحة التحكم والإحصائيات', icon: LayoutDashboard },
    {
      id: 'orders',
      label: 'متابعة مراحل الطلبات',
      icon: ClipboardList,
      count: activeOrdersCount,
    },
    {
      id: 'inventory',
      label: 'مخزن الشرائح والمسامير',
      icon: Package,
      count: catalog.length,
    },
    {
      id: 'hospitals',
      label: 'المستشفيات والمناديب',
      icon: Building2,
      count: hospitals.length,
    },
    { id: 'reports', label: 'التقارير والتصدير', icon: BarChart3 },
    {
      id: 'permissions',
      label: 'الصلاحيات والقواعد',
      icon: Shield,
      count: roles.length,
    },
    {
      id: 'presentation',
      label: 'العرض التقديمي والديمو',
      icon: Presentation,
    },
  ];

  const renderSidebar = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="flex items-center gap-2.5 cursor-pointer shrink-0 focus:outline-none"
          aria-label="العودة إلى لوحة التحكم"
        >
          <img
            src="/assets/brand/smarttech-logo-color.png"
            alt="شعار سمارت تك سوليوشن"
            referrerPolicy="no-referrer"
            className="h-9 w-auto object-contain"
          />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="إغلاق القائمة"
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="القائمة الرئيسية" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'orders') {
                  handleJumpToStage('all');
                } else {
                  navigateTo(item.id);
                }
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#153587]/8 text-[#153587] font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#161922]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#007cc3]' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span
                  className={`text-[11px] tabular-nums ${
                    isActive ? 'text-[#153587] font-bold' : 'text-slate-400'
                  }`}
                >
                  {toArabicDigits(item.count)}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-slate-200 bg-slate-50/70 text-[11px] text-slate-500">
        <div className="flex items-center justify-between gap-2">
          <div className="font-semibold text-[#153587] truncate">
            الدور: {activeRole.name}
          </div>
          <button
            type="button"
            onClick={() => navigateTo('permissions')}
            className="text-[#007cc3] hover:text-[#153587] font-medium shrink-0 cursor-pointer"
          >
            تبديل
          </button>
        </div>
        <div className="text-slate-500 mt-0.5">سمارت تك سوليوشن · منذ ٢٠٠٩</div>
        <div className="mt-1.5 pt-1.5 border-t border-slate-200/80 tabular-nums text-slate-600">
          {toArabicDigits(activeOrdersCount)} طلب نشط · {toArabicDigits(catalog.length)} منتج
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f2f3f5] text-[#161922] flex">
      {/* القائمة الجانبية لسطح المكتب */}
      <aside className="hidden lg:block w-64 bg-white border-e border-slate-200 shrink-0 sticky top-0 h-screen no-print">
        {renderSidebar()}
      </aside>

      {/* القائمة الجانبية للجوال */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white h-full border-e border-slate-200">
            {renderSidebar()}
          </aside>
        </div>
      )}

      {/* العمود الرئيسي */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* الشريط العلوي */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src="/assets/brand/smarttech-logo-color.png"
              alt="شعار سمارت تك سوليوشن"
              referrerPolicy="no-referrer"
              className="lg:hidden h-7 w-auto object-contain shrink-0"
            />
            <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0 whitespace-nowrap">
              <span className="hidden sm:inline font-medium text-[#153587]">
                سمارت تك سوليوشن
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#161922] truncate">
                {PAGE_TITLES[activePage]}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={!hasPermission('create_order')}
            title={
              hasPermission('create_order')
                ? undefined
                : `الدور النشط (${activeRole.name}) لا يملك صلاحية تسجيل طلب جديد`
            }
            onClick={() => setNewOrderModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل طلب جديد</span>
          </button>
        </header>

        {/* مساحة المحتوى */}
        <main
          className={`flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto print:p-0 print:max-w-none ${
            tourActive ? 'pb-28' : ''
          }`}
        >
          {activePage === 'dashboard' && (
            <FactoryDashboard
              orders={orders}
              catalog={catalog}
              hospitals={hospitals}
              staff={staff}
              lowStockThreshold={workflowRules.lowStockAlertThreshold}
              canCreateOrder={hasPermission('create_order')}
              onSelectOrder={(id) => setSelectedOrderId(id)}
              onOpenNewOrder={() => setNewOrderModalOpen(true)}
              onJumpToStage={handleJumpToStage}
              onNavigate={navigateTo}
            />
          )}

          {activePage === 'orders' && (
            <OrdersPipelineView
              key={ordersViewKey}
              orders={orders}
              initialStageFilter={stageJumpFilter}
              canCreateOrder={hasPermission('create_order')}
              onSelectOrder={(id) => setSelectedOrderId(id)}
              onOpenNewOrder={() => setNewOrderModalOpen(true)}
            />
          )}

          {activePage === 'inventory' && (
            <InventoryView
              catalog={catalog}
              orders={orders}
              canManageInventory={hasPermission('manage_inventory')}
              lowStockThreshold={workflowRules.lowStockAlertThreshold}
              onAddItem={addCatalogItem}
              onUpdateStock={updateCatalogStock}
            />
          )}

          {activePage === 'hospitals' && (
            <HospitalsStaffView
              hospitals={hospitals}
              staff={staff}
              orders={orders}
              canManage={hasPermission('manage_hospitals_staff')}
              onAddHospital={addHospital}
              onAddStaff={addStaffMember}
            />
          )}

          {activePage === 'reports' && (
            <FactoryReportsView
              orders={orders}
              hospitals={hospitals}
              staff={staff}
              canExport={hasPermission('export_reports')}
              onExportExcel={exportExcelCsv}
              onExportBackup={exportBackup}
              onImportBackup={importBackup}
              onResetDemo={resetDemoData}
              onClearOrders={clearOrders}
            />
          )}

          {activePage === 'permissions' && (
            <PermissionsView
              roles={roles}
              workflowRules={workflowRules}
              systemUsers={systemUsers}
              activeRole={activeRole}
              canManagePermissions={hasPermission('manage_permissions')}
              onSelectActiveRole={setActiveRoleId}
              onTogglePermission={toggleRolePermission}
              onCreateRole={createCustomRole}
              onDeleteRole={deleteCustomRole}
              onUpdateRules={updateWorkflowRules}
              onAddUser={addSystemUser}
              onUpdateUserRole={updateUserRole}
              onToggleUserActive={toggleUserActive}
              onDeleteUser={deleteSystemUser}
              onResetDefaults={resetPermissionsToDefault}
            />
          )}

          {activePage === 'presentation' && (
            <ClientPresentationView
              orders={orders}
              catalog={catalog}
              hospitals={hospitals}
              staff={staff}
              roles={roles}
              workflowRules={workflowRules}
              onStartLiveDemoTour={handleStartLiveDemoTour}
            />
          )}
        </main>
      </div>

      {/* لوحة تشغيل ومتابعة مراحل الطلب السبعة */}
      <OrderExecutionPanel
        order={selectedOrder}
        catalog={catalog}
        staff={staff}
        workflowRules={workflowRules}
        activeRoleName={activeRole.name}
        hasPermission={hasPermission}
        onClose={() => setSelectedOrderId(null)}
        onCompleteReview={completeReviewStage}
        onCompleteWarehousePrep={completeWarehousePrepStage}
        onCompleteDelivery={completeDeliveryStage}
        onCompleteSterilizationSurgery={completeSterilizationSurgeryStage}
        onCompleteConsumption={completeConsumptionStage}
        onCompleteReturn={completeReturnStage}
        onDeleteOrder={deleteOrder}
      />

      {/* نافذة المرحلة ١: استلام طلب جديد */}
      <NewOrderModal
        isOpen={newOrderModalOpen}
        hospitals={hospitals}
        reviewers={staff.reviewers}
        onClose={() => setNewOrderModalOpen(false)}
        onAddHospital={addHospital}
        onCreateOrder={(payload) => {
          createOrder(payload);
        }}
      />
      {/* شريط الجولة التفاعلية الحية */}
      <LiveDemoTourBar
        isActive={tourActive}
        stepIndex={tourStepIndex}
        onChangeStep={applyTourStep}
        onExit={handleExitLiveDemoTour}
      />
    </div>
  );
}
