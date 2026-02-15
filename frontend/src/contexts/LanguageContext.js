import { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext(null);

const translations = {
  en: {
    // Common
    appName: 'ShifaFlow',
    dashboard: 'Dashboard',
    patients: 'Patients',
    doctors: 'Doctors',
    appointments: 'Appointments',
    prescriptions: 'Prescriptions',
    inventory: 'Inventory',
    finance: 'Finance',
    reports: 'Reports',
    settings: 'Settings',
    aiAssistant: 'AI Assistant',
    logout: 'Logout',
    search: 'Search',
    add: 'Add',
    edit: 'Edit',
    delete: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    actions: 'Actions',
    status: 'Status',
    date: 'Date',
    time: 'Time',
    
    // Auth
    login: 'Login',
    register: 'Register',
    email: 'Email',
    password: 'Password',
    name: 'Name',
    phone: 'Phone',
    role: 'Role',
    welcomeBack: 'Welcome Back',
    loginSubtitle: 'Sign in to your clinic management account',
    noAccount: "Don't have an account?",
    hasAccount: 'Already have an account?',
    
    // Roles
    admin: 'Admin',
    doctor: 'Doctor',
    receptionist: 'Receptionist',
    accountant: 'Accountant',
    
    // Patients
    patientName: 'Patient Name',
    age: 'Age',
    gender: 'Gender',
    male: 'Male',
    female: 'Female',
    address: 'Address',
    medicalHistory: 'Medical History',
    allergies: 'Allergies',
    bloodType: 'Blood Type',
    emergencyContact: 'Emergency Contact',
    addPatient: 'Add Patient',
    editPatient: 'Edit Patient',
    patientDetails: 'Patient Details',
    visitHistory: 'Visit History',
    medicalFiles: 'Medical Files',
    
    // Doctors
    specialization: 'Specialization',
    licenseNumber: 'License Number',
    profitShare: 'Profit Share',
    consultationFee: 'Consultation Fee',
    workingDays: 'Working Days',
    workingHours: 'Working Hours',
    addDoctor: 'Add Doctor',
    editDoctor: 'Edit Doctor',
    
    // Appointments
    bookAppointment: 'Book Appointment',
    selectDoctor: 'Select Doctor',
    selectPatient: 'Select Patient',
    selectDate: 'Select Date',
    selectTime: 'Select Time',
    duration: 'Duration',
    notes: 'Notes',
    scheduled: 'Scheduled',
    confirmed: 'Confirmed',
    completed: 'Completed',
    cancelled: 'Cancelled',
    noShow: 'No Show',
    todayAppointments: "Today's Appointments",
    
    // Prescriptions
    diagnosis: 'Diagnosis',
    medicines: 'Medicines',
    medicineName: 'Medicine Name',
    dosage: 'Dosage',
    frequency: 'Frequency',
    durationDays: 'Duration (Days)',
    instructions: 'Instructions',
    addMedicine: 'Add Medicine',
    createPrescription: 'Create Prescription',
    printPrescription: 'Print Prescription',
    
    // Inventory
    itemName: 'Item Name',
    category: 'Category',
    quantity: 'Quantity',
    unit: 'Unit',
    minQuantity: 'Min Quantity',
    price: 'Price',
    expiryDate: 'Expiry Date',
    supplier: 'Supplier',
    lowStock: 'Low Stock',
    expiringSoon: 'Expiring Soon',
    addItem: 'Add Item',
    
    // Finance
    invoices: 'Invoices',
    createInvoice: 'Create Invoice',
    invoiceItems: 'Invoice Items',
    description: 'Description',
    unitPrice: 'Unit Price',
    total: 'Total',
    subtotal: 'Subtotal',
    tax: 'Tax',
    discount: 'Discount',
    paymentMethod: 'Payment Method',
    cash: 'Cash',
    card: 'Card',
    insurance: 'Insurance',
    pending: 'Pending',
    paid: 'Paid',
    markAsPaid: 'Mark as Paid',
    totalRevenue: 'Total Revenue',
    
    // Dashboard
    totalPatients: 'Total Patients',
    totalDoctors: 'Total Doctors',
    pendingInvoices: 'Pending Invoices',
    recentAppointments: 'Recent Appointments',
    quickActions: 'Quick Actions',
    
    // AI Assistant
    askAI: 'Ask AI Assistant',
    aiPlaceholder: 'Ask about diagnoses, medications, or patient history...',
    aiDisclaimer: 'AI suggestions should be verified by medical professionals',
    
    // Messages
    success: 'Success',
    error: 'Error',
    loading: 'Loading...',
    noData: 'No data available',
    confirmDelete: 'Are you sure you want to delete this?',
  },
  ar: {
    // Common
    appName: 'شفاء فلو',
    dashboard: 'لوحة التحكم',
    patients: 'المرضى',
    doctors: 'الأطباء',
    appointments: 'المواعيد',
    prescriptions: 'الوصفات الطبية',
    inventory: 'المخزون',
    finance: 'المالية',
    reports: 'التقارير',
    settings: 'الإعدادات',
    aiAssistant: 'المساعد الذكي',
    logout: 'تسجيل الخروج',
    search: 'بحث',
    add: 'إضافة',
    edit: 'تعديل',
    delete: 'حذف',
    save: 'حفظ',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    actions: 'الإجراءات',
    status: 'الحالة',
    date: 'التاريخ',
    time: 'الوقت',
    
    // Auth
    login: 'تسجيل الدخول',
    register: 'إنشاء حساب',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    name: 'الاسم',
    phone: 'الهاتف',
    role: 'الدور',
    welcomeBack: 'مرحباً بعودتك',
    loginSubtitle: 'سجل دخولك إلى نظام إدارة العيادة',
    noAccount: 'ليس لديك حساب؟',
    hasAccount: 'لديك حساب بالفعل؟',
    
    // Roles
    admin: 'مدير',
    doctor: 'طبيب',
    receptionist: 'استقبال',
    accountant: 'محاسب',
    
    // Patients
    patientName: 'اسم المريض',
    age: 'العمر',
    gender: 'الجنس',
    male: 'ذكر',
    female: 'أنثى',
    address: 'العنوان',
    medicalHistory: 'التاريخ المرضي',
    allergies: 'الحساسية',
    bloodType: 'فصيلة الدم',
    emergencyContact: 'جهة اتصال الطوارئ',
    addPatient: 'إضافة مريض',
    editPatient: 'تعديل بيانات المريض',
    patientDetails: 'تفاصيل المريض',
    visitHistory: 'سجل الزيارات',
    medicalFiles: 'الملفات الطبية',
    
    // Doctors
    specialization: 'التخصص',
    licenseNumber: 'رقم الترخيص',
    profitShare: 'نسبة الأرباح',
    consultationFee: 'رسوم الكشف',
    workingDays: 'أيام العمل',
    workingHours: 'ساعات العمل',
    addDoctor: 'إضافة طبيب',
    editDoctor: 'تعديل بيانات الطبيب',
    
    // Appointments
    bookAppointment: 'حجز موعد',
    selectDoctor: 'اختر الطبيب',
    selectPatient: 'اختر المريض',
    selectDate: 'اختر التاريخ',
    selectTime: 'اختر الوقت',
    duration: 'المدة',
    notes: 'ملاحظات',
    scheduled: 'مجدول',
    confirmed: 'مؤكد',
    completed: 'مكتمل',
    cancelled: 'ملغي',
    noShow: 'لم يحضر',
    todayAppointments: 'مواعيد اليوم',
    
    // Prescriptions
    diagnosis: 'التشخيص',
    medicines: 'الأدوية',
    medicineName: 'اسم الدواء',
    dosage: 'الجرعة',
    frequency: 'التكرار',
    durationDays: 'المدة (أيام)',
    instructions: 'التعليمات',
    addMedicine: 'إضافة دواء',
    createPrescription: 'إنشاء وصفة طبية',
    printPrescription: 'طباعة الوصفة',
    
    // Inventory
    itemName: 'اسم الصنف',
    category: 'الفئة',
    quantity: 'الكمية',
    unit: 'الوحدة',
    minQuantity: 'الحد الأدنى',
    price: 'السعر',
    expiryDate: 'تاريخ الصلاحية',
    supplier: 'المورد',
    lowStock: 'مخزون منخفض',
    expiringSoon: 'قريب الانتهاء',
    addItem: 'إضافة صنف',
    
    // Finance
    invoices: 'الفواتير',
    createInvoice: 'إنشاء فاتورة',
    invoiceItems: 'بنود الفاتورة',
    description: 'الوصف',
    unitPrice: 'سعر الوحدة',
    total: 'الإجمالي',
    subtotal: 'المجموع الفرعي',
    tax: 'الضريبة',
    discount: 'الخصم',
    paymentMethod: 'طريقة الدفع',
    cash: 'نقداً',
    card: 'بطاقة',
    insurance: 'تأمين',
    pending: 'معلق',
    paid: 'مدفوع',
    markAsPaid: 'تعليم كمدفوع',
    totalRevenue: 'إجمالي الإيرادات',
    
    // Dashboard
    totalPatients: 'إجمالي المرضى',
    totalDoctors: 'إجمالي الأطباء',
    pendingInvoices: 'فواتير معلقة',
    recentAppointments: 'المواعيد الأخيرة',
    quickActions: 'إجراءات سريعة',
    
    // AI Assistant
    askAI: 'اسأل المساعد الذكي',
    aiPlaceholder: 'اسأل عن التشخيصات أو الأدوية أو تاريخ المريض...',
    aiDisclaimer: 'يجب التحقق من اقتراحات الذكاء الاصطناعي من قبل المختصين',
    
    // Messages
    success: 'نجاح',
    error: 'خطأ',
    loading: 'جاري التحميل...',
    noData: 'لا توجد بيانات',
    confirmDelete: 'هل أنت متأكد من الحذف؟',
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(localStorage.getItem('language') || 'ar');
  const [direction, setDirection] = useState(localStorage.getItem('language') === 'en' ? 'ltr' : 'rtl');

  useEffect(() => {
    localStorage.setItem('language', language);
    const dir = language === 'ar' ? 'rtl' : 'ltr';
    setDirection(dir);
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', language);
  }, [language]);

  const t = (key) => {
    return translations[language][key] || key;
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'ar' : 'en');
  };

  return (
    <LanguageContext.Provider value={{ language, direction, t, toggleLanguage, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
