(function () {
  const CART_KEY = 'side_a_records_cart_v1';
  const FREE_SHIPPING_THRESHOLD = 1500;

  function formatCZK(num) {
    return Number(num).toLocaleString('cs-CZ') + ' Kč';
  }

  function findItem(sku) {
    return (window.SIDE_A_ALL_ITEMS || []).find(i => i.sku === sku);
  }

  function getCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {}
    updateCartUI();
  }

  function addToCart(sku, qty = 1) {
    const item = findItem(sku);
    if (!item) return;
    const cart = getCart();
    const existing = cart.find(c => c.sku === sku);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ sku: item.sku, qty: qty });
    }
    saveCart(cart);
    showToast(`<strong>${escapeHtml(item.title)}</strong> (${escapeHtml(item.artist)}) přidáno do košíku.`);
  }

  function changeQty(sku, delta) {
    let cart = getCart();
    const existing = cart.find(c => c.sku === sku);
    if (!existing) return;
    existing.qty += delta;
    if (existing.qty <= 0) {
      cart = cart.filter(c => c.sku !== sku);
    }
    saveCart(cart);
  }

  function removeFromCart(sku) {
    const cart = getCart().filter(c => c.sku !== sku);
    saveCart(cart);
  }

  function clearCart() {
    saveCart([]);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(htmlMsg, variant = 'dark') {
    const container = document.getElementById('sarToastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast align-items-center text-bg-${variant} border-0 mb-2`;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-atomic', 'true');
    el.innerHTML = `
      <div class="d-flex">
        <div class="toast-body small">${htmlMsg}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Zavřít"></button>
      </div>`;
    container.appendChild(el);
    if (window.bootstrap && bootstrap.Toast) {
      const t = new bootstrap.Toast(el, { delay: 3200 });
      t.show();
      el.addEventListener('hidden.bs.toast', () => el.remove());
    } else {
      setTimeout(() => el.remove(), 3200);
    }
  }

  function updateCartUI() {
    const cart = getCart();
    const totalCount = cart.reduce((sum, c) => sum + c.qty, 0);
    const totalPrice = cart.reduce((sum, c) => {
      const item = findItem(c.sku);
      return sum + (item ? item.price * c.qty : 0);
    }, 0);

    document.querySelectorAll('.js-cart-count').forEach(el => {
      el.textContent = totalCount;
    });

    const listEl = document.getElementById('cartItemsList');
    const summaryEl = document.getElementById('cartSummaryBlock');
    const subtotalEl = document.getElementById('cartSubtotal');
    const progressEl = document.getElementById('freeShippingBar');
    const shipMsgEl = document.getElementById('freeShippingMsg');

    if (listEl) {
      if (cart.length === 0) {
        listEl.innerHTML = `
          <div class="text-center py-5 text-muted">
            <i class="bi bi-vinyl fs-1 d-block mb-2 opacity-50"></i>
            <p class="mb-3">Váš košík je zatím prázdný.</p>
            <a href="katalog.html" class="btn btn-dark btn-sm">Prozkoumat katalog (55 titulů)</a>
          </div>`;
        if (summaryEl) summaryEl.classList.add('d-none');
      } else {
        listEl.innerHTML = cart.map(c => {
          const item = findItem(c.sku);
          if (!item) return '';
          return `
            <div class="sar-cart-item">
              <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.title)}">
              <div class="flex-grow-1 min-w-0">
                <div class="d-flex justify-content-between gap-2">
                  <div class="fw-semibold small text-truncate">${escapeHtml(item.title)}</div>
                  <button type="button" class="btn btn-link btn-sm p-0 text-muted js-cart-remove" data-sku="${escapeHtml(item.sku)}" aria-label="Odebrat"><i class="bi bi-x-lg"></i></button>
                </div>
                <div class="text-muted" style="font-size:0.75rem;">${escapeHtml(item.artist)} · ${escapeHtml(item.formatCat)}</div>
                <div class="d-flex justify-content-between align-items-center mt-2">
                  <div class="btn-group btn-group-sm" role="group" aria-label="Množství">
                    <button type="button" class="btn btn-outline-secondary js-cart-dec" data-sku="${escapeHtml(item.sku)}">−</button>
                    <span class="btn btn-outline-secondary disabled text-dark">${c.qty}</span>
                    <button type="button" class="btn btn-outline-secondary js-cart-inc" data-sku="${escapeHtml(item.sku)}">+</button>
                  </div>
                  <span class="fw-bold small">${formatCZK(item.price * c.qty)}</span>
                </div>
              </div>
            </div>`;
        }).join('');
        if (summaryEl) summaryEl.classList.remove('d-none');
      }
    }

    if (subtotalEl) subtotalEl.textContent = formatCZK(totalPrice);

    if (progressEl && shipMsgEl) {
      const pct = Math.min(100, Math.round((totalPrice / FREE_SHIPPING_THRESHOLD) * 100));
      progressEl.style.width = pct + '%';
      progressEl.setAttribute('aria-valuenow', pct);
      if (totalPrice >= FREE_SHIPPING_THRESHOLD) {
        progressEl.className = 'progress-bar bg-success';
        shipMsgEl.innerHTML = '<i class="bi bi-check-circle-fill text-success me-1"></i><strong>Máte dopravu zdarma!</strong>';
      } else {
        progressEl.className = 'progress-bar bg-dark';
        const diff = FREE_SHIPPING_THRESHOLD - totalPrice;
        shipMsgEl.innerHTML = `Do dopravy zdarma zbývá <strong>${formatCZK(diff)}</strong>.`;
      }
    }

    // Aktualizace živého přehledu na stránce objednavka.html
    if (typeof window.updateOrderSidebar === 'function') {
      window.updateOrderSidebar();
    }
  }

  function openDetailModal(sku) {
    const item = findItem(sku);
    const modalEl = document.getElementById('recordDetailModal');
    if (!item || !modalEl) return;

    document.getElementById('detailImg').src = item.img;
    document.getElementById('detailImg').alt = `${item.artist} – ${item.title}`;
    document.getElementById('detailSku').textContent = `${item.sku} · ${item.formatCat}`;
    document.getElementById('detailTitle').textContent = item.title;
    document.getElementById('detailArtist').textContent = item.artist;
    document.getElementById('detailPrice').textContent = formatCZK(item.price);
    document.getElementById('detailGenre').textContent = item.genre;
    document.getElementById('detailYear').textContent = item.year;
    document.getElementById('detailLabel').textContent = item.label;
    document.getElementById('detailCondition').textContent = item.condition;
    document.getElementById('detailPressing').textContent = item.pressing;
    document.getElementById('detailStock').innerHTML = item.stock > 3
      ? `<span class="badge text-bg-success"><i class="bi bi-check2 me-1"></i>Skladem (${item.stock} ks)</span>`
      : `<span class="badge text-bg-warning text-dark"><i class="bi bi-exclamation-circle me-1"></i>Poslední ${item.stock} ks</span>`;
    document.getElementById('detailDesc').textContent = item.desc;

    const trackWrap = document.getElementById('detailTracklistWrap');
    const tracksAEl = document.getElementById('detailTracksA');
    const tracksBEl = document.getElementById('detailTracksB');
    if (item.tracksA && item.tracksA.length > 0) {
      trackWrap.classList.remove('d-none');
      tracksAEl.innerHTML = item.tracksA.map(t => `<li class="list-group-item px-0 py-1 small bg-transparent">${escapeHtml(t)}</li>`).join('');
      tracksBEl.innerHTML = (item.tracksB || []).map(t => `<li class="list-group-item px-0 py-1 small bg-transparent">${escapeHtml(t)}</li>`).join('');
    } else {
      trackWrap.classList.add('d-none');
    }

    const addBtn = document.getElementById('detailAddToCartBtn');
    addBtn.dataset.sku = item.sku;

    const orderLink = document.getElementById('detailOrderLink');
    orderLink.href = `objednavka.html?sku=${encodeURIComponent(item.sku)}`;

    if (window.bootstrap && bootstrap.Modal) {
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
  }

  function renderRecordCard(item) {
    let badgeHtml = '';
    if (item.isStaffPick) {
      badgeHtml = '<span class="sar-cover-badge pick">Tip týmu</span>';
    } else if (item.formatCat.startsWith('Bazar')) {
      badgeHtml = `<span class="sar-cover-badge used">${escapeHtml(item.condition.split(' ')[0])}</span>`;
    } else if (item.isNew) {
      badgeHtml = '<span class="sar-cover-badge">Novinka</span>';
    }
    return `
      <div class="col-6 col-md-4 col-lg-3">
        <article class="sar-product-card">
          <div class="sar-cover-wrap js-open-detail" data-sku="${escapeHtml(item.sku)}">
            ${badgeHtml}
            <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.artist)} – ${escapeHtml(item.title)}" loading="lazy">
          </div>
          <div class="sar-product-body">
            <h3 class="sar-product-title js-open-detail" data-sku="${escapeHtml(item.sku)}">${escapeHtml(item.title)}</h3>
            <div class="sar-product-artist">${escapeHtml(item.artist)}</div>
            <div class="sar-product-meta">
              <span class="text-muted">${escapeHtml(item.formatCat)}</span>
              <span class="sar-product-price">${formatCZK(item.price)}</span>
            </div>
            <div class="sar-product-actions">
              <button type="button" class="btn btn-dark btn-sm flex-grow-1 js-add-cart" data-sku="${escapeHtml(item.sku)}">
                <i class="bi bi-bag-plus me-1"></i>Koupit
              </button>
              <button type="button" class="btn btn-outline-secondary btn-sm js-open-detail" data-sku="${escapeHtml(item.sku)}" title="Zobrazit detail">
                <i class="bi bi-eye"></i>
              </button>
            </div>
          </div>
        </article>
      </div>`;
  }

  // Globální delegace kliknutí
  document.addEventListener('click', function (e) {
    const addBtn = e.target.closest('.js-add-cart');
    if (addBtn) {
      addToCart(addBtn.dataset.sku, 1);
      return;
    }
    const detailBtn = e.target.closest('.js-open-detail');
    if (detailBtn) {
      e.preventDefault();
      openDetailModal(detailBtn.dataset.sku);
      return;
    }
    const incBtn = e.target.closest('.js-cart-inc');
    if (incBtn) {
      changeQty(incBtn.dataset.sku, 1);
      return;
    }
    const decBtn = e.target.closest('.js-cart-dec');
    if (decBtn) {
      changeQty(decBtn.dataset.sku, -1);
      return;
    }
    const remBtn = e.target.closest('.js-cart-remove');
    if (remBtn) {
      removeFromCart(remBtn.dataset.sku);
      return;
    }
    const clearBtn = e.target.closest('#clearCartBtn');
    if (clearBtn) {
      clearCart();
      showToast('Košík byl vyprázdněn.', 'secondary');
      return;
    }
  });

  // Vyhledávací formuláře v hlavičce (desktop i mobil)
  document.addEventListener('submit', function (e) {
    if (e.target.matches('.js-header-search')) {
      e.preventDefault();
      const input = e.target.querySelector('input[type="search"]');
      const q = (input ? input.value : '').trim();
      const isCatalog = window.location.pathname.endsWith('katalog.html');
      if (isCatalog && window.sarCatalogTable) {
        window.sarCatalogTable.search(q).draw();
        const tbl = document.getElementById('catalogTable');
        if (tbl) tbl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.location.href = q ? `katalog.html?q=${encodeURIComponent(q)}` : 'katalog.html';
      }
      return;
    }
    if (e.target.matches('.js-newsletter-form')) {
      e.preventDefault();
      const emailInput = e.target.querySelector('input[type="email"]');
      const email = emailInput ? emailInput.value.trim() : '';
      if (!email) return;
      showToast(`<i class="bi bi-envelope-check me-1"></i>Děkujeme! E-mail <strong>${escapeHtml(email)}</strong> byl přihlášen k odběru novinek.`, 'success');
      e.target.reset();
      return;
    }
    if (e.target.matches('#accountLoginForm')) {
      e.preventDefault();
      const mail = e.target.querySelector('input[type="email"]').value.trim();
      const modalEl = document.getElementById('accountModal');
      if (modalEl && window.bootstrap) bootstrap.Modal.getInstance(modalEl)?.hide();
      showToast(`Vítejte zpět, <strong>${escapeHtml(mail)}</strong> (ukázkové přihlášení).`, 'success');
      e.target.reset();
    }
    if (e.target.matches('#accountRegForm')) {
      e.preventDefault();
      const mail = e.target.querySelector('input[type="email"]').value.trim();
      const modalEl = document.getElementById('accountModal');
      if (modalEl && window.bootstrap) bootstrap.Modal.getInstance(modalEl)?.hide();
      showToast(`Účet pro <strong>${escapeHtml(mail)}</strong> byl úspěšně vytvořen.`, 'success');
      e.target.reset();
    }
  });

  // Export pomocných funkcí
  window.SideA = {
    formatCZK,
    findItem,
    getCart,
    addToCart,
    clearCart,
    openDetailModal,
    renderRecordCard,
    showToast,
    escapeHtml
  };

  document.addEventListener('DOMContentLoaded', function () {
    updateCartUI();
  });
})();
