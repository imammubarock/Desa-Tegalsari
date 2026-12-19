/**
 * Inti Website Publik Desa Tegalsari:
 * Pengelola Tema, Formatter, State Bersama, SiteLoader, applySiteData & Sinkronisasi Cloud.
 */
var cachedSiteSettings = {};
var DEFAULT_AGENDA_SEED = [];
var DEFAULT_PRODUK_HUKUM_SEED = [];
window._siteData = null;

var root = document.documentElement, tb = document.getElementById('theme');
function dark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches }
function setIcon() { tb.textContent = dark() ? '☀️' : '🌙' }
try { var s = localStorage.getItem('tema'); if (s) root.setAttribute('data-theme', s) } catch (e) { }
setIcon();
var sitePalette = { preset: 'zamrud', primary: '#1b7a46', accent: '#e59824', bg: '#f4f7f1', header: '#145a34', card: '#ffffff' };
function applySitePalette(preset, customP, customA, customBg, saveLocal, customHdr, customCard) {
    if (typeof customBg === 'boolean') { saveLocal = customBg; customBg = ''; }
    var key = preset && (THEME_PRESETS[preset] || preset === 'custom') ? preset : 'zamrud';
    var def = THEME_PRESETS[key] || THEME_PRESETS.zamrud;
    var hasP = /^#[0-9a-f]{6}$/i.test(customP || '');
    var hasA = /^#[0-9a-f]{6}$/i.test(customA || '');
    var hasBg = /^#[0-9a-f]{6}$/i.test(customBg || '');
    var hasHdr = /^#[0-9a-f]{6}$/i.test(customHdr || '');
    var hasCard = /^#[0-9a-f]{6}$/i.test(customCard || '');
    var p = hasP ? customP : def.p;
    var a = hasA ? customA : def.a;
    var b = hasBg ? customBg : def.bg;
    var hdr = hasHdr ? customHdr : (def.hdr || def.p);
    var card = hasCard ? customCard : (def.card || '#ffffff');
    sitePalette = { preset: key, primary: p, accent: a, bg: b, header: hdr, card: card };

    var btnLight = mixHex(a, [255, 255, 255], 0.14);
    var btnDark = mixHex(a, [0, 0, 0], 0.16);
    var btnText = contrastText(a);
    var btnShadow = rgbaHex(a, 0.34);

    root.style.setProperty('--btn-solid', a);
    root.style.setProperty('--btn-grad', 'linear-gradient(135deg, ' + btnLight + ', ' + btnDark + ')');
    root.style.setProperty('--cta-grad', 'linear-gradient(135deg, ' + btnLight + ', ' + btnDark + ')');
    root.style.setProperty('--btn-text', btnText);
    root.style.setProperty('--btn-shadow', btnShadow);

    if (typeof isGlassPreset === 'function' && isGlassPreset(key)) {
        applyGlassVarsToRoot(root, key, p, a, b, hdr, card);
        ['--bg', '--primary-deep', '--nav-bg', '--alt-bg', '--hero', '--boot-bg'].forEach(function (v) {
            root.style.removeProperty(v);
        });
    } else {
        root.removeAttribute('data-style');
        var isDark = dark();
        var pDisplay = isDark ? mixHex(p, [255, 255, 255], 0.36) : p;
        var pMid = mixHex(p, [0, 0, 0], isDark ? 0.44 : 0.2);
        var pDeep = mixHex(p, [0, 0, 0], isDark ? 0.62 : 0.36);
        var pDarkest = mixHex(p, [0, 0, 0], isDark ? 0.76 : 0.5);
        var aDisplay = isDark ? mixHex(a, [255, 255, 255], 0.14) : a;
        var tint1 = isDark ? mixHex(p, [13, 23, 17], 0.84) : mixHex(p, [255, 255, 255], 0.88);
        var tint2 = isDark ? mixHex(p, [13, 23, 17], 0.9) : mixHex(p, [255, 255, 255], 0.94);
        var heroA = isDark ? mixHex(a, [13, 23, 17], 0.82) : mixHex(a, [255, 255, 255], 0.86);

        root.style.setProperty('--primary', pDisplay);
        root.style.setProperty('--primary-deep', pDeep);
        root.style.setProperty('--accent', aDisplay);
        root.style.setProperty('--nav-bg', 'linear-gradient(135deg, ' + pDeep + ' 0%, ' + pMid + ' 65%, ' + pDarkest + ' 100%)');
        root.style.setProperty('--alt-bg', 'linear-gradient(180deg, ' + tint1 + ' 0%, ' + tint2 + ' 100%)');
        root.style.setProperty('--hero', 'linear-gradient(135deg, ' + tint1 + ' 0%, ' + tint2 + ' 55%, ' + heroA + ' 100%)');
        root.style.setProperty('--boot-bg', 'radial-gradient(circle at 25% 20%, ' + pMid + ', ' + pDarkest + ')');
        if (!isDark && hasBg) root.style.setProperty('--bg', b);
        else root.style.removeProperty('--bg');
    }

    if (saveLocal) {
        try { localStorage.setItem(PALETTE_CACHE_KEY, JSON.stringify(sitePalette)); } catch (e) { }
    }
}
try {
    var savedPal = JSON.parse(localStorage.getItem(PALETTE_CACHE_KEY) || 'null');
    if (savedPal && savedPal.preset) sitePalette = savedPal;
} catch (e) { }
applySitePalette(sitePalette.preset, sitePalette.primary, sitePalette.accent, sitePalette.bg || '', false, sitePalette.header || '', sitePalette.card || '');
tb.onclick = function () {
    var n = dark() ? 'light' : 'dark';
    root.setAttribute('data-theme', n);
    try { localStorage.setItem('tema', n) } catch (e) { }
    setIcon();
    applySitePalette(sitePalette.preset, sitePalette.primary, sitePalette.accent, sitePalette.bg || '', false, sitePalette.header || '', sitePalette.card || '');
};

var GAS_URL = (window.DESA_CONFIG && window.DESA_CONFIG.gasUrl) || localStorage.getItem('desa_gas_url') || '';
var AVATAR_SVG = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' fill='%23dfe8da'/><circle cx='60' cy='46' r='22' fill='%232f7d4f' opacity='.75'/><path d='M22 108c4-22 20-34 38-34s34 12 38 34' fill='%232f7d4f' opacity='.75'/></svg>";
function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function sanitizeRichHtml(html) {
    var tpl = document.createElement('template');
    tpl.innerHTML = String(html || '');
    tpl.content.querySelectorAll('script,iframe,object,embed,style,link').forEach(function (n) { n.remove() });
    tpl.content.querySelectorAll('*').forEach(function (el) {
        Array.from(el.attributes).forEach(function (a) {
            var nm = a.name.toLowerCase();
            if (nm.indexOf('on') === 0 || (nm === 'href' && /^\s*javascript:/i.test(a.value))) {
                el.removeAttribute(a.name);
            }
        });
    });
    return tpl.innerHTML;
}
function fixImgUrl(u, size) {
    u = String(u || '').trim();
    if (!u) return '';
    var m = u.match(/(?:googleusercontent\.com\/d\/|drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=|thumbnail\?.*id=))([a-zA-Z0-9_-]+)/);
    return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w' + (size || 1200) : u;
}
function safeExtUrl(u) {
    var s = String(u || '').trim();
    return /^https?:\/\//i.test(s) ? s : '';
}
function normWaNum(raw) {
    var d = String(raw || '').replace(/[^\d+]/g, '');
    if (!d) return '';
    if (d.charAt(0) === '+') d = d.slice(1);
    if (d.charAt(0) === '0') d = '62' + d.slice(1);
    return d.length >= 9 ? d : '';
}
function fmtDateId(s) {
    s = String(s || '').trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return s;
    var bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return parseInt(m[3], 10) + ' ' + (bln[parseInt(m[2], 10) - 1] || m[2]) + ' ' + m[1];
}
function parseRp(n) {
    if (typeof n === 'number') return isNaN(n) ? 0 : n;
    var s = String(n || '0').trim();
    if (!s) return 0;
    if (s.indexOf(',') !== -1) {
        s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
        s = s.replace(/\./g, '');
    }
    var num = parseFloat(s.replace(/[^\d.-]/g, ''));
    return isNaN(num) ? 0 : num;
}
function fmtRp(n) {
    var num = parseRp(n);
    var hasDec = Math.abs(num - Math.round(num)) > 0.005;
    return 'Rp ' + num.toLocaleString('id-ID', {
        minimumFractionDigits: hasDec ? 2 : 0,
        maximumFractionDigits: hasDec ? 2 : 0
    });
}
function fmtRpShort(n) {
    var num = Math.abs(Number(n) || 0);
    var sign = Number(n) < 0 ? '- ' : '';
    if (num >= 1e9) return sign + 'Rp ' + (num / 1e9).toFixed(2).replace('.', ',') + ' M';
    if (num >= 1e6) return sign + 'Rp ' + (num / 1e6).toFixed(1).replace('.', ',') + ' Jt';
    return sign + 'Rp ' + num.toLocaleString('id-ID');
}

// === MESIN ANIMASI ANGKA & DIAGRAM (SMOOTH COUNT-UP + SVG SWEEP) ===
var REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function animateNumber(el, target, opts) {
    if (!el) return;
    opts = opts || {};
    var num = Number(target) || 0;
    var dur = opts.duration || 950;
    var fmt = opts.format || 'int';
    var prefix = opts.prefix || '';
    var suffix = opts.suffix || '';
    var hasDec = (fmt === 'rp' || fmt === 'signedRp') ? Math.abs(num - Math.round(num)) > 0.005 : false;
    var pctHasDec = (fmt === 'pct') ? Math.abs((Math.round(num * 10) / 10) % 1) > 0.001 : false;

    function formatVal(v, isFinal) {
        var cur = isFinal ? num : v;
        if (fmt === 'rp') {
            if (isFinal) return prefix + fmtRp(num) + suffix;
            var d = hasDec ? cur : Math.round(cur);
            return prefix + 'Rp ' + d.toLocaleString('id-ID', {
                minimumFractionDigits: hasDec ? 2 : 0,
                maximumFractionDigits: hasDec ? 2 : 0
            }) + suffix;
        }
        if (fmt === 'signedRp') {
            var s = num < 0 ? '- ' : '';
            var a = Math.abs(cur);
            if (isFinal) return prefix + s + fmtRp(Math.abs(num)) + suffix;
            var da = hasDec ? a : Math.round(a);
            return prefix + s + 'Rp ' + da.toLocaleString('id-ID', {
                minimumFractionDigits: hasDec ? 2 : 0,
                maximumFractionDigits: hasDec ? 2 : 0
            }) + suffix;
        }
        if (fmt === 'rpShort') {
            return prefix + fmtRpShort(cur) + suffix;
        }
        if (fmt === 'signedRpShort') {
            var s2 = num < 0 ? '- ' : '';
            return prefix + s2 + fmtRpShort(Math.abs(cur)) + suffix;
        }
        if (fmt === 'pct') {
            var r = Math.round(cur * 10) / 10;
            var pStr = pctHasDec ? r.toFixed(1).replace('.', ',') : String(Math.round(cur));
            if (isFinal) {
                var rf = Math.round(num * 10) / 10;
                pStr = (rf % 1 === 0) ? String(rf) : rf.toFixed(1).replace('.', ',');
            }
            return prefix + pStr + '%' + suffix;
        }
        return prefix + Math.round(cur).toLocaleString('id-ID') + suffix;
    }

    if (el._animRaf) cancelAnimationFrame(el._animRaf);
    if (REDUCED_MOTION || num === 0) {
        el.textContent = formatVal(num, true);
        return;
    }

    var startVal = opts.from !== undefined ? Number(opts.from) : 0;
    var startTime = null;
    el.textContent = formatVal(startVal, false);

    function step(ts) {
        if (!startTime) startTime = ts;
        var t = Math.min(1, (ts - startTime) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        var cur = startVal + (num - startVal) * eased;
        el.textContent = formatVal(cur, t >= 1);
        if (t < 1) {
            el._animRaf = requestAnimationFrame(step);
        } else {
            el._animRaf = null;
        }
    }
    el._animRaf = requestAnimationFrame(step);
}

function animateProgressBars(rootEl, selector, staggerMs) {
    if (!rootEl) return;
    var bars = rootEl.querySelectorAll(selector);
    if (!bars.length) return;
    var stepMs = staggerMs || 35;
    bars.forEach(function (bar, i) {
        var targetW = bar.dataset.w || bar.style.width || '0%';
        bar.dataset.w = targetW;
        if (REDUCED_MOTION) {
            bar.style.width = targetW;
            return;
        }
        bar.style.transition = 'none';
        bar.style.width = '0%';
        void bar.offsetWidth;
        setTimeout(function () {
            bar.style.transition = 'width .95s cubic-bezier(.22,1,.36,1)';
            bar.style.width = targetW;
        }, 30 + Math.min(i * stepMs, 320));
    });
}

function animateSvgDonut(svgEl, items, total, rD, durationMs) {
    if (!svgEl || !items || !items.length || total <= 0) return;
    var cD = 2 * Math.PI * rD;
    var gap = items.length > 1 ? 2.2 : 0;
    var accOff = 0;
    var segs = items.map(function (it, idx) {
        var frac = it.a / total;
        var segLen = Math.max(0, frac * cD);
        var off = accOff;
        accOff += segLen;
        return { it: it, idx: idx, segLen: segLen, offset: off };
    });

    svgEl.innerHTML = segs.map(function (s) {
        return '<circle class="apb-donut-seg" data-idx="' + s.idx + '" cx="90" cy="90" r="' + rD + '" ' +
            'stroke="' + s.it.color + '" stroke-dasharray="0 ' + cD.toFixed(2) + '" stroke-dashoffset="' + (-s.offset).toFixed(2) + '" ' +
            'onmouseenter="focusApbItem(' + s.idx + ',false)" onmouseleave="focusApbItem(-1,false)" onclick="focusApbItem(' + s.idx + ',true)"></circle>';
    }).join('');

    var circles = svgEl.querySelectorAll('.apb-donut-seg');
    if (svgEl._donutRaf) cancelAnimationFrame(svgEl._donutRaf);

    function applyProgress(p) {
        var sweepTotal = cD * p;
        for (var i = 0; i < segs.length; i++) {
            var s = segs[i];
            var avail = Math.max(0, Math.min(s.segLen, sweepTotal - s.offset));
            var vis = avail > 0 ? Math.max(0.5, avail - (avail >= s.segLen ? gap : 0)) : 0;
            var c = circles[i];
            if (c) c.setAttribute('stroke-dasharray', vis.toFixed(2) + ' ' + Math.max(0, cD - vis).toFixed(2));
        }
    }

    if (REDUCED_MOTION) {
        applyProgress(1);
        return;
    }

    var dur = durationMs || 1050;
    var startTime = null;
    function tick(ts) {
        if (!startTime) startTime = ts;
        var t = Math.min(1, (ts - startTime) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        applyProgress(eased);
        if (t < 1) {
            svgEl._donutRaf = requestAnimationFrame(tick);
        } else {
            svgEl._donutRaf = null;
        }
    }
    svgEl._donutRaf = requestAnimationFrame(tick);
}

function animateSvgGauge(svgEl, pctNum, color, durationMs) {
    if (!svgEl) return;
    var rG = 48, cG = 2 * Math.PI * rG;
    var targetPct = Math.max(0, Math.min(100, Number(pctNum) || 0));
    var finalOff = cG * (1 - (targetPct / 100));

    svgEl.innerHTML =
        '<circle cx="60" cy="60" r="' + rG + '" fill="none" stroke="var(--line)" stroke-width="11"></circle>' +
        '<circle class="apb-gauge-arc" cx="60" cy="60" r="' + rG + '" fill="none" stroke="' + (color || 'var(--primary)') + '" stroke-width="11" stroke-linecap="round" ' +
        'stroke-dasharray="' + cG.toFixed(2) + '" stroke-dashoffset="' + cG.toFixed(2) + '"></circle>';

    var arc = svgEl.querySelector('.apb-gauge-arc');
    if (!arc) return;
    if (svgEl._gaugeRaf) cancelAnimationFrame(svgEl._gaugeRaf);
    if (REDUCED_MOTION) {
        arc.setAttribute('stroke-dashoffset', finalOff.toFixed(2));
        return;
    }

    var dur = durationMs || 1050;
    var startTime = null;
    function tick(ts) {
        if (!startTime) startTime = ts;
        var t = Math.min(1, (ts - startTime) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        var curOff = cG + (finalOff - cG) * eased;
        arc.setAttribute('stroke-dashoffset', curOff.toFixed(2));
        if (t < 1) {
            svgEl._gaugeRaf = requestAnimationFrame(tick);
        } else {
            svgEl._gaugeRaf = null;
        }
    }
    svgEl._gaugeRaf = requestAnimationFrame(tick);
}

function runWhenVisible(el, fn) {
    if (!el || typeof fn !== 'function') return;
    if (REDUCED_MOTION || typeof IntersectionObserver === 'undefined') {
        fn();
        return;
    }
    if (el._visObs) {
        try { el._visObs.disconnect(); } catch (e) { }
    }
    var fired = false;
    var obs = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting && !fired) {
                fired = true;
                obs.disconnect();
                el._visObs = null;
                fn();
                break;
            }
        }
    }, { threshold: 0.12 });
    el._visObs = obs;
    obs.observe(el);
}

var APB_COLORS = ['#2f7d4f', '#0ea5e9', '#8b5cf6', '#e9a23b', '#ef4444', '#14b8a6', '#ec4899'];
var DEFAULT_APBDES_SEED = [];

function normApbJenis(r) {
    var j = String((r && r.jenis) || '').trim().toLowerCase();
    if (j === 'pendapatan') return 'Pendapatan';
    if (j === 'pembiayaan') return 'Pembiayaan';
    return 'Belanja';
}
function isPembiayaanKeluar(name) {
    var s = String(name || '');
    return /pengeluaran|modal|pembentukan/i.test(s) && !/penerimaan|pencairan|silpa/i.test(s);
}

var DESA_MAP_DEFAULT_URL = 'https://maps.app.goo.gl/k222TABuaR6hjphH8';
var DESA_MAP_DEFAULT_QUERY = 'Tegalsari, Kec. Tegalsari, Kabupaten Banyuwangi, Jawa Timur';
var DESA_MAP_DEFAULT_PB = '!1m18!1m12!1m3!1d14500!2d114.1498806!3d-8.4331276!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2dd3ff830ead3e7b%3A0x33e3249413b283b0!2sTegalsari%2C%20Kec.%20Tegalsari%2C%20Kabupaten%20Banyuwangi%2C%20Jawa%20Timur!5e{MODE}!3m2!1sid!2sid!4v1700000000000!5m2!1sid!2sid';
var desaMapState = { mode: 'img', query: DESA_MAP_DEFAULT_QUERY, extUrl: DESA_MAP_DEFAULT_URL, loaded: false };

function buildDesaMapEmbedUrl(query, mode) {
    var q = String(query || '').trim();
    var isSat = mode !== 'm';
    // Bawaan: kunci langsung ke Place ID resmi Desa Tegalsari (zoom pas wilayah desa)
    if (!q || q.toLowerCase() === DESA_MAP_DEFAULT_QUERY.toLowerCase() || q === DESA_MAP_DEFAULT_URL) {
        return 'https://www.google.com/maps/embed?pb=' + DESA_MAP_DEFAULT_PB.replace('{MODE}', isSat ? '1' : '0');
    }
    if (/^https?:\/\/(?:www\.)?google\.[^/]+\/maps\/embed/i.test(q)) {
        return q.replace(/!5e[01]/, isSat ? '!5e1' : '!5e0');
    }
    var atM = q.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atM) {
        q = atM[1] + ',' + atM[2];
    }
    return 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&t=' + (isSat ? 'k' : 'm') + '&z=14&ie=UTF8&iwloc=&output=embed';
}
function ensureDesaMapLoaded(forceReload) {
    if (desaMapState.mode === 'img') return;
    var ifr = document.getElementById('desaMapFrame');
    if (!ifr) return;
    var url = buildDesaMapEmbedUrl(desaMapState.query, desaMapState.mode);
    if (forceReload || !ifr.getAttribute('src') || ifr.getAttribute('src') !== url) {
        ifr.src = url;
        desaMapState.loaded = true;
    }
}
function setDesaMapMode(mode) {
    desaMapState.mode = mode === 'k' ? 'k' : 'img';
    document.querySelectorAll('#desaMapToggle .apb-vbtn').forEach(function (b) {
        b.classList.toggle('active', b.dataset.mm === desaMapState.mode);
    });
    var imgV = document.getElementById('desaMapImgView');
    var liveV = document.getElementById('desaMapLiveView');
    if (imgV) imgV.style.display = desaMapState.mode === 'img' ? '' : 'none';
    if (liveV) liveV.style.display = desaMapState.mode === 'k' ? '' : 'none';
    if (desaMapState.mode === 'k') ensureDesaMapLoaded(true);
}
function renderDesaMapSection(p) {
    p = p || {};
    var extUrl = safeExtUrl(p.peta_url) || DESA_MAP_DEFAULT_URL;
    var q = String(p.peta_query || '').trim() || DESA_MAP_DEFAULT_QUERY;
    desaMapState.extUrl = extUrl;
    desaMapState.query = q;

    var ttl = document.getElementById('desaMapTitle');
    if (ttl && p.nama_desa) ttl.textContent = 'Peta Wilayah ' + p.nama_desa;
    var sub = document.getElementById('desaMapSub');
    if (sub) {
        var wil = [p.kecamatan, p.kabupaten, p.provinsi].filter(Boolean).join(', ') || 'Kec. Tegalsari, Kab. Banyuwangi, Jawa Timur';
        sub.textContent = '📍 ' + wil + (p.peta_luas ? ' • Luas: ' + p.peta_luas : '');
    }
    ['desaMapExtLink', 'desaMapImgLink', 'desaMapSideExt'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.href = extUrl;
    });

    var batasBox = document.getElementById('desaBatasGrid');
    if (batasBox) {
        var items = [];
        if (p.peta_luas) items.push({ lbl: '📐 Luas Wilayah', val: p.peta_luas });
        if (p.peta_utara) items.push({ lbl: '⬆️ Batas Utara', val: p.peta_utara });
        if (p.peta_selatan) items.push({ lbl: '⬇️ Batas Selatan', val: p.peta_selatan });
        if (p.peta_timur) items.push({ lbl: '➡️ Batas Timur', val: p.peta_timur });
        if (p.peta_barat) items.push({ lbl: '⬅️ Batas Barat', val: p.peta_barat });
        if (items.length) {
            batasBox.style.display = '';
            batasBox.innerHTML = items.map(function (it) {
                return '<div class="desa-batas-item"><small>' + escHtml(it.lbl) + '</small><strong>' + escHtml(it.val) + '</strong></div>';
            }).join('');
        } else {
            batasBox.style.display = 'none';
            batasBox.innerHTML = '';
        }
    }
    if (desaMapState.mode === 'k' && (location.hash === '#profil' || desaMapState.loaded)) {
        ensureDesaMapLoaded(false);
    }
}

var CACHE_KEY = 'desa_site_cache_v1';
var lastRenderedJson = '';
function applySiteData(d) {
    if (!d || !d.ok) return;
    window._siteData = d;
    var p = d.pengaturan || {};
    cachedSiteSettings = p;

    // 0. Tema Warna Website (tersinkron dari Admin Panel)
    if (p.theme_preset) {
        applySitePalette(p.theme_preset, p.theme_primary || '', p.theme_accent || '', p.theme_bg || '', true, p.theme_header || '', p.theme_card || '');
    }

    // 0b. Pengumuman Kilat (Info Berjalan / Ticker — hanya tampil jika diisi)
    renderNewsTicker(
        p.ticker_aktif !== undefined && p.ticker_aktif !== '' ? p.ticker_aktif : 'ya',
        p.ticker_teks || '',
        p.ticker_speed || 'normal'
    );

    // 1. Identitas, Logo & Hero
    if (p.nama_desa) {
        var brandName = document.getElementById('brandName');
        if (brandName) {
            var parts = String(p.nama_desa).trim().split(/\s+/);
            if (parts.length > 1) {
                brandName.innerHTML = escHtml(parts[0]) + ' <em>' + escHtml(parts.slice(1).join(' ')) + '</em>';
            } else {
                brandName.textContent = p.nama_desa;
            }
        }
        document.title = p.nama_desa + (p.kecamatan ? ' – ' + p.kecamatan : '') + (p.kabupaten ? ', ' + p.kabupaten : '');
    }
    var brandSub = document.getElementById('brandSub');
    if (brandSub && (p.kabupaten || p.kecamatan)) {
        var subTxt = String(p.kabupaten || p.kecamatan).replace(/^Kabupaten\s+/i, 'Kab. ').replace(/^Kecamatan\s+/i, 'Kec. ');
        brandSub.innerHTML = '<i class="logo-dot"></i>' + escHtml(subTxt);
    }
    if (p.logo_url) {
        var logoImg = document.querySelector('.logo img');
        if (logoImg) logoImg.src = fixImgUrl(p.logo_url, 200);
    }
    var heroEl = document.querySelector('.hero');
    if (heroEl) {
        if (p.hero_badge) heroEl.querySelector('.tag').textContent = p.hero_badge;
        if (p.nama_desa && p.hero_judul) {
            var shortName = p.nama_desa.replace(/^Desa\s+/i, '');
            heroEl.querySelector('h1').innerHTML = 'Desa <span>' + escHtml(shortName) + '</span>, ' + escHtml(p.hero_judul);
        }
        if (p.hero_deskripsi) heroEl.querySelector('p').textContent = p.hero_deskripsi;
    }
    var slideUrls = (p.hero_slides || '').split(/\r?\n/).map(function (x) { return fixImgUrl(x, 1200) }).filter(Boolean);
    initHeroSlideshow(slideUrls.length ? slideUrls : DEFAULT_SLIDES);

    // 2. Statistik (Beranda — otomatis mengikuti data live Spreadsheet Penduduk & jumlah UMKM Aktif terdaftar)
    var pendLive = (d.penduduk && d.penduduk.total > 0) ? d.penduduk : null;
    var umkmAktifLive = (d.umkm_stats && typeof d.umkm_stats.aktif === 'number')
        ? d.umkm_stats.aktif
        : p.stat_umkm;
    var statVals = [
        pendLive ? pendLive.total : p.stat_penduduk,
        pendLive && pendLive.kk > 0 ? pendLive.kk : p.stat_kk,
        pendLive && pendLive.dusunCount > 0 ? pendLive.dusunCount : p.stat_dusun,
        umkmAktifLive
    ];
    document.querySelectorAll('.stats .grid').forEach(function (grid) {
        grid.querySelectorAll('[data-n]').forEach(function (b, idx) {
            if (statVals[idx] !== undefined && statVals[idx] !== '') {
                var num = Number(String(statVals[idx]).replace(/[^\d]/g, '')) || 0;
                b.dataset.n = String(num);
                delete b.dataset.done;
                var pageEl = b.closest('.page');
                if (pageEl && pageEl.classList.contains('active')) {
                    runWhenVisible(b, function () {
                        b.dataset.done = '1';
                        animateNumber(b, num, { format: 'int', duration: 950 });
                    });
                } else {
                    b.textContent = '0';
                }
            }
        });
    });

    // 3. Visi & Misi Kepala Desa
    var vmPage = document.querySelector('[data-page="visi-misi"]');
    if (vmPage) {
        if (p.nama_kades) vmPage.querySelector('.org-card h3').textContent = p.nama_kades;
        vmPage.querySelector('.org-photo').src = fixImgUrl(p.foto_kades, 300) || AVATAR_SVG;
        var kw = vmPage.querySelector('.kades-wilayah');
        if (kw) kw.textContent = ['Pemerintah ' + (p.nama_desa || ''), p.kecamatan, p.kabupaten].filter(Boolean).join(', ');
        if (p.visi_kades) vmPage.querySelector('.visi-quote').textContent = '“' + p.visi_kades + '”';
        if (p.misi_kades) {
            var items = p.misi_kades.split(/\r?\n/).map(function (x) { return x.trim() }).filter(Boolean);
            if (items.length) {
                vmPage.querySelector('.misi-list').innerHTML = items.map(function (m) {
                    return '<li>' + escHtml(m) + '</li>';
                }).join('');
            }
        }
    }

    // 4. Sejarah & Wilayah + Dusun
    var profPage = document.querySelector('[data-page="profil"]');
    if (profPage) {
        var pw = profPage.querySelector('.profil-wilayah');
        if (pw) pw.textContent = [p.kecamatan, p.kabupaten, p.provinsi].filter(Boolean).join(', ');
        var ps = profPage.querySelectorAll('.card p');
        if (p.sejarah_p1 && ps[0]) ps[0].textContent = p.sejarah_p1;
        if (p.sejarah_p2 && ps[1]) ps[1].textContent = p.sejarah_p2;
        if (p.sejarah_p3 && ps[2]) ps[2].textContent = p.sejarah_p3;
        if (d.dusun && d.dusun.length) {
            var dLbl = profPage.querySelector('.org-label');
            if (dLbl) dLbl.textContent = 'Pembagian Wilayah (' + d.dusun.length + ' Dusun)';
            profPage.querySelector('.grid').innerHTML = d.dusun.map(function (ds) {
                return '<div class="card reveal in"><span class="ico">' + escHtml(ds.ikon || '🏡') + '</span><h3>' + escHtml(ds.nama) + '</h3><p>' + escHtml(ds.deskripsi) + '</p></div>';
            }).join('');
        }
        renderDesaMapSection(p);
    }

    // 5. Pemerintahan: Pemerintah Desa (Konsep 2 Glass Overlay + Filter Divisi), BPD & Lembaga Desa
    window._perangkatItems = Array.isArray(d.perangkat) ? d.perangkat : [];
    window._bpdItems = Array.isArray(d.bpd) ? d.bpd : [];
    if (typeof renderPerangkatGlass === "function") renderPerangkatGlass();
    if (typeof renderBpdGlass === "function") renderBpdGlass();
    if (Array.isArray(d.lembaga)) {
        window.cachedLembagaRows = d.lembaga;
        if (typeof renderLembagaView === "function") renderLembagaView();
    }

    // 6. Layanan, Surat Online (langsung buka tab baru), Transparansi, Potensi
    var suratOnlineUrl = (p && p.url_surat_online && String(p.url_surat_online).trim())
        ? String(p.url_surat_online).trim()
        : 'https://pelayanan.tegalsari.id/';
    window.SURAT_ONLINE_URL = suratOnlineUrl;

    if (d.layanan && d.layanan.length) {
        var layGrid = document.querySelector('[data-page="layanan"] .grid');
        if (layGrid) layGrid.innerHTML = d.layanan.map(function (x) {
            var rawLink = x.tautan ? String(x.tautan).trim() : '';
            var isSuratLink = rawLink === '#surat-online';
            var resolvedLink = isSuratLink ? suratOnlineUrl : rawLink;
            var tag = resolvedLink ? 'a' : 'div';
            var isExternal = /^https?:/.test(resolvedLink);
            var href = resolvedLink
                ? ' href="' + escHtml(resolvedLink) + '"'
                  + (isExternal ? ' target="_blank" rel="noopener noreferrer"' : '')
                  + (isSuratLink ? ' data-surat-online-link="1"' : '')
                : '';
            return '<' + tag + ' class="card reveal in"' + href + '><span class="ico">' + escHtml(x.ikon || '📄') + '</span><h3>' + escHtml(x.judul) + '</h3><p>' + escHtml(x.deskripsi) + '</p></' + tag + '>';
        }).join('');
    }
    document.querySelectorAll('[data-surat-online-link]').forEach(function (aEl) {
        aEl.setAttribute('href', suratOnlineUrl);
        aEl.setAttribute('target', '_blank');
        aEl.setAttribute('rel', 'noopener noreferrer');
    });
    if (typeof renderProdukHukumSection === "function") {
        renderProdukHukumSection((d.produk_hukum && d.produk_hukum.length) ? d.produk_hukum : DEFAULT_PRODUK_HUKUM_SEED);
    }
    if (typeof renderApbdesSection === "function") {
        renderApbdesSection((d.apbdes && d.apbdes.length) ? d.apbdes : DEFAULT_APBDES_SEED, p, d.apbdes_meta);
    }
    if (d.pembangunan && typeof renderPembangunanSection === "function") {
        renderPembangunanSection(d.pembangunan, d.pembangunan_meta);
    }
    if (d.penduduk && typeof renderPendudukSection === "function") {
        renderPendudukSection(d.penduduk);
    }
    if (d.potensi && d.potensi.length) {
        window.cachedPotensiRows = d.potensi;
        if (typeof renderPotensiView === "function") renderPotensiView();
    }
    if (typeof renderUmkmShop === "function") {
        window.cachedUmkmRows = (d.umkm && d.umkm.length) ? d.umkm : (window.DEFAULT_UMKM_SEED ? DEFAULT_UMKM_SEED.slice() : []);
        renderUmkmShop();
    }
    if (d.agenda && d.agenda.length) {
        if (typeof renderAgendaSection === "function") renderAgendaSection(d.agenda);
        else if (typeof ensureSiteModule === "function") ensureSiteModule("agenda");
    } else if (typeof renderAgendaSection === "function") {
        renderAgendaSection(DEFAULT_AGENDA_SEED);
    }

    // 7. Berita (Beranda top 3 & Halaman Berita semua — cuplikan singkat + Baca Selengkapnya)
    if (d.berita && d.berita.length) {
        window._beritaItems = d.berita;
        var makeExcerpt = function (txt, limit) {
            var tmp = document.createElement('div');
            tmp.innerHTML = String(txt || '');
            var clean = (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
            if (clean.length <= limit) return clean;
            var cut = clean.slice(0, limit);
            var lastSp = cut.lastIndexOf(' ');
            if (lastSp > limit * 0.65) cut = cut.slice(0, lastSp);
            return cut + '…';
        };
        var newsCard = function (x, idx) {
            var fUrl = fixImgUrl(x.foto, 800);
            var img = fUrl ? '<img class="news-img" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="' + escHtml(fUrl) + '" alt="' + escHtml(x.judul) + '">' : '';
            var excerpt = makeExcerpt(x.ringkasan, 125);
            return '<article class="card reveal in" onclick="openNewsModal(' + idx + ')">' +
                img +
                '<time>' + escHtml(fmtDateId(x.tanggal)) + (x.lembaga ? ' • ' + escHtml(x.lembaga) : '') + '</time>' +
                '<h3>' + escHtml(x.judul) + '</h3>' +
                '<p class="news-excerpt">' + escHtml(excerpt) + '</p>' +
                '<button type="button" class="news-more" onclick="event.stopPropagation();openNewsModal(' + idx + ')">Baca Selengkapnya →</button>' +
                '</article>';
        };
        var homeNews = document.querySelector('[data-page="beranda"] .news');
        if (homeNews) homeNews.innerHTML = d.berita.slice(0, 3).map(function (x, i) { return newsCard(x, i); }).join('');
        var allNews = document.querySelector('[data-page="berita"] .news');
        if (allNews) allNews.innerHTML = d.berita.map(function (x, i) { return newsCard(x, i); }).join('');
    }

    // 8. Kontak, Layanan Pengaduan per Wilayah & Footer
    if (typeof renderAduanContacts === "function") renderAduanContacts(d);
    var kList = document.querySelector('[data-page="kontak"] .contact ul');
    if (kList && (p.alamat || p.telepon || p.email || p.jam_layanan)) {
        kList.innerHTML =
            '<li>📍 ' + escHtml(p.alamat || '') + '</li>' +
            '<li>📞 ' + escHtml(p.telepon || '') + '</li>' +
            '<li>✉️ ' + escHtml(p.email || '') + '</li>' +
            '<li>🕗 ' + escHtml(p.jam_layanan || '') + '</li>';
    }
    if (p.footer_text) {
        var ft = document.getElementById('footerText');
        if (ft) ft.textContent = p.footer_text;
    }
    var ftBrand = document.getElementById('footerBrand');
    if (ftBrand && p.nama_desa) ftBrand.textContent = p.nama_desa;
    var ftSub = document.getElementById('footerSub');
    if (ftSub && (p.kecamatan || p.kabupaten)) {
        ftSub.textContent = [p.kecamatan, p.kabupaten].filter(Boolean).join(', ');
    }
    var ftLogo = document.getElementById('footerLogo');
    if (ftLogo && p.logo_url) ftLogo.src = fixImgUrl(p.logo_url, 240);

    // 9. Beranda Extras (Sambutan Kades, Live APBDes & Pembangunan, Potensi & Dusun, CTA Kontak)
    renderHomeSections(d);
}

var SiteLoader = (function () {
    var topEl = document.getElementById('topProg');
    var topBar = document.getElementById('topProgBar');
    var bootEl = document.getElementById('bootLoader');
    var bootFill = document.getElementById('bootFill');
    var bootPct = document.getElementById('bootPct');
    var bootSub = document.getElementById('bootSub');
    var pct = 12, timer = null, active = 0, bootClosed = false;

    function paint(v) {
        pct = Math.max(0, Math.min(100, v));
        if (topBar) topBar.style.width = pct + '%';
        if (!bootClosed && bootFill) {
            bootFill.style.width = pct + '%';
            if (bootPct) bootPct.textContent = Math.round(pct) + '%';
        }
    }
    function start(msg) {
        active++;
        if (topEl) topEl.classList.add('show');
        if (msg && !bootClosed && bootSub) bootSub.textContent = msg;
        if (pct < 18 || pct >= 100) paint(18);
        clearInterval(timer);
        timer = setInterval(function () {
            paint(pct + Math.max(1.2, (92 - pct) * 0.16));
        }, 160);
    }
    function done(closeBoot) {
        active = Math.max(0, active - 1);
        if (active > 0 && !closeBoot) return;
        clearInterval(timer);
        paint(100);
        if (closeBoot && !bootClosed && bootEl) {
            bootClosed = true;
            setTimeout(function () { bootEl.classList.add('hide'); }, 220);
        }
        setTimeout(function () {
            if (active === 0 && topEl) {
                topEl.classList.remove('show');
                setTimeout(function () { if (active === 0 && topBar) topBar.style.width = '0%'; }, 280);
            }
        }, 320);
    }
    function pulse() {
        if (active > 0) return;
        if (topEl) topEl.classList.add('show');
        if (topBar) {
            topBar.style.width = '28%';
            setTimeout(function () { if (active === 0) topBar.style.width = '100%'; }, 90);
            setTimeout(function () {
                if (active === 0 && topEl) {
                    topEl.classList.remove('show');
                    setTimeout(function () { if (active === 0) topBar.style.width = '0%'; }, 260);
                }
            }, 340);
        }
    }
    return { start: start, done: done, pulse: pulse };
})();

// Tampilkan langsung dari cache lokal jika ada (instan), lalu sinkronisasi terbaru di latar belakang
var hasLocalCache = false;
function bootSiteFromCache() {
    try {
        var cachedStr = localStorage.getItem(CACHE_KEY);
        if (cachedStr) {
            hasLocalCache = true;
            lastRenderedJson = cachedStr;
            applySiteData(JSON.parse(cachedStr));
            SiteLoader.done(true);
        }
    } catch (e) { }
}

async function syncFromSpreadsheet() {
    if (!GAS_URL) {
        SiteLoader.done(true);
        return;
    }
    SiteLoader.start(hasLocalCache ? 'Menyinkronkan data terbaru...' : 'Memuat data Desa Tegalsari...');
    var maxAttempts = 3;
    try {
        var loadedData = null;
        for (var attempt = 1; attempt <= maxAttempts; attempt++) {
            var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
            var timeoutId = controller ? setTimeout(function () { controller.abort(); }, 25000) : null;
            try {
                var reqUrl = GAS_URL + '?action=getAll' + (attempt > 1 ? ('&_r=' + Date.now() + '_' + attempt) : '');
                var opts = { redirect: 'follow', cache: 'no-store' };
                if (controller) opts.signal = controller.signal;
                var res = await fetch(reqUrl, opts);
                if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
                var raw = await res.text();
                var d = JSON.parse(raw);
                if (!d || !d.ok) throw new Error('Respons server tidak valid');
                loadedData = d;
                if (raw !== lastRenderedJson) {
                    lastRenderedJson = raw;
                    applySiteData(d);
                    try { localStorage.setItem(CACHE_KEY, raw); } catch (e) { }
                }
                break;
            } catch (err) {
                if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
                if (attempt < maxAttempts) {
                    await new Promise(function (r) { setTimeout(r, 700 * attempt); });
                    continue;
                }
                console.warn('Sinkronisasi Spreadsheet dilewati:', err.message);
            }
        }

        // Pengaman ekstra: jika APBDes atau Pembangunan masih kosong karena cold-start spreadsheet eksternal, muat ulang 1x nocache
        var needExtRetry = loadedData && (
            !(Array.isArray(loadedData.apbdes) && loadedData.apbdes.length) ||
            !(Array.isArray(loadedData.pembangunan) && loadedData.pembangunan.length)
        );
        if (needExtRetry) {
            try {
                var r2 = await fetch(GAS_URL + '?action=getAll&nocache=1&_r=' + Date.now(), { redirect: 'follow', cache: 'no-store' });
                var raw2 = await r2.text();
                var d2 = JSON.parse(raw2);
                if (d2 && d2.ok && raw2 !== lastRenderedJson) {
                    lastRenderedJson = raw2;
                    applySiteData(d2);
                    try { localStorage.setItem(CACHE_KEY, raw2); } catch (e2) { }
                }
            } catch (err2) {
                console.warn('Retry data transparansi dilewati:', err2.message);
            }
        }
    } finally {
        SiteLoader.done(true);
    }
}

// === KABAR BANYUWANGI OTOMATIS DARI BWI24JAM.CO.ID (NON-BLOCKING + CACHE 15 MENIT) ===
var BWI_CACHE_KEY = 'desa_bwi24jam_cache_v1';
var BWI_CACHE_TTL = 15 * 60 * 1000;

function renderBwi24JamNews(items) {
    var list = Array.isArray(items) ? items : [];
    window._bwiNewsItems = list;
    var homeWrap = document.getElementById('homeBwiNewsWrap');
    var homeGrid = document.getElementById('homeBwiNewsGrid');
    var allWrap = document.getElementById('allBwiNewsWrap');
    var allGrid = document.getElementById('allBwiNewsGrid');

    if (!list.length) {
        if (homeWrap) homeWrap.classList.add('hidden');
        if (allWrap) allWrap.classList.add('hidden');
        return;
    }

    var makeCard = function (x, idx) {
        var fUrl = safeExtUrl(x.foto);
        var img = fUrl
            ? '<img class="news-img" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="' + escHtml(fUrl) + '" alt="' + escHtml(x.judul) + '" onerror="this.style.display=\'none\'">'
            : '';
        var clean = String(x.ringkasan || '').replace(/\s+/g, ' ').trim();
        var excerpt = clean.length > 120 ? clean.slice(0, 120).replace(/\s+\S*$/, '') + '…' : clean;
        var extLink = safeExtUrl(x.link) || 'https://bwi24jam.co.id/';
        return '<article class="card reveal in" onclick="openBwiNewsModal(' + idx + ')">' +
            img +
            '<div class="bwi-card-meta"><span class="bwi-src-pill">🌐 BWI24JAM</span><time>' + escHtml(fmtDateId(x.tanggal)) + '</time></div>' +
            '<h3>' + escHtml(x.judul) + '</h3>' +
            '<p class="news-excerpt">' + escHtml(excerpt) + '</p>' +
            '<div class="bwi-card-foot">' +
                '<button type="button" class="news-more" onclick="event.stopPropagation();openBwiNewsModal(' + idx + ')">Baca Ringkasan →</button>' +
                '<a class="bwi-ext-link" href="' + escHtml(extLink) + '" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">Sumber ↗</a>' +
            '</div>' +
            '</article>';
    };

    if (homeWrap && homeGrid) {
        homeGrid.innerHTML = list.slice(0, 3).map(function (x, i) { return makeCard(x, i); }).join('');
        homeWrap.classList.remove('hidden');
    }
    if (allWrap && allGrid) {
        allGrid.innerHTML = list.slice(0, 6).map(function (x, i) { return makeCard(x, i); }).join('');
        allWrap.classList.remove('hidden');
    }
}

async function loadBwi24JamNews() {
    var freshCache = false;
    try {
        var rawC = localStorage.getItem(BWI_CACHE_KEY);
        if (rawC) {
            var parsedC = JSON.parse(rawC);
            if (parsedC && Array.isArray(parsedC.items) && parsedC.items.length) {
                renderBwi24JamNews(parsedC.items);
                if (parsedC.ts && (Date.now() - parsedC.ts) < BWI_CACHE_TTL) {
                    freshCache = true;
                }
            }
        }
    } catch (e) { }

    if (freshCache || !GAS_URL) return;
    try {
        var res = await fetch(GAS_URL + '?action=getBwi24Jam', { redirect: 'follow' });
        var data = await res.json();
        if (data && data.ok && Array.isArray(data.items) && data.items.length) {
            renderBwi24JamNews(data.items);
            try {
                localStorage.setItem(BWI_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: data.items }));
            } catch (ce) { }
        }
    } catch (err) {
        console.warn('Kabar BWI24JAM dilewati:', err.message);
    }
}

setTimeout(function () { loadBwi24JamNews(); }, 250);

