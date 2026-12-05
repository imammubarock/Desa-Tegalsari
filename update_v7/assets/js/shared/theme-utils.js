/**
 * Utilitas Tema & Warna Bersama (Website Publik & Admin Panel Desa Tegalsari)
 * Dipakai oleh index.html dan admin.html tanpa duplikasi logika.
 */
var THEME_PRESETS = {
    zamrud:    { p: '#1b7a46', a: '#e59824', bg: '#f4f7f1' },
    toska:     { p: '#0f766e', a: '#f59e0b', bg: '#f1f7f6' },
    terakota:  { p: '#2b5d44', a: '#d96b27', bg: '#f6f4ef' },
    navy:      { p: '#1d4ed8', a: '#eab308', bg: '#f2f5fa' },
    marun:     { p: '#9f1239', a: '#e59824', bg: '#f9f3f5' },
    darkglass: { p: '#b45309', a: '#f97316', bg: '#111317', glass: true }
};
var PALETTE_CACHE_KEY = 'desa_palette_v1';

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
    return lum > 0.62 ? '#1f2a22' : '#ffffff';
}
