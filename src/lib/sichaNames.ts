// English names for the Hebrew sicha titles, e.g. 'וישלח ב - י"ט כסלו' → 'Vayishlach 2, Yud Tes Kislev'

const NAMES: Record<string, string> = {
  'בראשית': 'Bereishis', 'נח': 'Noach', 'לך לך': 'Lech Lecha', 'וירא': 'Vayeira', 'חיי שרה': 'Chayei Sarah',
  'תולדות': 'Toldos', 'ויצא': 'Vayeitzei', 'וישלח': 'Vayishlach', 'וישב': 'Vayeishev', 'מקץ': 'Mikeitz',
  'ויגש': 'Vayigash', 'ויחי': 'Vayechi', 'שמות': 'Shemos', 'וארא': "Va'eira", 'בא': 'Bo', 'בשלח': 'Beshalach',
  'יתרו': 'Yisro', 'משפטים': 'Mishpatim', 'תרומה': 'Terumah', 'תצוה': 'Tetzaveh', 'תשא': 'Ki Sisa',
  'ויקהל': 'Vayakhel', 'פקודי': 'Pekudei', 'ויק"פ': 'Vayakhel-Pekudei', 'ויקה"פ': 'Vayakhel-Pekudei',
  'ויקרא': 'Vayikra', 'צו': 'Tzav', 'שמיני': 'Shemini', 'תזריע': 'Tazria', 'מצורע': 'Metzora', 'תזו"מ': 'Tazria-Metzora',
  'אחרי': 'Acharei', 'קדושים': 'Kedoshim', 'אמור': 'Emor', 'בהר': 'Behar', 'בחוקותי': 'Bechukosai',
  'במדבר': 'Bamidbar', 'נשא': 'Naso', 'בהעלותך': "Beha'aloscha", 'שלח': 'Shelach', 'קרח': 'Korach', 'קורח': 'Korach',
  'חוקת': 'Chukas', 'בלק': 'Balak', 'פנחס': 'Pinchas', 'מטות': 'Matos', 'מסעי': 'Masei', 'מטו"מ': 'Matos-Masei',
  'דברים': 'Devarim', 'ואתחנן': "Va'eschanan", 'עקב': 'Eikev', 'ראה': "Re'eh", 'שופטים': 'Shoftim',
  'תצא': 'Ki Seitzei', 'תבא': 'Ki Savo', 'תבוא': 'Ki Savo', 'נצבים': 'Nitzavim', 'וילך': 'Vayeilech', 'נצו"י': 'Nitzavim-Vayeilech',
  'האזינו': 'Haazinu', 'וזאת הברכה': 'Vezos HaBerachah', 'ברכה': 'Vezos HaBerachah',

  'ר"ה': 'Rosh Hashanah', "ו' תשרי": 'Vov Tishrei', 'ש"ת': 'Shabbos Shuvah', 'שבת תשובה': 'Shabbos Shuvah',
  'עשי"ת': 'Aseres Yemei Teshuvah', 'יוה"כ': 'Yom Kippur', 'יום הכיפורים': 'Yom Kippur', 'חה"ס': 'Sukkos', 'חג הסוכות': 'Sukkos',
  'הושע"ר': 'Hoshana Rabbah', 'שמע"צ–שמח"ת': 'Shemini Atzeres and Simchas Torah', 'שמח"ת': 'Simchas Torah',
  "ז' חשון": 'Zayin Cheshvan', 'ז\' מ"ח': 'Zayin Cheshvan', 'כ\' מ"ח': 'Chof Cheshvan', 'שק"מ כסלו': 'Shabbos Mevarchim Kislev',
  "ט' כסלו": 'Tes Kislev', 'יו"ד כסלו': 'Yud Kislev', 'י"ט כסלו': 'Yud Tes Kislev', 'חנוכה': 'Chanukah', 'זאת חנוכה': 'Zos Chanukah',
  'טבת': 'Teves', 'עשרה בטבת': 'Asarah BeTeves', 'כ"ד טבת': 'Chof Daled Teves', "כ'–כ\"ד טבת": 'Chof to Chof Daled Teves',
  'ר"ח שבט': 'Rosh Chodesh Shevat', 'יו"ד שבט': 'Yud Shevat', 'ט"ו בשבט': 'Tu BiShevat',
  'אדר': 'Adar', "ז' אדר": 'Zayin Adar', "פ' שקלים": 'Parshas Shekalim', "פ' זכור": 'Parshas Zachor', "פ' פרה": 'Parshas Parah',
  "פ' החודש": 'Parshas HaChodesh', 'החודש': 'Parshas HaChodesh', 'פה"ח': 'Parshas HaChodesh', 'פורים': 'Purim', 'פורים קטן': 'Purim Katan',
  'ניסן': 'Nissan', "ב' ניסן": 'Beis Nissan', 'שבת הגדול': 'Shabbos HaGadol', 'שה"ג': 'Shabbos HaGadol', 'ערב פסח': 'Erev Pesach',
  'ערב חה"פ': 'Erev Pesach', 'חה"פ': 'Pesach', 'שש"פ': 'Shevii Shel Pesach', 'ימים אחרונים דחג הפסח': 'The Last Days of Pesach',
  'אייר': 'Iyar', 'ל"ג בעומר': 'Lag BaOmer', 'ר"ח סיון': 'Rosh Chodesh Sivan', "ב' סיון": 'Beis Sivan', 'ערב חה"ש': 'Erev Shavuos',
  'חה"ש': 'Shavuos', 'י"ב סיון': 'Yud Beis Sivan', "ג' תמוז": 'Gimmel Tammuz', 'י"ב–י"ג תמוז': 'Yud Beis-Yud Gimmel Tammuz',
  'י"ז תמוז (נדחה)': 'Shivah Asar BeTammuz (postponed)', 'בין המצרים': 'Bein HaMetzarim', 'בין המצרים (מטות)': 'Bein HaMetzarim (Matos)',
  'מנ"א': 'Menachem Av', 'שבת חזון': 'Shabbos Chazon', 'שבת נחמו': 'Shabbos Nachamu', 'ט"ו באב': 'Tu BeAv',
  "כ' אב": 'Chof Av', 'כ"ף אב': 'Chof Av', 'אלול': 'Elul', 'ח"י אלול': 'Chai Elul',

  'פר"א': 'Pirkei Avos', 'פר"א פ"א': 'Pirkei Avos, Chapter 1', 'פר"א פ"ב': 'Pirkei Avos, Chapter 2', 'פר"א פ"ג': 'Pirkei Avos, Chapter 3',
  'פר"א פ"ד': 'Pirkei Avos, Chapter 4', 'פר"א פ"ה': 'Pirkei Avos, Chapter 5', 'פר"א פ"ו': 'Pirkei Avos, Chapter 6',
  'כל ישראל': 'Kol Yisrael', 'רבי חנניא בן עקשיא אומר': 'Rabbi Chananya ben Akashya',
  'לקולו"י': 'Likkutei Levi Yitzchak', 'אגה"ת': 'Igeres HaTeshuvah', 'בלה"ק': 'Hebrew',
  'ביאורים באגה"ת': 'Explanations on Igeres HaTeshuvah', 'הערות וביאורים לאגה"ת': 'Notes and Explanations on Igeres HaTeshuvah',
};

const LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת';
const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400];
const hebrewNumber = (text: string) =>
  [...text.replace(/["']/g, '')].reduce((sum, letter) => sum + (VALUES[LETTERS.indexOf(letter)] ?? NaN), 0);

function part(text: string): string {
  if (NAMES[text]) return NAMES[text];
  const [, base, letters] = text.match(/^(.*) ([א-ת"']+)$/) ?? [];
  if (!base) return text;
  const number = hebrewNumber(letters);
  if (Number.isNaN(number)) return text;
  if (base === 'פרק') return `Chapter ${number}`;
  if (!NAMES[base]) return text;
  return /\d$/.test(NAMES[base]) ? `${NAMES[base]} (${number})` : `${NAMES[base]} ${number}`;
}

export function englishName(title: string): string {
  const parts = title
    .replace('י"ב-י"ג', 'י"ב–י"ג').replace("כ'-כ\"ד", "כ'–כ\"ד").replace('שמע"צ-שמח"ת', 'שמע"צ–שמח"ת') // one day or date range each
    .split(/\s*-\s*/).map((text) => part(text.trim()));
  return parts.filter((name, i) => !(i > 0 && parts[i - 1].endsWith(name))).join(', ');
}
