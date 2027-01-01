/**
 * Flanel Ceria - Catalog App
 * Handles product loading, search/filter, and product detail modal.
 */
(() => {
  'use strict';

  // ====== CONFIG ======
  // Ganti nomor ini dengan nomor WhatsApp bisnis Anda (format internasional, tanpa +/spasi).
  const WA_NUMBER = '6281234567890';

  // ====== STATE ======
  let products = [];
  let activeProductId = null;
  let lastFocusEl = null;

  // ====== ELEMENTS ======
  const grid = document.getElementById('productGrid');
  const searchInput = document.getElementById('searchInput');
  const ageFilter = document.getElementById('ageFilter');
  const resultCount = document.getElementById('resultCount');
  const emptyState = document.getElementById('emptyState');
  const resetBtn = document.getElementById('resetFilters');

  const modal = document.getElementById('productModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalClose = document.getElementById('modalClose');
  const modalImage = document.getElementById('modalImage');
  const modalAge = document.getElementById('modalAge');
  const modalTitle = document.getElementById('modalTitle');
  const modalPrice = document.getElementById('modalPrice');
  const modalBenefit = document.getElementById('modalBenefit');
  const modalSize = document.getElementById('modalSize');
  const modalWa = document.getElementById('modalWa');

  // ====== UTILITIES ======
  function formatPrice(value) {
    const number = Number(value) || 0;
    return 'Rp ' + number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalize(str) {
    return String(str)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // strip accents if any
      .replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function buildWaLink(productName) {
    const message = `Halo Flanel Ceria, saya tertarik dengan produk "${productName}". Apakah masih tersedia?`;
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function debounce(fn, delay) {
    let timer = null;
    return function (...args) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function getProductById(id) {
    return products.find((p) => p.id === id) || null;
  }

  // ====== RENDER ======
  function renderSkeletons(count = 6) {
    const items = [];
    for (let i = 0; i < count; i++) {
      items.push(`
        <article class="product-card skeleton-card" aria-hidden="true">
          <div class="card-media">
            <div class="skeleton"></div>
          </div>
          <div class="card-body">
            <div class="skeleton skeleton-line title"></div>
            <div class="skeleton skeleton-line price"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line medium"></div>
            <div class="skeleton skeleton-line btn"></div>
          </div>
        </article>
      `);
    }
    grid.innerHTML = items.join('');
  }

  function renderProducts(list) {
    if (!list.length) {
      grid.innerHTML = '';
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    grid.innerHTML = list.map((product) => {
      const name = escapeHTML(product.nama);
      const age = escapeHTML(product.usia);
      const benefit = escapeHTML(product.manfaat);
      const price = formatPrice(product.harga);
      const photo = escapeHTML(product.foto);
      const id = escapeHTML(product.id);

      return `
        <article class="product-card" data-id="${id}">
          <div class="card-media">
            <img
              src="${photo}"
              alt="${name}"
              loading="lazy"
              decoding="async"
              width="600"
              height="540"
            >
            <span class="card-age">${age}</span>
          </div>
          <div class="card-body">
            <h3 class="card-name">${name}</h3>
            <p class="card-price">${price}</p>
            <p class="card-benefit">${benefit}</p>
            <div class="card-footer">
              <button type="button" class="card-action" data-action="detail" data-id="${id}" aria-label="Lihat detail ${name}">
                <span>Lihat detail</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function updateResultCount(visible, total) {
    const label = visible === 1 ? 'produk' : 'produk';
    if (visible === total) {
      resultCount.textContent = `Menampilkan ${visible} ${label}`;
    } else {
      resultCount.textContent = `Menampilkan ${visible} dari ${total} ${label}`;
    }
  }

  // ====== FILTER ======
  function applyFilters() {
    const query = normalize(searchInput.value);
    const ageValue = ageFilter.value;

    const filtered = products.filter((product) => {
      const matchesAge = ageValue === 'all' ? true : product.usia === ageValue;
      if (!matchesAge) return false;

      if (!query) return true;

      const haystack = normalize(
        `${product.nama} ${product.manfaat} ${product.usia} ${product.ukuran}`
      );
      return haystack.indexOf(query) !== -1;
    });

    renderProducts(filtered);
    updateResultCount(filtered.length, products.length);
  }

  const applyFiltersDebounced = debounce(applyFilters, 180);

  // ====== MODAL ======
  function openModal(productId) {
    const product = getProductById(productId);
    if (!product) return;

    activeProductId = productId;
    lastFocusEl = document.activeElement;

    modalImage.src = product.foto;
    modalImage.alt = product.nama;
    modalAge.textContent = product.usia;
    modalTitle.textContent = product.nama;
    modalPrice.textContent = formatPrice(product.harga);
    modalBenefit.textContent = product.manfaat;
    modalSize.textContent = product.ukuran;
    modalWa.href = buildWaLink(product.nama);

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    // Focus close button for keyboard users
    window.requestAnimationFrame(() => {
      modalClose.focus({ preventScroll: true });
    });
  }

  function closeModal() {
    if (!modal.classList.contains('is-open')) return;

    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');

    // Clear image to avoid showing previous product flash on next open
    modalImage.removeAttribute('src');
    modalImage.alt = '';

    activeProductId = null;

    // Restore focus
    if (lastFocusEl && typeof lastFocusEl.focus === 'function') {
      lastFocusEl.focus({ preventScroll: true });
    }
  }

  function handleModalKeydown(event) {
    if (!modal.classList.contains('is-open')) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }

    // Simple focus trap
    if (event.key === 'Tab') {
      const focusable = modal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const focusables = Array.prototype.filter.call(focusable, (el) => {
        return !el.disabled && el.offsetParent !== null;
      });
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
  }

  // ====== EVENTS ======
  function bindEvents() {
    searchInput.addEventListener('input', applyFiltersDebounced);
    ageFilter.addEventListener('change', applyFilters);

    resetBtn.addEventListener('click', () => {
      searchInput.value = '';
      ageFilter.value = 'all';
      applyFilters();
      searchInput.focus({ preventScroll: true });
    });

    // Event delegation for product cards
    grid.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-action="detail"]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      if (id) openModal(id);
    });

    // Also allow clicking the card image/name area to open detail
    grid.addEventListener('click', (event) => {
      // Skip if click was on the detail button (handled above)
      if (event.target.closest('[data-action="detail"]')) return;
      const card = event.target.closest('.product-card[data-id]');
      if (!card) return;
      // Only trigger when clicking media or title area, not empty padding
      const inMedia = event.target.closest('.card-media');
      const inName = event.target.closest('.card-name');
      if (inMedia || inName) {
        openModal(card.getAttribute('data-id'));
      }
    });

    modalBackdrop.addEventListener('click', closeModal);
    modalClose.addEventListener('click', closeModal);
    document.addEventListener('keydown', handleModalKeydown);
  }

  // ====== INIT ======
  async function loadProducts() {
    renderSkeletons(6);
    try {
      const res = await fetch('products.json', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error('Gagal memuat data produk (' + res.status + ')');
      }
      const data = await res.json();
      if (!Array.isArray(data)) {
        throw new Error('Format data produk tidak valid.');
      }
      products = data;
      applyFilters();
    } catch (err) {
      console.error('Error loading products:', err);
      grid.innerHTML = '';
      emptyState.hidden = false;
      emptyState.innerHTML = `
        <div class="empty-icon" aria-hidden="true">⚠️</div>
        <h3>Gagal memuat produk</h3>
        <p>Periksa koneksi Anda lalu muat ulang halaman.</p>
        <button type="button" class="btn-secondary" id="retryLoad">Coba lagi</button>
      `;
      resultCount.textContent = 'Produk tidak dapat dimuat';
      const retry = document.getElementById('retryLoad');
      if (retry) retry.addEventListener('click', loadProducts);
    }
  }

  function init() {
    bindEvents();
    loadProducts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
