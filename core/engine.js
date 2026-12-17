// ============================================================================
// CORE/ENGINE.JS — MOTOR COMPARTIDO v3.2 PARA TODAS LAS MICRO-APPS (lessons/Lxxx.html)
// Paleta Papel Cálido + Código Semántico Cognitivo + Glosario al Toque +
// Capa 0 (Fisher-Yates) + 3 Micro-juegos (Secuencia 2-toques/arrastre +
// Emparejamiento bidireccional + V/F) + Examen Nivel B + Cronómetro Activo
// Acumulado + Persistencia Automática de Borrador (PC <-> Tablet) +
// Flashcards + Reporte de Feedback
// ============================================================================
(function() {
  window.RK_WIDGETS = window.RK_WIDGETS || {};

  // Estilos adicionales del motor v3.2 (evita tener que modificar core/styles.css)
  function injectEngineStyles() {
    if (document.getElementById('rk-engine-extra-css')) return;
    const style = document.createElement('style');
    style.id = 'rk-engine-extra-css';
    style.textContent = `
      .seq-item { cursor: pointer; transition: border-color 0.14s, background 0.14s, box-shadow 0.14s, opacity 0.14s; }
      .seq-item.seq-selected { border-color: var(--c-active) !important; background: var(--c-active-bg) !important; box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.16); }
      .seq-item.seq-target-hint:hover { border-color: var(--c-active); border-style: dashed; }
      .seq-item.seq-dragging { opacity: 0.55; border-color: var(--c-active) !important; background: var(--c-active-bg) !important; }
      .seq-item.seq-drop-before { box-shadow: inset 0 4px 0 0 var(--c-active); }
      .seq-item.seq-drop-after { box-shadow: inset 0 -4px 0 0 var(--c-active); }
      .seq-handle {
        display: inline-flex; align-items: center; justify-content: center;
        width: 34px; min-height: 36px; border-radius: 9px;
        background: var(--bg-subtle); border: 1px solid var(--border);
        color: var(--text-muted); font-size: 16px; line-height: 1;
        cursor: grab; touch-action: none; user-select: none; flex-shrink: 0;
      }
      .seq-handle:active { cursor: grabbing; background: var(--c-active-bg); color: var(--c-active-dark); border-color: var(--c-active); }
      .seq-banner {
        font-size: 12px; font-weight: 750; color: var(--c-active-dark);
        background: var(--c-active-bg); border: 1px solid var(--c-active-bd);
        border-radius: 10px; padding: 8px 12px;
      }
    `;
    document.head.appendChild(style);
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderRichText(text, glossary) {
    if (!text) return '';
    // Soporta **negrita** y {{clave}} o {{clave|Texto visible}}
    let html = escHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, (_, rawKey, rawLabel) => {
      const key = rawKey.trim();
      const entry = glossary && glossary[key];
      const label = rawLabel ? rawLabel.trim() : (entry ? (entry.short || entry.term || key) : key);
      if (!entry) return `<strong>${label}</strong>`;
      return `<button type="button" class="gloss-term" data-term="${escHtml(key)}">${label}</button>`;
    });
    return html;
  }

  function initLessonApp() {
    injectEngineStyles();

    const dataEl = document.getElementById('lesson-data');
    const root = document.getElementById('app-root');
    if (!dataEl || !root) return;

    const lesson = JSON.parse(dataEl.textContent);
    const glossary = lesson.glossary || {};

    // Indexar secciones y bloques determinísticamente para hidratar/persistir borradores
    const blockRegistry = {}; // { key: blockObj }
    function registerBlocks(sec) {
      if (!sec) return;
      if (sec.type === 'composite') {
        (sec.blocks || []).forEach((blk, bIdx) => {
          blk._key = `${sec.id || 'c'}_${bIdx}`;
          blockRegistry[blk._key] = blk;
        });
      } else {
        const defKey = sec.type === 'capa0' ? 'capa0'
          : sec.type === 'game_sequence' ? 'seq'
          : sec.type === 'game_match' ? 'match'
          : sec.type === 'game_vf' ? 'vf'
          : (sec.id || sec.type);
        sec._key = sec._key || sec.id || defKey;
        blockRegistry[sec._key] = sec;
      }
    }
    (lesson.sections || []).forEach(registerBlocks);

    // Construir lista de pestañas dinámicas según las secciones de la lección
    const tabs = (lesson.sections || []).map((sec, idx) => ({
      idx,
      id: sec.id || `sec_${idx}`,
      label: sec.tabLabel || sec.title || `Paso ${idx + 1}`,
      type: sec.type
    }));
    tabs.push({ idx: tabs.length, id: 'tab_exam', label: 'Examen Nivel B', type: 'exam' });
    tabs.push({ idx: tabs.length, id: 'tab_closure', label: 'Cierre y Feedback', type: 'closure' });

    // ---- CRONÓMETRO DE TIEMPO ACTIVO REAL ACUMULADO ----
    // Se pausa automáticamente al pasar a segundo plano o tras 3 min sin interacción
    const IDLE_LIMIT_MS = 180000;
    const AUTO_FLUSH_SEC = 45;
    let activeSec = 0;
    let lastSavedActiveSec = 0;
    let lastActivityTs = Date.now();
    let lastTickTs = Date.now();
    let userInteractedLocally = false;

    function markUserActivity() {
      lastActivityTs = Date.now();
    }
    ['pointerdown', 'keydown', 'scroll', 'touchstart', 'input', 'click'].forEach(ev => {
      window.addEventListener(ev, markUserActivity, { passive: true });
    });

    // Estado de la sesión (se hidrata desde localStorage/nube y se persiste en vivo)
    const session = {
      activeTab: 0,
      capa0Order: {},       // { secKey: [ { ...q, origIdx, shuffledOptions } ] }
      capa0Answers: {},     // { qIdx: shuffledOptIdx }
      capa0Submitted: false,
      examMode: 'practica', // 'practica' | 'examen'
      examOrder: [],
      examAnswers: {},
      examHints: {},
      examSubmitted: false,
      examResult: null,
      fbClarity: null,
      fbDifficulty: null,
      fbGames: null,
      gameStates: {},
      _unsubSync: null
    };

    function getTotalActiveSec() {
      const rec = (window.RK_CLOUD.getState().lessons || {})[lesson.id] || {};
      const unflushed = Math.max(0, activeSec - lastSavedActiveSec);
      return (rec.timeSpentSec || 0) + unflushed;
    }

    // Construye borrador compacto (solo índices/IDs, sin duplicar textos en el Gist)
    function buildCompactDraft() {
      const capa0Orders = {};
      Object.keys(session.capa0Order).forEach(k => {
        capa0Orders[k] = (session.capa0Order[k] || []).map(q =>
          (q.shuffledOptions || []).map(o => o.origIdx)
        );
      });

      const games = {};
      Object.keys(session.gameStates).forEach(k => {
        const gs = session.gameStates[k];
        if (!gs) return;
        if (Array.isArray(gs.items)) {
          games[k] = { type: 'seq', order: gs.items.map(it => it.correctIdx), checked: !!gs.checked };
        } else if (Array.isArray(gs.leftOrder) && Array.isArray(gs.rightOrder)) {
          games[k] = {
            type: 'match',
            leftIds: gs.leftOrder.map(x => x.id),
            rightIds: gs.rightOrder.map(x => x.id),
            paired: [...(gs.paired || [])],
            errors: gs.errors || 0
          };
        } else if (gs.answers && typeof gs.answers === 'object') {
          games[k] = { type: 'vf', answers: { ...gs.answers } };
        }
      });

      let examDraft = null;
      if (!session.examSubmitted && Object.keys(session.examAnswers).length > 0) {
        examDraft = {
          mode: session.examMode,
          orders: session.examOrder.map(q => (q.shuffledOptions || []).map(o => o.origIdx)),
          answers: { ...session.examAnswers },
          hints: { ...session.examHints }
        };
      }

      return {
        capa0: {
          orders: capa0Orders,
          answers: { ...session.capa0Answers },
          submitted: !!session.capa0Submitted
        },
        games,
        exam: examDraft
      };
    }

    // Persiste pestaña actual, borrador y tiempo activo acumulado en la nube (localStorage + Gist)
    function persistProgress(extraUpdater) {
      const delta = Math.max(0, activeSec - lastSavedActiveSec);
      lastSavedActiveSec = activeSec;
      const curTab = tabs[session.activeTab] || tabs[0];
      const draft = buildCompactDraft();

      window.RK_CLOUD.mutate(st => {
        const prev = st.lessons[lesson.id] || {};
        const rec = {
          ...prev,
          status: (!prev.status || prev.status === 'unseen') ? 'in_progress' : prev.status,
          lastStudied: window.RK_CLOUD.todayISO(),
          lastTabIdx: session.activeTab,
          lastTabLabel: curTab ? curTab.label : '',
          timeSpentSec: (prev.timeSpentSec || 0) + delta,
          draft
        };
        if (typeof extraUpdater === 'function') extraUpdater(rec, st);
        st.lessons[lesson.id] = rec;
        const today = window.RK_CLOUD.todayISO();
        if (st.streak && Array.isArray(st.streak.activeDates) && !st.streak.activeDates.includes(today)) {
          st.streak.activeDates.push(today);
        }
      });
    }

    function flushActiveTimeOnly() {
      const delta = Math.max(0, activeSec - lastSavedActiveSec);
      if (delta <= 0) return;
      persistProgress();
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        flushActiveTimeOnly();
      } else {
        lastActivityTs = Date.now();
        lastTickTs = Date.now();
      }
    });
    window.addEventListener('pagehide', () => {
      flushActiveTimeOnly();
    });

    setInterval(() => {
      const now = Date.now();
      const delta = Math.max(0, Math.min(5, Math.round((now - lastTickTs) / 1000)));
      lastTickTs = now;
      if (!document.hidden && (now - lastActivityTs) <= IDLE_LIMIT_MS) {
        activeSec += delta;
        if ((activeSec - lastSavedActiveSec) >= AUTO_FLUSH_SEC) {
          flushActiveTimeOnly();
        }
      }
    }, 1000);

    // Preparar orden aleatorizado de opciones para Filtro Capa 0 (Fisher-Yates)
    function prepareCapa0Order(key, filterQuestions, savedOrders) {
      session.capa0Order[key] = (filterQuestions || []).map((q, origIdx) => {
        const indexedOpts = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correct, origIdx: idx }));
        const saved = Array.isArray(savedOrders) && savedOrders[origIdx];
        let shuffled;
        if (Array.isArray(saved) && saved.length === indexedOpts.length && saved.every(i => indexedOpts[i])) {
          shuffled = saved.map(i => indexedOpts[i]);
        } else {
          shuffled = window.RK_CLOUD.fisherYates(indexedOpts);
        }
        return {
          ...q,
          origIdx,
          shuffledOptions: shuffled
        };
      });
    }

    // Preparar orden aleatorizado de opciones para Examen Nivel B (Fisher-Yates)
    function prepareExamAttempt(savedExam) {
      const qs = (lesson.exam || []).map((q, origIdx) => {
        const indexedOpts = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correct, origIdx: idx }));
        const savedOrd = savedExam && Array.isArray(savedExam.orders) && savedExam.orders[origIdx];
        let shuffled;
        if (Array.isArray(savedOrd) && savedOrd.length === indexedOpts.length && savedOrd.every(i => indexedOpts[i])) {
          shuffled = savedOrd.map(i => indexedOpts[i]);
        } else {
          shuffled = window.RK_CLOUD.fisherYates(indexedOpts);
        }
        return {
          ...q,
          origIdx,
          shuffledOptions: shuffled
        };
      });
      session.examOrder = qs;
      if (savedExam) {
        session.examMode = savedExam.mode === 'examen' ? 'examen' : 'practica';
        session.examAnswers = { ...(savedExam.answers || {}) };
        session.examHints = { ...(savedExam.hints || {}) };
      } else {
        session.examAnswers = {};
        session.examHints = {};
      }
      session.examSubmitted = false;
      session.examResult = null;
    }

    // Hidratar sesión desde el estado guardado (localStorage o Gist recién sincronizado)
    function hydrateFromState() {
      const rec = (window.RK_CLOUD.getState().lessons || {})[lesson.id];
      if (!rec) return;

      if (typeof rec.lastTabIdx === 'number' && rec.lastTabIdx >= 0 && rec.lastTabIdx < tabs.length) {
        session.activeTab = rec.lastTabIdx;
      }

      const draft = rec.draft;
      if (!draft) return;

      // 1. Capa 0
      if (draft.capa0) {
        Object.keys(blockRegistry).forEach(k => {
          const blk = blockRegistry[k];
          if (blk && blk.type === 'capa0' && Array.isArray(blk.filterQuestions)) {
            const savedOrders = draft.capa0.orders && draft.capa0.orders[k];
            if (savedOrders) {
              prepareCapa0Order(k, blk.filterQuestions, savedOrders);
            }
          }
        });
        session.capa0Answers = { ...(draft.capa0.answers || {}) };
        session.capa0Submitted = !!draft.capa0.submitted;
      }

      // 2. Micro-juegos
      if (draft.games && typeof draft.games === 'object') {
        Object.keys(draft.games).forEach(k => {
          const saved = draft.games[k];
          const blk = blockRegistry[k];
          if (!saved || !blk) return;

          if (saved.type === 'seq' && blk.type === 'game_sequence' && Array.isArray(blk.steps)) {
            const indexed = blk.steps.map((s, idx) => ({ ...s, correctIdx: idx }));
            if (Array.isArray(saved.order) && saved.order.length === indexed.length && saved.order.every(i => indexed[i])) {
              session.gameStates[k] = {
                items: saved.order.map(i => indexed[i]),
                checked: !!saved.checked,
                selectedIdx: null
              };
            }
          } else if (saved.type === 'match' && blk.type === 'game_match' && Array.isArray(blk.pairs)) {
            const leftMap = blk.pairs.map((p, i) => ({ id: i, text: p.left }));
            const rightMap = blk.pairs.map((p, i) => ({ id: i, text: p.right }));
            const validL = Array.isArray(saved.leftIds) && saved.leftIds.length === leftMap.length && saved.leftIds.every(i => leftMap[i]);
            const validR = Array.isArray(saved.rightIds) && saved.rightIds.length === rightMap.length && saved.rightIds.every(i => rightMap[i]);
            if (validL && validR) {
              session.gameStates[k] = {
                leftOrder: saved.leftIds.map(i => leftMap[i]),
                rightOrder: saved.rightIds.map(i => rightMap[i]),
                selLeft: null,
                selRight: null,
                paired: Array.isArray(saved.paired) ? [...saved.paired] : [],
                errors: Number(saved.errors) || 0,
                flashErr: null
              };
            }
          } else if (saved.type === 'vf' && blk.type === 'game_vf' && Array.isArray(blk.items)) {
            session.gameStates[k] = { answers: { ...(saved.answers || {}) } };
          }
        });
      }

      // 3. Borrador de examen en curso (si quedó sin finalizar)
      if (draft.exam && Array.isArray(draft.exam.orders) && draft.exam.orders.length === (lesson.exam || []).length) {
        prepareExamAttempt(draft.exam);
      }
    }

    prepareExamAttempt();
    hydrateFromState();

    // Exponer preguntas al Simulacro Mixto si alguien abre el módulo en iframe/contexto
    window.MODULE_QUESTIONS = lesson.exam || [];

    // Popover único del Glosario al Toque
    let popover = document.getElementById('rk-gloss-popover');
    if (!popover) {
      popover = document.createElement('div');
      popover.id = 'rk-gloss-popover';
      popover.className = 'gloss-popover hidden';
      document.body.appendChild(popover);
    }

    function hidePopover() {
      popover.classList.add('hidden');
    }

    function showPopover(termKey, anchorEl) {
      const entry = glossary[termKey];
      if (!entry) return;
      popover.innerHTML = `
        <div class="row-between" style="margin-bottom:6px;">
          <span class="kicker k-active" style="margin:0;">Glosario al toque</span>
          <button type="button" class="btn btn-sm" id="rk-close-pop" style="min-height:26px;padding:2px 8px;">✕</button>
        </div>
        <div style="font-weight:800;font-size:15px;color:var(--c-active-dark);margin-bottom:6px;">${escHtml(entry.term || termKey)}</div>
        <div class="text-sm" style="margin-bottom:6px;"><strong>En simple:</strong> ${escHtml(entry.simple || '')}</div>
        ${entry.role ? `<div class="text-xs muted"><strong>Para qué sirve:</strong> ${escHtml(entry.role)}</div>` : ''}
      `;
      popover.classList.remove('hidden');

      const rect = anchorEl.getBoundingClientRect();
      const popW = Math.min(340, window.innerWidth - 24);
      let left = rect.left + rect.width / 2 - popW / 2;
      left = Math.max(12, Math.min(left, window.innerWidth - popW - 12));
      let top = rect.bottom + 8;
      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;

      const popRect = popover.getBoundingClientRect();
      if (popRect.bottom > window.innerHeight - 12) {
        top = Math.max(12, rect.top - popRect.height - 8);
        popover.style.top = `${top}px`;
      }
      const closeBtn = document.getElementById('rk-close-pop');
      if (closeBtn) closeBtn.onclick = hidePopover;
    }

    document.addEventListener('click', (e) => {
      const termBtn = e.target.closest('.gloss-term');
      if (termBtn) {
        e.stopPropagation();
        showPopover(termBtn.getAttribute('data-term'), termBtn);
        return;
      }
      if (!e.target.closest('#rk-gloss-popover')) hidePopover();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hidePopover(); });

    // Helpers compartidos para widgets personalizados
    const helpers = {
      renderRichText: (t) => renderRichText(t, glossary),
      escHtml,
      glossary
    };

    // ---- RENDER DE SECCIONES ----
    function renderSectionBody(sec, container) {
      if (sec.type === 'capa0') {
        renderCapa0(sec, container);
      } else if (sec.type === 'concepts') {
        renderConcepts(sec, container);
      } else if (sec.type === 'custom_widget') {
        renderCustomWidget(sec, container);
      } else if (sec.type === 'game_sequence') {
        renderGameSequence(sec, container);
      } else if (sec.type === 'game_match') {
        renderGameMatch(sec, container);
      } else if (sec.type === 'game_vf') {
        renderGameVF(sec, container);
      } else if (sec.type === 'traps') {
        renderTraps(sec, container);
      } else if (sec.type === 'composite') {
        // Permite agrupar sub-bloques (ej. teoría + micro-juego intercalado en la misma pestaña)
        const wrap = document.createElement('div');
        wrap.className = 'stack-lg';
        (sec.blocks || []).forEach((blk, bIdx) => {
          const subEl = document.createElement('div');
          blk._key = blk._key || `${sec.id || 'c'}_${bIdx}`;
          renderSectionBody(blk, subEl);
          wrap.appendChild(subEl);
        });
        container.appendChild(wrap);
      }
    }

    function renderCapa0(sec, container) {
      const key = sec._key || sec.id || 'capa0';
      const rawQs = sec.filterQuestions || [];
      if (rawQs.length && !session.capa0Order[key]) {
        prepareCapa0Order(key, rawQs);
      }
      const qs = session.capa0Order[key] || [];

      const card = document.createElement('div');
      card.className = 'stack-lg';

      let analogiesHtml = (sec.analogies || []).map((a, i) => `
        <div class="box-intuition">
          <div class="kicker k-intuition">Idea base ${i + 1}</div>
          <h3 style="margin-bottom:6px;">${escHtml(a.title)}</h3>
          <p class="text-sm" style="margin:0 0 8px 0;">${renderRichText(a.body, glossary)}</p>
          ${a.analogy ? `<div class="text-sm" style="background:#fff;border:1px solid var(--c-intuition-bd);border-radius:10px;padding:10px 12px;"><strong>Analogía concreta:</strong> ${renderRichText(a.analogy, glossary)}</div>` : ''}
        </div>
      `).join('');

      card.innerHTML = `
        <div class="card stack-md">
          <div>
            <span class="kicker k-intuition">Capa 0 • Entiende la base desde cero</span>
            <h2>${escHtml(sec.title || 'Antes de los tecnicismos: el mapa mental')}</h2>
            ${sec.intro ? `<p class="text-sm muted" style="margin:6px 0 0 0;">${renderRichText(sec.intro, glossary)}</p>` : ''}
          </div>
          <div class="stack-md">${analogiesHtml}</div>
          <div class="text-xs muted">💡 Toca cualquier palabra subrayada en violeta para abrir el <strong>Glosario al toque</strong> sin perder el hilo.</div>
        </div>
      `;

      // Filtro de comprensión rápida (3 preguntas relámpago con aleatorización Fisher-Yates)
      if (qs.length) {
        const filterBox = document.createElement('div');
        filterBox.className = 'card stack-md';
        filterBox.innerHTML = `
          <div class="row-between">
            <div>
              <span class="kicker k-active">Filtro de comprensión rápida</span>
              <h3>Comprueba en 1 minuto si la base quedó clara</h3>
            </div>
            <span class="pill pill-active">${qs.length} preguntas relámpago</span>
          </div>
          <div id="rk-capa0-qs" class="stack-md"></div>
          <div id="rk-capa0-actions" class="row-between"></div>
        `;
        card.appendChild(filterBox);

        const qList = filterBox.querySelector('#rk-capa0-qs');
        qs.forEach((q, idx) => {
          const picked = session.capa0Answers[idx];
          const qDiv = document.createElement('div');
          qDiv.className = 'card-sm';
          qDiv.style.border = '1px solid var(--border)';
          qDiv.style.background = 'var(--bg-paper)';
          qDiv.innerHTML = `
            <div style="font-weight:750;font-size:14px;margin-bottom:10px;">${idx + 1}. ${renderRichText(q.q, glossary)}</div>
            <div class="stack-sm">
              ${q.shuffledOptions.map((opt, sIdx) => {
                let cls = 'option-btn';
                if (session.capa0Submitted) {
                  if (opt.isCorrect) cls += ' is-correct';
                  else if (picked === sIdx) cls += ' is-wrong';
                } else if (picked === sIdx) {
                  cls += ' selected';
                }
                return `<button type="button" class="${cls}" data-c0q="${idx}" data-c0o="${sIdx}" ${session.capa0Submitted ? 'disabled' : ''}>
                  <span class="opt-letter">${String.fromCharCode(65 + sIdx)}</span>
                  <span>${renderRichText(opt.text, glossary)}</span>
                </button>`;
              }).join('')}
            </div>
            ${session.capa0Submitted ? `<div class="text-xs" style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#fff;border:1px solid var(--border);"><strong>Explicación:</strong> ${renderRichText(q.exp, glossary)}</div>` : ''}
          `;
          qList.appendChild(qDiv);
        });

        const act = filterBox.querySelector('#rk-capa0-actions');
        if (!session.capa0Submitted) {
          const answeredCount = Object.keys(session.capa0Answers).length;
          act.innerHTML = `
            <span class="text-xs muted">Respondidas: ${answeredCount}/${qs.length}</span>
            <button type="button" class="btn btn-success" id="rk-capa0-check" ${answeredCount < qs.length ? 'disabled' : ''}>Verificar base</button>
          `;
        } else {
          const hits = qs.filter((q, idx) => {
            const chosen = q.shuffledOptions[session.capa0Answers[idx]];
            return chosen && chosen.isCorrect;
          }).length;
          act.innerHTML = `
            <span class="pill ${hits === qs.length ? 'pill-intuition' : 'pill-metric'}">Resultado del filtro: ${hits}/${qs.length}</span>
            <div class="row">
              <button type="button" class="btn btn-sm" id="rk-capa0-retry">Reintentar (re-mezclar)</button>
              <button type="button" class="btn btn-primary btn-sm" id="rk-capa0-next">Seguir al contenido →</button>
            </div>
          `;
        }

        filterBox.querySelectorAll('[data-c0q]').forEach(btn => {
          btn.onclick = () => {
            userInteractedLocally = true;
            session.capa0Answers[Number(btn.dataset.c0q)] = Number(btn.dataset.c0o);
            persistProgress();
            renderApp();
          };
        });
        const checkBtn = filterBox.querySelector('#rk-capa0-check');
        if (checkBtn) {
          checkBtn.onclick = () => {
            userInteractedLocally = true;
            session.capa0Submitted = true;
            const hits = qs.filter((q, idx) => {
              const chosen = q.shuffledOptions[session.capa0Answers[idx]];
              return chosen && chosen.isCorrect;
            }).length;
            persistProgress(rec => {
              rec.capa0Passed = hits >= Math.ceil(qs.length * 0.66);
              rec.capa0Score = `${hits}/${qs.length}`;
            });
            renderApp();
          };
        }
        const retryBtn = filterBox.querySelector('#rk-capa0-retry');
        if (retryBtn) {
          retryBtn.onclick = () => {
            userInteractedLocally = true;
            session.capa0Answers = {};
            session.capa0Submitted = false;
            prepareCapa0Order(key, rawQs);
            persistProgress();
            renderApp();
          };
        }
        const nextBtn = filterBox.querySelector('#rk-capa0-next');
        if (nextBtn) {
          nextBtn.onclick = () => {
            userInteractedLocally = true;
            session.activeTab = Math.min(tabs.length - 1, session.activeTab + 1);
            persistProgress();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            renderApp();
          };
        }
      }

      container.appendChild(card);
    }

    function renderConcepts(sec, container) {
      const card = document.createElement('div');
      card.className = 'card stack-md';
      let itemsHtml = (sec.items || []).map(it => {
        const tone = it.tone === 'metric' ? 'box-metric' : it.tone === 'intuition' ? 'box-intuition' : it.tone === 'trap' ? 'box-trap' : 'box-concept';
        const kTone = it.tone === 'metric' ? 'k-metric' : it.tone === 'intuition' ? 'k-intuition' : it.tone === 'trap' ? 'k-trap' : 'k-concept';
        return `
          <div class="${tone}">
            ${it.tag ? `<div class="kicker ${kTone}">${escHtml(it.tag)}</div>` : ''}
            <h3 style="margin-bottom:6px;">${escHtml(it.title)}</h3>
            ${it.body ? `<p class="text-sm" style="margin:0;">${renderRichText(it.body, glossary)}</p>` : ''}
            ${it.bullets && it.bullets.length ? `<ul class="text-sm" style="margin:8px 0 0 0;padding-left:18px;">${it.bullets.map(b => `<li style="margin-bottom:4px;">${renderRichText(b, glossary)}</li>`).join('')}</ul>` : ''}
          </div>
        `;
      }).join('');

      let metricsHtml = '';
      if (sec.metrics && sec.metrics.length) {
        metricsHtml = `
          <div class="grid-3">
            ${sec.metrics.map(m => `
              <div class="box-metric">
                <div class="kicker k-metric">${escHtml(m.label)}</div>
                <div style="font-size:1.25rem;font-weight:900;color:var(--c-metric-dark);margin:2px 0;">${escHtml(m.value)}</div>
                <div class="text-xs muted">${renderRichText(m.note || '', glossary)}</div>
              </div>
            `).join('')}
          </div>
        `;
      }

      card.innerHTML = `
        <div>
          <span class="kicker k-concept">${escHtml(sec.kicker || 'Estructura y Fundamentos')}</span>
          <h2>${escHtml(sec.title)}</h2>
          ${sec.intro ? `<p class="text-sm muted" style="margin:6px 0 0 0;">${renderRichText(sec.intro, glossary)}</p>` : ''}
        </div>
        ${metricsHtml}
        <div class="${sec.columns === 2 ? 'grid-2' : 'stack-md'}">${itemsHtml}</div>
      `;
      container.appendChild(card);
    }

    function renderCustomWidget(sec, container) {
      const card = document.createElement('div');
      card.className = 'card stack-md';
      card.innerHTML = `
        <div>
          <span class="kicker k-active">${escHtml(sec.kicker || 'Recurso Interactivo del Tema')}</span>
          <h2>${escHtml(sec.title)}</h2>
          ${sec.intro ? `<p class="text-sm muted" style="margin:6px 0 0 0;">${renderRichText(sec.intro, glossary)}</p>` : ''}
        </div>
        <div class="rk-widget-mount"></div>
      `;
      container.appendChild(card);
      const mountEl = card.querySelector('.rk-widget-mount');
      const fn = window.RK_WIDGETS[sec.widgetId];
      if (typeof fn === 'function') {
        fn(mountEl, lesson, helpers);
      } else {
        mountEl.innerHTML = `<div class="box-metric text-sm">Widget "${escHtml(sec.widgetId)}" no registrado.</div>`;
      }
    }

    // ---- MICRO-JUEGO 1: CONSTRUCTOR DE SECUENCIAS (2 TOQUES + ARRASTRE ☰ + FLECHAS) ----
    function renderGameSequence(sec, container) {
      const key = sec._key || sec.id || 'seq';
      if (!session.gameStates[key]) {
        const indexed = sec.steps.map((s, idx) => ({ ...s, correctIdx: idx }));
        let shuffled = window.RK_CLOUD.fisherYates(indexed);
        if (shuffled.every((x, i) => x.correctIdx === i) && shuffled.length > 1) {
          [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
        }
        session.gameStates[key] = { items: shuffled, checked: false, selectedIdx: null };
      }
      const gs = session.gameStates[key];

      function moveItem(fromIdx, toIdx) {
        if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= gs.items.length || toIdx >= gs.items.length) return;
        userInteractedLocally = true;
        const [moved] = gs.items.splice(fromIdx, 1);
        gs.items.splice(toIdx, 0, moved);
        gs.checked = false;
        gs.selectedIdx = null;
        persistProgress();
        renderApp();
      }

      const card = document.createElement('div');
      card.className = 'card stack-md';
      card.innerHTML = `
        <div class="row-between">
          <div>
            <span class="kicker k-active">Micro-juego • Constructor de Secuencia</span>
            <h3>${escHtml(sec.title)}</h3>
            <p class="text-xs muted" style="margin:4px 0 0 0;">Toca un paso y luego toca la posición destino para moverlo directo, arrastra desde <strong>☰</strong> o ajusta con ↑ ↓.</p>
          </div>
          <span class="pill pill-active">${gs.items.length} pasos</span>
        </div>
        ${gs.selectedIdx !== null ? `<div class="seq-banner">Paso #${gs.selectedIdx + 1} seleccionado — Toca la posición donde deseas colocarlo (o tócalo de nuevo para cancelar).</div>` : ''}
        <div class="stack-sm" id="seq-list"></div>
        <div class="row-between" id="seq-footer"></div>
      `;

      const listEl = card.querySelector('#seq-list');
      gs.items.forEach((it, idx) => {
        const isOk = gs.checked && it.correctIdx === idx;
        const isBad = gs.checked && it.correctIdx !== idx;
        const isSel = gs.selectedIdx === idx;
        const isTargetHint = gs.selectedIdx !== null && gs.selectedIdx !== idx;

        const row = document.createElement('div');
        row.className = `seq-item ${isOk ? 'ok' : isBad ? 'bad' : ''} ${isSel ? 'seq-selected' : ''} ${isTargetHint ? 'seq-target-hint' : ''}`;
        row.dataset.seqRow = String(idx);
        row.innerHTML = `
          <div style="display:flex;align-items:flex-start;gap:10px;flex:1;">
            <span class="seq-handle" data-drag-idx="${idx}" title="Arrastrar para reordenar" aria-label="Arrastrar paso ${idx + 1}">☰</span>
            <span class="opt-letter" style="background:${isOk ? 'var(--c-intuition)' : isBad ? 'var(--c-trap)' : 'var(--c-active)'};color:#fff;">${idx + 1}</span>
            <div style="flex:1;">
              <div style="font-weight:750;font-size:14px;">${renderRichText(it.label, glossary)}</div>
              ${gs.checked && it.detail ? `<div class="text-xs muted" style="margin-top:2px;">${renderRichText(it.detail, glossary)}</div>` : ''}
            </div>
          </div>
          <div class="row" style="gap:6px;flex-shrink:0;">
            <button type="button" class="btn btn-sm" data-move="-1" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="btn btn-sm" data-move="1" data-idx="${idx}" ${idx === gs.items.length - 1 ? 'disabled' : ''}>↓</button>
          </div>
        `;

        // Selección directa en 2 toques (ignora clics en botones, glosario o manipulador de arrastre)
        row.addEventListener('click', (e) => {
          if (e.target.closest('button, .gloss-term, .seq-handle')) return;
          userInteractedLocally = true;
          if (gs.selectedIdx === null) {
            gs.selectedIdx = idx;
            renderApp();
          } else if (gs.selectedIdx === idx) {
            gs.selectedIdx = null;
            renderApp();
          } else {
            moveItem(gs.selectedIdx, idx);
          }
        });

        // Arrastre táctil y con ratón desde el manipulador ☰ (Pointer Events)
        const handle = row.querySelector('.seq-handle');
        handle.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const fromIdx = idx;
          let overIdx = fromIdx;
          gs.selectedIdx = null;
          row.classList.add('seq-dragging');

          const rows = Array.from(listEl.querySelectorAll('.seq-item'));
          function clearDropIndicators() {
            rows.forEach(r => r.classList.remove('seq-drop-before', 'seq-drop-after'));
          }

          function onMove(ev) {
            const y = ev.clientY;
            let target = fromIdx;
            for (let i = 0; i < rows.length; i++) {
              const rect = rows[i].getBoundingClientRect();
              if (y >= rect.top && y <= rect.bottom) {
                target = i;
                break;
              }
              if (i === 0 && y < rect.top) { target = 0; break; }
              if (i === rows.length - 1 && y > rect.bottom) { target = rows.length - 1; break; }
            }
            overIdx = target;
            clearDropIndicators();
            if (overIdx !== fromIdx) {
              rows[overIdx].classList.add(overIdx < fromIdx ? 'seq-drop-before' : 'seq-drop-after');
            }
          }

          function onUp() {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
            row.classList.remove('seq-dragging');
            clearDropIndicators();
            if (overIdx !== fromIdx) {
              moveItem(fromIdx, overIdx);
            }
          }

          window.addEventListener('pointermove', onMove, { passive: true });
          window.addEventListener('pointerup', onUp);
          window.addEventListener('pointercancel', onUp);
        });

        listEl.appendChild(row);
      });

      const hits = gs.items.filter((it, idx) => it.correctIdx === idx).length;
      const foot = card.querySelector('#seq-footer');
      foot.innerHTML = `
        <div>${gs.checked ? `<span class="pill ${hits === gs.items.length ? 'pill-intuition' : 'pill-trap'}">${hits}/${gs.items.length} en posición correcta</span>` : '<span class="text-xs muted">Ordena y pulsa comprobar.</span>'}</div>
        <div class="row">
          <button type="button" class="btn btn-sm" id="seq-reset">Mezclar</button>
          <button type="button" class="btn btn-active btn-sm" id="seq-check">Comprobar orden</button>
        </div>
      `;

      card.querySelectorAll('[data-move]').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const i = Number(btn.dataset.idx);
          const dir = Number(btn.dataset.move);
          const target = i + dir;
          if (target < 0 || target >= gs.items.length) return;
          moveItem(i, target);
        };
      });
      card.querySelector('#seq-check').onclick = () => {
        userInteractedLocally = true;
        gs.checked = true;
        gs.selectedIdx = null;
        persistProgress();
        renderApp();
      };
      card.querySelector('#seq-reset').onclick = () => {
        userInteractedLocally = true;
        delete session.gameStates[key];
        persistProgress();
        renderApp();
      };
      container.appendChild(card);
    }

    // ---- MICRO-JUEGO 2: EMPAREJAMIENTO RELÁMPAGO (BIDIRECCIONAL) ----
    function renderGameMatch(sec, container) {
      const key = sec._key || sec.id || 'match';
      if (!session.gameStates[key]) {
        session.gameStates[key] = {
          leftOrder: window.RK_CLOUD.fisherYates(sec.pairs.map((p, i) => ({ id: i, text: p.left }))),
          rightOrder: window.RK_CLOUD.fisherYates(sec.pairs.map((p, i) => ({ id: i, text: p.right }))),
          selLeft: null,
          selRight: null,
          paired: [],
          errors: 0,
          flashErr: null // { side: 'left'|'right', id: number }
        };
      }
      const gs = session.gameStates[key];
      const total = sec.pairs.length;
      const done = gs.paired.length === total;

      let statusMsg = 'Selecciona un elemento en cualquiera de las dos columnas.';
      if (done) statusMsg = '¡Completado! Todas las correspondencias fueron asociadas correctamente.';
      else if (gs.selLeft !== null) statusMsg = 'Ahora selecciona su pareja en la columna derecha.';
      else if (gs.selRight !== null) statusMsg = 'Ahora selecciona su pareja en la columna izquierda.';

      const card = document.createElement('div');
      card.className = 'card stack-md';
      card.innerHTML = `
        <div class="row-between">
          <div>
            <span class="kicker k-active">Micro-juego • Emparejamiento Relámpago</span>
            <h3>${escHtml(sec.title)}</h3>
            <p class="text-xs muted" style="margin:4px 0 0 0;">Toca un elemento de cualquiera de las dos columnas y luego su pareja correspondiente en la opuesta.</p>
          </div>
          <span class="pill ${done ? 'pill-intuition' : 'pill-active'}">${gs.paired.length}/${total} parejas • ${gs.errors} errores</span>
        </div>
        <div class="grid-2">
          <div class="stack-sm" id="m-left"></div>
          <div class="stack-sm" id="m-right"></div>
        </div>
        <div class="row-between">
          <span class="text-xs ${done ? 'k-intuition' : 'muted'}" style="font-weight:${done ? 750 : 400};">
            ${statusMsg}
          </span>
          <button type="button" class="btn btn-sm" id="m-reset">Reiniciar parejas</button>
        </div>
      `;

      const lEl = card.querySelector('#m-left');
      const rEl = card.querySelector('#m-right');

      gs.leftOrder.forEach(item => {
        const isPaired = gs.paired.includes(item.id);
        const isSel = gs.selLeft === item.id;
        const isErr = gs.flashErr && gs.flashErr.side === 'left' && gs.flashErr.id === item.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `match-btn ${isPaired ? 'paired' : isSel ? 'sel' : isErr ? 'err' : ''}`;
        btn.disabled = isPaired;
        btn.innerHTML = `${isPaired ? '✓ ' : ''}${renderRichText(item.text, glossary)}`;
        btn.onclick = () => {
          userInteractedLocally = true;
          gs.flashErr = null;
          if (gs.selRight !== null) {
            if (gs.selRight === item.id) {
              gs.paired.push(item.id);
              gs.selLeft = null;
              gs.selRight = null;
              persistProgress();
            } else {
              gs.errors++;
              gs.flashErr = { side: 'left', id: item.id };
              persistProgress();
            }
          } else {
            gs.selLeft = (gs.selLeft === item.id) ? null : item.id;
          }
          renderApp();
        };
        lEl.appendChild(btn);
      });

      gs.rightOrder.forEach(item => {
        const isPaired = gs.paired.includes(item.id);
        const isSel = gs.selRight === item.id;
        const isErr = gs.flashErr && gs.flashErr.side === 'right' && gs.flashErr.id === item.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `match-btn ${isPaired ? 'paired' : isSel ? 'sel' : isErr ? 'err' : ''}`;
        btn.disabled = isPaired;
        btn.innerHTML = `${isPaired ? '✓ ' : ''}${renderRichText(item.text, glossary)}`;
        btn.onclick = () => {
          userInteractedLocally = true;
          gs.flashErr = null;
          if (gs.selLeft !== null) {
            if (gs.selLeft === item.id) {
              gs.paired.push(item.id);
              gs.selLeft = null;
              gs.selRight = null;
              persistProgress();
            } else {
              gs.errors++;
              gs.flashErr = { side: 'right', id: item.id };
              persistProgress();
            }
          } else {
            gs.selRight = (gs.selRight === item.id) ? null : item.id;
          }
          renderApp();
        };
        rEl.appendChild(btn);
      });

      card.querySelector('#m-reset').onclick = () => {
        userInteractedLocally = true;
        delete session.gameStates[key];
        persistProgress();
        renderApp();
      };
      container.appendChild(card);
    }

    // ---- MICRO-JUEGO 3: VERDADERO / FALSO (DETECTOR DE TRAMPAS) ----
    function renderGameVF(sec, container) {
      const key = sec._key || sec.id || 'vf';
      if (!session.gameStates[key]) {
        session.gameStates[key] = { answers: {} };
      }
      const gs = session.gameStates[key];
      const items = sec.items || [];
      const answered = Object.keys(gs.answers).length;
      const hits = items.filter((it, i) => gs.answers[i] === it.isTrue).length;

      const card = document.createElement('div');
      card.className = 'card stack-md';
      card.innerHTML = `
        <div class="row-between">
          <div>
            <span class="kicker k-active">Micro-juego • Detector de Trampas (V / F)</span>
            <h3>${escHtml(sec.title)}</h3>
          </div>
          <span class="pill ${answered === items.length ? 'pill-intuition' : 'pill-active'}">${hits}/${items.length} aciertos</span>
        </div>
        <div class="stack-sm" id="vf-list"></div>
      `;
      const listEl = card.querySelector('#vf-list');
      items.forEach((it, idx) => {
        const ans = gs.answers[idx];
        const hasAns = ans !== undefined;
        const ok = hasAns && ans === it.isTrue;
        const row = document.createElement('div');
        row.className = 'card-sm';
        row.style.border = `1.5px solid ${!hasAns ? 'var(--border)' : ok ? 'var(--c-intuition)' : 'var(--c-trap)'}`;
        row.style.background = !hasAns ? 'var(--bg-paper)' : ok ? 'var(--c-intuition-bg)' : 'var(--c-trap-bg)';
        row.innerHTML = `
          <div style="font-weight:700;font-size:14px;margin-bottom:8px;">${idx + 1}. ${renderRichText(it.statement, glossary)}</div>
          <div class="row">
            <button type="button" class="btn btn-sm ${hasAns && ans === true ? (ok ? 'btn-success' : 'btn-danger') : ''}" data-vf="${idx}" data-val="true" ${hasAns ? 'disabled' : ''}>Verdadero</button>
            <button type="button" class="btn btn-sm ${hasAns && ans === false ? (ok ? 'btn-success' : 'btn-danger') : ''}" data-vf="${idx}" data-val="false" ${hasAns ? 'disabled' : ''}>Falso</button>
            ${hasAns ? `<span class="text-xs" style="font-weight:800;color:${ok ? 'var(--c-intuition-dark)' : 'var(--c-trap-dark)'};">${ok ? '✓ Correcto' : `✕ Era ${it.isTrue ? 'Verdadero' : 'Falso'}`}</span>` : ''}
          </div>
          ${hasAns ? `<div class="text-xs" style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#fff;border:1px solid var(--border);">${renderRichText(it.exp, glossary)}</div>` : ''}
        `;
        listEl.appendChild(row);
      });

      card.querySelectorAll('[data-vf]').forEach(btn => {
        btn.onclick = () => {
          userInteractedLocally = true;
          gs.answers[Number(btn.dataset.vf)] = (btn.dataset.val === 'true');
          persistProgress();
          renderApp();
        };
      });
      container.appendChild(card);
    }

    function renderTraps(sec, container) {
      const card = document.createElement('div');
      card.className = 'card stack-md';
      card.innerHTML = `
        <div>
          <span class="kicker k-trap">Síntesis de Trampas de Examen</span>
          <h2>${escHtml(sec.title || 'Errores conceptuales frecuentes')}</h2>
        </div>
        <div class="stack-md">
          ${(sec.items || []).map((t, i) => `
            <div class="box-trap">
              <div class="kicker k-trap">Trampa #${i + 1}</div>
              <div style="font-weight:800;font-size:14px;color:var(--c-trap-dark);margin-bottom:6px;">✕ "${renderRichText(t.myth, glossary)}"</div>
              <div class="text-sm" style="background:#fff;border:1px solid var(--c-trap-bd);border-radius:10px;padding:10px 12px;">
                <strong style="color:var(--c-intuition-dark);">✓ Realidad:</strong> ${renderRichText(t.reality, glossary)}
              </div>
            </div>
          `).join('')}
        </div>
      `;
      container.appendChild(card);
    }

    // ---- EXAMEN NIVEL B (MODO PRÁCTICA / EXAMEN + FISHER-YATES) ----
    function renderExam(container) {
      const qs = session.examOrder;
      const answeredCount = Object.keys(session.examAnswers).length;
      const card = document.createElement('div');
      card.className = 'card stack-md';

      card.innerHTML = `
        <div class="row-between">
          <div>
            <span class="kicker k-active">Evaluación Estándar Nivel B • Aleatorización en vivo</span>
            <h2>Examen del Módulo (${qs.length} preguntas)</h2>
          </div>
          <div class="row">
            <button type="button" class="btn btn-sm ${session.examMode === 'practica' ? 'btn-active' : ''}" id="mode-practica" ${session.examSubmitted ? 'disabled' : ''}>Modo Práctica (con pista)</button>
            <button type="button" class="btn btn-sm ${session.examMode === 'examen' ? 'btn-dark' : ''}" id="mode-examen" ${session.examSubmitted ? 'disabled' : ''}>Modo Examen (sin ayudas)</button>
          </div>
        </div>
        ${session.examResult ? `
          <div class="${session.examResult.pct >= 80 ? 'box-intuition' : 'box-metric'} row-between">
            <div>
              <div class="kicker ${session.examResult.pct >= 80 ? 'k-intuition' : 'k-metric'}">${session.examResult.pct >= 80 ? '¡Módulo dominado!' : 'En consolidación'}</div>
              <div style="font-size:1.25rem;font-weight:900;">Nota: ${session.examResult.hits}/${session.examResult.total} (${session.examResult.pct}%)</div>
              <div class="text-xs muted">Tus tarjetas clave quedaron programadas en "Repaso de Hoy (SRS)" y los errores pasaron al Banco de Errores.</div>
            </div>
            <button type="button" class="btn btn-dark" id="exam-retry">Nuevo intento (re-mezclar)</button>
          </div>
        ` : ''}
        <div id="exam-qs" class="stack-md"></div>
        ${!session.examSubmitted ? `
          <div class="row-between" style="padding-top:10px;border-top:1px solid var(--border);">
            <span class="text-sm muted">Respondidas: <strong>${answeredCount}/${qs.length}</strong></span>
            <button type="button" class="btn btn-primary" id="exam-submit" ${answeredCount < qs.length ? 'disabled' : ''}>Finalizar y corregir</button>
          </div>
        ` : ''}
      `;

      const listEl = card.querySelector('#exam-qs');
      qs.forEach((q, qIdx) => {
        const pickedIdx = session.examAnswers[qIdx];
        const showHint = session.examHints[qIdx];
        const qBox = document.createElement('div');
        qBox.className = 'card-sm';
        qBox.style.border = '1.5px solid var(--border)';
        qBox.style.background = 'var(--bg-paper)';
        qBox.innerHTML = `
          <div class="row-between" style="margin-bottom:8px;">
            <span class="pill pill-concept">Pregunta ${qIdx + 1}</span>
            ${session.examMode === 'practica' && q.hint && !session.examSubmitted ? `<button type="button" class="btn btn-sm" data-hint="${qIdx}">${showHint ? 'Ocultar pista' : '💡 Ver pista'}</button>` : ''}
          </div>
          <div style="font-weight:750;font-size:14.5px;margin-bottom:10px;">${renderRichText(q.q, glossary)}</div>
          ${showHint && !session.examSubmitted ? `<div class="box-intuition text-xs" style="margin-bottom:10px;padding:10px 12px;"><strong>Pista conceptual:</strong> ${renderRichText(q.hint, glossary)}</div>` : ''}
          <div class="stack-sm">
            ${q.shuffledOptions.map((opt, sIdx) => {
              let cls = 'option-btn';
              if (session.examSubmitted) {
                if (opt.isCorrect) cls += ' is-correct';
                else if (pickedIdx === sIdx) cls += ' is-wrong';
              } else if (pickedIdx === sIdx) {
                cls += ' selected';
              }
              return `<button type="button" class="${cls}" data-eq="${qIdx}" data-eo="${sIdx}" ${session.examSubmitted ? 'disabled' : ''}>
                <span class="opt-letter">${String.fromCharCode(65 + sIdx)}</span>
                <span>${renderRichText(opt.text, glossary)}</span>
              </button>`;
            }).join('')}
          </div>
          ${session.examSubmitted ? `<div class="text-xs" style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff;border:1px solid var(--border);"><strong>Fundamento:</strong> ${renderRichText(q.exp, glossary)}</div>` : ''}
        `;
        listEl.appendChild(qBox);
      });

      card.querySelector('#mode-practica').onclick = () => { userInteractedLocally = true; session.examMode = 'practica'; persistProgress(); renderApp(); };
      card.querySelector('#mode-examen').onclick = () => { userInteractedLocally = true; session.examMode = 'examen'; session.examHints = {}; persistProgress(); renderApp(); };
      card.querySelectorAll('[data-hint]').forEach(btn => {
        btn.onclick = () => {
          userInteractedLocally = true;
          const i = Number(btn.dataset.hint);
          session.examHints[i] = !session.examHints[i];
          persistProgress();
          renderApp();
        };
      });
      card.querySelectorAll('[data-eq]').forEach(btn => {
        btn.onclick = () => {
          userInteractedLocally = true;
          session.examAnswers[Number(btn.dataset.eq)] = Number(btn.dataset.eo);
          persistProgress();
          renderApp();
        };
      });

      const subBtn = card.querySelector('#exam-submit');
      if (subBtn) {
        subBtn.onclick = () => {
          userInteractedLocally = true;
          let hits = 0;
          const missedStems = [];
          session.examSubmitted = true;

          persistProgress((rec, st) => {
            qs.forEach((q, qIdx) => {
              const chosen = q.shuffledOptions[session.examAnswers[qIdx]];
              const qKey = `${lesson.id}_q${q.origIdx}`;
              if (chosen && chosen.isCorrect) {
                hits++;
                if (st.wrongBank[qKey]) delete st.wrongBank[qKey];
              } else {
                missedStems.push(`P${q.origIdx + 1}: ${q.q.slice(0, 90)}...`);
                st.wrongBank[qKey] = {
                  id: qKey,
                  lessonId: lesson.id,
                  lessonNum: lesson.num,
                  lessonTitle: lesson.title,
                  q: q.q,
                  options: q.options,
                  correct: q.correct,
                  exp: q.exp,
                  misses: ((st.wrongBank[qKey] && st.wrongBank[qKey].misses) || 0) + 1,
                  lastMissed: window.RK_CLOUD.todayISO()
                };
              }
            });
            const pct = Math.round((hits / qs.length) * 100);
            const bestPct = Math.max(rec.bestPct || 0, pct);
            rec.status = bestPct >= 80 ? 'mastered' : 'in_progress';
            rec.bestPct = bestPct;
            rec.bestScore = `${hits}/${qs.length}`;
            rec.lastPct = pct;
            rec.examAttempts = (rec.examAttempts || 0) + 1;
            if (rec.draft) rec.draft.exam = null;
          });

          // Sembrar flashcards en el SRS SM-2 del Hub
          window.RK_CLOUD.seedLessonSrs(lesson, lesson.flashcards || []);

          session.examResult = { hits, total: qs.length, pct: Math.round((hits / qs.length) * 100), missedStems };
          window.scrollTo({ top: 0, behavior: 'smooth' });
          renderApp();
        };
      }

      const retryBtn = card.querySelector('#exam-retry');
      if (retryBtn) {
        retryBtn.onclick = () => {
          userInteractedLocally = true;
          prepareExamAttempt();
          persistProgress();
          renderApp();
        };
      }

      container.appendChild(card);
    }

    // ---- CIERRE: FLASHCARDS ANKI (Front;Back) + REPORTE DE FEEDBACK ----
    function renderClosure(container) {
      const fcs = lesson.flashcards || [];
      const ankiText = fcs.map(f => `${f.front.replace(/;/g, ',')};${f.back.replace(/;/g, ',')}`).join('\n');
      const totalMin = Math.max(1, Math.round(getTotalActiveSec() / 60));
      const stLesson = (window.RK_CLOUD.getState().lessons || {})[lesson.id] || {};

      const wrap = document.createElement('div');
      wrap.className = 'stack-lg';

      // Bloque 1: Flashcards Front;Back
      const fcCard = document.createElement('div');
      fcCard.className = 'card stack-md';
      fcCard.innerHTML = `
        <div class="row-between">
          <div>
            <span class="kicker k-concept">Puente con Anki • Texto Plano</span>
            <h2>Flashcards de Alto Rendimiento (${fcs.length} tarjetas)</h2>
            <p class="text-xs muted" style="margin:4px 0 0 0;">Formato exacto <code>Front;Back</code> listo para importar a Anki (también se programan automáticamente en "Repaso de Hoy" del Hub).</p>
          </div>
          <button type="button" class="btn btn-primary" id="btn-copy-anki">Copiar Front;Back</button>
        </div>
        <pre class="code-box">${escHtml(ankiText || 'Sin flashcards registradas en esta lección.')}</pre>
      `;
      fcCard.querySelector('#btn-copy-anki').onclick = (e) => {
        navigator.clipboard.writeText(ankiText).then(() => {
          e.target.textContent = '✓ ¡Copiado!';
          setTimeout(() => e.target.textContent = 'Copiar Front;Back', 1800);
        });
      };
      wrap.appendChild(fcCard);

      // Bloque 2: Reporte de Feedback Post-Estudio (3 clics rápidos)
      const fbCard = document.createElement('div');
      fbCard.className = 'card stack-md';
      fbCard.innerHTML = `
        <div>
          <span class="kicker k-active">Ciclo de Iteración Diaria</span>
          <h2>Reporte de Feedback Post-Estudio</h2>
          <p class="text-xs muted" style="margin:4px 0 0 0;">Marca 3 clics rápidos y copia el reporte para pegarlo en el chat y ajustar la siguiente micro-app.</p>
        </div>

        <div class="grid-3">
          <div class="card-sm" style="background:var(--bg-paper);border:1px solid var(--border);">
            <div class="text-xs" style="font-weight:800;margin-bottom:8px;">1. Claridad "desde cero" (1–5)</div>
            <div class="row" style="gap:6px;">
              ${[1,2,3,4,5].map(n => `<button type="button" class="btn btn-sm ${session.fbClarity === n ? 'btn-active' : ''}" data-fb-c="${n}">${n}</button>`).join('')}
            </div>
          </div>
          <div class="card-sm" style="background:var(--bg-paper);border:1px solid var(--border);">
            <div class="text-xs" style="font-weight:800;margin-bottom:8px;">2. Densidad / Dificultad</div>
            <div class="row" style="gap:6px;">
              ${['Muy fácil', 'Justa', 'Pesada'].map(v => `<button type="button" class="btn btn-sm ${session.fbDifficulty === v ? 'btn-active' : ''}" data-fb-d="${v}">${v}</button>`).join('')}
            </div>
          </div>
          <div class="card-sm" style="background:var(--bg-paper);border:1px solid var(--border);">
            <div class="text-xs" style="font-weight:800;margin-bottom:8px;">3. Utilidad de los juegos</div>
            <div class="row" style="gap:6px;">
              ${['Baja', 'Media', 'Alta'].map(v => `<button type="button" class="btn btn-sm ${session.fbGames === v ? 'btn-active' : ''}" data-fb-g="${v}">${v}</button>`).join('')}
            </div>
          </div>
        </div>

        <div class="row-between">
          <div class="text-xs muted" title="El cronómetro se pausa al cambiar de pestaña o tras 3 min sin interacción y se acumula automáticamente entre cierres y equipos.">
            Tiempo activo acumulado: <strong>${totalMin} min</strong> • Mejor nota: <strong>${stLesson.bestPct != null ? stLesson.bestPct + '%' : 'Sin examen'}</strong>
          </div>
          <button type="button" class="btn btn-dark" id="btn-copy-fb">Copiar reporte de feedback</button>
        </div>
      `;

      fbCard.querySelectorAll('[data-fb-c]').forEach(b => b.onclick = () => { session.fbClarity = Number(b.dataset.fbC); renderApp(); });
      fbCard.querySelectorAll('[data-fb-d]').forEach(b => b.onclick = () => { session.fbDifficulty = b.dataset.fbD; renderApp(); });
      fbCard.querySelectorAll('[data-fb-g]').forEach(b => b.onclick = () => { session.fbGames = b.dataset.fbG; renderApp(); });
      fbCard.querySelector('#btn-copy-fb').onclick = (e) => {
        flushActiveTimeOnly();
        const liveTotalMin = Math.max(1, Math.round(getTotalActiveSec() / 60));
        const missed = (session.examResult && session.examResult.missedStems && session.examResult.missedStems.length)
          ? session.examResult.missedStems.map(m => `  - ${m}`).join('\n')
          : '  - Ninguna registrada en esta sesión';
        const report = [
          `REPORTE POST-ESTUDIO — ${lesson.id} (${lesson.blockId} • ${lesson.title})`,
          `- Tiempo activo acumulado en la lección: ${liveTotalMin} min`,
          `- Filtro Capa 0: ${stLesson.capa0Score || 'No completado'}`,
          `- Examen Nivel B: ${session.examResult ? `${session.examResult.hits}/${session.examResult.total} (${session.examResult.pct}%)` : (stLesson.bestPct != null ? `Mejor histórico ${stLesson.bestPct}%` : 'Pendiente')}`,
          `- Claridad desde cero: ${session.fbClarity ? session.fbClarity + '/5' : 'Sin marcar'}`,
          `- Densidad/Dificultad: ${session.fbDifficulty || 'Sin marcar'}`,
          `- Utilidad de micro-juegos: ${session.fbGames || 'Sin marcar'}`,
          `- Preguntas falladas:\n${missed}`
        ].join('\n');
        navigator.clipboard.writeText(report).then(() => {
          e.target.textContent = '✓ Reporte copiado (pégalo en el chat)';
          setTimeout(() => e.target.textContent = 'Copiar reporte de feedback', 2200);
        });
      };

      wrap.appendChild(fbCard);
      container.appendChild(wrap);
    }

    // ---- RENDER PRINCIPAL DE LA MICRO-APP ----
    function goToTab(newIdx) {
      if (newIdx < 0 || newIdx >= tabs.length || newIdx === session.activeTab) return;
      userInteractedLocally = true;
      session.activeTab = newIdx;
      hidePopover();
      persistProgress();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      renderApp();
    }

    function renderApp() {
      const curTab = tabs[session.activeTab] || tabs[0];
      const st = window.RK_CLOUD.getState();
      const lRec = st.lessons[lesson.id] || {};

      root.innerHTML = `
        <header class="topbar">
          <div class="topbar-inner">
            <div class="row" style="gap:10px;">
              <a href="../index.html" class="btn btn-sm" id="btn-back-portal">← Portal</a>
              <div>
                <div class="row" style="gap:6px;">
                  <span class="pill pill-concept mono">Lección ${lesson.num} • ${escHtml(lesson.blockId)}</span>
                  <span class="pill ${lesson.domain === 'basico' ? 'pill-intuition' : 'pill-metric'}">${lesson.domain === 'basico' ? 'Ciencia básica' : 'Enfoque clínico'}</span>
                  <span class="pill pill-neutral">⏱ ${escHtml(lesson.duration || '30–45 min')}</span>
                </div>
                <div class="brand-title" style="margin-top:3px;">${escHtml(lesson.title)}</div>
              </div>
            </div>
            <div class="row">
              ${lRec.bestPct != null ? `<span class="pill ${lRec.bestPct >= 80 ? 'pill-intuition' : 'pill-metric'}">Mejor: ${lRec.bestPct}%</span>` : ''}
              <span class="pill pill-neutral" id="rk-sync-pill">☁️ Local</span>
            </div>
          </div>
        </header>

        <main class="container stack-md" style="margin-top:18px;">
          <div class="legend-strip">
            <span><span class="dot" style="background:var(--c-intuition);"></span> Intuición / Base</span>
            <span><span class="dot" style="background:var(--c-concept);"></span> Conceptos</span>
            <span><span class="dot" style="background:var(--c-metric);"></span> Cifras / Reglas</span>
            <span><span class="dot" style="background:var(--c-trap);"></span> Trampas</span>
            <span><span class="dot" style="background:var(--c-active);"></span> Glosario / Juegos</span>
          </div>

          <nav class="nav-tabs" id="rk-tabs">
            ${tabs.map(t => `<button type="button" class="nav-tab ${t.idx === session.activeTab ? 'active' : ''}" data-tab="${t.idx}">${escHtml(t.label)}</button>`).join('')}
          </nav>

          <section id="rk-stage" class="fade-in"></section>

          <div class="row-between" style="padding-top:8px;">
            <button type="button" class="btn" id="btn-prev-tab" ${session.activeTab === 0 ? 'disabled' : ''}>← Paso anterior</button>
            <button type="button" class="btn btn-primary" id="btn-next-tab" ${session.activeTab === tabs.length - 1 ? 'disabled' : ''}>Siguiente paso →</button>
          </div>
        </main>
      `;

      // Guardar tiempo y pestaña al pulsar "← Portal"
      const backBtn = document.getElementById('btn-back-portal');
      if (backBtn) {
        backBtn.onclick = () => { persistProgress(); };
      }

      // Bind sync pill (sin acumular listeners)
      const syncPill = document.getElementById('rk-sync-pill');
      if (session._unsubSync) session._unsubSync();
      session._unsubSync = window.RK_CLOUD.onSyncChange(s => {
        if (!syncPill) return;
        syncPill.textContent = `☁️ ${s.text}`;
        syncPill.className = `pill ${s.state === 'synced' ? 'pill-intuition' : s.state === 'error' ? 'pill-trap' : 'pill-neutral'}`;
      });

      // Bind tabs
      root.querySelectorAll('[data-tab]').forEach(b => {
        b.onclick = () => goToTab(Number(b.dataset.tab));
      });
      document.getElementById('btn-prev-tab').onclick = () => {
        if (session.activeTab > 0) goToTab(session.activeTab - 1);
      };
      document.getElementById('btn-next-tab').onclick = () => {
        if (session.activeTab < tabs.length - 1) goToTab(session.activeTab + 1);
      };

      // Render active tab body
      const stage = document.getElementById('rk-stage');
      if (curTab.type === 'exam') {
        renderExam(stage);
      } else if (curTab.type === 'closure') {
        renderClosure(stage);
      } else {
        const sec = lesson.sections[curTab.idx];
        if (sec) renderSectionBody(sec, stage);
      }
    }

    renderApp();
    // Sincronizar con la nube en segundo plano al abrir la lección y restaurar si hubo avances en otro equipo
    window.RK_CLOUD.pullFromGist().then(res => {
      if (res && res.direction === 'pulled') {
        if (!userInteractedLocally) hydrateFromState();
        renderApp();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initLessonApp);
})();
