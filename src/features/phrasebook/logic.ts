// Bedouin-style Arabic phrases for a visitor: what to say, what it means, and when to say it.
// Search ignores Arabic diacritics, the tatweel stroke and the different forms of alef, so "شكرا" finds "شُكْراً".

export type Cat = 'greet' | 'thanks' | 'ask' | 'tea' | 'desert' | 'help';
export const CATS: Cat[] = ['greet', 'thanks', 'ask', 'tea', 'desert', 'help'];
export const MAX_QUERY = 40;
export const MAX_SAVED = 60;

export type Phrase = {
  id: string;
  cat: Cat;
  ar: string;
  roman: string;
  en: string;
  enWhen: string;
  arMeaning: string;
  arWhen: string;
};

/** Spoken Jordanian Arabic as used around Wadi Rum. Use the feminine forms when you speak about yourself. */
export const PHRASES: Phrase[] = [
  { id: 'ahlain', cat: 'greet', ar: 'أهلين', roman: 'Ahlain', en: 'Hello. Also the reply to a greeting.', enWhen: 'When you meet your guide, the camp team or someone in the village.', arMeaning: 'تحية، ويُرد بها على من حيّاك.', arWhen: 'عند اللقاء بالمرشد أو فريق المخيم أو أحد أهل القرية.' },
  { id: 'shu-akhbarak', cat: 'greet', ar: 'شو أخبارك؟', roman: 'Shu akhbarak?', en: 'How are you?', enWhen: 'After the first hello, with anyone you have just met.', arMeaning: 'سؤال عن الحال، بمعنى: كيف حالك؟', arWhen: 'بعد التحية الأولى مع من تعرّفتِ عليه للتو.' },
  { id: 'sabah-al-khair', cat: 'greet', ar: 'صباح الخير', roman: 'Sabah al-khair', en: 'Good morning. Reply: صباح النور (sabah al-noor).', enWhen: 'Before the sunrise jeep or the balloon, when the guide meets you.', arMeaning: 'تحية الصباح، ويُرد عليها بـ«صباح النور».', arWhen: 'قبل جولة الجيب أو المنطاد عند الشروق.' },
  { id: 'masa-al-khair', cat: 'greet', ar: 'مساء الخير', roman: 'Masa al-khair', en: 'Good evening. Reply: مساء النور (masa al-noor).', enWhen: 'When you arrive at camp for the evening or meet the team after sunset.', arMeaning: 'تحية المساء، ويُرد عليها بـ«مساء النور».', arWhen: 'عند الوصول إلى المخيم مساءً أو عند لقاء الفريق بعد الغروب.' },
  { id: 'shukran', cat: 'thanks', ar: 'شكراً', roman: 'Shukran', en: 'Thank you.', enWhen: 'Anywhere, for anything. Use it often.', arMeaning: 'عبارة شكر عامة.', arWhen: 'في أي مكان ولأي سبب.' },
  { id: 'allah-yaatik', cat: 'thanks', ar: 'الله يعطيك العافية', roman: 'Allah ya\'atik al-afiya', en: 'Thank you for the meal or the work: may God give you health. Reply: الله يعافيك (Allah yu\'afik).', enWhen: 'After a meal the camp cooked, or after a guide has done a job for you.', arMeaning: 'شكر على طعام أو عمل، بمعنى: بارك الله فيك. ويُرد عليه بـ«الله يعافيك».', arWhen: 'بعد وجبة أعدّها المخيم، أو بعد أن أنجز المرشد عملاً لأجلك.' },
  { id: 'tislam-eedak', cat: 'thanks', ar: 'تسلم إيدك', roman: 'Tislam eedak', en: 'Thank you, well done (to someone who made or did something with their hands).', enWhen: 'To the cook, the tea maker or the guide who fixed something for you.', arMeaning: 'عبارة شكر وتقدير لمن أتقن عملاً بيده.', arWhen: 'لمن أعدّ الطعام أو الشاي، أو لمن أصلح شيئاً لأجلك.' },
  { id: 'bil-afiya', cat: 'thanks', ar: 'بالعافية', roman: 'Bil-afiya', en: 'Enjoy your meal. Reply: الله يعافيك.', enWhen: 'When food is served, or when someone starts to eat in front of you.', arMeaning: 'تمنٍّ بالهناء والصحة عند الأكل.', arWhen: 'عند تقديم الطعام، أو حين يبدأ أحد بالأكل أمامك.' },
  { id: 'allah-ykhallik', cat: 'thanks', ar: 'الله يخليك', roman: 'Allah ykhallik', en: 'May God keep you. A warm thank you, also a farewell.', enWhen: 'When you leave the camp, or to thank someone who did you a kindness.', arMeaning: 'دعاء بالحفظ، ويُقال شكراً ودعاءً عند الوداع.', arWhen: 'عند مغادرة المخيم، أو لشكر من صنع معروفاً.' },
  { id: 'qeddesh', cat: 'ask', ar: 'قديش؟', roman: 'Qeddesh?', en: 'How much?', enWhen: 'At a stall in the village or before you agree to an extra tour.', arMeaning: 'سؤال عن السعر: كم؟', arWhen: 'عند بائع في القرية، أو قبل الموافقة على جولة إضافية.' },
  { id: 'qeddesh-al-saa', cat: 'ask', ar: 'قديش الساعة؟', roman: 'Qeddesh al-sa\'a?', en: 'What time is it?', enWhen: 'When you want to know how long until the jeep or the balloon.', arMeaning: 'سؤال عن الوقت: كم الساعة؟', arWhen: 'حين تريدين معرفة الوقت المتبقي للجيب أو المنطاد.' },
  { id: 'wein-al-hammam', cat: 'ask', ar: 'وين الحمّام؟', roman: 'Wein al-hammam?', en: 'Where is the toilet?', enWhen: 'On arrival at camp, in the village or on a long drive.', arMeaning: 'سؤال عن دورات المياه: أين الحمّام؟', arWhen: 'عند الوصول إلى المخيم، أو في القرية، أو في طريق طويل.' },
  { id: 'ma-fhimt', cat: 'ask', ar: 'ما فهمت، ممكن تعيد؟', roman: 'Ma fhimt, mumkin te\'eed?', en: 'I did not understand. Can you say it again?', enWhen: 'When the guide or a host speaks too fast. Ask them to slow down.', arMeaning: 'طلب إعادة الكلام لأن السامع لم يفهم.', arWhen: 'حين يتحدث المرشد أو المضيف بسرعة، فتطلبين الإعادة.' },
  { id: 'yalla', cat: 'desert', ar: 'يلا', roman: 'Yalla', en: 'Let\'s go.', enWhen: 'When everyone is ready and the jeep or camel is waiting.', arMeaning: 'هيّا، لنبدأ.', arWhen: 'عندما يكون الجميع جاهزين والجيب أو الجمل ينتظر.' },
  { id: 'shwayy-shwayy', cat: 'desert', ar: 'شوي شوي', roman: 'Shwayy shwayy', en: 'Slowly, slowly. Say it to the driver on loose sand or steep rock.', enWhen: 'When the jeep is going too fast over the dunes or the rock.', arMeaning: 'مهلاً، على مهل.', arWhen: 'حين تسير السيارة بسرعة على الرمل أو الصخر المنحدر.' },
  { id: 'bidi-awaff', cat: 'desert', ar: 'بدي أوقف هون', roman: 'Bidi awaff hon', en: 'I would like to stop here, for a photo or to look.', enWhen: 'At a rock arch, a canyon wall or a view you want to keep.', arMeaning: 'طلب التوقف في هذا المكان.', arWhen: 'عند قوس صخري أو جدار وادٍ أو منظر تريدين تصويره.' },
  { id: 'ma-baarif', cat: 'desert', ar: 'ما بعرف', roman: 'Ma b\'arif', en: 'I do not know.', enWhen: 'When you are asked something about the route or the time and you are not sure.', arMeaning: 'عدم المعرفة: لا أعلم.', arWhen: 'حين يُسأل عن الطريق أو الوقت ولا تعرفين الإجابة.' },
  { id: 'bidi-shay', cat: 'tea', ar: 'بدي شاي بالنعنع', roman: 'Bidi shay bil-na\'na\'', en: 'I would like mint tea.', enWhen: 'When a host offers tea, or when you ask for a cup at camp.', arMeaning: 'طلب شاي بالنعناع.', arWhen: 'عند تقديم الشاي من مضيف، أو عند طلب كوب في المخيم.' },
  { id: 'gahwa-sada', cat: 'tea', ar: 'قهوة عربية سادة', roman: 'Gahwa arabiyya sada', en: 'Arabic coffee without sugar.', enWhen: 'When you are offered coffee and want it without sugar.', arMeaning: 'القهوة العربية دون سكر.', arWhen: 'عند عرض القهوة، إن كنتِ تفضّلين ألا يُضاف السكر.' },
  { id: 'kifaya', cat: 'tea', ar: 'كفاية، شكراً', roman: 'Kifaya, shukran', en: 'That is enough, thank you. Shake the cup from side to side when you have finished.', enWhen: 'When you have had enough. Shaking the empty cup tells the host you are done.', arMeaning: 'طلب التوقف عن صبّ المزيد، مع الشكر.', arWhen: 'حين تكتفين. هزّ الفنجان الفارغ يدل المضيف أنك انتهيتِ.' },
  { id: 'ana-taabana', cat: 'help', ar: 'أنا تعبانة', roman: 'Ana ta\'bana', en: 'I am tired. Tell your guide when you need a rest.', enWhen: 'After a long walk or a hot afternoon. Ask for water and shade.', arMeaning: 'الإعلان عن التعب والحاجة إلى الراحة.', arWhen: 'بعد مشي طويل أو ظهيرة حارة. اطلبي الماء والظل.' },
  { id: 'bidi-musaada', cat: 'help', ar: 'بدي مساعدة', roman: 'Bidi musa\'ada', en: 'I need help. In an emergency, say it and call the camp team now.', enWhen: 'If you feel unwell, are hurt or are lost. Emergency numbers are for general guidance; ask the camp which number to use.', arMeaning: 'طلب المساعدة الفورية.', arWhen: 'إن شعرتِ بالتعب الشديد أو أصابك أذى أو ضللتِ الطريق. اطلبي من المخيم رقم الطوارئ المناسب.' },
];

const DIACRITICS = /[ً-ٰٟ]/g;

/** Lower case, no harakat or tatweel, one form of alef, alef maqsura and ta marbuta, single spaces. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(DIACRITICS, '')
    .replace(/ـ/g, '')
    .replace(/[آأإ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanQuery(x: unknown): string {
  return typeof x === 'string' ? x.slice(0, MAX_QUERY).trim() : '';
}

export function matches(p: Phrase, query: string): boolean {
  const q = normalize(cleanQuery(query));
  if (!q) return true;
  const hay = normalize([p.ar, p.roman, p.en, p.enWhen, p.arMeaning, p.arWhen].join(' | '));
  return hay.includes(q);
}

export type Filter = { cat: Cat | 'all'; query: string; savedOnly: boolean };

export function filterPhrases(list: Phrase[], f: Filter, saved: ReadonlySet<string>): Phrase[] {
  return list.filter((p) => (f.cat === 'all' || p.cat === f.cat) && (!f.savedOnly || saved.has(p.id)) && matches(p, f.query));
}

/** Saved phrase ids: only known ids, no repeats, capped. */
export function cleanSaved(x: unknown, known: readonly string[] = PHRASES.map((p) => p.id)): string[] {
  if (!Array.isArray(x)) return [];
  const ok = new Set(known);
  const out: string[] = [];
  for (const v of x) {
    if (typeof v === 'string' && ok.has(v) && !out.includes(v)) out.push(v);
    if (out.length >= MAX_SAVED) break;
  }
  return out;
}

export function toggleSaved(saved: readonly string[], id: string): string[] {
  return saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id].slice(-MAX_SAVED);
}
