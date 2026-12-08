(function () {
    'use strict';

    var DATA = window.QUEUE_DATA || { series: [], extras: [] };
    var DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

    function ar(value) {
        return String(value).split('').map(function (d) {
            return DIGITS[Number(d)] === undefined ? d : DIGITS[Number(d)];
        }).join('');
    }

    var ICONS = {
        shield: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2 5.5 6v5.7c0 4 2.7 7.3 6.5 8.6 3.8-1.3 6.5-4.6 6.5-8.6V6L12 3.2Z"/><path d="M12 9.2v5.2M9.4 11.8h5.2"/></svg>',
        play: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M9 6.4c0-.8.9-1.3 1.6-.9l7.2 5.6c.6.4.6 1.4 0 1.8l-7.2 5.6c-.7.4-1.6-.1-1.6-.9V6.4Z"/></svg>',
        clock: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.6V12l2.9 1.8"/></svg>',
        chevron: '<svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6.5 9.5 5.5 5.5 5.5-5.5"/></svg>',
        check: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 6.5"/></svg>',
        copy: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.8" y="8.8" width="10.7" height="10.7" rx="2.6"/><path d="M15.2 5.6A2.6 2.6 0 0 0 12.6 3H6.6A2.6 2.6 0 0 0 4 5.6v6a2.6 2.6 0 0 0 2.6 2.6"/></svg>',
        download: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v10.2"/><path d="m7.8 9.8 4.2 4.2 4.2-4.2"/><path d="M4.5 17.2v1.3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.3"/></svg>',
        share: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.5V3.8"/><path d="m7.8 8 4.2-4.2L16.2 8"/><path d="M5.5 13.6v5.1a1.8 1.8 0 0 0 1.8 1.8h9.4a1.8 1.8 0 0 0 1.8-1.8v-5.1"/></svg>',
        tiktok: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3.4v10.9a3.6 3.6 0 1 1-3-3.5"/><path d="M14 5.6c.6 1.9 2.2 3.2 4.2 3.4"/></svg>',
        facebook: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M13.6 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.25-1.5 1.55-1.5H17V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.5V13h2.8v8h3.3Z"/></svg>',
        youtube: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.4-4.8ZM10 15.1V8.9l5.2 3.1-5.2 3.1Z"/></svg>',
        instagram: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.1" cy="6.9" r="1.05" fill="currentColor" stroke="none"/></svg>'
    };

    var PLATFORMS = {
        tiktok: { label: 'تيك توك', action: 'افتح تيك توك', url: 'https://www.tiktok.com/upload', icon: 'tiktok' },
        facebook: { label: 'فيسبوك', action: 'افتح فيسبوك', url: 'https://www.facebook.com/reels/create/', icon: 'facebook' },
        youtube: { label: 'يوتيوب', action: 'افتح يوتيوب', url: 'https://www.youtube.com/upload', icon: 'youtube' },
        instagram: { label: 'إنستجرام', action: 'افتح إنستجرام', url: 'https://www.instagram.com/create/select/', icon: 'instagram' }
    };
    var PLATFORM_KEYS = ['tiktok', 'facebook', 'youtube', 'instagram'];

    function store(key, fallback) {
        try {
            var raw = localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch (e) {
            return fallback;
        }
    }

    function save(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            /* التخزين مقفول، الصفحة بتكمل من غيره */
        }
    }

    var platform = store('aq.platform', 'tiktok');
    if (!PLATFORMS[platform]) platform = 'tiktok';
    var posted = store('aq.posted', {});
    if (!posted || typeof posted !== 'object') posted = {};
    PLATFORM_KEYS.forEach(function (key) {
        if (!Array.isArray(posted[key])) posted[key] = [];
    });

    var series = (DATA.series || []).slice().sort(function (a, b) { return b.order - a.order; });
    var extras = (DATA.extras || []).slice().sort(function (a, b) { return b.order - a.order; });
    var all = series.concat(extras);

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function captionWithNote(item) {
        var note = (store('aq.note.' + item.id, '') || '').trim();
        return note ? item.caption + '\n\n' + note : item.caption;
    }

    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).then(function () {
                return true;
            }).catch(function () {
                return legacyCopy(text);
            });
        }
        return Promise.resolve(legacyCopy(text));
    }

    function legacyCopy(text) {
        try {
            var area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.top = '-1000px';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            area.setSelectionRange(0, text.length);
            var done = document.execCommand('copy');
            area.remove();
            return done;
        } catch (e) {
            return false;
        }
    }

    var fileCache = {};

    function loadVideoFile(item) {
        if (fileCache[item.id]) return Promise.resolve(fileCache[item.id]);
        return fetch(item.video).then(function (res) {
            if (!res.ok) throw new Error('http ' + res.status);
            return res.blob();
        }).then(function (blob) {
            var file = new File([blob], item.file || 'video.mp4', { type: 'video/mp4' });
            fileCache[item.id] = file;
            return file;
        });
    }

    function saveFile(file) {
        try {
            var url = URL.createObjectURL(file);
            var link = document.createElement('a');
            link.href = url;
            link.download = file.name;
            link.rel = 'noopener';
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
            return true;
        } catch (e) {
            return false;
        }
    }

    function isPosted(id) {
        return (posted[platform] || []).indexOf(id) !== -1;
    }

    function setPosted(id, value) {
        var list = (posted[platform] || []).slice();
        var at = list.indexOf(id);
        if (value && at === -1) list.push(id);
        if (!value && at !== -1) list.splice(at, 1);
        posted[platform] = list;
        save('aq.posted', posted);
    }

    function renderProgress() {
        var ready = all.filter(function (item) { return item.video && item.caption; });
        var done = ready.filter(function (item) { return isPosted(item.id); }).length;
        document.getElementById('prog').textContent = ar(done) + ' من ' + ar(ready.length) +
            ' اتنشروا على ' + PLATFORMS[platform].label;
        var track = document.getElementById('track');
        track.setAttribute('aria-valuemax', String(ready.length));
        track.setAttribute('aria-valuenow', String(done));
        document.getElementById('fill').style.width = (ready.length ? Math.round((done / ready.length) * 100) : 0) + '%';
    }

    function renderTabs() {
        PLATFORM_KEYS.forEach(function (key) {
            var button = document.getElementById('tab-' + key);
            if (button) button.setAttribute('aria-selected', key === platform ? 'true' : 'false');
        });
    }

    function buildCard(item) {
        var card = el('article', 'card');
        card.setAttribute('data-posted', isPosted(item.id) ? 'true' : 'false');

        var top = el('div', 'card-top');
        var thumb = el('a', 'card-thumb');
        thumb.href = item.video;
        thumb.target = '_blank';
        thumb.rel = 'noopener';
        thumb.setAttribute('aria-label', 'شوف فيديو ' + item.title);
        var video = document.createElement('video');
        video.src = item.video + '#t=0.5';
        video.preload = 'metadata';
        video.muted = true;
        video.setAttribute('playsinline', '');
        thumb.appendChild(video);
        var play = el('span', 'card-play');
        play.innerHTML = ICONS.play;
        thumb.appendChild(play);
        top.appendChild(thumb);

        var info = el('div', 'card-info');
        info.appendChild(el('span', 'card-num', item.label));
        info.appendChild(el('h2', 'card-title', item.title));
        if (item.slot) {
            var slot = el('p', 'card-slot');
            slot.innerHTML = ICONS.clock;
            slot.appendChild(document.createTextNode(item.slot));
            info.appendChild(slot);
        }

        var hookText = item.caption ? item.caption.split('\n')[0] : 'الفيديو والكابشن لسه بيتبنوا.';
        var hook = el('button', 'card-hook-btn');
        hook.type = 'button';
        hook.setAttribute('aria-expanded', 'false');
        hook.appendChild(el('span', 'card-hook', hookText));
        hook.innerHTML += ICONS.chevron;
        info.appendChild(hook);

        var meta = el('div', 'card-meta');
        if (item.length) {
            var dur = el('span', 'card-dur');
            dur.innerHTML = ICONS.clock;
            dur.appendChild(document.createTextNode(item.length));
            meta.appendChild(dur);
        }
        var chip = el('button', 'chip');
        chip.type = 'button';
        chip.setAttribute('aria-pressed', isPosted(item.id) ? 'true' : 'false');
        chip.textContent = isPosted(item.id) ? 'تم النشر' : 'جديد';
        meta.appendChild(chip);
        info.appendChild(meta);
        top.appendChild(info);
        card.appendChild(top);

        var captionBox = el('div', 'card-caption');
        captionBox.dir = 'rtl';
        captionBox.hidden = true;
        captionBox.textContent = item.caption || '';
        card.appendChild(captionBox);

        hook.addEventListener('click', function () {
            var open = captionBox.hidden;
            captionBox.hidden = !open;
            hook.setAttribute('aria-expanded', open ? 'true' : 'false');
            var chev = hook.querySelector('.chev');
            if (chev) chev.classList.toggle('is-open', open);
        });

        chip.addEventListener('click', function () {
            var next = !isPosted(item.id);
            setPosted(item.id, next);
            card.setAttribute('data-posted', next ? 'true' : 'false');
            chip.setAttribute('aria-pressed', next ? 'true' : 'false');
            chip.innerHTML = next ? ICONS.check + 'تم النشر' : 'جديد';
            renderProgress();
        });

        var actions = el('div', 'actions');

        if (platform === 'youtube') {
            var yt = el('div', 'yt-title');
            yt.appendChild(el('span', 'yt-label', 'عنوان الفيديو'));
            yt.appendChild(el('p', 'yt-value', item.title));
            var titleBtn = el('button', 'btn-sub');
            titleBtn.type = 'button';
            titleBtn.innerHTML = ICONS.copy + 'نسخ العنوان';
            titleBtn.addEventListener('click', function () {
                copyText(item.title).then(function (ok) {
                    titleBtn.innerHTML = ok ? ICONS.check + 'اتنسخ' : ICONS.copy + 'مش قادر أنسخ';
                    setTimeout(function () { titleBtn.innerHTML = ICONS.copy + 'نسخ العنوان'; }, 2200);
                });
            });
            yt.appendChild(titleBtn);
            actions.appendChild(yt);
        }

        var shareBtn = el('button', 'btn btn-primary');
        shareBtn.type = 'button';
        shareBtn.innerHTML = ICONS.share + 'مشاركة الفيديو';
        actions.appendChild(shareBtn);

        var hint = el('p', 'share-hint', 'بيفتح شيت المشاركة في تليفونك، الفيديو رايح معاه، والكابشن متنسخ قبله.');
        actions.appendChild(hint);

        var message = el('p', 'share-msg');
        message.hidden = true;
        actions.appendChild(message);

        function flash(text, kind) {
            message.className = 'share-msg ' + (kind === 'ok' ? 'is-ok' : 'is-warn');
            message.innerHTML = kind === 'ok' ? ICONS.check + text : text;
            message.hidden = false;
        }

        var note = el('div', 'note');
        var noteId = 'note-' + item.id;
        var label = el('label', 'note-label', 'ملاحظتك (اختياري)');
        label.setAttribute('for', noteId);
        note.appendChild(label);
        var area = el('textarea', 'note-input');
        area.id = noteId;
        area.rows = 2;
        area.dir = 'rtl';
        area.placeholder = 'سطر من عندك، هيتضاف آخر الكابشن';
        area.value = store('aq.note.' + item.id, '') || '';
        note.appendChild(area);
        actions.appendChild(note);

        area.addEventListener('input', function () {
            save('aq.note.' + item.id, area.value);
            hint.textContent = area.value.trim()
                ? 'الكابشن وملاحظتك هيتنسخوا قبل ما الشيت يفتح، والفيديو رايح معاه.'
                : 'بيفتح شيت المشاركة في تليفونك، الفيديو رايح معاه، والكابشن متنسخ قبله.';
        });

        var sub = el('div', 'sub');

        var downloadLink = el('a', 'btn-sub');
        downloadLink.href = item.video;
        downloadLink.setAttribute('download', item.file || '');
        downloadLink.target = '_blank';
        downloadLink.rel = 'noopener';
        downloadLink.innerHTML = ICONS.download + 'تحميل الفيديو';
        sub.appendChild(downloadLink);

        var copyBtn = el('button', 'btn-sub');
        copyBtn.type = 'button';
        var copyLabel = platform === 'youtube' ? 'نسخ الوصف' : 'نسخ الكابشن';
        copyBtn.innerHTML = ICONS.copy + copyLabel;
        copyBtn.addEventListener('click', function () {
            copyText(captionWithNote(item)).then(function (ok) {
                copyBtn.innerHTML = ok ? ICONS.check + 'تم النسخ' : ICONS.copy + 'مش قادر أنسخ';
                setTimeout(function () { copyBtn.innerHTML = ICONS.copy + copyLabel; }, 2200);
            });
        });
        sub.appendChild(copyBtn);

        var openLink = el('a', 'btn-sub');
        openLink.href = PLATFORMS[platform].url;
        openLink.target = '_blank';
        openLink.rel = 'noopener';
        openLink.innerHTML = ICONS[PLATFORMS[platform].icon] + PLATFORMS[platform].action;
        sub.appendChild(openLink);

        if (item.firstComment) {
            var commentBtn = el('button', 'btn-sub');
            commentBtn.type = 'button';
            commentBtn.innerHTML = ICONS.copy + 'أول تعليق';
            commentBtn.addEventListener('click', function () {
                copyText(item.firstComment).then(function (ok) {
                    commentBtn.innerHTML = ok ? ICONS.check + 'اتنسخ' : ICONS.copy + 'مش قادر أنسخ';
                    setTimeout(function () { commentBtn.innerHTML = ICONS.copy + 'أول تعليق'; }, 2200);
                });
            });
            sub.appendChild(commentBtn);
        }

        actions.appendChild(sub);

        shareBtn.addEventListener('click', function () {
            if (shareBtn.disabled) return;
            shareBtn.disabled = true;
            shareBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span>بنجهّز الفيديو';
            message.hidden = true;
            var text = captionWithNote(item);
            copyText(text).then(function () {
                return loadVideoFile(item).catch(function () { return null; });
            }).then(function (file) {
                var canShareFiles = !!file && typeof navigator.share === 'function' &&
                    typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
                if (!canShareFiles) {
                    if (file) saveFile(file);
                    flash('المشاركة المباشرة مش متاحة هنا، والكابشن اتنسخ. لو الفيديو مانزلش لوحده، اضغط «تحميل الفيديو» تحت.', 'warn');
                    return null;
                }
                return navigator.share({ files: [file], text: text, title: item.title }).then(function () {
                    flash('الشيت اتفتح والكابشن متنسخ، الصقه وضيف سطرك.', 'ok');
                }).catch(function (err) {
                    if (err && err.name === 'AbortError') return;
                    if (file) saveFile(file);
                    flash('المشاركة المباشرة مش متاحة هنا، والكابشن اتنسخ. لو الفيديو مانزلش لوحده، اضغط «تحميل الفيديو» تحت.', 'warn');
                });
            }).then(function () {
                shareBtn.disabled = false;
                shareBtn.innerHTML = ICONS.share + 'مشاركة الفيديو';
            });
        });

        card.appendChild(actions);
        return card;
    }

    function render() {
        renderTabs();
        renderProgress();
        var list = document.getElementById('list');
        list.innerHTML = '';

        var group = el('section', 'group');
        var head = el('div', 'group-head');
        head.appendChild(el('h2', 'group-title', 'السلسلة'));
        head.appendChild(el('span', 'group-sub', ar(series.length) + ' حلقات جاهزة'));
        group.appendChild(head);
        series.forEach(function (item) { group.appendChild(buildCard(item)); });
        list.appendChild(group);

        if (extras.length) {
            var extraGroup = el('section', 'group');
            var extraHead = el('div', 'group-head');
            extraHead.appendChild(el('h2', 'group-title', 'مقاطع تانية'));
            extraHead.appendChild(el('span', 'group-sub', ar(extras.length) + ' فيديو'));
            extraGroup.appendChild(extraHead);
            extras.forEach(function (item) { extraGroup.appendChild(buildCard(item)); });
            list.appendChild(extraGroup);
        }
    }

    ['tiktok', 'facebook', 'youtube', 'instagram'].forEach(function (key) {
        var tabButton = document.getElementById('tab-' + key);
        if (!tabButton) return;
        tabButton.addEventListener('click', function () {
            platform = key;
            save('aq.platform', platform);
            render();
        });
    });

    render();
})();
