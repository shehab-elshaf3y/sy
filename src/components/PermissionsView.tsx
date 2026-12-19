import { useState } from 'react';
import {
  Lock,
  Plus,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  PermissionKey,
  RoleDefinition,
  SystemUser,
  WorkflowRules,
} from '../types/factory';
import { PERMISSION_LIST } from '../types/factory';
import { toArabicDigits } from '../utils/arabicFormat';

interface PermissionsViewProps {
  roles: RoleDefinition[];
  workflowRules: WorkflowRules;
  systemUsers: SystemUser[];
  activeRole: RoleDefinition;
  canManagePermissions: boolean;
  onSelectActiveRole: (roleId: string) => void;
  onTogglePermission: (roleId: string, perm: PermissionKey) => void;
  onCreateRole: (
    name: string,
    description: string,
    permissions: PermissionKey[]
  ) => void;
  onDeleteRole: (roleId: string) => void;
  onUpdateRules: (updates: Partial<WorkflowRules>) => void;
  onAddUser: (name: string, department: string, roleId: string) => void;
  onUpdateUserRole: (userId: string, roleId: string) => void;
  onToggleUserActive: (userId: string) => void;
  onDeleteUser: (userId: string) => void;
  onResetDefaults: () => void;
}

type PermissionsTab = 'matrix' | 'rules' | 'users';

export function PermissionsView({
  roles,
  workflowRules,
  systemUsers,
  activeRole,
  canManagePermissions,
  onSelectActiveRole,
  onTogglePermission,
  onCreateRole,
  onDeleteRole,
  onUpdateRules,
  onAddUser,
  onUpdateUserRole,
  onToggleUserActive,
  onDeleteUser,
  onResetDefaults,
}: PermissionsViewProps) {
  const [activeTab, setActiveTab] = useState<PermissionsTab>('matrix');
  const [roleModalOpen, setRoleModalOpen] = useState(false);

  // حقول إضافة دور مخصص
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRolePerms, setNewRolePerms] = useState<PermissionKey[]>([
    'create_order',
    'review_order',
  ]);
  const [roleError, setRoleError] = useState('');

  // حقول إضافة مستخدم
  const [newUserName, setNewUserName] = useState('');
  const [newUserDept, setNewUserDept] = useState('');
  const [newUserRoleId, setNewUserRoleId] = useState(roles[1]?.id || 'admin');

  const stagePermissions = PERMISSION_LIST.filter((p) => p.group === 'stages');
  const managementPermissions = PERMISSION_LIST.filter(
    (p) => p.group === 'management'
  );

  const handleSaveNewRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) {
      setRoleError('يرجى كتابة اسم الدور الوظيفي.');
      return;
    }
    onCreateRole(newRoleName, newRoleDesc, newRolePerms);
    setNewRoleName('');
    setNewRoleDesc('');
    setNewRolePerms(['create_order', 'review_order']);
    setRoleError('');
    setRoleModalOpen(false);
  };

  const handleSaveNewUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) return;
    onAddUser(newUserName, newUserDept, newUserRoleId);
    setNewUserName('');
    setNewUserDept('');
  };

  const ruleSwitches: {
    key: keyof Omit<WorkflowRules, 'lowStockAlertThreshold'>;
    title: string;
    description: string;
    stageLabel: string;
  }[] = [
    {
      key: 'requireLotNumbers',
      title: 'إلزام إدخال رقم التشغيلة لكل صنف عند تجهيز المخزن',
      description:
        'يمنع أمين المخزن من إتمام التجهيز ما لم يتم تسجيل رقم التشغيلة لكل شريحة ومسمار لتتبع الجودة الطبية.',
      stageLabel: 'المرحلة ٣ · تجهيز المخزن',
    },
    {
      key: 'requireDeliveryProofFile',
      title: 'إلزام رفع صورة أو ملف إثبات التسليم للمستشفى',
      description:
        'يشترط إرفاق صورة إذن الاستلام الموقع من المستشفى قبل إغلاق مرحلة التوصيل وانتقال الطلب للتعقيم.',
      stageLabel: 'المرحلة ٤ · التسليم للمستشفى',
    },
    {
      key: 'requireConsumptionCertFile',
      title: 'إلزام رفع الشهادة الإدارية الموقعة لتسجيل المستهلك',
      description:
        'يمنع المندوب الفني من اعتماد كميات المستهلك على النظام بدون رفع صورة الشهادة الإدارية المعتمدة.',
      stageLabel: 'المرحلة ٦ · شهادة الاستهلاك',
    },
    {
      key: 'requireAllReturnVerification',
      title: 'إلزام مطابقة كل صنف مرتجع قبل إغلاق الطلب',
      description:
        'يتطلب التأشير اليدوي من أمين المخزن على استلام ومطابقة كل شريحة ومسمار وطقم آلات مرتجع.',
      stageLabel: 'المرحلة ٧ · إرجاع البضاعة للمخزن',
    },
    {
      key: 'autoSyncInventory',
      title: 'تحديث أرصدة المخزن تلقائياً مع حركة الطلبات',
      description:
        'خصم الكميات المرسلة تلقائياً عند التجهيز بالمخزن، وإعادة إضافة الكميات المرتجعة تلقائياً عند الإغلاق.',
      stageLabel: 'مخزن الشرائح والمسامير',
    },
  ];

  return (
    <div className="space-y-6">
      {/* الترويسة */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#161922]">
            الصلاحيات والأدوار وقواعد التشغيل
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            تحديد صلاحيات كل دور وظيفي عبر المراحل السبعة وضبط قواعد الرقابة والجودة داخل المنظومة
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManagePermissions && (
            <>
              <button
                type="button"
                onClick={onResetDefaults}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة الإعدادات الافتراضية</span>
              </button>
              <button
                type="button"
                onClick={() => setRoleModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة دور وظيفي</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* شريط اختبار ومعاينة الدور النشط حالياً */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#007cc3] shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-semibold text-[#161922]">
              الدور النشط حالياً للمعاينة والتشغيل:{' '}
              <span className="text-[#153587]">{activeRole.name}</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              يمكنك التبديل بين الأدوار لاختبار تقييد المراحل والأزرار فعلياً في كامل التطبيق (يملك هذا الدور{' '}
              <strong className="text-slate-800 tabular-nums">
                {toArabicDigits(activeRole.permissions.length)}
              </strong>{' '}
              صلاحية مفعّلة).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="active-role-switcher"
            className="text-xs font-medium text-slate-600 whitespace-nowrap"
          >
            التبديل إلى دور:
          </label>
          <select
            id="active-role-switcher"
            value={activeRole.id}
            onChange={(e) => onSelectActiveRole(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-[#153587] focus:outline-none focus:bg-white focus:border-[#153587] cursor-pointer"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      {!canManagePermissions && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              أنت تتصفح هذه الصفحة بصلاحية <strong>{activeRole.name}</strong> (وضع العرض فقط). للتحكم في تعديل الصلاحيات والقواعد بدّل الدور إلى «مدير النظام».
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectActiveRole('admin')}
            className="px-3 py-1.5 text-xs font-medium text-white bg-[#153587] rounded-md hover:bg-[#102a6b] whitespace-nowrap cursor-pointer"
          >
            العودة لمدير النظام
          </button>
        </div>
      )}

      {/* شريط التبويبات الثلاثة */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
        {(
          [
            {
              id: 'matrix',
              label: 'الأدوار ومصفوفة الصلاحيات',
              icon: Shield,
            },
            {
              id: 'rules',
              label: 'قواعد التشغيل والرقابة',
              icon: SlidersHorizontal,
            },
            {
              id: 'users',
              label: 'المستخدمون وتعيين الأدوار',
              icon: Users,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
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

      {/* التبويب ١: مصفوفة الأدوار والصلاحيات */}
      {activeTab === 'matrix' && (
        <div className="space-y-5">
          {/* جدول المصفوفة */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                مصفوفة توزيع الصلاحيات على الأدوار الوظيفية
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                فعّل أو عطّل أي صلاحية لكل دور وسيتم تطبيقها فوراً داخل مراحل الطلب والمخزن
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600">
                    <th className="py-3 px-4 text-start font-semibold min-w-[260px]">
                      الصلاحية / المرحلة
                    </th>
                    {roles.map((role) => (
                      <th
                        key={role.id}
                        className="py-3 px-3 text-center font-semibold min-w-[120px]"
                      >
                        <div className="text-[#161922]">{role.name}</div>
                        <div className="text-[11px] font-normal text-slate-400 mt-0.5 tabular-nums">
                          {toArabicDigits(role.permissions.length)} /{' '}
                          {toArabicDigits(PERMISSION_LIST.length)}
                        </div>
                        {!role.isSystem && canManagePermissions && (
                          <button
                            type="button"
                            onClick={() => onDeleteRole(role.id)}
                            className="mt-1 text-[10px] text-red-600 hover:text-red-800 cursor-pointer"
                          >
                            حذف الدور
                          </button>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {/* فاصل مجموعة مراحل الطلب */}
                  <tr className="bg-slate-50/50">
                    <td
                      colSpan={roles.length + 1}
                      className="py-2 px-4 text-[11px] font-bold text-[#153587]"
                    >
                      صلاحيات تنفيذ مراحل الطلب السبعة
                    </td>
                  </tr>
                  {stagePermissions.map((perm) => (
                    <tr key={perm.key} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {perm.label}
                      </td>
                      {roles.map((role) => {
                        const checked = role.permissions.includes(perm.key);
                        const disabled = !canManagePermissions;
                        return (
                          <td key={role.id} className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={disabled}
                              onChange={() => onTogglePermission(role.id, perm.key)}
                              aria-label={`${perm.label} — ${role.name}`}
                              className="w-4 h-4 accent-[#153587] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}

                  {/* فاصل مجموعة صلاحيات الإدارة */}
                  <tr className="bg-slate-50/50">
                    <td
                      colSpan={roles.length + 1}
                      className="py-2 px-4 text-[11px] font-bold text-[#153587]"
                    >
                      صلاحيات الإدارة والمخزن والتقارير
                    </td>
                  </tr>
                  {managementPermissions.map((perm) => (
                    <tr key={perm.key} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {perm.label}
                      </td>
                      {roles.map((role) => {
                        const checked = role.permissions.includes(perm.key);
                        const lockedAdmin =
                          role.id === 'admin' && perm.key === 'manage_permissions';
                        const disabled = !canManagePermissions || lockedAdmin;
                        return (
                          <td key={role.id} className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={disabled}
                              onChange={() => onTogglePermission(role.id, perm.key)}
                              aria-label={`${perm.label} — ${role.name}`}
                              className="w-4 h-4 accent-[#153587] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ملخص وصف الأدوار */}
          <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            <div className="px-5 py-3.5 bg-slate-50/70 text-xs font-semibold text-slate-700">
              توصيف الأدوار الوظيفية المسجلة ({toArabicDigits(roles.length)})
            </div>
            {roles.map((role) => (
              <div
                key={role.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {role.name}{' '}
                    <span className="text-[11px] font-normal text-slate-400">
                      · {role.isSystem ? 'دور أساسي' : 'دور مخصص'}
                    </span>
                  </div>
                  <div className="text-slate-500 mt-0.5">{role.description}</div>
                </div>
                <span className="text-slate-600 tabular-nums shrink-0">
                  {toArabicDigits(
                    systemUsers.filter((u) => u.roleId === role.id).length
                  )}{' '}
                  مستخدم معيّن
                </span>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* التبويب ٢: قواعد التشغيل والرقابة */}
      {activeTab === 'rules' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              قواعد التشغيل والتحقق الإلزامي عبر المراحل السبعة
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              تتحكم هذه القواعد في شروط الانتقال بين مراحل الطلب وحماية جودة التوثيق والرصيد
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {ruleSwitches.map((rule) => {
              const enabled = workflowRules[rule.key];
              return (
                <div
                  key={rule.key}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-900">
                        {rule.title}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#007cc3] font-medium">
                        {rule.stageLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {rule.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    disabled={!canManagePermissions}
                    onClick={() => onUpdateRules({ [rule.key]: !enabled })}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      enabled ? 'bg-[#153587]' : 'bg-slate-300'
                    }`}
                  >
                    <span className="sr-only">{rule.title}</span>
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                        enabled ? '-translate-x-6' : '-translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}

            {/* حد التنبيه للمخزن المنخفض */}
            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-900">
                  الحد الأدنى لتنبيه انخفاض رصيد المخزن
                </div>
                <p className="text-xs text-slate-500">
                  يظهر الصنف ضمن «أصناف تحتاج إعادة تزويد» في لوحة التحكم عندما يقل رصيده عن هذا العدد.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="number"
                  min={1}
                  max={200}
                  disabled={!canManagePermissions}
                  value={workflowRules.lowStockAlertThreshold}
                  onChange={(e) =>
                    onUpdateRules({
                      lowStockAlertThreshold: Math.max(
                        1,
                        Number(e.target.value) || 1
                      ),
                    })
                  }
                  className="w-20 px-3 py-1.5 text-xs font-semibold text-center bg-slate-50 border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:bg-white focus:border-[#153587] disabled:opacity-50"
                />
                <span className="text-xs text-slate-500">قطعة</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* التبويب ٣: المستخدمون وتعيين الأدوار */}
      {activeTab === 'users' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              حسابات مستخدمي المنظومة وتعيين الأدوار ({toArabicDigits(systemUsers.length)})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ربط كل موظف بدوره الوظيفي للتحكم في المراحل المسموح له بتنفيذها
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                  <th className="py-2.5 px-4 text-start font-medium">اسم الموظف</th>
                  <th className="py-2.5 px-4 text-start font-medium">القسم</th>
                  <th className="py-2.5 px-4 text-start font-medium">الدور الوظيفي</th>
                  <th className="py-2.5 px-4 text-start font-medium">الحالة</th>
                  <th className="py-2.5 px-4 text-end font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {systemUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {user.name}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{user.department}</td>
                    <td className="py-3 px-4">
                      <select
                        value={user.roleId}
                        disabled={!canManagePermissions}
                        onChange={(e) => onUpdateUserRole(user.id, e.target.value)}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-[#153587] disabled:opacity-50 cursor-pointer"
                      >
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={
                          user.active
                            ? 'text-emerald-700 font-medium'
                            : 'text-slate-400'
                        }
                      >
                        {user.active ? 'مفعّل' : 'موقوف'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-end whitespace-nowrap">
                      {canManagePermissions && (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleUserActive(user.id)}
                            className="text-xs font-medium text-[#007cc3] hover:text-[#153587] cursor-pointer"
                          >
                            {user.active ? 'إيقاف' : 'تفعيل'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteUser(user.id)}
                            aria-label="حذف المستخدم"
                            className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {canManagePermissions && (
            <form
              onSubmit={handleSaveNewUser}
              className="p-4 bg-slate-50/70 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            >
              <input
                type="text"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="اسم المستخدم الجديد *"
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              />
              <input
                type="text"
                value={newUserDept}
                onChange={(e) => setNewUserDept(e.target.value)}
                placeholder="القسم (مثال: المخزن / الدعم الفني)"
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              />
              <select
                value={newUserRoleId}
                onChange={(e) => setNewUserRoleId(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={!newUserName.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>إضافة مستخدم</span>
              </button>
            </form>
          )}
        </section>
      )}

      {/* نافذة إضافة دور وظيفي مخصص */}
      {roleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div
            className="fixed inset-0"
            onClick={() => setRoleModalOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-xl bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-base font-bold text-slate-900">
                إنشاء دور وظيفي مخصص جديد
              </h2>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                aria-label="إغلاق"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveNewRole}
              className="overflow-y-auto p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  اسم الدور *
                </label>
                <input
                  type="text"
                  value={newRoleName}
                  onChange={(e) => {
                    setNewRoleName(e.target.value);
                    setRoleError('');
                  }}
                  placeholder="مثال: مشرف وردية المخزن والتوصيل"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  وصف المسؤوليات
                </label>
                <input
                  type="text"
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="وصف مختصر للمهام المسموح بها لهذا الدور..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#153587]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-2">
                  الصلاحيات الممنوحة لهذا الدور
                </span>
                <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {PERMISSION_LIST.map((perm) => {
                    const checked = newRolePerms.includes(perm.key);
                    return (
                      <label
                        key={perm.key}
                        className="px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewRolePerms((prev) => [...prev, perm.key]);
                            } else {
                              setNewRolePerms((prev) =>
                                prev.filter((k) => k !== perm.key)
                              );
                            }
                          }}
                          className="w-4 h-4 accent-[#153587] cursor-pointer"
                        />
                        <span>{perm.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {roleError && (
                <div className="p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {roleError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRoleModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium text-white bg-[#153587] rounded-lg hover:bg-[#102a6b] cursor-pointer"
                >
                  حفظ الدور الوظيفي
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
