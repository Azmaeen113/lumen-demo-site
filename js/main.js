// Lumen site interactions (no dependencies). Every block is guarded so the
// same script runs on the homepage and all generated subpages.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---- nav background on scroll ----
  const nav = $('#nav');
  const onScroll = () => nav && nav.classList.toggle('is-scrolled', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- desktop dropdown menus (hover via CSS, click/keyboard here) ----
  const items = $$('.nav__item');
  const closeMenus = (except) =>
    items.forEach((it) => {
      if (it === except) return;
      it.classList.remove('is-open');
      $('button', it).setAttribute('aria-expanded', 'false');
    });
  items.forEach((it) => {
    const btn = $('button', it);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !it.classList.contains('is-open');
      closeMenus(it);
      it.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', () => closeMenus());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMenus();
      setMobile(false);
    }
  });

  // ---- mobile menu ----
  const burger = $('.nav__burger');
  const setMobile = (open) => {
    if (!burger) return;
    document.body.classList.toggle('mnav-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger && burger.addEventListener('click', () => setMobile(!document.body.classList.contains('mnav-open')));
  $$('.mnav a').forEach((a) => a.addEventListener('click', () => setMobile(false)));
  addEventListener('resize', () => innerWidth > 900 && setMobile(false));

  // ---- count-up numbers ----
  const fmt = (el, v) => {
    const dec = +(el.dataset.dec || 0);
    const num = el.dataset.plain !== undefined ? v.toFixed(dec) : v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    el.textContent = (el.dataset.prefix || '') + num + (el.dataset.suffix || '');
  };
  const countUp = (el) => {
    const target = +el.dataset.count;
    if (reduce) return fmt(el, target);
    const from = el.dataset.plain !== undefined ? target - 12 : 0;
    const t0 = performance.now();
    const dur = 1600;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      fmt(el, from + (target - from) * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // ---- reveal on scroll (staggered per parent) ----
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
        el.style.transitionDelay = `${Math.min(6, Math.max(0, sibs.indexOf(el))) * 70}ms`;
        el.classList.add('is-in');
        $$('[data-count]', el).forEach(countUp);
        if (el.matches('[data-count]')) countUp(el);
        io.unobserve(el);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  $$('.reveal').forEach((el) => io.observe(el));

  // ---- hero: rolling balance that earns every second (homepage) ----
  const balEl = $('#balance');
  if (balEl) {
    const earnedEl = $('#earned');
    let balance = 9128.74;
    let earned = 1.0284;
    const makeRoll = (cls = '') => {
      const r = document.createElement('span');
      r.className = 'roll ' + cls;
      const col = document.createElement('span');
      for (let i = 0; i <= 9; i++) {
        const d = document.createElement('span');
        d.textContent = i;
        col.appendChild(d);
      }
      r.appendChild(col);
      return r;
    };
    let rolls = [];
    const renderBalance = () => {
      const [int, cents] = balance.toFixed(2).split('.');
      const chars = ['$', ...Number(int).toLocaleString('en-US'), '.', ...cents];
      if (rolls.length !== chars.length) {
        balEl.textContent = '';
        rolls = chars.map((ch, i) => {
          const small = i >= chars.length - 3;
          if (/\d/.test(ch)) return balEl.appendChild(makeRoll(small ? 'small' : ''));
          const s = document.createElement('span');
          s.textContent = ch;
          if (small) s.className = 'small';
          return balEl.appendChild(s);
        });
      }
      chars.forEach((ch, i) => {
        if (/\d/.test(ch)) rolls[i].firstChild.style.transform = `translateY(${-ch * 1.1}em)`;
      });
    };
    renderBalance();
    if (!reduce) {
      setInterval(() => {
        const inc = 0.01 + Math.random() * 0.02;
        balance += inc;
        earned += inc / 7;
        renderBalance();
        earnedEl.textContent = earned.toFixed(4);
      }, 1400);
    }
  }

  // weekly bars
  const bars = $('#bars');
  if (bars) {
    const heights = [34, 46, 41, 58, 52, 70, 92];
    heights.forEach(() => bars.appendChild(document.createElement('i')));
    setTimeout(() => [...bars.children].forEach((b, i) => {
      b.style.transitionDelay = `${i * 80}ms`;
      b.style.height = heights[i] + '%';
    }), 600);
  }

  // ---- partner carousel ----
  const car = $('#carousel');
  if (car) {
    const [prev, next] = $$('.cbtn');
    const sync = () => {
      const start = car.scrollLeft < 8;
      const end = car.scrollLeft + car.clientWidth > car.scrollWidth - 8;
      prev.disabled = start;
      next.disabled = end;
      car.classList.toggle('at-mid', !start && !end);
      car.classList.toggle('at-end', end);
    };
    const step = () => car.firstElementChild.offsetWidth + 20;
    [prev, next].forEach((b) => b.addEventListener('click', () => car.scrollBy({ left: +b.dataset.dir * step(), behavior: 'smooth' })));
    car.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    sync();
  }

  // ---- stablecoin growth chart (homepage) ----
  const svg = $('#chart');
  if (svg) {
    const NS = 'http://www.w3.org/2000/svg';
    const W = 1152, L = 55, T = 12, B = 390;
    // illustrative yearly balances, 2021-2026 (not real data)
    const lumen = [10000, 10700, 11060, 11400, 11960, 12340];
    const tbill = [10000, 10030, 10110, 10570, 11160, 11840];
    const save = [10000, 10010, 10030, 10060, 10100, 10150];
    const x = (i) => L + (i / 5) * (W - L);
    const y = (v) => B - ((v - 10000) / 3000) * (B - T);
    const el = (tag, attrs, text) => {
      const n = document.createElementNS(NS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (text) n.textContent = text;
      return n;
    };
    const grid = el('g', { class: 'grid' });
    for (let v = 10000; v <= 13000; v += 1000) {
      grid.append(el('line', { x1: L, x2: W, y1: y(v), y2: y(v) }), el('text', { x: 0, y: y(v) + 6, class: 'ylab' }, `$${v / 1000}k`));
    }
    for (let i = 0; i <= 5; i++) {
      grid.append(el('text', { x: x(i), y: B + 38, class: 'xlab', 'text-anchor': i === 0 ? 'start' : i === 5 ? 'end' : 'middle' }, 2021 + i));
    }
    const defs = el('defs', {});
    defs.innerHTML = '<linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#998fff" stop-opacity=".28"/><stop offset=".45" stop-color="#e6c8fb" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
    svg.append(defs, grid);
    // smooth curve through the yearly points
    const d = (arr) => arr.map((v, i) => {
      if (!i) return `M${x(0)} ${y(v)}`;
      const slope = (k) => (y(arr[Math.min(5, k + 1)]) - y(arr[Math.max(0, k - 1)])) / 6;
      const w = (W - L) / 15;
      return `C${x(i - 1) + w} ${y(arr[i - 1]) + slope(i - 1)} ${x(i) - w} ${y(v) - slope(i)} ${x(i)} ${y(v)}`;
    }).join(' ');
    svg.append(el('path', { class: 'area', d: `${d(lumen)} L${W} ${B} L${L} ${B}Z`, fill: 'url(#areaG)' }));
    [[save, '#a09ea3'], [tbill, '#6d6a70'], [lumen, '#998fff']].forEach(([arr, c]) => {
      const p = el('path', { class: 'line', d: d(arr), stroke: c });
      svg.append(p);
      p.style.setProperty('--len', Math.ceil(p.getTotalLength() + 4));
      const end = arr[5];
      const pill = el('g', { class: 'pill' });
      pill.append(el('rect', { x: W - 85, y: y(end) - 15, width: 84, height: 30, rx: 15, fill: c }), el('text', { x: W - 43, y: y(end) + 7 }, `$${end.toLocaleString('en-US')}`));
      svg.append(pill);
    });
    new IntersectionObserver((es, o) => {
      if (es[0].isIntersecting) { svg.classList.add('is-drawn'); o.disconnect(); }
    }, { threshold: 0.3 }).observe(svg);
  }

  // ---- smooth FAQ / accordion open-close ----
  $$('.qa').forEach((qa) => {
    const body = $('.qa__body', qa);
    $('summary', qa).addEventListener('click', (e) => {
      if (reduce) return;
      e.preventDefault();
      if (qa.open) {
        const a = body.animate([{ height: body.offsetHeight + 'px' }, { height: '0px' }], { duration: 300, easing: 'ease-out' });
        a.onfinish = () => { qa.open = false; };
      } else {
        qa.open = true;
        body.animate([{ height: '0px' }, { height: body.offsetHeight + 'px' }], { duration: 350, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    });
  });

  // ---- filter chips (blog, case studies, careers) ----
  $$('.filters').forEach((bar) => {
    const scope = bar.parentElement;
    $$('.filter', bar).forEach((b) =>
      b.addEventListener('click', () => {
        $$('.filter', bar).forEach((x) => x.classList.toggle('is-on', x === b));
        const f = b.dataset.filter;
        $$('[data-tag]', scope).forEach((card) => {
          card.hidden = f !== '*' && card.dataset.tag !== f;
        });
      })
    );
  });

  // ---- page search (docs, FAQs, forum): filters visible text blocks ----
  $$('[data-search]').forEach((input) => {
    const targets = $$('.qa, .tcard, .row, .post, .dcard, .gtopic');
    const run = () => {
      const q = input.value.trim().toLowerCase();
      targets.forEach((t) => { t.hidden = !!q && !t.textContent.toLowerCase().includes(q); });
      $$('.ifaq section').forEach((s) => { s.hidden = !$('.qa:not([hidden])', s); });
      const none = $('[data-none]');
      if (none) none.hidden = targets.some((t) => !t.hidden);
    };
    input.addEventListener('input', run);
    const asked = new URLSearchParams(location.search).get('q');
    if (asked) { input.value = asked; run(); }
  });

  // ---- select filter (policy, forum) ----
  $$('[data-filter-select]').forEach((sel) =>
    sel.addEventListener('change', () => $$('[data-tag]').forEach((el) => { el.hidden = sel.value !== '*' && el.dataset.tag !== sel.value; }))
  );

  // ---- forum sorting ----
  $$('[data-sort]').forEach((b) =>
    b.addEventListener('click', () => {
      $$('[data-sort]').forEach((o) => o.classList.toggle('is-on', o === b));
      const key = b.dataset.sort;
      const by = { days: (a, c) => a.dataset.days - c.dataset.days, views: (a, c) => c.dataset.views - a.dataset.views, cat: (a, c) => a.dataset.cat.localeCompare(c.dataset.cat) }[key];
      $('.glist').append(...$$('.gtopic').sort(by));
    })
  );

  // ---- blog page numbers, kept in step with the topic filter ----
  const pager = $('[data-pager]');
  if (pager) {
    const PER_PAGE = 10;
    const rows = $$('.brow');
    let page = 0;
    const draw = () => {
      const tag = $('.filter.is-on').dataset.filter;
      const list = rows.filter((r) => tag === '*' || r.dataset.tag === tag);
      const pages = Math.ceil(list.length / PER_PAGE);
      rows.forEach((r) => { r.hidden = true; });
      list.slice(page * PER_PAGE, (page + 1) * PER_PAGE).forEach((r) => { r.hidden = false; });
      pager.hidden = pages < 2;
      const button = (label, to, name) => `<button type="button" data-to="${to}" aria-label="${name}"${to === page ? ' aria-current="page"' : ''}${to < 0 || to >= pages ? ' disabled' : ''}>${label}</button>`;
      pager.innerHTML = button('‹', page - 1, 'Previous page') + Array.from({ length: pages }, (_, i) => button(i + 1, i, `Page ${i + 1}`)).join('') + button('›', page + 1, 'Next page');
    };
    $$('.filter').forEach((f) => f.addEventListener('click', () => { page = 0; draw(); }));
    pager.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      page = +b.dataset.to;
      draw();
      $('.blist').scrollIntoView();
    });
    draw();
  }

  // ---- highlight the current section in a side menu ----
  $$('[data-spy]').forEach((nav) => {
    const links = $$('a', nav);
    const secs = links.map((a) => $(a.getAttribute('href')));
    const mark = () => {
      let at = 0;
      secs.forEach((s, i) => { if (!s.hidden && s.getBoundingClientRect().top < innerHeight * 0.4) at = i; });
      links.forEach((a, i) => a.classList.toggle('is-on', i === at));
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
  });

  // ---- insights: switch the chart between metrics ----
  const metricBox = $('[data-metrics]');
  if (metricBox) {
    const data = JSON.parse(metricBox.dataset.metrics);
    $$('[data-m]').forEach((b) =>
      b.addEventListener('click', () => {
        $$('[data-m]').forEach((o) => { o.classList.toggle('is-on', o === b); o.setAttribute('aria-pressed', String(o === b)); });
        const [name, total, values, suffix] = data[b.dataset.m];
        $('[data-m-val]').textContent = total;
        $('[data-m-name]').textContent = name;
        const max = Math.max(...values);
        $$('.ichart__b > div').forEach((col, i) => {
          $('span', col).textContent = `$${values[i]}${suffix}`;
          $('i', col).style.height = `${(values[i] / max) * 100}%`;
        });
      })
    );
  }

  // ---- open a folded item when a link points at it ----
  const openTarget = () => { const t = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (t && t.tagName === 'DETAILS') t.open = true; };
  addEventListener('hashchange', openTarget);
  openTarget();

  // ---- demo forms (never send anything) ----
  $$('[data-demo-form]').forEach((f) =>
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      $('.cform__ok', f).hidden = false;
      f.reset();
    })
  );

  // ---- verify contact (demo allowlist) ----
  const OFFICIAL = ['lumen.example', '@lumenprotocol', 'support@lumen.example', 'partners@lumen.example', 'press@lumen.example', 'security@lumen.example'];
  $$('[data-verify]').forEach((f) =>
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('input', f).value.trim().toLowerCase();
      const ok = OFFICIAL.some((o) => v === o || v.endsWith('.' + o) || v.endsWith('@' + o));
      const out = $('.verify__out', f);
      out.hidden = false;
      out.className = 'verify__out ' + (ok ? 'is-ok' : 'is-bad');
      out.textContent = ok
        ? `✓ "${v}" is an official Lumen contact.`
        : `✕ "${v}" is not an official Lumen contact. Do not share keys or send funds.`;
    })
  );

  // ---- cookie popup: opened by Manage Analytics in the footer, choice stays in this browser ----
  const openCookies = () => {
    const old = $('.cookie');
    if (old) return $('button', old).focus();
    const box = document.createElement('div');
    box.className = 'cookie';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Cookie choices');
    box.innerHTML = `<p>We use cookies to improve your visit, tailor content and understand our traffic. <a href="${document.body.dataset.root || ''}pages/legal.html#cookies">Cookie Policy</a></p><div><button type="button" data-allow="1">Accept All</button><button type="button">Deny All</button></div>`;
    document.body.append(box);
    const close = () => { box.remove(); removeEventListener('keydown', onKey); };
    const onKey = (e) => e.key === 'Escape' && close();
    addEventListener('keydown', onKey);
    $$('button', box).forEach((b) => b.addEventListener('click', () => {
      const allow = !!b.dataset.allow;
      // same shape as the preferences page: necessary, performance, product, marketing
      try { localStorage.setItem('lumen-analytics', JSON.stringify([true, allow, allow, allow])); } catch {}
      $$('.toggles input:not(:disabled)').forEach((c) => { c.checked = allow; });
      close();
    }));
    $('button', box).focus();
  };
  $$('.footer a[href$="analytics.html"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); openCookies(); }));

  // ---- analytics preferences (stored only in this browser) ----
  const tog = $('.toggles');
  if (tog) {
    const boxes = $$('input[type=checkbox]', tog);
    try {
      const saved = JSON.parse(localStorage.getItem('lumen-analytics') || 'null');
      if (saved) boxes.forEach((b, i) => { if (!b.disabled) b.checked = !!saved[i]; });
    } catch {}
    $('[data-save]', tog).addEventListener('click', () => {
      try { localStorage.setItem('lumen-analytics', JSON.stringify(boxes.map((b) => b.checked))); } catch {}
      $('.cform__ok', tog).hidden = false;
    });
  }

  // ---- copy helpers (code blocks, brand colors) ----
  const copy = (text, btn, label) => {
    navigator.clipboard?.writeText(text).then(() => {
      const old = btn.dataset.label || btn.textContent;
      btn.dataset.label = old;
      if (label) { btn.textContent = label; setTimeout(() => (btn.textContent = old), 1200); }
      btn.classList.add('is-copied');
      setTimeout(() => btn.classList.remove('is-copied'), 1200);
    }).catch(() => {});
  };
  $$('.codebox__copy').forEach((b) => b.addEventListener('click', () => copy($('code', b.closest('.codebox')).textContent, b, 'Copied')));
  $$('.swatch').forEach((b) => b.addEventListener('click', () => copy(b.dataset.copy, b)));
  $$('[data-copy-text]').forEach((b) => b.addEventListener('click', () => copy(b.dataset.copyText, $('span', b), 'Copied')));
  const copyPage = $('[data-copy-page]');
  copyPage && copyPage.addEventListener('click', () => copy($('.dmain').innerText, $('span', copyPage), 'Copied'));

  // ---- tabs (feature code samples, agent clients) ----
  $$('[data-tabs]').forEach((box) => {
    const tabs = $$('[role=tab]', box);
    const panels = $$('[role=tabpanel]', box);
    tabs.forEach((t, i) => t.addEventListener('click', () => {
      tabs.forEach((o, k) => { o.classList.toggle('is-on', k === i); o.setAttribute('aria-selected', String(k === i)); });
      panels.forEach((p, k) => { p.hidden = k !== i; });
    }));
  });

  // ---- Ctrl/Cmd+K focuses the page's search ----
  const docSearch = $('.dsearch input, .hsearch input, .itoc input, .gsearch input');
  docSearch && addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); docSearch.focus(); }
  });

  // ---- savings calculator (Lumen App page) ----
  const calc = $('[data-calc]');
  if (calc) {
    const RATE = 0.058 / 12;
    const money = (v) => '$' + Math.round(v).toLocaleString('en-US');
    const update = () => {
      const [amount, monthly, years] = ['amount', 'monthly', 'years'].map((k) => +$(`[data-in=${k}]`, calc).value);
      const n = years * 12, growth = (1 + RATE) ** n;
      const total = amount * growth + (monthly * (growth - 1)) / RATE;
      const show = { amount: money(amount), monthly: money(monthly), years, total: money(total), earned: money(total - amount - monthly * n) };
      for (const k in show) $(`[data-out=${k}]`, calc).textContent = show[k];
    };
    calc.addEventListener('input', update);
    update();
  }

  // ---- alert preview (Pulse page) ----
  const alertForm = $('[data-pulse]');
  if (alertForm) {
    const field = (k) => $(`[data-in=${k}]`, alertForm);
    const start = { rate: 6, health: 1.5, earn: 25 };
    const say = {
      rate: (v) => [`USDC rate is now ${(v + 0.1).toFixed(1)}%`, `It passed your level of ${v}%.`],
      health: (v) => [`Health factor is ${Math.max(0, v - 0.05).toFixed(2)}`, `It fell below your level of ${v}. Repay or add collateral.`],
      earn: (v) => [`You have earned $${v.toFixed(2)}`, 'Your savings reached the amount you set.'],
    };
    const show = () => {
      const [title, text] = say[field('type').value](+field('level').value || 0);
      $('[data-out=title]').textContent = title;
      $('[data-out=text]').textContent = text;
      $('[data-out=by]').textContent = field('by').value;
    };
    field('type').addEventListener('change', () => { field('level').value = start[field('type').value]; });
    alertForm.addEventListener('input', show);
    alertForm.addEventListener('submit', (e) => { e.preventDefault(); show(); const n = $('.pphone .note'); n.classList.remove('is-new'); void n.offsetWidth; n.classList.add('is-new'); });
  }
})();
