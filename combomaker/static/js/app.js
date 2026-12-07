(() => {
  'use strict';

  let mainComboTokens = [];
  let historyStack = [];
  let gameLayouts = {};

  function getInputContainer() {
    return document.getElementById('combo-input');
  }

  function getCounterBadge() {
    return document.getElementById('combo-counter');
  }

  function saveHistory() {
    historyStack.push(JSON.stringify(mainComboTokens));
    if (historyStack.length > 40) historyStack.shift();
  }

  function showToast(msg, duration = 3000) {
    const toast = document.getElementById('combo-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }

  function toggleMetaInputs() {
    const panel = document.getElementById('meta-inputs-panel');
    const arrow = document.getElementById('meta-toggle-arrow');
    if (!panel) return;
    const willShow = panel.classList.contains('is-hidden');
    panel.classList.toggle('is-hidden', !willShow);
    if (arrow) arrow.textContent = willShow ? '▴' : '▾';
  }

  function updateCardMeta() {
    const charInput = document.getElementById('meta-char-input');
    const titleInput = document.getElementById('meta-title-input');
    const dmgInput = document.getElementById('meta-dmg-input');

    const charVal = charInput ? charInput.value.trim() : '';
    const titleVal = titleInput ? titleInput.value.trim() : '';
    const dmgVal = dmgInput ? dmgInput.value.trim() : '';

    const header = document.getElementById('combo-card-header');
    const charBadge = document.getElementById('card-char-badge');
    const dmgBadge = document.getElementById('card-dmg-badge');
    const titleText = document.getElementById('card-title-text');

    if (!header) return;

    const hasMeta = Boolean(charVal || titleVal || dmgVal);
    header.classList.toggle('is-hidden', !hasMeta);

    if (charBadge) {
      charBadge.classList.toggle('is-hidden', !charVal);
      charBadge.textContent = charVal;
    }
    if (dmgBadge) {
      dmgBadge.classList.toggle('is-hidden', !dmgVal);
      dmgBadge.textContent = dmgVal;
    }
    if (titleText) {
      titleText.classList.toggle('is-hidden', !titleVal);
      titleText.textContent = titleVal;
    }
  }

  function updateMainPreview() {
    const tokensContainer = document.getElementById('combo-tokens-container');
    const counterBadge = getCounterBadge();
    if (!tokensContainer) return;

    tokensContainer.replaceChildren();

    if (counterBadge) {
      counterBadge.textContent = `${mainComboTokens.length} input${mainComboTokens.length === 1 ? '' : 's'}`;
    }

    if (!mainComboTokens.length) {
      const placeholder = document.createElement('span');
      placeholder.className = 'combo-placeholder';
      placeholder.textContent = 'Aquí aparecerá tu combo en tiempo real...';
      tokensContainer.appendChild(placeholder);
      return;
    }

    const colorPicker = document.getElementById('text-color-picker');

    mainComboTokens.forEach((t, idx) => {
      const chip = document.createElement('div');
      chip.className = 'combo-chip';
      chip.dataset.idx = String(idx);
      chip.title = `Input #${idx + 1}: ${t.val} (clic para eliminar)`;

      if (t.img) {
        const img = document.createElement('img');
        img.src = t.img;
        img.alt = t.val;
        img.className = 'combo-chip-img';
        chip.appendChild(img);
      } else {
        const span = document.createElement('span');
        span.className = 'kbd-token';
        span.textContent = t.val;
        if (colorPicker) {
          span.style.color = colorPicker.value;
        }
        chip.appendChild(span);
      }

      const deleteBadge = document.createElement('span');
      deleteBadge.className = 'chip-delete-btn';
      deleteBadge.textContent = '×';
      chip.appendChild(deleteBadge);

      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteTokenAt(idx);
      });

      tokensContainer.appendChild(chip);
    });
  }

  function deleteTokenAt(idx) {
    if (idx >= 0 && idx < mainComboTokens.length) {
      saveHistory();
      const removed = mainComboTokens.splice(idx, 1);
      updateMainPreview();
      showToast(`Eliminado: ${removed[0].val}`);
    }
  }

  function undoCombo() {
    if (!historyStack.length) {
      showToast('No hay acciones previas para deshacer');
      return;
    }
    const prev = historyStack.pop();
    mainComboTokens = JSON.parse(prev);
    updateMainPreview();
    showToast('Acción deshecha (Ctrl+Z)');
  }

  function clearLast() {
    if (!mainComboTokens.length) return;
    saveHistory();
    mainComboTokens.pop();
    updateMainPreview();
  }

  function clearAll() {
    if (!mainComboTokens.length) return;
    if (mainComboTokens.length > 4) {
      if (!window.confirm(`¿Deseas limpiar todo el combo? (${mainComboTokens.length} inputs)`)) {
        return;
      }
    }
    saveHistory();
    mainComboTokens = [];
    updateMainPreview();
    showToast('Combo limpiado. Presiona Ctrl+Z si deseas deshacer.', 3500);
  }

  function setCopyButtonIdle(copyBtn) {
    if (!copyBtn) return;
    copyBtn.disabled = false;
    const icon = document.createElement('span');
    icon.textContent = '📋';
    copyBtn.replaceChildren(icon, document.createTextNode(' Copiar PNG'));
  }

  async function copyComboToClipboard() {
    if (!mainComboTokens.length) {
      showToast('El canvas está vacío. Agrega inputs primero.');
      return;
    }
    if (typeof window.html2canvas !== 'function') {
      showToast('Error: la librería de exportación no está disponible.');
      return;
    }

    const container = getInputContainer();
    const copyBtn = document.getElementById('btn-copy-combo');
    if (!container) return;

    const originalBorder = container.style.border;
    const originalWidth = container.style.width;
    const originalPadding = container.style.padding;
    const originalBg = container.style.backgroundColor;

    container.classList.add('exporting');
    container.style.border = 'none';
    container.style.width = 'max-content';
    container.style.padding = '0.5rem';

    if (copyBtn) {
      copyBtn.disabled = true;
      copyBtn.textContent = '⏳ Copiando...';
    }

    try {
      const canvas = await window.html2canvas(container, {
        backgroundColor: null,
        scale: 2,
        useCORS: true,
      });

      canvas.toBlob(async (blob) => {
        try {
          if (!blob || !navigator.clipboard || !window.ClipboardItem) {
            throw new Error('API Clipboard no disponible');
          }
          await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
          showToast('¡Combo copiado al portapapeles! 📋 (Listo para pegar en Discord/X)');
        } catch (_clipErr) {
          const link = document.createElement('a');
          link.download = 'combo.png';
          link.href = canvas.toDataURL('image/png');
          link.click();
          showToast('Portapapeles no soportado: Imagen descargada como combo.png');
        } finally {
          setCopyButtonIdle(copyBtn);
        }
      }, 'image/png');
    } catch (err) {
      console.error('Error generando canvas:', err);
      showToast('Error al procesar la imagen del combo');
      setCopyButtonIdle(copyBtn);
    } finally {
      container.classList.remove('exporting');
      container.style.border = originalBorder;
      container.style.width = originalWidth;
      container.style.padding = originalPadding;
      container.style.backgroundColor = originalBg;
    }
  }

  function exportCombo() {
    if (!mainComboTokens.length) {
      showToast('El canvas está vacío. Agrega inputs primero.');
      return;
    }
    if (typeof window.html2canvas !== 'function') {
      showToast('Error: la librería de exportación no está disponible.');
      return;
    }

    const container = getInputContainer();
    if (!container) return;

    const originalBorder = container.style.border;
    const originalWidth = container.style.width;
    const originalPadding = container.style.padding;
    const originalBg = container.style.backgroundColor;

    container.classList.add('exporting');
    container.style.border = 'none';
    container.style.width = 'max-content';
    container.style.padding = '0.5rem';

    window
      .html2canvas(container, {
        backgroundColor: null,
        scale: 2,
        useCORS: true,
      })
      .then((canvas) => {
        container.classList.remove('exporting');
        container.style.border = originalBorder;
        container.style.width = originalWidth;
        container.style.padding = originalPadding;
        container.style.backgroundColor = originalBg;

        const link = document.createElement('a');
        link.download = 'combo.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
        showToast('¡Descarga completada: combo.png! ⭳');
      })
      .catch((err) => {
        container.classList.remove('exporting');
        container.style.border = originalBorder;
        container.style.width = originalWidth;
        container.style.padding = originalPadding;
        container.style.backgroundColor = originalBg;

        console.error('Error exportando combo:', err);
        showToast('Error exportando la imagen.');
      });
  }

  function cleanupPath(path) {
    if (!path) return '';
    let cleaned = String(path).trim().replace(/\\/g, '/');
    if (cleaned.startsWith('combomaker/')) {
      cleaned = cleaned.replace('combomaker/', '/');
    } else if (!cleaned.startsWith('/')) {
      cleaned = '/' + cleaned;
    }
    return cleaned;
  }

  function createButtonsFromDict(dictData, className) {
    const buttons = [];
    if (!dictData || typeof dictData !== 'object') return buttons;
    for (const [key, val] of Object.entries(dictData)) {
      buttons.push({
        cls: className,
        val: key,
        title: key,
        text: key,
        img: cleanupPath(val),
      });
    }
    return buttons;
  }

  function buildGameLayouts() {
    const dataEl = document.getElementById('game-layouts-data');
    let raw = {};
    if (dataEl && dataEl.textContent) {
      try {
        raw = JSON.parse(dataEl.textContent);
      } catch (err) {
        console.error('Error parsing game layouts data:', err);
      }
    }

    const commonExtras = (jumpTitle, slideTitle) => [
      { cls: 'dir-key', val: ',', title: 'Coma / Separador', text: ',' },
      { cls: 'dir-key', val: 'j.', title: jumpTitle, text: 'j.' },
      { cls: 'dir-key', val: '+', title: 'Simultáneo (+)', text: '+' },
      { cls: 'dir-key', val: '~', title: slideTitle, text: '~' },
    ];

    const fromRaw = (key, jumpTitle = 'Jumping (j.)', slideTitle = 'Slide (~)') => {
      const entry = raw[key] || {};
      return {
        directions: [
          ...createButtonsFromDict(entry.movement, 'dir-key'),
          ...commonExtras(jumpTitle, slideTitle),
        ],
        buttons: [
          ...createButtonsFromDict(entry.buttons, 'punch-key'),
          ...createButtonsFromDict(entry.special, 'spec-key'),
        ],
      };
    };

    return {
      sf6: fromRaw('sf6', 'Jumping / En salto', 'Slide / Kara (~)'),
      tekken: fromRaw('tekken', 'Jumping / En salto', 'Slide (~)'),
      twoexko: fromRaw('twoexko', 'Jumping / En salto', 'Slide (~)'),
      generic: {
        directions: [
          { cls: 'center-key', val: '8', title: 'Arriba (8)', text: '8' },
          { cls: 'center-key', val: '2', title: 'Abajo (2)', text: '2' },
          { cls: 'center-key', val: '4', title: 'Atrás (4)', text: '4' },
          { cls: 'center-key', val: '6', title: 'Adelante (6)', text: '6' },
          { cls: 'center-key', val: '7', title: 'Arriba-Atrás (7)', text: '7' },
          { cls: 'center-key', val: '9', title: 'Arriba-Adelante (9)', text: '9' },
          { cls: 'center-key', val: '1', title: 'Abajo-Atrás (1)', text: '1' },
          { cls: 'center-key', val: '3', title: 'Abajo-Adelante (3)', text: '3' },
          { cls: 'center-key', val: '5', title: 'Neutral (5)', text: '5' },
          { cls: 'center-key', val: ',', title: 'Coma / Separador', text: ',' },
          { cls: 'center-key', val: 'j.', title: 'Jumping (j.)', text: 'j.' },
          { cls: 'dir-key', val: '+', title: 'Simultáneo (+)', text: '+' },
          { cls: 'dir-key', val: '~', title: 'Slide (~)', text: '~' },
        ],
        buttons: [
          { cls: 'punch-key', val: 'LP', title: 'Light Punch', text: 'LP' },
          { cls: 'punch-key', val: 'MP', title: 'Medium Punch', text: 'MP' },
          { cls: 'punch-key', val: 'HP', title: 'Heavy Punch', text: 'HP' },
          { cls: 'punch-key', val: 'P', title: 'Any Punch', text: 'P' },
          { cls: 'punch-key', val: 'PPP', title: 'All Punches', text: 'PPP' },
          { cls: 'kick-key', val: 'LK', title: 'Light Kick', text: 'LK' },
          { cls: 'kick-key', val: 'MK', title: 'Medium Kick', text: 'MK' },
          { cls: 'kick-key', val: 'HK', title: 'Heavy Kick', text: 'HK' },
          { cls: 'kick-key', val: 'K', title: 'Any Kick', text: 'K' },
          { cls: 'kick-key', val: 'KKK', title: 'All Kicks', text: 'KKK' },
        ],
      },
      fatal_fury: fromRaw('fatal_fury'),
      kofxv: fromRaw('kofxv'),
      ggst: fromRaw('ggst'),
      dbfz: fromRaw('dbfz'),
      animefg: fromRaw('animefg'),
    };
  }

  function createKeyButton(btn) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `kbd-key ${btn.cls}`;
    button.dataset.val = btn.val;
    button.dataset.img = btn.img || '';
    button.title = btn.title || btn.val;

    if (btn.img) {
      const img = document.createElement('img');
      img.src = btn.img;
      img.alt = btn.val;
      img.className = 'kbd-key-icon';
      button.appendChild(img);
    } else {
      button.textContent = btn.text;
    }

    return button;
  }

  function renderKeyboard(game) {
    const layout = gameLayouts[game];
    if (!layout) return;

    const dirGrid = document.getElementById(`dir-grid-${game}`);
    if (dirGrid) {
      dirGrid.replaceChildren();
      layout.directions.forEach((btn) => {
        dirGrid.appendChild(createKeyButton(btn));
      });
    }

    const btnGrid = document.getElementById(`btn-grid-${game}`);
    if (btnGrid) {
      btnGrid.replaceChildren();
      layout.buttons.forEach((btn) => {
        btnGrid.appendChild(createKeyButton(btn));
      });
    }
  }

  // Atajos de teclado globales (Ctrl+Z, Backspace, Numpad 1-9)
  window.addEventListener('keydown', (e) => {
    if (!getInputContainer()) return;
    const active = document.activeElement;
    if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) {
      return;
    }

    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && !e.shiftKey) {
      e.preventDefault();
      undoCombo();
      return;
    }

    if (e.key === 'Backspace') {
      e.preventDefault();
      clearLast();
      return;
    }

    const numpadKeywords = {
      '1': ['downback', '1', 'key-dl'],
      '2': ['down', '2', 'key-d'],
      '3': ['downforward', '3', 'key-dr'],
      '4': ['back', '4', 'key-l'],
      '5': ['neutral', '5', 'n', 'key-nutral'],
      '6': ['forward', '6', 'key-r'],
      '7': ['upback', '7', 'key-lc'],
      '8': ['up', '8', 'key-u'],
      '9': ['upforward', '9', 'key-dc'],
    };

    if (numpadKeywords[e.key]) {
      const activeDirGrid = document.querySelector('.kbd-grid[id^="dir-grid-"]');
      if (activeDirGrid) {
        const keys = Array.from(activeDirGrid.querySelectorAll('.kbd-key'));
        const candidates = numpadKeywords[e.key];
        const matchedBtn = keys.find((k) => {
          const val = (k.dataset.val || '').toLowerCase();
          return candidates.some((c) => val === c || val.includes(c));
        });
        if (matchedBtn) {
          e.preventDefault();
          matchedBtn.click();
        }
      }
    }
  });

  // Delegación de eventos para acciones y teclas del teclado
  document.addEventListener('click', (e) => {
    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      if (action === 'toggle-meta') toggleMetaInputs();
      else if (action === 'undo') undoCombo();
      else if (action === 'clear-last') clearLast();
      else if (action === 'clear-all') clearAll();
      else if (action === 'copy-combo') copyComboToClipboard();
      else if (action === 'export-combo') exportCombo();
      return;
    }

    const btn = e.target.closest('.kbd-key');
    if (btn) {
      const val = btn.dataset.val;
      const img = btn.dataset.img || null;

      saveHistory();
      mainComboTokens.push({ val, img });
      updateMainPreview();

      btn.classList.add('active');
      setTimeout(() => btn.classList.remove('active'), 140);
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    // Selector de juego en header
    const gameSelect = document.getElementById('game-select');
    if (gameSelect) {
      gameSelect.addEventListener('change', () => {
        const target = gameSelect.value;
        if (target && target.startsWith('/') && !target.startsWith('//')) {
          window.location.href = target;
        }
      });
    }

    // Inputs de metadatos de ficha
    ['meta-char-input', 'meta-title-input', 'meta-dmg-input'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', updateCardMeta);
    });

    // Color pickers y fondo transparente
    const inputContainer = getInputContainer();
    const textColorPicker = document.getElementById('text-color-picker');
    if (textColorPicker) {
      textColorPicker.addEventListener('input', updateMainPreview);
    }

    const bgColorPicker = document.getElementById('bg-color-picker');
    const bgTransparent = document.getElementById('bg-transparent');

    function applyBackground() {
      if (!inputContainer || !bgColorPicker) return;
      const transparent = Boolean(bgTransparent && bgTransparent.checked);
      bgColorPicker.disabled = transparent;
      inputContainer.classList.toggle('is-transparent', transparent);
      inputContainer.style.backgroundColor = transparent ? '' : bgColorPicker.value;
    }

    if (bgColorPicker) bgColorPicker.addEventListener('input', applyBackground);
    if (bgTransparent) bgTransparent.addEventListener('change', applyBackground);
    applyBackground();

    // Inicializar teclado del juego activo
    gameLayouts = buildGameLayouts();
    const activeSection = document.querySelector('.kbd-game-section[data-game]');
    if (activeSection && activeSection.dataset.game) {
      renderKeyboard(activeSection.dataset.game);
    }
  });
})();
