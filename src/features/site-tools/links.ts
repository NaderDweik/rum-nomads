// Links in the tools row of the footer. Each tool adds one line.
export interface ToolLink { hash: string; en: string; ar: string }

export const toolLinks: ToolLink[] = [
  { hash: '#/comfort', en: 'Comfort settings', ar: 'إعدادات الراحة' },
  { hash: '#/offline', en: 'Use offline', ar: 'الاستخدام دون إنترنت' },
  { hash: '#/privacy', en: 'Your data', ar: 'بياناتك' },
  { hash: '#/cancel', en: 'Cancellation', ar: 'الإلغاء' },
  { hash: '#/postcard', en: 'Star postcard', ar: 'بطاقة النجوم' },
  { hash: '#/recap', en: 'Trip recap', ar: 'ملخص الرحلة' },
  { hash: '#/sessions', en: 'Camp evenings', ar: 'أمسيات المخيّم' },
  { hash: '#/manage', en: 'My session booking', ar: 'حجز الجلسة' },
  { hash: '#/desk', en: 'Team sign-in', ar: 'دخول الفريق' },
];
