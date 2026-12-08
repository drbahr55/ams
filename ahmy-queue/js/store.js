/**
 * حالة الصفحة على الجهاز: المنصة المفتوحة، اللي اتنشر على كل منصة، وملاحظات الحلقات.
 * كل حاجة محفوظة محليًا، ومفيش أي سيرفر.
 */

const KEY = 'aq.v2';
const LEGACY = { platform: 'aq.platform', posted: 'aq.posted', notePrefix: 'aq.note.' };

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    /* التخزين مقفول، الصفحة بتكمل من غيره */
  }
}

/** ينقل حالة النسخة القديمة (aq.*) مرة واحدة. */
function migrate(platformKeys) {
  const legacyPosted = readJSON(LEGACY.posted, null);
  const legacyPlatform = readJSON(LEGACY.platform, null);
  if (!legacyPosted && !legacyPlatform) return null;
  const posted = {};
  platformKeys.forEach((key) => {
    const list = legacyPosted && Array.isArray(legacyPosted[key]) ? legacyPosted[key] : [];
    posted[key] = list.slice();
  });
  const notes = {};
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const name = localStorage.key(i);
      if (name && name.indexOf(LEGACY.notePrefix) === 0) {
        notes[name.slice(LEGACY.notePrefix.length)] = readJSON(name, '');
      }
    }
  } catch (error) {
    /* مفيش ملاحظات قديمة */
  }
  return {
    v: 2,
    platform: platformKeys.indexOf(legacyPlatform) === -1 ? platformKeys[0] : legacyPlatform,
    posted,
    notes,
    installDismissed: false
  };
}

function blank(platformKeys) {
  const posted = {};
  platformKeys.forEach((key) => { posted[key] = []; });
  return { v: 2, platform: platformKeys[0], posted, notes: {}, installDismissed: false };
}

export function createStore(platformKeys, tabIds = []) {
  const saved = readJSON(KEY, null);
  const state = saved && saved.v === 2 ? saved : (migrate(platformKeys) || blank(platformKeys));

  if (!state.posted) state.posted = {};
  platformKeys.forEach((key) => {
    if (!Array.isArray(state.posted[key])) state.posted[key] = [];
  });
  if (!state.notes) state.notes = {};
  if (platformKeys.indexOf(state.platform) === -1) state.platform = platformKeys[0];
  if (tabIds.length && tabIds.indexOf(state.tabId) === -1) state.tabId = tabIds[0];
  writeJSON(KEY, state);

  let saveTimer = 0;
  function flush() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    writeJSON(KEY, state);
  }
  function scheduleSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(flush, 250);
  }

  /** يعلّم أو يشيل علامة منصة معيّنة لحلقة معيّنة. */
  function toggleOn(key, id) {
    if (platformKeys.indexOf(key) === -1) return false;
    const list = (state.posted[key] || []).slice();
    const at = list.indexOf(id);
    if (at === -1) list.push(id);
    else list.splice(at, 1);
    state.posted[key] = list;
    flush();
    return at === -1;
  }

  return {
    get platform() {
      return state.platform;
    },
    get tabId() {
      return state.tabId;
    },
    setTab(id) {
      if (tabIds.length && tabIds.indexOf(id) === -1) return;
      state.tabId = id;
      flush();
    },
    setPlatform(key) {
      if (platformKeys.indexOf(key) === -1) return;
      state.platform = key;
      flush();
    },
    isPosted(id) {
      return (state.posted[state.platform] || []).indexOf(id) !== -1;
    },
    postedOn(key, id) {
      return (state.posted[key] || []).indexOf(id) !== -1;
    },
    toggleOn,
    togglePosted(id) {
      return toggleOn(state.platform, id);
    },
    postedCount() {
      return (state.posted[state.platform] || []).length;
    },
    note(id) {
      return state.notes[id] || '';
    },
    setNote(id, value) {
      state.notes[id] = value;
      scheduleSave();
    },
    get installDismissed() {
      return Boolean(state.installDismissed);
    },
    dismissInstall() {
      state.installDismissed = true;
      flush();
    }
  };
}
