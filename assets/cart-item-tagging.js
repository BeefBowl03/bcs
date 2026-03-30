(function () {
  'use strict';

  // ─── Toggle tagging panel ───────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    const trigger = e.target.closest('.cart-item-tagging__trigger');
    if (!trigger) return;
    const expanded = trigger.getAttribute('aria-expanded') === 'true';
    trigger.setAttribute('aria-expanded', String(!expanded));
    const panel = document.getElementById(trigger.getAttribute('aria-controls'));
    if (panel) panel.hidden = expanded;
  });

  // ─── Radio: toggle same / individual ───────────────────────────────────────
  document.addEventListener('change', function (e) {
    const radio = e.target.closest('.cart-item-tagging__mode-radio');
    if (!radio) return;
    const container = radio.closest('.cart-item-tagging');
    const sameDiv = container.querySelector('.cart-item-tagging__same-tag');
    if (radio.value === 'same') {
      sameDiv.hidden = false;
    } else {
      sameDiv.hidden = true;
      openModal(container);
    }
  });

  // ─── Same-tag: Apply ────────────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    const btn = e.target.closest('.cart-item-tagging__same-apply');
    if (!btn) return;
    const container = btn.closest('.cart-item-tagging');
    const input = container.querySelector('.cart-item-tagging__same-input');
    const value = input.value.trim();
    if (!validateTag(input, value)) return;
    applySameTag(container.dataset.itemKey, value, container, btn);
  });

  async function applySameTag(key, tag, container, btn) {
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      const res = await fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key, properties: { Tag: tag, _unit_tags: '' } }),
      });
      if (!res.ok) throw new Error();
      btn.textContent = 'Saved ✓';
      updateBadge(container, tag);
      setTimeout(() => { btn.textContent = 'Apply'; btn.disabled = false; }, 2000);
    } catch {
      btn.textContent = 'Error — try again';
      btn.disabled = false;
    }
  }

  // ─── Individual modal ───────────────────────────────────────────────────────
  let activeContainer = null;

  function openModal(container) {
    activeContainer = container;
    const qty = parseInt(container.dataset.itemQty, 10);
    const existing = (container.dataset.unitTags || '').split('|');
    const rowsEl = document.getElementById('cart-tagging-modal-rows');
    rowsEl.innerHTML = '';

    for (let i = 0; i < qty; i++) {
      const row = document.createElement('div');
      row.className = 'cart-tagging-modal__row';
      row.innerHTML = `
        <span class="cart-tagging-modal__item-label text-sm">Item ${i + 1}</span>
        <input type="text"
               class="input cart-tagging-modal__item-input"
               placeholder="Please enter a tag"
               maxlength="20"
               value="${escapeHtml(existing[i] || '')}">
      `;
      rowsEl.appendChild(row);
    }

    document.getElementById('cart-tagging-modal-paste').value = '';
    const modal = document.getElementById('cart-tagging-modal');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    rowsEl.querySelector('input')?.focus();
  }

  function closeModal(resetRadio = true) {
    document.getElementById('cart-tagging-modal').hidden = true;
    document.body.style.overflow = '';
    if (resetRadio && activeContainer) {
      activeContainer.querySelectorAll('.cart-item-tagging__mode-radio')
        .forEach(r => { r.checked = false; });
      activeContainer.querySelector('.cart-item-tagging__same-tag').hidden = true;
    }
    activeContainer = null;
  }

  // Close triggers
  document.addEventListener('click', function (e) {
    if (
      e.target.closest('.cart-tagging-modal__close') ||
      e.target.closest('.cart-tagging-modal__cancel') ||
      e.target.classList.contains('cart-tagging-modal__overlay')
    ) {
      closeModal();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !document.getElementById('cart-tagging-modal').hidden) {
      closeModal();
    }
  });

  // Paste → populate inputs
  document.addEventListener('click', function (e) {
    if (e.target.id !== 'cart-tagging-modal-paste-apply') return;
    const lines = document.getElementById('cart-tagging-modal-paste')
      .value.split('\n').map(l => l.trim()).filter(Boolean);
    const inputs = document.querySelectorAll('.cart-tagging-modal__item-input');
    inputs.forEach((inp, i) => {
      inp.value = lines.length === 1
        ? lines[0].slice(0, 20)
        : (lines[i] || '').slice(0, 20);
    });
  });

  // Reset
  document.addEventListener('click', function (e) {
    if (e.target.id !== 'cart-tagging-modal-reset') return;
    document.querySelectorAll('.cart-tagging-modal__item-input')
      .forEach(inp => { inp.value = ''; });
    document.getElementById('cart-tagging-modal-paste').value = '';
  });

  // Apply individual tags
  document.addEventListener('click', async function (e) {
    if (e.target.id !== 'cart-tagging-modal-apply') return;
    if (!activeContainer) return;

    const inputs = [...document.querySelectorAll('.cart-tagging-modal__item-input')];
    const tags = inputs.map(inp => inp.value.trim());

    if (tags.some(t => t.length === 0)) {
      alert('All fields are required to apply tagging.');
      return;
    }
    if (tags.some(t => t.length > 20)) {
      alert('All tags must be 20 characters or less.');
      return;
    }

    const btn = e.target;
    btn.disabled = true;
    btn.textContent = 'Saving…';

    const tagString = tags.join('|');
    try {
      const res = await fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeContainer.dataset.itemKey,
          properties: { Tag: '', _unit_tags: tagString },
        }),
      });
      if (!res.ok) throw new Error();

      activeContainer.dataset.unitTags = tagString;
      updateBadge(activeContainer, `${tags.length} tags applied`);

      const container = activeContainer;
      closeModal(false); // don't reset radios — individual is selected

      // Keep "individual" radio checked
      container.querySelector('[value="individual"]').checked = true;

      btn.textContent = 'Apply';
      btn.disabled = false;
    } catch {
      btn.textContent = 'Error — try again';
      btn.disabled = false;
    }
  });

  // ─── Helpers ────────────────────────────────────────────────────────────────
  function validateTag(input, value) {
    clearError(input);
    if (!value || value.length === 0) { showError(input, 'Please enter a tag.'); return false; }
    if (value.length > 20) { showError(input, 'Max 20 characters.'); return false; }
    return true;
  }

  function showError(input, msg) {
    input.style.borderColor = 'var(--color-error, red)';
    let err = input.parentNode.querySelector('.tagging-field-error');
    if (!err) {
      err = document.createElement('p');
      err.className = 'tagging-field-error text-sm mt-1';
      err.style.color = 'var(--color-error-text, red)';
      input.parentNode.appendChild(err);
    }
    err.textContent = msg;
    input.addEventListener('input', () => clearError(input), { once: true });
  }

  function clearError(input) {
    input.style.borderColor = '';
    input.parentNode.querySelector('.tagging-field-error')?.remove();
  }

  function updateBadge(container, text) {
    let badge = container.querySelector('.cart-item-tagging__badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'cart-item-tagging__badge';
      container.querySelector('.cart-item-tagging__trigger').appendChild(badge);
    }
    badge.textContent = text;
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }
})();