// ============================================================================
// CORE/CLOUD.JS — ESTADO UNIFICADO v3.5.2, SYNC GITHUB GIST PRIVADO, RACHA,
// MOTOR SRS ANKI CLÁSICO (1m/10m + LEARN AHEAD + FUZZ + INTERLEAVING +
// LEECHES + UNDO + CUPO PARAMETRIZABLE + FILTRO MULTI-ALCANCE) Y GLOSARIO
// CANÓNICO UNIFICADO (★ ME CUESTA SIN DUPLICADOS)
// ============================================================================
(function() {
  const STATE_KEY = 'rk_v3_state';
  const GIST_CFG_KEY = 'rk_v3_gist_cfg';
  const GIST_FILENAME = 'revalida_kine_v3_progress.json';

  // ---- PARÁMETROS ANKI CLÁSICO (v3.5) ----
  const LEARN_STEPS_MIN = [1, 10];         // Nuevas / Aprendiendo: <1m -> 10m -> 1d
  const RELEARN_STEPS_MIN = [10];          // Reaprendiendo tras fallo en Repaso: 10m -> Repaso
  const LEARN_AHEAD_MS = 20 * 60 * 1000;   // Ventana Learn Ahead: 20 minutos
  const GRADUATING_INTERVAL_DAYS = 1;
  const EASY_INTERVAL_DAYS = 4;
  const LEECH_THRESHOLD = 4;               // 4+ fallos (lapses) => 🩸 Revisar base
  const DEFAULT_DAILY_NEW_LIMIT = 20;      // Parametrizable (0 = 0 nuevas/día; -1 = sin límite)

  let syncTimer = null;
  let syncStatus = { state: 'idle', text: 'Local' };
  const listeners = new Set();
  let lastSrsUndo = null;                  // Snapshot de 1 paso para ↶ Deshacer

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

  // ---- HELPERS DE NORMALIZACIÓN Y CLAVE CANÓNICA DE GLOSARIO (v3.5.2 ANTI-DUPLICADOS) ----
  const SUB_SUP_MAP = {
    '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
    '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
    '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
    '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
    '⁺': '', '⁻': ''
  };

  // Mapa de alias canónicos para unificar variantes conocidas entre lecciones (L133–L226)
  const CONCEPT_ID_ALIASES = {
    // Ventilación colateral y desarrollo pulmonar (L133 <-> L137)
    'term__comunicaciones_interalveolares': 'term__poros_de_kohn',
    'term__poros_de_kohn_comunicaciones_interalveolares': 'term__poros_de_kohn',
    'term__conexiones_bronquiolo_alveolares': 'term__canales_de_lambert',
    'term__canales_de_lambert_conexiones_bronquiolo_alveolares': 'term__canales_de_lambert',
    'term__neoalveolarizacion': 'term__alveolarizacion_posnatal',
    'term__disanapsis': 'term__crecimiento_disanaptico',
    // Mecánica y volúmenes (L136 <-> L137 <-> L144)
    'rva__resistencia_de_la_via_aerea': 'raw__resistencia_de_la_via_aerea',
    'rva__resistencia_de_las_vias_aereas': 'raw__resistencia_de_la_via_aerea',
    'rva__resistencia_de_via_aerea': 'raw__resistencia_de_la_via_aerea',
    'raw__resistencia_de_las_vias_aereas': 'raw__resistencia_de_la_via_aerea',
    'raw__resistencia_de_via_aerea': 'raw__resistencia_de_la_via_aerea',
    'cl__distensibilidad_pulmonar': 'cp__distensibilidad_pulmonar',
    'cw__distensibilidad_toracica': 'ct__distensibilidad_toracica',
    'vt__volumen_corriente': 'vc__volumen_corriente',
    'vc__volumen_tidal': 'vc__volumen_corriente',
    'vt__volumen_tidal': 'vc__volumen_corriente',
    'frc__capacidad_residual_funcional': 'crf__capacidad_residual_funcional',
    'tlc__capacidad_pulmonar_total': 'cpt__capacidad_pulmonar_total',
    've__ventilacion_minuto': 'vmin__ventilacion_minuto',
    // Gases, oxígeno, CO2, ácido-base y espirometría (L137–L161)
    'vo__consumo_de_oxigeno': 'vo2__consumo_de_oxigeno',
    'vco__produccion_de_dioxido_de_carbono': 'vco2__produccion_de_dioxido_de_carbono',
    'pao__presion_arterial_de_oxigeno': 'pao2__presion_arterial_de_oxigeno',
    'pao__presion_alveolar_de_oxigeno': 'pao2__presion_alveolar_de_oxigeno',
    'paco__presion_arterial_de_dioxido_de_carbono': 'paco2__presion_arterial_de_dioxido_de_carbono',
    'sao__saturacion_arterial_de_oxigeno': 'sao2__saturacion_arterial_de_oxigeno',
    'spo__saturacion_periferica_de_oxigeno': 'spo2__saturacion_periferica_de_oxigeno',
    'fio__fraccion_inspirada_de_oxigeno': 'fio2__fraccion_inspirada_de_oxigeno',
    'cao__contenido_arterial_de_oxigeno': 'cao2__contenido_arterial_de_oxigeno',
    'do__entrega_de_oxigeno': 'do2__entrega_de_oxigeno',
    'do__transporte_de_oxigeno': 'do2__entrega_de_oxigeno',
    'hco__bicarbonato': 'hco3__bicarbonato',
    'fev1__volumen_espiratorio_forzado_en_el_primer_segundo': 'vef1__volumen_espiratorio_forzado_en_el_primer_segundo',
    'fev__volumen_espiratorio_forzado_en_el_primer_segundo': 'vef1__volumen_espiratorio_forzado_en_el_primer_segundo',
    'vef__volumen_espiratorio_forzado_en_el_primer_segundo': 'vef1__volumen_espiratorio_forzado_en_el_primer_segundo',
    'fvc__capacidad_vital_forzada': 'cvf__capacidad_vital_forzada'
  };

  function normalizeSubscripts(str) {
    return String(str || '').replace(/[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, ch =>
      Object.prototype.hasOwnProperty.call(SUB_SUP_MAP, ch) ? SUB_SUP_MAP[ch] : ch
    );
  }

  function stripAccents(str) {
    return normalizeSubscripts(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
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

  function resolveCanonicalConceptId(rawId) {
    let cid = normalizeConceptId(rawId);
    if (!cid) return '';
    for (let i = 0; i < 3; i++) {
      const aliased = CONCEPT_ID_ALIASES[cid];
      if (!aliased || aliased === cid) break;
      cid = aliased;
    }
    return cid;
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
    const key = normalizeSubscripts(String(termKey || '').trim());
    const term = String(e.term || '').trim();
    if (/^[A-Z0-9]{2,6}(?:_[A-Z0-9]{2,6})+$/.test(key)) return 'sigla';
    if (/^[A-Z0-9]{1,6}$/.test(key)) return 'sigla';
    if (/^P[a-zA-Z0-9]{1,4}$/.test(key) && /presi[oó]n/i.test(term)) return 'sigla';
    if (/^(?:s?Ig[A-Z]|SpO2|FiO2|PaO2|PAO2|PaCO2|SaO2|CaO2|DO2|VO2|VCO2|HCO3|P50|FEV1|VEF1|CVF|FVC|VQ|VAQ)$/.test(key)) return 'sigla';
    if (key.length > 0 && key.length <= 6 && (term.includes(`(${key})`) || term.includes(`(${String(termKey || '').trim()})`))) return 'sigla';
    return 'termino';
  }

  function extractGlossaryAbbr(termKey, entry) {
    const e = entry || {};
    if (e.abbr) return String(e.abbr).trim();
    const type = inferGlossaryType(termKey, e);
    if (type !== 'sigla') return '';
    const key = String(termKey || '').trim();
    if (key.includes('_') && /^[A-Z0-9_]+$/.test(normalizeSubscripts(key))) {
      return key.replace(/_/g, ' / ');
    }
    return key;
  }

  function computeDerivedConceptId(termKey, entry) {
    const e = entry || {};
    const type = inferGlossaryType(termKey, e);
    const abbr = extractGlossaryAbbr(termKey, e);
    const baseName = stripParens(e.term || e.short || termKey || '');
    const baseSlug = slugify(baseName) || slugify(termKey);
    if (type === 'sigla' && abbr) {
      return resolveCanonicalConceptId(`${slugify(abbr)}__${baseSlug}`);
    }
    return resolveCanonicalConceptId(`term__${baseSlug}`);
  }

  function makeGlossaryConceptId(termKey, entry) {
    const e = entry || {};
    if (e.conceptId) return resolveCanonicalConceptId(e.conceptId);
    return computeDerivedConceptId(termKey, e);
  }

  function makeGlossaryStarId(a, b, c) {
    if (c && typeof c === 'object') return makeGlossaryConceptId(b, c);
    if (b && typeof b === 'object') return makeGlossaryConceptId(a, b);
    if (typeof a === 'string' && !b) return resolveCanonicalConceptId(a);
    return `${a}::${b}`;
  }

  function makeGlossarySrsId(a, b, c) {
    if (c && typeof c === 'object') return `gl_${makeGlossaryConceptId(b, c)}`;
    if (b && typeof b === 'object') return `gl_${makeGlossaryConceptId(a, b)}`;
    const cid = resolveCanonicalConceptId(String(a || '').replace(/^gl_/, ''));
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
        state: 'new',
        step: 0,
        ease: 2.5,
        interval: 0,
        reps: 0,
        lapses: 0,
        dueDate: todayISO(),
        dueAt: 0,
        isLeech: false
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

  // Migración y fusión automática no destructiva de estrellas/SRS (v3.5.2 anti-duplicados)
  function migrateGlossaryData(st) {
    const rawStars = st.glossaryStars || {};
    const newStars = {};
    const legacyStarToConcept = {};
    const legacySrsToConcept = {};
    const derivedSigCounts = {};

    // Paso 1: detectar firmas estructurales repetidas (mismo tipo + sigla + nombre base sin paréntesis)
    Object.keys(rawStars).forEach(key => {
      const rec = rawStars[key];
      if (!rec || typeof rec !== 'object') return;
      const tKey = rec.termKey || (key.includes('::') ? key.split('::')[1] : key);
      const sig = computeDerivedConceptId(tKey, rec);
      if (sig) derivedSigCounts[sig] = (derivedSigCounts[sig] || 0) + 1;
    });

    Object.keys(rawStars).forEach(key => {
      const rec = rawStars[key];
      if (!rec || typeof rec !== 'object') return;
      const tKey = rec.termKey || (key.includes('::') ? key.split('::')[1] : key);
      const rawCid = rec.conceptId ? normalizeConceptId(rec.conceptId) : '';
      const resolvedRawCid = rawCid ? resolveCanonicalConceptId(rawCid) : '';
      const derivedCid = computeDerivedConceptId(tKey, rec);

      // Si hay 2+ fichas con la misma firma base (o si la clave ya pasó por alias), unificar bajo derivedCid / resolvedRawCid
      let cid = (resolvedRawCid && resolvedRawCid.includes('__')) ? resolvedRawCid : derivedCid;
      if (derivedCid && derivedSigCounts[derivedCid] > 1) {
        cid = derivedCid;
      }

      legacyStarToConcept[key] = cid;
      legacySrsToConcept[`gl_${key}`] = cid;
      const normKey = normalizeConceptId(key);
      if (normKey) {
        legacyStarToConcept[normKey] = cid;
        legacySrsToConcept[`gl_${normKey}`] = cid;
      }
      if (rawCid) {
        legacyStarToConcept[rawCid] = cid;
        legacySrsToConcept[`gl_${rawCid}`] = cid;
      }
      if (resolvedRawCid) {
        legacyStarToConcept[resolvedRawCid] = cid;
        legacySrsToConcept[`gl_${resolvedRawCid}`] = cid;
      }
      if (derivedCid) {
        legacyStarToConcept[derivedCid] = cid;
        legacySrsToConcept[`gl_${derivedCid}`] = cid;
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
      } else if (rec.starredAt && (!newStars[cid].starredAt || rec.starredAt < newStars[cid].starredAt)) {
        newStars[cid].starredAt = rec.starredAt;
      }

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

    // Migrar y fusionar tarjetas SRS originadas en glosario (nunca toca Lxxx_fc_N)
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
      const resolvedCardCid = rawCardCid ? resolveCanonicalConceptId(rawCardCid) : null;
      let cid = (resolvedCardCid && newStars[resolvedCardCid]) ? resolvedCardCid : null;
      if (!cid && rawCardCid && newStars[rawCardCid]) cid = rawCardCid;
      if (!cid && resolvedCardCid && legacyStarToConcept[resolvedCardCid]) cid = legacyStarToConcept[resolvedCardCid];
      if (!cid && rawCardCid && legacyStarToConcept[rawCardCid]) cid = legacyStarToConcept[rawCardCid];
      if (!cid && card.starId && legacyStarToConcept[card.starId]) cid = legacyStarToConcept[card.starId];
      if (!cid && legacySrsToConcept[cardId]) cid = legacySrsToConcept[cardId];
      if (!cid && cardId.startsWith('gl_')) {
        const stripped = cardId.slice(3);
        const resStripped = resolveCanonicalConceptId(stripped);
        cid = newStars[resStripped]
          ? resStripped
          : (newStars[stripped] ? stripped : (legacyStarToConcept[resStripped] || legacyStarToConcept[stripped] || null));
      }

      if (cid && newStars[cid]) {
        const targetId = makeGlossarySrsId(cid);
        const winner = pickMoreAdvancedSrs(newSrs[targetId], card);
        newSrs[targetId] = { ...winner, id: targetId, source: 'glossary', conceptId: cid, starId: cid };
      }
    });

    st.srs = newSrs;

    Object.values(st.glossaryStars).forEach(starRec => {
      updateSrsCardFromStar(st, starRec, true);
    });
  }

  // Migración no destructiva de tarjetas SRS v3.4 -> estados Anki clásico v3.5
  function normalizeSrsCard(card) {
    if (!card || typeof card !== 'object') return;
    const validStates = ['new', 'learning', 'review', 'relearning'];
    if (!validStates.includes(card.state)) {
      if ((card.reps || 0) === 0) {
        card.state = 'new';
        card.step = 0;
        card.dueAt = 0;
        card.interval = 0;
      } else {
        card.state = 'review';
        card.step = 0;
        card.dueAt = 0;
        card.interval = Math.max(1, card.interval || 1);
      }
    }
    if (typeof card.step !== 'number' || Number.isNaN(card.step)) card.step = 0;
    if (typeof card.ease !== 'number' || Number.isNaN(card.ease)) card.ease = 2.5;
    if (typeof card.reps !== 'number' || Number.isNaN(card.reps)) card.reps = 0;
    if (typeof card.lapses !== 'number' || Number.isNaN(card.lapses)) card.lapses = 0;
    if (typeof card.dueAt !== 'number' || Number.isNaN(card.dueAt)) card.dueAt = 0;
    if (typeof card.interval !== 'number' || Number.isNaN(card.interval)) {
      card.interval = card.state === 'review' ? 1 : 0;
    }
    if (!card.dueDate) card.dueDate = todayISO();
    card.isLeech = (card.lapses || 0) >= LEECH_THRESHOLD;
  }

  function migrateSrsCards(st) {
    const srs = st.srs || {};
    Object.keys(srs).forEach(id => {
      const card = srs[id];
      if (!card || typeof card !== 'object') {
        delete srs[id];
        return;
      }
      if (!card.id) card.id = id;
      normalizeSrsCard(card);
    });

    // Normalizar configuración de cupo diario y contador de hoy
    const today = todayISO();
    st.settings = st.settings || {};
    if (typeof st.settings.dailyNewLimit !== 'number' || Number.isNaN(st.settings.dailyNewLimit)) {
      st.settings.dailyNewLimit = DEFAULT_DAILY_NEW_LIMIT;
    } else if (st.settings.dailyNewLimit < 0) {
      st.settings.dailyNewLimit = -1;
    } else {
      st.settings.dailyNewLimit = Math.floor(st.settings.dailyNewLimit);
    }

    const daily = st.settings.srsDaily;
    if (!daily || typeof daily !== 'object' || daily.date !== today) {
      st.settings.srsDaily = {
        date: today,
        newIntroduced: 0,
        bonusNew: 0,
        reviewedCount: 0
      };
    } else {
      daily.newIntroduced = Math.max(0, Number(daily.newIntroduced) || 0);
      daily.bonusNew = Math.max(0, Number(daily.bonusNew) || 0);
      daily.reviewedCount = Math.max(0, Number(daily.reviewedCount) || 0);
    }
  }

  function defaultState() {
    return {
      version: 3,
      updatedAt: new Date(0).toISOString(),
      lessons: {},
      srs: {},
      wrongBank: {},
      glossaryStars: {},
      streak: { current: 0, best: 0, activeDates: [] },
      settings: {
        targetDate: '2027-05-15',
        dailyNewLimit: DEFAULT_DAILY_NEW_LIMIT,
        srsDaily: {
          date: todayISO(),
          newIntroduced: 0,
          bonusNew: 0,
          reviewedCount: 0
        }
      }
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
      settings: {
        targetDate: '2027-05-15',
        dailyNewLimit: DEFAULT_DAILY_NEW_LIMIT,
        ...(parsed.settings || {})
      }
    };
    migrateGlossaryData(st);
    migrateSrsCards(st);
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

  // ---- MOTOR SRS ANKI CLÁSICO (1m, 10m + LEARN AHEAD + FUZZ + INTERLEAVING + UNDO) ----
  function formatSrsDays(days) {
    const d = Math.max(1, Math.round(days));
    if (d < 30) return `${d} d`;
    if (d < 365) {
      const m = Math.round((d / 30) * 10) / 10;
      const str = String(m).replace('.', ',');
      return m === 1 ? '1 mes' : `${str} meses`;
    }
    const y = Math.round((d / 365) * 10) / 10;
    const str = String(y).replace('.', ',');
    return y === 1 ? '1 año' : `${str} años`;
  }

  function applyFuzzDays(days, minAllowed) {
    const base = Math.max(minAllowed || 1, Math.round(days));
    if (base < 4) return base;
    const spread = Math.max(1, Math.round(base * 0.1));
    const delta = Math.floor(Math.random() * (2 * spread + 1)) - spread;
    return Math.max(minAllowed || 1, base + delta);
  }

  // Calcula la acción exacta para cualquier estado (sin mutar la tarjeta)
  // quality: 1 (Otra vez), 2 (Difícil), 3 (Bien), 4 (Fácil)
  function computeSrsAction(card, quality, withFuzz) {
    const c = card || {};
    const state = c.state || ((c.reps || 0) === 0 ? 'new' : 'review');
    const step = c.step || 0;
    const ease = Math.max(1.3, c.ease || 2.5);
    const curInt = Math.max(1, c.interval || 1);

    // 1. NUEVA o APRENDIENDO (pasos Anki clásico: 1m, 10m)
    if (state === 'new' || state === 'learning') {
      const atSecondStep = (state === 'learning' && step >= 1);
      if (quality === 1) {
        return {
          unit: 'min',
          amount: LEARN_STEPS_MIN[0],
          label: '< 1 m',
          nextState: 'learning',
          nextStep: 0,
          nextEase: ease,
          nextInterval: 0
        };
      }
      if (quality === 2) {
        const mins = atSecondStep ? LEARN_STEPS_MIN[1] : 6;
        return {
          unit: 'min',
          amount: mins,
          label: `${mins} m`,
          nextState: 'learning',
          nextStep: atSecondStep ? 1 : 0,
          nextEase: ease,
          nextInterval: 0
        };
      }
      if (quality === 3) {
        if (!atSecondStep) {
          return {
            unit: 'min',
            amount: LEARN_STEPS_MIN[1],
            label: `${LEARN_STEPS_MIN[1]} m`,
            nextState: 'learning',
            nextStep: 1,
            nextEase: ease,
            nextInterval: 0
          };
        }
        return {
          unit: 'day',
          amount: GRADUATING_INTERVAL_DAYS,
          label: formatSrsDays(GRADUATING_INTERVAL_DAYS),
          nextState: 'review',
          nextStep: 0,
          nextEase: ease,
          nextInterval: GRADUATING_INTERVAL_DAYS
        };
      }
      // quality === 4 (Fácil -> gradúa directo)
      const easyDays = withFuzz ? applyFuzzDays(EASY_INTERVAL_DAYS, EASY_INTERVAL_DAYS) : EASY_INTERVAL_DAYS;
      return {
        unit: 'day',
        amount: easyDays,
        label: formatSrsDays(easyDays),
        nextState: 'review',
        nextStep: 0,
        nextEase: Math.min(3.0, ease + 0.15),
        nextInterval: easyDays
      };
    }

    // 2. REAPRENDIENDO (cayó desde Repaso, paso único: 10m)
    if (state === 'relearning') {
      const relearnGood = Math.max(1, Math.round(curInt * 0.5));
      const relearnEasyBase = Math.max(relearnGood + 1, Math.round(curInt * 0.75) + 1);
      if (quality === 1) {
        return {
          unit: 'min',
          amount: 1,
          label: '< 1 m',
          nextState: 'relearning',
          nextStep: 0,
          nextEase: ease,
          nextInterval: curInt
        };
      }
      if (quality === 2) {
        return {
          unit: 'min',
          amount: RELEARN_STEPS_MIN[0],
          label: `${RELEARN_STEPS_MIN[0]} m`,
          nextState: 'relearning',
          nextStep: 0,
          nextEase: ease,
          nextInterval: curInt
        };
      }
      if (quality === 3) {
        const d = withFuzz ? applyFuzzDays(relearnGood, 1) : relearnGood;
        return {
          unit: 'day',
          amount: d,
          label: formatSrsDays(d),
          nextState: 'review',
          nextStep: 0,
          nextEase: ease,
          nextInterval: d
        };
      }
      const d = withFuzz ? applyFuzzDays(relearnEasyBase, relearnGood + 1) : relearnEasyBase;
      return {
        unit: 'day',
        amount: d,
        label: formatSrsDays(d),
        nextState: 'review',
        nextStep: 0,
        nextEase: Math.min(3.0, ease + 0.1),
        nextInterval: d
      };
    }

    // 3. REPASO (garantía estricta: Otra vez [10 m] < Difícil < Bien < Fácil)
    if (quality === 1) {
      return {
        unit: 'min',
        amount: RELEARN_STEPS_MIN[0],
        label: `${RELEARN_STEPS_MIN[0]} m`,
        nextState: 'relearning',
        nextStep: 0,
        nextEase: Math.max(1.3, ease - 0.2),
        nextInterval: curInt,
        isLapse: true
      };
    }

    const hardRaw = Math.max(1, Math.round(curInt * 1.2));
    const goodRaw = curInt === 1
      ? Math.max(hardRaw + 1, 3)
      : Math.max(hardRaw + 1, Math.round(curInt * ease));
    const easyRaw = Math.max(goodRaw + 1, Math.round(curInt * ease * 1.3));

    if (quality === 2) {
      const d = withFuzz ? applyFuzzDays(hardRaw, 1) : hardRaw;
      return {
        unit: 'day',
        amount: d,
        label: formatSrsDays(d),
        nextState: 'review',
        nextStep: 0,
        nextEase: Math.max(1.3, ease - 0.15),
        nextInterval: d
      };
    }
    if (quality === 3) {
      const d = withFuzz ? applyFuzzDays(goodRaw, hardRaw + 1) : goodRaw;
      return {
        unit: 'day',
        amount: d,
        label: formatSrsDays(d),
        nextState: 'review',
        nextStep: 0,
        nextEase: ease,
        nextInterval: d
      };
    }
    const d = withFuzz ? applyFuzzDays(easyRaw, goodRaw + 1) : easyRaw;
    return {
      unit: 'day',
      amount: d,
      label: formatSrsDays(d),
      nextState: 'review',
      nextStep: 0,
      nextEase: Math.min(3.0, ease + 0.15),
      nextInterval: d
    };
  }

  function previewSrsAction(card, quality) {
    return computeSrsAction(card, quality, false);
  }

  // Retrocompatible con index.html v3.4 (devuelve días o 0 si es intrasesión en minutos)
  function previewNextInterval(card, quality) {
    const act = computeSrsAction(card, quality, false);
    return act.unit === 'day' ? act.amount : 0;
  }

  function rateSrsCard(cardId, quality) {
    const today = todayISO();
    const nowMs = Date.now();
    let result = { ok: false };

    mutate(st => {
      const card = st.srs[cardId];
      if (!card) return;
      normalizeSrsCard(card);

      // Guardar snapshot para Undo de 1 paso
      lastSrsUndo = {
        cardId,
        prevCard: JSON.parse(JSON.stringify(card)),
        prevDaily: JSON.parse(JSON.stringify(st.settings.srsDaily)),
        prevActiveDates: (st.streak.activeDates || []).slice()
      };

      const prevState = card.state;
      const prevLeech = Boolean(card.isLeech);
      const act = computeSrsAction(card, quality, true);

      if (prevState === 'new') {
        st.settings.srsDaily.newIntroduced = (st.settings.srsDaily.newIntroduced || 0) + 1;
      }
      st.settings.srsDaily.reviewedCount = (st.settings.srsDaily.reviewedCount || 0) + 1;

      card.state = act.nextState;
      card.step = act.nextStep;
      card.ease = Math.round(act.nextEase * 100) / 100;
      card.interval = act.nextInterval;

      if (act.isLapse) {
        card.lapses = (card.lapses || 0) + 1;
      } else if (act.unit === 'day') {
        card.reps = (card.reps || 0) + 1;
      }

      if (act.unit === 'min') {
        card.dueDate = today;
        card.dueAt = nowMs + act.amount * 60 * 1000;
      } else {
        card.dueDate = addDaysISO(today, act.amount);
        card.dueAt = 0;
      }

      card.lastReviewed = today;
      card.isLeech = (card.lapses || 0) >= LEECH_THRESHOLD;

      if (!st.streak.activeDates.includes(today)) st.streak.activeDates.push(today);

      result = {
        ok: true,
        card: { ...card },
        action: act,
        becameLeech: !prevLeech && card.isLeech
      };
    });

    return result;
  }

  function canUndoSrs() {
    return Boolean(lastSrsUndo && lastSrsUndo.cardId);
  }

  function undoLastSrsRating() {
    if (!lastSrsUndo || !lastSrsUndo.cardId) return { ok: false };
    const snap = lastSrsUndo;
    lastSrsUndo = null;
    mutate(st => {
      if (snap.prevCard) {
        st.srs[snap.cardId] = snap.prevCard;
      }
      if (snap.prevDaily) {
        st.settings.srsDaily = snap.prevDaily;
      }
      if (Array.isArray(snap.prevActiveDates)) {
        st.streak.activeDates = snap.prevActiveDates;
      }
    });
    return { ok: true, cardId: snap.cardId };
  }

  function getDailySrsStats() {
    const st = getState();
    const limit = st.settings.dailyNewLimit;
    const isUnlimited = limit < 0;
    const daily = st.settings.srsDaily || { date: todayISO(), newIntroduced: 0, bonusNew: 0, reviewedCount: 0 };
    const effective = isUnlimited ? Infinity : (limit + (daily.bonusNew || 0));
    const remaining = isUnlimited ? Infinity : Math.max(0, effective - (daily.newIntroduced || 0));
    return {
      date: daily.date,
      dailyNewLimit: limit,
      unlimited: isUnlimited,
      bonusNew: daily.bonusNew || 0,
      effectiveNewLimit: effective,
      newIntroduced: daily.newIntroduced || 0,
      newRemaining: remaining,
      reviewedCount: daily.reviewedCount || 0
    };
  }

  function setDailyNewLimit(limit) {
    const parsed = Number(limit);
    let clean = DEFAULT_DAILY_NEW_LIMIT;
    if (limit === null || limit === 'unlimited' || (Number.isFinite(parsed) && parsed < 0)) {
      clean = -1;
    } else if (Number.isFinite(parsed) && parsed >= 0) {
      clean = Math.floor(parsed);
    }
    mutate(st => {
      st.settings.dailyNewLimit = clean;
      if (st.settings.srsDaily) st.settings.srsDaily.bonusNew = 0;
    });
    return getDailySrsStats();
  }

  function addDailyNewBonus(extra) {
    const inc = Math.max(1, Math.floor(Number(extra) || 10));
    mutate(st => {
      st.settings.srsDaily.bonusNew = (st.settings.srsDaily.bonusNew || 0) + inc;
    });
    return getDailySrsStats();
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
            state: 'new',
            step: 0,
            ease: 2.5,
            interval: 0,
            reps: 0,
            lapses: 0,
            dueDate: tomorrow,
            dueAt: 0,
            isLeech: false
          };
        } else {
          // Actualiza texto si la lección se editó, conservando el calendario SM-2 / Anki
          st.srs[cid].front = fc.front;
          st.srs[cid].back = fc.back;
        }
      });
    });
  }

  // ---- TAXONOMÍA MULTI-ALCANCE (ÁREA / BLOQUE / LECCIÓN) E INTERLEAVING ----
  function getCardLessonIds(card) {
    if (Array.isArray(card.lessonIds) && card.lessonIds.length) {
      return card.lessonIds.filter(Boolean);
    }
    return card.lessonId ? [card.lessonId] : [];
  }

  function getLessonTaxonomy(lessonId) {
    if (!lessonId) return null;
    if (typeof window.RK_findLesson === 'function') {
      const les = window.RK_findLesson(lessonId);
      if (les) {
        return {
          lessonId: les.id,
          lessonNum: les.num,
          lessonTitle: les.title,
          areaId: les.areaId,
          areaCode: les.areaCode,
          areaTitle: les.areaTitle,
          areaIcon: les.areaIcon || '',
          blockId: les.blockId,
          blockTitle: les.blockTitle
        };
      }
    }
    return { lessonId, areaId: '', blockId: '' };
  }

  function hasActiveScope(scope) {
    if (!scope || typeof scope !== 'object') return false;
    return Boolean(
      (Array.isArray(scope.areas) && scope.areas.length) ||
      (Array.isArray(scope.blocks) && scope.blocks.length) ||
      (Array.isArray(scope.lessons) && scope.lessons.length)
    );
  }

  // Lógica OR/unión: la tarjeta entra si alguna de sus lecciones pertenece a un Área, Bloque o Lección elegida
  function cardMatchesScope(card, scope) {
    if (!hasActiveScope(scope)) return true;
    const areas = new Set(scope.areas || []);
    const blocks = new Set(scope.blocks || []);
    const lessons = new Set(scope.lessons || []);
    const lids = getCardLessonIds(card);
    for (let i = 0; i < lids.length; i++) {
      const lid = lids[i];
      if (lessons.has(lid)) return true;
      const tax = getLessonTaxonomy(lid);
      if (tax) {
        if (tax.areaId && areas.has(tax.areaId)) return true;
        if (tax.blockId && blocks.has(tax.blockId)) return true;
      }
    }
    return false;
  }

  // Práctica intercalada determinística (round-robin entre lecciones distintas)
  function interleaveCardsByLesson(cards) {
    if (!cards.length) return [];
    const groups = new Map();
    cards.forEach(c => {
      const gk = c.lessonId || (Array.isArray(c.lessonIds) && c.lessonIds[0]) || 'general';
      if (!groups.has(gk)) groups.set(gk, []);
      groups.get(gk).push(c);
    });
    const keys = Array.from(groups.keys()).sort();
    const out = [];
    let remaining = true;
    let idx = 0;
    while (remaining) {
      remaining = false;
      for (let i = 0; i < keys.length; i++) {
        const arr = groups.get(keys[i]);
        if (idx < arr.length) {
          out.push(arr[idx]);
          remaining = true;
        }
      }
      idx++;
    }
    return out;
  }

  function cardMatchesSource(card, source) {
    if (source === 'glossary') return card.source === 'glossary';
    if (source === 'lessons') return card.source !== 'glossary';
    return true;
  }

  // Devuelve solo Áreas, Bloques y Lecciones que actualmente tienen tarjetas en el mazo SRS
  function getSrsAvailableScopes(sourceFilter) {
    const st = getState();
    const cards = Object.values(st.srs || {}).filter(c => cardMatchesSource(c, sourceFilter || 'all'));
    const areaMap = new Map();
    const blockMap = new Map();
    const lessonMap = new Map();

    cards.forEach(c => {
      const lids = getCardLessonIds(c);
      const seenA = new Set();
      const seenB = new Set();
      const seenL = new Set();
      lids.forEach(lid => {
        const tax = getLessonTaxonomy(lid);
        if (!tax) return;
        if (tax.areaId && !seenA.has(tax.areaId)) {
          seenA.add(tax.areaId);
          const prev = areaMap.get(tax.areaId) || {
            id: tax.areaId,
            code: tax.areaCode,
            title: tax.areaTitle,
            icon: tax.areaIcon,
            count: 0
          };
          prev.count++;
          areaMap.set(tax.areaId, prev);
        }
        if (tax.blockId && !seenB.has(tax.blockId)) {
          seenB.add(tax.blockId);
          const prev = blockMap.get(tax.blockId) || {
            id: tax.blockId,
            title: tax.blockTitle,
            areaId: tax.areaId,
            areaCode: tax.areaCode,
            count: 0
          };
          prev.count++;
          blockMap.set(tax.blockId, prev);
        }
        if (lid && !seenL.has(lid)) {
          seenL.add(lid);
          const prev = lessonMap.get(lid) || {
            id: lid,
            num: tax.lessonNum || c.lessonNum || 0,
            title: tax.lessonTitle || c.lessonTitle || lid,
            areaId: tax.areaId,
            blockId: tax.blockId,
            count: 0
          };
          prev.count++;
          lessonMap.set(lid, prev);
        }
      });
    });

    return {
      areas: Array.from(areaMap.values()).sort((a, b) => Number(a.code || 0) - Number(b.code || 0)),
      blocks: Array.from(blockMap.values()).sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true })),
      lessons: Array.from(lessonMap.values()).sort((a, b) => (a.num || 0) - (b.num || 0))
    };
  }

  // Motor de sesión completo para index.html v3.5
  function getSrsSessionData(opts) {
    const cfg = opts && typeof opts === 'object' ? opts : {};
    const source = cfg.source || 'all';
    const scope = cfg.scope || null;
    const nowMs = cfg.nowMs || Date.now();
    const today = todayISO();
    const st = getState();
    const dailyStats = getDailySrsStats();
    const scopeActive = hasActiveScope(scope);

    const allCards = Object.values(st.srs || {});
    const sourceCards = allCards.filter(c => cardMatchesSource(c, source));

    const learningDueNow = [];
    const learningAhead = [];
    const learningLater = [];
    const reviewsDue = [];
    const newPool = [];
    let leechesInScope = 0;

    let outsideReviewDue = 0;
    let outsideLearningDue = 0;
    let outsideNewPool = 0;

    sourceCards.forEach(c => {
      const inScope = cardMatchesScope(c, scope);
      const isLearn = c.state === 'learning' || c.state === 'relearning';
      const isDueDay = c.dueDate <= today;

      if (!inScope) {
        if (isLearn) outsideLearningDue++;
        else if (c.state === 'review' && isDueDay) outsideReviewDue++;
        else if (c.state === 'new' && isDueDay) outsideNewPool++;
        return;
      }

      if (c.isLeech) leechesInScope++;

      if (isLearn) {
        const dueAt = c.dueAt || 0;
        if (dueAt <= nowMs) learningDueNow.push(c);
        else if (dueAt <= nowMs + LEARN_AHEAD_MS) learningAhead.push(c);
        else learningLater.push(c);
      } else if (c.state === 'review') {
        if (isDueDay) reviewsDue.push(c);
      } else if (c.state === 'new') {
        if (isDueDay) newPool.push(c);
      }
    });

    learningDueNow.sort((a, b) => (a.dueAt || 0) - (b.dueAt || 0));
    learningAhead.sort((a, b) => (a.dueAt || 0) - (b.dueAt || 0));
    learningLater.sort((a, b) => (a.dueAt || 0) - (b.dueAt || 0));

    reviewsDue.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || ((b.lapses || 0) - (a.lapses || 0)));
    newPool.sort((a, b) => (a.lessonNum || 0) - (b.lessonNum || 0) || String(a.id).localeCompare(String(b.id)));

    const reviewsInterleaved = interleaveCardsByLesson(reviewsDue);
    const newInterleavedAll = interleaveCardsByLesson(newPool);
    const newAllowed = dailyStats.unlimited
      ? newInterleavedAll
      : newInterleavedAll.slice(0, dailyStats.newRemaining);
    const newHiddenByLimit = Math.max(0, newInterleavedAll.length - newAllowed.length);

    // Prioridad estilo Anki: Aprendiendo vencidas -> Repasos intercalados -> Nuevas intercaladas -> Learn Ahead (20m)
    const primaryQueue = [...learningDueNow, ...reviewsInterleaved, ...newAllowed];
    const queue = primaryQueue.length > 0 ? primaryQueue : [...learningAhead];
    const nextCard = queue.length > 0 ? queue[0] : null;
    const isLearnAheadCard = Boolean(primaryQueue.length === 0 && nextCard && learningAhead.length > 0);
    const nextLearningAt = learningLater.length > 0 ? learningLater[0].dueAt : (learningAhead.length > 0 ? learningAhead[0].dueAt : 0);

    const nextScheduledDate = sourceCards
      .filter(c => cardMatchesScope(c, scope) && c.dueDate > today)
      .map(c => c.dueDate)
      .sort()[0] || null;

    return {
      queue,
      nextCard,
      isLearnAheadCard,
      nextLearningAt,
      nextScheduledDate,
      scopeActive,
      dailyStats,
      counts: {
        new: newAllowed.length,
        learning: learningDueNow.length + learningAhead.length + learningLater.length,
        review: reviewsInterleaved.length,
        totalDue: newAllowed.length + learningDueNow.length + learningAhead.length + learningLater.length + reviewsInterleaved.length,
        totalInScope: sourceCards.filter(c => cardMatchesScope(c, scope)).length,
        totalAllDeck: allCards.length,
        newTotalPool: newInterleavedAll.length,
        newHiddenByLimit,
        leechesInScope,
        outsideReviewDue,
        outsideLearningDue,
        outsideNewPool
      }
    };
  }

  // Retrocompatible con index.html v3.4 (acepta string 'all'|'lessons'|'glossary' o objeto opts)
  function getDueSrsCards(filterSourceOrOpts) {
    if (filterSourceOrOpts && typeof filterSourceOrOpts === 'object') {
      return getSrsSessionData(filterSourceOrOpts).queue;
    }
    return getSrsSessionData({ source: filterSourceOrOpts || 'all' }).queue;
  }

  // ---- API DE GLOSARIO CANÓNICO ★ ME CUESTA ----
  function getGlossaryStar(conceptId) {
    if (!conceptId) return null;
    const st = getState();
    const stars = st.glossaryStars || {};
    const resolved = resolveCanonicalConceptId(conceptId);
    return stars[resolved] || stars[conceptId] || null;
  }

  function isGlossaryStarred(lessonIdOrConceptId, termKey, entry) {
    const st = getState();
    const stars = st.glossaryStars || {};
    if (!lessonIdOrConceptId) return false;

    if (entry && typeof entry === 'object') {
      const cid = makeGlossaryConceptId(termKey, entry);
      return Boolean(stars[cid]);
    }
    if (!termKey) {
      const resolved = resolveCanonicalConceptId(lessonIdOrConceptId);
      return Boolean(stars[resolved] || stars[lessonIdOrConceptId]);
    }
    if (stars[lessonIdOrConceptId] || stars[resolveCanonicalConceptId(lessonIdOrConceptId)]) return true;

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

  function syncGlossaryStarMetadata(lessonMeta, glossary) {
    if (!lessonMeta || !lessonMeta.id || !glossary) return false;
    let rawStarCount = -1;
    try {
      const rawParsed = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
      if (rawParsed && rawParsed.glossaryStars && typeof rawParsed.glossaryStars === 'object') {
        rawStarCount = Object.keys(rawParsed.glossaryStars).length;
      }
    } catch (e) {}

    const st = getState();
    const stars = st.glossaryStars || {};
    let changed = rawStarCount >= 0 && Object.keys(stars).length !== rawStarCount;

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

  function formatGlossaryAnkiText(lessonIdOrItems) {
    let list;
    if (Array.isArray(lessonIdOrItems)) {
      const st = getState();
      list = lessonIdOrItems
        .map(it => {
          if (typeof it !== 'string') return it;
          const stars = st.glossaryStars || {};
          return stars[it] || stars[resolveCanonicalConceptId(it)] || null;
        })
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
    formatSrsDays,
    previewSrsAction,
    previewNextInterval,
    rateSrsCard,
    canUndoSrs,
    undoLastSrsRating,
    getDailySrsStats,
    setDailyNewLimit,
    addDailyNewBonus,
    seedLessonSrs,
    getSrsAvailableScopes,
    getSrsSessionData,
    getDueSrsCards,
    inferGlossaryType,
    extractGlossaryAbbr,
    resolveCanonicalConceptId,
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
