// Finance feature i18n — owned by this feature. Merged into the shared
// t() dictionaries by lib/i18n.ts. Every key must exist in ar + en.
export const financeAr: Record<string, string> = {
  'finance.title': 'المالية', 'finance.addon': 'إضافة المالية',
  'finance.addon_price': 'إضافة اختيارية — +20 إلى 30 ر.س / شهر — فعّلها من الإعدادات',
  'finance.enable': 'تفعيل الإضافة', 'finance.disable': 'إيقاف الإضافة',
  'finance.disabled_note': 'المالية مش مفعّلة للعيادة دي — فعّل الإضافة من الإعدادات → الإضافات',
  'finance.income': 'الدخل', 'finance.expenses': 'المصروفات', 'finance.profit': 'صافي الربح',
  'finance.report': 'تقرير الربح', 'finance.add_income': 'إضافة دخل يدوي', 'finance.add_expense': 'إضافة مصروف',
  'finance.category': 'الفئة', 'finance.amount': 'المبلغ', 'finance.date': 'التاريخ',
  'finance.method': 'طريقة الدفع', 'finance.note': 'ملاحظة', 'finance.commissions': 'عمولات الدكاترة',
  'finance.earned': 'مستحقة', 'finance.paid': 'مدفوعة', 'finance.mark_paid': 'تسجيل كمدفوعة',
  'finance.record_commission': 'تسجيل عمولة', 'finance.doctor': 'الدكتور', 'finance.total': 'الإجمالي',
  'finance.per_branch': 'لكل فرع', 'finance.auto_invoice': 'تلقائي من الفواتير', 'finance.manual': 'يدوي',
  'finance.empty': 'مفيش بيانات لسه', 'finance.branch': 'الفرع',
};

export const financeEn: Record<string, string> = {
  'finance.title': 'Finance', 'finance.addon': 'Finance add-on',
  'finance.addon_price': 'Optional add-on — +SAR 20 to 30 / month — enable it in Settings',
  'finance.enable': 'Enable add-on', 'finance.disable': 'Disable add-on',
  'finance.disabled_note': 'Finance is not enabled for this clinic — enable the add-on in Settings → Add-ons',
  'finance.income': 'Income', 'finance.expenses': 'Expenses', 'finance.profit': 'Net profit',
  'finance.report': 'Profit report', 'finance.add_income': 'Add manual income', 'finance.add_expense': 'Add expense',
  'finance.category': 'Category', 'finance.amount': 'Amount', 'finance.date': 'Date',
  'finance.method': 'Payment method', 'finance.note': 'Note', 'finance.commissions': 'Doctor commissions',
  'finance.earned': 'Earned', 'finance.paid': 'Paid', 'finance.mark_paid': 'Mark as paid',
  'finance.record_commission': 'Record commission', 'finance.doctor': 'Doctor', 'finance.total': 'Total',
  'finance.per_branch': 'Per branch', 'finance.auto_invoice': 'Auto from invoices', 'finance.manual': 'Manual',
  'finance.empty': 'No data yet', 'finance.branch': 'Branch',
};
