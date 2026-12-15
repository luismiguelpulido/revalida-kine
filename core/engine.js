// ============================================================================
// CORE/ENGINE.JS — MOTOR COMPARTIDO PARA TODAS LAS MICRO-APPS (lessons/Lxxx.html)
// Paleta Papel Cálido + Código Semántico Cognitivo + Glosario al Toque +
// Capa 0 + 3 Micro-juegos + Examen Nivel B + Flashcards + Reporte de Feedback
// ============================================================================
(function() {
  window.RK_WIDGETS = window.RK_WIDGETS || {};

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

  function formatDuration(sec) {
    const m = Math.max(1, Math.round(sec / 60));
    return `${m} min`;
  }

  function initLessonApp() {
    const dataEl = document.getElementById('lesson-data');
    const root = document.getElementById('app-root');
    if (!dataEl || !root) return;

    const lesson = JSON.parse(dataEl.textContent);
    const glossary = lesson.glossary || {};
    const sessionStart = Date.now();

    // Estado volátil de la sesión
    const session = {
      activeTab: 0,
      capa0Answers: {},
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
      gameStates: {}
    };

    // Preparar orden aleatorizado de opciones para Examen Nivel B (Fisher-Yates)
    function prepareExamAttempt() {
      const qs = (lesson.exam || []).map((q, origIdx) => {
        const indexedOpts = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correct, origIdx: idx }));
        const shuffled = window.RK_CLOUD.fisherYates(indexedOpts);
        return {
          ...q,
          origIdx,
          shuffledOptions: shuffled
        };
      });
      session.examOrder = qs;
      session.examAnswers = {};
      session.examHints = {};
      session.examSubmitted = false;
      session.examResult = null;
    }
    prepareExamAttempt();

    // Exponer preguntas al Simulacro Mixto si alguien abre el módulo en iframe/contexto
    window.MODULE_QUESTIONS = lesson.exam || [];

    // Construir lista de pestañas dinámicas según las secciones de la lección
    const tabs = (lesson.sections || []).map((sec, idx) => ({
      idx,
      id: sec.id || `sec_${idx}`,
      label: sec.tabLabel || sec.title || `Paso ${idx + 1}`,
      type: sec.type
    }));
    tabs.push({ idx: tabs.length, id: 'tab_exam', label: 'Examen Nivel B', type: 'exam' });
    tabs.push({ idx: tabs.length, id: 'tab_closure', label: 'Cierre y Feedback', type: 'closure' });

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
          blk._key = `${sec.id || 'c'}_${bIdx}`;
          renderSectionBody(blk, subEl);
          wrap.appendChild(subEl);
        });
        container.appendChild(wrap);
      }
    }

    function renderCapa0(sec, container) {
      const qs = sec.filterQuestions || [];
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

      // Filtro de comprensión rápida (3 preguntas relámpago)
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
              ${q.options.map((opt, oIdx) => {
                let cls = 'option-btn';
                if (session.capa0Submitted) {
                  if (oIdx === q.correct) cls += ' is-correct';
                  else if (picked === oIdx) cls += ' is-wrong';
                } else if (picked === oIdx) {
                  cls += ' selected';
                }
                return `<button type="button" class="${cls}" data-c0q="${idx}" data-c0o="${oIdx}" ${session.capa0Submitted ? 'disabled' : ''}>
                  <span class="opt-letter">${String.fromCharCode(65 + oIdx)}</span>
                  <span>${renderRichText(opt, glossary)}</span>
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
          const hits = qs.filter((q, idx) => session.capa0Answers[idx] === q.correct).length;
          act.innerHTML = `
            <span class="pill ${hits === qs.length ? 'pill-intuition' : 'pill-metric'}">Resultado del filtro: ${hits}/${qs.length}</span>
            <div class="row">
              <button type="button" class="btn btn-sm" id="rk-capa0-retry">Reintentar</button>
              <button type="button" class="btn btn-primary btn-sm" id="rk-capa0-next">Seguir al contenido →</button>
            </div>
          `;
        }

        filterBox.querySelectorAll('[data-c0q]').forEach(btn => {
          btn.onclick = () => {
            session.capa0Answers[Number(btn.dataset.c0q)] = Number(btn.dataset.c0o);
            renderApp();
          };
        });
        const checkBtn = filterBox.querySelector('#rk-capa0-check');
        if (checkBtn) {
          checkBtn.onclick = () => {
            session.capa0Submitted = true;
            const hits = qs.filter((q, idx) => session.capa0Answers[idx] === q.correct).length;
            window.RK_CLOUD.mutate(st => {
              const rec = st.lessons[lesson.id] || { status: 'in_progress' };
              rec.capa0Passed = hits >= Math.ceil(qs.length * 0.66);
              rec.capa0Score = `${hits}/${qs.length}`;
              if (!rec.status || rec.status === 'unseen') rec.status = 'in_progress';
              rec.lastStudied = window.RK_CLOUD.todayISO();
              st.lessons[lesson.id] = rec;
              const t = window.RK_CLOUD.todayISO();
              if (!st.streak.activeDates.includes(t)) st.streak.activeDates.push(t);
            });
            renderApp();
          };
        }
        const retryBtn = filterBox.querySelector('#rk-capa0-retry');
        if (retryBtn) retryBtn.onclick = () => { session.capa0Answers = {}; session.capa0Submitted = false; renderApp(); };
        const nextBtn = filterBox.querySelector('#rk-capa0-next');
        if (nextBtn) nextBtn.onclick = () => { session.activeTab = Math.min(tabs.length - 1, session.activeTab + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); renderApp(); };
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

    // ---- MICRO-JUEGO 1: CONSTRUCTOR DE RECORRIDOS / SECUENCIAS ----
    function renderGameSequence(sec, container) {
      const key = sec._key || sec.id || 'seq';
      if (!session.gameStates[key]) {
        const indexed = sec.steps.map((s, idx) => ({ ...s, correctIdx: idx }));
        let shuffled = window.RK_CLOUD.fisherYates(indexed);
        // Evitar que salga ya ordenado por azar
        if (shuffled.every((x, i) => x.correctIdx === i) && shuffled.length > 1) {
          [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
        }
        session.gameStates[key] = { items: shuffled, checked: false };
      }
      const gs = session.gameStates[key];

      const card = document.createElement('div');
      card.className = 'card stack-md';
      card.innerHTML = `
        <div class="row-between">
          <div>
            <span class="kicker k-active">Micro-juego • Constructor de Secuencia</span>
            <h3>${escHtml(sec.title)}</h3>
            <p class="text-xs muted" style="margin:4px 0 0 0;">${escHtml(sec.instruction || 'Usa las flechas ↑ ↓ para ordenar la secuencia del paso 1 al último.')}</p>
          </div>
          <span class="pill pill-active">${gs.items.length} pasos</span>
        </div>
        <div class="stack-sm" id="seq-list"></div>
        <div class="row-between" id="seq-footer"></div>
      `;

      const listEl = card.querySelector('#seq-list');
      gs.items.forEach((it, idx) => {
        const isOk = gs.checked && it.correctIdx === idx;
        const isBad = gs.checked && it.correctIdx !== idx;
        const row = document.createElement('div');
        row.className = `seq-item ${isOk ? 'ok' : isBad ? 'bad' : ''}`;
        row.innerHTML = `
          <div style="display:flex;align-items:flex-start;gap:10px;flex:1;">
            <span class="opt-letter" style="background:${isOk ? 'var(--c-intuition)' : isBad ? 'var(--c-trap)' : 'var(--c-active)'};color:#fff;">${idx + 1}</span>
            <div>
              <div style="font-weight:750;font-size:14px;">${renderRichText(it.label, glossary)}</div>
              ${gs.checked && it.detail ? `<div class="text-xs muted" style="margin-top:2px;">${renderRichText(it.detail, glossary)}</div>` : ''}
            </div>
          </div>
          <div class="row" style="gap:6px;flex-shrink:0;">
            <button type="button" class="btn btn-sm" data-move="-1" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="btn btn-sm" data-move="1" data-idx="${idx}" ${idx === gs.items.length - 1 ? 'disabled' : ''}>↓</button>
          </div>
        `;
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
        btn.onclick = () => {
          const i = Number(btn.dataset.idx);
          const dir = Number(btn.dataset.move);
          const target = i + dir;
          if (target < 0 || target >= gs.items.length) return;
          [gs.items[i], gs.items[target]] = [gs.items[target], gs.items[i]];
          gs.checked = false;
          renderApp();
        };
      });
      card.querySelector('#seq-check').onclick = () => {
        gs.checked = true;
        window.RK_CLOUD.recordStudyActivity();
        renderApp();
      };
      card.querySelector('#seq-reset').onclick = () => {
        delete session.gameStates[key];
        renderApp();
      };
      container.appendChild(card);
    }

    // ---- MICRO-JUEGO 2: EMPAREJAMIENTO RELÁMPAGO ----
    function renderGameMatch(sec, container) {
      const key = sec._key || sec.id || 'match';
      if (!session.gameStates[key]) {
        session.gameStates[key] = {
          leftOrder: window.RK_CLOUD.fisherYates(sec.pairs.map((p, i) => ({ id: i, text: p.left }))),
          rightOrder: window.RK_CLOUD.fisherYates(sec.pairs.map((p, i) => ({ id: i, text: p.right }))),
          selLeft: null,
          paired: [],
          errors: 0,
          flashErr: null
        };
      }
      const gs = session.gameStates[key];
      const total = sec.pairs.length;
      const done = gs.paired.length === total;

      const card = document.createElement('div');
      card.className = 'card stack-md';
      card.innerHTML = `
        <div class="row-between">
          <div>
            <span class="kicker k-active">Micro-juego • Emparejamiento Relámpago</span>
            <h3>${escHtml(sec.title)}</h3>
            <p class="text-xs muted" style="margin:4px 0 0 0;">Toca un elemento de la izquierda y luego su pareja correspondiente a la derecha.</p>
          </div>
          <span class="pill ${done ? 'pill-intuition' : 'pill-active'}">${gs.paired.length}/${total} parejas • ${gs.errors} errores</span>
        </div>
        <div class="grid-2">
          <div class="stack-sm" id="m-left"></div>
          <div class="stack-sm" id="m-right"></div>
        </div>
        <div class="row-between">
          <span class="text-xs ${done ? 'k-intuition' : 'muted'}" style="font-weight:${done ? 750 : 400};">
            ${done ? '¡Completado! Todas las correspondencias fueron asociadas correctamente.' : (gs.selLeft !== null ? 'Ahora selecciona su pareja en la columna derecha.' : 'Selecciona un concepto en la columna izquierda.')}
          </span>
          <button type="button" class="btn btn-sm" id="m-reset">Reiniciar parejas</button>
        </div>
      `;

      const lEl = card.querySelector('#m-left');
      const rEl = card.querySelector('#m-right');

      gs.leftOrder.forEach(item => {
        const isPaired = gs.paired.includes(item.id);
        const isSel = gs.selLeft === item.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `match-btn ${isPaired ? 'paired' : isSel ? 'sel' : ''}`;
        btn.disabled = isPaired;
        btn.innerHTML = `${isPaired ? '✓ ' : ''}${renderRichText(item.text, glossary)}`;
        btn.onclick = () => {
          gs.selLeft = item.id;
          gs.flashErr = null;
          renderApp();
        };
        lEl.appendChild(btn);
      });

      gs.rightOrder.forEach(item => {
        const isPaired = gs.paired.includes(item.id);
        const isErr = gs.flashErr === item.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `match-btn ${isPaired ? 'paired' : isErr ? 'err' : ''}`;
        btn.disabled = isPaired;
        btn.innerHTML = `${isPaired ? '✓ ' : ''}${renderRichText(item.text, glossary)}`;
        btn.onclick = () => {
          if (gs.selLeft === null) return;
          if (gs.selLeft === item.id) {
            gs.paired.push(item.id);
            gs.selLeft = null;
            gs.flashErr = null;
            if (gs.paired.length === total) window.RK_CLOUD.recordStudyActivity();
          } else {
            gs.errors++;
            gs.flashErr = item.id;
          }
          renderApp();
        };
        rEl.appendChild(btn);
      });

      card.querySelector('#m-reset').onclick = () => {
        delete session.gameStates[key];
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
          gs.answers[Number(btn.dataset.vf)] = (btn.dataset.val === 'true');
          window.RK_CLOUD.recordStudyActivity();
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

      card.querySelector('#mode-practica').onclick = () => { session.examMode = 'practica'; renderApp(); };
      card.querySelector('#mode-examen').onclick = () => { session.examMode = 'examen'; session.examHints = {}; renderApp(); };
      card.querySelectorAll('[data-hint]').forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.dataset.hint);
          session.examHints[i] = !session.examHints[i];
          renderApp();
        };
      });
      card.querySelectorAll('[data-eq]').forEach(btn => {
        btn.onclick = () => {
          session.examAnswers[Number(btn.dataset.eq)] = Number(btn.dataset.eo);
          renderApp();
        };
      });

      const subBtn = card.querySelector('#exam-submit');
      if (subBtn) {
        subBtn.onclick = () => {
          let hits = 0;
          const missedStems = [];
          const elapsedSec = Math.round((Date.now() - sessionStart) / 1000);

          window.RK_CLOUD.mutate(st => {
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
            const prev = st.lessons[lesson.id] || {};
            const bestPct = Math.max(prev.bestPct || 0, pct);
            st.lessons[lesson.id] = {
              ...prev,
              status: bestPct >= 80 ? 'mastered' : 'in_progress',
              bestPct,
              bestScore: `${hits}/${qs.length}`,
              lastPct: pct,
              lastStudied: window.RK_CLOUD.todayISO(),
              timeSpentSec: (prev.timeSpentSec || 0) + elapsedSec,
              examAttempts: (prev.examAttempts || 0) + 1
            };
            const today = window.RK_CLOUD.todayISO();
            if (!st.streak.activeDates.includes(today)) st.streak.activeDates.push(today);
          });

          // Sembrar flashcards en el SRS SM-2 del Hub
          window.RK_CLOUD.seedLessonSrs(lesson, lesson.flashcards || []);

          session.examSubmitted = true;
          session.examResult = { hits, total: qs.length, pct: Math.round((hits / qs.length) * 100), missedStems };
          window.scrollTo({ top: 0, behavior: 'smooth' });
          renderApp();
        };
      }

      const retryBtn = card.querySelector('#exam-retry');
      if (retryBtn) {
        retryBtn.onclick = () => {
          prepareExamAttempt();
          renderApp();
        };
      }

      container.appendChild(card);
    }

    // ---- CIERRE: FLASHCARDS ANKI (Front;Back) + REPORTE DE FEEDBACK ----
    function renderClosure(container) {
      const fcs = lesson.flashcards || [];
      const ankiText = fcs.map(f => `${f.front.replace(/;/g, ',')};${f.back.replace(/;/g, ',')}`).join('\n');
      const elapsedMin = Math.max(1, Math.round((Date.now() - sessionStart) / 60000));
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
          <div class="text-xs muted">
            Sesión actual: <strong>${elapsedMin} min</strong> • Mejor nota: <strong>${stLesson.bestPct != null ? stLesson.bestPct + '%' : 'Sin examen'}</strong>
          </div>
          <button type="button" class="btn btn-dark" id="btn-copy-fb">Copiar reporte de feedback</button>
        </div>
      `;

      fbCard.querySelectorAll('[data-fb-c]').forEach(b => b.onclick = () => { session.fbClarity = Number(b.dataset.fbC); renderApp(); });
      fbCard.querySelectorAll('[data-fb-d]').forEach(b => b.onclick = () => { session.fbDifficulty = b.dataset.fbD; renderApp(); });
      fbCard.querySelectorAll('[data-fb-g]').forEach(b => b.onclick = () => { session.fbGames = b.dataset.fbG; renderApp(); });
      fbCard.querySelector('#btn-copy-fb').onclick = (e) => {
        const missed = (session.examResult && session.examResult.missedStems && session.examResult.missedStems.length)
          ? session.examResult.missedStems.map(m => `  - ${m}`).join('\n')
          : '  - Ninguna registrada en esta sesión';
        const report = [
          `REPORTE POST-ESTUDIO — ${lesson.id} (${lesson.blockId} • ${lesson.title})`,
          `- Tiempo invertido en esta sesión: ${elapsedMin} min`,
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
    function renderApp() {
      const curTab = tabs[session.activeTab] || tabs[0];
      const st = window.RK_CLOUD.getState();
      const lRec = st.lessons[lesson.id] || {};

      root.innerHTML = `
        <header class="topbar">
          <div class="topbar-inner">
            <div class="row" style="gap:10px;">
              <a href="../index.html" class="btn btn-sm">← Portal</a>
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
        b.onclick = () => {
          session.activeTab = Number(b.dataset.tab);
          hidePopover();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          renderApp();
        };
      });
      document.getElementById('btn-prev-tab').onclick = () => {
        if (session.activeTab > 0) { session.activeTab--; hidePopover(); window.scrollTo({ top: 0, behavior: 'smooth' }); renderApp(); }
      };
      document.getElementById('btn-next-tab').onclick = () => {
        if (session.activeTab < tabs.length - 1) { session.activeTab++; hidePopover(); window.scrollTo({ top: 0, behavior: 'smooth' }); renderApp(); }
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
    // Sincronizar con la nube en segundo plano al abrir la lección
    window.RK_CLOUD.pullFromGist().then(res => {
      if (res && res.direction === 'pulled') renderApp();
    });
  }

  document.addEventListener('DOMContentLoaded', initLessonApp);
})();
