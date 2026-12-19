import { useCallback, useEffect, useState } from 'react';
import {
  SEED_CATALOG,
  SEED_HOSPITALS,
  SEED_ORDERS,
  SEED_STAFF,
} from '../data/factorySeed';
import type {
  CatalogItem,
  Hospital,
  OrderItem,
  OrderUrgency,
  PermissionKey,
  ProductCategory,
  RoleDefinition,
  StaffDirectory,
  SurgeryOrder,
  SystemUser,
  UploadedDocument,
  WorkflowRules,
} from '../types/factory';
import {
  DEFAULT_ROLES,
  DEFAULT_SYSTEM_USERS,
  DEFAULT_WORKFLOW_RULES,
} from '../types/factory';
import { toArabicDigits } from '../utils/arabicFormat';

const KEYS = {
  orders: 'smarttech_v2_orders',
  catalog: 'smarttech_v2_catalog',
  hospitals: 'smarttech_v2_hospitals',
  staff: 'smarttech_v2_staff',
  roles: 'smarttech_v2_roles',
  rules: 'smarttech_v2_rules',
  users: 'smarttech_v2_users',
  activeRole: 'smarttech_v2_active_role',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function parseArabicOrLatinNumber(str: string): number {
  const normalized = str.replace(/[٠-٩]/g, (d) =>
    String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  );
  const digits = normalized.replace(/[^0-9]/g, '');
  return Number.parseInt(digits, 10) || 1000;
}

function nextOrderNumber(orders: SurgeryOrder[]): string {
  let max = 1006;
  for (const o of orders) {
    const n = parseArabicOrLatinNumber(o.orderNumber);
    if (n > max) max = n;
  }
  return `ط-${toArabicDigits(max + 1)}`;
}

export interface CreateOrderPayload {
  hospitalId: string;
  hospitalName: string;
  surgeonName: string;
  patientReference: string;
  surgeryType: string;
  surgeryDate: string;
  surgeryTime: string;
  urgency: OrderUrgency;
  rawRequestNotes: string;
  receivedBy: string;
  initialAttachment?: UploadedDocument;
}

export interface CreateCatalogPayload {
  code: string;
  name: string;
  category: ProductCategory;
  spec: string;
  availableStock: number;
  unitPrice: number;
}

export interface CreateHospitalPayload {
  name: string;
  city: string;
  phone: string;
  contactPerson: string;
}

export function useFactoryStore() {
  const [orders, setOrders] = useState<SurgeryOrder[]>(() =>
    loadJson<SurgeryOrder[]>(KEYS.orders, SEED_ORDERS)
  );
  const [catalog, setCatalog] = useState<CatalogItem[]>(() =>
    loadJson<CatalogItem[]>(KEYS.catalog, SEED_CATALOG)
  );
  const [hospitals, setHospitals] = useState<Hospital[]>(() =>
    loadJson<Hospital[]>(KEYS.hospitals, SEED_HOSPITALS)
  );
  const [staff, setStaff] = useState<StaffDirectory>(() =>
    loadJson<StaffDirectory>(KEYS.staff, SEED_STAFF)
  );
  const [roles, setRoles] = useState<RoleDefinition[]>(() =>
    loadJson<RoleDefinition[]>(KEYS.roles, DEFAULT_ROLES)
  );
  const [workflowRules, setWorkflowRules] = useState<WorkflowRules>(() =>
    loadJson<WorkflowRules>(KEYS.rules, DEFAULT_WORKFLOW_RULES)
  );
  const [systemUsers, setSystemUsers] = useState<SystemUser[]>(() =>
    loadJson<SystemUser[]>(KEYS.users, DEFAULT_SYSTEM_USERS)
  );
  const [activeRoleId, setActiveRoleId] = useState<string>(() =>
    loadJson<string>(KEYS.activeRole, 'admin')
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(KEYS.roles, JSON.stringify(roles));
    } catch {
      // تجاهل أخطاء مساحة التخزين
    }
  }, [roles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEYS.rules, JSON.stringify(workflowRules));
    } catch {
      // تجاهل أخطاء مساحة التخزين
    }
  }, [workflowRules]);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEYS.users, JSON.stringify(systemUsers));
    } catch {
      // تجاهل أخطاء مساحة التخزين
    }
  }, [systemUsers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEYS.activeRole, JSON.stringify(activeRoleId));
    } catch {
      // تجاهل أخطاء مساحة التخزين
    }
  }, [activeRoleId]);

  const activeRole =
    roles.find((r) => r.id === activeRoleId) || roles[0] || DEFAULT_ROLES[0];

  const hasPermission = useCallback(
    (perm: PermissionKey): boolean => {
      return activeRole.permissions.includes(perm);
    },
    [activeRole]
  );

  const toggleRolePermission = useCallback(
    (roleId: string, perm: PermissionKey) => {
      setRoles((prev) =>
        prev.map((role) => {
          if (role.id !== roleId) return role;
          // لا نسمح بإزالة صلاحية إدارة الصلاحيات عن مدير النظام حتى لا يُغلق النظام على نفسه
          if (role.id === 'admin' && perm === 'manage_permissions') return role;
          const exists = role.permissions.includes(perm);
          return {
            ...role,
            permissions: exists
              ? role.permissions.filter((p) => p !== perm)
              : [...role.permissions, perm],
          };
        })
      );
    },
    []
  );

  const createCustomRole = useCallback(
    (name: string, description: string, permissions: PermissionKey[]) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const newRole: RoleDefinition = {
        id: makeId('role'),
        name: trimmed,
        description: description.trim() || 'دور مخصص بصلاحيات محددة.',
        isSystem: false,
        permissions,
      };
      setRoles((prev) => [...prev, newRole]);
    },
    []
  );

  const deleteCustomRole = useCallback(
    (roleId: string) => {
      setRoles((prev) => prev.filter((r) => r.isSystem || r.id !== roleId));
      setSystemUsers((prev) =>
        prev.map((u) => (u.roleId === roleId ? { ...u, roleId: 'auditor' } : u))
      );
      if (activeRoleId === roleId) {
        setActiveRoleId('admin');
      }
    },
    [activeRoleId]
  );

  const updateWorkflowRules = useCallback((updates: Partial<WorkflowRules>) => {
    setWorkflowRules((prev) => ({ ...prev, ...updates }));
  }, []);

  const addSystemUser = useCallback(
    (name: string, department: string, roleId: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const user: SystemUser = {
        id: makeId('usr'),
        name: trimmed,
        department: department.trim() || 'التشغيل',
        roleId,
        active: true,
      };
      setSystemUsers((prev) => [user, ...prev]);
    },
    []
  );

  const updateUserRole = useCallback((userId: string, roleId: string) => {
    setSystemUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, roleId } : u))
    );
  }, []);

  const toggleUserActive = useCallback((userId: string) => {
    setSystemUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, active: !u.active } : u))
    );
  }, []);

  const deleteSystemUser = useCallback((userId: string) => {
    setSystemUsers((prev) => prev.filter((u) => u.id !== userId));
  }, []);

  const resetPermissionsToDefault = useCallback(() => {
    setRoles(DEFAULT_ROLES);
    setWorkflowRules(DEFAULT_WORKFLOW_RULES);
    setActiveRoleId('admin');
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEYS.orders, JSON.stringify(orders));
    } catch {
      // تجاهل أخطاء مساحة التخزين
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEYS.catalog, JSON.stringify(catalog));
    } catch {
      // تجاهل أخطاء مساحة التخزين
    }
  }, [catalog]);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEYS.hospitals, JSON.stringify(hospitals));
    } catch {
      // تجاهل أخطاء مساحة التخزين
    }
  }, [hospitals]);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEYS.staff, JSON.stringify(staff));
    } catch {
      // تجاهل أخطاء مساحة التخزين
    }
  }, [staff]);

  // المرحلة ١: استلام طلب جديد
  const createOrder = useCallback((payload: CreateOrderPayload): SurgeryOrder => {
    const now = new Date().toISOString();
    let createdOrder: SurgeryOrder | null = null;
    setOrders((prev) => {
      const orderNumber = nextOrderNumber(prev);
      const order: SurgeryOrder = {
        id: makeId('ord'),
        orderNumber,
        stage: 'received',
        urgency: payload.urgency,
        createdAt: now,
        updatedAt: now,
        hospitalId: payload.hospitalId,
        hospitalName: payload.hospitalName.trim(),
        surgeonName: payload.surgeonName.trim(),
        patientReference: payload.patientReference.trim(),
        surgeryType: payload.surgeryType,
        surgeryDate: payload.surgeryDate,
        surgeryTime: payload.surgeryTime,
        rawRequestNotes: payload.rawRequestNotes.trim(),
        receivedBy: payload.receivedBy,
        initialAttachment: payload.initialAttachment,
        items: [],
        logs: [
          {
            id: makeId('log'),
            timestamp: now,
            stage: 'received',
            actor: payload.receivedBy,
            message: `تم استلام طلب شرائح ومسامير رقم ${orderNumber} لصالح ${payload.hospitalName.trim()}.`,
          },
        ],
      };
      createdOrder = order;
      return [order, ...prev];
    });
    return createdOrder!;
  }, []);

  // المرحلة ٢: مراجعة الطلب وتحويله لبيانات واضحة وإرساله للمخزن
  const completeReviewStage = useCallback(
    (
      orderId: string,
      data: {
        reviewedBy: string;
        kitBoxCode: string;
        reviewNotes: string;
        items: OrderItem[];
      }
    ) => {
      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                stage: 'reviewed',
                reviewedBy: data.reviewedBy,
                reviewedAt: now,
                kitBoxCode: data.kitBoxCode.trim(),
                reviewNotes: data.reviewNotes.trim(),
                items: data.items,
                updatedAt: now,
                logs: [
                  ...o.logs,
                  {
                    id: makeId('log'),
                    timestamp: now,
                    stage: 'reviewed',
                    actor: data.reviewedBy,
                    message: `تمت مراجعة الطلب وتحويل البيانات إلى ${toArabicDigits(data.items.length)} بنود محددة وإرسالها للمخزن (${data.kitBoxCode.trim() || 'بدون رقم صندوق'}).`,
                  },
                ],
              }
            : o
        )
      );
    },
    []
  );

  // المرحلة ٣: تجهيز المخزن (وخصم الكميات المرسلة من المتاح بالمخزن)
  const completeWarehousePrepStage = useCallback(
    (
      orderId: string,
      data: {
        warehouseKeeper: string;
        warehouseNotes: string;
        items: OrderItem[];
      }
    ) => {
      const now = new Date().toISOString();
      let shouldDeduct = false;
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          shouldDeduct = !o.stockDeducted;
          return {
            ...o,
            stage: 'warehouse_prep',
            warehouseKeeper: data.warehouseKeeper,
            preparedAt: now,
            warehouseNotes: data.warehouseNotes.trim(),
            items: data.items,
            stockDeducted: true,
            updatedAt: now,
            logs: [
              ...o.logs,
              {
                id: makeId('log'),
                timestamp: now,
                stage: 'warehouse_prep',
                actor: data.warehouseKeeper,
                message: 'أتم المخزن تجهيز ومطابقة كافة الشرائح والمسامير والآلات وتسليمها لمندوب التوصيل.',
              },
            ],
          };
        })
      );

      if (shouldDeduct && workflowRules.autoSyncInventory) {
        setCatalog((prevCat) =>
          prevCat.map((catItem) => {
            const matched = data.items.find((i) => i.catalogId === catItem.id);
            if (!matched) return catItem;
            return {
              ...catItem,
              availableStock: Math.max(0, catItem.availableStock - matched.requestedQty),
            };
          })
        );
      }
    },
    [workflowRules.autoSyncInventory]
  );

  // المرحلة ٤: تسليم مندوب التوصيل للمستشفى ورفع ما يثبت التسليم
  const completeDeliveryStage = useCallback(
    (
      orderId: string,
      data: {
        deliveryRep: string;
        hospitalReceiverName: string;
        deliveryNotes: string;
        deliveryProof: UploadedDocument;
      }
    ) => {
      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                stage: 'delivery',
                deliveryRep: data.deliveryRep,
                deliveredAt: now,
                hospitalReceiverName: data.hospitalReceiverName.trim(),
                deliveryNotes: data.deliveryNotes.trim(),
                deliveryProof: data.deliveryProof,
                updatedAt: now,
                logs: [
                  ...o.logs,
                  {
                    id: makeId('log'),
                    timestamp: now,
                    stage: 'delivery',
                    actor: data.deliveryRep,
                    message: `تم تسليم الطلب للمستشفى (المستلم: ${data.hospitalReceiverName.trim()}) ورفع ما يثبت التسليم.`,
                  },
                ],
              }
            : o
        )
      );
    },
    []
  );

  // المرحلة ٥: استلام المستشفى والتعقيم وحضور المندوب الفني في العمليات
  const completeSterilizationSurgeryStage = useCallback(
    (
      orderId: string,
      data: {
        technicalRep: string;
        operatingRoomNumber: string;
        sterilizationCompleted: boolean;
        surgeryNotes: string;
      }
    ) => {
      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                stage: 'sterilization_surgery',
                technicalRep: data.technicalRep,
                operatingRoomNumber: data.operatingRoomNumber.trim(),
                sterilizationCompleted: data.sterilizationCompleted,
                sterilizationStartedAt: o.sterilizationStartedAt || now,
                surgeryCompletedAt: now,
                surgeryNotes: data.surgeryNotes.trim(),
                updatedAt: now,
                logs: [
                  ...o.logs,
                  {
                    id: makeId('log'),
                    timestamp: now,
                    stage: 'sterilization_surgery',
                    actor: data.technicalRep,
                    message: `تم تأكيد التعقيم وحضور المندوب الفني (${data.technicalRep}) داخل ${data.operatingRoomNumber.trim() || 'غرفة العمليات'}.`,
                  },
                ],
              }
            : o
        )
      );
    },
    []
  );

  // المرحلة ٦: رفع شهادة إدارية بالمستهلك وتسجيل المستهلك على النظام
  const completeConsumptionStage = useCallback(
    (
      orderId: string,
      data: {
        technicalRep: string;
        consumptionCertDoc: UploadedDocument;
        consumptionNotes: string;
        items: OrderItem[];
      }
    ) => {
      const now = new Date().toISOString();
      const totalConsumed = data.items.reduce((sum, item) => sum + item.consumedQty, 0);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                stage: 'consumption_cert',
                consumptionCertDoc: data.consumptionCertDoc,
                consumptionRecordedAt: now,
                consumptionNotes: data.consumptionNotes.trim(),
                items: data.items.map((item) => ({
                  ...item,
                  returnedQty: Math.max(0, item.requestedQty - item.consumedQty),
                })),
                updatedAt: now,
                logs: [
                  ...o.logs,
                  {
                    id: makeId('log'),
                    timestamp: now,
                    stage: 'consumption_cert',
                    actor: data.technicalRep,
                    message: `تم رفع الشهادة الإدارية وتسجيل المستهلك على النظام (إجمالي ${toArabicDigits(totalConsumed)} قطعة مستهلكة).`,
                  },
                ],
              }
            : o
        )
      );
    },
    []
  );

  // المرحلة ٧: استلام المندوب لباقي البضاعة وإرجاعها للمخزن (وإضافة المرتجع لرصيد المخزن)
  const completeReturnStage = useCallback(
    (
      orderId: string,
      data: {
        returnRep: string;
        returnReceivedBy: string;
        returnNotes: string;
        items: OrderItem[];
      }
    ) => {
      const now = new Date().toISOString();
      let shouldRestock = false;
      const totalReturned = data.items.reduce((sum, item) => sum + item.returnedQty, 0);

      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          shouldRestock = !o.returnRestocked;
          return {
            ...o,
            stage: 'completed',
            returnRep: data.returnRep,
            returnReceivedBy: data.returnReceivedBy,
            returnedAt: now,
            returnNotes: data.returnNotes.trim(),
            returnRestocked: true,
            items: data.items.map((item) => ({ ...item, returnVerified: true })),
            updatedAt: now,
            logs: [
              ...o.logs,
              {
                id: makeId('log'),
                timestamp: now,
                stage: 'warehouse_return',
                actor: data.returnRep,
                message: `استلم المندوب (${data.returnRep}) باقي البضاعة وسلمها للمخزن.`,
              },
              {
                id: makeId('log'),
                timestamp: now,
                stage: 'completed',
                actor: data.returnReceivedBy,
                message: `طابق أمين المخزن (${data.returnReceivedBy}) المرتجع (${toArabicDigits(totalReturned)} قطعة) وأعادها لرصيد المخزن وأغلق الطلب.`,
              },
            ],
          };
        })
      );

      if (shouldRestock && workflowRules.autoSyncInventory) {
        setCatalog((prevCat) =>
          prevCat.map((catItem) => {
            const matched = data.items.find((i) => i.catalogId === catItem.id);
            if (!matched) return catItem;
            return {
              ...catItem,
              availableStock: catItem.availableStock + matched.returnedQty,
            };
          })
        );
      }
    },
    [workflowRules.autoSyncInventory]
  );

  const deleteOrder = useCallback((orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
  }, []);

  const addCatalogItem = useCallback((payload: CreateCatalogPayload) => {
    const newItem: CatalogItem = {
      id: makeId('cat'),
      code: payload.code.trim(),
      name: payload.name.trim(),
      category: payload.category,
      spec: payload.spec.trim(),
      availableStock: Math.max(0, payload.availableStock),
      unitPrice: Math.max(0, payload.unitPrice),
    };
    setCatalog((prev) => [newItem, ...prev]);
  }, []);

  const updateCatalogStock = useCallback((catalogId: string, newStock: number) => {
    setCatalog((prev) =>
      prev.map((item) =>
        item.id === catalogId
          ? { ...item, availableStock: Math.max(0, newStock) }
          : item
      )
    );
  }, []);

  const addHospital = useCallback((payload: CreateHospitalPayload): Hospital => {
    const created: Hospital = {
      id: makeId('hosp'),
      name: payload.name.trim(),
      city: payload.city.trim(),
      phone: payload.phone.trim(),
      contactPerson: payload.contactPerson.trim(),
    };
    setHospitals((prev) => [created, ...prev]);
    return created;
  }, []);

  const addStaffMember = useCallback(
    (role: keyof StaffDirectory, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setStaff((prev) => ({
        ...prev,
        [role]: prev[role].includes(trimmed) ? prev[role] : [...prev[role], trimmed],
      }));
    },
    []
  );

  const exportExcelCsv = useCallback(() => {
    const headers = [
      'رقم الطلب',
      'المرحلة الحالية',
      'المستشفى',
      'الطبيب الجراح',
      'نوع العملية',
      'تاريخ العملية',
      'رقم الصندوق',
      'مندوب التوصيل',
      'المندوب الفني',
      'إجمالي القطع المرسلة',
      'إجمالي المستهلك',
      'إجمالي المرتجع',
      'قيمة المستهلك (ج.م)',
    ];

    const stageName = (s: SurgeryOrder['stage']) => {
      const labels: Record<SurgeryOrder['stage'], string> = {
        received: 'استلام الطلب',
        reviewed: 'مراجعة وتحويل البيانات',
        warehouse_prep: 'تجهيز المخزن',
        delivery: 'التوصيل وإثبات التسليم',
        sterilization_surgery: 'التعقيم والعمليات',
        consumption_cert: 'شهادة الاستهلاك والمستهلك',
        warehouse_return: 'إرجاع البضاعة للمخزن',
        completed: 'مكتمل ومغلق',
      };
      return labels[s];
    };

    const escapeCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

    const rows = orders.map((o) => {
      const sent = o.items.reduce((s, i) => s + i.requestedQty, 0);
      const consumed = o.items.reduce((s, i) => s + i.consumedQty, 0);
      const returned = o.items.reduce((s, i) => s + i.returnedQty, 0);
      const value = o.items.reduce((s, i) => s + i.consumedQty * i.unitPrice, 0);
      return [
        o.orderNumber,
        stageName(o.stage),
        o.hospitalName,
        o.surgeonName,
        o.surgeryType,
        o.surgeryDate,
        o.kitBoxCode || '—',
        o.deliveryRep || '—',
        o.technicalRep || '—',
        sent,
        consumed,
        returned,
        value,
      ]
        .map(escapeCell)
        .join(',');
    });

    const csv = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `سمارت-تك-سجل-طلبات-العمليات-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [orders]);

  const exportBackup = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      orders,
      catalog,
      hospitals,
      staff,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `نسخة-احتياطية-سمارت-تك-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [catalog, hospitals, orders, staff]);

  const importBackup = useCallback((rawText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawText);
      if (!Array.isArray(parsed.orders) || !Array.isArray(parsed.catalog)) {
        return { ok: false, error: 'صيغة ملف النسخة الاحتياطية غير صحيحة.' };
      }
      setOrders(parsed.orders);
      setCatalog(parsed.catalog);
      if (Array.isArray(parsed.hospitals)) setHospitals(parsed.hospitals);
      if (parsed.staff) setStaff(parsed.staff);
      return { ok: true };
    } catch {
      return { ok: false, error: 'تعذر قراءة الملف المحدد.' };
    }
  }, []);

  const resetDemoData = useCallback(() => {
    setOrders(SEED_ORDERS);
    setCatalog(SEED_CATALOG);
    setHospitals(SEED_HOSPITALS);
    setStaff(SEED_STAFF);
  }, []);

  const clearOrders = useCallback(() => {
    setOrders([]);
  }, []);

  return {
    orders,
    catalog,
    hospitals,
    staff,
    roles,
    workflowRules,
    systemUsers,
    activeRole,
    activeRoleId,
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
  };
}
