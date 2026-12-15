// What can be booked here, when, for how many people and for how much.
export interface Item {
  id: string;
  name: { en: string; ar: string };
  about: { en: string; ar: string };
  minutes: number;
  /** people per session */
  places: number;
  /** price for one person, in fils (1000 fils = 1 JOD) */
  fils: number;
  /** 0 is Sunday */
  weekdays: number[];
  /** start times in Amman, HH:MM */
  times: string[];
}
export interface Site {
  /** first letters of every booking code */
  code: string;
  /** where the demo keeps its data in the browser */
  store: string;
  name: { en: string; ar: string };
  desk: { en: string; ar: string };
  items: Item[];
}
export const site: Site = {
  code: 'RN',
  store: 'rum-nomads:api:',
  name: { en: 'Rum Nomads', ar: 'رم نوماد' },
  desk: { en: 'Camp desk', ar: 'مكتب المخيّم' },
  items: [
    {
      id: 'telescope',
      name: { en: 'Telescope night', ar: 'ليلة التلسكوب' },
      about: { en: 'Planets and star stories with our guide, far from any city light.', ar: 'كواكب وحكايات النجوم مع مرشدنا، بعيداً عن أضواء المدن.' },
      minutes: 75,
      places: 10,
      fils: 10000,
      weekdays: [0, 2, 4, 6],
      times: ['20:30'],
    },
    {
      id: 'sand-bread',
      name: { en: 'Bread in the sand', ar: 'خبز في الرمل' },
      about: { en: 'Bake arbood under the embers the Bedouin way, then share it.', ar: 'خَبز العربود تحت الجمر على الطريقة البدوية ثم مشاركته.' },
      minutes: 60,
      places: 8,
      fils: 7000,
      weekdays: [0, 1, 3, 5, 6],
      times: ['16:30', '18:00'],
    },
    {
      id: 'sunrise-walk',
      name: { en: 'Sunrise walk', ar: 'مشي الشروق' },
      about: { en: 'An easy walk to the first light on the red cliffs, with sage tea.', ar: 'مشي سهل نحو أول ضوء على الجبال الحمراء، مع شاي بالميرمية.' },
      minutes: 90,
      places: 8,
      fils: 8000,
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      times: ['05:30'],
    },
  ],
};
