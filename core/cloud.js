// ============================================================================
// CORE/CLOUD.JS — ESTADO UNIFICADO v3.3, SYNC GITHUB GIST PRIVADO, RACHA,
// SRS SM-2 Y MARCADORES DE GLOSARIO (★ ME CUESTA)
// ============================================================================
(function() {
  const STATE_KEY = 'rk_v3_state';
  const GIST_CFG_KEY = 'rk_v3_gist_cfg';
  const GIST_FILENAME = 'revalida_kine_v3_progress.json';

  let syncTimer = null;
  let syncStatus = { state: 'idle', text: 'Local' };
  const listeners = new Set();

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDaysISO(baseISO, days) {
    const [y, m, d] = baseISO.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + days);
    const ny = dt.getFullYear();
    const nm = String(dt.getMonth() + 1).padStart(2, '0');
    const nd = String(dt.getDate()).padStart(2, '0');
    return `${ny}-${nm}-${nd}`;
  }

  function defaultState() {
    return {
      version: 3,
      updatedAt: new Date(0).toISOString(),
      lessons: {},       // { L133: { status, bestPct, bestScore, lastStudied, timeSpentSec, capa0Passed, examAttempts } }
      srs: {},           // { 'L133_fc_0' | 'L135_gl_Ppl': { id, lessonId, lessonNum, lessonTitle, front, back, ease, interval, reps, dueDate, lapses, source? } }
      wrongBank: {},     // { 'L133_q0': { lessonId, lessonNum, lessonTitle, q, options, correct, exp, misses, lastMissed } }
      glossaryStars: {}, // { 'L135::Ppl': { id, lessonId, lessonNum, lessonTitle, termKey, type, abbr, short, term, simple, analogy, role, metric, contrast, starredAt } }
      streak: { current: 0, best: 0, activeDates: [] },
      settings: { targetDate: '2027-05-15' }
    };
  }

  function normalizeState(rawObj) {
    const parsed = rawObj && typeof rawObj === 'object' ? rawObj : {};
    return {
      ...defaultState(),
      ...parsed,
      lessons: parsed.lessons || {},
      srs: parsed.srs || {},
      wrongBank: parsed.wrongBank || {},
      glossaryStars: parsed.glossaryStars || {},
      streak: { current: 0, best: 0, activeDates: [], ...(parsed.streak || {}) },
      settings: { targetDate: '2027-05-15', ...(parsed.settings || {}) }
    };
  }

  function getState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  function getGistConfig() {
    try {
      return JSON.parse(localStorage.getItem(GIST_CFG_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  function setGistConfig(cfg) {
    localStorage.setItem(GIST_CFG_KEY, JSON.stringify(cfg || {}));
    updateSyncStatus(cfg && cfg.token && cfg.gistId ? 'ready' : 'unconfigured',
      cfg && cfg.token && cfg.gistId ? 'Nube lista' : 'Solo local');
  }

  function emit() {
    listeners.forEach(fn => { try { fn(syncStatus); } catch(e) {} });
  }

  function updateSyncStatus(state, text) {
    syncStatus = { state, text };
    emit();
  }

  function onSyncChange(fn) {
    listeners.add(fn);
    fn(syncStatus);
    return () => listeners.delete(fn);
  }

  function computeStreak(dates) {
    const uniq = Array.from(new Set(dates || [])).sort();
    if (!uniq.length) return { current: 0, best: 0, activeDates: [] };

    let best = 1, run = 1;
    for (let i = 1; i < uniq.length; i++) {
      if (addDaysISO(uniq[i - 1], 1) === uniq[i]) {
        run++;
        if (run > best) best = run;
      } else {
        run = 1;
      }
    }

    const today = todayISO();
    const yesterday = addDaysISO(today, -1);
    const last = uniq[uniq.length - 1];
    let current = 0;
    if (last === today || last === yesterday) {
      current = 1;
      for (let i = uniq.length - 2; i >= 0; i--) {
        if (addDaysISO(uniq[i], 1) === uniq[i + 1]) current++;
        else break;
      }
    }
    return { current, best: Math.max(best, current), activeDates: uniq.slice(-365) };
  }

  function saveState(nextState, skipCloudPush) {
    const clean = normalizeState(nextState);
    clean.updatedAt = new Date().toISOString();
    clean.streak = computeStreak(clean.streak.activeDates);
    localStorage.setItem(STATE_KEY, JSON.stringify(clean));
    if (!skipCloudPush) scheduleCloudPush();
    emit();
    return clean;
  }

  function mutate(fn) {
    const st = getState();
    fn(st);
    return saveState(st, false);
  }

  function recordStudyActivity() {
    mutate(st => {
      const t = todayISO();
      if (!st.streak.activeDates.includes(t)) st.streak.activeDates.push(t);
    });
  }

  // ---- SRS SM-2 ----
  // quality: 1 (Otra vez), 2 (Difícil), 3 (Bien), 4 (Fácil)
  function previewNextInterval(card, quality) {
    const reps = card.reps || 0;
    const interval = card.interval || 0;
    let ease = card.ease || 2.5;
    if (quality === 1) return 1;
    if (quality === 2) return reps === 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
    if (quality === 3) {
      if (reps === 0) return 1;
      if (reps === 1) return 3;
      if (reps === 2) return 7;
      return Math.max(1, Math.round(interval * ease));
    }
    if (quality === 4) {
      if (reps === 0) return 4;
      if (reps === 1) return 7;
      return Math.max(1, Math.round(interval * ease * 1.3));
    }
    return 1;
  }

  function rateSrsCard(cardId, quality) {
    const today = todayISO();
    mutate(st => {
      const card = st.srs[cardId];
      if (!card) return;
      const nextInt = previewNextInterval(card, quality);
      if (quality === 1) {
        card.reps = 0;
        card.lapses = (card.lapses || 0) + 1;
        card.ease = Math.max(1.3, (card.ease || 2.5) - 0.2);
      } else if (quality === 2) {
        card.reps = (card.reps || 0) + 1;
        card.ease = Math.max(1.3, (card.ease || 2.5) - 0.15);
      } else if (quality === 3) {
        card.reps = (card.reps || 0) + 1;
      } else if (quality === 4) {
        card.reps = (card.reps || 0) + 1;
        card.ease = Math.min(3.0, (card.ease || 2.5) + 0.15);
      }
      card.interval = nextInt;
      card.dueDate = addDaysISO(today, nextInt);
      card.lastReviewed = today;
      if (!st.streak.activeDates.includes(today)) st.streak.activeDates.push(today);
    });
  }

  function seedLessonSrs(lessonMeta, flashcards) {
    if (!Array.isArray(flashcards) || !flashcards.length) return;
    const today = todayISO();
    const tomorrow = addDaysISO(today, 1);
    mutate(st => {
      flashcards.forEach((fc, idx) => {
        const cid = `${lessonMeta.id}_fc_${idx}`;
        if (!st.srs[cid]) {
          st.srs[cid] = {
            id: cid,
            lessonId: lessonMeta.id,
            lessonNum: lessonMeta.num,
            lessonTitle: lessonMeta.title,
            front: fc.front,
            back: fc.back,
            ease: 2.5,
            interval: 1,
            reps: 0,
            lapses: 0,
            dueDate: tomorrow
          };
        } else {
          // Actualiza texto si la lección se editó, conservando el calendario SM-2
          st.srs[cid].front = fc.front;
          st.srs[cid].back = fc.back;
        }
      });
    });
  }

  function getDueSrsCards() {
    const st = getState();
    const today = todayISO();
    return Object.values(st.srs)
      .filter(c => c.dueDate <= today)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || (b.lapses - a.lapses));
  }

  // ---- GLOSARIO ★ ME CUESTA + SINCRONIZACIÓN CON SRS SM-2 Y ANKI ----
  function makeGlossaryStarId(lessonId, termKey) {
    return `${lessonId}::${termKey}`;
  }

  function makeGlossarySrsId(lessonId, termKey) {
    return `${lessonId}_gl_${termKey}`;
  }

  function ensurePeriod(str) {
    const s = String(str || '').trim();
    if (!s) return '';
    return /[.!?]$/.test(s) ? s : `${s}.`;
  }

  function inferGlossaryType(termKey, entry) {
    if (entry && (entry.type === 'sigla' || entry.type === 'termino')) return entry.type;
    if (entry && entry.abbr) return 'sigla';
    const key = String(termKey || '').trim();
    const term = String((entry && entry.term) || '');
    if (/^[A-Z0-9]{1,6}$/.test(key)) return 'sigla';
    if (key.length <= 7 && /[a-z][A-Z]/.test(key)) return 'sigla';
    if (/^P[a-z]{1,3}$/.test(key) && /presi[oó]n/i.test(term)) return 'sigla';
    if (key.length <= 6 && term.includes(`(${key})`)) return 'sigla';
    return 'termino';
  }

  function getGlossaryPromptLabel(termKey, entry) {
    const e = entry || {};
    const type = inferGlossaryType(termKey, e);
    if (e.abbr && type === 'sigla') return String(e.abbr).trim();
    if (type === 'sigla') return String(termKey || e.short || e.term || '').trim();
    return String(e.label || e.short || e.term || termKey || '').trim();
  }

  function buildGlossaryCardContent(entry, termKey) {
    const e = entry || {};
    const promptLabel = getGlossaryPromptLabel(termKey, e);
    const front = `¿Qué significa y cuál es la función de ${promptLabel}?`;

    const parts = [];
    const title = String(e.term || e.short || termKey || '').trim();
    const simple = String(e.simple || '').trim();
    if (title && simple) {
      parts.push(ensurePeriod(`${title} — ${simple}`));
    } else if (title || simple) {
      parts.push(ensurePeriod(title || simple));
    }
    if (e.analogy) parts.push(`Analogía: ${ensurePeriod(e.analogy)}`);
    if (e.role) parts.push(`Función: ${ensurePeriod(e.role)}`);
    if (e.metric) parts.push(`Cifra/fórmula: ${ensurePeriod(e.metric)}`);
    if (e.contrast) parts.push(`No confundir con: ${ensurePeriod(e.contrast)}`);

    return {
      front,
      back: parts.join(' ').trim()
    };
  }

  function isGlossaryStarred(lessonId, termKey) {
    const st = getState();
    return Boolean(st.glossaryStars && st.glossaryStars[makeGlossaryStarId(lessonId, termKey)]);
  }

  function getGlossaryStars(lessonId) {
    const st = getState();
    const list = Object.values(st.glossaryStars || {});
    const filtered = lessonId ? list.filter(item => item.lessonId === lessonId) : list;
    return filtered.sort((a, b) =>
      (a.lessonNum || 0) - (b.lessonNum || 0) ||
      String(a.term || a.termKey || '').localeCompare(String(b.term || b.termKey || ''), 'es')
    );
  }

  function toggleGlossaryStar(lessonMeta, termKey, entry) {
    if (!lessonMeta || !lessonMeta.id || !termKey) return { starred: false };
    const starId = makeGlossaryStarId(lessonMeta.id, termKey);
    const srsId = makeGlossarySrsId(lessonMeta.id, termKey);
    const today = todayISO();
    let starred = false;

    mutate(st => {
      st.glossaryStars = st.glossaryStars || {};
      if (st.glossaryStars[starId]) {
        delete st.glossaryStars[starId];
        if (st.srs[srsId]) delete st.srs[srsId];
        starred = false;
      } else {
        const e = entry || {};
        const type = inferGlossaryType(termKey, e);
        const content = buildGlossaryCardContent(e, termKey);
        st.glossaryStars[starId] = {
          id: starId,
          lessonId: lessonMeta.id,
          lessonNum: lessonMeta.num,
          lessonTitle: lessonMeta.title,
          termKey,
          type,
          abbr: e.abbr || (type === 'sigla' ? termKey : ''),
          short: e.short || '',
          term: e.term || termKey,
          simple: e.simple || '',
          analogy: e.analogy || '',
          role: e.role || '',
          metric: e.metric || '',
          contrast: e.contrast || '',
          starredAt: new Date().toISOString()
        };
        st.srs[srsId] = {
          id: srsId,
          source: 'glossary',
          starId,
          termKey,
          lessonId: lessonMeta.id,
          lessonNum: lessonMeta.num,
          lessonTitle: lessonMeta.title,
          front: content.front,
          back: content.back,
          ease: 2.5,
          interval: 1,
          reps: 0,
          lapses: 0,
          dueDate: today
        };
        starred = true;
      }
    });

    return { starred, starId, srsId };
  }

  // Actualiza el contenido de estrellas y tarjetas SRS si una lección enriqueció su glosario,
  // conservando intacto el calendario SM-2 y evitando pushes innecesarios si nada cambió.
  function syncGlossaryStarMetadata(lessonMeta, glossary) {
    if (!lessonMeta || !lessonMeta.id || !glossary) return false;
    const st = getState();
    const stars = st.glossaryStars || {};
    let changed = false;

    Object.keys(stars).forEach(starId => {
      const rec = stars[starId];
      if (!rec || rec.lessonId !== lessonMeta.id) return;
      const entry = glossary[rec.termKey];
      if (!entry) return;

      const type = inferGlossaryType(rec.termKey, entry);
      const nextFields = {
        lessonNum: lessonMeta.num,
        lessonTitle: lessonMeta.title,
        type,
        abbr: entry.abbr || (type === 'sigla' ? rec.termKey : ''),
        short: entry.short || '',
        term: entry.term || rec.termKey,
        simple: entry.simple || '',
        analogy: entry.analogy || '',
        role: entry.role || '',
        metric: entry.metric || '',
        contrast: entry.contrast || ''
      };
      Object.keys(nextFields).forEach(k => {
        if (rec[k] !== nextFields[k]) {
          rec[k] = nextFields[k];
          changed = true;
        }
      });

      const content = buildGlossaryCardContent(entry, rec.termKey);
      const srsId = makeGlossarySrsId(lessonMeta.id, rec.termKey);
      if (st.srs[srsId]) {
        if (st.srs[srsId].front !== content.front || st.srs[srsId].back !== content.back) {
          st.srs[srsId].front = content.front;
          st.srs[srsId].back = content.back;
          st.srs[srsId].lessonNum = lessonMeta.num;
          st.srs[srsId].lessonTitle = lessonMeta.title;
          changed = true;
        }
      }
    });

    if (changed) saveState(st, false);
    return changed;
  }

  function formatGlossaryAnkiText(lessonId) {
    const stars = getGlossaryStars(lessonId);
    const cleanCell = s => String(s || '').replace(/;/g, ',').replace(/\r?\n+/g, ' ').trim();
    return stars.map(rec => {
      const c = buildGlossaryCardContent(rec, rec.termKey);
      return `${cleanCell(c.front)};${cleanCell(c.back)}`;
    }).join('\n');
  }

  // ---- GITHUB GIST CLOUD SYNC ----
  async function pushToGist() {
    const cfg = getGistConfig();
    if (!cfg.token || !cfg.gistId) {
      updateSyncStatus('unconfigured', 'Solo local');
      return { ok: false, reason: 'unconfigured' };
    }
    updateSyncStatus('syncing', 'Guardando en nube...');
    try {
      const st = getState();
      const res = await fetch(`https://api.github.com/gists/${cfg.gistId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${cfg.token}`,
          'Accept': 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          description: 'Progreso Reválida Kinesiología v3 (Sincronización automática)',
          files: {
            [GIST_FILENAME]: { content: JSON.stringify(st, null, 2) }
          }
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      cfg.lastSync = new Date().toISOString();
      localStorage.setItem(GIST_CFG_KEY, JSON.stringify(cfg));
      updateSyncStatus('synced', 'Sincronizado');
      return { ok: true };
    } catch (err) {
      updateSyncStatus('error', 'Error nube (guardado local)');
      return { ok: false, error: err.message };
    }
  }

  async function pullFromGist() {
    const cfg = getGistConfig();
    if (!cfg.token || !cfg.gistId) {
      updateSyncStatus('unconfigured', 'Solo local');
      return { ok: false, reason: 'unconfigured' };
    }
    updateSyncStatus('syncing', 'Sincronizando...');
    try {
      const res = await fetch(`https://api.github.com/gists/${cfg.gistId}?t=${Date.now()}`, {
        headers: {
          'Authorization': `Bearer ${cfg.token}`,
          'Accept': 'application/vnd.github+json'
        }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const file = data.files && data.files[GIST_FILENAME];
      const localSt = getState();

      if (file && file.content) {
        const remoteSt = JSON.parse(file.content);
        const remoteTs = new Date(remoteSt.updatedAt || 0).getTime();
        const localTs = new Date(localSt.updatedAt || 0).getTime();
        if (remoteTs > localTs) {
          const merged = normalizeState(remoteSt);
          merged.streak = computeStreak(merged.streak.activeDates);
          localStorage.setItem(STATE_KEY, JSON.stringify(merged));
          cfg.lastSync = new Date().toISOString();
          localStorage.setItem(GIST_CFG_KEY, JSON.stringify(cfg));
          updateSyncStatus('synced', 'Sincronizado');
          return { ok: true, direction: 'pulled' };
        } else if (localTs > remoteTs) {
          await pushToGist();
          return { ok: true, direction: 'pushed' };
        }
      } else {
        await pushToGist();
        return { ok: true, direction: 'initialized' };
      }
      updateSyncStatus('synced', 'Sincronizado');
      return { ok: true, direction: 'equal' };
    } catch (err) {
      updateSyncStatus('error', 'Error nube (modo local)');
      return { ok: false, error: err.message };
    }
  }

  async function createPrivateGist(token) {
    updateSyncStatus('syncing', 'Creando Gist privado...');
    try {
      const st = getState();
      st.updatedAt = new Date().toISOString();
      const res = await fetch('https://api.github.com/gists', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          description: 'Progreso Reválida Kinesiología v3 (Sincronización automática)',
          public: false,
          files: {
            [GIST_FILENAME]: { content: JSON.stringify(st, null, 2) }
          }
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setGistConfig({ token, gistId: data.id, lastSync: new Date().toISOString() });
      updateSyncStatus('synced', 'Gist creado y sincronizado');
      return { ok: true, gistId: data.id };
    } catch (err) {
      updateSyncStatus('error', 'No se pudo crear el Gist');
      return { ok: false, error: err.message };
    }
  }

  function scheduleCloudPush() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { pushToGist(); }, 1100);
  }

  function daysUntil(targetISO) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [y, m, d] = (targetISO || '2027-05-15').split('-').map(Number);
    const target = new Date(y, m - 1, d);
    return Math.ceil((target - today) / 86400000);
  }

  function fisherYates(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Inicializar estado de badge al cargar
  const initCfg = getGistConfig();
  if (initCfg.token && initCfg.gistId) {
    updateSyncStatus('ready', 'Nube activa');
  } else {
    updateSyncStatus('unconfigured', 'Solo local');
  }

  window.RK_CLOUD = {
    todayISO,
    addDaysISO,
    daysUntil,
    fisherYates,
    getState,
    saveState,
    mutate,
    recordStudyActivity,
    previewNextInterval,
    rateSrsCard,
    seedLessonSrs,
    getDueSrsCards,
    makeGlossaryStarId,
    makeGlossarySrsId,
    inferGlossaryType,
    buildGlossaryCardContent,
    isGlossaryStarred,
    getGlossaryStars,
    toggleGlossaryStar,
    syncGlossaryStarMetadata,
    formatGlossaryAnkiText,
    getGistConfig,
    setGistConfig,
    pullFromGist,
    pushToGist,
    createPrivateGist,
    onSyncChange,
    defaultState
  };
})();
