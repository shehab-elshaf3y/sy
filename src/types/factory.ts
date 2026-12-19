export type OrderStage =
  | 'received'
  | 'reviewed'
  | 'warehouse_prep'
  | 'delivery'
  | 'sterilization_surgery'
  | 'consumption_cert'
  | 'warehouse_return'
  | 'completed';

export type OrderUrgency = 'normal' | 'urgent';

export type ProductCategory = 'plate' | 'screw' | 'spine' | 'fixator' | 'instrument';

export interface UploadedDocument {
  id: string;
  fileName: string;
  fileType: string;
  dataUrl?: string;
  uploadedAt: string;
  uploadedBy: string;
  note?: string;
}

export interface OrderItem {
  id: string;
  catalogId?: string;
  code: string;
  name: string;
  category: ProductCategory;
  spec: string;
  requestedQty: number;
  prepared: boolean;
  lotNumber: string;
  consumedQty: number;
  returnedQty: number;
  returnVerified: boolean;
  unitPrice: number;
}

export interface OrderLogEntry {
  id: string;
  timestamp: string;
  stage: OrderStage;
  actor: string;
  message: string;
}

export interface SurgeryOrder {
  id: string;
  orderNumber: string;
  stage: OrderStage;
  urgency: OrderUrgency;
  createdAt: string;
  updatedAt: string;

  // المرحلة ١: استلام طلب شرائح ومسامير من أجل عملية
  hospitalId: string;
  hospitalName: string;
  surgeonName: string;
  patientReference: string;
  surgeryType: string;
  surgeryDate: string;
  surgeryTime: string;
  rawRequestNotes: string;
  receivedBy: string;
  initialAttachment?: UploadedDocument;

  // المرحلة ٢: مراجعة الطلب وتحويل المعلومات لبيانات مفهومة للمخزن
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  kitBoxCode?: string;
  items: OrderItem[];

  // المرحلة ٣: تجهيز المخزن
  warehouseKeeper?: string;
  preparedAt?: string;
  warehouseNotes?: string;
  stockDeducted?: boolean;

  // المرحلة ٤: مندوب التوصيل وتسليم المستشفى ورفع ما يثبت التسليم
  deliveryRep?: string;
  deliveredAt?: string;
  hospitalReceiverName?: string;
  deliveryNotes?: string;
  deliveryProof?: UploadedDocument;

  // المرحلة ٥: استلام المستشفى والتعقيم وحضور المندوب الفني في العمليات
  sterilizationStartedAt?: string;
  sterilizationCompleted?: boolean;
  technicalRep?: string;
  operatingRoomNumber?: string;
  surgeryCompletedAt?: string;
  surgeryNotes?: string;

  // المرحلة ٦: رفع شهادة إدارية بالمستهلك وتسجيل المستهلك على النظام
  consumptionCertDoc?: UploadedDocument;
  consumptionRecordedAt?: string;
  consumptionNotes?: string;

  // المرحلة ٧: استلام المندوب لباقي البضاعة وإرجاعها للمخزن
  returnRep?: string;
  returnedAt?: string;
  returnReceivedBy?: string;
  returnNotes?: string;
  returnRestocked?: boolean;

  logs: OrderLogEntry[];
}

export interface CatalogItem {
  id: string;
  code: string;
  name: string;
  category: ProductCategory;
  spec: string;
  availableStock: number;
  unitPrice: number;
}

export interface Hospital {
  id: string;
  name: string;
  city: string;
  phone: string;
  contactPerson: string;
}

export interface StaffDirectory {
  reviewers: string[];
  warehouseKeepers: string[];
  deliveryReps: string[];
  technicalReps: string[];
}

export type NavPage =
  | 'dashboard'
  | 'orders'
  | 'inventory'
  | 'hospitals'
  | 'reports'
  | 'permissions'
  | 'presentation';

export type PermissionKey =
  | 'create_order'
  | 'review_order'
  | 'warehouse_prep'
  | 'deliver_order'
  | 'attend_surgery'
  | 'record_consumption'
  | 'warehouse_return'
  | 'delete_order'
  | 'manage_inventory'
  | 'manage_hospitals_staff'
  | 'export_reports'
  | 'manage_permissions';

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: PermissionKey[];
}

export interface WorkflowRules {
  requireDeliveryProofFile: boolean;
  requireConsumptionCertFile: boolean;
  requireLotNumbers: boolean;
  requireAllReturnVerification: boolean;
  autoSyncInventory: boolean;
  lowStockAlertThreshold: number;
}

export interface SystemUser {
  id: string;
  name: string;
  department: string;
  roleId: string;
  active: boolean;
}

export interface PermissionMeta {
  key: PermissionKey;
  label: string;
  group: 'stages' | 'management';
}

export const PERMISSION_LIST: PermissionMeta[] = [
  { key: 'create_order', label: 'المرحلة ١: استلام وتسجيل طلب عملية جديد', group: 'stages' },
  { key: 'review_order', label: 'المرحلة ٢: مراجعة الطلب وتحويل البيانات للمخزن', group: 'stages' },
  { key: 'warehouse_prep', label: 'المرحلة ٣: تجهيز المخزن وتسجيل التشغيلات', group: 'stages' },
  { key: 'deliver_order', label: 'المرحلة ٤: توصيل الطلب للمستشفى ورفع إثبات التسليم', group: 'stages' },
  { key: 'attend_surgery', label: 'المرحلة ٥: تأكيد التعقيم وحضور العمليات', group: 'stages' },
  { key: 'record_consumption', label: 'المرحلة ٦: رفع الشهادة الإدارية وتسجيل المستهلك', group: 'stages' },
  { key: 'warehouse_return', label: 'المرحلة ٧: استلام المرتجع وإغلاق الطلب بالمخزن', group: 'stages' },
  { key: 'delete_order', label: 'حذف الطلبات من السجل', group: 'management' },
  { key: 'manage_inventory', label: 'إضافة الأصناف وتعديل أرصدة المخزن', group: 'management' },
  { key: 'manage_hospitals_staff', label: 'إدارة دليل المستشفيات والمناديب', group: 'management' },
  { key: 'export_reports', label: 'تصدير التقارير والنسخ الاحتياطي', group: 'management' },
  { key: 'manage_permissions', label: 'إدارة الصلاحيات والأدوار وقواعد التشغيل', group: 'management' },
];

export const ALL_PERMISSIONS: PermissionKey[] = PERMISSION_LIST.map((p) => p.key);

export const DEFAULT_ROLES: RoleDefinition[] = [
  {
    id: 'admin',
    name: 'مدير النظام',
    description: 'صلاحيات كاملة لإدارة كافة المراحل والمخزن والتقارير وضبط الصلاحيات والقواعد.',
    isSystem: true,
    permissions: ALL_PERMISSIONS,
  },
  {
    id: 'reviewer',
    name: 'مراجع الطلبات وخدمة العمليات',
    description: 'استلام طلبات المستشفيات ومراجعتها وتحويلها لبيانات دقيقة للمخزن.',
    isSystem: true,
    permissions: ['create_order', 'review_order', 'manage_hospitals_staff'],
  },
  {
    id: 'warehouse',
    name: 'أمين المخزن',
    description: 'تجهيز الشرائح والمسامير والآلات واستلام المرتجع وإدارة أرصدة المخزن.',
    isSystem: true,
    permissions: ['warehouse_prep', 'warehouse_return', 'manage_inventory'],
  },
  {
    id: 'delivery',
    name: 'مندوب التوصيل',
    description: 'تسليم الأطقم للمستشفيات ورفع سندات إثبات التسليم وإرجاع باقي البضاعة.',
    isSystem: true,
    permissions: ['deliver_order'],
  },
  {
    id: 'technical',
    name: 'المندوب الفني للعمليات',
    description: 'متابعة التعقيم وحضور العمليات ورفع الشهادة الإدارية وتسجيل المستهلك.',
    isSystem: true,
    permissions: ['attend_surgery', 'record_consumption'],
  },
  {
    id: 'auditor',
    name: 'مراقب تقارير ومراجعة',
    description: 'صلاحية اطلاع ومتابعة للوحة التحكم وتصدير تقارير الاستهلاك فقط.',
    isSystem: true,
    permissions: ['export_reports'],
  },
];

export const DEFAULT_WORKFLOW_RULES: WorkflowRules = {
  requireDeliveryProofFile: false,
  requireConsumptionCertFile: false,
  requireLotNumbers: true,
  requireAllReturnVerification: true,
  autoSyncInventory: true,
  lowStockAlertThreshold: 15,
};

export const DEFAULT_SYSTEM_USERS: SystemUser[] = [
  {
    id: 'usr-1',
    name: 'م. أحمد عبد الحميد',
    department: 'الإدارة العليا والتشغيل',
    roleId: 'admin',
    active: true,
  },
  {
    id: 'usr-2',
    name: 'م. حسام الدين الشافعي',
    department: 'تنسيق ومراجعة الطلبات',
    roleId: 'reviewer',
    active: true,
  },
  {
    id: 'usr-3',
    name: 'أ. إبراهيم الدسوقي',
    department: 'مخزن الشرائح والمسامير',
    roleId: 'warehouse',
    active: true,
  },
  {
    id: 'usr-4',
    name: 'أ. محمد السعيد',
    department: 'التوصيل واللوجستيات',
    roleId: 'delivery',
    active: true,
  },
  {
    id: 'usr-5',
    name: 'م. أحمد زكي',
    department: 'الدعم الفني لغرف العمليات',
    roleId: 'technical',
    active: true,
  },
  {
    id: 'usr-6',
    name: 'أ. منى عبد العال',
    department: 'الحسابات والمراجعة',
    roleId: 'auditor',
    active: true,
  },
];

export interface StageMeta {
  id: OrderStage;
  stepNumber: number;
  shortTitle: string;
  fullTitle: string;
  description: string;
  responsibleRole: string;
}

export const WORKFLOW_STAGES: StageMeta[] = [
  {
    id: 'received',
    stepNumber: 1,
    shortTitle: 'استلام الطلب',
    fullTitle: 'استلام طلب شرائح ومسامير للعملية',
    description: 'تسجيل بيانات المستشفى والطبيب وموعد العملية والطلب الأولي الوارد.',
    responsibleRole: 'خدمة الطلبات',
  },
  {
    id: 'reviewed',
    stepNumber: 2,
    shortTitle: 'مراجعة وتحويل البيانات',
    fullTitle: 'مراجعة الطلب وتحويله لبيانات واضحة للمخزن',
    description: 'تحويل وصف العملية إلى أصناف ومقاسات وأكواد دقيقة وإرسالها للمخزن.',
    responsibleRole: 'مراجع الطلبات',
  },
  {
    id: 'warehouse_prep',
    stepNumber: 3,
    shortTitle: 'تجهيز المخزن',
    fullTitle: 'قيام المخزن بتجهيز المطلوب',
    description: 'تجهيز الشرائح والمسامير والآلات وتسجيل أرقام التشغيلات واعتماد الصندوق.',
    responsibleRole: 'أمين المخزن',
  },
  {
    id: 'delivery',
    stepNumber: 4,
    shortTitle: 'التوصيل وإثبات التسليم',
    fullTitle: 'تسليم الطلب للمستشفى ورفع ما يثبت التسليم',
    description: 'استلام مندوب التوصيل للصندوق وتسليمه للمستشفى مع رفع سند الاستلام.',
    responsibleRole: 'مندوب التوصيل',
  },
  {
    id: 'sterilization_surgery',
    stepNumber: 5,
    shortTitle: 'التعقيم والعمليات',
    fullTitle: 'تعقيم المستشفى وحضور المندوب الفني بالعملية',
    description: 'تأكيد استلام المستشفى وتعقيم الطقم وحضور المندوب الفني داخل غرفة العمليات.',
    responsibleRole: 'المندوب الفني',
  },
  {
    id: 'consumption_cert',
    stepNumber: 6,
    shortTitle: 'شهادة الاستهلاك والمستهلك',
    fullTitle: 'رفع الشهادة الإدارية وتسجيل المستهلك بالنظام',
    description: 'رفع الشهادة الإدارية المعتمدة من المستشفى وتسجيل الكميات المستهلكة فعلياً.',
    responsibleRole: 'المندوب الفني',
  },
  {
    id: 'warehouse_return',
    stepNumber: 7,
    shortTitle: 'إرجاع البضاعة للمخزن',
    fullTitle: 'استلام باقي البضاعة وإرجاعها إلى المخزن',
    description: 'استلام المندوب للأصناف غير المستخدمة ومطابقتها وإرجاعها لرصيد المخزن.',
    responsibleRole: 'المندوب وأمين المخزن',
  },
];

export const STAGE_MAP: Record<OrderStage, StageMeta> = {
  received: WORKFLOW_STAGES[0],
  reviewed: WORKFLOW_STAGES[1],
  warehouse_prep: WORKFLOW_STAGES[2],
  delivery: WORKFLOW_STAGES[3],
  sterilization_surgery: WORKFLOW_STAGES[4],
  consumption_cert: WORKFLOW_STAGES[5],
  warehouse_return: WORKFLOW_STAGES[6],
  completed: {
    id: 'completed',
    stepNumber: 8,
    shortTitle: 'مكتمل ومغلق',
    fullTitle: 'طلب مكتمل وتم إرجاع المرتجع للمخزن',
    description: 'تمت جميع المراحل السبع بنجاح وسُجل المستهلك وأُعيد الباقي للمخزن.',
    responsibleRole: 'مغلق',
  },
};

export const STAGE_ORDER: OrderStage[] = [
  'received',
  'reviewed',
  'warehouse_prep',
  'delivery',
  'sterilization_surgery',
  'consumption_cert',
  'warehouse_return',
  'completed',
];

export const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  plate: 'شرائح الحوادث والكسور',
  screw: 'المسامير الطبية وشانز',
  spine: 'مستلزمات العمود الفقري',
  fixator: 'المثبتات الخارجية وإليزاروف',
  instrument: 'أطقم الآلات الجراحية',
};

export const SURGERY_TYPES = [
  'تثبيت كسر أعلى عظمة الفخذ بشريحة مقفولة',
  'تثبيت كسر أسفل عظمة الفخذ بشريحة مقفولة',
  'تثبيت كسر عظمة العضد بشريحة مقفولة',
  'تثبيت كسور الحوض وإعادة البناء',
  'تثبيت فقرات العمود الفقري (نظام ٦ مم تيتانيوم)',
  'تثبيت خارجي لكسور الساق المفتوحة',
  'تطويل عظام وتصحيح تشوهات (إليزاروف / مثبت خطي)',
  'تثبيت كسر الرسغ والساعد بشريحة مائلة',
];
