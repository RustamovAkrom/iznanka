// The eleven places. All names, layouts, textures and sounds are original to this game.
// Cell codes come from world.blood: 0 floor, 1 wall, 2 pillar, 3 water, 4 prop.

export const LEVELS = [
  { name: 'Жёлтые комнаты', intro: 'Гудят лампы. Ковёр влажный. Здесь никого нет. Кажется.',
    height: 3.5, wall: 'wallpaper', floor: 'carpet', ceiling: 'tiles', pillar: 'wallpaper',
    fog: [0x6b5f2a, 0.045], sky: [0xfff0b0, 0x5a4a18, 0.55], lamp: [0xfff2b8, 9, 3, 'panel'], exposure: 1.0,
    reverb: 1.4, hum: 100, surface: 'carpet', prop: null },
  { name: 'Тихие бассейны', intro: 'Вода тёплая и совершенно неподвижная. Кто тогда пустил по ней круги?',
    height: 4.5, wall: 'pooltile', floor: 'pooltile', ceiling: 'pooltile', pillar: 'pooltile',
    fog: [0x8fd4d8, 0.028], sky: [0xe8ffff, 0x2a8890, 0.9], lamp: [0xd8ffff, 10, 4, 'skylight'], exposure: 1.0,
    reverb: 4.5, hum: 62, surface: 'tile', prop: null },
  { name: 'Нижняя парковка', intro: 'Все машины накрыты чехлами. Под одним чехлом только что было тепло.',
    height: 3.2, wall: 'concrete', floor: 'asphalt', ceiling: 'concrete', pillar: 'hazard',
    fog: [0x17130c, 0.06], sky: [0xffc890, 0x2a2014, 0.8], lamp: [0xffb050, 26, 4, 'tube'], exposure: 1.35,
    reverb: 3.2, hum: 50, surface: 'concrete', prop: 'car' },
  { name: 'Теплосеть', intro: 'Трубы стучат. Три удара, пауза, три удара. Ты не стучишь.',
    height: 2.7, wall: 'rust', floor: 'grate', ceiling: 'rust', pillar: 'rust',
    fog: [0x2a0c08, 0.062], sky: [0xff8a70, 0x3a1008, 1.3], lamp: [0xff4a30, 15, 3, 'bulb'], exposure: 1.65,
    reverb: 2.2, hum: 41, surface: 'metal', prop: null, pipes: true },
  { name: 'Офис после всех', intro: 'Рабочий день кончился много лет назад. Одно кресло ещё крутится.',
    height: 3.5, wall: 'fabric', floor: 'officefloor', ceiling: 'tiles', pillar: 'fabric',
    fog: [0x070b16, 0.055], sky: [0x8fa8ff, 0x101828, 1.3], lamp: [0xb0c8ff, 14, 4, 'panel'], exposure: 1.55,
    reverb: 1.1, hum: 120, surface: 'carpet', prop: 'desk' },
  { name: 'Гостиница без гостей', intro: 'Все двери заперты. За одной тихо повесили трубку.',
    height: 3.8, wall: 'damask', floor: 'redcarpet', ceiling: 'plaster', pillar: 'wood',
    fog: [0x190b08, 0.052], sky: [0xffc890, 0x1a0c08, 0.6], lamp: [0xffc27a, 7, 3, 'sconce'], exposure: 1.3,
    reverb: 1.8, hum: 55, surface: 'carpet', prop: null, doors: true },
  { name: 'Выключенный свет', intro: 'Фонарик клавишей F. Всё, что вне луча, продолжает существовать.',
    height: 3.5, wall: 'concrete', floor: 'concrete', ceiling: 'concrete', pillar: 'concrete',
    fog: [0x000000, 0.11], sky: [0x223044, 0x000000, 0.06], lamp: [0x6080ff, 1.2, 8, 'bulb'], exposure: 1.2,
    reverb: 3.8, hum: 34, surface: 'concrete', prop: null, dark: true },
  { name: 'Игровая комната', intro: 'Мячи ещё катятся. Последний ребёнок ушёл очень давно.',
    height: 3.4, wall: 'playwall', floor: 'foam', ceiling: 'tiles', pillar: 'foam',
    fog: [0x6b5a78, 0.035], sky: [0xffe0f0, 0x3a3060, 0.6], lamp: [0xffd8ee, 8, 4, 'panel'], exposure: 0.95,
    reverb: 1.6, hum: 90, surface: 'foam', prop: 'block', balls: 70 },
  { name: 'Спящий пригород', intro: 'Во всех окнах свет. Ни за одним никого. Одна занавеска качнулась.',
    height: 5.5, wall: 'house', floor: 'road', ceiling: null, pillar: 'wood',
    fog: [0x0a1024, 0.028], sky: [0x8098d8, 0x10141c, 0.4], lamp: [0xffc870, 24, 5, 'street'], exposure: 1.15,
    reverb: 2.6, hum: 0, surface: 'concrete', prop: null, night: true },
  { name: 'Юрская ночь', intro: 'Туман стоит по пояс. Здесь ты не один, и это не метафора.',
    height: 9, wall: 'soil', floor: 'soil', ceiling: null, pillar: 'soil', jungle: true, night: true,
    fog: [0x3a5c52, 0.05], sky: [0xa8c8e0, 0x283820, 1.9], lamp: null, exposure: 1.95, water: 0x142418, reflect: 0.15,
    reverb: 1.2, hum: 0, surface: 'grass', prop: null },
  { name: 'Мебельный салон, 1990', intro: 'Всё расставлено для покупателей. Диваны вросли в пол. Они ждали слишком долго.',
    height: 4.2, wall: 'pastelwall', floor: 'terrazzo', ceiling: 'tiles', pillar: 'pastelwall',
    fog: [0x3a2c30, 0.042], sky: [0xffe0d0, 0x2a2030, 0.8], lamp: [0xffe6d0, 11, 4, 'panel'], exposure: 1.15,
    reverb: 2.4, hum: 76, surface: 'tile', prop: null },
];

export const NOTES = [
  ['Я считал повороты. На сороковом кто-то досчитал вслух за меня.', 'Если лампа сзади погасла, не проверяй.', 'Шаги повторяют твои. Почти.'],
  ['Вода помнит круги от тех, кто не выплыл.', 'Я видел своё отражение. Оно смотрело чуть дольше.', 'Плитка тёплая там, где стояли.'],
  ['Моё место 41. Моей машины там никогда не было.', 'Фары мигнули. Ключи у меня.', 'Здесь паркуются только тени.'],
  ['Стучат с той стороны трубы.', 'Пар пахнет домом. Не ведись.', 'Вентиль открыт не мной.'],
  ['Совещание перенесено. Участники уже здесь.', 'Моё кресло повёрнуто ко мне.', 'Не отвечай на внутренний номер.'],
  ['Номер убран. Постоялец нет.', 'Горничная не приходит. Постель заправлена.', 'Ресепшен знает твоё имя.'],
  ['Темнота не пустая. Она внимательная.', 'Батарейки на исходе, а дыхание нет.', 'Я выключил фонарь. Оно тоже замерло.'],
  ['Мы играли в прятки. Меня всё ещё ищут.', 'Красный мяч прикатился сам.', 'Раз, два, три. Четыре говорю не я.'],
  ['Мой дом тут есть. Свет в нём включён.', 'Почтовый ящик полон писем мне.', 'Соседей нет. Шторы есть.'],
  ['Экспедиция, день 3: следы длиннее моей руки.', 'День 9: они охотятся стаей. Замри в папоротнике.', 'День 12: камень, брошенный в сторону, спас мне жизнь.'],
  ['Ценник на диване: мой возраст.', 'Продавец стоит так тихо, что стал аркой.', 'Я сел. Диван сел вместе со мной. Глубже.'],
];

// Ten further places. `doorways`, `decks`, `props` are read by extras.js.
LEVELS.push(
  { name: 'Затопленная библиотека', intro: 'Книги разбухли от сырости. Кто-то всё ещё листает страницы.',
    height: 5, wall: 'bookwall', floor: 'parquet', ceiling: 'oldwood', pillar: 'oldwood',
    fog: [0x1c1208, 0.04], sky: [0xffd8a0, 0x201408, 1.0], lamp: [0xffc070, 16, 3, 'sconce'], exposure: 1.45,
    reverb: 2.8, hum: 46, surface: 'metal', prop: null, decks: 8, drips: true },
  { name: 'Игрушечный город', intro: 'Машинки припаркованы ровно. Пни одну — остальные обернутся.',
    height: 4.5, wall: 'toywall', floor: 'toyroad', ceiling: 'tiles', pillar: 'toywall',
    fog: [0x7aa8c8, 0.026], sky: [0xffffff, 0x506070, 1.1], lamp: [0xfff6e0, 9, 4, 'skylight'], exposure: 0.95,
    reverb: 1.3, hum: 70, surface: 'concrete', prop: null, decks: 5 },
  { name: 'Ночная прачечная', intro: 'Барабаны крутятся. Внутри чья-то одежда. Всегда твоего размера.',
    height: 3.6, wall: 'mosaic', floor: 'lino', ceiling: 'tiles', pillar: 'mosaic',
    fog: [0x243038, 0.04], sky: [0xd0f0ff, 0x302840, 0.85], lamp: [0xe0f4ff, 11, 4, 'tube'], exposure: 1.15,
    reverb: 1.5, hum: 58, surface: 'tile', prop: null, doorways: 14, drips: true },
  { name: 'Школа во время каникул', intro: 'На доске написано твоё домашнее задание. Почерк тоже твой.',
    height: 3.8, wall: 'schoolwall', floor: 'lino', ceiling: 'plaster', pillar: 'schoolwall',
    fog: [0x3a3c28, 0.042], sky: [0xfff8d0, 0x202818, 1.0], lamp: [0xfff4c0, 10, 4, 'panel'], exposure: 1.25,
    reverb: 2, hum: 100, surface: 'tile', prop: null, doorways: 26 },
  { name: 'Оранжерея', intro: 'Здесь всё растёт без солнца. И поворачивается вслед за тобой.',
    height: 5.5, wall: 'greenwall', floor: 'soil', ceiling: 'plaster', pillar: 'greenwall',
    fog: [0x3a5844, 0.038], sky: [0xd8ffe0, 0x203820, 0.9], lamp: [0xe8ffd0, 12, 4, 'skylight'], exposure: 1.05,
    reverb: 2.1, hum: 0, surface: 'grass', prop: null, decks: 6, drips: true },
  { name: 'Старая усадьба', intro: 'Часы идут. Все показывают разное время, и все спешат.',
    height: 4.8, wall: 'manorwall', floor: 'parquet', ceiling: 'plaster', pillar: 'oldwood',
    fog: [0x120c08, 0.038], sky: [0xffd0a0, 0x140c08, 1.3], lamp: [0xffb860, 20, 3, 'sconce'], exposure: 1.6,
    reverb: 2.4, hum: 0, surface: 'metal', prop: null, doorways: 18, decks: 4 },
  { name: 'Станция без поездов', intro: 'Следующий поезд через ноль минут. Уже очень давно.',
    height: 4.6, wall: 'subway', floor: 'platform', ceiling: 'concrete', pillar: 'subway',
    fog: [0x10141a, 0.042], sky: [0xc8d8ff, 0x14161c, 0.7], lamp: [0xd8e8ff, 20, 4, 'tube'], exposure: 1.25,
    reverb: 4.2, hum: 52, surface: 'concrete', prop: null, decks: 4, drips: true },
  { name: 'Ночной аквапарк', intro: 'Неон горит для никого. С горки только что кто-то съехал.',
    height: 6.5, wall: 'neonwall', floor: 'pooltile', ceiling: 'plaster', pillar: 'neonwall', glow: 'neonGlow',
    fog: [0x141040, 0.03], sky: [0x8090ff, 0x201048, 0.75], lamp: [0xc070ff, 16, 4, 'skylight'], exposure: 1.1,
    reverb: 3.6, hum: 64, surface: 'tile', prop: null, decks: 9 },
  { name: 'Последний сеанс', intro: 'Фильм про тебя. Зал пуст, но кресла откинуты.',
    height: 5, wall: 'velvet', floor: 'cinemacarpet', ceiling: 'plaster', pillar: 'velvet',
    fog: [0x0c0408, 0.05], sky: [0xff9090, 0x100408, 0.9], lamp: [0xff8060, 13, 3, 'bulb'], exposure: 1.45,
    reverb: 1.7, hum: 40, surface: 'carpet', prop: null, decks: 4 },
  { name: 'Ночное отделение', intro: 'Палаты пусты. Кнопка вызова сестры нажата в каждой.',
    height: 3.4, wall: 'wardwall', floor: 'lino', ceiling: 'tiles', pillar: 'wardwall',
    fog: [0x1a2a24, 0.055], sky: [0xd0ffe8, 0x142018, 0.55], lamp: [0xd8fff0, 9, 4, 'panel'], exposure: 1.2,
    reverb: 1.6, hum: 118, surface: 'tile', prop: null, doorways: 22, drips: true },
);

// Stairs and doors for some of the earlier places.
for (const [index, extra] of [[0, { decks: 4 }], [1, { decks: 6 }], [2, { decks: 4 }], [3, { doorways: 16 }], [4, { doorways: 10, decks: 3 }],
  [5, { doorways: 20 }], [6, { doorways: 14 }], [7, { decks: 6 }], [10, { decks: 5 }]]) Object.assign(LEVELS[index], extra);

NOTES.push(
  ['Книгу вернули с опозданием на сорок лет.', 'Страницы мокрые только там, где про меня.', 'Тише. Библиотекарь слушает.'],
  ['Красная машина всегда возвращается.', 'Заводной ключ повернулся сам.', 'Город маленький. Выхода из него нет.'],
  ['Носок без пары. Я без имени.', 'Стирка окончена. Бельё не моё.', 'Машина номер семь стучит изнутри.'],
  ['Звонок на урок. Учитель не пришёл и не ушёл.', 'Мой шкафчик открыт. Там моя куртка.', 'Я написал это сто раз и забыл зачем.'],
  ['Цветы пахнут больницей.', 'Лейка полная, хотя крана нет.', 'Корни идут вверх.'],
  ['Портрет моргнул вторым.', 'Рояль помнит, кто играл последним.', 'В усадьбе ждут к ужину. Давно.'],
  ['Осторожно, двери не открываются.', 'Жетон тёплый.', 'Машинист машет из пустого вагона.'],
  ['Вода в бассейне глубже, чем бассейн.', 'Свисток спасателя лежит на дне.', 'С горки можно ехать вечно.'],
  ['Мой ряд седьмой. Там уже сидят.', 'Плёнка кончилась, свет идёт.', 'В титрах моё имя дважды.'],
  ['Пациент выписан. Шаги остались.', 'Капельница считает вместо меня.', 'Если позвонит пост, не говори, где ты.'],
);

// The mall from which everybody has gone home.
LEVELS.push({ name: 'Мёртвый торговый центр', intro: 'Витрины пусты. Объявление просит покупателя подойти к выходу. Это твоё имя.',
  height: 5.2, wall: 'plaster', floor: 'terrazzo', ceiling: 'tiles', pillar: 'concrete', floorGloss: 0.16, round: true,
  fog: [0x14120e, 0.045], sky: [0xd8d0c0, 0x181410, 0.55], lamp: [0xffe8c0, 14, 5, 'skylight'], exposure: 1.15,
  reverb: 4, hum: 54, surface: 'tile', prop: null, decks: 5 });
NOTES.push(['Распродажа: всё, что ты помнишь.', 'Эскалатор едет только вниз.', 'Магазин закрывается. Ты остаёшься.']);
Object.assign(LEVELS[1], { round: true, reflect: 0.6 });
Object.assign(LEVELS[7], { floorGloss: 0.35 });
Object.assign(LEVELS[18], { reflect: 0.7 });

// Gloomy, yet the way ahead must stay readable.
for (const [index, exposure, fill] of [[0, 1.45, 1.6], [2, 1.75, 1.5], [3, 1.85, 1.2], [4, 1.8, 1.2], [13, 1.35, 1.2], [16, 2.1, 1.6], [19, 1.6, 1.1]]) {
  LEVELS[index].exposure = exposure;
  LEVELS[index].sky[2] *= fill;
}

// The suburb drowns in fog.
Object.assign(LEVELS[8], { exposure: 1.25 });
LEVELS[8].fog = [0x4a5468, 0.085];
LEVELS[8].mist = true;
