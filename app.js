/* Tenis Reggaeton · demo de tienda (datos de ejemplo) */
(function () {
  'use strict';

  var BRANDS = ['Nike', 'Adidas', 'Puma', 'New Balance', 'Reebok', 'Converse'];
  var SIZES = [22, 23, 24, 25, 26, 27, 28, 29, 30];
  var BRANCHES = ['Sucursal 1', 'Sucursal 2'];

  // Productos genéricos de muestra. Marca = solo texto de filtro.
  var P = [
    { n: 'Tenis urbano rojo',        b: 'Nike',        p: 1299, s: [23,24,25,26,27,28] },
    { n: 'Tenis urbano blanco',      b: 'Adidas',      p: 1199, s: [22,23,24,25,26] },
    { n: 'Tenis lona negro',         b: 'Converse',    p: 899,  s: [24,25,26,27,28,29,30] },
    { n: 'Tenis casual café',        b: 'Puma',        p: 1099, s: [25,26,27,28,29] },
    { n: 'Tenis lona gris',          b: 'Reebok', p: 949, s: [22,23,24,25] },
    { n: 'Tenis chunky mostaza',     b: 'New Balance', p: 1499, s: [23,24,25,26,27] },
    { n: 'Tenis piel negro',         b: 'Adidas',      p: 1399, s: [26,27,28,29,30] },
    { n: 'Tenis gamuza rosa',        b: 'Puma',        p: 1150, s: [22,23,24] },
    { n: 'Tenis plataforma blanco',  b: 'Nike',        p: 1599, s: [23,24,25,26,27,28] },
    { n: 'Tenis retro blanco y verde', b: 'New Balance', p: 1349, s: [25,26,27,28,29,30] },
    { n: 'Tenis retro tricolor',     b: 'Reebok',      p: 1250, s: [24,25,26,27] },
    { n: 'Tenis lona negro clásico', b: 'Converse',    p: 799,  s: [22,23,26,27,28,29,30] }
  ];
  P.forEach(function (p, i) { p.id = i + 1; p.img = 'img/p' + String(i + 1).padStart(2, '0'); });

  // Disponibilidad de MUESTRA por sucursal (determinista)
  function stockFor(branch, p, size) {
    if (p.s.indexOf(size) === -1) return 0;
    var k = (p.id * 7 + size * 3 + branch * 5) % 6;
    return k === 0 ? 0 : k;
  }
  function productStock(branch, p) {
    return p.s.reduce(function (a, s) { return a + stockFor(branch, p, s); }, 0);
  }

  var state = { brand: 'Todas', size: 'Todas', branch: 0 };
  var cart = load('tr_cart', []);
  state.branch = load('tr_branch', 0) === 1 ? 1 : 0;

  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var money = function (n) { return '$' + n.toLocaleString('es-MX'); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Chips de filtro ---------- */
  var brandChips = $('#brandChips'), sizeChips = $('#sizeChips');
  function chip(label, pressed, onClick) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = label;
    b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    b.addEventListener('click', onClick);
    return b;
  }
  ['Todas'].concat(BRANDS).forEach(function (b) {
    brandChips.appendChild(chip(b, b === state.brand, function () { state.brand = b; syncChips(); renderGrid(); }));
  });
  ['Todas'].concat(SIZES).forEach(function (s) {
    sizeChips.appendChild(chip(String(s), s === state.size, function () { state.size = s; syncChips(); renderGrid(); }));
  });
  function syncChips() {
    $$('#brandChips .chip').forEach(function (c) { c.setAttribute('aria-pressed', c.textContent === state.brand ? 'true' : 'false'); });
    $$('#sizeChips .chip').forEach(function (c) { c.setAttribute('aria-pressed', c.textContent === String(state.size) ? 'true' : 'false'); });
  }
  $('#clearFilters').addEventListener('click', function () { state.brand = 'Todas'; state.size = 'Todas'; syncChips(); renderGrid(); });

  /* ---------- Selector de sucursal (propio, no nativo) ---------- */
  $$('[data-branch-switch]').forEach(function (sw) {
    var thumb = document.createElement('span'); thumb.className = 'thumb'; thumb.setAttribute('aria-hidden', 'true');
    sw.appendChild(thumb);
    BRANCHES.forEach(function (name, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = name;
      b.addEventListener('click', function () { setBranch(i); });
      sw.appendChild(b);
    });
  });
  function setBranch(i) {
    state.branch = i; save('tr_branch', i);
    $$('[data-branch-switch]').forEach(function (sw) {
      sw.setAttribute('data-active', String(i));
      $$('button', sw).forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    });
    var card = $('#branchCard');
    $('#branchKicker').textContent = BRANCHES[i];
    card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
    $('#stockBranch').textContent = BRANCHES[i];
    renderGrid(); renderStock();
    if (modalProduct) updateModalSizes();
  }

  /* ---------- Catálogo ---------- */
  var grid = $('#grid');
  function matches(p) {
    if (state.brand !== 'Todas' && p.b !== state.brand) return false;
    if (state.size !== 'Todas' && stockFor(state.branch, p, state.size) === 0) return false;
    return true;
  }
  function renderGrid() {
    var list = P.filter(matches);
    grid.innerHTML = '';
    list.forEach(function (p) {
      var total = productStock(state.branch, p);
      var el = document.createElement('article');
      el.className = 'card reveal'; el.setAttribute('data-id', p.id);
      var sizesHtml = SIZES.map(function (s) {
        return '<span class="' + (stockFor(state.branch, p, s) > 0 ? 'on' : '') + '">' + s + '</span>';
      }).join('');
      el.innerHTML =
        '<div class="card-media">' +
          '<img src="' + p.img + '-480.webp" srcset="' + p.img + '-480.webp 480w, ' + p.img + '-800.webp 800w" sizes="(min-width:1100px) 290px, (min-width:760px) 31vw, 47vw" width="480" height="480" loading="lazy" decoding="async" alt="' + p.n + '">' +
          '<span class="card-glow"></span>' +
          '<span class="badge' + (total ? '' : ' out') + '">' + (total ? 'Disponible' : 'Agotado') + ' · ' + BRANCHES[state.branch] + '</span>' +
          '<button class="card-quick" type="button">Vista rápida</button>' +
        '</div>' +
        '<div class="card-body">' +
          '<p class="p-brand">' + p.b + '</p>' +
          '<h3 class="p-name">' + p.n + '</h3>' +
          '<p class="price">' + money(p.p) + ' <small class="ejemplo">Precio de ejemplo</small></p>' +
          '<div class="p-sizes" aria-label="Tallas de muestra">' + sizesHtml + '</div>' +
        '</div>';
      el.addEventListener('click', function () { openModal(p); });
      grid.appendChild(el);
    });
    $('#empty').hidden = list.length > 0;
    $('#resultCount').textContent = list.length + (list.length === 1 ? ' modelo' : ' modelos') + ' de muestra' +
      (state.size !== 'Todas' ? ' con talla ' + state.size + ' disponible en ' + BRANCHES[state.branch] : ' · ' + BRANCHES[state.branch]);
    initCardTilt();
    revealCards();
  }

  /* ---------- Stock por sucursal ---------- */
  function renderStock() {
    var ul = $('#stockList'); ul.innerHTML = '';
    P.slice(0, 6).forEach(function (p) {
      var total = productStock(state.branch, p);
      var cls = total === 0 ? 'no' : total < 6 ? 'low' : 'ok';
      var txt = total === 0 ? 'Agotado' : total < 6 ? 'Pocas piezas' : 'Disponible';
      var li = document.createElement('li');
      li.innerHTML = '<img src="' + p.img + '-480.webp" width="44" height="44" loading="lazy" alt="">' +
        '<div><div class="sn">' + p.n + '</div><div class="ss">' + p.b + ' · ' + total + ' piezas de ejemplo</div></div>' +
        '<span class="pill ' + cls + '">' + txt + '</span>';
      ul.appendChild(li);
    });
  }

  /* ---------- Ficha rápida ---------- */
  var modal = $('#modal'), modalProduct = null, modalSize = null, lastFocus = null;
  function openModal(p) {
    modalProduct = p; modalSize = null; lastFocus = document.activeElement;
    $('#mImg').src = p.img + '-800.webp'; $('#mImg').alt = p.n;
    $('#mBrand').textContent = p.b;
    $('#mName').textContent = p.n;
    $('#mPrice').textContent = money(p.p);
    updateModalSizes();
    modal.hidden = false; document.body.style.overflow = 'hidden';
    $('.x', modal).focus();
  }
  function updateModalSizes() {
    var box = $('#mSizes'); box.innerHTML = '';
    var p = modalProduct;
    var first = null;
    SIZES.forEach(function (s) {
      var st = stockFor(state.branch, p, s);
      var c = chip(String(s), modalSize === s, function () { modalSize = s; updateModalSizes(); });
      if (st === 0) c.disabled = true; else if (first === null) first = s;
      box.appendChild(c);
    });
    if (modalSize !== null && stockFor(state.branch, p, modalSize) === 0) modalSize = null;
    var msg = modalSize === null
      ? (first === null ? 'Sin tallas de muestra en ' : 'Elige una talla. Disponibilidad de muestra en ') + BRANCHES[state.branch] + '.'
      : 'Talla ' + modalSize + ': ' + stockFor(state.branch, p, modalSize) + ' piezas de ejemplo en ' + BRANCHES[state.branch] + '.';
    $('#mStock').textContent = msg;
    $('#mAdd').disabled = first === null;
  }
  function closeModal() { modal.hidden = true; document.body.style.overflow = ''; modalProduct = null; if (lastFocus) lastFocus.focus(); }
  $$('[data-close]', modal).forEach(function (b) { b.addEventListener('click', closeModal); });
  $('#mAdd').addEventListener('click', function () {
    if (!modalProduct) return;
    if (modalSize === null) { $('#mStock').textContent = 'Primero elige una talla disponible.'; return; }
    addToCart(modalProduct, modalSize);
    closeModal(); openCart();
  });

  /* ---------- Carrito de muestra ---------- */
  var drawer = $('#drawer');
  function addToCart(p, size) {
    var it = cart.find(function (c) { return c.id === p.id && c.size === size; });
    if (it) it.q += 1; else cart.push({ id: p.id, size: size, q: 1 });
    save('tr_cart', cart); renderCart(true);
  }
  function renderCart(bump) {
    var ul = $('#cartList'); ul.innerHTML = '';
    var items = 0, total = 0;
    cart.forEach(function (c, idx) {
      var p = P[c.id - 1]; if (!p) return;
      items += c.q; total += c.q * p.p;
      var li = document.createElement('li');
      li.innerHTML = '<img src="' + p.img + '-480.webp" width="64" height="64" loading="lazy" alt="">' +
        '<div><div class="ci-name">' + p.n + '</div><div class="ci-meta">' + p.b + ' · Talla MX ' + c.size + ' · ' + money(p.p) + ' <span class="ejemplo">Precio de ejemplo</span></div>' +
        '<div class="qty"><button type="button" data-dec aria-label="Quitar una pieza">−</button><span>' + c.q + '</span><button type="button" data-inc aria-label="Agregar una pieza">+</button></div></div>' +
        '<div class="ci-right"><b>' + money(c.q * p.p) + '</b><button type="button" class="rm" data-rm>Eliminar</button></div>';
      $('[data-inc]', li).addEventListener('click', function () { c.q += 1; save('tr_cart', cart); renderCart(); });
      $('[data-dec]', li).addEventListener('click', function () { c.q -= 1; if (c.q <= 0) cart.splice(idx, 1); save('tr_cart', cart); renderCart(); });
      $('[data-rm]', li).addEventListener('click', function () { cart.splice(idx, 1); save('tr_cart', cart); renderCart(); });
      ul.appendChild(li);
    });
    $('#cartEmpty').hidden = cart.length > 0;
    $('#cartItems').textContent = items;
    $('#cartTotal').textContent = money(total);
    var cc = $('#cartCount'); cc.textContent = items;
    if (bump) { cc.classList.remove('bump'); void cc.offsetWidth; cc.classList.add('bump'); }
  }
  function openCart() { drawer.hidden = false; document.body.style.overflow = 'hidden'; $('.x', drawer).focus(); }
  function closeCart() { drawer.hidden = true; document.body.style.overflow = ''; }
  $('#cartBtn').addEventListener('click', openCart);
  $$('[data-close-cart]').forEach(function (b) { b.addEventListener('click', closeCart); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!modal.hidden) closeModal(); if (!drawer.hidden) closeCart(); }
  });

  /* ---------- Animaciones (GSAP + ScrollTrigger + Lenis) ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function revealCards() {
    var cards = $$('#grid .card.reveal');
    if (!window.gsap || reduce) { cards.forEach(function (c) { c.style.opacity = 1; c.style.transform = 'none'; }); return; }
    gsap.fromTo(cards, { opacity: 0, y: 30, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .6, stagger: .05, ease: 'power3.out', overwrite: true });
  }
  function initCardTilt() {
    if (reduce || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    $$('#grid .card').forEach(function (card) {
      if (card.dataset.tilt) return; card.dataset.tilt = '1';
      var media = $('.card-media', card), img = $('img', media);
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        media.style.setProperty('--mx', (x * 100) + '%'); media.style.setProperty('--my', (y * 100) + '%');
        card.style.transform = 'perspective(900px) rotateX(' + ((.5 - y) * 10).toFixed(2) + 'deg) rotateY(' + ((x - .5) * 12).toFixed(2) + 'deg) translateY(-4px)';
        img.style.transform = 'scale(1.12) translate(' + ((.5 - x) * 14).toFixed(1) + 'px,' + ((.5 - y) * 14).toFixed(1) + 'px) rotate(-3deg)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; img.style.transform = ''; });
    });
  }

  function initMotion() {
    if (!window.gsap) { $$('.reveal').forEach(function (e) { e.style.opacity = 1; e.style.transform = 'none'; }); return; }
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    var lenis = null;
    if (window.Lenis && !reduce) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', function () { if (window.ScrollTrigger) ScrollTrigger.update(); });
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
    // anclas suaves
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href'); if (id.length < 2) return;
        var t = document.querySelector(id); if (!t) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(t, { offset: -60 }); else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      });
    });

    if (reduce) { $$('.reveal').forEach(function (e) { e.style.opacity = 1; e.style.transform = 'none'; }); return; }

    // Hero: títulos suben
    gsap.from('.hero-title .ln', { yPercent: 110, duration: 1, stagger: .12, ease: 'power4.out', delay: .1 });
    gsap.fromTo('.hero .reveal', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, stagger: .1, delay: .5, ease: 'power3.out' });
    gsap.from('.hero-photo', { scale: .8, rotate: -12, opacity: 0, duration: 1.2, delay: .3, ease: 'power3.out' });
    gsap.from('.hero-tag', { scale: 0, duration: .7, stagger: .15, delay: .9, ease: 'back.out(2)' });
    gsap.from('.hero-disc', { scale: 0, duration: 1.1, delay: .2, ease: 'power3.out' });

    if (window.ScrollTrigger) {
      // Parallax del hero al hacer scroll
      gsap.to('.hero-word', { yPercent: 30, xPercent: -8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero-photo', { yPercent: -12, rotate: 6, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero-disc', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.marquee-track', { xPercent: -12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

      $$('main .reveal').filter(function (e) { return !e.closest('#grid') && !e.closest('.hero'); }).forEach(function (e) {
        gsap.to(e, { opacity: 1, y: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: e, start: 'top 88%' } });
      });
    }
    initHeroTilt();
  }

  // Tilt 3D / parallax del hero con el puntero o el giroscopio-scroll en táctil
  function initHeroTilt() {
    var vis = $('#heroVisual'); if (!vis) return;
    var layers = $$('[data-depth]', vis);
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    function loop() {
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      layers.forEach(function (l) {
        var d = parseFloat(l.getAttribute('data-depth')) || 1;
        if (l.id === 'heroPhoto') {
          l.style.transform = 'rotateX(' + (-cy * 14 * d).toFixed(2) + 'deg) rotateY(' + (cx * 18 * d).toFixed(2) + 'deg) translate3d(' + (cx * 18 * d).toFixed(1) + 'px,' + (cy * 14 * d).toFixed(1) + 'px,0)';
        } else {
          l.style.transform = 'translate3d(' + (cx * 26 * d).toFixed(1) + 'px,' + (cy * 20 * d).toFixed(1) + 'px,0)' + (l.classList.contains('tag-a') ? ' rotate(8deg)' : l.classList.contains('tag-b') ? ' rotate(-6deg)' : '');
        }
      });
      if (Math.abs(tx - cx) > .001 || Math.abs(ty - cy) > .001) raf = requestAnimationFrame(loop); else raf = null;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      tx = (e.clientX / window.innerWidth - .5) * 2; ty = (e.clientY / window.innerHeight - .5) * 2; kick();
    }, { passive: true });
    // En táctil: ligera inclinación según el scroll dentro del hero
    if (window.ScrollTrigger) {
      ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: function (st) {
        if (!window.matchMedia('(hover:hover)').matches) { ty = -st.progress; tx = Math.sin(st.progress * Math.PI) * .6; kick(); }
      } });
    }
  }

  /* init */
  setBranch(state.branch);
  renderCart();
  if (document.readyState === 'complete') initMotion(); else window.addEventListener('load', initMotion);
})();
