import { createInitialState } from './data.js';
import {
  validateTactic,
  simulateMatch,
  simulateRound,
  getTacticLabel
} from './engine.js';
import {
  renderHome,
  renderClubs,
  renderClubDetail,
  renderPlayers,
  renderPlayerDetail,
  renderMatches,
  renderMatchDetail,
  renderTable,
  renderStats,
  renderCoach,
  renderRules,
  renderTactics,
  renderAiContent
} from './pages.js';

const STORAGE_KEY = 'liga_pro_state_v1';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.clubs) && Array.isArray(parsed.matches)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Не удалось загрузить состояние из localStorage:', e);
  }
  return createInitialState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Не удалось сохранить состояние:', e);
  }
}

let state = loadState();

const appEl = document.getElementById('app');
const sidebarEl = document.getElementById('sidebar');
const backdropEl = document.getElementById('sidebar-backdrop');
const menuToggleBtn = document.getElementById('menu-toggle');
const menuCloseBtn = document.getElementById('menu-close');
const mobileMoreBtn = document.getElementById('mobile-more-btn');
const resetSeasonBtn = document.getElementById('reset-season-btn');
const roundInfoEl = document.getElementById('sidebar-round-info');
const toastContainer = document.getElementById('toast-container');

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function closeMobileMenu() {
  sidebarEl.classList.remove('open');
  backdropEl.classList.remove('open');
}

function openMobileMenu() {
  sidebarEl.classList.add('open');
  backdropEl.classList.add('open');
}

menuToggleBtn?.addEventListener('click', openMobileMenu);
mobileMoreBtn?.addEventListener('click', openMobileMenu);
menuCloseBtn?.addEventListener('click', closeMobileMenu);
backdropEl?.addEventListener('click', closeMobileMenu);

resetSeasonBtn?.addEventListener('click', () => {
  state = createInitialState();
  saveState();
  render();
  closeMobileMenu();
  showToast('Сезон сброшен к начальному состоянию');
});

function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || 'home';
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const query = {};
  if (queryPart) {
    const params = new URLSearchParams(queryPart);
    for (const [k, v] of params.entries()) {
      query[k] = v;
    }
  }
  return {
    route: segments[0] || 'home',
    param: segments[1] || null,
    query
  };
}

function getNavRoute(route) {
  if (route === 'club') return 'clubs';
  if (route === 'player') return 'players';
  if (route === 'match') return 'matches';
  return route;
}

function updateSidebar(activeRoute) {
  const navKey = getNavRoute(activeRoute);
  document.querySelectorAll('#nav-list .nav-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.route === navKey);
  });
  document.querySelectorAll('#mobile-tabbar .tab-item[data-route]').forEach((el) => {
    el.classList.toggle('active', el.dataset.route === navKey);
  });
  if (roundInfoEl) {
    const allPlayed = state.matches.every((m) => m.played);
    roundInfoEl.textContent = allPlayed
      ? 'Сезон завершён (19/19)'
      : `Тур ${state.currentRound} • Дедлайн: ${state.deadline || '20:00'}`;
  }
}

function render() {
  const { route, param, query } = parseHash();
  updateSidebar(route);

  let html = '';
  switch (route) {
    case 'home':
      html = renderHome(state);
      break;
    case 'clubs':
      html = renderClubs(state);
      break;
    case 'club':
      html = renderClubDetail(state, param);
      break;
    case 'players':
      html = renderPlayers(state, query);
      break;
    case 'player':
      html = renderPlayerDetail(state, param);
      break;
    case 'matches':
      html = renderMatches(state, query);
      break;
    case 'match':
      html = renderMatchDetail(state, param);
      break;
    case 'table':
      html = renderTable(state);
      break;
    case 'stats':
      html = renderStats(state);
      break;
    case 'coach':
      if (query.club) {
        state.activeCoachClubId = Number(query.club);
      }
      html = renderCoach(state, query);
      break;
    case 'rules':
      html = renderRules();
      break;
    case 'tactics':
      html = renderTactics();
      break;
    case 'ai':
      html = renderAiContent(state);
      break;
    default:
      html = renderHome(state);
      break;
  }

  appEl.innerHTML = html;
  bindPageEvents(route, query);
}

function updateQueryHash(baseRoute, formEl) {
  const data = new FormData(formEl);
  const params = new URLSearchParams();
  for (const [k, v] of data.entries()) {
    const val = String(v).trim();
    if (val) params.set(k, val);
  }
  const qs = params.toString();
  const nextHash = `#${baseRoute}${qs ? '?' + qs : ''}`;
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  }
}

function getActiveCoachClub(query) {
  const clubId = Number(query?.club || state.activeCoachClubId || 1);
  return state.clubs.find((c) => c.id === clubId) || state.clubs[0];
}

function bindPageEvents(route, query) {
  // Закрытие мобильного меню при переходе по ссылкам
  appEl.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', closeMobileMenu);
  });

  // Фильтры игроков
  const playersForm = document.getElementById('players-filter-form');
  if (playersForm) {
    playersForm.querySelectorAll('select').forEach((sel) => {
      sel.addEventListener('change', () => updateQueryHash('players', playersForm));
    });
    const searchInput = playersForm.querySelector('input[name="q"]');
    if (searchInput) {
      let timer;
      searchInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          const pos = searchInput.selectionStart;
          updateQueryHash('players', playersForm);
          const newInput = document.querySelector('#players-filter-form input[name="q"]');
          if (newInput) {
            newInput.focus();
            if (typeof pos === 'number') newInput.setSelectionRange(pos, pos);
          }
        }, 250);
      });
    }
    playersForm.addEventListener('submit', (e) => {
      e.preventDefault();
      updateQueryHash('players', playersForm);
    });
  }

  // Фильтры матчей
  const matchesForm = document.getElementById('matches-filter-form');
  if (matchesForm) {
    matchesForm.querySelectorAll('select').forEach((sel) => {
      sel.addEventListener('change', () => updateQueryHash('matches', matchesForm));
    });
  }

  // Симуляция отдельного матча
  appEl.querySelectorAll('[data-sim-match]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const matchId = Number(btn.dataset.simMatch);
      const res = simulateMatch(state, matchId);
      if (res) {
        saveState();
        const h = state.clubs.find((c) => c.id === res.homeId);
        const a = state.clubs.find((c) => c.id === res.awayId);
        showToast(`Матч сыгран: ${h.name} ${res.homeGoals}:${res.awayGoals} ${a.name}`);
        render();
      }
    });
  });

  // Экран тренера
  if (route === 'coach') {
    const club = getActiveCoachClub(query);

    const clubSwitch = document.getElementById('coach-club-switch');
    clubSwitch?.addEventListener('change', () => {
      const newId = Number(clubSwitch.value);
      state.activeCoachClubId = newId;
      saveState();
      window.location.hash = `#coach?club=${newId}`;
    });

    const formationSel = document.getElementById('tactic-formation');
    const mentalitySel = document.getElementById('tactic-mentality');
    const specialSel = document.getElementById('tactic-special');

    formationSel?.addEventListener('change', () => {
      club.tactic.formation = formationSel.value;
      saveState();
      render();
    });

    mentalitySel?.addEventListener('change', () => {
      club.tactic.mentality = mentalitySel.value;
      saveState();
      render();
    });

    specialSel?.addEventListener('change', () => {
      club.tactic.specialOrder = specialSel.value;
      saveState();
      render();
    });

    document.querySelectorAll('#tactic-instructions [data-inst]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const instId = btn.dataset.inst;
        const idx = club.tactic.instructions.indexOf(instId);
        if (idx >= 0) {
          club.tactic.instructions.splice(idx, 1);
        } else {
          if (club.tactic.instructions.length >= 3) {
            showToast('Можно выбрать не более 3 инструкций');
            return;
          }
          club.tactic.instructions.push(instId);
        }
        saveState();
        render();
      });
    });

    document.querySelectorAll('#tactic-lineup [data-player-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const playerId = Number(btn.dataset.playerId);
        const idx = club.tactic.lineupIds.indexOf(playerId);
        if (idx >= 0) {
          club.tactic.lineupIds.splice(idx, 1);
        } else {
          if (club.tactic.lineupIds.length >= 11) {
            showToast('В стартовом составе уже 11 игроков. Сначала уберите кого-то.');
            return;
          }
          club.tactic.lineupIds.push(playerId);
        }
        saveState();
        render();
      });
    });

    document.getElementById('save-tactic-btn')?.addEventListener('click', () => {
      const check = validateTactic(club.tactic);
      if (!check.valid) {
        showToast(`Ошибка: ${check.errors[0].title}`);
        return;
      }
      const label = getTacticLabel(club.tactic);
      if (club.tacticHistory[club.tacticHistory.length - 1] !== label) {
        club.tacticHistory.push(label);
      }
      saveState();
      showToast(`Тактика клуба «${club.name}» сохранена!`);
      render();
    });

    document.getElementById('play-round-btn')?.addEventListener('click', () => {
      const targetRound = state.currentRound;
      const { simulated, warnings } = simulateRound(state, targetRound);
      if (!simulated.length) {
        showToast(`Все матчи тура ${targetRound} уже сыграны`);
        return;
      }
      saveState();
      if (warnings.length) {
        showToast(`Тур ${targetRound} сыгран! Автоисправлений тактики: ${warnings.length}`);
      } else {
        showToast(`Тур ${targetRound} успешно сыгран (${simulated.length} матчей)!`);
      }
      render();
    });

    document.getElementById('copy-tg-btn')?.addEventListener('click', async () => {
      const text = document.getElementById('tg-export-text')?.textContent || '';
      try {
        await navigator.clipboard.writeText(text);
        showToast('Текст для Telegram скопирован!');
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast('Текст для Telegram скопирован!');
      }
    });
  }
}

window.addEventListener('hashchange', () => {
  closeMobileMenu();
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
});

document.querySelectorAll('#nav-list .nav-item').forEach((item) => {
  item.addEventListener('click', closeMobileMenu);
});

render();
