import { FORBIDDEN_RULES, FORMATIONS, MENTALITIES, INSTRUCTIONS } from './data.js';

// Проверка тактики на запрещённые комбинации
export function validateTactic(tactic) {
  const errors = [];
  for (const rule of FORBIDDEN_RULES) {
    if (rule.check(tactic)) {
      errors.push({ title: rule.title, reason: rule.reason });
    }
  }
  if (!tactic.lineupIds || tactic.lineupIds.length !== 11) {
    errors.push({
      title: 'Неполный стартовый состав',
      reason: `В старте должно быть ровно 11 игроков (сейчас выбрано: ${tactic.lineupIds ? tactic.lineupIds.length : 0}).`
    });
  }
  return {
    valid: errors.length === 0,
    errors
  };
}

// Расчёт силы клуба на основе выбранных 11 игроков и тактики
export function getClubMatchStrength(state, clubId) {
  const club = state.clubs.find((c) => c.id === clubId);
  const lineup = club.tactic.lineupIds
    .map((id) => state.players.find((p) => p.id === id))
    .filter(Boolean);
  const base = lineup.length
    ? lineup.reduce((sum, p) => sum + p.rating, 0) / lineup.length
    : club.power;

  let attBonus = 0;
  let defBonus = 0;
  if (club.tactic.mentality === 'attacking') {
    attBonus += 3;
    defBonus -= 2;
  } else if (club.tactic.mentality === 'defensive') {
    defBonus += 3;
    attBonus -= 2;
  }
  if (club.tactic.instructions.includes('pressing')) attBonus += 1.5;
  if (club.tactic.instructions.includes('low_block')) defBonus += 2;
  if (club.tactic.instructions.includes('counter')) attBonus += 1;
  if (club.tactic.instructions.includes('short_pass')) {
    attBonus += 1;
    defBonus += 0.5;
  }

  return { base, att: base + attBonus, def: base + defBonus, lineup };
}

// Прогноз вероятности победы перед матчем
export function getMatchPrediction(state, match) {
  const h = getClubMatchStrength(state, match.homeId);
  const a = getClubMatchStrength(state, match.awayId);
  const diff = (h.base + 2.2) - a.base; // небольшой фактор домашнего поля
  const homeWin = Math.max(15, Math.min(75, Math.round(42 + diff * 2.8)));
  const awayWin = Math.max(12, Math.min(72, Math.round(35 - diff * 2.5)));
  const draw = Math.max(10, 100 - homeWin - awayWin);
  return { homeWin, draw, awayWin };
}

// Расчёт турнирной таблицы из сыгранных матчей
export function computeStandings(state) {
  const map = new Map();
  for (const club of state.clubs) {
    map.set(club.id, {
      club,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      points: 0,
      form: []
    });
  }

  const playedMatches = state.matches
    .filter((m) => m.played)
    .sort((a, b) => a.round - b.round || a.id - b.id);

  for (const m of playedMatches) {
    const home = map.get(m.homeId);
    const away = map.get(m.awayId);
    home.played += 1;
    away.played += 1;
    home.gf += m.homeGoals;
    home.ga += m.awayGoals;
    away.gf += m.awayGoals;
    away.ga += m.homeGoals;

    if (m.homeGoals > m.awayGoals) {
      home.wins += 1;
      home.points += 3;
      away.losses += 1;
      home.form.push('W');
      away.form.push('L');
    } else if (m.homeGoals < m.awayGoals) {
      away.wins += 1;
      away.points += 3;
      home.losses += 1;
      home.form.push('L');
      away.form.push('W');
    } else {
      home.draws += 1;
      away.draws += 1;
      home.points += 1;
      away.points += 1;
      home.form.push('D');
      away.form.push('D');
    }
  }

  const list = Array.from(map.values()).map((row) => ({
    ...row,
    gd: row.gf - row.ga,
    form: row.form.slice(-5)
  }));

  list.sort((a, b) =>
    b.points - a.points ||
    b.gd - a.gd ||
    b.gf - a.gf ||
    a.club.name.localeCompare(b.club.name, 'ru')
  );

  return list.map((row, idx) => ({ ...row, rank: idx + 1 }));
}

function pickWeightedPlayer(lineup, preferPositions) {
  const pool = lineup.filter((p) => preferPositions.includes(p.pos));
  const candidates = pool.length ? pool : lineup;
  const total = candidates.reduce((s, p) => s + p.rating, 0);
  let r = Math.random() * total;
  for (const p of candidates) {
    r -= p.rating;
    if (r <= 0) return p;
  }
  return candidates[0];
}

// Симуляция одного матча
export function simulateMatch(state, matchId) {
  const match = state.matches.find((m) => m.id === matchId);
  if (!match || match.played) return null;

  const homeClub = state.clubs.find((c) => c.id === match.homeId);
  const awayClub = state.clubs.find((c) => c.id === match.awayId);
  const h = getClubMatchStrength(state, match.homeId);
  const a = getClubMatchStrength(state, match.awayId);

  // Ожидаемые голы
  const homeExpected = Math.max(0.45, Math.min(3.4, 1.35 + (h.att - a.def) * 0.085 + 0.18));
  const awayExpected = Math.max(0.35, Math.min(3.1, 1.15 + (a.att - h.def) * 0.085));

  const sampleGoals = (lambda) => {
    // Простой пуассоновский сэмплер
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 7);
    return k - 1;
  };

  const homeGoals = sampleGoals(homeExpected);
  const awayGoals = sampleGoals(awayExpected);

  const events = [];
  const goalScorers = [];

  const addGoals = (count, club, lineup, side) => {
    for (let i = 0; i < count; i++) {
      const minute = 3 + Math.floor(Math.random() * 88);
      const scorer = pickWeightedPlayer(lineup, ['НП', 'ПЗ']);
      const assisterPool = lineup.filter((p) => p.id !== scorer.id && p.pos !== 'ВР');
      const assister = assisterPool.length && Math.random() > 0.22
        ? pickWeightedPlayer(assisterPool, ['ПЗ', 'НП', 'ЗЩ'])
        : null;

      scorer.stats.goals += 1;
      if (assister) assister.stats.assists += 1;
      goalScorers.push({ player: scorer, club });

      events.push({
        minute,
        type: 'goal',
        side,
        clubId: club.id,
        playerId: scorer.id,
        playerName: scorer.name,
        assistId: assister ? assister.id : null,
        assistName: assister ? assister.name : null
      });
    }
  };

  addGoals(homeGoals, homeClub, h.lineup, 'home');
  addGoals(awayGoals, awayClub, a.lineup, 'away');

  // Карточки и фолы
  const homeYellows = 1 + Math.floor(Math.random() * 3);
  const awayYellows = 1 + Math.floor(Math.random() * 3);
  const addCards = (count, club, lineup, side) => {
    for (let i = 0; i < count; i++) {
      const minute = 12 + Math.floor(Math.random() * 76);
      const p = pickWeightedPlayer(lineup, ['ЗЩ', 'ПЗ']);
      p.stats.yellow += 1;
      events.push({
        minute,
        type: 'yellow',
        side,
        clubId: club.id,
        playerId: p.id,
        playerName: p.name
      });
    }
  };
  addCards(homeYellows, homeClub, h.lineup, 'home');
  addCards(awayYellows, awayClub, a.lineup, 'away');

  // Редкая красная карточка
  if (Math.random() < 0.12) {
    const isHome = Math.random() < 0.5;
    const club = isHome ? homeClub : awayClub;
    const lineup = isHome ? h.lineup : a.lineup;
    const p = pickWeightedPlayer(lineup, ['ЗЩ', 'ПЗ']);
    p.stats.red += 1;
    events.push({
      minute: 55 + Math.floor(Math.random() * 34),
      type: 'red',
      side: isHome ? 'home' : 'away',
      clubId: club.id,
      playerId: p.id,
      playerName: p.name
    });
  }

  events.sort((x, y) => x.minute - y.minute);

  // Статистика матчей и рейтинги игроков
  const allLineup = [...h.lineup, ...a.lineup];
  for (const p of allLineup) {
    p.stats.matches += 1;
    p.stats.ratingSum += 6.2 + Math.random() * 2.1;
  }

  const mvp = goalScorers.length
    ? goalScorers[0].player
    : pickWeightedPlayer(homeGoals >= awayGoals ? h.lineup : a.lineup, ['ПЗ', 'НП', 'ВР']);

  const possessionHome = Math.max(
    34,
    Math.min(68, Math.round(50 + (h.base - a.base) * 1.4 + (homeClub.tactic.instructions.includes('short_pass') ? 5 : 0)))
  );
  const homeShots = Math.max(homeGoals + 2, Math.round(7 + homeExpected * 4.5 + Math.random() * 4));
  const awayShots = Math.max(awayGoals + 2, Math.round(6 + awayExpected * 4.5 + Math.random() * 4));

  match.played = true;
  match.homeGoals = homeGoals;
  match.awayGoals = awayGoals;
  match.events = events;
  match.mvpPlayerId = mvp.id;
  match.stats = {
    possessionHome,
    possessionAway: 100 - possessionHome,
    homeShots,
    awayShots,
    homeOnTarget: Math.max(homeGoals, Math.round(homeShots * 0.45)),
    awayOnTarget: Math.max(awayGoals, Math.round(awayShots * 0.45)),
    homeXg: Number((homeExpected * 0.85 + homeGoals * 0.25).toFixed(2)),
    awayXg: Number((awayExpected * 0.85 + awayGoals * 0.25).toFixed(2)),
    homeFouls: 7 + homeYellows * 2 + Math.floor(Math.random() * 4),
    awayFouls: 7 + awayYellows * 2 + Math.floor(Math.random() * 4),
    homeYellows,
    awayYellows
  };

  // Короткий репортаж от ИИ
  const winnerText =
    homeGoals > awayGoals
      ? `${homeClub.name} уверенно забрал 3 очка благодаря схеме ${homeClub.tactic.formation}.`
      : awayGoals > homeGoals
        ? `${awayClub.name} вырвал победу на выезде, наказав соперника в ключевых эпизодах.`
        : `Боевая ничья — обе команды не уступили друг другу в центре поля.`;

  match.aiReport = `${winnerText} Итоговый счёт ${homeGoals}:${awayGoals} (xG ${match.stats.homeXg} — ${match.stats.awayXg}). Лучшим игроком встречи признан ${mvp.name}.`;

  return match;
}

// Симуляция всего тура (10 матчей)
export function simulateRound(state, roundNum) {
  const roundMatches = state.matches.filter((m) => m.round === roundNum && !m.played);
  if (!roundMatches.length) return { simulated: [], warnings: [] };

  const warnings = [];
  // Проверяем тактики всех 20 клубов
  for (const club of state.clubs) {
    const check = validateTactic(club.tactic);
    if (!check.valid) {
      warnings.push(`${club.name}: ${check.errors[0].title} (автоисправление на сбалансированную тактику)`);
      club.tactic.mentality = 'balanced';
      club.tactic.instructions = ['short_pass', 'wings'];
    }
  }

  const simulated = [];
  for (const m of roundMatches) {
    const res = simulateMatch(state, m.id);
    if (res) simulated.push(res);
  }

  // Добавляем ИИ-контент по итогам тура
  if (simulated.length) {
    const bestMatch = [...simulated].sort(
      (a, b) => (b.homeGoals + b.awayGoals) - (a.homeGoals + a.awayGoals)
    )[0];
    const mvp = state.players.find((p) => p.id === bestMatch.mvpPlayerId);
    const mvpClub = state.clubs.find((c) => c.id === mvp.clubId);
    const homeClub = state.clubs.find((c) => c.id === bestMatch.homeId);
    const awayClub = state.clubs.find((c) => c.id === bestMatch.awayId);

    state.aiFeed.unshift(
      {
        id: `hero-r${roundNum}`,
        type: 'Герой тура',
        title: `${mvp.name} (${mvpClub.name}) — лучший игрок ${roundNum}-го тура`,
        text: `Яркая игра в матче ${homeClub.name} — ${awayClub.name} (${bestMatch.homeGoals}:${bestMatch.awayGoals}) принесла звание MVP тура.`,
        round: roundNum,
        clubId: mvpClub.id,
        playerId: mvp.id,
        matchId: bestMatch.id
      },
      {
        id: `press-r${roundNum}`,
        type: 'Пресс-конференция',
        title: `${homeClub.coach}: «Ребята выполнили установку на 100%»`,
        text: `Тренер клуба ${homeClub.name} отметил дисциплину при выборе схемы ${homeClub.tactic.formation} и поблагодарил болельщиков.`,
        round: roundNum,
        clubId: homeClub.id,
        playerId: mvp.id,
        matchId: bestMatch.id
      },
      {
        id: `rumor-r${roundNum}`,
        type: 'Слухи и желания',
        title: `Топ-клубы присматриваются к лидерам ${roundNum}-го тура`,
        text: `Несколько игроков выразили желание получать больше минут в стартовом составе перед следующим туром.`,
        round: roundNum,
        clubId: awayClub.id,
        playerId: mvp.id,
        matchId: bestMatch.id
      }
    );
  }

  const nextUnplayed = state.matches.find((m) => !m.played);
  state.currentRound = nextUnplayed ? nextUnplayed.round : 19;

  return { simulated, warnings };
}

// Форматирование итогов тура для копирования в Telegram
export function formatRoundForTelegram(state, roundNum) {
  const matches = state.matches.filter((m) => m.round === roundNum && m.played);
  const standings = computeStandings(state).slice(0, 5);

  const lines = [`⚽ ЛИГА ПРО — ИТОГИ ${roundNum}-ГО ТУРА`, ''];
  for (const m of matches) {
    const h = state.clubs.find((c) => c.id === m.homeId);
    const a = state.clubs.find((c) => c.id === m.awayId);
    lines.push(`• ${h.name} ${m.homeGoals}:${m.awayGoals} ${a.name}`);
  }
  lines.push('', '🏆 Топ-5 таблицы:');
  for (const row of standings) {
    lines.push(`${row.rank}. ${row.club.name} — ${row.points} очк. (${row.gf}:${row.ga})`);
  }
  return lines.join('\n');
}

export function getTacticLabel(tactic) {
  const m = MENTALITIES.find((x) => x.id === tactic.mentality)?.label || tactic.mentality;
  const inst = tactic.instructions
    .map((id) => INSTRUCTIONS.find((x) => x.id === id)?.label || id)
    .join(', ');
  return `${FORMATIONS[tactic.formation]?.label || tactic.formation} • ${m}${inst ? ' • ' + inst : ''}`;
}
