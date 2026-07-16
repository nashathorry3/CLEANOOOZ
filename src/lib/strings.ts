// جميع نصوص الواجهة بالعربية في مكان واحد
export const S = {
  appName: 'مستودعي',

  // تسجيل الدخول
  login: 'تسجيل الدخول',
  email: 'البريد الإلكتروني',
  password: 'كلمة المرور',
  loginError: 'تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.',
  accountDisabled: 'حسابك معطّل. راجع مالك المستودع.',

  // عام
  save: 'حفظ',
  cancel: 'إلغاء',
  delete: 'حذف',
  confirm: 'تأكيد',
  search: 'بحث…',
  loading: 'جارٍ التحميل…',
  error: 'حدث خطأ',
  retry: 'إعادة المحاولة',
  empty: 'لا توجد بيانات',
  all: 'الكل',
  optionalNote: 'ملاحظة (اختياري)',
  signOut: 'تسجيل الخروج',
  currency: 'ر.س',

  // التبويبات
  tabDashboard: 'الرئيسية',
  tabProducts: 'الأصناف',
  tabStock: 'العمليات',
  tabMovements: 'الحركات',
  tabMore: 'المزيد',

  // لوحة التحكم
  dashboard: 'لوحة التحكم',
  productsCount: 'عدد الأصناف',
  stockValue: 'قيمة المخزون',
  lowStockCount: 'أصناف ناقصة',
  todayMovements: 'حركات اليوم',
  lowStockTitle: 'تنبيه نقص المخزون',
  recentMovements: 'آخر الحركات',
  viewAll: 'عرض الكل',

  // الأصناف
  products: 'الأصناف',
  productDetails: 'تفاصيل الصنف',
  addProduct: 'إضافة صنف',
  editProduct: 'تعديل الصنف',
  productName: 'اسم الصنف',
  category: 'الفئة',
  unit: 'وحدة القياس',
  price: 'السعر',
  quantity: 'الكمية',
  availableQty: 'الكمية المتوفرة',
  minQuantity: 'حد التنبيه الأدنى',
  barcode: 'الباركود',
  expiryDate: 'تاريخ الصلاحية (YYYY-MM-DD)',
  imageUrl: 'رابط الصورة (اختياري)',
  deleteProductConfirm: 'هل أنت متأكد من حذف هذا الصنف؟ سيُحذف سجل حركاته أيضاً.',
  productSaved: 'تم حفظ الصنف بنجاح',
  nameRequired: 'اسم الصنف مطلوب',
  lowStockBadge: 'ناقص',
  expiringSoon: 'قارب على الانتهاء',

  // العمليات
  stockIn: 'إدخال بضاعة',
  stockOut: 'إخراج بضاعة',
  stockOperations: 'عمليات المخزون',
  selectProduct: 'اختر الصنف',
  scanBarcode: 'مسح الباركود',
  qtyPlaceholder: 'الكمية',
  qtyInvalid: 'أدخل كمية صحيحة أكبر من صفر',
  operationDone: 'تمت العملية بنجاح',
  productNotFoundBarcode: 'لا يوجد صنف بهذا الباركود',
  cameraPermission: 'نحتاج إذن الكاميرا لمسح الباركود',
  grantPermission: 'منح الإذن',

  // الحركات
  movements: 'سجل الحركات',
  typeIn: 'إدخال',
  typeOut: 'إخراج',
  by: 'بواسطة',
  filterType: 'النوع',

  // العمال
  workers: 'إدارة العمال',
  addWorker: 'إضافة عامل',
  workerName: 'اسم العامل',
  active: 'مفعّل',
  disabled: 'معطّل',
  workerCreated: 'تم إنشاء حساب العامل',
  workerCreateHint:
    'يتطلب إنشاء العمال نشر دالة create-worker (راجع README). بديلًا، أنشئ الحساب من لوحة Supabase.',

  // التقارير
  reports: 'التقارير',
  topMoved: 'الأكثر حركة (آخر 30 يوم)',
  inTotal: 'إجمالي الإدخال',
  outTotal: 'إجمالي الإخراج',

  // الإعدادات
  settings: 'الإعدادات',
  myAccount: 'حسابي',
  roleOwner: 'مالك',
  roleWorker: 'عامل',
  warehousesTitle: 'المستودعات',

  // شاشة العامل
  workerHome: 'العمليات السريعة',
  chooseOperation: 'اختر العملية ثم الصنف',
};
