/* «Зал» — данные программы и чистая логика: даты и цикл A/B, разгрузки, прогрессия весов,
   перерывы, калории и белок, разбор фраз о еде, проверка и миграции данных.
   Без DOM и Telegram: читает только глобальное состояние S (объявлено в app.js),
   поэтому тесты запускают этот файл в Node (tests/). */
const START = new Date(2026, 8, 28);        // пн первой недели
const CHECKPOINT = new Date(2026, 10, 23);  // первый контрольный замер; следующие — каждые 8 недель после пройденного
const cpDate = () => S.cfg.cpNext ? fromIso(S.cfg.cpNext) : CHECKPOINT;
const cpDue = () => today() >= cpDate() && S.cfg.cpDone !== iso(cpDate());
const START_WEIGHT = 90;
const SLOTS = {0: 0, 2: 1, 4: 2};           // Пн, Ср, Пт
const WD = ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];
const WD_FULL = ["Понедельник","Вторник","Среда","Четверг","Пятница","Суббота","Воскресенье"];
const MON = ["янв","фев","мар","апр","мая","июн","июл","авг","сен","окт","ноя","дек"];

const EX = {
  squat:   {name:"Приседания со штангой", sets:3, lo:8, hi:10, step:5, rest:"2 мин", kind:"w", def:40,
    tech:"Гриф на верхе трапеций, стопы на ширине плеч, носки чуть врозь.\nСадишься, отводя таз назад, до параллели бедра с полом. Колени по линии носков, спина ровная.\nВстаёшь, давя всей стопой.\nАльтернатива: гоблет-присед — гантель у груди."},
  bench:   {name:"Жим штанги лёжа", sets:3, lo:6, hi:8, step:2.5, rest:"2 мин", kind:"w", def:62.5,
    tech:"Лопатки сведены и прижаты к скамье, стопы в пол. Хват чуть шире плеч.\nОпускаешь гриф к низу груди, локти ~45° к корпусу, выжимаешь вверх."},
  latpd:   {name:"Тяга верхнего блока", sets:3, lo:10, hi:12, step:2.5, rest:"90 с", kind:"w", def:40,
    tech:"Хват чуть шире плеч, бёдра под валиком, корпус слегка отклонён назад.\nТянешь рукоять к верху груди, локти вниз и назад, сводишь лопатки. Отпускаешь медленно."},
  rdl:     {name:"Румынская тяга", sets:3, lo:10, hi:10, step:5, rest:"90 с", kind:"w", def:40,
    tech:"Колени чуть согнуты и не меняют угол.\nОтводишь таз назад, гриф скользит по ногам до середины голени. Спина прямая.\nВозвращаешься, подавая таз вперёд."},
  ohp:     {name:"Жим гантелей сидя вверх", sets:2, lo:10, hi:12, step:2, rest:"90 с", kind:"w", def:12,
    tech:"Спинка скамьи вертикально, поясница прижата.\nГантели у плеч, выжимаешь вверх, не блокируя локти, опускаешь до уровня ушей."},
  plank:   {name:"Планка", sets:3, lo:30, hi:45, step:5, rest:"45 с", kind:"t",
    tech:"Упор на предплечья, локти под плечами. Голова, плечи, пятки в одну линию.\nПресс и ягодицы напряжены, таз не провисает и не задран."},
  legpress:{name:"Жим ногами", sets:3, lo:10, hi:12, step:5, rest:"2 мин", kind:"w", def:80,
    tech:"Стопы на платформе на ширине плеч.\nОпускаешь до ~90° в коленях, поясница прижата к спинке.\nВыжимаешь, не выпрямляя колени до щелчка."},
  incline: {name:"Жим гантелей на наклонной", sets:3, lo:8, hi:10, step:2, rest:"90 с", kind:"w", def:16,
    tech:"Скамья под 30°.\nГантели опускаешь к краям груди, локти ~45° к корпусу, выжимаешь вверх."},
  row:     {name:"Тяга горизонтального блока", sets:3, lo:10, hi:12, step:2.5, rest:"90 с", kind:"w", def:40,
    tech:"Сидя, колени слегка согнуты, спина прямая.\nТянешь рукоять к низу живота, локти назад, лопатки вместе. Корпус не раскачиваешь."},
  lunge:   {name:"Выпады с гантелями", sets:3, lo:10, hi:10, step:2, rest:"90 с", kind:"w", def:10, per:"на ногу",
    tech:"Шаг вперёд, опускаешься до ~90° в обоих коленях, корпус вертикально.\nКолено над стопой, заднее почти у пола. Толкаешься передней пяткой.\nВес — одной гантели."},
  facepull:{name:"Face pull", sets:3, lo:15, hi:15, step:2.5, rest:"90 с", kind:"w", def:15,
    tech:"Канат на блоке на уровне глаз.\nТянешь к переносице, разводя концы каната, локти в стороны и вверх, лопатки сводишь в конце. Вес лёгкий.\nБез блока: разведения гантелей в наклоне 3×15."},
  kneeraise:{name:"Подъём коленей в висе", sets:3, lo:10, hi:15, step:0, rest:"60 с", kind:"b",
    tech:"Вис на турнике. Поднимаешь колени к груди, подкручивая таз.\nВниз медленно, без раскачки. Тяжело — делай на брусьях с упором локтями."},
};
const WORKOUTS = {A:["squat","bench","latpd","rdl","ohp","plank"], B:["legpress","incline","row","lunge","facepull","kneeraise"]};
/* Аналоги для замены. bar — штанга (для калькулятора блинов) */
Object.assign(EX, {
  goblet:{name:"Гоблет-присед", sets:3, lo:10, hi:12, step:2, rest:"90 с", kind:"w", def:16, tech:"Гантель вертикально у груди, локти вниз.\nСадишься между коленей до параллели, спина прямая, пятки на полу."},
  hack:{name:"Гакк-присед в тренажёре", sets:3, lo:10, hi:12, step:5, rest:"2 мин", kind:"w", def:60, tech:"Спина прижата к спинке, стопы на ширине плеч чуть впереди.\nОпускаешься до ~90° в коленях, встаёшь всей стопой."},
  smithsq:{name:"Присед в Смите", sets:3, lo:8, hi:10, step:5, rest:"2 мин", kind:"w", def:40, tech:"Стопы чуть впереди грифа. Таз назад и вниз до параллели, колени по линии носков."},
  dbbench:{name:"Жим гантелей лёжа", sets:3, lo:8, hi:10, step:2, rest:"2 мин", kind:"w", def:22, tech:"Лопатки сведены. Гантели опускаешь к краям груди, локти ~45°, выжимаешь, сводя вверху.\nВес — одной гантели."},
  smithbench:{name:"Жим лёжа в Смите", sets:3, lo:6, hi:8, step:2.5, rest:"2 мин", kind:"w", def:50, tech:"Гриф над низом груди. Лопатки сведены, локти ~45°, касание груди без отбива."},
  chestpress:{name:"Жим от груди в тренажёре", sets:3, lo:10, hi:12, step:5, rest:"90 с", kind:"w", def:40, tech:"Рукояти на уровне середины груди. Выжимаешь без блокировки локтей, назад — медленно."},
  pushup:{name:"Отжимания", sets:3, lo:10, hi:20, step:0, rest:"90 с", kind:"b", tech:"Тело прямое, руки чуть шире плеч, локти ~45°. Грудь почти касается пола.\nТяжело — с колен или от скамьи."},
  pullup:{name:"Подтягивания (гравитрон или с резинкой)", sets:3, lo:6, hi:10, step:0, rest:"2 мин", kind:"b", tech:"Хват чуть шире плеч. Тянешь грудь к перекладине, ведя локти вниз. Вниз — подконтрольно до прямых рук."},
  dbrow:{name:"Тяга гантели в наклоне", sets:3, lo:10, hi:12, step:2, rest:"90 с", kind:"w", def:22, per:"на руку", tech:"Колено и рука на скамье, спина прямая. Тянешь гантель к поясу, локоть вдоль корпуса."},
  tbar:{name:"Тяга Т-грифа", sets:3, lo:8, hi:10, step:2.5, rest:"2 мин", kind:"w", def:30, tech:"Наклон ~45°, спина прямая. Тянешь рукоять к низу груди, сводишь лопатки. Вес — блины на грифе."},
  machrow:{name:"Тяга в рычажном тренажёре", sets:3, lo:10, hi:12, step:5, rest:"90 с", kind:"w", def:40, tech:"Грудь прижата к упору. Тянешь локти назад, сводишь лопатки, отпускаешь медленно."},
  dbrdl:{name:"Румынская тяга с гантелями", sets:3, lo:10, hi:12, step:2, rest:"90 с", kind:"w", def:16, tech:"Как со штангой: колени чуть согнуты, таз назад, гантели скользят по ногам. Вес — одной гантели."},
  hipthrust:{name:"Ягодичный мост со штангой", sets:3, lo:10, hi:12, step:5, rest:"90 с", kind:"w", def:50, bar:true, tech:"Лопатки на скамье, гриф на тазе (с подушкой). Поднимаешь таз до прямой линии, сжимаешь ягодицы вверху."},
  hyper:{name:"Гиперэкстензия", sets:3, lo:12, hi:15, step:0, rest:"60 с", kind:"b", tech:"Валик под тазом. Наклон с прямой спиной, подъём до прямой линии, без переразгибания."},
  legcurl:{name:"Сгибание ног в тренажёре", sets:3, lo:10, hi:12, step:2.5, rest:"60 с", kind:"w", def:30, tech:"Колени у края скамьи. Сгибаешь до упора, опускаешь медленно, таз не отрывается."},
  machpress:{name:"Жим на плечи в тренажёре", sets:3, lo:10, hi:12, step:2.5, rest:"90 с", kind:"w", def:30, tech:"Рукояти на уровне плеч, спина прижата. Выжимаешь вверх без блокировки локтей."},
  arnold:{name:"Жим Арнольда", sets:2, lo:10, hi:12, step:2, rest:"60 с", kind:"w", def:12, tech:"Старт: гантели у груди ладонями к себе. Выжимая, разворачиваешь ладони вперёд."},
  bbohp:{name:"Жим штанги стоя", sets:3, lo:6, hi:8, step:2.5, rest:"2 мин", kind:"w", def:35, bar:true, tech:"Хват чуть шире плеч, пресс и ягодицы напряжены. Гриф по прямой над головой, без прогиба в пояснице."},
  incbb:{name:"Жим штанги на наклонной", sets:3, lo:6, hi:8, step:2.5, rest:"2 мин", kind:"w", def:40, bar:true, tech:"Скамья 30°. Гриф к верху груди, локти ~45°, лопатки сведены."},
  incmach:{name:"Жим на наклонной в тренажёре", sets:3, lo:10, hi:12, step:5, rest:"90 с", kind:"w", def:30, tech:"Рукояти на уровне верха груди. Выжимаешь без блокировки, назад медленно."},
  bulg:{name:"Болгарские сплит-приседы", sets:3, lo:8, hi:10, step:2, rest:"90 с", kind:"w", def:10, per:"на ногу", tech:"Задняя стопа на скамье. Приседаешь на передней ноге, корпус ровный, колено над стопой. Вес — одной гантели."},
  stepup:{name:"Зашагивания на платформу", sets:3, lo:10, hi:10, step:2, rest:"90 с", kind:"w", def:10, per:"на ногу", tech:"Ставишь всю стопу на платформу высотой ~колено, поднимаешься толчком этой ноги."},
  rdfly:{name:"Разведения гантелей в наклоне", sets:3, lo:12, hi:15, step:1, rest:"60 с", kind:"w", def:6, tech:"Наклон почти параллельно полу, локти чуть согнуты. Разводишь руки в стороны, сводишь лопатки."},
  revpec:{name:"Обратная бабочка", sets:3, lo:12, hi:15, step:2.5, rest:"60 с", kind:"w", def:20, tech:"Лицом к тренажёру, руки на уровне плеч. Разводишь назад, сводишь лопатки, медленно возвращаешь."},
  deadbug:{name:"Мёртвый жук", sets:3, lo:10, hi:12, step:0, rest:"45 с", kind:"b", per:"на сторону", tech:"Лёжа на спине, руки вверх, колени над тазом. Поясница прижата. Опускаешь противоположные руку и ногу."},
  abwheel:{name:"Ролик для пресса", sets:3, lo:8, hi:12, step:0, rest:"60 с", kind:"b", tech:"С колен. Укатываешься вперёд с прямой спиной, пока держишь пресс, возвращаешься за счёт пресса."},
  crunch:{name:"Скручивания на блоке", sets:3, lo:12, hi:15, step:2.5, rest:"60 с", kind:"w", def:30, tech:"На коленях, канат у головы. Скручиваешься, сближая рёбра и таз, бёдра неподвижны."},
  legraise:{name:"Подъём ног лёжа", sets:3, lo:12, hi:15, step:0, rest:"60 с", kind:"b", tech:"Поясница прижата, руки вдоль тела. Поднимаешь прямые ноги до вертикали, опускаешь медленно."},
  /* Добавления нового цикла: мышцы, которым не хватало прямой работы */
  seatcurl:{name:"Сгибание ног сидя", sets:3, lo:10, hi:12, step:2.5, rest:"90 с", kind:"w", def:30, tech:"Колени на оси тренажёра, валик бедра прижат. Сгибаешь до упора, возвращаешь 2–3 секунды."},
  latraise:{name:"Махи гантелями в стороны", sets:2, lo:12, hi:15, step:1, rest:"90 с", kind:"w", def:6, tech:"Локти чуть согнуты. Поднимаешь руки в стороны до уровня плеч, опускаешь медленно. Вес — одной гантели."},
  ohext:{name:"Разгибание на блоке из-за головы", sets:2, lo:10, hi:12, step:2.5, rest:"90 с", kind:"w", def:15, ss:"curl", tech:"Спиной к блоку, канат за головой, локти у головы. Разгибаешь руки вверх-вперёд, плечи неподвижны."},
  curl:{name:"Сгибание рук с гантелями", sets:2, lo:10, hi:12, step:1, rest:"90 с", kind:"w", def:8, tech:"Локти прижаты к корпусу. Поднимаешь гантели до плеч, опускаешь 2 секунды. Вес — одной гантели."},
  calf:{name:"Подъём на носки стоя", sets:3, lo:10, hi:15, step:5, rest:"60 с", kind:"w", def:40, tech:"Носки на краю платформы, колени прямые. Опускаешь пятки до растяжения, пауза, поднимаешься на носки."},
});
EX.squat.bar = true; EX.bench.bar = true; EX.rdl.bar = true;
const ALT = {
  squat:["goblet","hack","smithsq","legpress"], bench:["dbbench","smithbench","chestpress","pushup"], latpd:["pullup","machrow","dbrow"],
  rdl:["dbrdl","hipthrust","hyper","legcurl"], ohp:["machpress","arnold","bbohp"], plank:["deadbug","abwheel","kneeraise"],
  legpress:["hack","goblet","squat","smithsq"], incline:["incbb","incmach","dbbench"], row:["dbrow","tbar","machrow"],
  lunge:["bulg","stepup","goblet"], facepull:["rdfly","revpec"], kneeraise:["legraise","crunch","abwheel"],
  seatcurl:["legcurl","hyper"], latraise:["machpress","arnold"],
};
/* Изоляция: цель по запасу 0–1, прогрессия даже «на пределе» */
const ISO = new Set(["facepull","latraise","curl","ohext","calf","seatcurl","legcurl","rdfly","revpec","crunch","legraise","kneeraise"]);
const rirGoal = k => ISO.has(k) ? "0–1" : "1–2";
function altsFor(k){
  if (ALT[k]) return ALT[k].filter(x => EX[x]);
  const grp = Object.entries(ALT).find(([o, l]) => l.includes(k));
  return grp ? [grp[0], ...grp[1].filter(x => x !== k)].filter(x => EX[x]) : [];
}
const TECH2 = {
  goblet:"Гантель вертикально у груди двумя руками, локти смотрят вниз.\nСтопы чуть шире плеч, носки врозь. Садишься между коленей до параллели, корпус почти вертикально.\nВстаёшь, давя всей стопой, колени не заваливаются внутрь.\nОшибка: отрывать пятки и наклоняться вперёд.",
  hack:"Спина и плечи плотно прижаты к спинке, стопы на платформе на ширине плеч, чуть впереди.\nОпускаешься до ~90° в коленях, таз не отрываешь от спинки.\nВыжимаешь всей стопой, колени в конце не выпрямляешь до щелчка.\nОшибка: ставить стопы слишком низко — нагрузка уходит в колени.",
  smithsq:"Гриф на верхе трапеций, стопы на 10–20 см впереди грифа на ширине плеч.\nСнимаешь гриф поворотом кистей, садишься, отводя таз назад, до параллели.\nКолени по линии носков, спина ровная. Встаёшь всей стопой.\nПосле подхода обязательно заводишь крюки на стойки.",
  dbbench:"Ложишься с гантелями на бёдрах, перекатом поднимаешь их над грудью.\nЛопатки сведены и прижаты к скамье, стопы в пол.\nОпускаешь гантели к краям груди, локти ~45° к корпусу, выжимаешь, сводя гантели вверху.\nВес — одной гантели. Ошибка: разводить локти в стороны под 90°.",
  smithbench:"Лёжа под Смитом, гриф над низом груди. Лопатки сведены, стопы в пол.\nСнимаешь гриф поворотом кистей, опускаешь к низу груди, локти ~45°.\nКасание груди без отбива, выжимаешь вверх, не блокируя локти.\nПосле подхода заводишь крюки на стойки.",
  chestpress:"Высота сиденья — рукояти на уровне середины груди.\nСпина и лопатки прижаты к спинке, стопы в пол.\nВыжимаешь рукояти вперёд до почти прямых рук, локти не блокируешь.\nНазад медленно, 2–3 секунды, без удара грузом.",
  pushup:"Руки чуть шире плеч, тело — прямая линия от головы до пяток.\nОпускаешься, пока грудь почти не коснётся пола, локти ~45° к корпусу.\nВыжимаешь себя вверх, пресс и ягодицы напряжены.\nТяжело — с колен или руками на скамью. Ошибка: провисший таз.",
  pullup:"Хват сверху чуть шире плеч. В гравитроне колени на платформе: чем больше противовес, тем легче.\nТянешь грудь к перекладине, ведя локти вниз к рёбрам, лопатки сводишь.\nВниз подконтрольно до почти прямых рук.\nБез раскачки и рывков ногами.",
  dbrow:"Колено и рука одной стороны на скамье, вторая нога на полу. Спина прямая, параллельно полу.\nГантель висит под плечом. Тянешь её к поясу, локоть идёт вдоль корпуса.\nВверху сводишь лопатку, вниз — медленно до полного растяжения.\nОшибка: разворачивать корпус и тянуть рывком.",
  tbar:"Стопы по бокам грифа, колени чуть согнуты, наклон ~45°, спина прямая.\nТянешь рукоять к низу груди, локти назад вдоль корпуса.\nВверху сводишь лопатки, опускаешь медленно.\nВес — блины на грифе. Ошибка: округлять поясницу.",
  machrow:"Грудь прижата к упору, стопы в упорах.\nБерёшь рукояти, тянешь локти назад вдоль корпуса, сводишь лопатки.\nВозвращаешь медленно до полного растяжения спины.\nГрудь от упора не отрываешь, корпусом не помогаешь.",
  dbrdl:"Гантели перед бёдрами, колени чуть согнуты и не меняют угол.\nОтводишь таз назад, гантели скользят по ногам до середины голени.\nСпина прямая всё движение. Возвращаешься, подавая таз вперёд.\nВес — одной гантели. Ошибка: сгибать спину вместо таза.",
  hipthrust:"Лопатки на краю скамьи, гриф на тазе через подушку, стопы на ширине плеч.\nПоднимаешь таз до прямой линии от плеч до колен, голень в верхней точке вертикальна.\nВверху сжимаешь ягодицы на 1 с, подбородок прижат.\nОшибка: прогибать поясницу вместо работы ягодиц.",
  hyper:"Валик под тазом (не под животом), пятки упёрты.\nНаклоняешься с прямой спиной, руки на груди.\nПоднимаешься до прямой линии тела, без переразгибания назад.\nТяжело — делай медленнее; легко — возьми блин к груди.",
  legcurl:"Лёжа лицом вниз, колени чуть за краем скамьи, валик над пятками.\nСгибаешь ноги до упора, таз прижат к скамье.\nОпускаешь медленно, 2–3 секунды, не до полного удара грузом.\nОшибка: отрывать таз и помогать рывком.",
  machpress:"Сиденье так, чтобы рукояти были на уровне плеч. Спина прижата.\nВыжимаешь вверх, локти в конце не блокируешь.\nОпускаешь до уровня ушей, медленно.\nОшибка: прогибаться в пояснице и отрывать спину.",
  arnold:"Сидя, гантели у груди ладонями к себе, локти впереди.\nВыжимая вверх, разворачиваешь ладони вперёд и разводишь локти.\nВверху ладони вперёд, вниз — тем же путём обратно.\nДвижение плавное, спина прижата к спинке.",
  bbohp:"Гриф на груди, хват чуть шире плеч, стопы на ширине бёдер.\nПресс и ягодицы напряжены. Выжимаешь гриф по прямой, голову чуть убираешь назад и затем подаёшь под гриф.\nВверху гриф над серединой стопы. Опускаешь к верху груди.\nОшибка: прогибаться в пояснице.",
  incbb:"Скамья под 30°. Лопатки сведены и прижаты, стопы в пол.\nОпускаешь гриф к верху груди, локти ~45° к корпусу.\nВыжимаешь вверх над плечами, не блокируя локти.\nОшибка: слишком крутой наклон — работают плечи, а не грудь.",
  incmach:"Сиденье так, чтобы рукояти были на уровне верха груди.\nСпина и лопатки прижаты к спинке.\nВыжимаешь по дуге вверх-вперёд, локти не блокируешь.\nНазад медленно, без удара грузом.",
  bulg:"Задняя стопа подъёмом на скамье, передняя — на шаг впереди.\nОпускаешься вертикально вниз, пока заднее колено почти не коснётся пола.\nПереднее колено над стопой, корпус ровный. Встаёшь, толкаясь передней пяткой.\nВес — одной гантели. Сначала все повторы на одну ногу, потом на другую.",
  stepup:"Платформа примерно на высоте колена. Ставишь на неё всю стопу.\nПоднимаешься за счёт ноги на платформе, задняя только для равновесия.\nВверху выпрямляешься полностью, спускаешься медленно.\nВес — одной гантели. Ошибка: отталкиваться задней ногой.",
  rdfly:"Наклон почти параллельно полу, спина прямая, колени чуть согнуты.\nРуки с гантелями висят, локти слегка согнуты.\nРазводишь руки в стороны до уровня спины, сводишь лопатки.\nВес лёгкий, без раскачки корпусом.",
  revpec:"Сидя лицом к тренажёру, грудь у спинки, рукояти на уровне плеч.\nРуки почти прямые, разводишь их назад по дуге.\nВ конце сводишь лопатки, возвращаешь медленно.\nОшибка: тянуть трапециями и поднимать плечи к ушам.",
  deadbug:"Лёжа на спине, руки вверх, колени над тазом под 90°.\nПоясница прижата к полу всё время.\nОдновременно опускаешь противоположные руку и ногу почти до пола, возвращаешь.\nПотом другая пара. Медленно, на выдохе.",
  abwheel:"Стоишь на коленях (подложи коврик), ролик под плечами.\nУкатываешься вперёд, спина ровная, пресс напряжён, таз не провисает.\nКатишься только до точки, где держишь положение, и возвращаешься за счёт пресса.\nОшибка: прогиб в пояснице.",
  crunch:"На коленях лицом к блоку, канат у головы.\nСкручиваешься вниз, сближая рёбра и таз, бёдра неподвижны.\nВнизу пауза 1 с, вверх медленно.\nОшибка: тянуть руками и садиться на пятки.",
  legraise:"Лёжа на спине, руки вдоль тела, поясница прижата к полу.\nПоднимаешь прямые ноги до вертикали.\nОпускаешь медленно, не касаясь пола.\nТяжело — сгибай колени. Ошибка: отрывать поясницу.",
};
for (const k in TECH2) if (EX[k]) EX[k].tech = TECH2[k];
/* Группы мышц: до «|» — основные (подход = 1), после — вспомогательные (подход = 0,5) */
const MG = ["Грудь","Спина","Плечи","Квадрицепс","Ягодицы","Бицепс","Пресс","Трицепс","Бицепс бедра","Икры"];
const MUS = {
  squat:"3,4|6", bench:"0|2,7", latpd:"1|5", rdl:"4,8|1", ohp:"2|7", plank:"6|", legpress:"3|4", incline:"0|2,7", row:"1|5", lunge:"3,4|", facepull:"2|1", kneeraise:"6|",
  goblet:"3|4,6", hack:"3|4", smithsq:"3,4|", dbbench:"0|2,7", smithbench:"0|2,7", chestpress:"0|2,7", pushup:"0|7,6", pullup:"1|5", dbrow:"1|5", tbar:"1|5", machrow:"1|5",
  dbrdl:"4,8|1", hipthrust:"4|", hyper:"4|8,1", legcurl:"8|", machpress:"2|7", arnold:"2|7", bbohp:"2|7,6", incbb:"0|2,7", incmach:"0|2", bulg:"3,4|", stepup:"3,4|",
  rdfly:"2|1", revpec:"2|1", deadbug:"6|", abwheel:"6|1", crunch:"6|", legraise:"6|",
  seatcurl:"8|", latraise:"2|", ohext:"7|", curl:"5|", calf:"9|"
};
function muscleVolume(mon){
  const v = MG.map(() => 0), a = iso(mon), b = iso(addDays(mon, 6)); let unknown = 0;
  Object.entries(S.days).forEach(([ds, d]) => { if (ds < a || ds > b) return;
    Object.entries(d.ex || {}).forEach(([k, x]) => { const n = (x.r || []).length, m = MUS[k];
      if (!m){ unknown += n; return; }
      const [p, sec] = m.split("|");
      p.split(",").filter(Boolean).forEach(i => v[+i] += n); sec.split(",").filter(Boolean).forEach(i => v[+i] += n * 0.5);
    }); });
  return {v, unknown};
}
const DEF_WORKOUTS = JSON.parse(JSON.stringify(WORKOUTS));
const DEF_EX = JSON.parse(JSON.stringify(EX));
function applyProgram(){
  const exo = S.cfg.exo || {}, cex = S.cfg.cex || {};
  for (const k in DEF_EX) EX[k] = {...DEF_EX[k], ...(exo[k] || {})};
  for (const k in cex) EX[k] = {...cex[k], ...(exo[k] || {}), name: cleanText(cex[k].name, 60) || "Своё упражнение"};
  ["A","B"].forEach(w => { WORKOUTS[w] = ((S.cfg.prog && S.cfg.prog[w]) || DEF_WORKOUTS[w]).filter(k => EX[k]); });
}
function progOf(w){ return (S.cfg.prog && S.cfg.prog[w] ? S.cfg.prog[w] : DEF_WORKOUTS[w]).slice(); }
function plannedList(w, day){ const sub = (day && day.sub) || {}; return WORKOUTS[w].map(k => sub[k] && EX[sub[k]] ? sub[k] : k); }
/* Новый цикл после разгрузки недели 14: упражнения на мышцы, которым не хватало подходов */
const NEW_CYCLE = new Date(2027, 0, 4);
const NC_ADD = {A:[["ohp", ["latraise","ohext","curl"]]], B:[["lunge", ["seatcurl"]], ["facepull", ["latraise","calf"]]]};
const ncList = w => NC_ADD[w].flatMap(([, ks]) => ks).filter(k => k !== "calf" || S.ncCalf !== false);
function ncMissing(){ return ["A","B"].flatMap(w => NC_ADD[w].flatMap(([, ks]) => ks.filter(k => k !== "calf" && !progOf(w).includes(k)))); }
const ncOpen = () => !S.cfg.ncDone && ncMissing().length > 0;
const ncDue = () => ncOpen() && today() >= NEW_CYCLE && !isDeload(today()) && (!S.cfg.ncSnooze || iso(today()) >= S.cfg.ncSnooze);

/* Калькулятор блинов и разминки */
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25], BAR = 20;
function platesFor(wt){
  let side = (wt - BAR) / 2; if (side < 0) return null;
  const out = [];
  for (const p of PLATES){ while (side >= p - 1e-9){ out.push(p); side -= p; } }
  return {plates: out, rest: Math.round(side * 100) / 100};
}
function warmupFor(k, wt){
  const e = EX[k]; if (e.kind !== "w" || !(wt > 0)) return [];
  const rnd = x => { const s = e.bar ? 2.5 : (e.step || 1); return Math.max(e.bar ? BAR : s, Math.round(x / s) * s); };
  let sets = e.bar ? [[BAR, 10], [rnd(wt * .5), 8], [rnd(wt * .7), 4], [rnd(wt * .85), 2]] : [[rnd(wt * .5), 10], [rnd(wt * .75), 5]];
  if (e.bar && wt <= 35) sets = [[BAR, 10], [rnd(wt * .75), 5]];
  const seen = new Set();
  return sets.filter(([w]) => w < wt && !seen.has(w) && seen.add(w));
}
const PLAN_PCT = 0.005;  // темп снижения: 0,5% веса в неделю (пунктир на графике, коррекция калорий)
const P_PER_KG = 2.0;    // белок, г на кг веса, когда цель белка считается от веса

/* ================= ДАТЫ ================= */
const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const fromIso = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const diffDays = (a, b) => Math.round((Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()) - Date.UTC(b.getFullYear(),b.getMonth(),b.getDate()))/864e5);
const wday = d => (d.getDay()+6) % 7;
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const weekNo = d => Math.floor(diffDays(d, START)/7) + 1;
const isDeload = d => { const w = weekNo(d); return w > 0 && w % 7 === 0; };
/* Что показывать как «прошлый раз»: в обычную неделю — последнюю обычную тренировку, а не разгрузочную */
function shownLast(k, ds, deload){
  const any = lastEntry(k, ds); if (deload || !any || !isDeload(fromIso(any.ds))) return {last: any, lbl: "Прошлый раз:"};
  const w = lastEntry(k, ds, true); return w ? {last: w, lbl: "До разгрузки:"} : {last: any, lbl: "Прошлый раз:"};
}
const mondayOf = d => addDays(d, -wday(d));
function workoutFor(d){
  const s = SLOTS[wday(d)]; if (s === undefined) return null;
  const i = (weekNo(d)-1)*3 + s; return ((i % 2) + 2) % 2 === 0 ? "A" : "B";
}
function nextTraining(d){ for (let i=0;i<8;i++){ const x = addDays(d,i); if (workoutFor(x)) return x; } return d; }
const dShort = d => `${d.getDate()} ${MON[d.getMonth()]}`;
const dDM = d => `${pad(d.getDate())}.${pad(d.getMonth()+1)}`;
const fmt = n => n == null ? "—" : String(+(+n).toFixed(2)).replace(".", ",").replace("-", "−");
const f1 = n => n == null || isNaN(n) ? "—" : (+n).toFixed(1).replace(".", ",").replace(/^-0,0$/, "0,0").replace("-", "−");

/* ================= ЛОГИКА ================= */
const sortedDays = () => Object.keys(S.days).sort();
/* work = true: пропускать разгрузочные недели — прогрессия считается от последней обычной тренировки */
function lastEntry(key, beforeDs, work){
  const ds = sortedDays();
  for (let i = ds.length-1; i >= 0; i--){
    if (beforeDs && ds[i] >= beforeDs) continue;
    if (work && isDeload(fromIso(ds[i]))) continue;
    const e = S.days[ds[i]].ex && S.days[ds[i]].ex[key];
    if (e) return {ds: ds[i], ...e};
  }
  return null;
}
function entries(key){ return sortedDays().filter(ds => S.days[ds].ex && S.days[ds].ex[key]).map(ds => ({ds, ...S.days[ds].ex[key]})); }
const allHi = (key, r) => { const e = EX[key]; return r.length >= e.sets && r.slice(0, e.sets).every(x => x >= e.hi); };
const deloadW = w => Math.round(w*0.6/2.5)*2.5;
/* Пауза в упражнении: сила держится ~2–3 недели, «чувство веса» уходит быстрее.
   cut — насколько снизить вес в первую тренировку после паузы, n — за сколько тренировок вернуться к прежнему */
const GAP_RULES = [[10, 0, 0], [17, 0, 0], [28, .10, 1], [56, .20, 3], [1e9, .30, 4]];
const gapRule = g => { const i = GAP_RULES.findIndex(x => g <= x[0]); return {i, cut: GAP_RULES[i][1], n: GAP_RULES[i][2]}; };
const roundW = (key, w) => { const g = EX[key].step >= 2.5 ? 2.5 : (EX[key].step || 1); return Math.max(g, Math.round(w / g) * g); };
/* Состояние возврата: {g, cut, n, s, pre} — g дней паузы, s тренировок уже сделано после неё (0 = сегодня первая) */
function gapState(key, beforeDs){
  const all = entries(key).filter(x => x.ds < beforeDs); if (!all.length) return null;
  const g0 = diffDays(fromIso(beforeDs), fromIso(all[all.length-1].ds));
  const preOf = j => { for (let i = j; i >= 0; i--) if (!isDeload(fromIso(all[i].ds)) && all[i].wt != null) return all[i].wt; return null; };
  if (g0 > 10){ const r = gapRule(g0); return {g: g0, ...r, s: 0, pre: preOf(all.length-1)}; }
  /* сегодня без паузы — может, идёт возврат после недавней большой паузы */
  for (let j = all.length-1, s = 1; j > 0 && s <= 4; j--){
    const g = diffDays(fromIso(all[j].ds), fromIso(all[j-1].ds));
    if (g > 17){ const r = gapRule(g); return s <= r.n ? {g, ...r, s, pre: preOf(j-1)} : null; }
    if (!isDeload(fromIso(all[j].ds))) s++;
  }
  return null;
}
function suggest(key, beforeDs, deload){
  const e = EX[key], last = lastEntry(key, beforeDs, true) || lastEntry(key, beforeDs);
  if (!last || e.kind !== "w" || last.wt == null) return null;
  const hi = allHi(key, last.r), up = hi && (last.rir !== 0 || ISO.has(key)), t = up ? last.wt + e.step : last.wt;
  const base = {wt: deload ? deloadW(t) : t, up, hold: hi && !up};
  const gs = beforeDs && gapState(key, beforeDs);
  if (!gs || gs.pre == null) return base;
  if (gs.s === 0){
    if (!gs.cut) return {wt: deload ? deloadW(gs.pre) : gs.pre, up: false, hold: false, gap: gs};
    const w = roundW(key, gs.pre * (1 - gs.cut));
    return {wt: deload ? Math.min(w, deloadW(gs.pre)) : w, up: false, hold: false, gap: gs};
  }
  /* возврат шагами: если в прошлый раз было на пределе и не добрал повторы — не форсируем */
  if (deload || (last.rir === 0 && !hi)) return base;
  const target = Math.min(gs.pre, roundW(key, gs.pre * (1 - gs.cut * (1 - gs.s / gs.n))));
  return target >= base.wt ? {wt: target, up: true, hold: false, gap: gs, ret: true} : base;
}
function gapNote(key, sug){
  if (!sug || !sug.gap) return "";
  const {g, s, n, pre, cut} = sug.gap;
  if (s === 0 && !cut) return `Перерыв ${g} дн. — вес оставляем ${fmt(pre)} кг, без прибавки. Сила за такой срок не уходит, первые подходы могут ощущаться тяжелее.`;
  if (s === 0) return `Перерыв ${g} дн. — ${fmt(sug.wt)} кг вместо ${fmt(pre)} (−${Math.round(cut*100)}%). ${n === 1 ? `В следующий раз вернёмся к ${fmt(pre)} кг.` : `Вернёмся к ${fmt(pre)} кг за ${n} тренировки.`}`;
  return `Возврат после перерыва: шаг ${s} из ${n} → ${fmt(sug.wt)} кг${sug.wt >= pre ? " — прежний вес" : `, цель ${fmt(pre)} кг`}.`;
}
function adviceText(key, wt, r, deload, rir){
  const e = EX[key];
  if (deload) return "Разгрузочная неделя — прогрессию не считаем.";
  const up = allHi(key, r);
  if (e.kind === "w" && up && rir === 0 && !ISO.has(key)) return `Максимум, но на пределе → закрепи ${fmt(wt)} кг ещё раз`;
  if (!up && rir === 3) return `Запас большой → в следующий раз добери до ${e.sets}×${e.hi}`;
  if (e.kind === "w") return up ? `Все подходы на максимуме → в следующий раз ${fmt(wt + e.step)} кг` : `Оставь ${fmt(wt)} кг, добирай до ${e.sets}×${e.hi}`;
  if (e.kind === "t") return up ? "Держишь максимум → добавь 5 с" : `Цель: ${e.sets}×${e.hi} с`;
  return up ? "Максимум во всех подходах → добавь паузу вверху" : `Цель: ${e.sets}×${e.hi}`;
}
const e1rm = (wt, r) => Math.max(...r.map(x => wt*(1 + x/30)));
/* расчётный максимум записи с учётом веса на каждый подход (ws) */
const e1x = x => x.ws ? Math.max(...x.r.map((r, i) => (x.ws[i] ?? x.wt) * (1 + r / 30))) : e1rm(x.wt, x.r);
function targetText(e, deload){
  const sets = deload ? Math.max(e.sets-1,1) : e.sets;
  const reps = e.lo === e.hi ? e.lo : `${e.lo}–${e.hi}`;
  return `${sets} × ${reps}${e.kind==="t" ? " с" : ""}${e.per ? " " + e.per : ""}`;
}
function entryText(key, en){
  if (!en) return "—";
  const r = en.r.join(" ");
  if (en.ws && EX[key].kind === "w") return en.ws.map((w, i) => `${fmt(w)}×${en.r[i]}`).join(", ") + " кг";
  return en.wt != null && EX[key].kind === "w" ? `${fmt(en.wt)} кг × ${r}` : (EX[key].kind === "t" ? `${r} с` : r);
}
const sessionsIn = (a, b) => Object.keys(S.days).filter(ds => S.days[ds].done && ds >= iso(a) && ds <= iso(b)).length;
const totalSessions = () => Object.values(S.days).filter(d => d.done).length;
function bodyAvg(field, from, to){
  const v = Object.keys(S.body).filter(ds => ds >= iso(from) && ds <= iso(to) && S.body[ds][field] != null).map(ds => S.body[ds][field]);
  return v.length ? {avg: v.reduce((a,b)=>a+b,0)/v.length, n: v.length} : {avg:null, n:0};
}
const lastBody = field => { const k = Object.keys(S.body).filter(ds => S.body[ds][field] != null).sort(); return k.length ? {ds:k[k.length-1], v:S.body[k[k.length-1]][field]} : null; };
const firstBody = field => { const k = Object.keys(S.body).filter(ds => S.body[ds][field] != null).sort(); return k.length ? {ds:k[0], v:S.body[k[0]][field]} : null; };

function isPR(key, ds){
  const cur = S.days[ds] && S.days[ds].ex && S.days[ds].ex[key]; if (!cur) return false;
  const prev = entries(key).filter(x => x.ds < ds); if (!prev.length) return false;
  if (EX[key].kind === "w") return cur.wt > Math.max(...prev.map(x => x.wt)) || e1x(cur) > Math.max(...prev.map(e1x)) + 0.05;
  return Math.max(...cur.r) > Math.max(...prev.map(x => Math.max(...x.r)));
}
/* Плато: 3+ тренировки подряд без роста (расчётный максимум или лучший подход), разгрузку не считаем */
function plateau(k){
  const e = EX[k]; if (!e) return null;
  const list = entries(k).filter(x => !isDeload(fromIso(x.ds)) && x.r && x.r.length && (e.kind !== "w" || x.wt > 0));
  for (let i = list.length - 1; i > 0; i--) if (diffDays(fromIso(list[i].ds), fromIso(list[i-1].ds)) > 17){ list.splice(0, i); break; }
  if (list.length < 4) return null;
  const m = x => e.kind === "w" ? e1x(x) : Math.max(...x.r);
  let n = 0;
  for (let i = list.length - 1; i > 0; i--){
    if (m(list[i]) > Math.max(...list.slice(0, i).map(m)) * 1.005) break;
    n++;
  }
  const last = list[list.length - 1];
  return n >= 3 && !(e.kind === "w" && allHi(k, last.r)) ? {n, last} : null;
}
const plTr = n => n % 10 === 1 && n % 100 !== 11 ? "тренировка" : [2,3,4].includes(n % 10) && ![12,13,14].includes(n % 100) ? "тренировки" : "тренировок";
function plateauTip(k){
  const e = EX[k], p = plateau(k); if (!p) return "";
  const head = `${p.n} ${plTr(p.n)} подряд без роста.`;
  if (e.kind === "w") return `${head} Варианты: одна лёгкая тренировка на ${fmt(deloadW(p.last.wt))} кг; другой диапазон — ${e.hi + 2}–${e.hi + 4} повторов с весом ${fmt(Math.round(p.last.wt * 0.9 / 2.5) * 2.5)} кг; или замена на похожее упражнение (⇄ в карточке).`;
  return `${head} Замедли опускание до 3 секунд или добавь паузу в верхней точке. Не помогает — замени упражнение.`;
}
const prCount = () => Object.keys(EX).reduce((n, k) => n + entries(k).filter(x => isPR(k, x.ds)).length, 0);
function weekStreak(){
  let m = mondayOf(today());
  if (sessionsIn(m, addDays(m,6)) < 3) m = addDays(m, -7);
  let n = 0;
  while (m >= START && sessionsIn(m, addDays(m,6)) >= 3){ n++; m = addDays(m, -7); }
  return n;
}
const planWeight = d => diffDays(d, START) < 0 ? null : +(START_WEIGHT * Math.pow(1 - PLAN_PCT, diffDays(d, START) / 7)).toFixed(2);
/* Вес для расчётов недели: среднее за 7 дней до понедельника — цифры не скачут внутри недели */
function wRef(){
  const mon = mondayOf(today()), a = bodyAvg("w", addDays(mon, -7), addDays(mon, -1));
  if (a.avg) return a.avg;
  const l = lastBody("w"); return l ? l.v : START_WEIGHT;
}
const planRate = () => +(PLAN_PCT * wRef()).toFixed(2);  // кг в неделю
const planDef = () => Math.round(planRate() * 7700 / 7 / 10) * 10; // дефицит, ккал в день
const MEAL_NAMES = ["Завтрак","Обед","Перекус","Ужин"];
const KBJU_DEF = {k:2300, p:160, f:75, c:245};
const SHAKE = {n:"Протеин на молоке 2,5%", q:1, b:[244, 29.5, 7.8, 14.2], note:"1 скуп + 250 мл"};
const norm = s => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9%., ]/g, " ");
const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const r1 = x => Math.round(x * 10) / 10;
const n1 = x => fmt(r1(x));
const MEAL_ACC = ["завтрак","обед","перекус","ужин"];
function curMeal(){ return S.fmeal != null && Date.now() - (S.fmealAt || 0) < 30 * 60e3 ? S.fmeal : autoMeal(); }
/* Цели на день. Белок по умолчанию — 2,0 г/кг веса, углеводы — остаток калорий.
   d — дата: в разгрузочную неделю с включённой «неделей на поддержке» калории = поддержка */
const kbju = d => {
  const T = Object.assign({}, KBJU_DEF, S.cfg.kbju || {}), cOf = () => Math.max(0, Math.round((T.k - T.p * 4 - T.f * 9) / 4));
  if (S.cfg.pAuto !== false){ T.p = Math.round(P_PER_KG * wRef() / 5) * 5; T.c = cOf(); T.pAuto = true; }
  if (d && S.cfg.dbreak && isDeload(d)){ const est = tdeeEstimate(); if (est.tdee){ T.k = Math.round(est.tdee / 50) * 50; T.c = cOf(); T.dbreak = true; } }
  return T;
};
function entryTotals(e){ const m = e.g != null ? e.g / 100 : (e.q || 1); return e.b.map(x => x * m); }
function dayTotals(ds){
  const t = [0,0,0,0];
  (S.food[ds] || []).forEach(e => entryTotals(e).forEach((x, i) => t[i] += x));
  return t;
}
function autoMeal(){
  const h = new Date().getHours() + new Date().getMinutes()/60;
  return h < 11 ? 0 : h < 15.5 ? 1 : h < 18 ? 2 : 3;
}
function scoreLocal(q, pool0, noFreq){
  const SYN = {"шаверма":"шаурма","курочка":"кур","цыпленок":"кур","филе":"груд","кура":"кур","яйца":"яйц","яйцо":"яйц","яйцами":"яйц","свинья":"свин","яичница":"яичн","глазунья":"яичн","котлеты":"котлет","макарошки":"макарон","спагетти":"спагет","паста":"паст","сушки":"сушк","суши":"суш","картошка":"картоф","картофан":"картоф","пюрешка":"пюре","колбаска":"колбас","сосиска":"сосис","газировка":"газир","кола":"газир","минералка":"газир"};
  const stem = w => w.length >= 6 ? w.slice(0, w.length - 2) : w.length === 5 ? w.slice(0, 4) : w;
  const words = norm(q).split(/\s+/).filter(Boolean).map(w => SYN[w] || w); if (!words.length) return [];
  const pool = pool0 || S.my.map(x => ({...x, src:"my"})).concat(FOOD_DB);
  const scored = [];
  for (const it of pool){
    const nn = norm(it.n + (it.kw ? " " + it.kw : "")), toks = nn.split(/[\s(),/]+/);
    let ok = true, score = 0, exact = true;
    for (const w of words){
      if (toks.some(t => t.startsWith(w))) score += 3;
      else if (toks.some(t => t.startsWith(stem(w)))) score += 2;
      else if (nn.includes(stem(w))){ score += 1; exact = false; }
      else { ok = false; break; }
    }
    if (!ok) continue;
    if (nn.startsWith(words[0])) score += 3;
    if (toks[0] && toks[0].startsWith(stem(words[0]))) score += 2;
    if (it.src === "my") score += 2;
    if (!noFreq) score += Math.min(S.freq[it.n] || 0, 10) * 0.5;
    scored.push([score, it, exact, toks[0] === words[0] ? 1 : 0]);
  }
  /* При равном счёте — порядок в базе: в каждом разделе сначала базовые продукты («Яйцо куриное», «Рис белый варёный»), потом блюда */
  return scored.sort((a, b) => b[0] - a[0] || b[3] - a[3] || (dbIdx.get(a[1].n) ?? 1e9) - (dbIdx.get(b[1].n) ?? 1e9) || a[1].n.length - b[1].n.length);
}
/* Порядок в базе по названию (первое вхождение); шейк из подсказок — самый частый, он первый */
const dbIdx = new Map([[SHAKE.n, -1]]);
FOOD_DB.forEach((it, i) => { if (!dbIdx.has(it.n)) dbIdx.set(it.n, i); });
function searchLocal(q){ return scoreLocal(q).slice(0, 15).map(x => x[1]); }

/* ===== Ввод одной фразой: «2 яйца, 150 г гречки, протеин» ===== */
const NUMW = {"один":1,"одна":1,"одно":1,"одну":1,"два":2,"две":2,"три":3,"четыре":4,"пять":5,"шесть":6,"пол":0.5,"половина":0.5,"половинка":0.5,"полтора":1.5,"полторы":1.5};
const UNITW = /^(шт|штук[а-я]*|штуч[а-я]*|порц[а-я]*|ломт[а-я]*|кус(ок|ка|ков|ки|очек|очка|очков)|стакан[а-я]*|ложк[а-я]*|тарел[а-я]*|банк[а-я]*|пачк[а-я]*|скуп[а-я]*|чашк[а-я]*|кружк[а-я]*|бокал[а-я]*|горст[а-я]*|шампур[а-я]*|бутыл[а-я]*|дольк[а-я]*|филе)$/;
const GRAMW = /^(кг|г|гр|грамм[а-я]*|мл|л)$/;
function parseAmt(txt){
  txt = String(txt).replace(/½/g, " 0.5 ").replace(/¼/g, " 0.25 ").replace(/¾/g, " 0.75 ").replace(/(\d+)\s*\/\s*(\d+)/g, (m0, a1, b1) => +b1 ? " " + String(+(a1 / b1).toFixed(2)) + " " : m0);
  const tk = norm(txt).split(/\s+/).filter(Boolean), rest = [];
  let g = null, n = null, u = null;
  for (let i = 0; i < tk.length; i++){
    const w = tk[i], free = g == null && n == null;
    const mg = w.match(/^(\d+(?:[.,]\d+)?)(кг|г|гр|мл|л)$/);
    const num = /^\d+(?:[.,]\d+)?$/.test(w) ? parseFloat(w.replace(",", ".")) : (NUMW[w] ?? null);
    if (free && mg){ g = parseFloat(mg[1].replace(",", ".")) * (/^(кг|л)$/.test(mg[2]) ? 1000 : 1); continue; }
    if (free && num != null){
      const nx = tk[i + 1] || "";
      if (GRAMW.test(nx)){ g = num * (/^(кг|л)$/.test(nx) ? 1000 : 1); i++; continue; }
      n = num; if (UNITW.test(nx)){ u = nx; i++; } continue;
    }
    if (free && UNITW.test(w) && w !== "филе"){ n = 1; u = w; continue; }
    rest.push(w);
  }
  while (rest.length && /^(и|с|со)$/.test(rest[rest.length - 1])) rest.pop();
  while (rest.length && /^(и)$/.test(rest[0])) rest.shift();
  return {g, n, u, rest};
}
function unitG(it, u){
  const por = it.por || [];
  const per = ([l, g]) => { const m = norm(l).match(/^(\d+(?:[.,]\d+)?) /); return m ? g / parseFloat(m[1].replace(",", ".")) : g; };
  const preset = l => /^\d+(?:[.,]\d+)? ?(г|мл)$/.test(norm(l).trim());
  if (u){ const st = norm(u).slice(0, 3); const p = por.find(([l]) => norm(l).includes(st)); if (p) return per(p); }
  const p = por.find(([l]) => / шт/.test(" " + norm(l))) || por.find(([l]) => !preset(l));
  return p ? per(p) : null;
}
const parsePool = () => S.my.map(x => ({...x, src:"my"})).concat([{...SHAKE, kw:"шейк протеин коктейль", src:"db"}], FOOD_DB);
function parsePart(txt){
  const a = parseAmt(txt), q = a.rest.join(" ");
  if (!q) return null;
  const sc = scoreLocal(q, parsePool());
  if (!sc.length) return {txt, miss:true};
  const [top, it, exact] = sc[0], alt = sc[1];
  const amb = !!alt && alt[0] === top && Math.abs(alt[1].b[0] - it.b[0]) > it.b[0] * 0.15;
  let g = null, qn = null, def = false;
  if (it.q != null && !(it.por && it.por.length)) qn = a.n || 1;
  else if (a.g != null) g = a.g;
  else { const pu = unitG(it, a.u); if (pu) g = (a.n || 1) * pu; else { g = 100 * (a.n || 1); def = true; } }
  const lbl = a.g != null || qn != null ? "" : a.n != null ? `${fmt(a.n)} ${a.u || ((it.por || []).some(([l]) => / шт/.test(" " + norm(l))) ? "шт" : "порц.")} · ` : "";
  return {txt, it, g, q: qn, lbl, sure: exact && !def && !amb};
}
function splitPhrase(q){
  return q.split(/[,;\n+]+/).map(x => x.trim()).filter(Boolean).flatMap(p => {
    if (!/ и /i.test(p)) return [p];
    const whole = parsePart(p); if (whole && !whole.miss && whole.sure) return [p];
    return p.split(/ и /i).map(x => x.trim()).filter(Boolean);
  });
}
function phraseParse(q){
  const parts = splitPhrase(q || ""); if (!parts.length) return null;
  if (parts.length === 1){ const a = parseAmt(parts[0]); if ((a.g == null && a.n == null) || !a.rest.length) return null; }
  const items = parts.map(parsePart).filter(Boolean);
  if (S.fpOver && S.fpOver.q === q) items.forEach((x, i) => { const o = S.fpOver[i]; if (o && !x.miss){ x.g = o.g; x.q = o.q; x.m = o.m; x.lbl = ""; x.sure = true; } });
  return items.length ? items : null;
}
const setKcal = st => Math.round(st.items.reduce((a, e) => a + entryTotals(e)[0], 0));
function buildFreq(){
  S.freq = {};
  const lim = iso(addDays(today(), -30));
  Object.keys(S.food).filter(ds => ds >= lim).forEach(ds => S.food[ds].forEach(e => { S.freq[e.n] = (S.freq[e.n] || 0) + 1; }));
}
function frequent(){
  const seen = Object.entries(S.freq).sort((a, b) => b[1] - a[1]).map(x => x[0]).filter(n => n !== SHAKE.n);
  const out = [];
  for (const n of seen){
    let last = null;
    for (const ds of Object.keys(S.food).sort().reverse()){ last = S.food[ds].find(e => e.n === n); if (last) break; }
    if (last) out.push(last);
    if (out.length >= 6) break;
  }
  return out;
}
/* Полный ли день записей еды: отметка вручную, иначе авто — 3+ приёма пищи и от 1000 ккал */
const dayAuto = ds => new Set((S.food[ds] || []).map(e => e.m)).size >= 3 && dayTotals(ds)[0] >= 1000;
function dayComplete(ds){ const f = S.fc[ds]; return f === 1 ? dayTotals(ds)[0] >= 600 : f === 0 ? false : dayAuto(ds); }
function tdeeEstimate(){
  const t = today(), from = addDays(t, -28);
  const days = Object.keys(S.food).filter(ds => ds >= iso(from) && ds < iso(t) && dayComplete(ds)).map(ds => dayTotals(ds)[0]);
  const ws = Object.keys(S.body).filter(ds => ds >= iso(from) && S.body[ds].w != null).sort();
  if (days.length < 10 || ws.length < 6) return {need: Math.max(0, 10 - days.length), wneed: Math.max(0, 6 - ws.length)};
  const xs = ws.map(ds => diffDays(fromIso(ds), from)), ys = ws.map(ds => S.body[ds].w);
  /* Наклон по Тейлу — Сену: медиана наклонов всех пар. Один «водяной» скачок веса его почти не двигает */
  const sl = [];
  for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) if (xs[j] !== xs[i]) sl.push((ys[j] - ys[i]) / (xs[j] - xs[i]));
  sl.sort((a, b) => a - b);
  const h2 = sl.length >> 1, slope = !sl.length ? 0 : sl.length % 2 ? sl[h2] : (sl[h2 - 1] + sl[h2]) / 2;
  const avg = days.reduce((a, b) => a + b, 0) / days.length;
  return {tdee: Math.round((avg - slope * 7700) / 10) * 10, avg: Math.round(avg), n: days.length, rate: slope * 7};
}

/* Что съесть на остаток дня: до трёх вариантов (один продукт или пара) под оставшиеся калории и белок */
const REST_C = [["Куриная грудка варёная",150],["Индейка филе (готовое)",150],["Творог 5%",200],["Творог 0%",200],["Йогурт греческий 2%",250],["Яйцо куриное",110],["Тунец консервированный в собственном соку",140],["Лосось / сёмга (готовый)",150],["Говядина тушёная",200],
  ["Гречка варёная",200],["Рис белый варёный",200],["Картофель варёный",250],["Овсяная каша на воде",250],["Хлеб цельнозерновой",60],["Банан",120],["Яблоко",180],["Салат из свежих овощей с маслом",200],["Кефир 1%",250]];
function restOptions(T, tot){
  const rk = T.k - tot[0], rp = Math.max(0, T.p - tot[1]); if (rk < 150) return [];
  const one = REST_C.map(([n, g]) => { const it = FOOD_DB.find(x => x.n === n); return it ? {items:[{n, b:it.b, g}], k:it.b[0] * g / 100, p:it.b[1] * g / 100, f:it.b[2] * g / 100} : null; }).filter(Boolean);
  one.push({items:[{n:SHAKE.n, b:SHAKE.b, q:1}], k:SHAKE.b[0], p:SHAKE.b[1], f:SHAKE.b[2]});
  const all = one.slice();
  const isP = o => o.p / Math.max(o.k, 1) > 0.07;   // белковый продукт: больше 28% калорий из белка
  for (let i = 0; i < one.length; i++) for (let j = i + 1; j < one.length; j++) if (isP(one[i]) !== isP(one[j])) all.push({items:one[i].items.concat(one[j].items), k:one[i].k + one[j].k, p:one[i].p + one[j].p, f:one[i].f + one[j].f});
  const rf = T.f - tot[2];
  const tk = Math.min(rk, 650), tp = Math.min(rp, 50);   // цель на один приём пищи, а не на весь остаток
  const sc = o => Math.abs(tp - o.p) * 4 + Math.abs(tk - o.k) * 0.5 + Math.max(0, o.f - Math.max(rf, 10)) * 6;
  const ok = all.filter(o => o.k <= tk + 40).sort((a, b) => sc(a) - sc(b));
  const res = [], used = new Set();
  for (const o of ok){ const key = o.items[0].n; if (used.has(key)) continue; used.add(key); res.push(o); if (res.length === 3) break; }
  return res;
}
/* Раз в неделю: цель калорий по реальной поддержке (тренд веса), шаг не больше 250 ккал */
function calAdj(){
  const est = tdeeEstimate(); if (!est.tdee) return null;
  const T = kbju(), wk = iso(mondayOf(today()));
  if (S.cfg.adjWk === wk) return null;
  if (S.cfg.dbreak && isDeload(today())) return null;
  const want = Math.round((est.tdee - planDef()) / 50) * 50;
  const k = Math.max(1700, Math.min(T.k + 250, Math.max(T.k - 250, want)));
  return Math.abs(k - T.k) >= 100 ? {k, diff: k - T.k, est, wk} : null;
}

/* ===== Кардио: интервалы, ровный темп или прогулка; хранится в дне тренировки (day.cardio) ===== */
const CT = {i:"интервалы", s:"ровный темп", w:"прогулка"};
const cardioText = c => `${c.min} мин${c.t === "i" && c.r ? `, ${c.r} раундов` : ""}${c.t && c.t !== "i" ? `, ${CT[c.t]}` : ""}`;
function lastCardio(beforeDs, t){
  const ds = Object.keys(S.days).filter(x => x < beforeDs && S.days[x].cardio && (!t || S.days[x].cardio.t === t)).sort();
  return ds.length ? S.days[ds[ds.length - 1]].cardio : null;
}
function cardioDefault(d, rest){
  if (rest) return lastCardio(iso(d), "w") || {min:30, t:"w"};
  if (isDeload(d)) return {min:12, t:"s"};
  return lastCardio(iso(d), "i") || {min:12, r:6, t:"i"};
}
function cpReport(){
  const t = today(), days = diffDays(t, START), weeks = Math.max(1, days / 7);
  const s0 = bodyAvg("w", addDays(START, -3), addDays(START, 3)), a0 = s0.avg ?? START_WEIGHT;
  const a1 = bodyAvg("w", addDays(t, -6), t).avg ?? (lastBody("w") || {}).v ?? null;
  const loss = a1 != null ? (a0 - a1) / weeks : null;
  const rows = [["Вес, кг (среднее 7 дней)", a0, a1, "w"]];
  GIRTHS.forEach(([f, n]) => { const fi = firstBody(f), l = lastBody(f); if (l) rows.push([n + ", см", fi && fi.ds !== l.ds ? fi.v : null, l.v, f]); });
  const waist = rows.find(r => r[3] === "t"), dWaist = waist && waist[1] != null ? waist[2] - waist[1] : null;
  const planned = Math.floor(days / 7) * 3 + [0,2,4].filter(o => o < days % 7).length, done = sessionsIn(START, addDays(t, -1));
  const fdays = Object.keys(S.food).filter(ds => ds >= iso(START) && ds < iso(t) && dayTotals(ds)[0] >= 800).length, fspan = Math.max(1, diffDays(t, fromIso(Object.keys(S.food).sort()[0] || iso(t))));
  const str = [...new Set([...WORKOUTS.A, ...WORKOUTS.B])].filter(k => EX[k] && EX[k].kind === "w").map(k => {
    const l = entries(k).filter(x => !isDeload(fromIso(x.ds)) && x.wt > 0); if (l.length < 2) return null;
    const a = e1x(l[0]), b = e1x(l[l.length - 1]); return {k, a: l[0], b: l[l.length - 1], pct: Math.round((b - a) / a * 100)};
  }).filter(Boolean).sort((x, y) => y.pct - x.pct);
  let verdict, cls;
  const wN = a1 ?? a0, lo = 0.0035 * wN, hi = 0.009 * wN, band = `(−${f1(0.004 * wN)}…−${f1(0.008 * wN)}, это 0,4–0,8% веса)`;
  if (loss == null){ verdict = "Мало замеров веса, чтобы оценить темп. Взвешивайся каждое утро — к следующему замеру будет точная картина."; cls = "muted"; }
  else if (loss < lo && dWaist != null && dWaist <= -1){ verdict = `Вес почти стоит (−${f1(loss)} кг/нед), но талия ${sgn(dWaist)} см: жир уходит, мышцы растут. Можно ничего не менять или срезать 100–150 ккал.`; cls = "good"; }
  else if (loss < lo){ verdict = `Темп −${f1(Math.max(loss, 0))} кг/нед — медленнее плана ${band}. Срежь 150–200 ккал или добавь 2–3 тыс. шагов в день.`; cls = "warn"; }
  else if (loss > hi){ verdict = `Темп −${f1(loss)} кг/нед — быстрее плана. Есть риск терять мышцы и силу: добавь 150–200 ккал.`; cls = "warn"; }
  else { verdict = `Темп −${f1(loss)} кг/нед — точно в плане ${band}. Ничего не меняй.`; cls = "good"; }
  const extra = [];
  if (planned && done / planned < 0.8) extra.push(`Тренировок ${done} из ${planned} — регулярность сейчас главный резерв.`);
  if (fdays / fspan < 0.6) extra.push(`Еда записана ${fdays} из ${fspan} дней — оценка калорий неточная.`);
  return {weeks: Math.round(weeks), rows, loss, dWaist, planned, done, fdays, fspan, str, verdict, cls, extra};
}
function recTot(r){ const t = [0,0,0,0]; let g = 0; r.items.forEach(x => { g += x.g || 0; x.b.forEach((v, i) => t[i] += v * (x.g || 0) / 100); }); return {t, g}; }
/* В блюде нужны продукты до готовки: сырое и сухое выше, готовое ниже */
const rawBonus = n => (/сыр(ой|ая|ое|ые)\b|сырой вес|сухой вес|\(сух|свеж|репчат/i.test(n) ? 3 : 0) - (/готов|вар[её]н|жарен|туш[её]н|с маслом|запеч|копч|гриль|отварн|пашот|фарширов|бенедикт|омлет|\(боул\)|кисло-сладк/i.test(n) ? 3 : 0);
function recPick(q){
  const sc = scoreLocal(q, null, true); if (!sc.length) return [];
  const top = sc[0][0];
  return sc.filter(x => x[0] >= top - 4).map(x => [x[0] + rawBonus(x[1].n), x[1]]).sort((a, b) => b[0] - a[0] || (dbIdx.get(a[1].n) ?? 1e9) - (dbIdx.get(b[1].n) ?? 1e9) || a[1].n.length - b[1].n.length).map(x => x[1]);
}
function recParse(q){
  return splitPhrase(q).map(part => {
    const a = parseAmt(part), rest = a.rest.join(" "); if (!rest) return null;
    const cand = recPick(rest), byPiece = a.n != null && a.g == null && !a.u;
    const it = (byPiece && cand.slice(0, 4).find(x => (x.por || []).some(([l]) => / шт/.test(" " + norm(l))))) || cand[0];
    if (!it) return {txt: part, miss: true};
    const pu = a.g == null ? unitG(it, a.u) : null;
    return {it, g: a.g != null ? a.g : pu ? (a.n || 1) * pu : 100 * (a.n || 1)};
  }).filter(Boolean);
}

/* ================= OPEN FOOD FACTS ================= */
const OFF_FIELDS = "code,product_name,product_name_ru,brands,nutriments,serving_quantity,quantity";
function offMap(p){
  const nu = p.nutriments || {};
  let k = nu["energy-kcal_100g"]; if (k == null && nu["energy_100g"] != null) k = nu["energy_100g"] / 4.184;
  if (k == null) return null;
  const name = cleanText(p.product_name_ru || p.product_name, 120); if (!name) return null;
  const por = []; const sq = parseFloat(p.serving_quantity); if (sq > 0) por.push([`порция ${Math.round(sq)} г`, Math.round(sq)]);
  const pk = parseFloat(p.quantity); if (pk > 0 && /г|g|мл|ml/i.test(p.quantity || "") && pk !== sq) por.push([`упаковка ${Math.round(pk)} г`, Math.round(pk)]);
  const b = [r1(+k), r1(+(nu.proteins_100g || 0)), r1(+(nu.fat_100g || 0)), r1(+(nu.carbohydrates_100g || 0))];
  if (!validB(b)) return null;   // нереальные КБЖУ из базы (опечатки в карточках) не берём
  return {n:name, brand:cleanText((p.brands || "").split(",")[0], 60), b, por, src:"off", code:cleanText(p.code, 20)};
}

/* ================= ГЛАВНЫЙ: Сегодня ================= */
function weekSummary(mon){
  const end = addDays(mon, 6), t = today(), T = kbju();
  const n = sessionsIn(mon, end);
  const fd = Object.keys(S.food).filter(ds => ds >= iso(mon) && ds <= iso(end) && ds <= iso(t)).map(dayTotals).filter(x => x[0] >= 800);
  const avgK = fd.length ? Math.round(fd.reduce((s, x) => s + x[0], 0) / fd.length) : null;
  const avgP = fd.length ? Math.round(fd.reduce((s, x) => s + x[1], 0) / fd.length) : null;
  const w1 = bodyAvg("w", mon, end), w0 = bodyAvg("w", addDays(mon, -7), addDays(mon, -1));
  const dw = w1.avg != null && w0.avg != null ? w1.avg - w0.avg : null;
  const prs = [];
  Object.keys(S.days).filter(ds => ds >= iso(mon) && ds <= iso(end)).forEach(ds => Object.keys(S.days[ds].ex || {}).forEach(k => { if (EX[k] && isPR(k, ds)) prs.push(EX[k].name); }));
  const cd = Object.keys(S.days).filter(ds => ds >= iso(mon) && ds <= iso(end) && S.days[ds].cardio).map(ds => S.days[ds].cardio);
  const sl = bodyAvg("sl", mon, end);
  return {n, avgK, avgP, dw, w: w1.avg, prs, T, days: fd.length, cn: cd.length, cmin: cd.reduce((a, c) => a + (c.min || 0), 0), sl: sl.n ? sl.avg : null};
}
const sgn = n => (n > 0 ? "+" : "") + f1(n);
/* «88,4», «88.4», «88 4» и «884» → 88,4 кг */
function parseWeight(raw){
  let t = String(raw || "").trim().replace(/\s+/g, ".").replace(",", ".");
  if (!t) return null;
  let v = parseFloat(t);
  if (/^\d{3,4}$/.test(t) && v >= 300) v = v / 10;
  return v > 30 && v < 300 ? Math.round(v * 10) / 10 : null;
}
function volumeOf(day, only){
  let v = 0;
  for (const k in (day && day.ex) || {}){ if (only && !only.has(k)) continue; const e = EX[k], x = day.ex[k]; if (e && e.kind === "w" && x.wt) v += x.r.reduce((a, b, j) => a + b * (x.ws ? (x.ws[j] ?? x.wt) : x.wt), 0); }
  return Math.round(v);
}
const GIRTHS = [["t","Талия"],["ch","Грудь"],["ar","Бицепс"],["hp","Бёдра (по ягодицам)"]];

/* ================= ПРОВЕРКА ДАННЫХ И МИГРАЦИИ ================= */
/* Всё, что приходит снаружи — импорт копии, Open Food Facts, названия, введённые руками, —
   проходит здесь, прежде чем попасть в хранилище или в HTML. */
const SCHEMA = 4;   // версия формата данных; растёт вместе с MIGRATIONS
/* Название без управляющих символов и знаков разметки: его можно вставлять в HTML и атрибуты */
const cleanText = (s, max = 80) => String(s ?? "").replace(/[\u0000-\u001f\u007f<>"`]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const isDs = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(fromIso(s));
const inRange = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
/* КБЖУ на 100 г: калорийность до 950 (чистый жир ~900), каждый макронутриент до 100 г, сумма — до 105 г.
   portion = true — КБЖУ на порцию (записи с q: шейк, идеи блюд): до 5000 ккал и 500 г каждого */
const validB = (b, portion) => Array.isArray(b) && b.length === 4 && (portion
  ? inRange(b[0], 0, 5000) && b.slice(1).every(x => inRange(x, 0, 500))
  : inRange(b[0], 0, 950) && b.slice(1).every(x => inRange(x, 0, 100)) && b[1] + b[2] + b[3] <= 105);
/* Запись еды {n, b, g|q, m}: возвращает очищенную копию или null */
function cleanFood(e){
  if (!isObj(e) || !validB(e.b, e.g == null)) return null;
  const out = {...e, n: cleanText(e.n, 120) || "Без названия", m: inRange(e.m, 0, 3) ? Math.round(e.m) : 0};
  if (e.g != null){ if (!inRange(e.g, 0, 10000)) return null; delete out.q; }
  else if (!inRange(e.q ?? 1, 0, 100)) return null;
  return out;
}
const BODY_LIM = {w:[30, 300], sl:[2, 14], t:[15, 250], ch:[15, 250], ar:[15, 250], hp:[15, 250]};
/* Проверка резервной копии или загруженного состояния. Возвращает {data, dropped} — что пришлось выбросить */
function validateBackup(d){
  let dropped = 0;
  const drop = () => { dropped++; return false; };
  const data = {days:{}, body:{}, food:{}, my:[], sets:[], cfg:{}, fc:{}};
  if (!isObj(d)) return {data, dropped: 1};
  for (const [ds, day] of Object.entries(isObj(d.days) ? d.days : {})){
    if (!isDs(ds) || !isObj(day)){ drop(); continue; }
    const out = {...day};
    if (day.ex != null) out.ex = {};
    for (const [k, x] of Object.entries(isObj(day.ex) ? day.ex : {})){
      const okR = isObj(x) && Array.isArray(x.r) && x.r.length > 0 && x.r.length <= 12 && x.r.every(v => inRange(v, 0, 1000));
      const okW = okR && (x.wt == null || inRange(x.wt, 0, 1000)) && (x.ws == null || (Array.isArray(x.ws) && x.ws.every(v => v == null || inRange(v, 0, 1000))));
      if (k.length > 40 || !okW){ drop(); continue; }
      out.ex[k] = typeof x.note === "string" ? {...x, note: cleanText(x.note, 80)} : x;
    }
    if (day.cardio != null && !(isObj(day.cardio) && inRange(day.cardio.min, 1, 600))){ delete out.cardio; drop(); }
    data.days[ds] = out;
  }
  for (const [ds, b] of Object.entries(isObj(d.body) ? d.body : {})){
    if (!isDs(ds) || !isObj(b)){ drop(); continue; }
    const out = {};
    for (const [f, v] of Object.entries(b)){ const lim = BODY_LIM[f]; if (lim && inRange(v, lim[0], lim[1])) out[f] = v; else drop(); }
    if (Object.keys(out).length) data.body[ds] = out;
  }
  for (const [ds, list] of Object.entries(isObj(d.food) ? d.food : {})){
    if (!isDs(ds) || !Array.isArray(list)){ drop(); continue; }
    const out = list.map(cleanFood).filter(Boolean); dropped += list.length - out.length;
    if (out.length) data.food[ds] = out;
  }
  for (const it of Array.isArray(d.my) ? d.my : []){
    if (!isObj(it) || !validB(it.b)){ drop(); continue; }
    const out = {...it, n: cleanText(it.n, 120) || "Мой продукт"};
    if (it.brand != null) out.brand = cleanText(it.brand, 60);
    if (it.por != null) out.por = Array.isArray(it.por) ? it.por.filter(p => Array.isArray(p) && inRange(p[1], 1, 10000)).map(([l, g]) => [cleanText(l, 40), g]) : [];
    data.my.push(out);
  }
  for (const st of Array.isArray(d.sets) ? d.sets : []){
    if (!isObj(st) || !Array.isArray(st.items)){ drop(); continue; }
    const items = st.items.map(cleanFood).filter(Boolean); dropped += st.items.length - items.length;
    if (items.length) data.sets.push({...st, n: cleanText(st.n, 60) || "Набор", m: inRange(st.m, 0, 3) ? st.m : 0, items});
  }
  if (isObj(d.cfg)){
    const c = {...d.cfg};
    if (isObj(c.cex)){ const cx = {}; for (const [k, e] of Object.entries(c.cex)){ if (/^c[a-z0-9]{1,16}$/.test(k) && isObj(e) && inRange(e.sets, 1, 20) && inRange(e.lo, 1, 1000) && inRange(e.hi, 1, 1000)) cx[k] = {...e, name: cleanText(e.name, 60) || "Своё упражнение", tech: cleanText(e.tech, 300)}; else drop(); } c.cex = cx; }
    if (isObj(c.prog)) for (const w of ["A", "B"]) if (c.prog[w] != null && !(Array.isArray(c.prog[w]) && c.prog[w].every(k => typeof k === "string" && k.length <= 40))){ delete c.prog[w]; drop(); }
    if (c.kbju != null && !(isObj(c.kbju) && inRange(c.kbju.k, 1000, 6000) && ["p", "f", "c"].every(x => inRange(c.kbju[x], 0, 1000)))){ delete c.kbju; drop(); }
    if (isObj(c.mset)) for (const k in c.mset) c.mset[k] = cleanText(c.mset[k], 40);
    data.cfg = c;
  }
  for (const [ds, v] of Object.entries(isObj(d.fc) ? d.fc : {})) if (isDs(ds) && (v === 0 || v === 1)) data.fc[ds] = v; else drop();
  return {data, dropped};
}
/* Миграции: ключ — номер версии, до которой поднимает функция. Каждая получает и возвращает состояние
   {days, body, food, my, sets, cfg, fc}. Новая версия формата = новая запись здесь + SCHEMA на единицу больше. */
const MIGRATIONS = {
  /* v4: проверка всех записей и очистка названий (свои упражнения, продукты, наборы) */
  4: st => validateBackup(st).data,
};
function migrateState(st, from){
  let v = Number.isInteger(from) ? from : 3;
  for (let t = v + 1; t <= SCHEMA; t++) if (MIGRATIONS[t]) st = MIGRATIONS[t](st);
  return st;
}
