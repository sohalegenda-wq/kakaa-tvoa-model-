import {
  FORMATIONS,
  MENTALITIES,
  INSTRUCTIONS,
  SPECIAL_ORDERS,
  FORBIDDEN_RULES,
  TACTIC_MATCHUPS
} from './data.js';
import {
  computeStandings,
  getMatchPrediction,
  validateTactic,
  getTacticLabel,
  formatRoundForTelegram
} from './engine.js';

// Общие UI-хелперы
const esc = (str) =>
  String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function clubById(state, id) {
  return state.clubs.find((c) => c.id === Number(id));
}

function playerById(state, id) {
  return state.players.find((p) => p.id === Number(id));
}

function clubCrest(club, large = false) {
  return `<div class="club-crest ${large ? 'club-crest-lg' : ''}" style="background: linear-gradient(135deg, ${club.color1}, ${club.color2});">${esc(club.short)}</div>`;
}

function formDots(form) {
  if (!form || !form.length) return '<span class="page-subtitle">—</span>';
  const map = { W: 'В', D: 'Н', L: 'П' };
  return `<div class="form-dots">${form.map((f) => `<span class="form-dot form-${f}">${map[f]}</span>`).join('')}</div>`;
}

function playerAvgRating(p) {
  return p.stats.matches ? (p.stats.ratingSum / p.stats.matches).toFixed(1) : (p.rating / 10).toFixed(1);
}

// 1. ГЛАВНАЯ
export function renderHome(state) {
  const standings = computeStandings(state);
  const top3 = standings.slice(0, 3);
  const topScorer = [...state.players].sort((a, b) => b.stats.goals - a.stats.goals || b.rating - a.rating)[0];
  const topScorerClub = clubById(state, topScorer.clubId);
  const playedMatches = state.matches.filter((m) => m.played).slice(-4).reverse();
  const nextRoundMatches = state.matches.filter((m) => m.round === state.currentRound && !m.played).slice(0, 3);
  const news = state.aiFeed.slice(0, 3);

  return `
    <div class="page-header">
      <div class="row">
        <div class="club-crest club-crest-lg" style="background: linear-gradient(135deg, #10b981, #065f46);">ЛП</div>
        <div>
          <h1 class="page-title">Лига Про • Сезон ${esc(state.season)}</h1>
          <p class="page-subtitle">Футбольная лига с тактической симуляцией и автоматической таблицей</p>
        </div>
      </div>
      <div class="row">
        <a href="#matches?round=${state.currentRound}" class="btn btn-primary">Открыть тур ${state.currentRound}</a>
        <a href="#coach" class="btn btn-secondary">Экран тренера</a>
      </div>
    </div>

    <div class="grid grid-3" style="margin-bottom: 16px;">
      <div class="card">
        <div class="section-title">Ближайший тур <span class="badge badge-green">Тур ${state.currentRound}</span></div>
        <p class="page-subtitle" style="margin-bottom: 10px;">Дедлайн тактик: <strong>Сегодня, 20:00</strong></p>
        <div class="stack">
          ${nextRoundMatches.length ? nextRoundMatches.map((m) => {
            const h = clubById(state, m.homeId);
            const a = clubById(state, m.awayId);
            return `
              <div class="card-muted row-between">
                <span style="font-size:0.86rem;"><strong>${esc(h.short)}</strong> vs <strong>${esc(a.short)}</strong></span>
                <a href="#match/${m.id}" class="btn btn-sm btn-ghost">Открыть матч</a>
              </div>`;
          }).join('') : '<div class="alert alert-success">Все туры сезона сыграны!</div>'}
        </div>
        <div style="margin-top: 12px;">
          <a href="#matches?round=${state.currentRound}" class="btn btn-sm btn-secondary btn-block">Открыть тур</a>
        </div>
      </div>

      <div class="card">
        <div class="section-title">Топ-3 клуба <a href="#table" class="btn btn-sm btn-ghost">Таблица</a></div>
        <div class="stack">
          ${top3.map((row) => `
            <div class="card-muted row-between">
              <div class="row">
                <span class="badge badge-green">${row.rank}</span>
                ${clubCrest(row.club)}
                <div>
                  <div style="font-weight:700; font-size:0.9rem;">${esc(row.club.name)}</div>
                  <div style="font-size:0.76rem; color:var(--text-muted);">${row.points} очк. • ${row.gf}:${row.ga}</div>
                </div>
              </div>
              <a href="#club/${row.club.id}" class="btn btn-sm btn-secondary">Открыть клуб</a>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="section-title">Топ-бомбардир <a href="#stats" class="btn btn-sm btn-ghost">Статистика</a></div>
        <div class="card-muted stack" style="margin-bottom: 12px;">
          <div class="row-between">
            <div>
              <div style="font-size:1.1rem; font-weight:800;">${esc(topScorer.name)}</div>
              <div style="font-size:0.84rem; color:var(--text-muted);">${esc(topScorerClub.name)} • ${topScorer.pos} • Рейтинг ${topScorer.rating}</div>
            </div>
            <span class="badge badge-amber" style="font-size:0.95rem;">${topScorer.stats.goals} голов</span>
          </div>
          <div style="font-size:0.82rem; color:var(--text-muted);">Матчи: ${topScorer.stats.matches} • Ассисты: ${topScorer.stats.assists}</div>
          <div class="row">
            <a href="#player/${topScorer.id}" class="btn btn-sm btn-primary">Открыть игрока</a>
            <a href="#club/${topScorerClub.id}" class="btn btn-sm btn-secondary">Открыть клуб</a>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="section-title">Последние результаты <a href="#matches" class="btn btn-sm btn-ghost">Все матчи</a></div>
        <div class="stack">
          ${playedMatches.map((m) => {
            const h = clubById(state, m.homeId);
            const a = clubById(state, m.awayId);
            return `
              <div class="card-muted row-between">
                <div class="row" style="font-size:0.88rem;">
                  <span class="badge">Т${m.round}</span>
                  <strong>${esc(h.name)}</strong>
                  <span class="badge badge-green">${m.homeGoals}:${m.awayGoals}</span>
                  <strong>${esc(a.name)}</strong>
                </div>
                <a href="#match/${m.id}" class="btn btn-sm btn-ghost">Открыть матч</a>
              </div>`;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="section-title">Новости и объявления <a href="#ai" class="btn btn-sm btn-ghost">ИИ-контент</a></div>
        <div class="stack">
          ${news.map((item) => `
            <div class="card-muted">
              <div class="row-between" style="margin-bottom:4px;">
                <span class="badge badge-blue">${esc(item.type)}</span>
                <span style="font-size:0.75rem; color:var(--text-muted);">Тур ${item.round}</span>
              </div>
              <div style="font-weight:700; font-size:0.92rem;">${esc(item.title)}</div>
              <p style="font-size:0.83rem; color:var(--text-muted); margin-top:4px;">${esc(item.text)}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

// 2. КЛУБЫ
export function renderClubs(state) {
  const standings = computeStandings(state);
  const rankMap = new Map(standings.map((r) => [r.club.id, r]));

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Клубы лиги</h1>
        <p class="page-subtitle">Все 20 участников сезона ${esc(state.season)}</p>
      </div>
      <a href="#table" class="btn btn-secondary">Турнирная таблица</a>
    </div>

    <div class="grid grid-4">
      ${state.clubs.map((club) => {
        const row = rankMap.get(club.id);
        return `
          <div class="card stack">
            <div class="row-between">
              ${clubCrest(club)}
              <span class="badge badge-green">${row.rank} место</span>
            </div>
            <div>
              <div style="font-weight:700; font-size:1rem;">${esc(club.name)}</div>
              <div style="font-size:0.82rem; color:var(--text-muted);">Тренер: ${esc(club.coach)}</div>
            </div>
            <div class="row-between" style="font-size:0.8rem; color:var(--text-muted);">
              <span>Очки: <strong style="color:var(--text);">${row.points}</strong></span>
              <span>Бюджет: ${esc(club.budget)}</span>
            </div>
            <a href="#club/${club.id}" class="btn btn-sm btn-secondary btn-block">Открыть клуб</a>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// 3. СТРАНИЦА КЛУБА
export function renderClubDetail(state, clubId) {
  const club = clubById(state, clubId);
  if (!club) return '<div class="alert alert-danger">Клуб не найден</div>';

  const standings = computeStandings(state);
  const row = standings.find((r) => r.club.id === club.id);
  const squad = state.players.filter((p) => p.clubId === club.id);
  const clubMatches = state.matches.filter((m) => m.homeId === club.id || m.awayId === club.id);
  const recent = clubMatches.filter((m) => m.played).slice(-5).reverse();
  const nextMatch = clubMatches.find((m) => !m.played);

  return `
    <div class="page-header">
      <div class="row">
        ${clubCrest(club, true)}
        <div>
          <h1 class="page-title">${esc(club.name)}</h1>
          <div class="row" style="margin-top:4px;">
            <span class="badge badge-green">${row.rank} место (${row.points} очк.)</span>
            <span class="badge">Бюджет: ${esc(club.budget)}</span>
            <span class="badge">Тренер: ${esc(club.coach)}</span>
          </div>
        </div>
      </div>
      <div class="row">
        <a href="#coach?club=${club.id}" class="btn btn-primary">Открыть тренера</a>
        <a href="#clubs" class="btn btn-secondary">Все клубы</a>
      </div>
    </div>

    <div class="grid grid-3" style="margin-bottom:16px;">
      <div class="card">
        <div class="section-title">Цвета и тактика</div>
        <div class="row" style="margin-bottom:10px;">
          <span class="badge" style="background:${club.color1}; color:#fff;">Основной</span>
          <span class="badge" style="background:${club.color2}; color:#fff;">Дополнительный</span>
        </div>
        <div class="card-muted" style="font-size:0.86rem;">
          <strong>Текущая тактика:</strong><br/>${esc(getTacticLabel(club.tactic))}
        </div>
      </div>

      <div class="card">
        <div class="section-title">Форма (последние 5)</div>
        <div style="margin-bottom:10px;">${formDots(row.form)}</div>
        <div style="font-size:0.84rem; color:var(--text-muted);">
          Матчи: ${row.played} • В: ${row.wins} • Н: ${row.draws} • П: ${row.losses} • Мячи: ${row.gf}:${row.ga}
        </div>
      </div>

      <div class="card">
        <div class="section-title">Следующий матч</div>
        ${nextMatch ? (() => {
          const opp = clubById(state, nextMatch.homeId === club.id ? nextMatch.awayId : nextMatch.homeId);
          return `
            <div class="stack">
              <div style="font-weight:700;">Тур ${nextMatch.round}: vs ${esc(opp.name)}</div>
              <div style="font-size:0.82rem; color:var(--text-muted);">${nextMatch.date} • ${nextMatch.homeId === club.id ? 'Дома' : 'В гостях'}</div>
              <a href="#match/${nextMatch.id}" class="btn btn-sm btn-primary">Открыть матч</a>
            </div>`;
        })() : '<p class="page-subtitle">Сезон завершён</p>'}
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="section-title">Состав (18 игроков)</div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Поз</th><th>Игрок</th><th>Возр</th><th>Рейт</th><th>Г/А</th><th></th></tr>
            </thead>
            <tbody>
              ${squad.map((p) => `
                <tr>
                  <td><span class="badge">${p.pos}</span></td>
                  <td><strong>${esc(p.name)}</strong></td>
                  <td>${p.age}</td>
                  <td><span class="badge badge-green">${p.rating}</span></td>
                  <td>${p.stats.goals}/${p.stats.assists}</td>
                  <td><a href="#player/${p.id}" class="btn btn-sm btn-ghost">Открыть игрока</a></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="section-title">Последние результаты</div>
        <div class="stack">
          ${recent.map((m) => {
            const h = clubById(state, m.homeId);
            const a = clubById(state, m.awayId);
            return `
              <div class="card-muted row-between">
                <div style="font-size:0.88rem;">
                  <span class="badge">Т${m.round}</span>
                  <strong>${esc(h.name)}</strong> ${m.homeGoals}:${m.awayGoals} <strong>${esc(a.name)}</strong>
                </div>
                <a href="#match/${m.id}" class="btn btn-sm btn-secondary">Открыть матч</a>
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

// 4. ИГРОКИ
export function renderPlayers(state, query) {
  const clubFilter = query.club || '';
  const posFilter = query.pos || '';
  const maxAge = query.age || '';
  const minRating = query.rating || '';
  const search = (query.q || '').toLowerCase();

  const filtered = state.players.filter((p) => {
    if (clubFilter && String(p.clubId) !== clubFilter) return false;
    if (posFilter && p.pos !== posFilter) return false;
    if (maxAge && p.age > Number(maxAge)) return false;
    if (minRating && p.rating < Number(minRating)) return false;
    if (search && !p.name.toLowerCase().includes(search)) return false;
    return true;
  }).sort((a, b) => b.rating - a.rating);

  const visible = filtered.slice(0, 60);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Игроки лиги</h1>
        <p class="page-subtitle">Найдено игроков: ${filtered.length} (показаны топ ${visible.length} по рейтингу)</p>
      </div>
    </div>

    <form class="filters-bar" id="players-filter-form">
      <div class="field">
        <label>Фильтр по клубу</label>
        <select name="club">
          <option value="">Все клубы</option>
          ${state.clubs.map((c) => `<option value="${c.id}" ${clubFilter === String(c.id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Фильтр по позиции</label>
        <select name="pos">
          <option value="">Все позиции</option>
          ${['ВР', 'ЗЩ', 'ПЗ', 'НП'].map((pos) => `<option value="${pos}" ${posFilter === pos ? 'selected' : ''}>${pos}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Возраст до</label>
        <select name="age">
          <option value="">Любой</option>
          <option value="21" ${maxAge === '21' ? 'selected' : ''}>До 21 года</option>
          <option value="25" ${maxAge === '25' ? 'selected' : ''}>До 25 лет</option>
          <option value="30" ${maxAge === '30' ? 'selected' : ''}>До 30 лет</option>
        </select>
      </div>
      <div class="field">
        <label>Рейтинг от</label>
        <select name="rating">
          <option value="">Любой</option>
          <option value="75" ${minRating === '75' ? 'selected' : ''}>75+</option>
          <option value="80" ${minRating === '80' ? 'selected' : ''}>80+</option>
          <option value="85" ${minRating === '85' ? 'selected' : ''}>85+</option>
        </select>
      </div>
      <div class="field">
        <label>Поиск по имени</label>
        <input type="text" name="q" placeholder="Имя или фамилия..." value="${esc(query.q || '')}" />
      </div>
    </form>

    <div class="grid grid-3">
      ${visible.map((p) => {
        const club = clubById(state, p.clubId);
        return `
          <div class="card stack">
            <div class="row-between">
              <span class="badge">${p.pos} • ${p.age} лет</span>
              <span class="badge badge-green">Рейтинг ${p.rating}</span>
            </div>
            <div>
              <div style="font-weight:700; font-size:1rem;">${esc(p.name)}</div>
              <div style="font-size:0.82rem; color:var(--text-muted);">${esc(club.name)}</div>
            </div>
            <p style="font-size:0.8rem; color:var(--text-muted);">${esc(p.desc)}</p>
            <div class="row-between" style="font-size:0.8rem;">
              <span>Матчи: <strong>${p.stats.matches}</strong></span>
              <span>Голы: <strong>${p.stats.goals}</strong></span>
              <span>Ассисты: <strong>${p.stats.assists}</strong></span>
            </div>
            <a href="#player/${p.id}" class="btn btn-sm btn-secondary btn-block">Открыть игрока</a>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// 5. СТРАНИЦА ИГРОКА
export function renderPlayerDetail(state, playerId) {
  const p = playerById(state, playerId);
  if (!p) return '<div class="alert alert-danger">Игрок не найден</div>';
  const club = clubById(state, p.clubId);
  const history = state.matches
    .filter((m) => m.played && (m.homeId === club.id || m.awayId === club.id))
    .slice(-8)
    .reverse();

  return `
    <div class="page-header">
      <div class="row">
        ${clubCrest(club, true)}
        <div>
          <h1 class="page-title">${esc(p.name)}</h1>
          <div class="row" style="margin-top:4px;">
            <span class="badge">${p.pos}</span>
            <span class="badge">${p.age} лет</span>
            <span class="badge badge-green">Рейтинг ${p.rating}</span>
            <span class="badge badge-blue">${esc(club.name)}</span>
          </div>
        </div>
      </div>
      <div class="row">
        <a href="#club/${club.id}" class="btn btn-primary">Открыть клуб</a>
        <a href="#players" class="btn btn-secondary">Все игроки</a>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom:16px;">
      <div class="card">
        <div class="section-title">Профиль и описание</div>
        <p style="color:var(--text-muted); margin-bottom:12px;">${esc(p.desc)}</p>
        <div class="grid grid-2">
          <div class="card-muted">Матчи: <strong>${p.stats.matches}</strong></div>
          <div class="card-muted">Голы: <strong>${p.stats.goals}</strong></div>
          <div class="card-muted">Ассисты: <strong>${p.stats.assists}</strong></div>
          <div class="card-muted">ЖК / КК: <strong>${p.stats.yellow} / ${p.stats.red}</strong></div>
        </div>
      </div>

      <div class="card">
        <div class="section-title">История матчей клуба</div>
        <div class="stack">
          ${history.map((m) => {
            const h = clubById(state, m.homeId);
            const a = clubById(state, m.awayId);
            return `
              <div class="card-muted row-between">
                <span style="font-size:0.86rem;">Т${m.round}: ${esc(h.short)} ${m.homeGoals}:${m.awayGoals} ${esc(a.short)}</span>
                <a href="#match/${m.id}" class="btn btn-sm btn-ghost">Открыть матч</a>
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

// 6. МАТЧИ
export function renderMatches(state, query) {
  const roundFilter = query.round || String(state.currentRound);
  const clubFilter = query.club || '';
  const dateFilter = query.date || '';

  const filtered = state.matches.filter((m) => {
    if (roundFilter !== 'all' && String(m.round) !== roundFilter) return false;
    if (clubFilter && String(m.homeId) !== clubFilter && String(m.awayId) !== clubFilter) return false;
    if (dateFilter && m.date !== dateFilter) return false;
    return true;
  });

  const dates = [...new Set(state.matches.map((m) => m.date))];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Матчи сезона</h1>
        <p class="page-subtitle">Календарь из 19 туров • Текущий тур: ${state.currentRound}</p>
      </div>
      <a href="#coach" class="btn btn-primary">Управление туром</a>
    </div>

    <form class="filters-bar" id="matches-filter-form">
      <div class="field">
        <label>Фильтр по туру</label>
        <select name="round">
          <option value="all" ${roundFilter === 'all' ? 'selected' : ''}>Все туры</option>
          ${Array.from({ length: 19 }, (_, i) => i + 1).map((r) => `
            <option value="${r}" ${roundFilter === String(r) ? 'selected' : ''}>Тур ${r}</option>
          `).join('')}
        </select>
      </div>
      <div class="field">
        <label>Фильтр по клубу</label>
        <select name="club">
          <option value="">Все клубы</option>
          ${state.clubs.map((c) => `<option value="${c.id}" ${clubFilter === String(c.id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Фильтр по дате</label>
        <select name="date">
          <option value="">Все даты</option>
          ${dates.map((d) => `<option value="${d}" ${dateFilter === d ? 'selected' : ''}>${d}</option>`).join('')}
        </select>
      </div>
    </form>

    <div class="grid grid-2">
      ${filtered.map((m) => {
        const h = clubById(state, m.homeId);
        const a = clubById(state, m.awayId);
        return `
          <div class="card row-between">
            <div>
              <div style="font-size:0.76rem; color:var(--text-muted); margin-bottom:4px;">Тур ${m.round} • ${m.date}</div>
              <div class="row" style="font-size:0.95rem;">
                <strong>${esc(h.name)}</strong>
                <span class="badge ${m.played ? 'badge-green' : 'badge-amber'}">${m.played ? `${m.homeGoals} : ${m.awayGoals}` : 'vs'}</span>
                <strong>${esc(a.name)}</strong>
              </div>
            </div>
            <a href="#match/${m.id}" class="btn btn-sm btn-secondary">Открыть матч</a>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// 7. СТРАНИЦА МАТЧА
export function renderMatchDetail(state, matchId) {
  const m = state.matches.find((x) => x.id === Number(matchId));
  if (!m) return '<div class="alert alert-danger">Матч не найден</div>';

  const h = clubById(state, m.homeId);
  const a = clubById(state, m.awayId);
  const pred = getMatchPrediction(state, m);
  const hLineup = h.tactic.lineupIds.map((id) => playerById(state, id)).filter(Boolean);
  const aLineup = a.tactic.lineupIds.map((id) => playerById(state, id)).filter(Boolean);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Тур ${m.round} • ${m.date}</h1>
        <p class="page-subtitle">Судья: ${esc(m.referee)} • ${esc(m.context)}</p>
      </div>
      <a href="#matches?round=${m.round}" class="btn btn-secondary">К туру ${m.round}</a>
    </div>

    <div class="card match-hero" style="margin-bottom:16px;">
      <div class="match-team">
        ${clubCrest(h, true)}
        <div style="font-weight:800; font-size:1.1rem;">${esc(h.name)}</div>
        <div style="font-size:0.82rem; color:var(--text-muted);">Тренер: ${esc(h.coach)}</div>
        <div class="row">
          <a href="#club/${h.id}" class="btn btn-sm btn-secondary">Открыть клуб</a>
          <a href="#coach?club=${h.id}" class="btn btn-sm btn-ghost">Открыть тренера</a>
        </div>
      </div>

      <div>
        <div class="match-score">${m.played ? `${m.homeGoals} : ${m.awayGoals}` : 'VS'}</div>
        <div style="margin-top:8px;">
          <span class="badge ${m.played ? 'badge-green' : 'badge-amber'}">${m.played ? 'Матч завершён' : 'Ожидает старта'}</span>
        </div>
      </div>

      <div class="match-team">
        ${clubCrest(a, true)}
        <div style="font-weight:800; font-size:1.1rem;">${esc(a.name)}</div>
        <div style="font-size:0.82rem; color:var(--text-muted);">Тренер: ${esc(a.coach)}</div>
        <div class="row">
          <a href="#club/${a.id}" class="btn btn-sm btn-secondary">Открыть клуб</a>
          <a href="#coach?club=${a.id}" class="btn btn-sm btn-ghost">Открыть тренера</a>
        </div>
      </div>
    </div>

    ${!m.played ? `
      <div class="grid grid-2" style="margin-bottom:16px;">
        <div class="card">
          <div class="section-title">Прогноз и тактики</div>
          <div class="stack">
            <div class="card-muted">
              <div style="font-size:0.84rem; margin-bottom:6px;">Вероятность победы:</div>
              <div class="row-between" style="font-weight:700;">
                <span style="color:var(--accent);">${esc(h.short)}: ${pred.homeWin}%</span>
                <span style="color:var(--amber);">Ничья: ${pred.draw}%</span>
                <span style="color:#60a5fa;">${esc(a.short)}: ${pred.awayWin}%</span>
              </div>
            </div>
            <div class="card-muted"><strong>${esc(h.name)}:</strong> ${esc(getTacticLabel(h.tactic))}</div>
            <div class="card-muted"><strong>${esc(a.name)}:</strong> ${esc(getTacticLabel(a.tactic))}</div>
            <button class="btn btn-primary" data-sim-match="${m.id}">Симулировать матч</button>
          </div>
        </div>

        <div class="card">
          <div class="section-title">Составы на матч</div>
          <div class="grid grid-2">
            <div>
              <div style="font-weight:700; margin-bottom:6px;">${esc(h.name)}</div>
              ${hLineup.map((p) => `<div style="font-size:0.82rem; padding:2px 0;"><a href="#player/${p.id}">${p.pos} ${esc(p.name)} (${p.rating})</a></div>`).join('')}
            </div>
            <div>
              <div style="font-weight:700; margin-bottom:6px;">${esc(a.name)}</div>
              ${aLineup.map((p) => `<div style="font-size:0.82rem; padding:2px 0;"><a href="#player/${p.id}">${p.pos} ${esc(p.name)} (${p.rating})</a></div>`).join('')}
            </div>
          </div>
        </div>
      </div>
    ` : `
      <div class="grid grid-2" style="margin-bottom:16px;">
        <div class="card stack">
          <div class="section-title">События по минутам</div>
          ${m.events.length ? m.events.map((ev) => `
            <div class="card-muted row-between">
              <div class="row">
                <span class="badge">${ev.minute}'</span>
                <span>${ev.type === 'goal' ? '⚽' : ev.type === 'yellow' ? '🟨' : '🟥'}</span>
                <a href="#player/${ev.playerId}" style="font-weight:600;">${esc(ev.playerName)}</a>
                ${ev.assistName ? `<span style="font-size:0.78rem; color:var(--text-muted);">(пас: ${esc(ev.assistName)})</span>` : ''}
              </div>
              <a href="#player/${ev.playerId}" class="btn btn-sm btn-ghost">Открыть игрока</a>
            </div>
          `).join('') : '<p class="page-subtitle">Голов и карточек не зафиксировано.</p>'}
        </div>

        <div class="card stack">
          <div class="section-title">Статистика матча</div>
          ${[
            ['Владение %', m.stats.possessionHome, m.stats.possessionAway],
            ['Удары', m.stats.homeShots, m.stats.awayShots],
            ['В створ', m.stats.homeOnTarget, m.stats.awayOnTarget],
            ['xG', m.stats.homeXg, m.stats.awayXg],
            ['Фолы', m.stats.homeFouls, m.stats.awayFouls],
            ['Жёлтые', m.stats.homeYellows, m.stats.awayYellows]
          ].map(([label, hv, av]) => {
            const total = (Number(hv) + Number(av)) || 1;
            const hp = Math.round((Number(hv) / total) * 100);
            return `
              <div>
                <div style="text-align:center; font-size:0.78rem; color:var(--text-muted); margin-bottom:2px;">${label}</div>
                <div class="stat-bar-row">
                  <strong style="text-align:right;">${hv}</strong>
                  <div class="stat-bar-track">
                    <div class="stat-bar-home" style="width:${hp}%"></div>
                    <div class="stat-bar-away" style="width:${100 - hp}%"></div>
                  </div>
                  <strong>${av}</strong>
                </div>
              </div>`;
          }).join('')}

          ${(() => {
            const mvp = playerById(state, m.mvpPlayerId);
            return mvp ? `
              <div class="alert alert-success row-between">
                <div><strong>⭐ Лучший игрок:</strong> ${esc(mvp.name)}</div>
                <a href="#player/${mvp.id}" class="btn btn-sm btn-primary">Открыть игрока</a>
              </div>` : '';
          })()}

          <div class="card-muted">
            <div style="font-weight:700; margin-bottom:4px;">Отчёт о матче</div>
            <p style="font-size:0.86rem; color:var(--text-muted);">${esc(m.aiReport)}</p>
          </div>
        </div>
      </div>
    `}
  `;
}

// 8. ТАБЛИЦА
export function renderTable(state) {
  const standings = computeStandings(state);
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Турнирная таблица</h1>
        <p class="page-subtitle">Автоматически обновляется после каждого сыгранного тура</p>
      </div>
      <a href="#matches" class="btn btn-secondary">Матчи лиги</a>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Клуб</th>
            <th>И</th>
            <th>В</th>
            <th>Н</th>
            <th>П</th>
            <th>З-П</th>
            <th>РМ</th>
            <th>Очки</th>
            <th>Форма</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          ${standings.map((r) => {
            const zone = r.rank <= 4 ? 'zone-ucl' : r.rank <= 6 ? 'zone-uel' : r.rank >= 18 ? 'zone-rel' : '';
            const lastMatch = state.matches.filter((m) => m.played && (m.homeId === r.club.id || m.awayId === r.club.id)).slice(-1)[0];
            return `
              <tr class="${zone}">
                <td><strong>${r.rank}</strong></td>
                <td>
                  <div class="row">
                    ${clubCrest(r.club)}
                    <strong>${esc(r.club.name)}</strong>
                  </div>
                </td>
                <td>${r.played}</td>
                <td>${r.wins}</td>
                <td>${r.draws}</td>
                <td>${r.losses}</td>
                <td>${r.gf}-${r.ga}</td>
                <td>${r.gd > 0 ? '+' + r.gd : r.gd}</td>
                <td><strong style="color:var(--accent); font-size:0.98rem;">${r.points}</strong></td>
                <td>${formDots(r.form)}</td>
                <td>
                  <div class="row">
                    <a href="#club/${r.club.id}" class="btn btn-sm btn-secondary">Открыть клуб</a>
                    ${lastMatch ? `<a href="#match/${lastMatch.id}" class="btn btn-sm btn-ghost">Открыть матч</a>` : ''}
                  </div>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// 9. СТАТИСТИКА
export function renderStats(state) {
  const topScorers = [...state.players].sort((a, b) => b.stats.goals - a.stats.goals || b.rating - a.rating).slice(0, 6);
  const topAssists = [...state.players].sort((a, b) => b.stats.assists - a.stats.assists || b.rating - a.rating).slice(0, 6);
  const topRated = [...state.players].sort((a, b) => b.rating - a.rating).slice(0, 6);
  const topCards = [...state.players].sort((a, b) => (b.stats.yellow + b.stats.red * 2) - (a.stats.yellow + a.stats.red * 2)).slice(0, 6);

  const standings = computeStandings(state);
  const bestAttack = [...standings].sort((a, b) => b.gf - a.gf).slice(0, 5);
  const bestDefense = [...standings].sort((a, b) => a.ga - b.ga).slice(0, 5);

  const roundStats = [];
  for (let r = 1; r <= 19; r++) {
    const ms = state.matches.filter((m) => m.round === r && m.played);
    if (ms.length) {
      const goals = ms.reduce((s, m) => s + m.homeGoals + m.awayGoals, 0);
      roundStats.push({ round: r, matches: ms.length, goals, avg: (goals / ms.length).toFixed(2) });
    }
  }

  const renderPlayerList = (list, metricFn) => list.map((p) => {
    const c = clubById(state, p.clubId);
    return `
      <div class="card-muted row-between">
        <div>
          <div style="font-weight:700; font-size:0.9rem;">${esc(p.name)}</div>
          <div style="font-size:0.76rem; color:var(--text-muted);">${esc(c.name)} • ${p.pos}</div>
        </div>
        <div class="row">
          <span class="badge badge-green">${metricFn(p)}</span>
          <a href="#player/${p.id}" class="btn btn-sm btn-ghost">Открыть игрока</a>
        </div>
      </div>`;
  }).join('');

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Статистика лиги</h1>
        <p class="page-subtitle">Лидеры среди игроков, клубов и показатели по турам</p>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom:16px;">
      <div class="card">
        <div class="section-title">Топ-бомбардиры</div>
        <div class="stack">${renderPlayerList(topScorers, (p) => `${p.stats.goals} г.`)}</div>
      </div>
      <div class="card">
        <div class="section-title">Топ-ассистенты</div>
        <div class="stack">${renderPlayerList(topAssists, (p) => `${p.stats.assists} п.`)}</div>
      </div>
      <div class="card">
        <div class="section-title">Лучшие по рейтингу</div>
        <div class="stack">${renderPlayerList(topRated, (p) => `★ ${p.rating}`)}</div>
      </div>
      <div class="card">
        <div class="section-title">Больше всего карточек</div>
        <div class="stack">${renderPlayerList(topCards, (p) => `🟨 ${p.stats.yellow} 🟥 ${p.stats.red}`)}</div>
      </div>
    </div>

    <div class="grid grid-3">
      <div class="card">
        <div class="section-title">Лучшая атака</div>
        <div class="stack">
          ${bestAttack.map((r) => `
            <div class="card-muted row-between">
              <span>${esc(r.club.name)}</span>
              <div class="row">
                <span class="badge badge-green">${r.gf} голов</span>
                <a href="#club/${r.club.id}" class="btn btn-sm btn-ghost">Открыть клуб</a>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="card">
        <div class="section-title">Лучшая защита</div>
        <div class="stack">
          ${bestDefense.map((r) => `
            <div class="card-muted row-between">
              <span>${esc(r.club.name)}</span>
              <div class="row">
                <span class="badge badge-blue">${r.ga} пропущ.</span>
                <a href="#club/${r.club.id}" class="btn btn-sm btn-ghost">Открыть клуб</a>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="card">
        <div class="section-title">Статистика по турам</div>
        <div class="stack">
          ${roundStats.map((rs) => `
            <div class="card-muted row-between">
              <span>Тур ${rs.round} (${rs.matches} матчей)</span>
              <span class="badge">${rs.goals} голов (ср. ${rs.avg})</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

// 10. ПРОФИЛЬ ТРЕНЕРА + ЭКРАН ТРЕНЕРА + АДМИН-СИМУЛЯЦИЯ ТУРА
export function renderCoach(state, query) {
  const selectedClubId = Number(query.club || state.activeCoachClubId || 1);
  const club = clubById(state, selectedClubId) || state.clubs[0];
  const squad = state.players.filter((p) => p.clubId === club.id);
  const clubMatches = state.matches.filter((m) => m.homeId === club.id || m.awayId === club.id);
  const played = clubMatches.filter((m) => m.played);
  const nextMatch = clubMatches.find((m) => !m.played);

  let wins = 0; let draws = 0; let losses = 0;
  for (const m of played) {
    const isHome = m.homeId === club.id;
    const gf = isHome ? m.homeGoals : m.awayGoals;
    const ga = isHome ? m.awayGoals : m.homeGoals;
    if (gf > ga) wins++;
    else if (gf === ga) draws++;
    else losses++;
  }

  const validation = validateTactic(club.tactic);
  const lastPlayedRound = Math.max(1, state.currentRound - 1);
  const tgText = formatRoundForTelegram(state, state.matches.some((m) => m.round === state.currentRound && m.played) ? state.currentRound : lastPlayedRound);

  return `
    <div class="page-header">
      <div class="row">
        ${clubCrest(club, true)}
        <div>
          <h1 class="page-title">Тренер: ${esc(club.coach)}</h1>
          <p class="page-subtitle">Клуб: ${esc(club.name)} • Матчи: ${played.length} (В:${wins} Н:${draws} П:${losses})</p>
        </div>
      </div>
      <div class="row">
        <select id="coach-club-switch" aria-label="Выбрать клуб тренера">
          ${state.clubs.map((c) => `<option value="${c.id}" ${c.id === club.id ? 'selected' : ''}>${esc(c.name)} (${esc(c.coach)})</option>`).join('')}
        </select>
        <a href="#club/${club.id}" class="btn btn-secondary">Открыть клуб</a>
      </div>
    </div>

    <!-- ЭКРАН ТРЕНЕРА: всё в одном экране -->
    <div class="card coach-panel" style="margin-bottom:16px;">
      <div class="section-title">
        <span>Тактика и состав</span>
        <span class="badge badge-green">Старт: ${club.tactic.lineupIds.length}/11</span>
      </div>

      ${!validation.valid ? `
        <div class="alert alert-danger" style="margin-bottom:12px;">
          <strong>Нарушение правил тактики:</strong>
          <ul style="margin-left:18px; margin-top:4px;">
            ${validation.errors.map((e) => `<li><strong>${esc(e.title)}:</strong> ${esc(e.reason)}</li>`).join('')}
          </ul>
        </div>
      ` : `
        <div class="alert alert-success" style="margin-bottom:12px;">
          Тактика и состав корректны и готовы к туру.
        </div>
      `}

      <div class="grid grid-3" style="margin-bottom:14px;">
        <div class="field">
          <label>Схема</label>
          <select id="tactic-formation">
            ${Object.keys(FORMATIONS).map((f) => `<option value="${f}" ${club.tactic.formation === f ? 'selected' : ''}>${f}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Менталитет</label>
          <select id="tactic-mentality">
            ${MENTALITIES.map((m) => `<option value="${m.id}" ${club.tactic.mentality === m.id ? 'selected' : ''}>${m.label}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Особые указания</label>
          <select id="tactic-special">
            ${SPECIAL_ORDERS.map((s) => `<option value="${esc(s)}" ${club.tactic.specialOrder === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div style="margin-bottom:14px;">
        <div style="font-size:0.78rem; color:var(--text-muted); font-weight:600; margin-bottom:6px;">
          Инструкции (выберите 1–3 кнопками):
        </div>
        <div class="chip-group" id="tactic-instructions">
          ${INSTRUCTIONS.map((inst) => `
            <button type="button" class="chip-btn ${club.tactic.instructions.includes(inst.id) ? 'selected' : ''}" data-inst="${inst.id}">
              ${inst.label}
            </button>
          `).join('')}
        </div>
      </div>

      <div style="margin-bottom:14px;">
        <div class="field-label-sm">
          Состав из 18 игроков (нажмите, чтобы включить или убрать из основы):
        </div>
        <div class="squad-grid" id="tactic-lineup">
          ${squad.map((p) => {
            const inLineup = club.tactic.lineupIds.includes(p.id);
            return `
              <button type="button" class="squad-player-btn ${inLineup ? 'selected' : ''}" data-player-id="${p.id}">
                <span class="pos-tag pos-${p.pos}">${p.pos}</span>
                <span class="squad-player-name">${esc(p.name)}</span>
                <span class="squad-player-rat">${p.rating}</span>
              </button>`;
          }).join('')}
        </div>
      </div>

      <div class="coach-actions">
        <button type="button" class="btn btn-primary" id="save-tactic-btn">Сохранить тактику</button>
        ${nextMatch ? `<button type="button" class="btn btn-amber" data-sim-match="${nextMatch.id}">Сыграть матч (${club.short})</button>` : ''}
        <button type="button" class="btn btn-secondary" id="play-round-btn">Сыграть тур ${state.currentRound} (10 матчей)</button>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card stack">
        <div class="section-title">Достижения, тактики и история матчей</div>
        <div class="row">
          ${club.achievements.map((a) => `<span class="badge badge-amber">${esc(a)}</span>`).join('')}
        </div>
        <div class="card-muted" style="font-size:0.84rem;">
          <strong>Последние тактики:</strong> ${club.tacticHistory.slice(-3).map(esc).join(' → ')}
        </div>
        <div class="stack">
          ${played.slice(-4).reverse().map((m) => {
            const h = clubById(state, m.homeId);
            const a = clubById(state, m.awayId);
            return `
              <div class="card-muted row-between">
                <span>Т${m.round}: ${esc(h.name)} ${m.homeGoals}:${m.awayGoals} ${esc(a.name)}</span>
                <a href="#match/${m.id}" class="btn btn-sm btn-ghost">Открыть матч</a>
              </div>`;
          }).join('')}
        </div>
      </div>

      <div class="card stack">
        <div class="section-title">
          <span>Текст для Telegram (итоги тура)</span>
          <button type="button" class="btn btn-sm btn-primary" id="copy-tg-btn">Скопировать</button>
        </div>
        <div class="tg-box" id="tg-export-text">${esc(tgText)}</div>
      </div>
    </div>
  `;
}

// 11. ПРАВИЛА
export function renderRules() {
  const blocks = [
    ['Как играть', 'Каждый тренер управляет одним из 20 клубов лиги. Перед каждым туром вы выбираете стартовый состав из 11 игроков, схему, менталитет и инструкции.'],
    ['Как подавать тактику', 'Откройте раздел «Профиль тренера», выберите параметры из выпадающих списков и нажмите «Сохранить тактику» до дедлайна тура.'],
    ['Что запрещено', 'Запрещены несовместимые комбинации: «Прессинг + Низкий блок», «Оборонительный + Прессинг», «Атакующий + Низкий блок», а также более 3 инструкций одновременно.'],
    ['Как считаются очки', 'Победа — 3 очка, ничья — 1 очко, поражение — 0 очков. При равенстве очков учитываются разница мячей и количество забитых голов.'],
    ['Что делать при споре', 'Все расчёты симуляции детерминированы правилами движка. В спорных ситуациях решение принимает администратор лиги на основе лога матча.'],
    ['Как назначается судья', 'Судья назначается автоматически на каждый матч тура из пула арбитров лиги перед публикацией расписания.']
  ];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Правила лиги</h1>
        <p class="page-subtitle">Регламент турнира, подача тактик и начисление очков</p>
      </div>
      <div class="row">
        <a href="#tactics" class="btn btn-primary">Открыть тактики</a>
        <a href="#rules" class="btn btn-secondary">Открыть правила</a>
      </div>
    </div>

    <div class="grid grid-2">
      ${blocks.map(([title, text]) => `
        <div class="card">
          <div class="section-title">${esc(title)}</div>
          <p style="font-size:0.9rem; color:var(--text-muted);">${esc(text)}</p>
        </div>
      `).join('')}
    </div>
  `;
}

// 12. ТАКТИКИ
export function renderTactics() {
  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Тактики и запреты</h1>
        <p class="page-subtitle">Схемы, инструкции, сильные/слабые стороны и ограничения</p>
      </div>
      <div class="row">
        <a href="#rules" class="btn btn-secondary">Открыть правила</a>
        <a href="#coach" class="btn btn-primary">Открыть клуб / тренера</a>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom:16px;">
      <div class="card">
        <div class="section-title">Схемы</div>
        <div class="stack">
          ${Object.values(FORMATIONS).map((f) => `
            <div class="card-muted">
              <strong>${f.label}</strong>
              <div style="font-size:0.84rem; color:var(--text-muted);">${esc(f.desc)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="section-title">Инструкции</div>
        <div class="stack">
          ${INSTRUCTIONS.map((i) => `
            <div class="card-muted">
              <strong>${i.label}</strong>
              <div style="font-size:0.84rem; color:var(--text-muted);">${esc(i.desc)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="section-title">Какие тактики сильны против каких</div>
        <div class="stack">
          ${TACTIC_MATCHUPS.map((m) => `
            <div class="card-muted">
              <div><span class="badge badge-green">${esc(m.strong)}</span> сильнее <span class="badge badge-amber">${esc(m.weak)}</span></div>
              <div style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">${esc(m.note)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="section-title">Запрещённые комбинации</div>
        <div class="stack">
          ${FORBIDDEN_RULES.map((r) => `
            <div class="alert alert-danger">
              <strong>${esc(r.title)}</strong>
              <div style="font-size:0.82rem; margin-top:2px;">${esc(r.reason)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

// 13. ИИ-КОНТЕНТ
export function renderAiContent(state) {
  const reports = state.matches.filter((m) => m.played && m.aiReport).slice(-6).reverse();

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">ИИ-контент лиги</h1>
        <p class="page-subtitle">Репортажи матчей, герои тура, пресс-конференции, слухи и интервью</p>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom:16px;">
      <div class="card">
        <div class="section-title">Лента событий, слухов и пресс-конференций</div>
        <div class="stack">
          ${state.aiFeed.slice(0, 10).map((item) => `
            <div class="card-muted stack">
              <div class="row-between">
                <span class="badge badge-blue">${esc(item.type)}</span>
                <span style="font-size:0.75rem; color:var(--text-muted);">Тур ${item.round}</span>
              </div>
              <div style="font-weight:700;">${esc(item.title)}</div>
              <p style="font-size:0.85rem; color:var(--text-muted);">${esc(item.text)}</p>
              <div class="row">
                ${item.matchId ? `<a href="#match/${item.matchId}" class="btn btn-sm btn-ghost">Открыть матч</a>` : ''}
                ${item.playerId ? `<a href="#player/${item.playerId}" class="btn btn-sm btn-ghost">Открыть игрока</a>` : ''}
                ${item.clubId ? `<a href="#coach?club=${item.clubId}" class="btn btn-sm btn-ghost">Открыть тренера</a>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="section-title">Репортажи последних матчей</div>
        <div class="stack">
          ${reports.map((m) => {
            const h = clubById(state, m.homeId);
            const a = clubById(state, m.awayId);
            return `
              <div class="card-muted stack">
                <div class="row-between">
                  <strong>Т${m.round}: ${esc(h.name)} ${m.homeGoals}:${m.awayGoals} ${esc(a.name)}</strong>
                  <a href="#match/${m.id}" class="btn btn-sm btn-secondary">Открыть матч</a>
                </div>
                <p style="font-size:0.84rem; color:var(--text-muted);">${esc(m.aiReport)}</p>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}
