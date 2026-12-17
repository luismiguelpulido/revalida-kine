// ============================================================================
// CORE/CLOUD.JS — ESTADO UNIFICADO v3.4.1, SYNC GITHUB GIST PRIVADO, RACHA,
// SRS SM-2 Y GLOSARIO CANÓNICO UNIFICADO (★ ME CUESTA SIN DUPLICADOS)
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

  // ---- HELPERS DE NORMALIZACIÓN Y CLAVE CANÓNICA DE GLOSARIO ----
  function stripAccents(str) {
    return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function slugify(str) {
    return stripAccents(str)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  // Preserva el separador doble '__' en conceptId (slugify lo colapsaba a '_')
  function normalizeConceptId(str) {
    return stripAccents(str)
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/_{3,}/g, '__')
      .replace(/^_+|_+$/g, '');
  }

  function stripParens(str) {
    let prev = null;
    let out = String(str || '');
    while (prev !== out) {
      prev = out;
      out = out.replace(/\([^()]*\)/g, ' ');
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  function ensurePeriod(str) {
    const s = String(str || '').trim();
    if (!s) return '';
    return /[.!?]$/.test(s) ? s : `${s}.`;
  }

  function normalizeTextKey(str) {
    return stripAccents(str)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function inferGlossaryType(termKey, entry) {
    const e = entry || {};
    if (e.type === 'sigla' || e.type === 'termino') return e.type;
    if (e.abbr) return 'sigla';
    const key = String(termKey || '').trim();
    const term = String(e.term || '').trim();
    if (/^[A-Z0-9]{2,6}(?:_[A-Z0-9]{2,6})+$/.test(key)) return 'sigla';
    if (/^[A-Z0-9]{1,6}$/.test(key)) return 'sigla';
    if (/^P[a-zA-Z0-9]{1,4}$/.test(key) && /presi[oó]n/i.test(term)) return 'sigla';
    if (/^(?:s?Ig[A-Z]|SpO2|FiO2|PaO2|PaCO2|SaO2|VO2|VCO2|FEV1|VEF1|CVF|FVC)$/.test(key)) return 'sigla';
    if (key.length > 0 && key.length <= 6 && term.includes(`(${key})`)) return 'sigla';
    return 'termino';
  }

  function extractGlossaryAbbr(termKey, entry) {
    const e = entry || {};
    if (e.abbr) return String(e.abbr).trim();
    const type = inferGlossaryType(termKey, e);
    if (type !== 'sigla') return '';
    const key = String(termKey || '').trim();
    if (key.includes('_') && /^[A-Z0-9_]+$/.test(key)) {
      return key.replace(/_/g, ' / ');
    }
    return key;
  }

  function makeGlossaryConceptId(termKey, entry) {
    const e = entry || {};
    if (e.conceptId) return normalizeConceptId(e.conceptId);
    const type = inferGlossaryType(termKey, e);
    const abbr = extractGlossaryAbbr(termKey, e);
    const baseName = stripParens(e.term || e.short || termKey || '');
    const baseSlug = slugify(baseName) || slugify(termKey);
    if (type === 'sigla' && abbr) {
      return `${slugify(abbr)}__${baseSlug}`;
    }
    return `term__${baseSlug}`;
  }

  function makeGlossaryStarId(a, b, c) {
    if (c && typeof c === 'object') return makeGlossaryConceptId(b, c);
    if (b && typeof b === 'object') return makeGlossaryConceptId(a, b);
    if (typeof a === 'string' && !b) return a;
    return `${a}::${b}`;
  }

  function makeGlossarySrsId(a, b, c) {
    if (c && typeof c === 'object') return `gl_${makeGlossaryConceptId(b, c)}`;
    if (b && typeof b === 'object') return `gl_${makeGlossaryConceptId(a, b)}`;
    const cid = String(a || '').replace(/^gl_/, '');
    return `gl_${cid}`;
  }

  function getSortedContexts(rec) {
    const map = (rec && rec.contexts && typeof rec.contexts === 'object') ? rec.contexts : {};
    return Object.values(map)
      .filter(Boolean)
      .sort((a, b) => (a.lessonNum || 0) - (b.lessonNum || 0) || String(a.lessonId || '').localeCompare(String(b.lessonId || '')));
  }

  function getGlossaryPromptLabel(termKey, entry) {
    const e = entry || {};
    const type = inferGlossaryType(termKey, e);
    const abbr = extractGlossaryAbbr(termKey, e);
    if (type === 'sigla' && abbr) return abbr;
    return String(e.label || e.short || e.term || termKey || '').trim();
  }

  // Reverso compacto (Opción A): Nombre + En simple + Analogía + Función base +
  // máximo 2 aportes clave de otras lecciones + Cifra/fórmula + No confundir con.
  function buildGlossaryCardContent(entryOrStar, termKey) {
    const e = entryOrStar || {};
    const key = termKey || e.termKey || e.abbr || e.term || '';
    const promptLabel = getGlossaryPromptLabel(key, e);
    const front = `¿Qué significa y cuál es la función de ${promptLabel}?`;

    const parts = [];
    const title = String(e.term || e.short || key || '').trim();
    const simple = String(e.simple || '').trim();
    if (title && simple) {
      parts.push(ensurePeriod(`${title} — ${simple}`));
    } else if (title || simple) {
      parts.push(ensurePeriod(title || simple));
    }
    if (e.analogy) parts.push(`Analogía: ${ensurePeriod(e.analogy)}`);

    const seenRoles = new Set();
    let baseRole = String(e.role || '').trim();
    const ctxs = getSortedContexts(e);
    if (!baseRole && ctxs.length) {
      const firstWithRole = ctxs.find(c => c.role && String(c.role).trim());
      if (firstWithRole) baseRole = String(firstWithRole.role).trim();
    }
    if (baseRole) {
      parts.push(`Función: ${ensurePeriod(baseRole)}`);
      seenRoles.add(normalizeTextKey(baseRole));
    }

    // Máximo 2 aportes contextuales distintos al rol base
    let extraNotes = 0;
    for (let i = 0; i < ctxs.length && extraNotes < 2; i++) {
      const ctx = ctxs[i];
      const r = String(ctx.role || '').trim();
      if (!r) continue;
      const norm = normalizeTextKey(r);
      if (!norm || seenRoles.has(norm)) continue;
      seenRoles.add(norm);
      const tag = ctx.lessonId || (ctx.lessonNum ? `L${ctx.lessonNum}` : 'Contexto');
      parts.push(`En ${tag}: ${ensurePeriod(r)}`);
      extraNotes++;
    }

    let metric = String(e.metric || '').trim();
    let contrast = String(e.contrast || '').trim();
    if (!metric) {
      const cM = ctxs.find(c => c.metric && String(c.metric).trim());
      if (cM) metric = String(cM.metric).trim();
    }
    if (!contrast) {
      const cC = ctxs.find(c => c.contrast && String(c.contrast).trim());
      if (cC) contrast = String(cC.contrast).trim();
    }
    if (metric) parts.push(`Cifra/fórmula: ${ensurePeriod(metric)}`);
    if (contrast) parts.push(`No confundir con: ${ensurePeriod(contrast)}`);

    return {
      front,
      back: parts.join(' ').trim()
    };
  }

  function pickRicherText(currentVal, nextVal) {
    const a = String(currentVal || '').trim();
    const b = String(nextVal || '').trim();
    if (!a) return b;
    if (!b) return a;
    return b.length > a.length ? b : a;
  }

  function mergeContextIntoStar(starRec, lessonMeta, termKey, entry) {
    const e = entry || {};
    const type = inferGlossaryType(termKey, e);
    const abbr = extractGlossaryAbbr(termKey, e);
    const lid = lessonMeta && lessonMeta.id ? lessonMeta.id : (starRec.lessonId || '');
    let changed = false;

    const nextBase = {
      type: (starRec.type === 'sigla' || type === 'sigla') ? 'sigla' : type,
      abbr: starRec.abbr || abbr,
      short: starRec.short || String(e.short || '').trim(),
      term: pickRicherText(starRec.term, e.term || termKey),
      simple: pickRicherText(starRec.simple, e.simple),
      analogy: pickRicherText(starRec.analogy, e.analogy),
      role: starRec.role || String(e.role || '').trim(),
      metric: pickRicherText(starRec.metric, e.metric),
      contrast: pickRicherText(starRec.contrast, e.contrast)
    };

    Object.keys(nextBase).forEach(k => {
      if (starRec[k] !== nextBase[k]) {
        starRec[k] = nextBase[k];
        changed = true;
      }
    });

    if (!starRec.contexts || typeof starRec.contexts !== 'object') {
      starRec.contexts = {};
      changed = true;
    }

    if (lid) {
      const nextCtx = {
        lessonId: lid,
        lessonNum: (lessonMeta && lessonMeta.num != null) ? lessonMeta.num : (starRec.lessonNum || null),
        lessonTitle: (lessonMeta && lessonMeta.title) ? lessonMeta.title : (starRec.lessonTitle || ''),
        termKey: termKey || starRec.termKey || '',
        role: String(e.role || '').trim(),
        metric: String(e.metric || '').trim(),
        contrast: String(e.contrast || '').trim()
      };
      const prevCtx = starRec.contexts[lid];
      if (!prevCtx ||
        prevCtx.lessonNum !== nextCtx.lessonNum ||
        prevCtx.lessonTitle !== nextCtx.lessonTitle ||
        prevCtx.termKey !== nextCtx.termKey ||
        prevCtx.role !== nextCtx.role ||
        prevCtx.metric !== nextCtx.metric ||
        prevCtx.contrast !== nextCtx.contrast) {
        starRec.contexts[lid] = nextCtx;
        changed = true;
      }
    }

    const sorted = getSortedContexts(starRec);
    if (sorted.length) {
      const first = sorted[0];
      if (starRec.lessonId !== first.lessonId) { starRec.lessonId = first.lessonId; changed = true; }
      if (starRec.lessonNum !== first.lessonNum) { starRec.lessonNum = first.lessonNum; changed = true; }
      if (starRec.lessonTitle !== first.lessonTitle) { starRec.lessonTitle = first.lessonTitle; changed = true; }
      if (first.termKey && !starRec.termKey) { starRec.termKey = first.termKey; changed = true; }
    }

    return changed;
  }

  function updateSrsCardFromStar(st, starRec, createIfMissing) {
    const cid = starRec.conceptId || starRec.id;
    const srsId = makeGlossarySrsId(cid);
    const content = buildGlossaryCardContent(starRec, starRec.termKey);
    const ctxs = getSortedContexts(starRec);
    const lessonIds = ctxs.map(c => c.lessonId).filter(Boolean);
    const lessonNums = ctxs.map(c => c.lessonNum).filter(n => n != null);
    const primary = ctxs[0] || {};
    const primaryLessonId = primary.lessonId || starRec.lessonId || '';
    const primaryLessonNum = primary.lessonNum != null ? primary.lessonNum : (starRec.lessonNum || null);
    const primaryLessonTitle = primary.lessonTitle || starRec.lessonTitle || '';

    const existing = st.srs[srsId];
    if (!existing) {
      if (!createIfMissing) return false;
      st.srs[srsId] = {
        id: srsId,
        source: 'glossary',
        conceptId: cid,
        starId: cid,
        termKey: starRec.termKey || '',
        lessonId: primaryLessonId,
        lessonNum: primaryLessonNum,
        lessonTitle: primaryLessonTitle,
        lessonIds,
        lessonNums,
        front: content.front,
        back: content.back,
        ease: 2.5,
        interval: 1,
        reps: 0,
        lapses: 0,
        dueDate: todayISO()
      };
      return true;
    }

    let changed = false;
    const patch = {
      source: 'glossary',
      conceptId: cid,
      starId: cid,
      termKey: starRec.termKey || existing.termKey || '',
      lessonId: primaryLessonId,
      lessonNum: primaryLessonNum,
      lessonTitle: primaryLessonTitle,
      front: content.front,
      back: content.back
    };
    Object.keys(patch).forEach(k => {
      if (existing[k] !== patch[k]) {
        existing[k] = patch[k];
        changed = true;
      }
    });
    if (JSON.stringify(existing.lessonIds || []) !== JSON.stringify(lessonIds)) {
      existing.lessonIds = lessonIds;
      changed = true;
    }
    if (JSON.stringify(existing.lessonNums || []) !== JSON.stringify(lessonNums)) {
      existing.lessonNums = lessonNums;
      changed = true;
    }
    return changed;
  }

  function pickMoreAdvancedSrs(a, b) {
    if (!a) return b;
    if (!b) return a;
    if ((b.reps || 0) !== (a.reps || 0)) return (b.reps || 0) > (a.reps || 0) ? b : a;
    const la = String(a.lastReviewed || '');
    const lb = String(b.lastReviewed || '');
    if (lb !== la) return lb > la ? b : a;
    return (b.interval || 0) > (a.interval || 0) ? b : a;
  }

  // Migración automática y no destructiva de estrellas/SRS v3.3 -> esquema canónico v3.4
  function migrateGlossaryData(st) {
    const rawStars = st.glossaryStars || {};
    const newStars = {};
    const legacyStarToConcept = {};
    const legacySrsToConcept = {};

    Object.keys(rawStars).forEach(key => {
      const rec = rawStars[key];
      if (!rec || typeof rec !== 'object') return;
      const tKey = rec.termKey || (key.includes('::') ? key.split('::')[1] : key);
      const rawCid = rec.conceptId ? normalizeConceptId(rec.conceptId) : '';
      const cid = (rawCid && rawCid.includes('__')) ? rawCid : makeGlossaryConceptId(tKey, rec);

      legacyStarToConcept[key] = cid;
      legacySrsToConcept[`gl_${key}`] = cid;
      if (rawCid) {
        legacyStarToConcept[rawCid] = cid;
        legacySrsToConcept[`gl_${rawCid}`] = cid;
      }
      if (rec.lessonId && tKey) {
        legacyStarToConcept[`${rec.lessonId}::${tKey}`] = cid;
        legacySrsToConcept[`${rec.lessonId}_gl_${tKey}`] = cid;
      }

      if (!newStars[cid]) {
        const type = inferGlossaryType(tKey, rec);
        const abbr = extractGlossaryAbbr(tKey, rec);
        newStars[cid] = {
          id: cid,
          conceptId: cid,
          type,
          abbr,
          short: rec.short || '',
          term: rec.term || tKey,
          simple: rec.simple || '',
          analogy: rec.analogy || '',
          role: rec.role || '',
          metric: rec.metric || '',
          contrast: rec.contrast || '',
          lessonId: rec.lessonId || '',
          lessonNum: rec.lessonNum != null ? rec.lessonNum : null,
          lessonTitle: rec.lessonTitle || '',
          termKey: tKey,
          contexts: {},
          starredAt: rec.starredAt || new Date().toISOString()
        };
      }

      // Copiar contextos ya existentes si el registro ya era v3.4
      if (rec.contexts && typeof rec.contexts === 'object') {
        Object.keys(rec.contexts).forEach(clId => {
          const ctx = rec.contexts[clId];
          if (!ctx) return;
          mergeContextIntoStar(
            newStars[cid],
            { id: ctx.lessonId || clId, num: ctx.lessonNum, title: ctx.lessonTitle },
            ctx.termKey || tKey,
            {
              type: rec.type,
              abbr: rec.abbr,
              short: rec.short,
              term: rec.term,
              simple: rec.simple,
              analogy: rec.analogy,
              role: ctx.role || rec.role,
              metric: ctx.metric || rec.metric,
              contrast: ctx.contrast || rec.contrast
            }
          );
          if (ctx.lessonId && ctx.termKey) {
            legacySrsToConcept[`${ctx.lessonId}_gl_${ctx.termKey}`] = cid;
          }
        });
      } else {
        mergeContextIntoStar(
          newStars[cid],
          { id: rec.lessonId, num: rec.lessonNum, title: rec.lessonTitle },
          tKey,
          rec
        );
      }
    });

    st.glossaryStars = newStars;

    // Migrar únicamente tarjetas SRS originadas en glosario (nunca toca Lxxx_fc_N)
    const rawSrs = st.srs || {};
    const newSrs = {};
    Object.keys(rawSrs).forEach(cardId => {
      const card = rawSrs[cardId];
      if (!card || typeof card !== 'object') return;
      const isGlossCard = card.source === 'glossary' || /^L\d{3}_gl_/.test(cardId) || /^gl_/.test(cardId);
      if (!isGlossCard) {
        newSrs[cardId] = card;
        return;
      }

      const rawCardCid = card.conceptId ? normalizeConceptId(card.conceptId) : null;
      let cid = (rawCardCid && newStars[rawCardCid]) ? rawCardCid : null;
      if (!cid && rawCardCid && legacyStarToConcept[rawCardCid]) cid = legacyStarToConcept[rawCardCid];
      if (!cid && card.starId && legacyStarToConcept[card.starId]) cid = legacyStarToConcept[card.starId];
      if (!cid && legacySrsToConcept[cardId]) cid = legacySrsToConcept[cardId];
      if (!cid && cardId.startsWith('gl_')) {
        const stripped = cardId.slice(3);
        cid = newStars[stripped] ? stripped : (legacyStarToConcept[stripped] || null);
      }

      // Si existe estrella canónica correspondiente, fusionar en gl_{cid}
      if (cid && newStars[cid]) {
        const targetId = makeGlossarySrsId(cid);
        const winner = pickMoreAdvancedSrs(newSrs[targetId], card);
        newSrs[targetId] = { ...winner, id: targetId, source: 'glossary', conceptId: cid, starId: cid };
      }
    });

    st.srs = newSrs;

    // Asegurar sincronía de front/back y lessonIds para cada estrella canónica
    Object.values(st.glossaryStars).forEach(starRec => {
      updateSrsCardFromStar(st, starRec, true);
    });
  }

  function defaultState() {
    return {
      version: 3,
      updatedAt: new Date(0).toISOString(),
      lessons: {},       // { L133: { status, bestPct, bestScore, lastStudied, timeSpentSec, capa0Passed, examAttempts, draft } }
      srs: {},           // { 'L133_fc_0' | 'gl_<conceptId>': { id, lessonId, lessonNum, lessonTitle, front, back, ease, interval, reps, dueDate, lapses, source? } }
      wrongBank: {},     // { 'L133_q0': { lessonId, lessonNum, lessonTitle, q, options, correct, exp, misses, lastMissed } }
      glossaryStars: {}, // { '<conceptId>': { id, conceptId, type, abbr, term, simple, analogy, role, metric, contrast, contexts: { L133: {...} }, starredAt } }
      streak: { current: 0, best: 0, activeDates: [] },
      settings: { targetDate: '2027-05-15' }
    };
  }

  function normalizeState(rawObj) {
    const parsed = rawObj && typeof rawObj === 'object' ? rawObj : {};
    const st = {
      ...defaultState(),
      ...parsed,
      lessons: parsed.lessons || {},
      srs: parsed.srs || {},
      wrongBank: parsed.wrongBank || {},
      glossaryStars: parsed.glossaryStars || {},
      streak: { current: 0, best: 0, activeDates: [], ...(parsed.streak || {}) },
      settings: { targetDate: '2027-05-15', ...(parsed.settings || {}) }
    };
    migrateGlossaryData(st);
    return st;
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

  // filterSource opcional: 'all' (default) | 'lessons' | 'glossary'
  function getDueSrsCards(filterSource) {
    const st = getState();
    const today = todayISO();
    return Object.values(st.srs)
      .filter(c => {
        if (c.dueDate > today) return false;
        if (filterSource === 'glossary') return c.source === 'glossary';
        if (filterSource === 'lessons') return c.source !== 'glossary';
        return true;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || (b.lapses - a.lapses));
  }

  // ---- API DE GLOSARIO CANÓNICO ★ ME CUESTA ----
  function getGlossaryStar(conceptId) {
    if (!conceptId) return null;
    const st = getState();
    return (st.glossaryStars && st.glossaryStars[conceptId]) || null;
  }

  // Retrocompatible:
  // - isGlossaryStarred(conceptId)
  // - isGlossaryStarred(lessonId, termKey)              [engine.js v3.3]
  // - isGlossaryStarred(lessonId, termKey, entry)       [engine.js v3.4]
  function isGlossaryStarred(lessonIdOrConceptId, termKey, entry) {
    const st = getState();
    const stars = st.glossaryStars || {};
    if (!lessonIdOrConceptId) return false;

    if (entry && typeof entry === 'object') {
      const cid = makeGlossaryConceptId(termKey, entry);
      return Boolean(stars[cid]);
    }
    if (!termKey) {
      return Boolean(stars[lessonIdOrConceptId]);
    }
    if (stars[lessonIdOrConceptId]) return true;

    const list = Object.values(stars);
    for (let i = 0; i < list.length; i++) {
      const rec = list[i];
      if (rec.contexts && rec.contexts[lessonIdOrConceptId] && rec.contexts[lessonIdOrConceptId].termKey === termKey) {
        return true;
      }
      if (rec.lessonId === lessonIdOrConceptId && rec.termKey === termKey) {
        return true;
      }
    }
    return false;
  }

  function getGlossaryStars(lessonId) {
    const st = getState();
    const list = Object.values(st.glossaryStars || {});
    const filtered = lessonId
      ? list.filter(rec => (rec.contexts && rec.contexts[lessonId]) || rec.lessonId === lessonId)
      : list;
    return filtered.sort((a, b) => {
      const la = (a.abbr || a.term || a.termKey || '');
      const lb = (b.abbr || b.term || b.termKey || '');
      return la.localeCompare(lb, 'es', { sensitivity: 'base' });
    });
  }

  // Marca o desmarca globalmente (Opción 2A) por concepto canónico.
  // extraContexts (opcional): array de { lessonMeta, termKey, entry } al marcar desde Glosario Global.
  function toggleGlossaryStar(lessonMeta, termKey, entry, extraContexts) {
    if (!termKey && !entry) return { starred: false };
    const e = entry || {};
    const cid = makeGlossaryConceptId(termKey, e);
    const srsId = makeGlossarySrsId(cid);
    let starred = false;

    mutate(st => {
      st.glossaryStars = st.glossaryStars || {};
      if (st.glossaryStars[cid]) {
        delete st.glossaryStars[cid];
        if (st.srs[srsId]) delete st.srs[srsId];
        starred = false;
      } else {
        const type = inferGlossaryType(termKey, e);
        const abbr = extractGlossaryAbbr(termKey, e);
        const starRec = {
          id: cid,
          conceptId: cid,
          type,
          abbr,
          short: e.short || '',
          term: e.term || termKey,
          simple: e.simple || '',
          analogy: e.analogy || '',
          role: e.role || '',
          metric: e.metric || '',
          contrast: e.contrast || '',
          lessonId: (lessonMeta && lessonMeta.id) || '',
          lessonNum: (lessonMeta && lessonMeta.num != null) ? lessonMeta.num : null,
          lessonTitle: (lessonMeta && lessonMeta.title) || '',
          termKey: termKey || '',
          contexts: {},
          starredAt: new Date().toISOString()
        };

        if (lessonMeta && lessonMeta.id) {
          mergeContextIntoStar(starRec, lessonMeta, termKey, e);
        }
        if (Array.isArray(extraContexts)) {
          extraContexts.forEach(item => {
            if (item && item.lessonMeta) {
              mergeContextIntoStar(starRec, item.lessonMeta, item.termKey || termKey, item.entry || e);
            }
          });
        }

        st.glossaryStars[cid] = starRec;
        updateSrsCardFromStar(st, starRec, true);
        starred = true;
      }
    });

    return { starred, conceptId: cid, starId: cid, srsId };
  }

  // Enlaza y enriquece automáticamente estrellas canónicas ya marcadas al abrir una lección,
  // conservando intacto el calendario SM-2 y sin disparar push si nada cambió.
  function syncGlossaryStarMetadata(lessonMeta, glossary) {
    if (!lessonMeta || !lessonMeta.id || !glossary) return false;
    const st = getState();
    const stars = st.glossaryStars || {};
    let changed = false;

    Object.keys(glossary).forEach(termKey => {
      const entry = glossary[termKey];
      if (!entry) return;
      const cid = makeGlossaryConceptId(termKey, entry);
      const starRec = stars[cid];
      if (!starRec) return;

      const c1 = mergeContextIntoStar(starRec, lessonMeta, termKey, entry);
      const c2 = updateSrsCardFromStar(st, starRec, true);
      if (c1 || c2) changed = true;
    });

    if (changed) saveState(st, false);
    return changed;
  }

  // Acepta: sin argumentos (todas), string lessonId (de esa lección), o array de registros/conceptIds (visibles filtrados).
  function formatGlossaryAnkiText(lessonIdOrItems) {
    let list;
    if (Array.isArray(lessonIdOrItems)) {
      const st = getState();
      list = lessonIdOrItems
        .map(it => (typeof it === 'string' ? (st.glossaryStars && st.glossaryStars[it]) : it))
        .filter(Boolean);
    } else {
      list = getGlossaryStars(lessonIdOrItems);
    }
    const cleanCell = s => String(s || '').replace(/;/g, ',').replace(/\r?\n+/g, ' ').trim();
    return list.map(rec => {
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
    inferGlossaryType,
    extractGlossaryAbbr,
    makeGlossaryConceptId,
    makeGlossaryStarId,
    makeGlossarySrsId,
    buildGlossaryCardContent,
    getGlossaryStar,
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
