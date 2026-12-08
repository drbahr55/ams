/**
 * احمي نفسك · طابور النشر
 * صفحة واحدة، من غير سيرفر ومن غير build: ملفات ثابتة على GitHub Pages.
 * كل سلسلة ليها قايمتها وحالتها، والمنصات مشتركة بينهم.
 */

import { loadQueue } from './js/data.js?v=11';
import { PLATFORMS, PLATFORM_KEYS, progressText } from './js/platforms.js?v=11';
import { createStore } from './js/store.js?v=11';
import { buildCard } from './js/cards.js?v=11';
import { preload } from './js/share.js?v=11';
import { validateQueue } from './js/validate.js';
import { el, ar, onIdle, countdownText, ICONS } from './js/ui.js';

const BUILD = 11;
const BUILD_DATE = new Date('2026-12-08T12:00:00+02:00');
const SLOT_HOUR = 21;
const DONE_PLATFORMS = ['facebook', 'tiktok', 'youtube'];

const nodes = {
  tabs: document.getElementById('tabs'),
  seriesTabs: document.getElementById('series-tabs'),
  progText: document.getElementById('prog-text'),
  progPct: document.getElementById('prog-pct'),
  track: document.getElementById('prog-track'),
  fill: document.getElementById('prog-fill'),
  list: document.getElementById('list'),
  next: document.getElementById('next'),
  footMeta: document.getElementById('foot-meta')
};

function byOrderAsc(a, b) {
  return (a.order || 0) - (b.order || 0);
}

function countLabel(count, forms) {
  if (count === 1) return forms.one;
  if (count === 2) return forms.two;
  if (count <= 10) return ar(count) + ' ' + forms.few;
  return ar(count) + ' ' + forms.many;
}

const EPISODE_WORDS = { one: 'حلقة واحدة', two: 'حلقتين', few: 'حلقات', many: 'حلقة' };
const CLIP_WORDS = { one: 'فيديو واحد', two: 'فيديوين', few: 'فيديوهات', many: 'فيديو' };

async function main() {
  const raw = await loadQueue().catch(() => null);
  if (!raw) {
    nodes.list.innerHTML = '<p class="boot-error">مش قادر أجيب بيانات الحلقات. اتأكد من النت وجرّب تحديث الصفحة.</p>';
    return;
  }

  const { ok: validItems } = validateQueue(raw);
  const validIds = new Set(validItems.map((item) => item.id));

  const allSeries = (raw.series || [])
    .filter((series) => series && series.id)
    .map((series) => {
      const episodes = (series.episodes || []).filter((item) => validIds.has(item.id)).sort(byOrderAsc);
      const extras = (series.extras || []).filter((item) => validIds.has(item.id)).sort(byOrderAsc);
      return { id: series.id, name: series.name || series.id, short: series.short || series.name, episodes, extras };
    });

  if (!allSeries.length) {
    nodes.list.innerHTML = '<p class="boot-error">مفيش سلاسل في البيانات.</p>';
    return;
  }

  const store = createStore(PLATFORM_KEYS, allSeries.map((series) => series.id));

  function active() {
    return allSeries.find((series) => series.id === store.seriesId) || allSeries[0];
  }

  function itemsOf(series) {
    return series.episodes.concat(series.extras);
  }

  function readyOf(series) {
    return itemsOf(series).filter((item) => item.video && item.caption);
  }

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

  /* ===== سلسلة ومكان ===== */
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

  function renderSeriesTabs() {
    if (allSeries.length < 2) {
      nodes.seriesTabs.hidden = true;
      nodes.seriesTabs.innerHTML = '';
      return;
    }
    nodes.seriesTabs.innerHTML = '';
    allSeries.forEach((series) => {
      const count = readyOf(series).length;
      const button = el('button', {
        className: 'series-tab',
        attrs: {
          type: 'button',
          role: 'tab',
          id: 'series-' + series.id,
          'aria-selected': series.id === store.seriesId ? 'true' : 'false'
        },
        html: '<span>' + series.short + '</span>' + (count ? ' <span class="count">' + ar(count) + '</span>' : '')
      });
      button.addEventListener('click', () => {
        if (store.seriesId === series.id) return;
        store.setSeries(series.id);
        renderAll();
        window.scrollTo(0, 0);
      });
      nodes.seriesTabs.appendChild(button);
    });
    nodes.seriesTabs.hidden = false;
  }

  function renderPlatformTabs() {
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
        renderAll();
      });
      nodes.tabs.appendChild(button);
    });
  }

  function renderProgress() {
    const ready = readyOf(active());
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
    const upcoming = active().episodes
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
  function groupBlock(title, subtitle, groupItems, extraClass) {
    const group = el('section', { className: 'group' + (extraClass ? ' ' + extraClass : '') }, [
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

  function emptyBlock(series) {
    return el('div', { className: 'empty' }, [
      el('p', { className: 'empty-title', text: 'القسم جاهز، مستني أول حلقة' }),
      el('p', {
        className: 'empty-text',
        text: 'أول ما ترفع حلقة «' + series.name + '» هتلاقيها هنا بكارت زي باقي الحلقات: الفيديو، الكابشن، وأزرار النشر لكل منصة.'
      })
    ]);
  }

  function renderList() {
    const series = active();
    nodes.list.innerHTML = '';

    if (!itemsOf(series).length) {
      nodes.list.appendChild(emptyBlock(series));
      return;
    }

    const main = splitByDone(series.episodes);
    if (main.pending.length) {
      nodes.list.appendChild(groupBlock('السلسلة', countLabel(main.pending.length, EPISODE_WORDS) + ' جاهزة', main.pending));
    }
    const other = splitByDone(series.extras);
    if (other.pending.length) {
      nodes.list.appendChild(groupBlock('مقاطع تانية', countLabel(other.pending.length, CLIP_WORDS) + ' جاهزة', other.pending));
    }
    if (main.done.length) {
      nodes.list.appendChild(groupBlock('نزلت على كل المنصات', countLabel(main.done.length, EPISODE_WORDS), main.done, 'group-done'));
    }
    if (other.done.length) {
      nodes.list.appendChild(groupBlock('نزلت على كل المنصات', countLabel(other.done.length, CLIP_WORDS), other.done, 'group-done'));
    }
  }

  function renderAll() {
    renderSeriesTabs();
    renderPlatformTabs();
    renderProgress();
    renderList();
    renderNext();
  }

  /** بعد أي تعليم كمرفوع: نحدّث العدّاد ونعيد ترتيب القايمة من غير ما نفقد مكانه في الصفحة. */
  function refresh() {
    const y = window.scrollY;
    renderProgress();
    renderList();
    renderSeriesTabs();
    window.scrollTo(0, y);
  }

  if (nodes.footMeta) {
    const date = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(BUILD_DATE);
    nodes.footMeta.textContent = 'الإصدار ' + ar(BUILD) + ' · آخر تحديث ' + date;
  }

  renderAll();
  window.addEventListener('resize', renderSeriesTabs);
  setInterval(renderNext, 60000);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
}

main();
