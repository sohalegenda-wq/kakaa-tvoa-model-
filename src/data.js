// Данные лиги: 20 клубов, 20 тренеров, 360 игроков (по 18 в клубе), календарь на 19 туров, правила и тактики

export const FORMATIONS = {
  '4-3-3': { label: '4-3-3', def: 4, mid: 3, fwd: 3, desc: 'Классическая атакующая схема с тремя форвардами и активными флангами.' },
  '4-4-2': { label: '4-4-2', def: 4, mid: 4, fwd: 2, desc: 'Сбалансированная классика: плотность в центре и два нападающих.' },
  '3-5-2': { label: '3-5-2', def: 3, mid: 5, fwd: 2, desc: 'Доминирование в полузащите за счёт пятерых хавбеков и тройки ЦЗ.' },
  '4-2-3-1': { label: '4-2-3-1', def: 4, mid: 5, fwd: 1, desc: 'Два опорника для надёжности и тройка креативщиков под одним форвардом.' }
};

export const MENTALITIES = [
  { id: 'attacking', label: 'Атакующий', desc: 'Высокая линия, больше ударов и риска у своих ворот.' },
  { id: 'balanced', label: 'Сбалансированный', desc: 'Контроль темпа и равномерное распределение сил.' },
  { id: 'defensive', label: 'Оборонительный', desc: 'Приоритет надёжности, минимум свободных зон сзади.' }
];

export const INSTRUCTIONS = [
  { id: 'pressing', label: 'Прессинг', desc: 'Активный отбор мяча на чужой половине поля.' },
  { id: 'low_block', label: 'Низкий блок', desc: 'Компактная оборона у своей штрафной.' },
  { id: 'wings', label: 'Фланги', desc: 'Смещение атак на края и навесы в штрафную.' },
  { id: 'short_pass', label: 'Короткий пас', desc: 'Контроль мяча через короткие передачи.' },
  { id: 'counter', label: 'Контратаки', desc: 'Быстрый вертикальный выход после отбора.' }
];

export const SPECIAL_ORDERS = [
  'Нет особых указаний',
  'Прессинговать вратаря',
  'Играть через левый фланг',
  'Играть через правый фланг',
  'Персональная опека лидера',
  'Дальние удары'
];

export const FORBIDDEN_RULES = [
  {
    id: 'press_low',
    check: (t) => t.instructions.includes('pressing') && t.instructions.includes('low_block'),
    title: 'Прессинг + Низкий блок',
    reason: 'Нельзя одновременно встречать соперника высоко и сидеть в глубокой обороне.'
  },
  {
    id: 'def_press',
    check: (t) => t.mentality === 'defensive' && t.instructions.includes('pressing'),
    title: 'Оборонительный менталитет + Прессинг',
    reason: 'Оборонительный менталитет исключает высокий командный прессинг.'
  },
  {
    id: 'att_low',
    check: (t) => t.mentality === 'attacking' && t.instructions.includes('low_block'),
    title: 'Атакующий менталитет + Низкий блок',
    reason: 'Атакующая модель несовместима с закрытым низким блоком.'
  },
  {
    id: 'max_inst',
    check: (t) => t.instructions.length > 3,
    title: 'Более 3 инструкций одновременно',
    reason: 'Чтобы команда не перегружалась, разрешено выбрать не более 3 инструкций.'
  },
  {
    id: 'min_inst',
    check: (t) => t.instructions.length === 0,
    title: 'Нет ни одной инструкции',
    reason: 'Выберите минимум 1 командную инструкцию.'
  }
];

export const TACTIC_MATCHUPS = [
  { strong: 'Прессинг', weak: 'Короткий пас', note: 'Высокий прессинг сбивает выход из обороны через короткий пас.' },
  { strong: 'Контратаки', weak: 'Атакующий + Фланги', note: 'Быстрые выпады наказывают высоко поднятых крайних защитников.' },
  { strong: 'Короткий пас', weak: 'Низкий блок', note: 'Терпеливый розыгрыш вскрывает плотную оборону.' },
  { strong: 'Фланги', weak: '3-5-2', note: 'Растягивание обороны с 3 центральными защитниками даёт простор на краях.' },
  { strong: '3-5-2', weak: '4-4-2', note: 'Перевес 5 в 4 в центре поля даёт контроль над игрой.' }
];

const CLUB_SEEDS = [
  { id: 1, name: 'Северный Легион', short: 'СЛ', color1: '#10b981', color2: '#064e3b', budget: '84M €', power: 83, coach: 'Артур Волков' },
  { id: 2, name: 'Авангард Сити', short: 'АВ', color1: '#3b82f6', color2: '#1e3a8a', budget: '79M €', power: 82, coach: 'Дмитрий Соколов' },
  { id: 3, name: 'Стальной Молот', short: 'СМ', color1: '#ef4444', color2: '#7f1d1d', budget: '74M €', power: 81, coach: 'Игорь Громов' },
  { id: 4, name: 'Олимпик Юг', short: 'ОЮ', color1: '#f59e0b', color2: '#78350f', budget: '70M €', power: 80, coach: 'Максим Орлов' },
  { id: 5, name: 'Динамо Восток', short: 'ДВ', color1: '#06b6d4', color2: '#164e63', budget: '68M €', power: 79, coach: 'Сергей Морозов' },
  { id: 6, name: 'Спартак Арена', short: 'СА', color1: '#dc2626', color2: '#450a0a', budget: '65M €', power: 78, coach: 'Алексей Крылов' },
  { id: 7, name: 'Виктория Про', short: 'ВП', color1: '#8b5cf6', color2: '#4c1d95', budget: '61M €', power: 77, coach: 'Никита Белов' },
  { id: 8, name: 'Балтика Шторм', short: 'БШ', color1: '#0ea5e9', color2: '#0c4a6e', budget: '58M €', power: 76, coach: 'Павел Тихонов' },
  { id: 9, name: 'Рубин Форвард', short: 'РФ', color1: '#ec4899', color2: '#831843', budget: '55M €', power: 76, coach: 'Роман Захаров' },
  { id: 10, name: 'Зенит Импульс', short: 'ЗИ', color1: '#2563eb', color2: '#172554', budget: '54M €', power: 75, coach: 'Евгений Карпов' },
  { id: 11, name: 'Локомотив Экспресс', short: 'ЛЭ', color1: '#16a34a', color2: '#14532d', budget: '51M €', power: 75, coach: 'Андрей Лебедев' },
  { id: 12, name: 'Торпедо Запад', short: 'ТЗ', color1: '#64748b', color2: '#1e293b', budget: '48M €', power: 74, coach: 'Владимир Жуков' },
  { id: 13, name: 'Урал Титан', short: 'УТ', color1: '#ea580c', color2: '#7c2d12', budget: '46M €', power: 74, coach: 'Олег Кузнецов' },
  { id: 14, name: 'Крылья Нева', short: 'КН', color1: '#14b8a6', color2: '#134e4a', budget: '44M €', power: 73, coach: 'Антон Фёдоров' },
  { id: 15, name: 'Сокол Премьер', short: 'СП', color1: '#eab308', color2: '#713f12', budget: '41M €', power: 73, coach: 'Кирилл Смирнов' },
  { id: 16, name: 'Арсенал Центр', short: 'АЦ', color1: '#e11d48', color2: '#881337', budget: '39M €', power: 72, coach: 'Денис Попов' },
  { id: 17, name: 'Факел Энергия', short: 'ФЭ', color1: '#f97316', color2: '#9a3412', budget: '36M €', power: 71, coach: 'Виктор Новиков' },
  { id: 18, name: 'Ростов Юнайтед', short: 'РЮ', color1: '#6366f1', color2: '#312e81', budget: '34M €', power: 71, coach: 'Илья Петров' },
  { id: 19, name: 'Алтай Город', short: 'АГ', color1: '#84cc16', color2: '#365314', budget: '31M €', power: 70, coach: 'Тимур Алиев' },
  { id: 20, name: 'Волга Старт', short: 'ВС', color1: '#a855f7', color2: '#581c87', budget: '29M €', power: 69, coach: 'Глеб Савин' }
];

const FIRST_NAMES = [
  'Александр', 'Артём', 'Даниил', 'Максим', 'Иван', 'Егор', 'Кирилл', 'Матвей',
  'Никита', 'Дмитрий', 'Роман', 'Андрей', 'Илья', 'Тимофей', 'Денис', 'Павел',
  'Сергей', 'Михаил', 'Владислав', 'Антон', 'Глеб', 'Ярослав', 'Руслан', 'Олег'
];

const LAST_NAMES = [
  'Иванов', 'Смирнов', 'Кузнецов', 'Попов', 'Соколов', 'Лебедев', 'Козлов', 'Новиков',
  'Морозов', 'Петров', 'Волков', 'Соловьёв', 'Васильев', 'Зайцев', 'Павлов', 'Семёнов',
  'Голубев', 'Виноградов', 'Богданов', 'Воробьёв', 'Фёдоров', 'Михайлов', 'Беляев', 'Тарасов'
];

const POSITIONS_TEMPLATE = [
  'ВР', 'ВР',
  'ЗЩ', 'ЗЩ', 'ЗЩ', 'ЗЩ', 'ЗЩ', 'ЗЩ',
  'ПЗ', 'ПЗ', 'ПЗ', 'ПЗ', 'ПЗ', 'ПЗ',
  'НП', 'НП', 'НП', 'НП'
]; // ровно 18 игроков в каждом клубе

const PLAYER_TRAITS = {
  'ВР': ['Надёжен на линии и уверенно играет на выходах.', 'Силён в отражении пенальти и дальних ударов.', 'Отлично начинает атаки первым пасом.'],
  'ЗЩ': ['Жёсткий в единоборствах и читает передачи.', 'Быстро страхует фланги и подключается к стандартам.', 'Лидер обороны, редко ошибается позиционно.'],
  'ПЗ': ['Видит поле и раздаёт разрезающие передачи.', 'Выносливый бокс-ту-бокс с мощным ударом.', 'Цепкий разрушитель, контролирует центр поля.'],
  'НП': ['Хладнокровный завершитель в штрафной.', 'Взрывная скорость и дриблинг на фланге.', 'Умеет цепляться за мячи и ассистировать партнёрам.']
};

const REFEREES = [
  'С. Карасёв', 'В. Безбородов', 'К. Левников', 'П. Кукуян', 'А. Сухой', 'Е. Турбин'
];

// Детерминированный ГПСЧ (Mulberry32)
function createRng(seed) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function defaultTacticForClub(clubId, rng) {
  const keys = Object.keys(FORMATIONS);
  const formation = keys[(clubId + Math.floor(rng() * 4)) % keys.length];
  const mentality = clubId <= 6 ? 'attacking' : clubId >= 15 ? 'defensive' : 'balanced';
  const instructions = mentality === 'attacking'
    ? ['pressing', 'short_pass']
    : mentality === 'defensive'
      ? ['low_block', 'counter']
      : ['wings', 'short_pass'];
  return {
    formation,
    mentality,
    instructions,
    specialOrder: SPECIAL_ORDERS[clubId % SPECIAL_ORDERS.length],
    lineupIds: [] // заполняется первыми 11 подходящими игроками
  };
}

function buildRoundRobinSchedule(clubs, rng) {
  const ids = clubs.map((c) => c.id);
  const n = ids.length; // 20
  const rounds = n - 1; // 19 туров
  const half = n / 2; // 10 матчей в туре
  const arr = [...ids];
  const matches = [];
  let matchId = 1;

  const baseDate = new Date(2026, 10, 8); // 8 ноября 2026

  for (let r = 1; r <= rounds; r++) {
    const roundDate = new Date(baseDate);
    roundDate.setDate(baseDate.getDate() + (r - 1) * 7);
    const dateStr = roundDate.toISOString().slice(0, 10);

    for (let i = 0; i < half; i++) {
      const t1 = arr[i];
      const t2 = arr[n - 1 - i];
      const homeId = (r + i) % 2 === 0 ? t1 : t2;
      const awayId = homeId === t1 ? t2 : t1;
      matches.push({
        id: matchId++,
        round: r,
        date: dateStr,
        homeId,
        awayId,
        referee: REFEREES[(matchId + r) % REFEREES.length],
        context: r === 1 ? 'Матч открытия сезона' : r % 5 === 0 ? 'Принципиальное дерби тура' : 'Регулярный тур чемпионата',
        played: false,
        homeGoals: null,
        awayGoals: null,
        stats: null,
        events: [],
        mvpPlayerId: null,
        aiReport: null
      });
    }
    // Ротация кроме первого элемента
    const last = arr.pop();
    arr.splice(1, 0, last);
  }
  return matches;
}

export function createInitialState() {
  const rng = createRng(20261128);
  const clubs = [];
  const players = [];
  let playerId = 1;

  for (const seed of CLUB_SEEDS) {
    const tactic = defaultTacticForClub(seed.id, rng);
    const clubPlayers = [];

    for (let i = 0; i < 18; i++) {
      const pos = POSITIONS_TEMPLATE[i];
      const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
      const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
      const age = 18 + Math.floor(rng() * 16); // 18..33
      const rating = Math.max(64, Math.min(91, seed.power + Math.floor(rng() * 9) - 4 + (i < 11 ? 2 : -3)));
      const traits = PLAYER_TRAITS[pos];
      const player = {
        id: playerId++,
        clubId: seed.id,
        name: `${first} ${last}`,
        age,
        pos,
        rating,
        desc: traits[Math.floor(rng() * traits.length)],
        stats: {
          matches: 0,
          goals: 0,
          assists: 0,
          yellow: 0,
          red: 0,
          ratingSum: 0
        }
      };
      players.push(player);
      clubPlayers.push(player);
    }

    // Стартовый состав из 11 игроков (1 ВР, 4 ЗЩ, 4 ПЗ, 2 НП по умолчанию или по рейтингу)
    const gk = clubPlayers.filter((p) => p.pos === 'ВР').slice(0, 1);
    const def = clubPlayers.filter((p) => p.pos === 'ЗЩ').slice(0, 4);
    const mid = clubPlayers.filter((p) => p.pos === 'ПЗ').slice(0, 4);
    const fwd = clubPlayers.filter((p) => p.pos === 'НП').slice(0, 2);
    tactic.lineupIds = [...gk, ...def, ...mid, ...fwd].map((p) => p.id);

    clubs.push({
      ...seed,
      tactic,
      tacticHistory: [`${tactic.formation} (${tactic.mentality === 'attacking' ? 'Атака' : tactic.mentality === 'defensive' ? 'Оборона' : 'Баланс'})`],
      achievements: seed.id <= 4 ? ['Участник Суперкубка Лиги', 'Топ-4 прошлого сезона'] : ['Участник Лиги Про']
    });
  }

  const matches = buildRoundRobinSchedule(clubs, rng);

  return {
    season: '2026/27',
    currentRound: 1,
    activeCoachClubId: 1,
    clubs,
    players,
    matches,
    aiFeed: [
      {
        id: 'init-1',
        type: 'Новость',
        title: 'Старт сезона 2026/27 в Лиге Про!',
        text: '20 клубов готовы к борьбе за чемпионство. Дедлайн подачи тактик на ближайший тур — сегодня в 20:00.',
        round: 1,
        clubId: 1,
        playerId: 1,
        matchId: 1
      }
    ]
  };
}
