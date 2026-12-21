/**
 * احمي نفسك · طابور النشر
 * صفحة واحدة، من غير سيرفر ومن غير build: ملفات ثابتة على GitHub Pages.
 * الحلقات متجمّعة بالتبويبات حسب الموضوع، والمنصات مشتركة بينهم.
 */

import { loadQueue } from './js/data.js?v=18';
import { PLATFORMS, PLATFORM_KEYS, PUBLISH_KEYS, progressText } from './js/platforms.js?v=19';
import { createStore } from './js/store.js?v=17';
import { buildCard } from './js/cards.js?v=19';
import { preload } from './js/share.js?v=18';
import { validateQueue } from './js/validate.js?v=17';
import { el, ar, onIdle, countdownText, ICONS, toast } from './js/ui.js?v=19';

const BUILD = 17;
const BUILD_DATE = new Date('2026-12-08T22:00:00+02:00');
const SLOT_HOUR = 21;
const DONE_PLATFORMS = PUBLISH_KEYS;
const ALL_TAB = { id: 'all', name: 'كل الحلقات', short: 'الكل' };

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

function byDate(a, b) {
  const left = a.dateISO || '';
  const right = b.dateISO || '';
  if (left === right) return (a.order || 0) - (b.order || 0);
  return left < right ? -1 : 1;
}

function countLabel(count, forms) {
  if (count === 1) return forms.one;
  if (count === 2) return forms.two;
  if (count <= 10) return ar(count) + ' ' + forms.few;
  return ar(count) + ' ' + forms.many;
}

const EPISODE_WORDS = { one: 'حلقة واحدة', two: 'حلقتين', few: 'حلقات', many: 'حلقة' };

async function main() {
  const raw = await loadQueue().catch(() => null);
  if (!raw) {
    nodes.list.innerHTML = '';
    nodes.list.appendChild(el('div', { className: 'empty' }, [
      el('p', { className: 'empty-title', text: 'مش قادر أجيب الحلقات' }),
      el('p', { className: 'empty-text', text: 'اتأكد من النت وجرّب تاني. الحلقات اللي نزلتها قبل كده محفوظة على جهازك.' }),
      el('button', {
        className: 'btn-mini is-yes',
        attrs: { type: 'button' },
        text: 'جرّب تاني',
        on: { click: () => window.location.reload() }
      })
    ]));
    return;
  }

  const { ok: validItems } = validateQueue(raw);
  const validIds = new Set(validItems.map((item) => item.id));

  const allItems = [];
  (raw.series || []).forEach((series) => {
    (series.episodes || []).forEach((item) => {
      if (validIds.has(item.id)) allItems.push(item);
    });
    (series.extras || []).forEach((item) => {
      if (validIds.has(item.id)) allItems.push(item);
    });
  });
  allItems.sort(byDate);

  const groups = [ALL_TAB].concat(
    (raw.groups || [])
      .filter((group) => group && group.id)
      .map((group) => ({ id: group.id, name: group.name || group.id, short: group.short || group.name || group.id }))
  );

  if (!allItems.length && !raw.groups) {
    nodes.list.innerHTML = '<p class="boot-error">مفيش حلقات في البيانات.</p>';
    return;
  }

  const store = createStore(PLATFORM_KEYS, groups.map((group) => group.id));

  function activeTab() {
    return groups.find((group) => group.id === store.tabId) || groups[0];
  }

  function itemsOf(group) {
    if (group.id === ALL_TAB.id) return allItems.slice();
    return allItems.filter((item) => item.group === group.id);
  }

  function readyOf(group) {
    return itemsOf(group).filter((item) => item.video && item.caption);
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
        // بنستنى الرسم الأول يخلص، عشان تحميل الفيديو ميزاحمش البوسترات
        setTimeout(() => {
          preloadQueue.push(item);
          pumpPreloads();
        }, 1500);
      });
    }, { rootMargin: '200px' });
    observer.observe(card);
  }

  /* ===== مين نزل ومين لسه ===== */
  function doneEverywhere(item) {
    return DONE_PLATFORMS.every((key) => store.postedOn(key, item.id));
  }

  function splitByDone(list) {
    const pending = [];
    const done = [];
    list.forEach((item) => (doneEverywhere(item) ? done : pending).push(item));
    pending.sort(byDate);
    done.sort(byDate);
    return { pending, done };
  }

  function renderGroupTabs() {
    nodes.seriesTabs.innerHTML = '';
    groups.forEach((group) => {
      const count = readyOf(group).length;
      const button = el('button', {
        className: 'series-tab',
        attrs: {
          type: 'button',
          role: 'tab',
          id: 'group-' + group.id,
          'aria-selected': group.id === store.tabId ? 'true' : 'false'
        },
        html: '<span>' + group.short + '</span>' + (count ? ' <span class="count">' + ar(count) + '</span>' : '')
      });
      button.addEventListener('click', () => {
        if (store.tabId === group.id) return;
        store.setTab(group.id);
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
    const ready = readyOf(activeTab());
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
    date.setHours(item.slotHour == null ? SLOT_HOUR : item.slotHour, 0, 0, 0);
    return date;
  }

  function renderNext() {
    const now = new Date();
    const upcoming = itemsOf(activeTab())
      .map((item) => ({ item, at: slotTime(item) }))
      .filter((entry) => entry.at && entry.at.getTime() > now.getTime())
      .sort((a, b) => a.at - b.at)[0];

    if (!upcoming) {
      nodes.next.hidden = true;
      nodes.next.innerHTML = '';
      return;
    }
    const sameDay = upcoming.at.toDateString() === now.toDateString();
    const slotH = upcoming.item.slotHour == null ? SLOT_HOUR : upcoming.item.slotHour;
    const slotLabel = upcoming.item.slot || (ar(slotH) + ' بالليل');
    const when = sameDay && slotLabel.indexOf('النهاردة') !== 0 ? ('النهاردة ' + slotLabel) : slotLabel;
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
    const block = el('section', { className: 'group' + (extraClass ? ' ' + extraClass : '') }, [
      el('div', { className: 'group-head' }, [
        el('h2', { className: 'group-title', text: title }),
        el('span', { className: 'group-sub', text: subtitle })
      ])
    ]);
    groupItems.forEach((item) => {
      block.appendChild(buildCard(item, { store, onPosted: refresh, onProgress: renderProgress, watchPreload }));
    });
    return block;
  }

  function emptyBlock(group) {
    const isAll = group.id === ALL_TAB.id;
    return el('div', { className: 'empty' }, [
      el('p', { className: 'empty-title', text: 'القسم جاهز، مستني أول حلقة' }),
      el('p', {
        className: 'empty-text',
        text: isAll
          ? 'أول ما ترفع حلقة هتلاقيها هنا بكارت زي باقي الحلقات: الفيديو، الكابشن، وأزرار النشر لكل منصة.'
          : 'أول ما ترفع حلقة «' + group.name + '» هتلاقيها هنا بكارت زي باقي الحلقات: الفيديو، الكابشن، وأزرار النشر لكل منصة.'
      })
    ]);
  }

  function renderList() {
    const group = activeTab();
    const items = itemsOf(group);
    nodes.list.innerHTML = '';

    if (!items.length) {
      nodes.list.appendChild(emptyBlock(group));
      return;
    }

    const { pending, done } = splitByDone(items);
    if (pending.length) {
      nodes.list.appendChild(groupBlock(group.name, countLabel(pending.length, EPISODE_WORDS) + ' جاهزة', pending));
    }
    if (done.length) {
      nodes.list.appendChild(groupBlock('منشور', countLabel(done.length, EPISODE_WORDS) + ' خلصت على المنصات الأربعة', done, 'group-done'));
    }

    const firstPoster = nodes.list.querySelector('.card img');
    if (firstPoster) {
      firstPoster.setAttribute('loading', 'eager');
      firstPoster.setAttribute('fetchpriority', 'high');
    }
  }

  function renderAll() {
    renderGroupTabs();
    renderPlatformTabs();
    renderProgress();
    renderList();
    renderNext();
  }

  /**
   * بعد أي تعليم: نحدّث العدّاد ونعيد الترتيب من غير ما نفقد مكاننا في الصفحة.
   * لو الحلقة خلصت على الأربعة، نطلّع اللي بعدها فوق ونلمّح عليه.
   */
  function refresh(opts = {}) {
    const y = window.scrollY;
    renderProgress();
    renderGroupTabs();
    renderList();

    if (opts.finished) {
      const nextCard = nodes.list.querySelector('.group:not(.group-done) .card');
      const anchor = nodes.list.querySelector('.group:not(.group-done)') || nodes.list;
      if (nextCard) {
        nextCard.classList.add('is-next');
        setTimeout(() => nextCard.classList.remove('is-next'), 1600);
      }
      // بنستنى الرسم يخلص عشان نقيس مكان القسم صح، وبعدين نطلّع اللي بعده فوق.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const bar = document.getElementById('bar');
          const offset = (bar ? bar.getBoundingClientRect().height : 0) + 8;
          const top = anchor.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        });
      });
      return;
    }

    window.scrollTo(0, y);
  }

  if (nodes.footMeta) {
    const date = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(BUILD_DATE);
    nodes.footMeta.textContent = 'الإصدار ' + ar(BUILD) + ' · آخر تحديث ' + date;
  }

  renderAll();
  window.addEventListener('resize', renderGroupTabs);
  setInterval(renderNext, 60000);

  if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let asked = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || asked) return;
      asked = true;
      toast('في نسخة جديدة من الصفحة', 'ok', { label: 'حدّث', onClick: () => window.location.reload() });
    });
    // بنسجّله على طول: الصفحة بتستنى data.json قبل ما توصل هنا، وساعات حدث load بيكون خلص،
    // فالتسجيل جوه load كان بيسيب الصفحة من غير service worker خالص.
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

main();
