/**
 * Inti Admin Panel Desa Tegalsari:
 * State, Skema Tabel, Tema Warna, AdminLoader, apiPost, Toast & Cache Lokal.
 */
var state = {
    gasUrl: (window.DESA_CONFIG && window.DESA_CONFIG.gasUrl) || localStorage.getItem('desa_gas_url') || '',
    username: sessionStorage.getItem('desa_admin_user') || '',
    password: sessionStorage.getItem('desa_admin_pass') || '',
    data: {
        pengaturan: {},
        dusun: [],
        perangkat: [],
        bpd: [],
        layanan: [],
        transparansi: [],
        potensi: [],
        umkm: [],
        berita: [],
        pesan: []
    }
};

var TABLE_FIELDS = {
    Dusun: [
        { k: 'ikon', l: 'Ikon', p: '🏛️' },
        { k: 'nama', l: 'Nama Dusun', p: 'Dusun Krajan 1' },
        { k: 'deskripsi', l: 'Deskripsi', p: 'Keterangan wilayah dusun', wide: true }
    ],
    Perangkat: [
        { k: 'kategori', l: 'Kategori', type: 'select', opts: ['Kepala Desa', 'Sekretaris Desa', 'Kaur', 'Kasi', 'Kadus', 'Staf & Pendukung'] },
        { k: 'jabatan', l: 'Jabatan', p: 'Kaur Keuangan / Operator / Tenaga Administrasi / Resepsionis / Keamanan / Kebersihan' },
        { k: 'nama', l: 'Nama Pejabat / Petugas', p: 'Nama lengkap' },
        { k: 'foto', l: 'Foto', type: 'image' },
        { k: 'tugas', l: 'Tugas / Keterangan', p: 'Uraian singkat tugas', wide: true }
    ],
    BPD: [
        { k: 'posisi', l: 'Posisi', type: 'select', opts: ['Ketua', 'Wakil Ketua', 'Sekretaris', 'Anggota'] },
        { k: 'jabatan', l: 'Label Jabatan', p: 'Ketua BPD / Anggota BPD' },
        { k: 'nama', l: 'Nama', p: 'Nama lengkap' },
        { k: 'dusun', l: 'Perwakilan Dusun', p: 'Perwakilan Dusun Krajan 1' },
        { k: 'foto', l: 'Foto', type: 'image' },
        { k: 'keterangan', l: 'Keterangan (opsional)', p: 'Deskripsi singkat' }
    ],
    Lembaga: [
        { k: 'kategori', l: 'Lembaga', type: 'select', opts: ['RT/RW', 'PKK', 'Karang Taruna', 'Posyandu', 'BUMDes', 'KDMP'] },
        { k: 'jabatan', l: 'Jabatan / Unit', p: 'Ketua / Direktur / Sekretaris / Bendahara / Pengawas' },
        { k: 'nama', l: 'Nama Pengurus / Penanggung Jawab', p: 'Nama lengkap' },
        { k: 'wilayah', l: 'Wilayah / Unit Usaha', p: 'Dusun Krajan 1 / Desa Tegalsari / Unit Sembako' },
        { k: 'foto', l: 'Foto (opsional)', type: 'image' },
        { k: 'keterangan', l: 'Keterangan / Program', p: 'Uraian singkat tugas atau jadwal kegiatan', wide: true }
    ],
    Layanan: [
        { k: 'ikon', l: 'Ikon', p: '📄' },
        { k: 'judul', l: 'Nama Layanan', p: 'Surat Online' },
        { k: 'tautan', l: 'Tautan (opsional)', p: '#surat-online / #kontak / https://...' },
        { k: 'deskripsi', l: 'Deskripsi', p: 'Penjelasan layanan', wide: true }
    ],
    Transparansi: [
        { k: 'ikon', l: 'Ikon', p: '📊' },
        { k: 'judul', l: 'Judul', p: 'APBDes 2026' },
        { k: 'deskripsi', l: 'Deskripsi', p: 'Penjelasan singkat', wide: true }
    ],
    ProdukHukum: [
        { k: 'tahun', l: 'Tahun', p: '2026' },
        { k: 'jenis', l: 'Jenis Produk Hukum', type: 'select', opts: ['Keputusan Kepala Desa', 'Peraturan Kepala Desa', 'Peraturan Desa'] },
        { k: 'nomor', l: 'Nomor Dokumen', p: 'No. 1 Tahun 2026 / 400.10.2.2/...' },
        { k: 'judul', l: 'Judul Produk Hukum', p: 'Contoh: Penetapan TPK Desa Tahun 2026', wide: true },
        { k: 'pdfUrl', l: 'File Dokumen PDF', type: 'pdf', p: 'Tempel tautan PDF / Google Drive atau klik Upload PDF', wide: true },
        { k: 'tentang', l: 'Tentang / Ringkasan Singkat', p: 'Uraian singkat isi keputusan atau peraturan', type: 'textarea', rows: 2, wide: true }
    ],
    APBDes: [
        { k: 'tahun', l: 'Tahun', p: '2026' },
        {
            k: 'jenis',
            l: 'Jenis APBDes',
            type: 'select',
            opts: ['Pendapatan', 'Belanja', 'Pembiayaan']
        },
        { k: 'bidang', l: 'Bidang / Sumber / Uraian', p: 'Pilih atau ketik nama bidang / sumber', datalist: 'apbdes' },
        { k: 'anggaran', l: 'Anggaran (Rp)', p: '650000000' },
        { k: 'realisasi', l: 'Realisasi (Rp)', p: '520000000' },
        { k: 'keterangan', l: 'Keterangan / Rincian', p: 'Uraian singkat kegiatan atau sumber anggaran', wide: true }
    ],
    Potensi: [
        { k: 'ikon', l: 'Ikon', p: '🛍️' },
        { k: 'judul', l: 'Judul Potensi', p: 'UMKM & Lapak Desa' },
        { k: 'deskripsi', l: 'Deskripsi', p: 'Penjelasan singkat', wide: true }
    ],
    UMKM: [
        { k: 'nama', l: 'Nama Produk UMKM', p: 'Contoh: Keripik Pisang Cokelat 250g', wide: true },
        { k: 'kategori', l: 'Kategori', type: 'select', opts: ['Kuliner', 'Hasil Tani', 'Minuman', 'Kerajinan', 'Fashion', 'Tanaman', 'Jasa'] },
        { k: 'badge', l: 'Label / Badge', type: 'select', opts: ['', 'Star+', 'Laris', 'BUMDes', 'Halal', 'Baru'] },
        { k: 'harga', l: 'Harga Jual (Rp)', p: '25000' },
        { k: 'harga_coret', l: 'Harga Coret / Promo (Opsional)', p: '32000' },
        { k: 'satuan', l: 'Satuan / Kemasan', p: 'Pouch 250g / Kg / Pcs' },
        { k: 'stok', l: 'Stok Tersedia', p: '50' },
        { k: 'toko', l: 'Nama Toko / Lapak', p: 'Contoh: Dapur Bu Sari' },
        { k: 'dusun', l: 'Lokasi Dusun', p: 'Dusun Krajan 1' },
        { k: 'wa', l: 'No. WhatsApp Penjual', p: '6281234567890' },
        { k: 'rating', l: 'Rating (1.0–5.0)', p: '4.9' },
        { k: 'terjual', l: 'Jumlah Terjual', p: '120' },
        { k: 'foto', l: 'Foto Produk (Persegi 1:1)', type: 'image', square: true, maxW: 800, wide: true },
        { k: 'deskripsi', l: 'Deskripsi Produk', p: 'Jelaskan keunggulan, komposisi, ukuran, dan info pengiriman COD desa...', type: 'textarea', rows: 2, wide: true }
    ],
    Berita: [
        { k: 'tanggal', l: 'Tanggal', type: 'date' },
        { k: 'judul', l: 'Judul Berita', p: 'Judul berita desa' },
        { k: 'foto', l: 'Foto Berita', type: 'image', square: true, maxW: 1000 },
        { k: 'ringkasan', l: 'Isi Berita Lengkap', p: 'Tulis isi berita lengkap di sini...', type: 'richtext', wide: true }
    ],
    Agenda: [
        { k: 'tanggal', l: 'Tanggal Kegiatan', type: 'date' },
        { k: 'waktu', l: 'Jam / Waktu', p: '07.30 WIB – Selesai' },
        { k: 'kategori', l: 'Kategori Kegiatan', opts: ['Hari Besar & Upacara', 'Lomba & Olahraga', 'Pemerintahan & Musdes', 'Kesehatan & Sosial', 'Budaya & Keagamaan'] },
        { k: 'status', l: 'Status', opts: ['Akan Datang', 'Berlangsung', 'Selesai', 'Ditunda'] },
        { k: 'judul', l: 'Nama Kegiatan Resmi', p: 'Contoh: Upacara HUT RI / Lomba Gerak Jalan Umum & Pelajar', wide: true },
        { k: 'lokasi', l: 'Lokasi / Rute', p: 'Lapangan Desa Tegalsari / Start Balai Desa' },
        { k: 'peserta', l: 'Sasaran / Peserta', p: 'Pelajar SD/SMP/SMA, Perangkat Desa & Warga Umum' },
        { k: 'poster', l: 'Poster / Pamflet (Opsional)', type: 'image', square: true, maxW: 1000 },
        { k: 'keterangan', l: 'Keterangan / Syarat / Detail Acara', p: 'Tulis detail acara, jadwal pendaftaran, dresscode, atau info penting lainnya...', type: 'textarea', rows: 3, wide: true }
    ],
    Users: [
        { k: 'username', l: 'Username', p: 'mis. kaur_keuangan' },
        { k: 'password', l: 'Password', p: 'Minimal 6 karakter' },
        { k: 'nama', l: 'Nama Lengkap / Unit', p: 'Contoh: Imam Mubarok' },
        { k: 'role', l: 'Peran (Role)', type: 'select', opts: ['admin', 'operator', 'kaur_keuangan', 'kasi_pembangunan', 'pelayanan', 'bpd', 'karang_taruna', 'pkk', 'posyandu', 'kustom'] },
        { k: 'status', l: 'Status', type: 'select', opts: ['Aktif', 'Nonaktif'] },
        { k: 'last_login', l: 'Login Terakhir' },
        { k: 'custom_tabs', l: 'Hak Akses Menu' },
        { k: 'custom_caps', l: 'Hak Khusus' }
    ]
};

var KEY_MAP = {
    Dusun: 'dusun',
    Perangkat: 'perangkat',
    BPD: 'bpd',
    Lembaga: 'lembaga',
    Layanan: 'layanan',
    Transparansi: 'transparansi',
    ProdukHukum: 'produk_hukum',
    APBDes: 'apbdes',
    Potensi: 'potensi',
    UMKM: 'umkm',
    Berita: 'berita',
    Agenda: 'agenda',
    Users: 'users'
};


var TAB_TABLE_MAP = {
    profil: ['Dusun'],
    perangkat: ['Perangkat'],
    bpd: ['BPD'],
    lembaga: ['Lembaga'],
    apbdes: ['APBDes'],
    'produk-hukum': ['ProdukHukum'],
    konten: ['Layanan', 'Transparansi', 'Potensi'],
    umkm: ['UMKM'],
    berita: ['Berita'],
    agenda: ['Agenda'],
    users: ['Users']
};

var activePalette = { preset: 'zamrud', primary: '#1b7a46', accent: '#e59824', bg: '#f3f6f1' };
function applyColorPalette(preset, customP, customA, customBg, saveLocal) {
    if (typeof customBg === 'boolean') { saveLocal = customBg; customBg = ''; }
    var key = preset && (THEME_PRESETS[preset] || preset === 'custom') ? preset : 'zamrud';
    var def = THEME_PRESETS[key] || THEME_PRESETS.zamrud;
    var hasP = /^#[0-9a-f]{6}$/i.test(customP || '');
    var hasA = /^#[0-9a-f]{6}$/i.test(customA || '');
    var hasBg = /^#[0-9a-f]{6}$/i.test(customBg || '');
    var p = hasP ? customP : def.p;
    var a = hasA ? customA : def.a;
    var b = hasBg ? customBg : def.bg;
    activePalette = { preset: key, primary: p, accent: a, bg: b };

    var btnLight = mixHex(a, [255, 255, 255], 0.14);
    var btnDark = mixHex(a, [0, 0, 0], 0.16);
    var btnText = contrastText(a);
    var btnShadow = rgbaHex(a, 0.34);

    root.style.setProperty('--btn-solid', a);
    root.style.setProperty('--btn-grad', 'linear-gradient(135deg, ' + btnLight + ', ' + btnDark + ')');
    root.style.setProperty('--btn-text', btnText);
    root.style.setProperty('--btn-shadow', btnShadow);

    if (key === 'darkglass') {
        root.setAttribute('data-style', 'darkglass');
        var bgIsLight = contrastText(b) === '#141c17';
        root.style.setProperty('--primary', bgIsLight ? mixHex(p, [0, 0, 0], 0.12) : mixHex(a, [255, 255, 255], 0.12));
        root.style.setProperty('--primary-dark', mixHex(p, [0, 0, 0], 0.32));
        root.style.setProperty('--accent', bgIsLight ? mixHex(a, [0, 0, 0], 0.1) : mixHex(a, [255, 255, 255], 0.18));
        root.style.setProperty('--dg-base', b);
        root.style.setProperty('--dg-chrome', rgbaHex(b, bgIsLight ? 0.78 : 0.70));
        root.style.setProperty('--dg-panel', rgbaHex(b, 0.94));
        root.style.setProperty('--dg-glass', bgIsLight ? 'rgba(255,255,255,.62)' : 'rgba(255,255,255,.068)');
        root.style.setProperty('--dg-glass-sub', bgIsLight ? 'rgba(255,255,255,.46)' : 'rgba(255,255,255,.052)');
        root.style.setProperty('--dg-border', bgIsLight ? 'rgba(15,23,42,.15)' : 'rgba(255,255,255,.15)');
        root.style.setProperty('--dg-input', bgIsLight ? 'rgba(255,255,255,.78)' : rgbaHex(mixHex(b, [0, 0, 0], 0.22), 0.65));
        root.style.setProperty('--dg-text', bgIsLight ? '#141c17' : '#f8fafc');
        root.style.setProperty('--dg-muted', bgIsLight ? '#475569' : '#b6b8be');
        root.style.setProperty('--dg-glow-1', rgbaHex(p, bgIsLight ? 0.28 : 0.46));
        root.style.setProperty('--dg-glow-2', rgbaHex(a, bgIsLight ? 0.24 : 0.40));
        root.style.setProperty('--dg-glow-3', rgbaHex(mixHex(p, [28, 68, 126], 0.58), bgIsLight ? 0.22 : 0.42));
        ['--bg', '--side-bg', '--login-bg'].forEach(function (v) { root.style.removeProperty(v); });
    } else {
        root.removeAttribute('data-style');
        var isDark = root.getAttribute('data-theme') === 'dark';
        var pDisplay = isDark ? mixHex(p, [255, 255, 255], 0.36) : p;
        var pMid = mixHex(p, [0, 0, 0], isDark ? 0.45 : 0.22);
        var pDeep = mixHex(p, [0, 0, 0], isDark ? 0.62 : 0.38);
        var pDarkest = mixHex(p, [0, 0, 0], isDark ? 0.76 : 0.52);
        var aDisplay = isDark ? mixHex(a, [255, 255, 255], 0.16) : a;

        root.style.setProperty('--primary', pDisplay);
        root.style.setProperty('--primary-dark', pDeep);
        root.style.setProperty('--accent', aDisplay);
        root.style.setProperty('--side-bg', 'linear-gradient(180deg, ' + pDeep + ' 0%, ' + pMid + ' 55%, ' + pDarkest + ' 100%)');
        root.style.setProperty('--login-bg', 'radial-gradient(circle at 20% 20%, ' + pMid + ' 0%, ' + pDeep + ' 48%, ' + pDarkest + ' 100%)');
        if (!isDark && hasBg) root.style.setProperty('--bg', b);
        else root.style.removeProperty('--bg');
    }

    var inpP = document.getElementById('inp_theme_preset');
    var inpC1 = document.getElementById('inp_theme_primary');
    var inpC2 = document.getElementById('inp_theme_accent');
    var inpBg = document.getElementById('inp_theme_bg');
    if (inpP) inpP.value = key;
    if (inpC1) inpC1.value = p;
    if (inpC2) inpC2.value = a;
    if (inpBg) inpBg.value = b;
    var hx1 = document.getElementById('hexThemePrimary');
    var hx2 = document.getElementById('hexThemeAccent');
    var hx3 = document.getElementById('hexThemeBg');
    if (hx1) hx1.textContent = p.toUpperCase();
    if (hx2) hx2.textContent = a.toUpperCase();
    if (hx3) hx3.textContent = b.toUpperCase();
    var sw1 = document.getElementById('swCustomP');
    var sw2 = document.getElementById('swCustomA');
    if (sw1) sw1.style.background = p;
    if (sw2) sw2.style.background = a;
    document.querySelectorAll('#themePresetGrid .theme-opt').forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.preset === key);
    });
    if (saveLocal) {
        try { localStorage.setItem(PALETTE_CACHE_KEY, JSON.stringify(activePalette)); } catch (e) { }
    }
}
function selectThemePreset(preset) {
    if (preset === 'custom') {
        var p = (document.getElementById('inp_theme_primary') || {}).value || activePalette.primary;
        var a = (document.getElementById('inp_theme_accent') || {}).value || activePalette.accent;
        var b = (document.getElementById('inp_theme_bg') || {}).value || activePalette.bg || '#f3f6f1';
        applyColorPalette('custom', p, a, b, false);
    } else {
        applyColorPalette(preset, '', '', '', false);
    }
}
function onCustomColorInput() {
    var p = document.getElementById('inp_theme_primary').value;
    var a = document.getElementById('inp_theme_accent').value;
    var b = (document.getElementById('inp_theme_bg') || {}).value || '';
    var keepMode = activePalette.preset === 'darkglass' ? 'darkglass' : 'custom';
    applyColorPalette(keepMode, p, a, b, false);
}
function resetPresetColors() {
    var key = THEME_PRESETS[activePalette.preset] ? activePalette.preset : 'zamrud';
    applyColorPalette(key, '', '', '', false);
}

var root = document.documentElement, btnTheme = document.getElementById('btnTheme');
function applyTheme(t) {
    if (t) root.setAttribute('data-theme', t);
    btnTheme.textContent = root.getAttribute('data-theme') === 'dark' ? '☀️' : '🌙';
    applyColorPalette(activePalette.preset, activePalette.primary, activePalette.accent, activePalette.bg || '', false);
}
try {
    var savedPal = JSON.parse(localStorage.getItem(PALETTE_CACHE_KEY) || 'null');
    if (savedPal && savedPal.preset) activePalette = savedPal;
} catch (e) { }
applyTheme(localStorage.getItem('tema') || 'light');
btnTheme.onclick = function () {
    var n = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    localStorage.setItem('tema', n);
    applyTheme(n);
};


function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove('show') }, 3000);
}

function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Progress Bar Controller (Admin Panel)
var AdminLoader = (function () {
    var topEl = document.getElementById('topProg');
    var topBar = document.getElementById('topProgBar');
    var pillEl = document.getElementById('progPill');
    var pillTxt = document.getElementById('progPillText');
    var pillFill = document.getElementById('progPillFill');
    var pillPct = document.getElementById('progPillPct');
    var pct = 0, timer = null, active = 0;

    var ACTION_LABELS = {
        login: 'Memverifikasi akun...',
        getAdminData: 'Memuat data Admin...',
        getExternalData: 'Menyinkronkan APBDes & Pembangunan...',
        saveSettings: 'Menyimpan pengaturan...',
        saveTable: 'Menyimpan data...',
        uploadImage: 'Mengupload gambar...',
        uploadDocument: 'Mengupload dokumen PDF...',
        clearCache: 'Menyinkronkan data live...',
        updateMessageStatus: 'Memperbarui status pesan...',
        deleteMessage: 'Menghapus pesan...'
    };

    function paint(v) {
        pct = Math.max(0, Math.min(100, v));
        if (topBar) topBar.style.width = pct + '%';
        if (pillFill) pillFill.style.width = pct + '%';
        if (pillPct) pillPct.textContent = Math.round(pct) + '%';
    }
    function start(label) {
        active++;
        if (pillTxt) pillTxt.textContent = label || 'Memproses...';
        if (topEl) topEl.classList.add('show');
        if (pillEl) pillEl.classList.add('show');
        if (pct < 15 || pct >= 95) paint(16);
        clearInterval(timer);
        timer = setInterval(function () {
            // Berhenti halus di maksimal 92% sampai server benar-benar merespons (tidak pernah palsu 100%)
            var next = pct + Math.max(0.35, (92 - pct) * 0.12);
            paint(Math.min(92, next));
        }, 160);
    }
    function done() {
        active = Math.max(0, active - 1);
        if (active > 0) return;
        clearInterval(timer);
        paint(100);
        setTimeout(function () {
            if (active === 0) {
                if (topEl) topEl.classList.remove('show');
                if (pillEl) pillEl.classList.remove('show');
                setTimeout(function () { if (active === 0) paint(0); }, 280);
            }
        }, 260);
    }
    function setLabel(label) {
        if (pillTxt && label) pillTxt.textContent = label;
    }
    function labelFor(action) {
        return ACTION_LABELS[action] || 'Memproses data...';
    }
    return { start: start, done: done, setLabel: setLabel, labelFor: labelFor };
})();

var IDEMPOTENT_ACTIONS = {
    login: true,
    getAdminData: true,
    getExternalData: true,
    saveSettings: true,
    saveTable: true,
    clearCache: true,
    updateMessageStatus: true,
    deleteMessage: true
};

async function apiPost(payload, opts) {
    if (!state.gasUrl) throw new Error('URL Web App GAS belum diisi.');
    var action = (payload && payload.action) || '';
    var silent = !!(opts && opts.silent);
    var isUpload = action === 'uploadImage' || action === 'uploadDocument';
    var canRetry = !isUpload && !!IDEMPOTENT_ACTIONS[action] && !(opts && opts.noRetry);
    var maxAttempts = canRetry ? ((opts && opts.retries) || 3) : 1;
    var baseTimeout = (opts && opts.timeoutMs) || (isUpload ? 45000 : (action === 'getExternalData' ? 30000 : 15000));
    var bodyStr = JSON.stringify(payload);

    if (!silent) AdminLoader.start(AdminLoader.labelFor(action));
    try {
        var lastErr = null;
        for (var attempt = 1; attempt <= maxAttempts; attempt++) {
            var attemptTimeout = attempt === 1 ? baseTimeout : Math.min(35000, baseTimeout + (attempt - 1) * 7000);
            var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
            var timeoutId = controller ? setTimeout(function () { controller.abort(); }, attemptTimeout) : null;
            try {
                if (attempt > 1 && !silent) {
                    AdminLoader.setLabel('↻ Koneksi tersendat, mencoba ulang (' + attempt + '/' + maxAttempts + ')...');
                }
                // Tambahkan parameter acak saat retry agar melewati koneksi keep-alive yang macet
                var targetUrl = state.gasUrl;
                if (attempt > 1) {
                    targetUrl += (targetUrl.indexOf('?') === -1 ? '?' : '&') + '_r=' + Date.now() + '_' + attempt;
                }
                var fetchOpts = {
                    method: 'POST',
                    redirect: 'follow',
                    cache: 'no-store',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: bodyStr
                };
                if (controller) fetchOpts.signal = controller.signal;
                var res = await fetch(targetUrl, fetchOpts);
                if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
                var rawText = await res.text();
                var json;
                try {
                    json = JSON.parse(rawText);
                } catch (parseErr) {
                    throw new Error('Respons server tidak valid (bukan JSON). Pastikan Apps Script sudah di-Deploy dengan akses "Siapa saja (Anyone)".');
                }
                if (!json.ok) {
                    var srvErr = new Error(json.error || 'Terjadi kesalahan pada server.');
                    srvErr._noRetry = true;
                    throw srvErr;
                }
                return json;
            } catch (err) {
                if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
                lastErr = err;
                var isTransient = !err._noRetry && (
                    err.name === 'AbortError' ||
                    /failed to fetch|networkerror|load failed|network/i.test(String(err.message || ''))
                );
                if (isTransient && attempt < maxAttempts) {
                    await new Promise(function (r) { setTimeout(r, 450); });
                    continue;
                }
                if (err.name === 'AbortError') {
                    throw new Error('Server Google Apps Script terlalu lama merespons setelah ' + attempt + 'x percobaan (timeout). Periksa koneksi internet lalu coba klik ulang.');
                }
                if (/failed to fetch|networkerror|load failed/i.test(String(err.message || ''))) {
                    throw new Error('Gagal terhubung ke Google Apps Script (Failed to fetch). Pastikan koneksi stabil dan Apps Script sudah Deploy Versi Baru dengan akses "Siapa saja (Anyone)".');
                }
                throw err;
            }
        }
        throw lastErr || new Error('Gagal memproses permintaan ke server.');
    } finally {
        if (!silent) AdminLoader.done();
    }
}

// Login

var AVATAR_SVG = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' fill='%23dfe8da'/><circle cx='60' cy='46' r='22' fill='%232f7d4f' opacity='.75'/><path d='M22 108c4-22 20-34 38-34s34 12 38 34' fill='%232f7d4f' opacity='.75'/></svg>";

function canEditBeritaRow(row) {
    if (state.user && state.user.canModerateAllNews) return true;
    var owner = String((row && row.penulis) || '').trim().toLowerCase();
    var me = String(state.username || '').trim().toLowerCase();
    return !!owner && owner === me;
}

function getAdminCacheKey() {
    return 'desa_admin_cache_v1_' + String(state.username || 'guest').toLowerCase();
}
function saveAdminLocalCache(data) {
    try {
        if (!data || !data.pengaturan) return;
        localStorage.setItem(getAdminCacheKey(), JSON.stringify(data));
    } catch (e) { }
}
function readAdminLocalCache() {
    try {
        var raw = localStorage.getItem(getAdminCacheKey());
        return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
}


function parseRpNum(v) {
    if (typeof v === 'number') return isNaN(v) ? 0 : v;
    var s = String(v || '0').trim();
    if (!s) return 0;
    if (s.indexOf(',') !== -1) {
        s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
        s = s.replace(/\./g, '');
    }
    var n = parseFloat(s.replace(/[^\d.-]/g, ''));
    return isNaN(n) ? 0 : n;
}

function fmtRpAdmin(v) {
    var n = parseRpNum(v);
    var hasDec = Math.abs(n - Math.round(n)) > 0.005;
    return (n < 0 ? '- ' : '') + 'Rp ' + Math.abs(n).toLocaleString('id-ID', {
        minimumFractionDigits: hasDec ? 2 : 0,
        maximumFractionDigits: hasDec ? 2 : 0
    });
}

