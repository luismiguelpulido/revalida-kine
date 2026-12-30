// ============================================================================
// CORE/ENGINE.JS — MOTOR COMPARTIDO v3.7.4 PARA TODAS LAS MICRO-APPS (lessons/Lxxx.html y Uxx.html)
// Paleta Papel Cálido + Código Semántico Cognitivo + Glosario Canónico v3.5.3
// (Analogías + Cifra/Contraste opcional + ★ Me cuesta conectado a SRS/Anki +
// Modal rápido superior + Pestaña dedicada + Bloqueo en Modo Examen) +
// Capa 0 (Fisher-Yates) + 3 Micro-juegos (Secuencia 2-toques/arrastre +
// Emparejamiento bidireccional + V/F) + Examen Nivel B + Cronómetro Activo
// Acumulado + Persistencia Automática de Borrador (PC <-> Tablet) +
// Flashcards + Reporte de Feedback
// ============================================================================
(function() {
  window.RK_WIDGETS = window.RK_WIDGETS || {};
  const THEME_KEY = 'rk_v3_theme';

  function getStoredTheme() {
    try { return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; }
  }

  function applyTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    if (next === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    const btn = document.getElementById('btn-toggle-theme');
    if (btn) {
      btn.textContent = next === 'dark' ? '☀️' : '🌙';
      btn.title = next === 'dark' ? 'Cambiar a modo claro (papel cálido)' : 'Cambiar a modo noche suave';
      btn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
    }
  }

  // Aplicar tema de inmediato al cargar el script (evita destello blanco)
  applyTheme(getStoredTheme());

  // Estilos adicionales del motor v3.3 (autosuficientes sobre core/styles.css)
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

      /* ---- GLOSARIO v3.3 (POPOVER, MODAL RÁPIDO Y PESTAÑA) ---- */
      .rk-gloss-locked {
        cursor: not-allowed !important;
        text-decoration: none !important;
        border-bottom-color: transparent !important;
        color: inherit !important;
        background: transparent !important;
        opacity: 0.92;
      }
      .rk-star-btn {
        display: inline-flex; align-items: center; gap: 5px;
        min-height: 30px; padding: 4px 10px; border-radius: 999px;
        border: 1.5px solid var(--border, #E5DFD3);
        background: var(--bg-card, #FFFFFF); color: var(--text-muted, #64748B);
        font-size: 12px; font-weight: 800; cursor: pointer;
        transition: all 0.14s ease; white-space: nowrap;
      }
      .rk-star-btn:hover { border-color: #D97706; color: #92400E; background: #FFFBEB; }
      .rk-star-btn.is-starred {
        border-color: #D97706; background: #FEF3C7; color: #92400E;
        box-shadow: 0 1px 2px rgba(217, 119, 6, 0.16);
      }
      .rk-extra-toggle {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 3px 9px; border-radius: 8px;
        border: 1px dashed var(--c-metric-bd, #FCD34D);
        background: var(--c-metric-bg, #FFFBEB);
        color: var(--c-metric-dark, #92400E);
        font-size: 11.5px; font-weight: 750; cursor: pointer;
      }
      .rk-extra-toggle:hover { filter: brightness(0.97); }
      .rk-extra-box {
        margin-top: 8px; padding: 8px 10px; border-radius: 10px;
        background: var(--c-metric-bg, #FFFBEB);
        border: 1px solid var(--c-metric-bd, #FCD34D);
        font-size: 12px; color: var(--text, #1E293B);
      }
      .rk-analogy-box {
        margin: 6px 0; padding: 7px 10px; border-radius: 10px;
        background: var(--c-intuition-bg, #ECFDF5);
        border: 1px solid var(--c-intuition-bd, #A7F3D0);
        font-size: 12.5px;
      }
      .rk-gloss-card {
        background: var(--bg-paper, #FAF8F5);
        border: 1.5px solid var(--border, #E5DFD3);
        border-radius: 14px; padding: 14px;
        display: flex; flex-direction: column; gap: 6px;
        transition: border-color 0.14s ease;
      }
      .rk-gloss-card.is-starred {
        border-color: #F59E0B;
        background: #FFFDF7;
      }
      .rk-gloss-abbr {
        display: inline-flex; align-items: center; justify-content: center;
        padding: 2px 8px; border-radius: 8px;
        background: var(--c-concept-bg, #EFF6FF);
        border: 1px solid var(--c-concept-bd, #BFDBFE);
        color: var(--c-concept-dark, #1E3A8A);
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 850; font-size: 12.5px;
      }
      .rk-gloss-toolbar {
        display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
        justify-content: space-between;
      }
      .rk-gloss-switch {
        display: inline-flex; align-items: center; gap: 6px;
        font-size: 12px; font-weight: 750; color: var(--text-muted, #475569);
        background: var(--bg-paper, #FAF8F5);
        border: 1px solid var(--border, #E5DFD3);
        border-radius: 10px; padding: 6px 10px; cursor: pointer; user-select: none;
      }
      .rk-gloss-switch input { accent-color: var(--c-active, #6D28D9); cursor: pointer; }
      .rk-gmodal-backdrop {
        position: fixed; inset: 0; z-index: 950;
        background: rgba(15, 23, 42, 0.45);
        display: flex; align-items: center; justify-content: center;
        padding: 16px;
      }
      .rk-gmodal-backdrop.hidden { display: none !important; }
      .rk-gmodal-panel {
        width: min(820px, 100%); max-height: 88vh;
        background: var(--bg-card, #FFFFFF); border: 1.5px solid var(--border, #E5DFD3);
        border-radius: 18px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.22);
        display: flex; flex-direction: column; overflow: hidden;
      }
      .rk-gmodal-head {
        padding: 14px 18px; border-bottom: 1px solid var(--border, #E5DFD3);
        background: var(--bg-paper, #FAF8F5);
        display: flex; flex-direction: column; gap: 10px;
      }
      .rk-gmodal-body {
        padding: 14px 18px; overflow-y: auto; flex: 1;
      }
      .nav-tab[disabled] {
        opacity: 0.48; cursor: not-allowed;
      }
      .gloss-popover {
        max-width: min(370px, calc(100vw - 24px));
      }
      [data-theme="dark"] .rk-star-btn:hover,
      [data-theme="dark"] .rk-star-btn.is-starred {
        border-color: var(--c-metric);
        background: var(--c-metric-bg);
        color: var(--c-metric-dark);
      }
      [data-theme="dark"] .rk-gloss-card.is-starred {
        border-color: var(--c-metric);
        background: var(--c-metric-bg);
      }
      /* ---- PUNTO 5: STEPPER EN 1 FILA, MODO ENFOQUE Y SPRINT TIMER 20 MIN ---- */
      .rk-step-progress-track {
        width: 100%;
        height: 5px;
        border-radius: 999px;
        background: var(--bg-subtle);
        overflow: hidden;
        margin-bottom: 10px;
      }
      .rk-step-progress-fill {
        height: 100%;
        background: var(--c-intuition);
        transition: width 0.25s ease;
      }
      .rk-tabs-stepper {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        gap: 6px;
        padding-bottom: 10px;
        scrollbar-width: thin;
        -webkit-overflow-scrolling: touch;
      }
      .rk-tabs-stepper .nav-tab {
        flex-shrink: 0;
        white-space: nowrap;
      }
      .rk-tab-check {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
        border-radius: 999px;
        background: var(--c-intuition-bg);
        color: var(--c-intuition-dark);
        border: 1px solid var(--c-intuition-bd);
        font-size: 11px;
        font-weight: 900;
        flex-shrink: 0;
      }
      .nav-tab.active .rk-tab-check {
        background: var(--c-intuition);
        color: #FFFFFF;
        border-color: transparent;
      }

      /* Modo Enfoque (sin re-renderizar #rk-stage) */
      .rk-focus-bar {
        display: none;
        position: sticky;
        top: 0;
        z-index: 45;
        background: var(--bg-paper);
        border-bottom: 1px solid var(--border);
        padding: 8px 16px;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .rk-focus-mode .rk-focus-bar {
        display: flex;
      }
      .rk-focus-bar-inner {
        max-width: min(1240px, 94vw);
        width: 100%;
        margin: 0 auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .rk-focus-mode .topbar,
      .rk-focus-mode #rk-tabs,
      .rk-focus-mode .rk-step-progress-track,
      .rk-focus-mode .legend-strip {
        display: none !important;
      }
      .rk-focus-mode main.container {
        max-width: min(1240px, 94vw);
        width: 100%;
        margin-top: 12px !important;
      }
      @media (max-width: 900px) {
        .rk-focus-bar {
          padding: 8px 12px;
        }
        .rk-focus-bar-inner,
        .rk-focus-mode main.container {
          max-width: 100%;
        }
      }

      /* Sprint Timer silencioso de 20 min */
      .rk-sprint-line {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 3px;
        background: transparent;
        overflow: hidden;
        pointer-events: none;
      }
      .rk-sprint-line-fill {
        height: 100%;
        width: 0%;
        background: var(--c-intuition);
        transition: width 0.8s linear, background-color 0.3s ease;
      }
      .rk-sprint-line-fill.is-ending {
        background: var(--c-metric);
      }
      .rk-sprint-done-banner {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 12px;
        background: var(--c-intuition-bg);
        border: 1.5px solid var(--c-intuition-bd);
        color: var(--c-intuition-dark);
        font-size: 13px;
      }

      /* ---- PUNTO 6: MICRO-CHECKS DE LECTURA Y EXAMEN 1 A 1 ---- */
      .rk-read-toggle {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        min-height: 30px;
        padding: 3px 9px;
        border-radius: 999px;
        border: 1.5px solid var(--border);
        background: var(--bg-card);
        color: var(--text-muted);
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        transition: all 0.14s ease;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .rk-read-toggle:hover {
        border-color: var(--c-intuition);
        color: var(--c-intuition-dark);
      }
      .rk-read-toggle.is-read {
        border-color: var(--c-intuition);
        background: var(--c-intuition-bg);
        color: var(--c-intuition-dark);
      }
      .rk-concept-item {
        transition: opacity 0.16s ease;
      }
      .rk-concept-item.is-read {
        opacity: 0.68;
      }
      @media (hover: hover) and (pointer: fine) {
        .rk-concept-item.is-read:not(.just-read):hover {
          opacity: 1;
        }
      }
      .rk-concept-item.is-read:not(.just-read):has(:focus-visible) {
        opacity: 1;
      }
      .rk-inline-code {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 0.88em;
        padding: 1px 5px;
        border-radius: 5px;
        background: var(--bg-subtle);
        border: 1px solid var(--border);
        color: var(--text);
      }

      .rk-exam-nav {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .rk-exam-dot {
        min-width: 34px;
        height: 34px;
        padding: 0 8px;
        border-radius: 10px;
        border: 1.5px solid var(--border);
        background: var(--bg-card);
        color: var(--text-muted);
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: all 0.14s ease;
      }
      .rk-exam-dot:hover {
        border-color: var(--c-active);
        color: var(--text);
      }
      .rk-exam-dot.is-answered {
        background: var(--c-concept-bg);
        border-color: var(--c-concept-bd);
        color: var(--c-concept-dark);
      }
      .rk-exam-dot.is-ok {
        background: var(--c-intuition-bg);
        border-color: var(--c-intuition);
        color: var(--c-intuition-dark);
      }
      .rk-exam-dot.is-bad {
        background: var(--c-trap-bg);
        border-color: var(--c-trap);
        color: var(--c-trap-dark);
      }
      .rk-exam-dot.is-idk {
        background: var(--c-metric-bg);
        border-color: var(--c-metric);
        color: var(--c-metric-dark);
      }
      .rk-idk-btn {
        border-color: var(--c-metric-bd);
        background: var(--c-metric-bg);
        color: var(--c-metric-dark);
      }
      .rk-idk-btn:hover:not(:disabled) {
        border-color: var(--c-metric);
        background: var(--c-metric-bg);
        filter: brightness(0.96);
      }
      .rk-idk-btn.is-active {
        border-color: var(--c-metric);
        background: var(--c-metric);
        color: #FFFFFF;
      }
      [data-theme="dark"] .rk-idk-btn.is-active {
        color: #16181D;
      }
      .rk-transition-preview {
        margin-top: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--bg-card);
        border: 1px dashed var(--c-active-bd);
        border-left: 3.5px solid var(--c-active);
        font-size: 13px;
        line-height: 1.5;
      }
      .rk-exam-dot.is-current {
        box-shadow: 0 0 0 2.5px var(--c-active);
        border-color: var(--c-active);
        color: var(--text);
      }

      /* ---- SÍNTESIS NUMÉRICA POST-CONCEPTOS (v3.6.2) ---- */
      .rk-metrics-section {
        margin-top: 4px;
        padding-top: 12px;
        border-top: 1px dashed var(--border);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .rk-metrics-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .rk-metric-card {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .rk-metric-label {
        font-size: 11.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        color: var(--c-metric-dark);
        line-height: 1.35;
      }
      .rk-metric-label .gloss-term {
        text-transform: none;
        letter-spacing: 0;
        font-size: 12px;
      }
      .rk-metric-val {
        font-size: 1.18rem;
        font-weight: 900;
        color: var(--c-metric-dark);
        line-height: 1.3;
      }
      .rk-metric-lines {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 13.5px;
        color: var(--text);
        line-height: 1.45;
      }
      .rk-metric-line {
        padding: 4px 8px;
        border-radius: 8px;
        background: var(--bg-card);
        border: 1px solid var(--c-metric-bd);
      }
      .rk-metric-unit-read {
        font-size: 11.5px;
        line-height: 1.45;
        color: var(--text);
        background: var(--bg-card);
        border: 1px dashed var(--c-metric-bd);
        border-radius: 8px;
        padding: 6px 8px;
      }

      /* ---- TRAMPAS HÍBRIDO A+B (VERDAD ANCLA + MODO RETO, v3.7.3) ---- */
      .rk-trap-card {
        background: var(--bg-paper);
        border: 1.5px solid var(--border);
        border-left: 3.5px solid var(--c-intuition);
        border-radius: 14px;
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        transition: border-color 0.16s ease;
      }
      .rk-trap-card.is-challenge {
        border-left-color: var(--c-metric);
      }
      .rk-trap-card.is-challenge.is-revealed {
        border-left-color: var(--c-intuition);
      }
      .rk-trap-reality {
        font-size: 14px;
        line-height: 1.55;
        color: var(--text);
      }
      .rk-trap-toggle {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        min-height: 30px;
        padding: 3px 10px;
        border-radius: 999px;
        border: 1px solid var(--border-strong);
        background: var(--bg-card);
        color: var(--text-muted);
        font-size: 11.5px;
        font-weight: 750;
        cursor: pointer;
        transition: all 0.14s ease;
        white-space: nowrap;
      }
      .rk-trap-toggle:hover {
        border-color: var(--c-active);
        color: var(--text);
        background: var(--bg-subtle);
      }
      .rk-trap-myth-drawer {
        padding: 9px 12px;
        border-radius: 10px;
        background: var(--bg-card);
        border: 1px dashed var(--border-strong);
        font-size: 12.5px;
        line-height: 1.5;
        color: var(--text-muted);
      }
      .rk-trap-challenge-stem {
        font-size: 14px;
        font-weight: 700;
        line-height: 1.5;
        color: var(--text);
        padding: 9px 12px;
        border-radius: 10px;
        background: var(--bg-card);
        border: 1px solid var(--border);
      }
      .rk-trap-answer-box {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--c-intuition-bg);
        border: 1px solid var(--c-intuition-bd);
        font-size: 13.5px;
        line-height: 1.55;
        color: var(--text);
      }

      /* ---- ANCLAJE FISIOLÓGICO NORMAL -> ALTERADO (BLOQUE 3.2+, v3.7.3) ---- */
      .rk-anchor-card {
        background: var(--bg-paper);
        border: 1.5px solid var(--border);
        border-radius: 14px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        transition: opacity 0.16s ease;
      }
      .rk-anchor-card.is-read {
        opacity: 0.7;
      }
      @media (hover: hover) and (pointer: fine) {
        .rk-anchor-card.is-read:not(.just-read):hover {
          opacity: 1;
        }
      }
      .rk-anchor-pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 720px) {
        .rk-anchor-pair {
          grid-template-columns: 1fr;
        }
      }
      .rk-anchor-normal {
        padding: 9px 11px;
        border-radius: 10px;
        background: var(--c-intuition-bg);
        border: 1px solid var(--c-intuition-bd);
        font-size: 13px;
        line-height: 1.5;
      }
      .rk-anchor-altered {
        padding: 9px 11px;
        border-radius: 10px;
        background: var(--c-concept-bg);
        border: 1px solid var(--c-concept-bd);
        font-size: 13px;
        line-height: 1.5;
      }
      .rk-anchor-link {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--bg-card);
        border: 1px solid var(--c-concept-bd);
        color: var(--c-concept-dark);
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        font-weight: 800;
        text-decoration: none;
        transition: all 0.14s ease;
      }
      .rk-anchor-link:hover {
        border-color: var(--c-concept);
        background: var(--c-concept-bg);
      }

      /* ---- TÍTULO ÚNICO + BOTÓN ⓘ POPOVER AL TOQUE/CLIC (v3.7.4) ---- */
      .rk-title-row {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .rk-title-row h2,
      .rk-title-row h3 {
        margin: 0;
      }
      .rk-info-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        padding: 0;
        border-radius: 999px;
        border: 1.5px solid var(--border-strong);
        background: var(--bg-paper);
        color: var(--text-muted);
        font-family: ui-serif, Georgia, serif;
        font-style: italic;
        font-size: 13px;
        font-weight: 800;
        line-height: 1;
        cursor: pointer;
        flex-shrink: 0;
        transition: all 0.14s ease;
      }
      .rk-info-btn:hover,
      .rk-info-btn.is-open {
        border-color: var(--c-active);
        background: var(--c-active-bg);
        color: var(--c-active-dark);
      }
      .rk-info-popover {
        position: fixed;
        z-index: 105;
        width: min(360px, calc(100vw - 24px));
        background: var(--bg-card);
        border: 1.5px solid var(--c-active-bd);
        border-radius: 14px;
        padding: 12px 14px;
        box-shadow: var(--shadow-md);
        font-size: 12.5px;
        line-height: 1.55;
        color: var(--text);
        animation: fadeIn 0.14s ease-out;
      }
      .rk-info-popover.hidden {
        display: none !important;
      }

      @media (pointer: coarse), (max-width: 900px) {
        .rk-info-btn {
          width: 28px;
          height: 28px;
          font-size: 14px;
        }
        .rk-info-btn::after {
          content: '';
          position: absolute;
          inset: -8px;
        }
        .rk-star-btn,
        .rk-extra-toggle,
        .rk-trap-toggle,
        .rk-anchor-link {
          min-height: 44px;
          padding: 8px 12px;
        }
        .rk-read-toggle {
          min-height: 44px;
          padding: 8px 12px;
          font-size: 12px;
        }
        .rk-exam-dot {
          min-width: 44px;
          height: 44px;
          font-size: 13.5px;
        }
        .rk-focus-bar .btn,
        .rk-tabs-stepper .nav-tab,
        .rk-idk-btn,
        #btn-sprint-timer,
        #btn-sprint-reset,
        #btn-toggle-focus {
          min-height: 44px;
        }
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
    // Soporta **negrita**, *cursiva* (blindada contra multiplicaciones) y {{clave}} o {{clave|Texto visible}}
    let html = escHtml(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s\n](?:[^*\n]*[^*\s\n])?)\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/`([^`\n]+)`/g, '<code class="rk-inline-code">$1</code>');
    html = html.replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, (_, rawKey, rawLabel) => {
      const key = rawKey.trim();
      const entry = glossary && glossary[key];
      const label = rawLabel ? rawLabel.trim() : (entry ? (entry.short || entry.term || key) : key);
      if (!entry) return `<strong>${label}</strong>`;
      return `<button type="button" class="gloss-term" data-term="${escHtml(key)}">${label}</button>`;
    });
    return html;
  }

  function stripRichTokens(text, glossary) {
    if (!text) return '';
    return String(text)
      .replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, (_, rawKey, rawLabel) => {
        const key = rawKey.trim();
        const entry = glossary && glossary[key];
        return rawLabel ? rawLabel.trim() : (entry ? (entry.short || entry.term || key) : key);
      })
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/(^|[^*])\*([^*\s\n](?:[^*\n]*[^*\s\n])?)\*(?!\*)/g, '$1$2')
      .replace(/`([^`\n]+)`/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function initLessonApp() {
    injectEngineStyles();

    const dataEl = document.getElementById('lesson-data');
    const root = document.getElementById('app-root');
    if (!dataEl || !root) return;

    const lesson = JSON.parse(dataEl.textContent);
    const glossary = lesson.glossary || {};
    const glossaryKeys = Object.keys(glossary);
    const hasGlossary = glossaryKeys.length > 0;
    const isFoundationLesson = Boolean(lesson.isFoundation || /^U\d+$/i.test(String(lesson.id || '')));
    const lessonShortTag = isFoundationLesson ? `Base ${lesson.id}` : `Lección #${lesson.num}`;
    const lessonHeaderTag = isFoundationLesson ? `Base ${lesson.id} • ${lesson.blockId}` : `Lección ${lesson.num} • ${lesson.blockId}`;
    const lessonDomainPill = lesson.domain === 'taller'
      ? { cls: 'pill-active', label: 'Taller práctico' }
      : lesson.domain === 'unidades'
      ? { cls: 'pill-active', label: 'Base de Unidades' }
      : lesson.domain === 'basico'
      ? { cls: 'pill-intuition', label: 'Ciencia básica' }
      : { cls: 'pill-metric', label: 'Enfoque clínico' };
    const lessonMeta = {
      id: lesson.id,
      num: lesson.num,
      title: lesson.title
    };

    // Sincronizar textos de fichas marcadas ★ Me cuesta si el glosario se enriqueció
    if (hasGlossary && window.RK_CLOUD && typeof window.RK_CLOUD.syncGlossaryStarMetadata === 'function') {
      window.RK_CLOUD.syncGlossaryStarMetadata(lessonMeta, glossary);
    }

    // Helpers de glosario canónico v3.5.3 (lectura única por ciclo + saneamiento de placeholders)
    function cleanOptional(val) {
      if (window.RK_CLOUD && typeof window.RK_CLOUD.sanitizeOptionalText === 'function') {
        return window.RK_CLOUD.sanitizeOptionalText(val);
      }
      const s = String(val == null ? '' : val).replace(/\s+/g, ' ').trim();
      if (!s || s === 'NA' || s === 'N/A' || s === 'S/D') return '';
      if (/^(?:[-–—_.,;:/\\|•·*~]+|n\s*\/\s*a|n\.a\.|s\s*\/\s*d|s\s*\/\s*i|sin\s+dato[s]?|sin\s+info(?:rmaci[oó]n)?|no\s+aplica|ningun[oa]?|none|null|undefined|pendiente|vac[ií]o)$/i.test(s)) {
        return '';
      }
      return s;
    }

    function getEntryType(termKey, entry) {
      if (window.RK_CLOUD && typeof window.RK_CLOUD.inferGlossaryType === 'function') {
        return window.RK_CLOUD.inferGlossaryType(termKey, entry);
      }
      if (entry && (entry.type === 'sigla' || entry.type === 'termino')) return entry.type;
      if (entry && cleanOptional(entry.abbr)) return 'sigla';
      return /^[A-Z0-9]{1,6}(?:[/_-][A-Z0-9]{1,6})*$/.test(String(termKey || '').trim()) ? 'sigla' : 'termino';
    }

    function getEntryAbbr(termKey, entry) {
      if (window.RK_CLOUD && typeof window.RK_CLOUD.extractGlossaryAbbr === 'function') {
        return window.RK_CLOUD.extractGlossaryAbbr(termKey, entry);
      }
      const type = getEntryType(termKey, entry);
      return cleanOptional(entry && entry.abbr) || (type === 'sigla' ? termKey : '');
    }

    const conceptIdByKey = {};
    glossaryKeys.forEach(k => {
      const entry = glossary[k];
      conceptIdByKey[k] = (window.RK_CLOUD && typeof window.RK_CLOUD.makeGlossaryConceptId === 'function')
        ? window.RK_CLOUD.makeGlossaryConceptId(k, entry)
        : `${lesson.id}::${k}`;
    });

    function getConceptId(termKey, entry) {
      if (Object.prototype.hasOwnProperty.call(conceptIdByKey, termKey)) {
        return conceptIdByKey[termKey];
      }
      if (window.RK_CLOUD && typeof window.RK_CLOUD.makeGlossaryConceptId === 'function') {
        return window.RK_CLOUD.makeGlossaryConceptId(termKey, entry);
      }
      return `${lesson.id}::${termKey}`;
    }

    function getStarsMap() {
      if (!window.RK_CLOUD || typeof window.RK_CLOUD.getState !== 'function') return {};
      return (window.RK_CLOUD.getState().glossaryStars) || {};
    }

    function getStarRecordForTerm(termKey, starsMap) {
      const entry = glossary[termKey];
      if (!entry || !window.RK_CLOUD) return null;
      const cid = getConceptId(termKey, entry);
      if (starsMap && typeof starsMap === 'object') {
        if (starsMap[cid]) return starsMap[cid];
        if (typeof window.RK_CLOUD.resolveCanonicalConceptId === 'function') {
          const resolved = window.RK_CLOUD.resolveCanonicalConceptId(cid);
          if (starsMap[resolved]) return starsMap[resolved];
        }
        return null;
      }
      if (typeof window.RK_CLOUD.getGlossaryStar === 'function') {
        return window.RK_CLOUD.getGlossaryStar(cid);
      }
      return null;
    }

    function getOtherLessonContexts(termKey, starsMap) {
      const star = getStarRecordForTerm(termKey, starsMap);
      if (!star || !star.contexts || typeof star.contexts !== 'object') return [];
      return Object.values(star.contexts)
        .filter(c => c && c.lessonId && c.lessonId !== lesson.id)
        .sort((a, b) =>
          (a.lessonNum || 0) - (b.lessonNum || 0) ||
          String(a.lessonId).localeCompare(String(b.lessonId), undefined, { numeric: true })
        );
    }

    function isTermStarred(termKey, starsMap) {
      if (starsMap && typeof starsMap === 'object') {
        return Boolean(getStarRecordForTerm(termKey, starsMap));
      }
      if (window.RK_CLOUD && typeof window.RK_CLOUD.isGlossaryStarred === 'function') {
        return window.RK_CLOUD.isGlossaryStarred(lesson.id, termKey, glossary[termKey]);
      }
      return false;
    }

    function getLessonStarRecords(starsMap) {
      if (!window.RK_CLOUD) return [];
      const map = starsMap || getStarsMap();
      const seen = new Set();
      const out = [];
      glossaryKeys.forEach(k => {
        const entry = glossary[k];
        if (!entry) return;
        const star = getStarRecordForTerm(k, map);
        if (star) {
          const cid = star.conceptId || star.id;
          if (!seen.has(cid)) {
            seen.add(cid);
            out.push(star);
          }
        }
      });
      if (out.length) {
        return out.sort((a, b) => {
          const la = (a.abbr || a.term || a.termKey || '');
          const lb = (b.abbr || b.term || b.termKey || '');
          return la.localeCompare(lb, 'es', { sensitivity: 'base' });
        });
      }
      if (typeof window.RK_CLOUD.getGlossaryStars === 'function') {
        return window.RK_CLOUD.getGlossaryStars(lesson.id);
      }
      return [];
    }

    function countLessonStars(starsMap) {
      if (starsMap && typeof starsMap === 'object') {
        return glossaryKeys.filter(k => Boolean(getStarRecordForTerm(k, starsMap))).length;
      }
      return glossaryKeys.filter(k => isTermStarred(k)).length;
    }

    function getGlossaryItems(starsMap) {
      const map = starsMap || getStarsMap();
      return glossaryKeys.map(key => {
        const entry = glossary[key] || {};
        const type = getEntryType(key, entry);
        const abbr = getEntryAbbr(key, entry);
        const title = cleanOptional(entry.term) || cleanOptional(entry.short) || key;
        const simple = cleanOptional(entry.simple);
        const analogy = cleanOptional(entry.analogy);
        const role = cleanOptional(entry.role);
        const metric = cleanOptional(entry.metric);
        const contrast = cleanOptional(entry.contrast);
        const otherCtxs = getOtherLessonContexts(key, map);
        const otherNotes = otherCtxs
          .map(c => ({ ...c, role: cleanOptional(c.role) }))
          .filter(c => c.role && c.role !== role);
        return {
          key,
          conceptId: getConceptId(key, entry),
          entry,
          type,
          abbr,
          title,
          simple,
          analogy,
          role,
          metric,
          contrast,
          otherCtxs,
          otherNotes,
          starred: Boolean(getStarRecordForTerm(key, map)),
          hasExtras: Boolean(metric || contrast || otherNotes.length)
        };
      }).sort((a, b) => {
        const la = (a.abbr || a.title || a.key);
        const lb = (b.abbr || b.title || b.key);
        return la.localeCompare(lb, 'es', { sensitivity: 'base' });
      });
    }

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
          : sec.type === 'transition' ? 'transition'
          : sec.type === 'game_sequence' ? 'seq'
          : sec.type === 'game_match' ? 'match'
          : sec.type === 'game_vf' ? 'vf'
          : (sec.id || sec.type);
        sec._key = sec._key || sec.id || defKey;
        blockRegistry[sec._key] = sec;
      }
    }
    (lesson.sections || []).forEach(registerBlocks);

    // Construir lista de pestañas dinámicas (Glosario y Siglas justo antes de Examen Nivel B)
    const tabs = (lesson.sections || []).map((sec, idx) => ({
      idx,
      id: sec.id || `sec_${idx}`,
      label: sec.tabLabel || sec.title || `Paso ${idx + 1}`,
      type: sec.type
    }));
    if (hasGlossary) {
      tabs.push({ idx: tabs.length, id: 'tab_glossary', label: 'Glosario y Siglas', type: 'glossary' });
    }
    tabs.push({ idx: tabs.length, id: 'tab_exam', label: 'Examen Nivel B', type: 'exam' });
    tabs.push({ idx: tabs.length, id: 'tab_closure', label: 'Cierre y Feedback', type: 'closure' });

    // ---- CRONÓMETRO DE TIEMPO ACTIVO REAL ACUMULADO ----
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
      transitionState: {},  // { secKey: { order: [...], answers: {}, submitted: false } }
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
      glossTabFilter: 'all',     // 'all' | 'sigla' | 'termino' | 'starred'
      glossTabQuery: '',
      glossShowAllExtras: false,
      glossExpanded: {},         // { termKey: true }
      glossModalOpen: false,
      glossModalFilter: 'all',
      glossModalQuery: '',
      legendOpen: false,
      visitedTabs: new Set(tabs[0] ? [tabs[0].id] : []),
      focusMode: false,
      sprintTotalSec: 20 * 60,
      sprintRemainingSec: 20 * 60,
      sprintState: 'idle', // 'idle' | 'running' | 'paused' | 'done'
      readItems: new Set(),
      examView: 'single', // 'single' | 'list'
      examCurrentIdx: 0,
      examCheckedQs: {},
      examReviewFilter: 'all', // 'all' | 'missed' | 'idk'
      trapsMode: {},           // { secKey: 'anchor' | 'challenge' }
      trapsRevealed: {},       // { `${secKey}_${mode}_${idx}`: true }
      _unsubSync: null
    };

    function isExamLocked() {
      const curTab = tabs[session.activeTab];
      return Boolean(curTab && curTab.type === 'exam' && session.examMode === 'examen' && !session.examSubmitted);
    }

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
          games[k] = {
            type: 'seq',
            order: gs.items.map(it => it.correctIdx),
            checked: !!gs.checked,
            firstCheckHits: gs.firstCheckHits != null ? gs.firstCheckHits : null,
            firstCheckTotal: gs.firstCheckTotal != null ? gs.firstCheckTotal : null,
            checks: gs.checks || 0
          };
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
      if (!session.examSubmitted && (Object.keys(session.examAnswers).length > 0 || Object.keys(session.examCheckedQs).length > 0)) {
        examDraft = {
          mode: session.examMode,
          view: session.examView,
          orders: session.examOrder.map(q => (q.shuffledOptions || []).map(o => o.origIdx)),
          answers: { ...session.examAnswers },
          hints: { ...session.examHints },
          checkedQs: { ...session.examCheckedQs }
        };
      }

      const transitions = {};
      Object.keys(session.transitionState).forEach(k => {
        const ts = session.transitionState[k];
        if (!ts) return;
        transitions[k] = {
          orders: (ts.order || []).map(q => (q.shuffledOptions || []).map(o => o.origIdx)),
          answers: { ...(ts.answers || {}) },
          submitted: !!ts.submitted
        };
      });

      return {
        capa0: {
          orders: capa0Orders,
          answers: { ...session.capa0Answers },
          submitted: !!session.capa0Submitted
        },
        transitions,
        games,
        exam: examDraft,
        visitedTabs: Array.from(session.visitedTabs),
        readItems: Array.from(session.readItems)
      };
    }

    // Persiste pestaña actual, borrador y tiempo activo acumulado en la nube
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
          lastTabId: curTab ? curTab.id : '',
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

    // ---- SPRINT TIMER OPT-IN (20 MIN) + MODO ENFOQUE + PROGRESO DE PASOS ----
    function formatSprintClock(sec) {
      const s = Math.max(0, Math.floor(sec));
      const mm = String(Math.floor(s / 60)).padStart(2, '0');
      const ss = String(s % 60).padStart(2, '0');
      return `${mm}:${ss}`;
    }

    function formatSprintLabel() {
      if (session.sprintState === 'running') {
        return `⏸ ${Math.max(1, Math.ceil(session.sprintRemainingSec / 60))}m`;
      }
      if (session.sprintState === 'paused') {
        return `▶ ${Math.max(1, Math.ceil(session.sprintRemainingSec / 60))}m`;
      }
      if (session.sprintState === 'done') {
        return '✓ 20m';
      }
      return '⏱ Sprint 20m';
    }

    function getSprintTitle() {
      const clock = formatSprintClock(session.sprintRemainingSec);
      if (session.sprintState === 'running') return `Sprint en curso (${clock} restantes) — clic para pausar`;
      if (session.sprintState === 'paused') return `Sprint en pausa (${clock} restantes) — clic para reanudar`;
      if (session.sprintState === 'done') return 'Bloque de 20 min completado — clic para iniciar otro sprint';
      return 'Iniciar bloque enfocado silencioso de 20 minutos';
    }

    function toggleSprintTimer() {
      userInteractedLocally = true;
      if (session.sprintState === 'idle' || session.sprintState === 'done') {
        session.sprintRemainingSec = session.sprintTotalSec;
        session.sprintState = 'running';
      } else if (session.sprintState === 'running') {
        session.sprintState = 'paused';
      } else if (session.sprintState === 'paused') {
        session.sprintState = 'running';
      }
      updateSprintDOM();
    }

    function resetSprintTimer() {
      userInteractedLocally = true;
      session.sprintState = 'idle';
      session.sprintRemainingSec = session.sprintTotalSec;
      updateSprintDOM();
    }

    function updateSprintDOM() {
      const label = formatSprintLabel();
      const title = getSprintTitle();
      const isActive = session.sprintState === 'running' || session.sprintState === 'paused';
      const pct = session.sprintState === 'idle'
        ? 0
        : session.sprintState === 'done'
        ? 100
        : Math.min(100, Math.max(0, ((session.sprintTotalSec - session.sprintRemainingSec) / session.sprintTotalSec) * 100));
      const isEnding = isActive && session.sprintRemainingSec <= 180;

      ['btn-sprint-timer', 'btn-focus-sprint'].forEach(id => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.textContent = label;
        btn.title = title;
        btn.classList.toggle('btn-active', session.sprintState === 'running');
        btn.classList.toggle('btn-success', session.sprintState === 'done');
        btn.setAttribute('aria-pressed', session.sprintState === 'running' ? 'true' : 'false');
      });

      const resetBtn = document.getElementById('btn-sprint-reset');
      if (resetBtn) {
        resetBtn.classList.toggle('hidden', !isActive);
      }

      root.querySelectorAll('.rk-sprint-line-fill').forEach(fill => {
        fill.style.width = `${pct.toFixed(2)}%`;
        fill.classList.toggle('is-ending', isEnding);
      });

      const slot = document.getElementById('rk-sprint-banner-slot');
      if (slot) {
        if (session.sprintState === 'done') {
          if (!slot.querySelector('.rk-sprint-done-banner')) {
            slot.innerHTML = `
              <div class="rk-sprint-done-banner">
                <span><strong>✓ Bloque de 20 min completado.</strong> Buen ritmo: puedes tomar una pausa breve de 3–5 min o iniciar otro bloque.</span>
                <div class="row" style="gap:6px;">
                  <button type="button" class="btn btn-success btn-sm" id="btn-sprint-again">Otro sprint (20m)</button>
                  <button type="button" class="btn btn-sm" id="btn-sprint-dismiss">Cerrar</button>
                </div>
              </div>
            `;
            const againBtn = document.getElementById('btn-sprint-again');
            if (againBtn) againBtn.onclick = () => {
              session.sprintRemainingSec = session.sprintTotalSec;
              session.sprintState = 'running';
              updateSprintDOM();
            };
            const disBtn = document.getElementById('btn-sprint-dismiss');
            if (disBtn) disBtn.onclick = resetSprintTimer;
          }
        } else if (slot.innerHTML !== '') {
          slot.innerHTML = '';
        }
      }
    }

    function setFocusMode(next) {
      session.focusMode = Boolean(next);
      hidePopover();
      root.classList.toggle('rk-focus-mode', session.focusMode);
      const btn = document.getElementById('btn-toggle-focus');
      if (btn) {
        btn.classList.toggle('btn-dark', session.focusMode);
        btn.setAttribute('aria-pressed', session.focusMode ? 'true' : 'false');
      }
      updateHeaderGlossaryButton();
      updateSprintDOM();
    }

    function getGamesInSection(sec) {
      if (!sec) return [];
      if (sec.type === 'composite') {
        return (sec.blocks || []).filter(b =>
          b && (b.type === 'game_sequence' || b.type === 'game_match' || b.type === 'game_vf')
        );
      }
      if (sec.type === 'game_sequence' || sec.type === 'game_match' || sec.type === 'game_vf') {
        return [sec];
      }
      return [];
    }

    function isGameBlockCompleted(blk) {
      if (!blk) return false;
      const gs = session.gameStates[blk._key];
      if (!gs) return false;
      if (blk.type === 'game_sequence') return gs.checked === true;
      if (blk.type === 'game_match') {
        const total = Array.isArray(blk.pairs) ? blk.pairs.length : 0;
        return total > 0 && Array.isArray(gs.paired) && gs.paired.length === total;
      }
      if (blk.type === 'game_vf') {
        const total = Array.isArray(blk.items) ? blk.items.length : 0;
        return total > 0 && gs.answers && Object.keys(gs.answers).length === total;
      }
      return false;
    }

    function isTabCompleted(tab, lRec) {
      if (!tab) return false;
      const rec = lRec || {};
      const hasVisitedLater = tabs.some(t => t.idx > tab.idx && session.visitedTabs.has(t.id));

      if (tab.type === 'capa0') {
        const sec = lesson.sections[tab.idx];
        const hasQs = sec && Array.isArray(sec.filterQuestions) && sec.filterQuestions.length > 0;
        if (hasQs) return session.capa0Submitted || Boolean(rec.capa0Passed);
        return session.visitedTabs.has(tab.id) && (session.activeTab > tab.idx || hasVisitedLater);
      }
      if (tab.type === 'transition') {
        const sec = lesson.sections[tab.idx];
        const key = (sec && (sec._key || sec.id)) || 'transition';
        const qList = sec && (sec.quickCheck || sec.filterQuestions);
        if (Array.isArray(qList) && qList.length > 0) {
          const ts = session.transitionState[key];
          return Boolean(ts && ts.submitted);
        }
        const tKeys = getConceptItemKeysInSection(sec);
        if (tKeys.length > 0 && tKeys.every(k => session.readItems.has(k))) return true;
        return session.visitedTabs.has(tab.id) && (session.activeTab > tab.idx || hasVisitedLater);
      }
      if (tab.type === 'glossary') {
        return session.visitedTabs.has(tab.id) && (session.activeTab !== tab.idx || session.examSubmitted);
      }
      if (tab.type === 'exam') {
        return session.examSubmitted || (rec.bestPct != null && rec.bestPct >= 80);
      }
      if (tab.type === 'closure') {
        return Boolean(session.fbClarity || session.fbDifficulty || session.fbGames);
      }

      const sec = lesson.sections[tab.idx];
      const games = getGamesInSection(sec);
      if (games.length > 0) {
        return games.every(isGameBlockCompleted);
      }
      const conceptKeys = getConceptItemKeysInSection(sec);
      if (conceptKeys.length > 0 && conceptKeys.every(k => session.readItems.has(k))) {
        return true;
      }
      return session.visitedTabs.has(tab.id) && (session.activeTab > tab.idx || hasVisitedLater);
    }

    function getConceptItemKeysInSection(sec) {
      if (!sec) return [];
      const keys = [];
      const blocks = sec.type === 'composite' ? (sec.blocks || []) : [sec];
      blocks.forEach(blk => {
        if (blk && blk.type === 'concepts' && Array.isArray(blk.items)) {
          const base = blk._key || blk.id || 'con';
          blk.items.forEach((_, idx) => keys.push(`${base}_${idx}`));
        } else if (blk && blk.type === 'transition') {
          const list = blk.bridges || blk.items || [];
          const base = blk._key || blk.id || 'trans';
          list.forEach((_, idx) => keys.push(`${base}_b_${idx}`));
        }
      });
      return keys;
    }

    function updateStepperProgressDOM() {
      const st = window.RK_CLOUD.getState();
      const lRec = (st.lessons || {})[lesson.id] || {};
      const locked = isExamLocked();
      const completedCount = tabs.filter(t => isTabCompleted(t, lRec)).length;
      const stepPct = tabs.length ? Math.round((completedCount / tabs.length) * 100) : 0;

      const track = root.querySelector('.rk-step-progress-track');
      if (track) {
        track.setAttribute('aria-valuenow', String(completedCount));
        track.title = `Avance de la lección: ${completedCount}/${tabs.length} pasos completados (${stepPct}%)`;
      }
      const fill = root.querySelector('.rk-step-progress-fill');
      if (fill) fill.style.width = `${stepPct}%`;

      tabs.forEach(t => {
        const btn = root.querySelector(`#rk-tabs [data-tab="${t.idx}"]`);
        if (!btn) return;
        const tabDisabled = locked && t.type === 'glossary';
        const done = !tabDisabled && isTabCompleted(t, lRec);
        const existingCheck = btn.querySelector('.rk-tab-check');
        if (done && !existingCheck) {
          const chk = document.createElement('span');
          chk.className = 'rk-tab-check';
          chk.setAttribute('aria-hidden', 'true');
          chk.textContent = '✓';
          btn.insertBefore(chk, btn.firstChild);
        } else if (!done && existingCheck) {
          existingCheck.remove();
        }
      });
    }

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
      if (session.sprintState === 'running' && !document.hidden && delta > 0) {
        session.sprintRemainingSec = Math.max(0, session.sprintRemainingSec - delta);
        if (session.sprintRemainingSec <= 0) {
          session.sprintRemainingSec = 0;
          session.sprintState = 'done';
        }
        updateSprintDOM();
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

    // Preparar orden aleatorizado de opciones para Micro-check de Capa de Transición
    function prepareTransitionCheck(key, questions, savedState) {
      const order = (questions || []).map((q, origIdx) => {
        const indexedOpts = (q.options || []).map((text, idx) => ({ text, isCorrect: idx === q.correct, origIdx: idx }));
        const savedOrd = savedState && Array.isArray(savedState.orders) && savedState.orders[origIdx];
        let shuffled;
        if (Array.isArray(savedOrd) && savedOrd.length === indexedOpts.length && savedOrd.every(i => indexedOpts[i])) {
          shuffled = savedOrd.map(i => indexedOpts[i]);
        } else {
          shuffled = window.RK_CLOUD.fisherYates(indexedOpts);
        }
        return { ...q, origIdx, shuffledOptions: shuffled };
      });
      session.transitionState[key] = {
        order,
        answers: savedState && savedState.answers ? { ...savedState.answers } : {},
        submitted: Boolean(savedState && savedState.submitted)
      };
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
      session.examCurrentIdx = 0;
      session.examReviewFilter = 'all';
      if (savedExam) {
        session.examMode = savedExam.mode === 'examen' ? 'examen' : 'practica';
        session.examAnswers = { ...(savedExam.answers || {}) };
        session.examHints = { ...(savedExam.hints || {}) };
        session.examCheckedQs = { ...(savedExam.checkedQs || {}) };
        session.examView = session.examMode === 'examen' ? 'list' : (savedExam.view === 'list' ? 'list' : 'single');
      } else {
        session.examAnswers = {};
        session.examHints = {};
        session.examCheckedQs = {};
        session.examView = session.examMode === 'examen' ? 'list' : 'single';
      }
      session.examSubmitted = false;
      session.examResult = null;
    }

    // Hidratar sesión desde el estado guardado (retrocompatible al insertar pestaña de Glosario)
    function hydrateFromState() {
      const rec = (window.RK_CLOUD.getState().lessons || {})[lesson.id];
      if (!rec) return;

      let resolvedTab = -1;
      if (rec.lastTabId) {
        resolvedTab = tabs.findIndex(t => t.id === rec.lastTabId);
      }
      if (resolvedTab === -1 && rec.lastTabLabel) {
        resolvedTab = tabs.findIndex(t => t.label === rec.lastTabLabel);
      }
      if (resolvedTab === -1 && typeof rec.lastTabIdx === 'number' && rec.lastTabIdx >= 0 && rec.lastTabIdx < tabs.length) {
        resolvedTab = rec.lastTabIdx;
      }
      if (resolvedTab >= 0) session.activeTab = resolvedTab;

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

      // 1b. Capa de Transición
      if (draft.transitions && typeof draft.transitions === 'object') {
        Object.keys(draft.transitions).forEach(k => {
          const blk = blockRegistry[k];
          const saved = draft.transitions[k];
          const qs = blk && (blk.quickCheck || blk.filterQuestions);
          if (blk && blk.type === 'transition' && Array.isArray(qs) && qs.length) {
            prepareTransitionCheck(k, qs, saved);
          }
        });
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
                selectedIdx: null,
                firstCheckHits: saved.firstCheckHits != null ? saved.firstCheckHits : null,
                firstCheckTotal: saved.firstCheckTotal != null ? saved.firstCheckTotal : null,
                checks: Number(saved.checks) || 0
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

      // 4. Pestañas visitadas (stepper con checkmarks) y tarjetas leídas
      if (Array.isArray(draft.visitedTabs)) {
        session.visitedTabs = new Set(draft.visitedTabs.filter(Boolean));
      }
      if (Array.isArray(draft.readItems)) {
        session.readItems = new Set(draft.readItems.filter(Boolean));
      }
      if (tabs[session.activeTab]) {
        session.visitedTabs.add(tabs[session.activeTab].id);
      }
    }

    prepareExamAttempt();
    hydrateFromState();

    // Exponer preguntas al Simulacro Mixto si alguien abre el módulo en iframe/contexto
    window.MODULE_QUESTIONS = lesson.exam || [];

    // ---- ACCIÓN COMPARTIDA: MARCAR / DESMARCAR ★ ME CUESTA ----
    function toggleStarForTerm(termKey) {
      if (!termKey || !glossary[termKey]) return false;
      if (!window.RK_CLOUD || typeof window.RK_CLOUD.toggleGlossaryStar !== 'function') return false;
      userInteractedLocally = true;
      const res = window.RK_CLOUD.toggleGlossaryStar(lessonMeta, termKey, glossary[termKey]);
      const starsMap = getStarsMap();
      updateHeaderGlossaryButton(starsMap);
      // Refrescar vista de glosario en vivo sin perder foco ni scroll
      if (session.glossModalOpen) renderGlossaryModalBody(starsMap);
      const curTab = tabs[session.activeTab];
      if (curTab && curTab.type === 'glossary') {
        const listEl = document.getElementById('rk-gtab-list');
        if (listEl) renderGlossaryCardsInto(listEl, session.glossTabQuery, session.glossTabFilter, 'tab', starsMap);
        updateGlossaryTabCounters(starsMap);
      } else if (curTab && curTab.type === 'closure') {
        renderApp();
      }
      return res.starred;
    }

    function updateHeaderGlossaryButton(starsMap) {
      const locked = isExamLocked();
      const starCnt = countLessonStars(starsMap);
      const tip = locked
        ? 'Glosario bloqueado durante Modo Examen (disponible en Modo Práctica o al corregir)'
        : 'Abrir Glosario y Siglas del módulo sin perder tu posición';

      const btn = document.getElementById('btn-open-glossary');
      if (btn) {
        btn.disabled = locked;
        btn.title = tip;
        btn.innerHTML = locked
          ? '🔒 Glosario'
          : (starCnt > 0 ? `📖 Glosario <span class="pill pill-metric" style="padding:0 6px;min-height:18px;font-size:11px;">★ ${starCnt}</span>` : '📖 Glosario');
      }

      const fBtn = document.getElementById('btn-focus-glossary');
      if (fBtn) {
        fBtn.disabled = locked;
        fBtn.title = tip;
        fBtn.innerHTML = locked
          ? '🔒'
          : (starCnt > 0 ? `📖 <span class="pill pill-metric" style="padding:0 6px;min-height:18px;font-size:11px;">★ ${starCnt}</span>` : '📖');
      }
    }

    // ---- POPOVER ÚNICO DEL GLOSARIO AL TOQUE (CON ANALOGÍA, EXTRAS OPCIONALES Y ★ ME CUESTA) ----
    let popover = document.getElementById('rk-gloss-popover');
    if (!popover) {
      popover = document.createElement('div');
      popover.id = 'rk-gloss-popover';
      popover.className = 'gloss-popover hidden';
      document.body.appendChild(popover);
    }

    let activePopoverAnchor = null;

    // ---- POPOVER DE INFORMACIÓN ⓘ AL TOQUE / CLIC (DESCRIPCIONES SIN RUIDO VISUAL) ----
    let infoPopover = document.getElementById('rk-info-popover');
    if (!infoPopover) {
      infoPopover = document.createElement('div');
      infoPopover.id = 'rk-info-popover';
      infoPopover.className = 'rk-info-popover hidden';
      document.body.appendChild(infoPopover);
    }
    let activeInfoAnchor = null;

    function hideInfoPopover() {
      infoPopover.classList.add('hidden');
      if (activeInfoAnchor) {
        activeInfoAnchor.classList.remove('is-open');
        activeInfoAnchor.setAttribute('aria-expanded', 'false');
        activeInfoAnchor = null;
      }
    }

    function renderInfoRichText(text) {
      if (!text) return '';
      const plainTokens = String(text).replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, (_, rawKey, rawLabel) => {
        const key = rawKey.trim();
        const entry = glossary && glossary[key];
        const label = rawLabel ? rawLabel.trim() : (entry ? (entry.short || entry.term || key) : key);
        return `**${label}**`;
      });
      return escHtml(plainTokens)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*\s\n](?:[^*\n]*[^*\s\n])?)\*(?!\*)/g, '$1<em>$2</em>')
        .replace(/`([^`\n]+)`/g, '<code class="rk-inline-code">$1</code>')
        .replace(/\n/g, '<br />');
    }

    function renderInfoTipBtn(text, ariaLabel) {
      const clean = String(text || '').trim();
      if (!clean) return '';
      return `<button type="button" class="rk-info-btn" data-info-tip="${escHtml(clean)}" aria-label="${escHtml(ariaLabel || 'Ver explicación del bloque')}" aria-expanded="false" title="Toca para ver la guía">i</button>`;
    }

    function showInfoPopover(tipText, anchorEl) {
      if (!tipText || !anchorEl) return;
      if (activeInfoAnchor === anchorEl && !infoPopover.classList.contains('hidden')) {
        hideInfoPopover();
        return;
      }
      popover.classList.add('hidden');
      activePopoverAnchor = null;
      if (activeInfoAnchor && activeInfoAnchor !== anchorEl) {
        activeInfoAnchor.classList.remove('is-open');
        activeInfoAnchor.setAttribute('aria-expanded', 'false');
      }
      activeInfoAnchor = anchorEl;
      anchorEl.classList.add('is-open');
      anchorEl.setAttribute('aria-expanded', 'true');

      infoPopover.innerHTML = `
        <div class="row-between" style="gap:8px;align-items:flex-start;margin-bottom:4px;">
          <span class="text-xs" style="font-weight:850;color:var(--c-active-dark);">ⓘ Guía del bloque</span>
          <button type="button" class="btn btn-sm" id="rk-close-info-pop" style="min-height:24px;padding:1px 7px;font-size:11px;">✕</button>
        </div>
        <div>${renderInfoRichText(tipText)}</div>
      `;
      infoPopover.classList.remove('hidden');

      const rect = anchorEl.getBoundingClientRect();
      const popW = Math.min(360, window.innerWidth - 24);
      let left = rect.left + rect.width / 2 - popW / 2;
      left = Math.max(12, Math.min(left, window.innerWidth - popW - 12));
      let top = rect.bottom + 8;
      infoPopover.style.left = `${left}px`;
      infoPopover.style.top = `${top}px`;

      const popRect = infoPopover.getBoundingClientRect();
      if (popRect.bottom > window.innerHeight - 12) {
        top = Math.max(12, rect.top - popRect.height - 8);
        infoPopover.style.top = `${top}px`;
      }

      const closeBtn = document.getElementById('rk-close-info-pop');
      if (closeBtn) closeBtn.onclick = hideInfoPopover;
    }

    function hidePopover() {
      popover.classList.add('hidden');
      activePopoverAnchor = null;
      hideInfoPopover();
    }

    function positionPopover(anchorEl) {
      if (!anchorEl) return;
      const rect = anchorEl.getBoundingClientRect();
      const popW = Math.min(370, window.innerWidth - 24);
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
    }

    function showPopover(termKey, anchorEl, showExtras) {
      if (isExamLocked()) return;
      const entry = glossary[termKey];
      if (!entry) return;
      activePopoverAnchor = anchorEl;

      const starsMap = getStarsMap();
      const type = getEntryType(termKey, entry);
      const abbr = getEntryAbbr(termKey, entry);
      const starred = isTermStarred(termKey, starsMap);
      const simple = cleanOptional(entry.simple);
      const analogy = cleanOptional(entry.analogy);
      const role = cleanOptional(entry.role);
      const metric = cleanOptional(entry.metric);
      const contrast = cleanOptional(entry.contrast);
      const otherCtxs = getOtherLessonContexts(termKey, starsMap);
      const otherNotes = otherCtxs
        .map(c => ({ ...c, role: cleanOptional(c.role) }))
        .filter(c => c.role && c.role !== role);
      const otherLabel = otherCtxs.length ? otherCtxs.map(c => c.lessonId).join(', ') : '';
      const hasExtras = Boolean(metric || contrast || otherNotes.length);
      const extrasOpen = Boolean(showExtras);

      popover.innerHTML = `
        <div class="row-between" style="margin-bottom:6px;gap:8px;">
          <div class="row" style="gap:6px;flex-wrap:wrap;">
            <span class="kicker k-active" style="margin:0;">Glosario al toque</span>
            <span class="pill ${type === 'sigla' ? 'pill-concept' : 'pill-neutral'}" style="padding:1px 7px;font-size:10.5px;">${type === 'sigla' ? 'Sigla' : 'Término'}</span>
            ${otherLabel ? `<span class="pill pill-metric" style="padding:1px 7px;font-size:10.5px;">También en ${escHtml(otherLabel)}</span>` : ''}
          </div>
          <button type="button" class="btn btn-sm" id="rk-close-pop" style="min-height:26px;padding:2px 8px;">✕</button>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          ${abbr ? `<span class="rk-gloss-abbr">${escHtml(abbr)}</span>` : ''}
          <span style="font-weight:800;font-size:14.5px;color:var(--c-active-dark);">${escHtml(cleanOptional(entry.term) || termKey)}</span>
        </div>
        ${simple ? `<div class="text-sm" style="margin-bottom:5px;"><strong>En simple:</strong> ${escHtml(simple)}</div>` : ''}
        ${analogy ? `<div class="rk-analogy-box"><strong>Analogía:</strong> ${escHtml(analogy)}</div>` : ''}
        ${role ? `<div class="text-xs muted" style="margin-top:4px;"><strong>Para qué sirve:</strong> ${escHtml(role)}</div>` : ''}
        ${hasExtras && extrasOpen ? `
          <div class="rk-extra-box">
            ${metric ? `<div><strong>Cifra / fórmula:</strong> ${escHtml(metric)}</div>` : ''}
            ${contrast ? `<div style="${metric ? 'margin-top:4px;' : ''}"><strong>No confundir con:</strong> ${escHtml(contrast)}</div>` : ''}
            ${otherNotes.map(c => `<div style="margin-top:4px;"><strong>En ${escHtml(c.lessonId)}:</strong> ${escHtml(c.role)}</div>`).join('')}
          </div>
        ` : ''}
        <div class="row-between" style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border);gap:8px;">
          <div>
            ${hasExtras ? `<button type="button" class="rk-extra-toggle" id="rk-pop-extra">${extrasOpen ? '− Ocultar detalles' : ((metric || contrast) ? '+ Cifra / No confundir' : '+ Ver aportes de otras lecciones')}</button>` : ''}
          </div>
          <button type="button" class="rk-star-btn ${starred ? 'is-starred' : ''}" id="rk-pop-star">
            ${starred ? '★ Me cuesta (en Repaso)' : '☆ Me cuesta'}
          </button>
        </div>
      `;
      popover.classList.remove('hidden');
      positionPopover(anchorEl);

      const closeBtn = document.getElementById('rk-close-pop');
      if (closeBtn) closeBtn.onclick = hidePopover;

      const extraBtn = document.getElementById('rk-pop-extra');
      if (extraBtn) {
        extraBtn.onclick = (e) => {
          e.stopPropagation();
          showPopover(termKey, anchorEl, !extrasOpen);
        };
      }

      const starBtn = document.getElementById('rk-pop-star');
      if (starBtn) {
        starBtn.onclick = (e) => {
          e.stopPropagation();
          toggleStarForTerm(termKey);
          showPopover(termKey, anchorEl, extrasOpen);
        };
      }
    }

    // ---- MODAL RÁPIDO DE GLOSARIO (ACCESO SUPERIOR SIN PERDER POSICIÓN) ----
    let gModal = document.getElementById('rk-gloss-modal');
    if (!gModal) {
      gModal = document.createElement('div');
      gModal.id = 'rk-gloss-modal';
      gModal.className = 'rk-gmodal-backdrop hidden';
      document.body.appendChild(gModal);
    }

    function closeGlossaryModal() {
      session.glossModalOpen = false;
      gModal.classList.add('hidden');
    }

    function openGlossaryModal() {
      if (!hasGlossary || isExamLocked()) return;
      hidePopover();
      if (window.RK_CLOUD && typeof window.RK_CLOUD.syncGlossaryStarMetadata === 'function') {
        window.RK_CLOUD.syncGlossaryStarMetadata(lessonMeta, glossary);
      }
      const starsMap = getStarsMap();
      updateHeaderGlossaryButton(starsMap);
      session.glossModalOpen = true;
      gModal.classList.remove('hidden');
      renderGlossaryModalShell(starsMap);
      renderGlossaryModalBody(starsMap);
      const inp = document.getElementById('rk-gm-search');
      if (inp) inp.focus();
    }

    function renderGlossaryCardHtml(item, expanded) {
      const starred = Boolean(item.starred);
      const showExtras = session.glossShowAllExtras || expanded;
      const otherCtxs = item.otherCtxs || [];
      const otherLabel = otherCtxs.length ? otherCtxs.map(c => c.lessonId).join(', ') : '';
      const otherNotes = item.otherNotes || [];
      return `
        <article class="rk-gloss-card ${starred ? 'is-starred' : ''}" data-gcard="${escHtml(item.key)}">
          <div class="row-between" style="gap:8px;align-items:flex-start;">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;flex:1;">
              ${item.abbr ? `<span class="rk-gloss-abbr">${escHtml(item.abbr)}</span>` : ''}
              <span style="font-weight:800;font-size:14.5px;line-height:1.3;color:var(--text, #0F172A);">${escHtml(item.title)}</span>
              <span class="pill ${item.type === 'sigla' ? 'pill-concept' : 'pill-neutral'}" style="padding:1px 7px;font-size:10.5px;">${item.type === 'sigla' ? 'Sigla' : 'Término'}</span>
              ${otherLabel ? `<span class="pill pill-metric" style="padding:1px 7px;font-size:10.5px;" title="Concepto unificado con otras lecciones">También en ${escHtml(otherLabel)}</span>` : ''}
            </div>
            <button type="button" class="rk-star-btn ${starred ? 'is-starred' : ''}" data-gstar="${escHtml(item.key)}" title="${starred ? 'Quitar de Repaso de Hoy y Anki (global)' : 'Agregar a Repaso de Hoy (SRS) y Anki'}">
              ${starred ? '★ Me cuesta' : '☆ Me cuesta'}
            </button>
          </div>
          ${item.simple ? `<div class="text-sm"><strong>En simple:</strong> ${escHtml(item.simple)}</div>` : ''}
          ${item.analogy ? `<div class="rk-analogy-box"><strong>Analogía:</strong> ${escHtml(item.analogy)}</div>` : ''}
          ${item.role ? `<div class="text-xs muted"><strong>Para qué sirve:</strong> ${escHtml(item.role)}</div>` : ''}
          ${item.hasExtras ? (showExtras ? `
            <div class="rk-extra-box">
              ${item.metric ? `<div><strong>Cifra / fórmula:</strong> ${escHtml(item.metric)}</div>` : ''}
              ${item.contrast ? `<div style="${item.metric ? 'margin-top:4px;' : ''}"><strong>No confundir con:</strong> ${escHtml(item.contrast)}</div>` : ''}
              ${otherNotes.map(c => `<div style="margin-top:4px;"><strong>En ${escHtml(c.lessonId)}:</strong> ${escHtml(c.role)}</div>`).join('')}
              ${!session.glossShowAllExtras ? `<div style="margin-top:6px;"><button type="button" class="rk-extra-toggle" data-gextra="${escHtml(item.key)}">− Ocultar detalles</button></div>` : ''}
            </div>
          ` : `
            <div style="margin-top:2px;">
              <button type="button" class="rk-extra-toggle" data-gextra="${escHtml(item.key)}">${(item.metric || item.contrast) ? '+ Cifra / No confundir' : '+ Ver aportes de otras lecciones'}</button>
            </div>
          `) : ''}
        </article>
      `;
    }

    function filterGlossaryItems(query, filterMode, starsMap) {
      const q = String(query || '').trim().toLowerCase();
      return getGlossaryItems(starsMap).filter(item => {
        if (filterMode === 'sigla' && item.type !== 'sigla') return false;
        if (filterMode === 'termino' && item.type !== 'termino') return false;
        if (filterMode === 'starred' && !item.starred) return false;
        if (q) {
          const hay = `${item.key} ${item.abbr} ${item.title} ${item.simple} ${item.analogy} ${item.role} ${item.metric} ${item.contrast}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function renderGlossaryCardsInto(listEl, query, filterMode, contextTag, starsMap) {
      if (!listEl) return;
      const map = starsMap || getStarsMap();
      const items = filterGlossaryItems(query, filterMode, map);
      if (!items.length) {
        listEl.innerHTML = `<div class="card-sm text-sm muted" style="text-align:center;border:1px dashed var(--border);background:var(--bg-paper);">
          ${filterMode === 'starred'
            ? 'Todavía no marcaste términos con ★ Me cuesta en esta lección. Pulsa ☆ Me cuesta en cualquier sigla o término para enviarlo a Repaso de Hoy.'
            : 'No hay términos que coincidan con el filtro actual.'}
        </div>`;
        return;
      }
      listEl.innerHTML = items.map(it => renderGlossaryCardHtml(it, !!session.glossExpanded[it.key])).join('');

      listEl.querySelectorAll('[data-gstar]').forEach(btn => {
        btn.onclick = () => {
          toggleStarForTerm(btn.dataset.gstar);
        };
      });
      listEl.querySelectorAll('[data-gextra]').forEach(btn => {
        btn.onclick = () => {
          const k = btn.dataset.gextra;
          session.glossExpanded[k] = !session.glossExpanded[k];
          if (contextTag === 'modal') renderGlossaryModalBody();
          else renderGlossaryCardsInto(listEl, session.glossTabQuery, session.glossTabFilter, 'tab');
        };
      });
    }

    function renderGlossaryModalShell(starsMap) {
      const map = starsMap || getStarsMap();
      const items = getGlossaryItems(map);
      const siglasCnt = items.filter(i => i.type === 'sigla').length;
      const termCnt = items.length - siglasCnt;
      const starCnt = items.filter(i => i.starred).length;

      gModal.innerHTML = `
        <div class="rk-gmodal-panel" role="dialog" aria-modal="true" aria-label="Glosario rápido del módulo">
          <div class="rk-gmodal-head">
            <div class="row-between" style="gap:8px;">
              <div>
                <span class="kicker k-active" style="margin:0;">Consulta rápida • ${escHtml(lessonShortTag)}</span>
                <h3 style="margin:2px 0 0 0;">Glosario y Siglas del Módulo</h3>
              </div>
              <button type="button" class="btn btn-sm" id="rk-gm-close">✕ Cerrar</button>
            </div>
            <div class="rk-gloss-toolbar">
              <input type="search" class="input" id="rk-gm-search" placeholder="Buscar sigla, término o analogía..." value="${escHtml(session.glossModalQuery)}" style="flex:1;min-width:200px;" />
              <label class="rk-gloss-switch">
                <input type="checkbox" id="rk-gm-extras" ${session.glossShowAllExtras ? 'checked' : ''} />
                <span>Detalles de examen</span>
              </label>
            </div>
            <div class="row" style="gap:6px;flex-wrap:wrap;" id="rk-gm-filters">
              <button type="button" class="btn btn-sm ${session.glossModalFilter === 'all' ? 'btn-dark' : ''}" data-gmf="all">Todos (${items.length})</button>
              <button type="button" class="btn btn-sm ${session.glossModalFilter === 'sigla' ? 'btn-dark' : ''}" data-gmf="sigla">Siglas (${siglasCnt})</button>
              <button type="button" class="btn btn-sm ${session.glossModalFilter === 'termino' ? 'btn-dark' : ''}" data-gmf="termino">Términos (${termCnt})</button>
              <button type="button" class="btn btn-sm ${session.glossModalFilter === 'starred' ? 'btn-active' : ''}" data-gmf="starred" id="rk-gm-star-pill">★ Me cuesta (${starCnt})</button>
            </div>
          </div>
          <div class="rk-gmodal-body">
            <div id="rk-gm-list" class="stack-sm"></div>
          </div>
        </div>
      `;

      gModal.onclick = (e) => {
        if (e.target === gModal) closeGlossaryModal();
      };
      document.getElementById('rk-gm-close').onclick = closeGlossaryModal;
      document.getElementById('rk-gm-search').oninput = (e) => {
        session.glossModalQuery = e.target.value;
        renderGlossaryModalBody();
      };
      document.getElementById('rk-gm-extras').onchange = (e) => {
        session.glossShowAllExtras = e.target.checked;
        renderGlossaryModalBody();
        const tabSw = document.getElementById('rk-gtab-extras');
        if (tabSw) tabSw.checked = session.glossShowAllExtras;
        const tabList = document.getElementById('rk-gtab-list');
        if (tabList) renderGlossaryCardsInto(tabList, session.glossTabQuery, session.glossTabFilter, 'tab');
      };
      gModal.querySelectorAll('[data-gmf]').forEach(btn => {
        btn.onclick = () => {
          session.glossModalFilter = btn.dataset.gmf;
          gModal.querySelectorAll('[data-gmf]').forEach(b => {
            const active = b.dataset.gmf === session.glossModalFilter;
            b.className = `btn btn-sm ${active ? (b.dataset.gmf === 'starred' ? 'btn-active' : 'btn-dark') : ''}`;
          });
          renderGlossaryModalBody();
        };
      });
    }

    function renderGlossaryModalBody(starsMap) {
      const listEl = document.getElementById('rk-gm-list');
      if (!listEl) return;
      const map = starsMap || getStarsMap();
      const starPill = document.getElementById('rk-gm-star-pill');
      if (starPill) starPill.textContent = `★ Me cuesta (${countLessonStars(map)})`;
      renderGlossaryCardsInto(listEl, session.glossModalQuery, session.glossModalFilter, 'modal', map);
    }

    document.addEventListener('click', (e) => {
      const infoBtn = e.target.closest('.rk-info-btn');
      if (infoBtn) {
        e.stopPropagation();
        showInfoPopover(infoBtn.getAttribute('data-info-tip'), infoBtn);
        return;
      }
      const termBtn = e.target.closest('.gloss-term');
      if (termBtn) {
        e.stopPropagation();
        if (isExamLocked()) return;
        hideInfoPopover();
        showPopover(termBtn.getAttribute('data-term'), termBtn, false);
        return;
      }
      if (!e.target.closest('#rk-gloss-popover')) {
        popover.classList.add('hidden');
        activePopoverAnchor = null;
      }
      if (!e.target.closest('#rk-info-popover')) {
        hideInfoPopover();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const popOpen = !popover.classList.contains('hidden');
        const infoOpen = !infoPopover.classList.contains('hidden');
        const modalOpen = Boolean(session.glossModalOpen);
        if (popOpen || infoOpen || modalOpen) {
          hidePopover();
          if (modalOpen) closeGlossaryModal();
          return;
        }
        if (session.focusMode) {
          setFocusMode(false);
        }
        return;
      }

      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
      if (session.glossModalOpen) return;

      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setFocusMode(!session.focusMode);
        return;
      }

      // Atajos PC para Examen 1 a 1 en Modo Práctica
      const curTab = tabs[session.activeTab];
      const inSingleExam = Boolean(
        curTab && curTab.type === 'exam' &&
        !session.examSubmitted &&
        session.examMode === 'practica' &&
        session.examView === 'single' &&
        session.examOrder.length > 0
      );
      if (!inSingleExam || e.ctrlKey || e.metaKey || e.altKey) return;

      const qIdx = Math.max(0, Math.min(session.examOrder.length - 1, session.examCurrentIdx));
      const qObj = session.examOrder[qIdx];

      if (e.key === 'ArrowLeft') {
        if (qIdx > 0) {
          e.preventDefault();
          session.examCurrentIdx = qIdx - 1;
          hidePopover();
          renderApp();
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        if (qIdx < session.examOrder.length - 1) {
          e.preventDefault();
          session.examCurrentIdx = qIdx + 1;
          hidePopover();
          renderApp();
        }
        return;
      }
      if (e.key === '0') {
        if (!session.examCheckedQs[qIdx] && qObj) {
          e.preventDefault();
          userInteractedLocally = true;
          session.examAnswers[qIdx] = 'idk';
          session.examCheckedQs[qIdx] = true;
          persistProgress();
          renderApp();
        }
        return;
      }
      if (['1', '2', '3', '4'].includes(e.key)) {
        const optIdx = Number(e.key) - 1;
        if (!session.examCheckedQs[qIdx] && qObj && qObj.shuffledOptions && qObj.shuffledOptions[optIdx]) {
          e.preventDefault();
          userInteractedLocally = true;
          session.examAnswers[qIdx] = optIdx;
          persistProgress();
          renderApp();
        }
        return;
      }
      if (e.key === 'Enter') {
        if (tag === 'BUTTON' || tag === 'A') return;
        const hasOptAns = typeof session.examAnswers[qIdx] === 'number';
        const isChecked = Boolean(session.examCheckedQs[qIdx]);
        if (hasOptAns && !isChecked) {
          e.preventDefault();
          userInteractedLocally = true;
          session.examCheckedQs[qIdx] = true;
          persistProgress();
          renderApp();
        } else if (isChecked && qIdx < session.examOrder.length - 1) {
          e.preventDefault();
          session.examCurrentIdx = qIdx + 1;
          hidePopover();
          renderApp();
        }
      }
    });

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
      } else if (sec.type === 'transition') {
        renderTransition(sec, container);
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
      } else if (sec.type === 'physio_anchors') {
        renderPhysioAnchors(sec, container);
      } else if (sec.type === 'traps') {
        renderTraps(sec, container);
      } else if (sec.type === 'composite') {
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

    // ---- PESTAÑA DEDICADA: GLOSARIO Y SIGLAS DEL MÓDULO ----
    function updateGlossaryTabCounters(starsMap) {
      const starCnt = countLessonStars(starsMap);
      const starBtn = document.getElementById('rk-gtab-star-btn');
      if (starBtn) starBtn.textContent = `★ Me cuesta (${starCnt})`;
      const summaryEl = document.getElementById('rk-gtab-summary');
      if (summaryEl) {
        summaryEl.textContent = starCnt > 0
          ? `${starCnt} término(s) marcado(s) en Repaso de Hoy (SRS) y listos para Anki`
          : 'Marca ☆ Me cuesta en los términos difíciles para enviarlos a Repaso de Hoy (SRS)';
      }
    }

    function renderGlossaryTab(container) {
      const starsMap = getStarsMap();
      const items = getGlossaryItems(starsMap);
      const siglasCnt = items.filter(i => i.type === 'sigla').length;
      const termCnt = items.length - siglasCnt;
      const starCnt = items.filter(i => i.starred).length;

      const card = document.createElement('div');
      card.className = 'card stack-md';
      card.innerHTML = `
        <div class="row-between" style="gap:10px;align-items:center;">
          <div class="rk-title-row">
            <h2>Glosario y Siglas del Módulo (${items.length})</h2>
            ${renderInfoTipBtn('Repasa las siglas y conceptos clave con sus analogías. Marca **★ Me cuesta** en los que necesites memorizar para sumarlos a **Repaso de Hoy (SRS)** y a tu exportación **Anki**.', 'Guía del glosario')}
          </div>
          <span class="pill pill-concept">${siglasCnt} siglas • ${termCnt} términos</span>
        </div>

        <div class="rk-gloss-toolbar">
          <input type="search" class="input" id="rk-gtab-search" placeholder="Buscar sigla, significado, analogía o fórmula..." value="${escHtml(session.glossTabQuery)}" style="flex:1;min-width:220px;" />
          <label class="rk-gloss-switch" title="Despliega automáticamente cifras, fórmulas y contrastes en todas las fichas que los incluyan">
            <input type="checkbox" id="rk-gtab-extras" ${session.glossShowAllExtras ? 'checked' : ''} />
            <span>Detalles de examen (cifras / contrastes)</span>
          </label>
        </div>

        <div class="row-between" style="gap:8px;flex-wrap:wrap;">
          <div class="row" style="gap:6px;flex-wrap:wrap;" id="rk-gtab-filters">
            <button type="button" class="btn btn-sm ${session.glossTabFilter === 'all' ? 'btn-dark' : ''}" data-gtf="all">Todos (${items.length})</button>
            <button type="button" class="btn btn-sm ${session.glossTabFilter === 'sigla' ? 'btn-dark' : ''}" data-gtf="sigla">Siglas (${siglasCnt})</button>
            <button type="button" class="btn btn-sm ${session.glossTabFilter === 'termino' ? 'btn-dark' : ''}" data-gtf="termino">Términos (${termCnt})</button>
            <button type="button" class="btn btn-sm ${session.glossTabFilter === 'starred' ? 'btn-active' : ''}" data-gtf="starred" id="rk-gtab-star-btn">★ Me cuesta (${starCnt})</button>
          </div>
          <span class="text-xs muted" id="rk-gtab-summary"></span>
        </div>

        <div id="rk-gtab-list" class="grid-2"></div>
      `;

      container.appendChild(card);

      const listEl = card.querySelector('#rk-gtab-list');
      renderGlossaryCardsInto(listEl, session.glossTabQuery, session.glossTabFilter, 'tab', starsMap);
      updateGlossaryTabCounters(starsMap);

      card.querySelector('#rk-gtab-search').oninput = (e) => {
        session.glossTabQuery = e.target.value;
        renderGlossaryCardsInto(listEl, session.glossTabQuery, session.glossTabFilter, 'tab');
      };

      card.querySelector('#rk-gtab-extras').onchange = (e) => {
        session.glossShowAllExtras = e.target.checked;
        renderGlossaryCardsInto(listEl, session.glossTabQuery, session.glossTabFilter, 'tab');
      };

      card.querySelectorAll('[data-gtf]').forEach(btn => {
        btn.onclick = () => {
          session.glossTabFilter = btn.dataset.gtf;
          card.querySelectorAll('[data-gtf]').forEach(b => {
            const active = b.dataset.gtf === session.glossTabFilter;
            b.className = `btn btn-sm ${active ? (b.dataset.gtf === 'starred' ? 'btn-active' : 'btn-dark') : ''}`;
          });
          renderGlossaryCardsInto(listEl, session.glossTabQuery, session.glossTabFilter, 'tab');
        };
      });
    }

    function renderPhysioAnchors(sec, container) {
      const anchors = Array.isArray(sec.physioAnchors)
        ? sec.physioAnchors
        : (Array.isArray(sec.anchors) ? sec.anchors : (Array.isArray(sec.items) && sec.type === 'physio_anchors' ? sec.items : []));
      if (!anchors.length) return;

      const keyBase = `${sec._key || sec.id || 'trans'}_pa`;
      const itemKeys = anchors.map((_, idx) => `${keyBase}_${idx}`);
      const readCount = itemKeys.filter(k => session.readItems.has(k)).length;

      const card = document.createElement('div');
      card.className = 'card stack-md';

      const anchorsHtml = anchors.map((a, idx) => {
        const itemKey = itemKeys[idx];
        const isRead = session.readItems.has(itemKey);
        const rawIds = Array.isArray(a.lessonIds)
          ? a.lessonIds
          : (a.lessonId ? [a.lessonId] : []);
        const linkChips = rawIds
          .map(id => String(id || '').trim().toUpperCase())
          .filter(id => /^[LU]\d{2,3}$/.test(id))
          .map(id => `<a href="${escHtml(id)}.html" target="_blank" rel="noopener" class="rk-anchor-link" title="Abrir ${escHtml(id)} en una pestaña nueva para repasar la base">${escHtml(id)} ↗</a>`)
          .join('');
        const titleText = a.concept || a.title || `Base ${idx + 1}`;
        const normalText = a.normal || a.base || '';
        const alteredText = a.altered || a.clinical || a.change || '';
        return `
          <div class="rk-anchor-card ${isRead ? 'is-read' : ''}" data-anchor-card="${escHtml(itemKey)}">
            <div class="row-between" style="gap:8px;align-items:center;">
              <div class="row" style="gap:6px;align-items:center;flex:1;">
                <strong style="font-size:14px;">${renderRichText(titleText, glossary)}</strong>
                ${linkChips}
              </div>
              <button type="button" class="rk-read-toggle ${isRead ? 'is-read' : ''}" data-anchor-read="${escHtml(itemKey)}" aria-pressed="${isRead ? 'true' : 'false'}" title="${isRead ? 'Desmarcar' : 'Marcar base fisiológica como activa'}">${isRead ? '✓ Activo' : '○ Activo'}</button>
            </div>
            <div class="rk-anchor-pair">
              <div class="rk-anchor-normal">
                <strong style="color:var(--c-intuition-dark);">● Normal:</strong> ${renderRichText(normalText, glossary)}
              </div>
              <div class="rk-anchor-altered">
                <strong style="color:var(--c-concept-dark);">→ Qué cambia aquí:</strong> ${renderRichText(alteredText, glossary)}
              </div>
            </div>
          </div>
        `;
      }).join('');

      const anchorTip = sec.physioAnchorsIntro || (sec.type === 'physio_anchors' ? sec.intro : '') || 'Repaso relámpago: conecta la regla normal que ya dominaste con lo que se altera en esta lección. Toca cualquier chip **Lxxx ↗** para abrir la base en otra pestaña.';
      card.innerHTML = `
        <div class="row-between" style="gap:8px;align-items:center;">
          <div class="rk-title-row">
            <h2>${renderRichText(sec.physioAnchorsTitle || (sec.type === 'physio_anchors' ? sec.title : '') || 'Base fisiológica necesaria (Normal → Alterado)', glossary)}</h2>
            ${renderInfoTipBtn(anchorTip, 'Guía del anclaje fisiológico')}
          </div>
          <span class="pill ${readCount === anchors.length ? 'pill-intuition' : 'pill-neutral'}" data-anchor-pill>Base activa: ${readCount}/${anchors.length}</span>
        </div>
        <div class="stack-sm">${anchorsHtml}</div>
      `;

      card.querySelectorAll('[data-anchor-read]').forEach(btn => {
        btn.onclick = () => {
          userInteractedLocally = true;
          const rk = btn.dataset.anchorRead;
          const nowRead = !session.readItems.has(rk);
          if (nowRead) session.readItems.add(rk);
          else session.readItems.delete(rk);

          btn.classList.toggle('is-read', nowRead);
          btn.setAttribute('aria-pressed', nowRead ? 'true' : 'false');
          btn.textContent = nowRead ? '✓ Activo' : '○ Activo';
          btn.title = nowRead ? 'Desmarcar' : 'Marcar base fisiológica como activa';

          const aCard = btn.closest('.rk-anchor-card');
          if (aCard) {
            aCard.classList.toggle('is-read', nowRead);
            if (nowRead) {
              aCard.classList.add('just-read');
              aCard.addEventListener('pointerleave', () => {
                aCard.classList.remove('just-read');
              }, { once: true });
            } else {
              aCard.classList.remove('just-read');
            }
          }
          if (nowRead) btn.blur();

          const pill = card.querySelector('[data-anchor-pill]');
          if (pill) {
            const cnt = itemKeys.filter(k => session.readItems.has(k)).length;
            pill.textContent = `Base activa: ${cnt}/${anchors.length}`;
            pill.className = `pill ${cnt === anchors.length ? 'pill-intuition' : 'pill-neutral'}`;
          }

          persistProgress();
        };
      });

      container.appendChild(card);
    }

    function renderTransition(sec, container) {
      const key = sec._key || sec.id || 'transition';
      const bridges = sec.bridges || sec.items || [];
      const rawQs = sec.quickCheck || sec.filterQuestions || [];
      if (rawQs.length && !session.transitionState[key]) {
        prepareTransitionCheck(key, rawQs);
      }
      const ts = session.transitionState[key] || { order: [], answers: {}, submitted: false };
      const qs = ts.order || [];
      const itemKeys = bridges.map((_, idx) => `${key}_b_${idx}`);
      const readCount = itemKeys.filter(k => session.readItems.has(k)).length;

      const wrap = document.createElement('div');
      wrap.className = 'stack-lg';

      // Anclaje fisiológico «Normal → Alterado» opcional al inicio de Transición (Bloque 3.2+)
      if ((Array.isArray(sec.physioAnchors) && sec.physioAnchors.length) || (Array.isArray(sec.anchors) && sec.anchors.length)) {
        renderPhysioAnchors(sec, wrap);
      }

      const mainCard = document.createElement('div');
      mainCard.className = 'card stack-md';

      const bridgesHtml = bridges.map((b, idx) => {
        const itemKey = itemKeys[idx];
        const isRead = session.readItems.has(itemKey);
        const tone = b.tone === 'intuition' ? 'box-intuition'
          : b.tone === 'metric' ? 'box-metric'
          : b.tone === 'active' ? 'box-active'
          : 'box-concept';
        const kTone = b.tone === 'intuition' ? 'k-intuition'
          : b.tone === 'metric' ? 'k-metric'
          : b.tone === 'active' ? 'k-active'
          : 'k-concept';
        const previewText = b.preview || b.anticipate || b.callout || '';
        return `
          <div class="${tone} rk-concept-item ${isRead ? 'is-read' : ''}" data-concept-card="${escHtml(itemKey)}">
            <div class="row-between" style="gap:8px;align-items:flex-start;margin-bottom:4px;">
              <div><div class="kicker ${kTone}" style="margin:0;">${escHtml(b.tag || `Puente ${idx + 1}`)}</div></div>
              <button type="button" class="rk-read-toggle ${isRead ? 'is-read' : ''}" data-trans-read="${escHtml(itemKey)}" aria-pressed="${isRead ? 'true' : 'false'}" title="${isRead ? 'Desmarcar' : 'Marcar como entendido'}">${isRead ? '✓ Entendido' : '○ Entendido'}</button>
            </div>
            <h3 style="margin-bottom:6px;">${renderRichText(b.title || '', glossary)}</h3>
            ${b.body ? `<p class="text-sm" style="margin:0;line-height:1.6;">${renderRichText(b.body, glossary)}</p>` : ''}
            ${b.bullets && b.bullets.length ? `<ul class="text-sm" style="margin:8px 0 0 0;padding-left:18px;">${b.bullets.map(bl => `<li style="margin-bottom:4px;">${renderRichText(bl, glossary)}</li>`).join('')}</ul>` : ''}
            ${previewText ? `<div class="rk-transition-preview"><strong>🔭 Para lo que viene:</strong> ${renderRichText(previewText, glossary)}</div>` : ''}
          </div>
        `;
      }).join('');

      const readPillHtml = bridges.length > 0
        ? `<span class="pill ${readCount === bridges.length ? 'pill-intuition' : 'pill-neutral'}" data-trans-pill>Entendidos: ${readCount}/${bridges.length}</span>`
        : '';

      const transTipParts = [];
      if (sec.intro) transTipParts.push(sec.intro);
      if (hasGlossary) transTipParts.push('Toca cualquier palabra subrayada en violeta para abrir su ficha rápida en el **Glosario al toque** sin perder el hilo.');
      mainCard.innerHTML = `
        <div class="row-between" style="gap:8px;align-items:center;">
          <div class="rk-title-row">
            <h2>${renderRichText(sec.title || 'Puente guiado al vocabulario del módulo', glossary)}</h2>
            ${renderInfoTipBtn(transTipParts.join('\n'), 'Guía de transición')}
          </div>
          ${readPillHtml}
        </div>
        <div class="stack-md">${bridgesHtml}</div>
      `;

      mainCard.querySelectorAll('[data-trans-read]').forEach(btn => {
        btn.onclick = () => {
          userInteractedLocally = true;
          const rk = btn.dataset.transRead;
          const nowRead = !session.readItems.has(rk);
          if (nowRead) session.readItems.add(rk);
          else session.readItems.delete(rk);

          btn.classList.toggle('is-read', nowRead);
          btn.setAttribute('aria-pressed', nowRead ? 'true' : 'false');
          btn.textContent = nowRead ? '✓ Entendido' : '○ Entendido';
          btn.title = nowRead ? 'Desmarcar' : 'Marcar como entendido';

          const itemCard = btn.closest('.rk-concept-item');
          if (itemCard) {
            itemCard.classList.toggle('is-read', nowRead);
            if (nowRead) {
              itemCard.classList.add('just-read');
              itemCard.addEventListener('pointerleave', () => {
                itemCard.classList.remove('just-read');
              }, { once: true });
            } else {
              itemCard.classList.remove('just-read');
            }
          }
          if (nowRead) btn.blur();

          const pill = mainCard.querySelector('[data-trans-pill]');
          if (pill) {
            const cnt = itemKeys.filter(k => session.readItems.has(k)).length;
            pill.textContent = `Entendidos: ${cnt}/${bridges.length}`;
            pill.className = `pill ${cnt === bridges.length ? 'pill-intuition' : 'pill-neutral'}`;
          }

          persistProgress();
          updateStepperProgressDOM();
        };
      });

      wrap.appendChild(mainCard);

      if (qs.length) {
        const checkCard = document.createElement('div');
        checkCard.className = 'card stack-md';
        checkCard.innerHTML = `
          <div class="row-between">
            <h3>${escHtml(sec.quickCheckTitle || 'Micro-check de transición: comprueba que conectaste los términos')}</h3>
            <span class="pill pill-active">${qs.length} ${qs.length === 1 ? 'pregunta' : 'preguntas'}</span>
          </div>
          <div id="rk-trans-qs" class="stack-md"></div>
          <div id="rk-trans-actions" class="row-between" aria-live="polite"></div>
        `;
        wrap.appendChild(checkCard);

        const qList = checkCard.querySelector('#rk-trans-qs');
        qs.forEach((q, idx) => {
          const picked = ts.answers[idx];
          const qDiv = document.createElement('div');
          qDiv.className = 'card-sm';
          qDiv.style.border = '1px solid var(--border)';
          qDiv.style.background = 'var(--bg-paper)';
          qDiv.innerHTML = `
            <div style="font-weight:750;font-size:14px;margin-bottom:10px;">${idx + 1}. ${renderRichText(q.q, glossary)}</div>
            <div class="stack-sm">
              ${q.shuffledOptions.map((opt, sIdx) => {
                let cls = 'option-btn';
                if (ts.submitted) {
                  if (opt.isCorrect) cls += ' is-correct';
                  else if (picked === sIdx) cls += ' is-wrong';
                } else if (picked === sIdx) {
                  cls += ' selected';
                }
                return `<button type="button" class="${cls}" data-trq="${idx}" data-tro="${sIdx}" ${ts.submitted ? 'disabled' : ''}>
                  <span class="opt-letter">${String.fromCharCode(65 + sIdx)}</span>
                  <span>${renderRichText(opt.text, glossary)}</span>
                </button>`;
              }).join('')}
            </div>
            ${ts.submitted && q.exp ? `<div class="text-xs" style="margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--bg-card);border:1px solid var(--border);"><strong>Explicación:</strong> ${renderRichText(q.exp, glossary)}</div>` : ''}
          `;
          qList.appendChild(qDiv);
        });

        const act = checkCard.querySelector('#rk-trans-actions');
        if (!ts.submitted) {
          const answeredCount = Object.keys(ts.answers).length;
          act.innerHTML = `
            <span class="text-xs muted">Respondidas: ${answeredCount}/${qs.length}</span>
            <button type="button" class="btn btn-success" id="rk-trans-check" ${answeredCount < qs.length ? 'disabled' : ''}>Verificar transición</button>
          `;
        } else {
          const hits = qs.filter((q, idx) => {
            const chosen = q.shuffledOptions[ts.answers[idx]];
            return chosen && chosen.isCorrect;
          }).length;
          act.innerHTML = `
            <span class="pill ${hits === qs.length ? 'pill-intuition' : 'pill-metric'}">Micro-check: ${hits}/${qs.length}</span>
            <div class="row">
              <button type="button" class="btn btn-sm" id="rk-trans-retry">Reintentar</button>
              <button type="button" class="btn btn-primary btn-sm" id="rk-trans-next">Ir al Subtema 1 →</button>
            </div>
          `;
        }

        checkCard.querySelectorAll('[data-trq]').forEach(btn => {
          btn.onclick = () => {
            userInteractedLocally = true;
            ts.answers[Number(btn.dataset.trq)] = Number(btn.dataset.tro);
            persistProgress();
            renderApp();
          };
        });
        const chkBtn = checkCard.querySelector('#rk-trans-check');
        if (chkBtn) {
          chkBtn.onclick = () => {
            userInteractedLocally = true;
            ts.submitted = true;
            persistProgress();
            renderApp();
          };
        }
        const retBtn = checkCard.querySelector('#rk-trans-retry');
        if (retBtn) {
          retBtn.onclick = () => {
            userInteractedLocally = true;
            prepareTransitionCheck(key, rawQs);
            persistProgress();
            renderApp();
          };
        }
        const nxtBtn = checkCard.querySelector('#rk-trans-next');
        if (nxtBtn) {
          nxtBtn.onclick = () => {
            goToTab(Math.min(tabs.length - 1, session.activeTab + 1));
          };
        }
      }

      container.appendChild(wrap);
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
          ${a.analogy ? `<div class="text-sm" style="background:var(--bg-card);border:1px solid var(--c-intuition-bd);border-radius:10px;padding:10px 12px;"><strong>Analogía concreta:</strong> ${renderRichText(a.analogy, glossary)}</div>` : ''}
        </div>
      `).join('');

      card.innerHTML = `
        <div class="card stack-md">
          <div class="rk-title-row">
            <h2>${escHtml(sec.title || 'Antes de los tecnicismos: el mapa mental')}</h2>
            ${renderInfoTipBtn(sec.intro, 'Guía de Capa 0')}
          </div>
          <div class="stack-md">${analogiesHtml}</div>
        </div>
      `;

      // Filtro de comprensión rápida (3 preguntas relámpago con aleatorización Fisher-Yates)
      if (qs.length) {
        const filterBox = document.createElement('div');
        filterBox.className = 'card stack-md';
        filterBox.innerHTML = `
          <div class="row-between">
            <h3>Filtro rápido: comprueba en 1 minuto si la base quedó clara</h3>
            <span class="pill pill-active">${qs.length} preguntas relámpago</span>
          </div>
          <div id="rk-capa0-qs" class="stack-md"></div>
          <div id="rk-capa0-actions" class="row-between" aria-live="polite"></div>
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
            ${session.capa0Submitted ? `<div class="text-xs" style="margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--bg-card);border:1px solid var(--border);"><strong>Explicación:</strong> ${renderRichText(q.exp, glossary)}</div>` : ''}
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
            goToTab(Math.min(tabs.length - 1, session.activeTab + 1));
          };
        }
      }

      container.appendChild(card);
    }

    function renderConcepts(sec, container) {
      const card = document.createElement('div');
      card.className = 'card stack-md';
      const items = sec.items || [];
      const keyBase = sec._key || sec.id || 'con';
      const itemKeys = items.map((_, itIdx) => `${keyBase}_${itIdx}`);
      const readCount = itemKeys.filter(k => session.readItems.has(k)).length;

      let itemsHtml = items.map((it, itIdx) => {
        const tone = it.tone === 'metric' ? 'box-metric' : it.tone === 'intuition' ? 'box-intuition' : it.tone === 'trap' ? 'box-trap' : 'box-concept';
        const kTone = it.tone === 'metric' ? 'k-metric' : it.tone === 'intuition' ? 'k-intuition' : it.tone === 'trap' ? 'k-trap' : 'k-concept';
        const itemKey = itemKeys[itIdx];
        const isRead = session.readItems.has(itemKey);
        return `
          <div class="${tone} rk-concept-item ${isRead ? 'is-read' : ''}" data-concept-card="${escHtml(itemKey)}">
            <div class="row-between" style="gap:8px;align-items:flex-start;margin-bottom:4px;">
              <div>${it.tag ? `<div class="kicker ${kTone}" style="margin:0;">${escHtml(it.tag)}</div>` : ''}</div>
              <button type="button" class="rk-read-toggle ${isRead ? 'is-read' : ''}" data-read-key="${escHtml(itemKey)}" aria-pressed="${isRead ? 'true' : 'false'}" title="${isRead ? 'Desmarcar lectura' : 'Marcar esta tarjeta como leída'}">${isRead ? '✓ Leído' : '○ Leído'}</button>
            </div>
            <h3 style="margin-bottom:6px;">${renderRichText(it.title, glossary)}</h3>
            ${it.body ? `<p class="text-sm" style="margin:0;">${renderRichText(it.body, glossary)}</p>` : ''}
            ${it.bullets && it.bullets.length ? `<ul class="text-sm" style="margin:8px 0 0 0;padding-left:18px;">${it.bullets.map(b => `<li style="margin-bottom:4px;">${renderRichText(b, glossary)}</li>`).join('')}</ul>` : ''}
          </div>
        `;
      }).join('');

      let metricsHtml = '';
      if (sec.metrics && sec.metrics.length) {
        const mGridCls = (sec.metrics.length === 2 || sec.metrics.length === 4) ? 'grid-2' : 'grid-3';
        metricsHtml = `
          <div class="rk-metrics-section">
            <div class="rk-metrics-heading">
              <span class="kicker k-metric" style="margin:0;">Síntesis numérica del subtema</span>
              <span class="text-xs muted">Repasa estas cifras después de leer las tarjetas</span>
            </div>
            <div class="${mGridCls}">
              ${sec.metrics.map(m => {
                const linesHtml = Array.isArray(m.lines) && m.lines.length
                  ? `<div class="rk-metric-lines">${m.lines.map(ln => `<div class="rk-metric-line">${renderRichText(ln, glossary)}</div>`).join('')}</div>`
                  : '';
                const valHtml = m.value
                  ? `<div class="rk-metric-val">${renderRichText(m.value, glossary)}</div>`
                  : '';
                const unitReadClean = cleanOptional(m.unitRead);
                const noteClean = cleanOptional(m.note);
                const unitReadHtml = unitReadClean
                  ? `<div class="rk-metric-unit-read">${renderRichText(unitReadClean, glossary)}</div>`
                  : '';
                const noteHtml = noteClean
                  ? `<div class="text-xs muted">${renderRichText(noteClean, glossary)}</div>`
                  : '';
                return `
                  <div class="box-metric rk-metric-card">
                    <div class="rk-metric-label">${renderRichText(m.label || '', glossary)}</div>
                    ${valHtml}
                    ${linesHtml}
                    ${unitReadHtml}
                    ${noteHtml}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }

      const readPillHtml = items.length > 1
        ? `<span class="pill ${readCount === items.length ? 'pill-intuition' : 'pill-neutral'}" data-read-pill>Leídos: ${readCount}/${items.length}</span>`
        : '';

      const conTipParts = [];
      if (sec.intro) conTipParts.push(sec.intro);
      if (hasGlossary && /puente/i.test(String(sec.kicker || ''))) {
        conTipParts.push('Toca cualquier palabra subrayada en violeta para abrir el **Glosario al toque** y marcar **★ Me cuesta** si quieres repasarla después.');
      }
      card.innerHTML = `
        <div class="row-between" style="gap:8px;align-items:center;">
          <div class="rk-title-row">
            <h2>${renderRichText(sec.title, glossary)}</h2>
            ${renderInfoTipBtn(conTipParts.join('\n'), 'Guía del subtema')}
          </div>
          ${readPillHtml}
        </div>
        <div class="${sec.columns === 2 ? 'grid-2' : 'stack-md'}">${itemsHtml}</div>
        ${metricsHtml}
      `;

      // Actualización DOM directa (sin renderApp) para preservar scroll y no reiniciar widgets SVG del mismo paso
      card.querySelectorAll('[data-read-key]').forEach(btn => {
        btn.onclick = () => {
          userInteractedLocally = true;
          const rk = btn.dataset.readKey;
          const nowRead = !session.readItems.has(rk);
          if (nowRead) session.readItems.add(rk);
          else session.readItems.delete(rk);

          btn.classList.toggle('is-read', nowRead);
          btn.setAttribute('aria-pressed', nowRead ? 'true' : 'false');
          btn.textContent = nowRead ? '✓ Leído' : '○ Leído';
          btn.title = nowRead ? 'Desmarcar lectura' : 'Marcar esta tarjeta como leída';

          const itemCard = btn.closest('.rk-concept-item');
          if (itemCard) {
            itemCard.classList.toggle('is-read', nowRead);
            if (nowRead) {
              itemCard.classList.add('just-read');
              itemCard.addEventListener('pointerleave', () => {
                itemCard.classList.remove('just-read');
              }, { once: true });
            } else {
              itemCard.classList.remove('just-read');
            }
          }
          if (nowRead) btn.blur();

          const pill = card.querySelector('[data-read-pill]');
          if (pill) {
            const cnt = itemKeys.filter(k => session.readItems.has(k)).length;
            pill.textContent = `Leídos: ${cnt}/${items.length}`;
            pill.className = `pill ${cnt === items.length ? 'pill-intuition' : 'pill-neutral'}`;
          }

          persistProgress();
          updateStepperProgressDOM();
        };
      });

      container.appendChild(card);
    }

    function renderCustomWidget(sec, container) {
      const rawKicker = String(sec.kicker || '').trim();
      const rawTitle = String(sec.title || '').trim();
      const kickerTail = rawKicker.includes('•') ? rawKicker.split('•').slice(1).join('•').trim() : '';
      const isActionTitle = /^(?:interpreta|simula|explora|visualiza|prueba|observa|compara|practica|calcula)\b/i.test(rawTitle);
      const useKickerTailAsHeading = Boolean(
        kickerTail &&
        kickerTail.length >= 10 &&
        !/^\d+\s/.test(kickerTail) &&
        isActionTitle
      );
      const mainHeading = useKickerTailAsHeading ? kickerTail : (rawTitle || kickerTail || 'Recurso interactivo');
      const tipParts = [];
      if (useKickerTailAsHeading && rawTitle) tipParts.push(rawTitle);
      else if (!useKickerTailAsHeading && kickerTail && !rawTitle.toLowerCase().includes(kickerTail.toLowerCase())) tipParts.push(`**Contenido:** ${kickerTail}`);
      if (sec.intro) tipParts.push(sec.intro);

      const card = document.createElement('div');
      card.className = 'card stack-md';
      card.innerHTML = `
        <div class="rk-title-row">
          <h2>${escHtml(mainHeading)}</h2>
          ${renderInfoTipBtn(tipParts.join('\n'), 'Guía del recurso interactivo')}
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
          <div class="rk-title-row">
            <h3>${escHtml(sec.title)}</h3>
            ${renderInfoTipBtn('Toca un paso y luego toca la posición destino para moverlo directo, arrastra desde **☰** o ajusta con ↑ ↓.', 'Cómo ordenar la secuencia')}
          </div>
          <span class="pill pill-active">${gs.items.length} pasos</span>
        </div>
        ${gs.selectedIdx !== null ? `<div class="seq-banner" aria-live="polite">Paso #${gs.selectedIdx + 1} seleccionado — Toca la posición donde deseas colocarlo (o tócalo de nuevo para cancelar).</div>` : ''}
        <div class="stack-sm" id="seq-list"></div>
        <div class="row-between" id="seq-footer" aria-live="polite"></div>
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
        const curHits = gs.items.filter((it, idx) => it.correctIdx === idx).length;
        if (gs.firstCheckHits == null) {
          gs.firstCheckHits = curHits;
          gs.firstCheckTotal = gs.items.length;
        }
        gs.checks = (gs.checks || 0) + 1;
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
          flashErr: null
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
          <div class="rk-title-row">
            <h3>${escHtml(sec.title)}</h3>
            ${renderInfoTipBtn('Toca un elemento de cualquiera de las dos columnas y luego su pareja correspondiente en la opuesta.', 'Cómo emparejar')}
          </div>
          <span class="pill ${done ? 'pill-intuition' : 'pill-active'}">${gs.paired.length}/${total} parejas • ${gs.errors} errores</span>
        </div>
        <div class="grid-2">
          <div class="stack-sm" id="m-left"></div>
          <div class="stack-sm" id="m-right"></div>
        </div>
        <div class="row-between">
          <span class="text-xs ${done ? 'k-intuition' : 'muted'}" style="font-weight:${done ? 750 : 400};" aria-live="polite">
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
          <div class="rk-title-row">
            <h3>${escHtml(sec.title)}</h3>
            ${renderInfoTipBtn('Indica si cada afirmación es **Verdadera** o **Falsa** para detectar trampas frecuentes antes del examen.', 'Cómo jugar V/F')}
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
          ${hasAns ? `<div class="text-xs" aria-live="polite" style="margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--bg-card);border:1px solid var(--border);">${renderRichText(it.exp, glossary)}</div>` : ''}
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
      const key = sec._key || sec.id || 'traps';
      const items = sec.items || [];
      const card = document.createElement('div');
      card.className = 'card stack-md';

      function paintTrapsCard() {
        const mode = session.trapsMode[key] === 'challenge' ? 'challenge' : 'anchor';
        const isChallenge = mode === 'challenge';
        const subtitle = isChallenge
          ? 'Lee cada distractor en tono neutro, detecta mentalmente dónde falla y pulsa «Ver regla real» para comprobar.'
          : 'Fija primero la regla real sin ruido visual; abre el distractor solo si quieres ver cómo suelen redactar la trampa.';

        const itemsHtml = items.map((t, i) => {
          const revKey = `${key}_${mode}_${i}`;
          const revealed = Boolean(session.trapsRevealed[revKey]);

          if (isChallenge) {
            return `
              <div class="rk-trap-card is-challenge ${revealed ? 'is-revealed' : ''}">
                <div class="row-between" style="gap:8px;align-items:center;">
                  <div class="row" style="gap:6px;align-items:center;">
                    <span class="pill ${revealed ? 'pill-intuition' : 'pill-metric'}">Reto #${i + 1}</span>
                    <span class="text-xs muted">¿Por qué falla esta afirmación?</span>
                  </div>
                  <button type="button" class="rk-trap-toggle" data-trap-rev="${escHtml(revKey)}" aria-expanded="${revealed ? 'true' : 'false'}">
                    ${revealed ? '− Ocultar regla' : '✓ Ver regla real'}
                  </button>
                </div>
                <div class="rk-trap-challenge-stem">«${renderRichText(t.myth, glossary)}»</div>
                ${revealed ? `
                  <div class="rk-trap-answer-box" aria-live="polite">
                    <strong style="color:var(--c-intuition-dark);">✓ Regla real:</strong> ${renderRichText(t.reality, glossary)}
                  </div>
                ` : ''}
              </div>
            `;
          }

          return `
            <div class="rk-trap-card">
              <div class="row-between" style="gap:8px;align-items:center;">
                <span class="pill pill-intuition">Regla #${i + 1}</span>
                <button type="button" class="rk-trap-toggle" data-trap-rev="${escHtml(revKey)}" aria-expanded="${revealed ? 'true' : 'false'}">
                  ${revealed ? '▴ Ocultar distractor' : '▾ Ver distractor de examen'}
                </button>
              </div>
              <div class="rk-trap-reality">
                <strong style="color:var(--c-intuition-dark);">✓</strong> ${renderRichText(t.reality, glossary)}
              </div>
              ${revealed ? `
                <div class="rk-trap-myth-drawer" aria-live="polite">
                  <strong style="color:var(--text);">Distractor típico (evitar):</strong> «${renderRichText(t.myth, glossary)}»
                </div>
              ` : ''}
            </div>
          `;
        }).join('');

        card.innerHTML = `
          <div class="row-between" style="gap:10px;align-items:center;">
            <div class="rk-title-row">
              <h2>${escHtml(sec.title || 'Reglas clave y distractores frecuentes')}</h2>
              ${renderInfoTipBtn(subtitle, 'Cómo usar este bloque')}
            </div>
            <div class="row" style="gap:6px;flex-shrink:0;">
              <button type="button" class="btn btn-sm ${!isChallenge ? 'btn-success' : ''}" data-trap-mode="anchor" aria-pressed="${!isChallenge ? 'true' : 'false'}">✓ Verdad ancla</button>
              <button type="button" class="btn btn-sm ${isChallenge ? 'btn-active' : ''}" data-trap-mode="challenge" aria-pressed="${isChallenge ? 'true' : 'false'}">🧠 Modo reto</button>
            </div>
          </div>
          <div class="stack-sm">${itemsHtml}</div>
        `;

        card.querySelectorAll('[data-trap-mode]').forEach(btn => {
          btn.onclick = () => {
            userInteractedLocally = true;
            session.trapsMode[key] = btn.dataset.trapMode;
            paintTrapsCard();
          };
        });
        card.querySelectorAll('[data-trap-rev]').forEach(btn => {
          btn.onclick = () => {
            userInteractedLocally = true;
            const rk = btn.dataset.trapRev;
            session.trapsRevealed[rk] = !session.trapsRevealed[rk];
            paintTrapsCard();
          };
        });
      }

      paintTrapsCard();
      container.appendChild(card);
    }

    // ---- EXAMEN NIVEL B (VISTA 1 A 1 EN PRÁCTICA + COMPROBACIÓN INMEDIATA + MODO EXAMEN + FISHER-YATES) ----
    function renderExam(container) {
      const qs = session.examOrder;
      const answeredCount = Object.keys(session.examAnswers).length;
      const hasCheckedQs = Object.keys(session.examCheckedQs).length > 0;
      const locked = isExamLocked();
      const isSingleView = Boolean(session.examMode === 'practica' && session.examView === 'single' && !session.examSubmitted && qs.length > 0);
      if (qs.length > 0) {
        session.examCurrentIdx = Math.max(0, Math.min(qs.length - 1, session.examCurrentIdx));
      }

      const idkCount = session.examResult ? (session.examResult.idkCount || 0) : 0;
      const wrongCount = session.examResult ? Math.max(0, (session.examResult.total - session.examResult.hits) - idkCount) : 0;

      const card = document.createElement('div');
      card.className = 'card stack-md';

      const viewSwitchHtml = (session.examMode === 'practica' && !session.examSubmitted && qs.length > 1)
        ? `<div class="row" style="gap:4px;">
             <button type="button" class="btn btn-sm ${session.examView === 'single' ? 'btn-dark' : ''}" id="exam-view-single" aria-pressed="${session.examView === 'single' ? 'true' : 'false'}">1 a 1</button>
             <button type="button" class="btn btn-sm ${session.examView === 'list' ? 'btn-dark' : ''}" id="exam-view-list" aria-pressed="${session.examView === 'list' ? 'true' : 'false'}">Lista (${qs.length})</button>
           </div>`
        : '';

      const examModeDisabled = session.examSubmitted || hasCheckedQs;
      const examModeTitle = hasCheckedQs && !session.examSubmitted
        ? 'Ya comprobaste o revelaste preguntas en Modo Práctica; inicia un nuevo intento para usar Modo Examen'
        : 'Sin pistas, sin glosario y vista completa tipo examen oficial';

      const reviewFilterHtml = (session.examSubmitted && (wrongCount > 0 || idkCount > 0))
        ? `<div class="row" style="gap:6px;flex-wrap:wrap;">
             <button type="button" class="btn btn-sm ${session.examReviewFilter === 'all' ? 'btn-dark' : ''}" id="exam-rev-all">Ver todas (${qs.length})</button>
             ${wrongCount > 0 ? `<button type="button" class="btn btn-sm ${session.examReviewFilter === 'missed' ? 'btn-danger' : ''}" id="exam-rev-missed">Solo falladas (${wrongCount})</button>` : ''}
             ${idkCount > 0 ? `<button type="button" class="btn btn-sm rk-idk-btn ${session.examReviewFilter === 'idk' ? 'is-active' : ''}" id="exam-rev-idk">Solo "No lo sé" (${idkCount})</button>` : ''}
           </div>`
        : '';

      const navDotsHtml = isSingleView
        ? `<div class="rk-exam-nav" aria-label="Navegador de preguntas">
             ${qs.map((q, i) => {
               const ans = session.examAnswers[i];
               const isIdk = ans === 'idk';
               const hasAns = ans !== undefined;
               const isChk = Boolean(session.examCheckedQs[i]);
               let dotCls = 'rk-exam-dot';
               if (isIdk) {
                 dotCls += ' is-idk';
               } else if (isChk) {
                 const chosen = (typeof ans === 'number') ? q.shuffledOptions[ans] : null;
                 dotCls += (chosen && chosen.isCorrect) ? ' is-ok' : ' is-bad';
               } else if (hasAns) {
                 dotCls += ' is-answered';
               }
               if (i === session.examCurrentIdx) dotCls += ' is-current';
               return `<button type="button" class="${dotCls}" data-exam-jump="${i}" ${i === session.examCurrentIdx ? 'aria-current="step"' : ''} title="Ir a pregunta ${i + 1}${isIdk ? ' (No lo sé)' : ''}">${i + 1}</button>`;
             }).join('')}
           </div>`
        : '';

      card.innerHTML = `
        <div class="row-between" style="gap:10px;align-items:center;">
          <div class="rk-title-row">
            <h2>Examen del Módulo (${qs.length} preguntas)</h2>
            ${renderInfoTipBtn('Evaluación Nivel B con aleatorización en vivo (Fisher-Yates). Usa **? No lo sé** cuando dudes para registrarlo aparte sin adivinar.', 'Información del examen')}
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end;">
            <button type="button" class="btn btn-sm ${session.examMode === 'practica' ? 'btn-active' : ''}" id="mode-practica" ${session.examSubmitted ? 'disabled' : ''}>Modo Práctica (con pista)</button>
            <button type="button" class="btn btn-sm ${session.examMode === 'examen' ? 'btn-dark' : ''}" id="mode-examen" ${examModeDisabled ? 'disabled' : ''} title="${escHtml(examModeTitle)}">Modo Examen (sin ayudas)</button>
            ${viewSwitchHtml}
          </div>
        </div>
        ${locked ? `<div class="text-xs muted" style="padding:8px 12px;border-radius:10px;background:var(--bg-paper);border:1px solid var(--border);">🔒 <strong>Modo Examen activo:</strong> el botón superior 📖 Glosario, el glosario al toque y la pestaña de Glosario permanecen bloqueados hasta corregir el intento.</div>` : ''}
        ${session.examResult ? `
          <div class="${session.examResult.pct >= 80 ? 'box-intuition' : 'box-metric'} stack-sm" aria-live="polite">
            <div class="row-between" style="gap:10px;">
              <div>
                <div class="kicker ${session.examResult.pct >= 80 ? 'k-intuition' : 'k-metric'}">${session.examResult.pct >= 80 ? '¡Módulo dominado!' : 'En consolidación'}</div>
                <div class="row" style="gap:8px;align-items:center;">
                  <span style="font-size:1.25rem;font-weight:900;">Nota: ${session.examResult.hits}/${session.examResult.total} (${session.examResult.pct}%)</span>
                  ${idkCount > 0 ? `<span class="pill pill-metric">? No lo sé: ${idkCount}</span>` : ''}
                  ${wrongCount > 0 ? `<span class="pill pill-trap">✕ Falladas: ${wrongCount}</span>` : ''}
                </div>
                <div class="text-xs muted">Tus tarjetas clave quedaron programadas en "Repaso de Hoy (SRS)"; los fallos y preguntas "No lo sé" pasaron al Banco de Errores.</div>
              </div>
              <button type="button" class="btn btn-dark" id="exam-retry">Nuevo intento (re-mezclar)</button>
            </div>
            ${reviewFilterHtml}
          </div>
        ` : ''}
        ${navDotsHtml}
        <div id="exam-qs" class="stack-md"></div>
        ${!session.examSubmitted ? (isSingleView ? `
          <div class="row-between" style="padding-top:10px;border-top:1px solid var(--border);gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" id="exam-prev-q" ${session.examCurrentIdx === 0 ? 'disabled' : ''}>← Anterior</button>
            <span class="text-xs muted">Pregunta <strong>${session.examCurrentIdx + 1}</strong> de ${qs.length} • Respondidas: <strong>${answeredCount}/${qs.length}</strong></span>
            <div class="row" style="gap:6px;">
              ${session.examCurrentIdx < qs.length - 1 ? `<button type="button" class="btn btn-sm ${answeredCount === qs.length ? '' : 'btn-active'}" id="exam-next-q">Siguiente pregunta →</button>` : ''}
              ${(answeredCount === qs.length || session.examCurrentIdx === qs.length - 1) ? `<button type="button" class="btn btn-primary" id="exam-submit" ${answeredCount < qs.length ? 'disabled' : ''}>Finalizar y corregir</button>` : ''}
            </div>
          </div>
          <div class="text-xs muted" style="text-align:center;">Atajos PC (1 a 1): <code>1–4</code> elegir • <code>0</code> No lo sé • <code>Enter</code> comprobar / avanzar • <code>←</code> / <code>→</code> navegar</div>
        ` : `
          <div class="row-between" style="padding-top:10px;border-top:1px solid var(--border);">
            <span class="text-sm muted">Respondidas: <strong>${answeredCount}/${qs.length}</strong></span>
            <button type="button" class="btn btn-primary" id="exam-submit" ${answeredCount < qs.length ? 'disabled' : ''}>Finalizar y corregir</button>
          </div>
        `) : ''}
      `;

      const listEl = card.querySelector('#exam-qs');
      let indicesToRender = qs.map((_, idx) => idx);
      if (isSingleView) {
        indicesToRender = [session.examCurrentIdx];
      } else if (session.examSubmitted && session.examReviewFilter === 'missed') {
        indicesToRender = indicesToRender.filter(idx => {
          const ans = session.examAnswers[idx];
          if (ans === 'idk') return false;
          const chosen = (typeof ans === 'number') ? qs[idx].shuffledOptions[ans] : null;
          return !(chosen && chosen.isCorrect);
        });
      } else if (session.examSubmitted && session.examReviewFilter === 'idk') {
        indicesToRender = indicesToRender.filter(idx => session.examAnswers[idx] === 'idk');
      }

      indicesToRender.forEach(qIdx => {
        const q = qs[qIdx];
        const pickedIdx = session.examAnswers[qIdx];
        const isIdk = pickedIdx === 'idk';
        const showHint = session.examHints[qIdx];
        const isQChecked = Boolean(session.examCheckedQs[qIdx]);
        const revealQ = session.examSubmitted || (session.examMode === 'practica' && isQChecked);
        const chosenOpt = (typeof pickedIdx === 'number') ? q.shuffledOptions[pickedIdx] : null;
        const isQCorrect = Boolean(chosenOpt && chosenOpt.isCorrect);

        const statusBadgeHtml = revealQ
          ? `<span class="pill ${isQCorrect ? 'pill-intuition' : isIdk ? 'pill-metric' : 'pill-trap'}">${isQCorrect ? '✓ Correcta' : isIdk ? '? No lo sé' : '✕ Incorrecta'}</span>`
          : (isIdk ? `<span class="pill pill-metric">? Marcada "No lo sé"</span>` : '');

        const qBox = document.createElement('div');
        qBox.className = 'card-sm';
        qBox.style.border = `1.5px solid ${isIdk ? 'var(--c-metric)' : 'var(--border)'}`;
        qBox.style.background = 'var(--bg-paper)';
        qBox.innerHTML = `
          <div class="row-between" style="margin-bottom:8px;gap:8px;">
            <div class="row" style="gap:6px;align-items:center;">
              <span class="pill pill-concept">Pregunta ${qIdx + 1}</span>
              ${statusBadgeHtml}
            </div>
            ${session.examMode === 'practica' && q.hint && !revealQ ? `<button type="button" class="btn btn-sm" data-hint="${qIdx}">${showHint ? 'Ocultar pista' : '💡 Ver pista'}</button>` : ''}
          </div>
          <div style="font-weight:750;font-size:14.5px;margin-bottom:10px;">${renderRichText(q.q, glossary)}</div>
          ${showHint && !revealQ ? `<div class="box-intuition text-xs" style="margin-bottom:10px;padding:10px 12px;"><strong>Pista conceptual:</strong> ${renderRichText(q.hint, glossary)}</div>` : ''}
          <div class="stack-sm">
            ${q.shuffledOptions.map((opt, sIdx) => {
              let cls = 'option-btn';
              if (revealQ) {
                if (opt.isCorrect) cls += ' is-correct';
                else if (pickedIdx === sIdx) cls += ' is-wrong';
              } else if (pickedIdx === sIdx) {
                cls += ' selected';
              }
              return `<button type="button" class="${cls}" data-eq="${qIdx}" data-eo="${sIdx}" ${revealQ ? 'disabled' : ''}>
                <span class="opt-letter">${String.fromCharCode(65 + sIdx)}</span>
                <span>${renderRichText(opt.text, glossary)}</span>
              </button>`;
            }).join('')}
          </div>
          ${session.examMode === 'practica' && !session.examSubmitted && !isQChecked ? `
            <div class="row-between" style="margin-top:10px;gap:8px;flex-wrap:wrap;">
              <span class="text-xs muted">${typeof pickedIdx === 'number' ? 'Opción elegida. Puedes comprobar ahora o seguir.' : 'Elige una alternativa o pulsa "? No lo sé" para no adivinar.'}</span>
              <div class="row" style="gap:6px;">
                <button type="button" class="btn btn-sm rk-idk-btn" data-idk-q="${qIdx}" title="Sin adivinar: revela el fundamento y la registra aparte como No lo sé">? No lo sé</button>
                <button type="button" class="btn btn-sm btn-success" ${isSingleView ? 'id="exam-check-one"' : ''} data-check-q="${qIdx}" ${typeof pickedIdx !== 'number' ? 'disabled' : ''}>✓ Comprobar esta pregunta</button>
              </div>
            </div>
          ` : ''}
          ${session.examMode === 'examen' && !session.examSubmitted ? `
            <div class="row-between" style="margin-top:10px;gap:8px;flex-wrap:wrap;">
              <span class="text-xs muted">${isIdk ? 'Marcada como "No lo sé" (sin revelar respuesta hasta finalizar).' : typeof pickedIdx === 'number' ? 'Alternativa seleccionada.' : 'Sin responder todavía.'}</span>
              <button type="button" class="btn btn-sm rk-idk-btn ${isIdk ? 'is-active' : ''}" data-idk-q="${qIdx}" title="Marcar sin adivinar (no suma puntaje y se reporta aparte)">${isIdk ? '✓ Marcada: No lo sé' : '? No lo sé'}</button>
            </div>
          ` : ''}
          ${revealQ ? `<div class="text-xs" aria-live="polite" style="margin-top:10px;padding:10px 12px;border-radius:10px;background:var(--bg-card);border:1px solid var(--border);"><strong>Fundamento:</strong> ${renderRichText(q.exp, glossary)}</div>` : ''}
        `;
        listEl.appendChild(qBox);
      });

      // Atenuar enlaces de glosario dentro del examen si está bloqueado
      if (locked) {
        card.querySelectorAll('.gloss-term').forEach(el => el.classList.add('rk-gloss-locked'));
      }

      card.querySelector('#mode-practica').onclick = () => {
        userInteractedLocally = true;
        session.examMode = 'practica';
        persistProgress();
        renderApp();
      };
      const modeExamBtn = card.querySelector('#mode-examen');
      if (modeExamBtn) {
        modeExamBtn.onclick = () => {
          if (Object.keys(session.examCheckedQs).length > 0) return;
          userInteractedLocally = true;
          session.examMode = 'examen';
          session.examView = 'list';
          session.examHints = {};
          hidePopover();
          closeGlossaryModal();
          persistProgress();
          renderApp();
        };
      }

      const viewSingleBtn = card.querySelector('#exam-view-single');
      if (viewSingleBtn) {
        viewSingleBtn.onclick = () => {
          userInteractedLocally = true;
          session.examView = 'single';
          persistProgress();
          renderApp();
        };
      }
      const viewListBtn = card.querySelector('#exam-view-list');
      if (viewListBtn) {
        viewListBtn.onclick = () => {
          userInteractedLocally = true;
          session.examView = 'list';
          persistProgress();
          renderApp();
        };
      }

      card.querySelectorAll('[data-exam-jump]').forEach(btn => {
        btn.onclick = () => {
          session.examCurrentIdx = Number(btn.dataset.examJump);
          hidePopover();
          renderApp();
        };
      });
      const prevQBtn = card.querySelector('#exam-prev-q');
      if (prevQBtn) {
        prevQBtn.onclick = () => {
          if (session.examCurrentIdx > 0) {
            session.examCurrentIdx--;
            hidePopover();
            renderApp();
          }
        };
      }
      const nextQBtn = card.querySelector('#exam-next-q');
      if (nextQBtn) {
        nextQBtn.onclick = () => {
          if (session.examCurrentIdx < qs.length - 1) {
            session.examCurrentIdx++;
            hidePopover();
            renderApp();
          }
        };
      }

      const revAllBtn = card.querySelector('#exam-rev-all');
      if (revAllBtn) {
        revAllBtn.onclick = () => {
          session.examReviewFilter = 'all';
          renderApp();
        };
      }
      const revMissedBtn = card.querySelector('#exam-rev-missed');
      if (revMissedBtn) {
        revMissedBtn.onclick = () => {
          session.examReviewFilter = 'missed';
          renderApp();
        };
      }
      const revIdkBtn = card.querySelector('#exam-rev-idk');
      if (revIdkBtn) {
        revIdkBtn.onclick = () => {
          session.examReviewFilter = 'idk';
          renderApp();
        };
      }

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
          const qi = Number(btn.dataset.eq);
          if (session.examCheckedQs[qi]) return;
          userInteractedLocally = true;
          session.examAnswers[qi] = Number(btn.dataset.eo);
          persistProgress();
          renderApp();
        };
      });
      card.querySelectorAll('[data-check-q]').forEach(btn => {
        btn.onclick = () => {
          const qi = Number(btn.dataset.checkQ);
          if (typeof session.examAnswers[qi] !== 'number') return;
          userInteractedLocally = true;
          session.examCheckedQs[qi] = true;
          persistProgress();
          renderApp();
        };
      });
      card.querySelectorAll('[data-idk-q]').forEach(btn => {
        btn.onclick = () => {
          const qi = Number(btn.dataset.idkQ);
          if (session.examSubmitted) return;
          if (session.examMode === 'practica' && session.examCheckedQs[qi]) return;
          userInteractedLocally = true;
          if (session.examMode === 'practica') {
            session.examAnswers[qi] = 'idk';
            session.examCheckedQs[qi] = true;
          } else {
            if (session.examAnswers[qi] === 'idk') delete session.examAnswers[qi];
            else session.examAnswers[qi] = 'idk';
          }
          persistProgress();
          renderApp();
        };
      });

      const subBtn = card.querySelector('#exam-submit');
      if (subBtn) {
        subBtn.onclick = () => {
          userInteractedLocally = true;
          let hits = 0;
          let resIdkCount = 0;
          const missedStems = [];
          const idkStems = [];
          session.examSubmitted = true;
          session.examReviewFilter = 'all';

          persistProgress((rec, st) => {
            qs.forEach((q, qIdx) => {
              const rawAns = session.examAnswers[qIdx];
              const isIdk = rawAns === 'idk';
              const chosen = (typeof rawAns === 'number') ? q.shuffledOptions[rawAns] : null;
              const qKey = `${lesson.id}_q${q.origIdx}`;
              const cleanQ = stripRichTokens(q.q, glossary);
              const shortQ = cleanQ.length > 95 ? `${cleanQ.slice(0, 95).trim()}...` : cleanQ;
              if (chosen && chosen.isCorrect) {
                hits++;
                if (st.wrongBank[qKey]) delete st.wrongBank[qKey];
              } else {
                if (isIdk) {
                  resIdkCount++;
                  idkStems.push(`P${q.origIdx + 1}: ${shortQ}`);
                } else {
                  missedStems.push(`P${q.origIdx + 1}: ${shortQ}`);
                }
                st.wrongBank[qKey] = {
                  id: qKey,
                  lessonId: lesson.id,
                  lessonNum: lesson.num,
                  lessonTitle: lesson.title,
                  q: cleanQ,
                  options: (q.options || []).map(o => stripRichTokens(o, glossary)),
                  correct: q.correct,
                  exp: stripRichTokens(q.exp, glossary),
                  reason: isIdk ? 'idk' : 'wrong',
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
            rec.lastIdkCount = resIdkCount;
            rec.examAttempts = (rec.examAttempts || 0) + 1;
            if (rec.draft) rec.draft.exam = null;
          });

          // Sembrar flashcards en el SRS SM-2 del Hub
          window.RK_CLOUD.seedLessonSrs(lesson, lesson.flashcards || []);

          session.examResult = {
            hits,
            total: qs.length,
            pct: Math.round((hits / qs.length) * 100),
            missedStems,
            idkStems,
            idkCount: resIdkCount
          };
          renderApp({ scrollToTop: true });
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

    // ---- CIERRE: FLASHCARDS ANKI + GLOSARIO ★ ME CUESTA ANKI + REPORTE DE FEEDBACK ----
    function renderClosure(container) {
      const fcs = lesson.flashcards || [];
      const ankiText = fcs.map(f => `${f.front.replace(/;/g, ',')};${f.back.replace(/;/g, ',')}`).join('\n');
      const totalMin = Math.max(1, Math.round(getTotalActiveSec() / 60));
      const stLesson = (window.RK_CLOUD.getState().lessons || {})[lesson.id] || {};
      if (hasGlossary && window.RK_CLOUD && typeof window.RK_CLOUD.syncGlossaryStarMetadata === 'function') {
        window.RK_CLOUD.syncGlossaryStarMetadata(lessonMeta, glossary);
      }
      const starredList = getLessonStarRecords();
      const starredAnkiText = (window.RK_CLOUD && typeof window.RK_CLOUD.formatGlossaryAnkiText === 'function')
        ? window.RK_CLOUD.formatGlossaryAnkiText(starredList)
        : '';

      const wrap = document.createElement('div');
      wrap.className = 'stack-lg';

      // Bloque 1: Flashcards Front;Back del módulo
      const fcCard = document.createElement('div');
      fcCard.className = 'card stack-md';
      fcCard.innerHTML = `
        <div class="row-between">
          <div class="rk-title-row">
            <h2>Flashcards para Anki (${fcs.length} tarjetas)</h2>
            ${renderInfoTipBtn('Formato exacto `Front;Back` listo para importar a Anki. También se programan automáticamente en **Repaso de Hoy** del Portal.', 'Formato de flashcards')}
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

      // Bloque 2: Glosario marcado ★ Me cuesta para Anki + SRS
      if (hasGlossary) {
        const glossAnkiCard = document.createElement('div');
        glossAnkiCard.className = 'card stack-md';
        const glossTabIdx = tabs.findIndex(t => t.type === 'glossary');
        glossAnkiCard.innerHTML = `
          <div class="row-between" style="gap:10px;">
            <div class="rk-title-row">
              <h2>Glosario marcado ★ Me cuesta (${starredList.length})</h2>
              ${renderInfoTipBtn('Solo los términos que marcaste con **★ Me cuesta** en esta lección (ya sincronizados en **Repaso de Hoy**).', 'Glosario marcado')}
            </div>
            <div class="row" style="gap:6px;">
              ${glossTabIdx >= 0 ? `<button type="button" class="btn btn-sm" id="btn-go-gloss-tab">Editar ★ en Glosario</button>` : ''}
              ${starredList.length ? `<button type="button" class="btn btn-active btn-sm" id="btn-copy-gloss-anki">Copiar ★ Front;Back</button>` : ''}
            </div>
          </div>
          ${starredList.length
            ? `<pre class="code-box">${escHtml(starredAnkiText)}</pre>`
            : `<div class="box-metric text-xs">No has marcado siglas ni términos con <strong>★ Me cuesta</strong> en esta lección. Puedes marcarlos desde el glosario al toque, el botón superior <strong>📖 Glosario</strong> o la pestaña <strong>Glosario y Siglas</strong>.</div>`}
        `;
        const goBtn = glossAnkiCard.querySelector('#btn-go-gloss-tab');
        if (goBtn) goBtn.onclick = () => goToTab(glossTabIdx);
        const copyGlossBtn = glossAnkiCard.querySelector('#btn-copy-gloss-anki');
        if (copyGlossBtn) {
          copyGlossBtn.onclick = (e) => {
            navigator.clipboard.writeText(starredAnkiText).then(() => {
              e.target.textContent = '✓ ¡Copiado!';
              setTimeout(() => e.target.textContent = 'Copiar ★ Front;Back', 1800);
            });
          };
        }
        wrap.appendChild(glossAnkiCard);
      }

      // Bloque 3: Reporte de Feedback Post-Estudio (3 clics rápidos)
      const fbCard = document.createElement('div');
      fbCard.className = 'card stack-md';
      fbCard.innerHTML = `
        <div class="rk-title-row">
          <h2>Reporte de Feedback Post-Estudio</h2>
          ${renderInfoTipBtn('Marca 3 clics rápidos y copia el reporte para pegarlo en el chat; incluye automáticamente tu desempeño en Capa 0, micro-juegos (Secuencia, Emparejar y V/F) y Examen Nivel B.', 'Cómo usar el reporte')}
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
        const idkList = (session.examResult && Array.isArray(session.examResult.idkStems)) ? session.examResult.idkStems : [];
        const missedList = (session.examResult && Array.isArray(session.examResult.missedStems)) ? session.examResult.missedStems : [];
        const idkBlock = idkList.length
          ? idkList.map(m => `  - ${m}`).join('\n')
          : '  - Ninguna registrada en esta sesión';
        const missedBlock = missedList.length
          ? missedList.map(m => `  - ${m}`).join('\n')
          : '  - Ninguna registrada en esta sesión';
        const gameLines = [];
        const allBlocks = [];
        (lesson.sections || []).forEach(s => {
          if (!s) return;
          if (s.type === 'composite') (s.blocks || []).forEach(b => allBlocks.push(b));
          else allBlocks.push(s);
        });
        allBlocks.forEach(blk => {
          if (!blk) return;
          const bTitle = stripRichTokens(blk.title || blk.id || '', glossary);
          const shortT = bTitle.length > 58 ? `${bTitle.slice(0, 58).trim()}...` : bTitle;
          if (blk.type === 'transition') {
            const qList = blk.quickCheck || blk.filterQuestions || [];
            if (qList.length) {
              const ts = session.transitionState[blk._key || blk.id || 'transition'];
              if (ts && ts.submitted && Array.isArray(ts.order)) {
                const hits = ts.order.filter((q, idx) => {
                  const chosen = q.shuffledOptions[ts.answers[idx]];
                  return chosen && chosen.isCorrect;
                }).length;
                gameLines.push(`  - [Micro-check Transición]: ${hits}/${ts.order.length}`);
              } else {
                gameLines.push(`  - [Micro-check Transición]: No completado`);
              }
            }
          } else if (blk.type === 'game_sequence') {
            const gs = session.gameStates[blk._key];
            const total = Array.isArray(blk.steps) ? blk.steps.length : 0;
            if (!gs || (!gs.checked && gs.firstCheckHits == null)) {
              gameLines.push(`  - [Secuencia] ${shortT}: No comprobado`);
            } else {
              const curHits = Array.isArray(gs.items) ? gs.items.filter((it, idx) => it.correctIdx === idx).length : 0;
              const firstTxt = gs.firstCheckHits != null ? `1.er intento ${gs.firstCheckHits}/${gs.firstCheckTotal || total} · ` : '';
              const chkTxt = gs.checks ? ` (${gs.checks} ${gs.checks === 1 ? 'intento' : 'intentos'})` : '';
              gameLines.push(`  - [Secuencia] ${shortT}: ${firstTxt}actual ${curHits}/${total}${chkTxt}`);
            }
          } else if (blk.type === 'game_match') {
            const gs = session.gameStates[blk._key];
            const total = Array.isArray(blk.pairs) ? blk.pairs.length : 0;
            if (!gs || (gs.paired.length === 0 && (gs.errors || 0) === 0)) {
              gameLines.push(`  - [Emparejar] ${shortT}: Sin iniciar`);
            } else {
              gameLines.push(`  - [Emparejar] ${shortT}: ${gs.paired.length}/${total} parejas · ${gs.errors || 0} ${(gs.errors || 0) === 1 ? 'error' : 'errores'}`);
            }
          } else if (blk.type === 'game_vf') {
            const gs = session.gameStates[blk._key];
            const items = Array.isArray(blk.items) ? blk.items : [];
            const answered = gs && gs.answers ? Object.keys(gs.answers).length : 0;
            if (answered === 0) {
              gameLines.push(`  - [V/F] ${shortT}: Sin responder`);
            } else {
              const hits = items.filter((it, i) => gs.answers[i] === it.isTrue).length;
              gameLines.push(`  - [V/F] ${shortT}: ${hits}/${items.length} aciertos (${answered}/${items.length} resp.)`);
              items.forEach((it, i) => {
                if (gs.answers[i] !== undefined && gs.answers[i] !== it.isTrue) {
                  const stClean = stripRichTokens(it.statement, glossary);
                  const stShort = stClean.length > 88 ? `${stClean.slice(0, 88).trim()}...` : stClean;
                  gameLines.push(`    * Fallo #${i + 1} (era ${it.isTrue ? 'V' : 'F'}): ${stShort}`);
                }
              });
            }
          }
        });
        const gamesBlock = gameLines.length ? gameLines.join('\n') : '  - Sin micro-juegos en este módulo';

        const report = [
          `REPORTE POST-ESTUDIO — ${lesson.id} (${lesson.blockId} • ${lesson.title})`,
          `- Tiempo activo acumulado en la lección: ${liveTotalMin} min`,
          `- Filtro Capa 0: ${stLesson.capa0Score || 'No completado'}`,
          `- Examen Nivel B: ${session.examResult ? `${session.examResult.hits}/${session.examResult.total} (${session.examResult.pct}%)` : (stLesson.bestPct != null ? `Mejor histórico ${stLesson.bestPct}%` : 'Pendiente')}`,
          `- Desempeño en micro-juegos:\n${gamesBlock}`,
          `- Claridad desde cero: ${session.fbClarity ? session.fbClarity + '/5' : 'Sin marcar'}`,
          `- Densidad/Dificultad: ${session.fbDifficulty || 'Sin marcar'}`,
          `- Utilidad de micro-juegos: ${session.fbGames || 'Sin marcar'}`,
          `- Términos marcados ★ Me cuesta: ${starredList.length}`,
          `- Preguntas marcadas "No lo sé" (${idkList.length}):\n${idkBlock}`,
          `- Preguntas falladas (${missedList.length}):\n${missedBlock}`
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
      if (isExamLocked() && tabs[newIdx] && tabs[newIdx].type === 'glossary') return;
      userInteractedLocally = true;
      if (tabs[session.activeTab]) session.visitedTabs.add(tabs[session.activeTab].id);
      session.activeTab = newIdx;
      if (tabs[newIdx]) session.visitedTabs.add(tabs[newIdx].id);
      hidePopover();
      if (isExamLocked()) closeGlossaryModal();
      persistProgress();
      renderApp({ scrollToTop: true, animate: true });
    }

    function renderApp(opts) {
      const options = opts || {};
      const shouldScrollTop = Boolean(options.scrollToTop);
      const shouldAnimate = Boolean(options.animate);
      const savedScrollY = shouldScrollTop ? 0 : window.scrollY;
      const prevTabsNav = document.getElementById('rk-tabs');
      const savedTabsScrollX = prevTabsNav ? prevTabsNav.scrollLeft : 0;

      const curTab = tabs[session.activeTab] || tabs[0];
      if (curTab) session.visitedTabs.add(curTab.id);
      const st = window.RK_CLOUD.getState();
      const lRec = st.lessons[lesson.id] || {};
      const locked = isExamLocked();
      const completedCount = tabs.filter(t => isTabCompleted(t, lRec)).length;
      const stepPct = tabs.length ? Math.round((completedCount / tabs.length) * 100) : 0;

      root.classList.toggle('rk-focus-mode', session.focusMode);

      root.innerHTML = `
        <header class="topbar">
          <div class="topbar-inner">
            <div class="row" style="gap:10px;">
              <a href="../index.html" class="btn btn-sm" id="btn-back-portal">← Portal</a>
              <div>
                <div class="row" style="gap:6px;">
                  <span class="pill ${isFoundationLesson ? 'pill-active' : 'pill-concept'} mono">${escHtml(lessonHeaderTag)}</span>
                  <span class="pill ${lessonDomainPill.cls}">${escHtml(lessonDomainPill.label)}</span>
                  <span class="pill pill-neutral">⏱ ${escHtml(lesson.duration || '30–45 min')}</span>
                </div>
                <div class="brand-title" style="margin-top:3px;">${escHtml(lesson.title)}</div>
              </div>
            </div>
            <div class="row" style="gap:6px;">
              <button type="button" class="btn btn-sm" id="btn-sprint-timer" title="Iniciar bloque enfocado de 20 minutos">${escHtml(formatSprintLabel())}</button>
              <button type="button" class="btn btn-sm hidden" id="btn-sprint-reset" title="Reiniciar Sprint Timer" aria-label="Reiniciar Sprint Timer">↺</button>
              <button type="button" class="btn btn-sm ${session.focusMode ? 'btn-dark' : ''}" id="btn-toggle-focus" title="Activar Modo Enfoque sin distracciones (tecla F)" aria-pressed="${session.focusMode ? 'true' : 'false'}">🎯 Enfoque</button>
              <button type="button" class="btn btn-sm" id="btn-toggle-theme" title="Cambiar tema claro / noche suave" aria-label="Cambiar tema">${getStoredTheme() === 'dark' ? '☀️' : '🌙'}</button>
              <button type="button" class="btn btn-sm ${session.legendOpen ? 'btn-dark' : ''}" id="btn-toggle-legend" title="Mostrar u ocultar código de colores" aria-expanded="${session.legendOpen ? 'true' : 'false'}" aria-controls="rk-legend-strip" aria-label="Código de colores">🎨</button>
              ${hasGlossary ? `<button type="button" class="btn btn-sm" id="btn-open-glossary"></button>` : ''}
              ${lRec.bestPct != null ? `<span class="pill ${lRec.bestPct >= 80 ? 'pill-intuition' : 'pill-metric'}">Mejor: ${lRec.bestPct}%</span>` : ''}
              <span class="pill pill-neutral" id="rk-sync-pill">☁️ Local</span>
            </div>
          </div>
          <div class="rk-sprint-line"><div class="rk-sprint-line-fill"></div></div>
        </header>

        <div class="rk-focus-bar" aria-label="Barra de Modo Enfoque">
          <div class="rk-focus-bar-inner">
            <div class="row" style="gap:8px;align-items:center;">
              <span class="pill pill-concept">Paso ${session.activeTab + 1}/${tabs.length}</span>
              <span class="text-sm" style="font-weight:800;">${escHtml(curTab ? curTab.label : '')}</span>
            </div>
            <div class="row" style="gap:6px;align-items:center;">
              <button type="button" class="btn btn-sm" id="btn-focus-sprint" title="Sprint Timer 20 min">${escHtml(formatSprintLabel())}</button>
              ${hasGlossary ? `<button type="button" class="btn btn-sm" id="btn-focus-glossary" aria-label="Glosario rápido"></button>` : ''}
              <button type="button" class="btn btn-sm btn-dark" id="btn-exit-focus" title="Salir de Modo Enfoque (Escape o tecla F)">✕ Salir de Enfoque</button>
            </div>
          </div>
          <div class="rk-sprint-line"><div class="rk-sprint-line-fill"></div></div>
        </div>

        <main class="container stack-md" style="margin-top:18px;">
          <div id="rk-sprint-banner-slot" aria-live="polite"></div>

          <div id="rk-legend-strip" class="legend-strip ${session.legendOpen ? '' : 'hidden'}">
            <span><span class="dot" style="background:var(--c-intuition);"></span> Intuición / Base</span>
            <span><span class="dot" style="background:var(--c-concept);"></span> Conceptos</span>
            <span><span class="dot" style="background:var(--c-metric);"></span> Cifras / Reglas</span>
            <span><span class="dot" style="background:var(--c-trap);"></span> Trampas</span>
            <span><span class="dot" style="background:var(--c-active);"></span> Glosario / Juegos</span>
          </div>

          <div class="rk-step-progress-track" role="progressbar" aria-valuenow="${completedCount}" aria-valuemin="0" aria-valuemax="${tabs.length}" title="Avance de la lección: ${completedCount}/${tabs.length} pasos completados (${stepPct}%)">
            <div class="rk-step-progress-fill" style="width:${stepPct}%;"></div>
          </div>

          <nav class="nav-tabs rk-tabs-stepper" id="rk-tabs">
            ${tabs.map(t => {
              const tabDisabled = locked && t.type === 'glossary';
              const done = !tabDisabled && isTabCompleted(t, lRec);
              return `<button type="button" class="nav-tab ${t.idx === session.activeTab ? 'active' : ''}" data-tab="${t.idx}" ${tabDisabled ? 'disabled title="Bloqueado durante Modo Examen"' : ''}>${tabDisabled ? '🔒 ' : ''}${done ? '<span class="rk-tab-check" aria-hidden="true">✓</span>' : ''}${escHtml(t.label)}</button>`;
            }).join('')}
          </nav>

          <section id="rk-stage" class="${shouldAnimate ? 'fade-in' : ''}"></section>

          <div class="row-between" style="padding-top:8px;">
            <button type="button" class="btn" id="btn-prev-tab" ${session.activeTab === 0 ? 'disabled' : ''}>← Paso anterior</button>
            <button type="button" class="btn btn-primary" id="btn-next-tab" ${session.activeTab === tabs.length - 1 ? 'disabled' : ''}>Siguiente paso →</button>
          </div>
        </main>
      `;

      // Sprint Timer opt-in (actualiza solo DOM puntual, sin llamar a renderApp)
      const sprintBtn = document.getElementById('btn-sprint-timer');
      if (sprintBtn) sprintBtn.onclick = toggleSprintTimer;
      const focusSprintBtn = document.getElementById('btn-focus-sprint');
      if (focusSprintBtn) focusSprintBtn.onclick = toggleSprintTimer;
      const sprintResetBtn = document.getElementById('btn-sprint-reset');
      if (sprintResetBtn) sprintResetBtn.onclick = resetSprintTimer;
      updateSprintDOM();

      // Modo Enfoque (toggle CSS directo sin destruir #rk-stage ni reiniciar scroll/widgets)
      const focusBtn = document.getElementById('btn-toggle-focus');
      if (focusBtn) focusBtn.onclick = () => setFocusMode(!session.focusMode);
      const exitFocusBtn = document.getElementById('btn-exit-focus');
      if (exitFocusBtn) exitFocusBtn.onclick = () => setFocusMode(false);

      // Botón de Modo Noche suave (sincronizado con Portal vía rk_v3_theme)
      const themeBtn = document.getElementById('btn-toggle-theme');
      if (themeBtn) {
        applyTheme(getStoredTheme());
        themeBtn.onclick = () => {
          const next = getStoredTheme() === 'dark' ? 'light' : 'dark';
          try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
          applyTheme(next);
        };
      }

      // Botón discreto de Código de Colores (despliega/oculta .legend-strip)
      const legendBtn = document.getElementById('btn-toggle-legend');
      const legendStrip = document.getElementById('rk-legend-strip');
      if (legendBtn && legendStrip) {
        legendBtn.onclick = () => {
          session.legendOpen = !session.legendOpen;
          legendStrip.classList.toggle('hidden', !session.legendOpen);
          legendBtn.setAttribute('aria-expanded', session.legendOpen ? 'true' : 'false');
          legendBtn.classList.toggle('btn-dark', session.legendOpen);
        };
      }

      // Botón superior de Glosario rápido (topbar + Modo Enfoque)
      updateHeaderGlossaryButton(st.glossaryStars);
      const glossBtn = document.getElementById('btn-open-glossary');
      if (glossBtn) glossBtn.onclick = openGlossaryModal;
      const focusGlossBtn = document.getElementById('btn-focus-glossary');
      if (focusGlossBtn) focusGlossBtn.onclick = openGlossaryModal;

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
        let target = session.activeTab - 1;
        if (locked && target >= 0 && tabs[target] && tabs[target].type === 'glossary') {
          target--;
        }
        if (target >= 0) goToTab(target);
      };
      document.getElementById('btn-next-tab').onclick = () => {
        let target = session.activeTab + 1;
        if (locked && target < tabs.length && tabs[target] && tabs[target].type === 'glossary') {
          target++;
        }
        if (target < tabs.length) goToTab(target);
      };

      // Render active tab body primero (mantiene la altura del documento antes de restaurar scroll)
      const stage = document.getElementById('rk-stage');
      if (curTab.type === 'glossary') {
        renderGlossaryTab(stage);
      } else if (curTab.type === 'exam') {
        renderExam(stage);
      } else if (curTab.type === 'closure') {
        renderClosure(stage);
      } else {
        const sec = lesson.sections[curTab.idx];
        if (sec) renderSectionBody(sec, stage);
      }

      // Ajustar SOLO el desplazamiento horizontal de #rk-tabs sin alterar el scroll vertical de la página
      const tabsNav = document.getElementById('rk-tabs');
      if (tabsNav) {
        tabsNav.scrollLeft = savedTabsScrollX;
        const activeTabBtn = tabsNav.querySelector('.nav-tab.active');
        if (activeTabBtn) {
          const navRect = tabsNav.getBoundingClientRect();
          const btnRect = activeTabBtn.getBoundingClientRect();
          if (btnRect.left < navRect.left) {
            tabsNav.scrollLeft -= (navRect.left - btnRect.left) + 8;
          } else if (btnRect.right > navRect.right) {
            tabsNav.scrollLeft += (btnRect.right - navRect.right) + 8;
          }
        }
      }

      // Mantener la posición vertical exacta al responder dentro del mismo paso
      if (shouldScrollTop) {
        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      } else {
        window.scrollTo(0, savedScrollY);
      }
    }

    // Sincronizar estrellas y estado en vivo si marcas ★ Me cuesta en otra pestaña abierta (ej. L133 <-> L135)
    window.addEventListener('storage', (ev) => {
      if (ev.key === THEME_KEY) {
        applyTheme(getStoredTheme());
        return;
      }
      if (ev.key !== 'rk_v3_state') return;
      if (hasGlossary && window.RK_CLOUD && typeof window.RK_CLOUD.syncGlossaryStarMetadata === 'function') {
        window.RK_CLOUD.syncGlossaryStarMetadata(lessonMeta, glossary);
      }
      const starsMap = getStarsMap();
      updateHeaderGlossaryButton(starsMap);
      if (session.glossModalOpen) renderGlossaryModalBody(starsMap);
      const curTab = tabs[session.activeTab];
      if (curTab && curTab.type === 'glossary') {
        const listEl = document.getElementById('rk-gtab-list');
        if (listEl) renderGlossaryCardsInto(listEl, session.glossTabQuery, session.glossTabFilter, 'tab', starsMap);
        updateGlossaryTabCounters(starsMap);
      } else if (curTab && curTab.type === 'closure') {
        renderApp();
      }
    });

    renderApp();
    // Sincronizar con la nube en segundo plano al abrir la lección y restaurar si hubo avances en otro equipo
    window.RK_CLOUD.pullFromGist().then(res => {
      if (res && res.direction === 'pulled') {
        if (!userInteractedLocally) hydrateFromState();
        if (hasGlossary && window.RK_CLOUD && typeof window.RK_CLOUD.syncGlossaryStarMetadata === 'function') {
          window.RK_CLOUD.syncGlossaryStarMetadata(lessonMeta, glossary);
        }
        renderApp();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initLessonApp);
})();
