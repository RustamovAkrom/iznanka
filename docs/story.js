// The story, all of it original to this game.
//
// 1991. The Institute of Applied Geometry, sector "Threshold". Igor Vetrov built the Receiver, a
// machine that reads a sleeping mind and raises its memories as real rooms: endless space for
// nothing. His wife Vera was dying. He laid her in the Receiver, because while she dreams she
// does not die. Her life became the levels. Memory runs out, so the place began to borrow from
// the staff, and finished them off with whatever it remembered. The player is told they are a
// rescuer. They are the forty-seventh Igor that Vera has dreamed up to come back to her.

/** The order the story is told in: indices into LEVELS. */
export const ORDER = [22, 0, 4, 2, 3, 23, 1, 18, 11, 14, 5, 16, 7, 12, 8, 9, 10, 13, 15, 17, 19, 21, 6, 20, 24];

export const ACTS = [
  { from: 0, title: 'Акт I. Вызов', line: 'Институт молчит одиннадцатый день.' },
  { from: 5, title: 'Акт II. Пропавшие', line: 'Они не ушли. Им было некуда.' },
  { from: 12, title: 'Акт III. Чужое детство', line: 'У этих комнат есть хозяйка.' },
  { from: 19, title: 'Акт IV. Приёмник', line: 'Всё сходится в одной палате.' },
];

/** Who was who, and where they are now. Keys match the bestiary. */
export const STAFF = {
  whisperer: 'Анна Ли, медсестра', peeper: 'Павел Орлов, архивариус', crawler: 'Глеб Санин, техник',
  hanger: 'Марк Эйдельман, психолог', smooth: 'Лебедев, директор института', joined: 'супруги Кимы, физики',
  grinner: 'Борис Гуда, завхоз', drowned: 'Тимур Асанов, водолаз', manyarms: 'Зоя Крейн, оператор Приёмника',
  hollow: 'сержант Денис Рой, охрана',
};

/** Which of them walks each level. A level left out has no monster: it is for quiet and doubt. */
export const HAUNTS = {
  23: 'whisperer', 4: 'peeper', 2: 'hollow', 3: 'crawler', 1: 'drowned', 18: 'drowned', 11: 'manyarms', 14: 'manyarms',
  5: 'hanger', 16: 'joined', 10: 'smooth', 13: 'grinner', 17: 'hollow', 21: 'smooth', 6: 'crawler', 20: 'whisperer',
};

export const PROLOGUE = [
  ['АРХИВНАЯ КАССЕТА № 47', 'Институт прикладной геометрии. Сектор «Порог».\n12 ноября 1991 года.'],
  ['ГОЛОС НА ПЛЁНКЕ', '«Мы хотели получить место из ничего.\nСклады без стен. Дома без земли.»'],
  ['ГОЛОС НА ПЛЁНКЕ', '«Приёмник читает спящего\nи строит то, что тот помнит.»'],
  ['ЖУРНАЛ ОХРАНЫ', '1 ноября: сотрудников на объекте — 61.\n2 ноября: сотрудников на объекте — 61.\n3 ноября: ни одного. Все пропуска на вахте.'],
  ['ПРИКАЗ № 119', 'Спасателю войти в сектор «Порог».\nНайти доктора Ветрова.\nОтключить Приёмник.'],
  ['ТЫ', 'Ты не помнишь, как получил этот приказ.\nНо почему-то знаешь, где выключатель света.'],
];

/** Endings: the choice made at the bedside. */
export const ENDINGS = {
  off: [['ПРИЁМНИК ОТКЛЮЧЁН', 'Гул, который ты слышал с первой минуты, смолкает.'],
    ['ВЕРА', '«Ты всё-таки отпустил.\nСпасибо, что в этот раз дошёл.»'],
    ['4 НОЯБРЯ 1991', 'Комнаты кончаются. Шестьдесят человек\nпросыпаются на полу пустого ангара.'],
    ['ИГОРЬ ВЕТРОВ', 'Настоящий Игорь сидит у кровати. Он никуда не уходил.\nТебя в ангаре нет. Тебя и не было.'],
    ['КОНЕЦ', 'ИЗНАНКА']],
  stay: [['ТЫ ОСТАЁШЬСЯ', 'Ты берёшь её за руку. Приборы пишут: сон углубляется.'],
    ['ВЕРА', '«Останься. Мы построим ещё комнат.\nУ меня так много всего не вспомнено.»'],
    ['ЖУРНАЛ ПРИЁМНИКА', 'Свободная память: закончилась.\nИсточник новой памяти: город.'],
    ['АРХИВНАЯ КАССЕТА № 48', '«Институт молчит первый день.\nСпасателю войти в сектор «Порог»…»'],
    ['КОНЕЦ?', 'ИЗНАНКА']],
};

export const BEDSIDE = 'На кровати в кольцах Приёмника спит женщина. Это Вера. Ты знаешь, как пахнут её волосы, хотя никогда её не видел.\n\nНа тумбочке — твой почерк, сорок шесть раз одна и та же фраза: «В следующий раз я выключу».';
