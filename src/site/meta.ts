import type { DemoMeta } from '../types';

export const meta: DemoMeta = {
  slug: 'rum-nomads',
  domain: 'rumnomads.jo',
  name: { en: 'Rum Nomads', ar: 'رم نوماد' },
  type: { en: 'Desert eco-camp & tours', ar: 'مخيم بيئي وجولات صحراوية' },
  tagline: {
    en: 'Sleep under the Wadi Rum stars, then ride out at sunrise.',
    ar: 'نم تحت نجوم وادي رم، واخرج مع أول شروق للشمس.',
  },
  brief: {
    en: 'Desert stays were booked through long WhatsApp threads. Guests could not see which nights were free, what a weekend would cost, or how a jeep tour or balloon ride changed the total. Moon phases decided the trip, and nobody could check them.',
    ar: 'كانت حجوزات المخيم تتم عبر محادثات واتساب طويلة. لا يعرف الضيف أي الليالي متاحة، ولا كم تكلّف عطلة نهاية الأسبوع، ولا كيف تغيّر جولة الجيب أو المنطاد المجموع. وكان القمر هو من يقرر موعد الرحلة، دون طريقة للتحقق منه.',
  },
  solution: {
    en: 'A sunset-toned bilingual site with a night-by-night stay booking (weekend rates, tent types, sold-out nights), a live tour add-on total, a stargazing planner that works out the moon phase for your dates, and a saved “My trip” itinerary.',
    ar: 'موقع بألوان الغروب وبلغتين، فيه حجز إقامة ليلة بليلة (أسعار نهاية الأسبوع، أنواع الخيام، الليالي المكتملة)، ومجموع حيّ لجولات الإضافة، ومخطط لمراقبة النجوم يحسب طور القمر لتواريخك، وخطة رحلة «رحلتي» محفوظة.',
  },
  features: {
    en: [
      'Night-by-night stays with weekend rates',
      'Availability calendar with sold-out nights',
      'Tour add-ons with a live total',
      'Stargazing planner using real moon phases',
      'Saved “My trip” itinerary',
      'Packing list by season, nights and tours',
      'Sky map of the real stars over the desert',
      'Compare tents: size, price, view and what is included',
      'Sunrise, sunset and golden hour with the best viewpoints',
      'Split shared costs, with who owes whom',
      'Hour-by-hour itinerary with drive times and a calendar file',
      'Bedouin Arabic phrasebook with meanings and when to say them',
      'Month-by-month weather guide with what to wear',
    ],
    ar: [
      'إقامة ليلة بليلة مع أسعار نهاية الأسبوع',
      'تقويم توافر يُظهر الليالي المكتملة',
      'إضافات الجولات مع مجموع حيّ',
      'مخطط نجوم يحسب أطوار القمر الحقيقية',
      'خطة «رحلتي» محفوظة',
      'قائمة تعبئة حسب الفصل والليالي والجولات',
      'خريطة للنجوم الحقيقية فوق الصحراء',
      'مقارنة الخيام: المساحة والسعر والإطلالة وما هو مشمول',
      'الشروق والغروب والساعة الذهبية مع أفضل نقاط المشاهدة',
      'قسمة التكاليف المشتركة، ومن يدين لمن',
      'جدول رحلة ساعة بساعة مع أوقات القيادة وملف للتقويم',
      'عبارات عربية بدوية مع المعنى ومتى تُقال',
      'دليل طقس شهراً بشهر مع ما الذي تلبسينه',
    ],
  },
  views: ['', 'stay', 'tours', 'stars', 'trip', 'packing', 'sky', 'tents', 'sun', 'split', 'itinerary', 'phrases', 'weather'],
  pages: {
    en: ['Home', 'Stay', 'Tours', 'Stargazing', 'My trip', 'Packing list', 'Sky map', 'Compare tents', 'Sun planner', 'Split costs', 'Itinerary', 'Phrasebook', 'Weather guide'],
    ar: ['الرئيسية', 'الإقامة', 'الجولات', 'مراقبة النجوم', 'رحلتي', 'قائمة التعبئة', 'خريطة السماء', 'مقارنة الخيام', 'مخطط الشمس', 'قسمة التكاليف', 'جدول الرحلة', 'عبارات البدو', 'دليل الطقس'],
  },
  palette: [
    { name: { en: 'Night indigo', ar: 'نيلي الليل' }, hex: '#1c2140' },
    { name: { en: 'Sunset sand', ar: 'رمل الغروب' }, hex: '#f4e6d2' },
    { name: { en: 'Terracotta', ar: 'طوب أحمر' }, hex: '#b8553a' },
    { name: { en: 'Ember', ar: 'جمرة' }, hex: '#e08a5c' },
    { name: { en: 'Desert gold', ar: 'ذهب صحراوي' }, hex: '#e2b25b' },
  ],
  fonts: [
    { role: { en: 'Headings', ar: 'العناوين' }, family: 'Bodoni Moda' },
    { role: { en: 'Body', ar: 'النصوص' }, family: 'Figtree' },
    { role: { en: 'Arabic headings', ar: 'العناوين العربية' }, family: 'Harmattan' },
    { role: { en: 'Arabic body', ar: 'النصوص العربية' }, family: 'Rubik' },
  ],
  fontsUrl:
    'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,600;0,6..96,700;1,6..96,400;1,6..96,500&family=Figtree:wght@400;500;600;700&family=Harmattan:wght@400;500;600;700&family=Rubik:wght@400;500;600;700&display=swap',
  themeColor: '#f4e6d2',
};
