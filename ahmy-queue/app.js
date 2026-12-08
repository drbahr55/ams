/**
 * احمي نفسك · طابور النشر
 * صفحة واحدة، من غير سيرفر ومن غير build: ملفات ثابتة على GitHub Pages.
 */

import { loadQueue } from './js/data.js?v=9';
import { PLATFORMS, PLATFORM_KEYS, progressText } from './js/platforms.js?v=9';
import { createStore } from './js/store.js?v=9';
import { buildCard } from './js/cards.js?v=9';
import { preload } from './js/share.js?v=9';
import { validateQueue } from './js/validate.js';
import { el, ar, onIdle, countdownText, ICONS } from './js/ui.js';

async function main() {
  const QUEUE = await loadQueue().catch(() => null);
  if (!QUEUE) {
    const list = document.getElementById('list');
    if (list) list.innerHTML = '<p class="boot-error">مش قادر أجيب بيانات الحلقات. اتأكد من النت وجرّب تحديث الصفحة.</p>';
    return;
  }

  const BUILD = 9;
  const BUILD_DATE = new Date('2026-12-08T12:00:00+02:00');
  const SLOT_HOUR = 21;

  const { ok: items } = validateQueue(QUEUE);
  const byOrderAsc = (a, b) => (a.order || 0) - (b.order || 0);
  const seriesIds = (QUEUE.series || []).map((s) => s.id);
  const extrasIds = (QUEUE.extras || []).map((s) => s.id);
  const series = items.filter((item) => seriesIds.indexOf(item.id) !== -1).sort(byOrderAsc);
  const extras = items.filter((item) => extrasIds.indexOf(item.id) !== -1).sort(byOrderAsc);
  const all = series.concat(extras);
  const ready = all.filter((item) => item.video && item.caption);

  const store = createStore(PLATFORM_KEYS);
  const nodes = {
    tabs: document.getElementById('tabs'),
    progText: document.getElementById('prog-text'),
    progPct: document.getElementById('prog-pct'),
    track: document.getElementById('prog-track'),
    fill: document.getElementById('prog-fill'),
    list: document.getElementById('list'),
    next: document.getElementById('next'),
    footMeta: document.getElementById('foot-meta'),
    install: document.getElementById('install')
  };

  /* ===== التحميل المسبق للفيديو ===== */
  const preloadQueue = [];
  let activePreloads = 0;
  const canPreload = typeof navigator.share === 'function';

  function pumpPreloads() {
    while (activePreloads < 2 && preloadQueue.length) {
      const item = preloadQueue.shift();
      activePreloads += 1;
      preload(item).catch(() => {}).finally(() => {
        activePreloads -= 1;
        pumpPreloads();
      });
    }
  }

  function watchPreload(card, item) {
    if (!canPreload) return;
    if (!('IntersectionObserver' in window)) {
      preloadQueue.push(item);
      onIdle(pumpPreloads);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        preloadQueue.push(item);
        pumpPreloads();
      });
    }, { rootMargin: '200px' });
    observer.observe(card);
  }

  /* ===== الهيدر ===== */
  function renderTabs() {
    nodes.tabs.innerHTML = '';
    PLATFORM_KEYS.forEach((key) => {
      const platform = PLATFORMS[key];
      const button = el('button', {
        className: 'tab',
        attrs: {
          type: 'button',
          role: 'tab',
          id: 'tab-' + key,
          'aria-selected': key === store.platform ? 'true' : 'false',
          'aria-controls': 'list'
        },
        html: platform.icon + '<span>' + platform.label + '</span>'
      });
      button.addEventListener('click', () => {
        if (store.platform === key) return;
        store.setPlatform(key);
        renderTabs();
        render();
        centerActiveTab('smooth');
      });
      nodes.tabs.appendChild(button);
    });
    markScrollable();

    nodes.tabs.onkeydown = (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      const current = PLATFORM_KEYS.indexOf(store.platform);
      const step = event.key === 'ArrowLeft' ? 1 : -1;
      const nextKey = PLATFORM_KEYS[(current + step + PLATFORM_KEYS.length) % PLATFORM_KEYS.length];
      store.setPlatform(nextKey);
      renderTabs();
      render();
      const active = document.getElementById('tab-' + nextKey);
      if (active) active.focus();
    };
  }

  function markScrollable() {
    const scrollable = nodes.tabs.scrollWidth - nodes.tabs.clientWidth > 4;
    nodes.tabs.classList.toggle('is-scroll', scrollable);
  }

  function centerActiveTab(behavior) {
    const active = document.getElementById('tab-' + store.platform);
    if (!active || !active.scrollIntoView) return;
    active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: behavior || 'auto' });
  }

  function renderProgress() {
    const done = ready.filter((item) => store.isPosted(item.id)).length;
    const total = ready.length;
    nodes.progText.textContent = progressText(store.platform, done, total);
    nodes.progPct.textContent = done > 0 ? ar(done) + '/' + ar(total) : '';
    nodes.track.setAttribute('aria-valuemax', String(total));
    nodes.track.setAttribute('aria-valuenow', String(done));
    nodes.fill.style.width = (total ? Math.round((done / total) * 100) : 0) + '%';
  }

  /* ===== الحلقة الجاية ===== */
  function slotTime(item) {
    if (!item.dateISO) return null;
    const date = new Date(item.dateISO + 'T00:00:00+02:00');
    date.setHours(SLOT_HOUR, 0, 0, 0);
    return date;
  }

  function renderNext() {
    const now = new Date();
    const upcoming = series
      .map((item) => ({ item, at: slotTime(item) }))
      .filter((entry) => entry.at && entry.at.getTime() > now.getTime())
      .sort((a, b) => a.at - b.at)[0];

    if (!upcoming) {
      nodes.next.hidden = true;
      nodes.next.innerHTML = '';
      return;
    }
    const sameDay = upcoming.at.toDateString() === now.toDateString();
    const when = sameDay ? 'النهاردة ٩ بالليل' : (upcoming.item.slot || '٩ بالليل');
    nodes.next.innerHTML = '';
    nodes.next.appendChild(el('span', { className: 'next-ico', html: ICONS.calendar }));
    nodes.next.appendChild(el('div', { className: 'next-body' }, [
      el('p', { className: 'next-label', text: 'الحلقة الجاية' }),
      el('p', { className: 'next-title', text: upcoming.item.title + ' · ' + when })
    ]));
    nodes.next.appendChild(el('span', { className: 'next-count', text: countdownText(upcoming.at - now) }));
    nodes.next.hidden = false;
  }

  /* ===== القايمة ===== */
  function groupBlock(title, subtitle, groupItems) {
    const group = el('section', { className: 'group' }, [
      el('div', { className: 'group-head' }, [
        el('h2', { className: 'group-title', text: title }),
        el('span', { className: 'group-sub', text: subtitle })
      ])
    ]);
    groupItems.forEach((item) => {
      group.appendChild(buildCard(item, { store, onPosted: refresh, watchPreload }));
    });
    return group;
  }

  /* ===== ترتيب القايمة ===== */
  // القاعدة في مكان واحد: الحلقة اللي اترفعت على التلاتة دول بتنزل تحت، والباقي فوق.
  const DONE_PLATFORMS = ['facebook', 'tiktok', 'youtube'];

  function doneEverywhere(item) {
    return DONE_PLATFORMS.every((key) => store.postedOn(key, item.id));
  }

  function splitByDone(list) {
    const pending = [];
    const done = [];
    list.forEach((item) => (doneEverywhere(item) ? done : pending).push(item));
    pending.sort(byOrderAsc);
    done.sort(byOrderAsc);
    return { pending, done };
  }

  function countLabel(count, forms) {
    if (count === 1) return forms.one;
    if (count === 2) return forms.two;
    if (count <= 10) return ar(count) + ' ' + forms.few;
    return ar(count) + ' ' + forms.many;
  }

  const EPISODE_WORDS = { one: 'حلقة واحدة', two: 'حلقتين', few: 'حلقات', many: 'حلقة' };
  const CLIP_WORDS = { one: 'فيديو واحد', two: 'فيديوين', few: 'فيديوهات', many: 'فيديو' };

  function renderList() {
    nodes.list.innerHTML = '';
    const main = splitByDone(series);
    nodes.list.appendChild(groupBlock('السلسلة', countLabel(main.pending.length, EPISODE_WORDS) + ' جاهزة', main.pending));
    if (extras.length) {
      const other = splitByDone(extras);
      if (other.pending.length) {
        nodes.list.appendChild(groupBlock('مقاطع تانية', countLabel(other.pending.length, CLIP_WORDS) + ' جاهزة', other.pending));
      }
      if (other.done.length) {
        nodes.list.appendChild(groupBlock('نزلت على كل المنصات', countLabel(other.done.length, CLIP_WORDS), other.done, 'group-done'));
      }
    }
    if (main.done.length) {
      nodes.list.appendChild(groupBlock('نزلت على كل المنصات', countLabel(main.done.length, EPISODE_WORDS), main.done, 'group-done'));
    }
  }

  function render() {
    renderProgress();
    renderList();
  }

  /** بعد أي تعليم كمرفوع: نحدّث العدّاد ونعيد ترتيب القايمة من غير ما نفقد مكانه في الصفحة. */
  function refresh() {
    const y = window.scrollY;
    renderProgress();
    renderList();
    window.scrollTo(0, y);
  }

  /* ===== التثبيت على الشاشة ===== */
  let installPrompt = null;
  if (nodes.install) {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      installPrompt = event;
      if (!store.installDismissed) nodes.install.hidden = false;
    });
    nodes.install.addEventListener('click', async () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      const choice = await installPrompt.userChoice.catch(() => ({ outcome: 'dismissed' }));
      installPrompt = null;
      nodes.install.hidden = true;
      if (choice.outcome !== 'accepted') store.dismissInstall();
    });
  }

  /* ===== الفوتر ===== */
  if (nodes.footMeta) {
    const date = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(BUILD_DATE);
    nodes.footMeta.textContent = 'الإصدار ' + ar(BUILD) + ' · آخر تحديث ' + date;
  }

  /* ===== التشغيل ===== */
  renderTabs();
  render();
  renderNext();
  centerActiveTab('auto');
  window.addEventListener('resize', markScrollable);
  setInterval(renderNext, 60000);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

}

main();
