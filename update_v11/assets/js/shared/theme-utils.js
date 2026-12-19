/**
 * Utilitas Tema & Warna Bersama (Website Publik & Admin Panel Desa Tegalsari)
 * Dipakai oleh index.html dan admin.html tanpa duplikasi logika.
 */
var THEME_PRESETS = {
    zamrud:      { p: '#1b7a46', a: '#e59824', bg: '#f4f7f1', hdr: '#145a34', card: '#ffffff' },
    toska:       { p: '#0f766e', a: '#f59e0b', bg: '#f1f7f6', hdr: '#0c5b55', card: '#ffffff' },
    terakota:    { p: '#2b5d44', a: '#d96b27', bg: '#f6f4ef', hdr: '#1f4632', card: '#ffffff' },
    navy:        { p: '#1d4ed8', a: '#eab308', bg: '#f2f5fa', hdr: '#173ba6', card: '#ffffff' },
    marun:       { p: '#9f1239', a: '#e59824', bg: '#f9f3f5', hdr: '#7c0e2c', card: '#ffffff' },
    darkglass:   { p: '#b45309', a: '#f97316', bg: '#111317', hdr: '#111317', card: '#1e222b', glass: true },
    glasscustom: { p: '#1b7a46', a: '#e59824', bg: '#e8f3ee', hdr: '#0d3b2e', card: '#ffffff', glass: true }
};
var GLASS_QUICK_PALETTES = {
    emerald:  { label: '🌿 Emerald Banyuwangi',   hdr: '#0d3b2e', bg: '#e8f3ee', card: '#ffffff', a: '#e59824', p: '#1b7a46' },
    samudra:  { label: '🌊 Samudra Smart Village', hdr: '#0f2942', bg: '#eaf2f8', card: '#ffffff', a: '#0ea5e9', p: '#0284c7' },
    kristal:  { label: '☀️ Kristal Putih',         hdr: '#ffffff', bg: '#eef2f7', card: '#ffffff', a: '#16a34a', p: '#2563eb' },
    navy:     { label: '🏛️ Eksekutif Navy & Emas', hdr: '#102542', bg: '#f1f4f9', card: '#ffffff', a: '#d97706', p: '#1d4ed8' },
    terakota: { label: '🌾 Senja Terakota & Sage', hdr: '#264635', bg: '#f5efe6', card: '#fffdf9', a: '#d96b27', p: '#2f7d4f' },
    aurora:   { label: '🌌 Midnight Aurora Glass', hdr: '#0b1220', bg: '#0f172a', card: '#1e293b', a: '#10b981', p: '#38bdf8' },
    gandrung: { label: '🌺 Gandrung Marun & Emas', hdr: '#5c0e24', bg: '#f9f2f4', card: '#ffffff', a: '#e59824', p: '#9f1239' }
};
var PALETTE_CACHE_KEY = 'desa_palette_v1';

function isGlassPreset(key) {
    return key === 'darkglass' || key === 'glasscustom';
}

function applyGlassVarsToRoot(rootEl, key, p, a, b, hdr, card) {
    rootEl.setAttribute('data-style', 'darkglass');
    var bgIsLight = contrastText(b) === '#141c17';
    if (key === 'glasscustom') {
        var hdrCol = /^#[0-9a-f]{6}$/i.test(hdr || '') ? hdr : THEME_PRESETS.glasscustom.hdr;
        var cardCol = /^#[0-9a-f]{6}$/i.test(card || '') ? card : THEME_PRESETS.glasscustom.card;
        var hdrIsLight = contrastText(hdrCol) === '#141c17';
        var cardIsLight = contrastText(cardCol) === '#141c17';

        rootEl.style.setProperty('--primary', cardIsLight ? mixHex(p, [0, 0, 0], 0.08) : mixHex(a, [255, 255, 255], 0.14));
        rootEl.style.setProperty('--primary-dark', mixHex(hdrCol, [0, 0, 0], 0.26));
        rootEl.style.setProperty('--accent', cardIsLight ? mixHex(a, [0, 0, 0], 0.08) : mixHex(a, [255, 255, 255], 0.18));

        rootEl.style.setProperty('--dg-base', b);
        rootEl.style.setProperty('--dg-chrome', rgbaHex(hdrCol, hdrIsLight ? 0.80 : 0.78));
        rootEl.style.setProperty('--dg-hdr-text', hdrIsLight ? '#141c17' : '#f8fafc');
        rootEl.style.setProperty('--dg-hdr-muted', hdrIsLight ? '#475569' : 'rgba(248,250,252,.78)');
        rootEl.style.setProperty('--dg-hdr-border', hdrIsLight ? 'rgba(15,23,42,.13)' : 'rgba(255,255,255,.18)');
        rootEl.style.setProperty('--dg-hdr-chip', hdrIsLight ? 'rgba(15,23,42,.06)' : 'rgba(255,255,255,.12)');

        rootEl.style.setProperty('--dg-glass', rgbaHex(cardCol, cardIsLight ? 0.68 : 0.72));
        rootEl.style.setProperty('--dg-glass-sub', rgbaHex(cardCol, cardIsLight ? 0.50 : 0.54));
        rootEl.style.setProperty('--dg-panel', rgbaHex(cardCol, 0.95));
        rootEl.style.setProperty('--dg-border', cardIsLight ? 'rgba(15,23,42,.13)' : 'rgba(255,255,255,.16)');
        rootEl.style.setProperty('--dg-input', cardIsLight ? rgbaHex(cardCol, 0.88) : rgbaHex(mixHex(cardCol, [0, 0, 0], 0.20), 0.78));
        rootEl.style.setProperty('--dg-text', cardIsLight ? '#141c17' : '#f8fafc');
        rootEl.style.setProperty('--dg-muted', cardIsLight ? '#475569' : '#cbd5e1');

        rootEl.style.setProperty('--dg-glow-1', rgbaHex(p, bgIsLight ? 0.24 : 0.42));
        rootEl.style.setProperty('--dg-glow-2', rgbaHex(a, bgIsLight ? 0.20 : 0.36));
        rootEl.style.setProperty('--dg-glow-3', rgbaHex(hdrCol, bgIsLight ? 0.18 : 0.36));
        return;
    }

    // Mode darkglass standar
    rootEl.style.setProperty('--primary', bgIsLight ? mixHex(p, [0, 0, 0], 0.12) : mixHex(a, [255, 255, 255], 0.12));
    rootEl.style.setProperty('--primary-dark', mixHex(p, [0, 0, 0], 0.32));
    rootEl.style.setProperty('--accent', bgIsLight ? mixHex(a, [0, 0, 0], 0.1) : mixHex(a, [255, 255, 255], 0.18));
    rootEl.style.setProperty('--dg-base', b);
    rootEl.style.setProperty('--dg-chrome', rgbaHex(b, bgIsLight ? 0.78 : 0.70));
    rootEl.style.setProperty('--dg-panel', rgbaHex(b, 0.94));
    rootEl.style.setProperty('--dg-glass', bgIsLight ? 'rgba(255,255,255,.62)' : 'rgba(255,255,255,.068)');
    rootEl.style.setProperty('--dg-glass-sub', bgIsLight ? 'rgba(255,255,255,.46)' : 'rgba(255,255,255,.052)');
    rootEl.style.setProperty('--dg-border', bgIsLight ? 'rgba(15,23,42,.15)' : 'rgba(255,255,255,.15)');
    rootEl.style.setProperty('--dg-input', bgIsLight ? 'rgba(255,255,255,.78)' : rgbaHex(mixHex(b, [0, 0, 0], 0.22), 0.65));
    rootEl.style.setProperty('--dg-text', bgIsLight ? '#141c17' : '#f8fafc');
    rootEl.style.setProperty('--dg-muted', bgIsLight ? '#475569' : '#b6b8be');
    rootEl.style.setProperty('--dg-hdr-text', bgIsLight ? '#141c17' : '#f8fafc');
    rootEl.style.setProperty('--dg-hdr-muted', bgIsLight ? '#475569' : '#b6b8be');
    rootEl.style.setProperty('--dg-hdr-border', bgIsLight ? 'rgba(15,23,42,.15)' : 'rgba(255,255,255,.15)');
    rootEl.style.setProperty('--dg-hdr-chip', bgIsLight ? 'rgba(255,255,255,.46)' : 'rgba(255,255,255,.052)');
    rootEl.style.setProperty('--dg-glow-1', rgbaHex(p, bgIsLight ? 0.28 : 0.46));
    rootEl.style.setProperty('--dg-glow-2', rgbaHex(a, bgIsLight ? 0.24 : 0.40));
    rootEl.style.setProperty('--dg-glow-3', rgbaHex(mixHex(p, [28, 68, 126], 0.58), bgIsLight ? 0.22 : 0.42));
}

function hexToRgb(hex) {
    var h = String(hex || '#1b7a46').replace('#', '').trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-f]{6}$/i.test(h)) h = '1b7a46';
    var n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function mixHex(hex, targetRgb, weight) {
    var c = hexToRgb(hex);
    var r = Math.round(c.r + (targetRgb[0] - c.r) * weight);
    var g = Math.round(c.g + (targetRgb[1] - c.g) * weight);
    var b = Math.round(c.b + (targetRgb[2] - c.b) * weight);
    return '#' + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'); }).join('');
}

function rgbaHex(hex, alpha) {
    var c = hexToRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + alpha + ')';
}

function contrastText(hex) {
    var c = hexToRgb(hex);
    var lum = (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
    return lum > 0.62 ? '#141c17' : '#ffffff';
}
