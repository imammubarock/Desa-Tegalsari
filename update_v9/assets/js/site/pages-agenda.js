/**
 * Modul Agenda Kegiatan Resmi Desa (Lazy-Loaded)
 */
// === AGENDA KEGIATAN RESMI DESA ===
var DEFAULT_AGENDA_SEED = [];
var AGENDA_CAT_META = {
    'Hari Besar & Upacara':  { ico: '🇮🇩', color: '#dc2626', short: 'Upacara' },
    'Lomba & Olahraga':      { ico: '🏃', color: '#f97316', short: 'Lomba & Olahraga' },
    'Pemerintahan & Musdes': { ico: '🏛️', color: '#1b7a46', short: 'Musdes' },
    'Kesehatan & Sosial':    { ico: '🩺', color: '#0ea5e9', short: 'Kesehatan & Sosial' },
    'Budaya & Keagamaan':    { ico: '🎭', color: '#8b5cf6', short: 'Budaya & Keagamaan' }
};
var AGENDA_MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGT', 'SEP', 'OKT', 'NOV', 'DES'];
var cachedAgendaRows = [];
var agendaState = { cat: 'Semua' };

function parseAgendaCal(tgl) {
    var m = String(tgl || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return { d: '--', mon: 'TGL', y: '', ts: 0 };
    var y = Number(m[1]), mo = Number(m[2]) - 1, d = Number(m[3]);
    return {
        d: String(d).padStart(2, '0'),
        mon: AGENDA_MONTHS_SHORT[mo] || 'BLN',
        y: String(y),
        ts: new Date(y, mo, d).getTime()
    };
}
function agendaStatusBadge(item) {
    var st = String(item.status || 'Akan Datang').trim();
    if (st === 'Selesai') return '<span class="apb-chip ok">✅ Selesai</span>';
    if (st === 'Berlangsung') return '<span class="apb-chip ok">🟢 Berlangsung</span>';
    if (st === 'Ditunda') return '<span class="apb-chip warn">⏸️ Ditunda</span>';
    var cal = parseAgendaCal(item.tanggal);
    if (cal.ts) {
        var now = new Date();
        var todayTs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        var diff = Math.round((cal.ts - todayTs) / 86400000);
        if (diff === 0) return '<span class="apb-chip ok">🔥 Hari Ini</span>';
        if (diff > 0 && diff <= 60) return '<span class="apb-chip warn">⏳ H-' + diff + '</span>';
    }
    return '<span class="apb-chip">📅 Akan Datang</span>';
}
function buildAgendaShareWa(item) {
    var txt = '📅 *AGENDA RESMI DESA TEGALSARI*\n' +
        '*' + (item.judul || 'Kegiatan Desa') + '*\n' +
        '📆 Tanggal: ' + (fmtDateId(item.tanggal) || '-') + '\n' +
        (item.waktu ? '🕒 Waktu: ' + item.waktu + '\n' : '') +
        (item.lokasi ? '📍 Lokasi: ' + item.lokasi + '\n' : '') +
        (item.peserta ? '👥 Peserta: ' + item.peserta + '\n' : '') +
        (item.keterangan ? '\n' + item.keterangan + '\n' : '') +
        '\nInfo selengkapnya di Website Resmi Desa Tegalsari.';
    return 'https://wa.me/?text=' + encodeURIComponent(txt);
}
function agendaCardHtml(item, idx, compact) {
    var meta = AGENDA_CAT_META[item.kategori] || { ico: '📅', color: '#1b7a46', short: item.kategori || 'Kegiatan Desa' };
    var cal = parseAgendaCal(item.tanggal);
    var posterUrl = fixImgUrl(item.poster, 800);
    var posterHtml = (!compact && posterUrl)
        ? '<img class="ag-poster" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="' + escHtml(posterUrl) + '" alt="' + escHtml(item.judul) + '">'
        : '';
    return '<article class="ag-card" style="--ag-c:' + meta.color + '" onclick="openAgendaModal(' + idx + ')">' +
        '<div class="ag-top">' +
        '<div class="ag-cal"><span class="ag-cal-m">' + escHtml(cal.mon) + '</span><span class="ag-cal-d">' + escHtml(cal.d) + '</span><span class="ag-cal-y">' + escHtml(cal.y) + '</span></div>' +
        '<div class="ag-info">' +
        '<div class="ag-badges"><span class="org-badge" style="margin:0">' + meta.ico + ' ' + escHtml(meta.short) + '</span>' + agendaStatusBadge(item) + '</div>' +
        '<h3 class="ag-title">' + escHtml(item.judul) + '</h3>' +
        '</div></div>' +
        posterHtml +
        '<div class="ag-meta">' +
        (item.waktu ? '<div><span>🕒</span><span class="m-lbl">' + escHtml(item.waktu) + '</span></div>' : '') +
        (item.lokasi ? '<div><span>📍</span><span class="m-lbl">' + escHtml(item.lokasi) + '</span></div>' : '') +
        (item.peserta ? '<div><span>👥</span><span class="m-lbl">' + escHtml(item.peserta) + '</span></div>' : '') +
        '</div>' +
        (item.keterangan ? '<p class="ag-desc">' + escHtml(item.keterangan) + '</p>' : '') +
        '<div class="ag-acts">' +
        '<button type="button" class="apb-btn primary" style="padding:6px 12px;font-size:.78rem" onclick="event.stopPropagation();openAgendaModal(' + idx + ')">👁️ Detail Acara</button>' +
        '<a class="apb-btn" style="padding:6px 12px;font-size:.78rem" href="' + escHtml(buildAgendaShareWa(item)) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()">📤 Bagikan WA</a>' +
        '</div></article>';
}
function openAgendaModal(idx) {
    var item = cachedAgendaRows && cachedAgendaRows[idx];
    if (!item) return;
    var meta = AGENDA_CAT_META[item.kategori] || { ico: '📅', short: item.kategori || 'Agenda Desa' };
    var modal = document.getElementById('newsModal');
    var imgEl = document.getElementById('newsModalImg');
    var dateEl = document.getElementById('newsModalDate');
    var titleEl = document.getElementById('newsModalTitle');
    var bodyEl = document.getElementById('newsModalBody');
    var prevBtn = document.getElementById('newsPrevBtn');
    var nextBtn = document.getElementById('newsNextBtn');

    if (dateEl) dateEl.textContent = meta.ico + ' ' + (item.kategori || 'Agenda Resmi') + ' • ' + (fmtDateId(item.tanggal) || '-');
    if (titleEl) titleEl.textContent = item.judul || '';
    var pUrl = fixImgUrl(item.poster, 1200);
    if (imgEl) {
        if (pUrl) {
            imgEl.src = pUrl;
            imgEl.alt = item.judul || 'Poster Agenda';
            imgEl.style.display = 'block';
        } else {
            imgEl.style.display = 'none';
            imgEl.src = '';
        }
    }
    if (bodyEl) {
        var metaBox = '<div class="ag-meta" style="margin-bottom:14px">' +
            '<div><span>📆</span><span><strong>Tanggal:</strong> ' + escHtml(fmtDateId(item.tanggal) || '-') + '</span></div>' +
            (item.waktu ? '<div><span>🕒</span><span><strong>Waktu:</strong> ' + escHtml(item.waktu) + '</span></div>' : '') +
            (item.lokasi ? '<div><span>📍</span><span><strong>Lokasi / Rute:</strong> ' + escHtml(item.lokasi) + '</span></div>' : '') +
            (item.peserta ? '<div><span>👥</span><span><strong>Peserta:</strong> ' + escHtml(item.peserta) + '</span></div>' : '') +
            '<div><span>📌</span><span><strong>Status:</strong> ' + escHtml(item.status || 'Akan Datang') + '</span></div>' +
            '</div>';
        var paras = String(item.keterangan || '').split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
        var descHtml = paras.length
            ? paras.map(function (p) { return '<p>' + escHtml(p) + '</p>'; }).join('')
            : '<p>Informasi detail kegiatan resmi Pemerintah Desa Tegalsari.</p>';
        var waShare = '<p style="margin-top:14px"><a class="apb-btn primary" href="' + escHtml(buildAgendaShareWa(item)) + '" target="_blank" rel="noopener">📤 Bagikan Jadwal ke WhatsApp ↗</a></p>';
        bodyEl.innerHTML = metaBox + descHtml + waShare;
    }
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';
    if (modal) {
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
}
function setAgendaCat(cat) {
    agendaState.cat = cat || 'Semua';
    document.querySelectorAll('#agendaCatTabs .apb-tab').forEach(function (b) {
        b.classList.toggle('active', b.dataset.agCat === agendaState.cat);
    });
    drawAgendaView();
}
function renderAgendaSection(rows) {
    cachedAgendaRows = (Array.isArray(rows) && rows.length) ? rows : [];
    drawAgendaView();
    // Render Beranda top 3 agenda terdekat (sembunyikan otomatis jika belum ada agenda)
    var homeSec = document.getElementById('homeAgendaSec');
    var homeGrid = document.getElementById('homeAgendaGrid');
    if (homeSec) homeSec.style.display = cachedAgendaRows.length ? '' : 'none';
    if (homeGrid && cachedAgendaRows.length) {
        var sorted = cachedAgendaRows.slice().sort(function (a, b) {
            var sa = String(a.status || '') === 'Selesai' ? 1 : 0;
            var sb = String(b.status || '') === 'Selesai' ? 1 : 0;
            if (sa !== sb) return sa - sb;
            return parseAgendaCal(a.tanggal).ts - parseAgendaCal(b.tanggal).ts;
        });
        var top3 = sorted.slice(0, 3);
        homeGrid.innerHTML = top3.map(function (it) {
            var origIdx = cachedAgendaRows.indexOf(it);
            return agendaCardHtml(it, origIdx >= 0 ? origIdx : 0, true);
        }).join('');
    }
}
function drawAgendaView() {
    var rows = cachedAgendaRows || [];
    var ov = document.getElementById('agendaOverview');
    var cSoon = 0, cNow = 0, cDone = 0;
    rows.forEach(function (r) {
        var st = String(r.status || 'Akan Datang');
        if (st === 'Selesai') cDone++;
        else if (st === 'Berlangsung') cNow++;
        else cSoon++;
    });
    if (ov) {
        if (!rows.length) {
            ov.innerHTML = '';
            ov.style.display = 'none';
        } else {
            ov.style.display = '';
            ov.innerHTML =
                '<div class="apb-kpi"><span class="lbl">Total Agenda Resmi</span><span class="val" data-ag-kpi="all">' + rows.length + '</span><span class="sub">Kegiatan resmi desa</span></div>' +
                '<div class="apb-kpi" style="--kpi-c:#f97316"><span class="lbl">Akan Datang</span><span class="val" data-ag-kpi="soon">' + cSoon + '</span><span class="sub">Segera dilaksanakan</span></div>' +
                '<div class="apb-kpi" style="--kpi-c:#0ea5e9"><span class="lbl">Berlangsung</span><span class="val" data-ag-kpi="now">' + cNow + '</span><span class="sub">Sedang berjalan</span></div>' +
                '<div class="apb-kpi" style="--kpi-c:#1b7a46"><span class="lbl">Selesai</span><span class="val" data-ag-kpi="done">' + cDone + '</span><span class="sub">Arsip terlaksana</span></div>';
            animateNumber(ov.querySelector('[data-ag-kpi="all"]'), rows.length, { format: 'int', duration: 850 });
            animateNumber(ov.querySelector('[data-ag-kpi="soon"]'), cSoon, { format: 'int', duration: 850 });
            animateNumber(ov.querySelector('[data-ag-kpi="now"]'), cNow, { format: 'int', duration: 850 });
            animateNumber(ov.querySelector('[data-ag-kpi="done"]'), cDone, { format: 'int', duration: 850 });
        }
    }
    var stFilter = (document.getElementById('agendaStatusFilter') || {}).value || 'Semua';
    var q = ((document.getElementById('agendaSearch') || {}).value || '').trim().toLowerCase();
    var filtered = rows.filter(function (r) {
        if (agendaState.cat !== 'Semua' && String(r.kategori || '') !== agendaState.cat) return false;
        if (stFilter !== 'Semua' && String(r.status || 'Akan Datang') !== stFilter) return false;
        if (q) {
            var hay = [r.judul, r.kategori, r.lokasi, r.peserta, r.keterangan, r.tanggal].join(' ').toLowerCase();
            if (hay.indexOf(q) === -1) return false;
        }
        return true;
    }).sort(function (a, b) {
        var sa = String(a.status || '') === 'Selesai' ? 1 : 0;
        var sb = String(b.status || '') === 'Selesai' ? 1 : 0;
        if (sa !== sb) return sa - sb;
        return parseAgendaCal(a.tanggal).ts - parseAgendaCal(b.tanggal).ts;
    });
    var box = document.getElementById('agendaList');
    if (!box) return;
    if (!filtered.length) {
        box.innerHTML = '<div class="apb-empty" style="grid-column:1/-1">' +
            (rows.length ? 'Belum ada agenda kegiatan resmi yang cocok dengan filter ini.' : 'Belum ada agenda kegiatan resmi desa yang dijadwalkan.') +
            '</div>';
        return;
    }
    box.innerHTML = filtered.map(function (it) {
        var origIdx = rows.indexOf(it);
        return agendaCardHtml(it, origIdx >= 0 ? origIdx : 0, false);
    }).join('');
}

(function hydrateAgendaModule() {
    var d = window._siteData;
    if (d && d.agenda && d.agenda.length) {
        renderAgendaSection(d.agenda);
    } else {
        renderAgendaSection(DEFAULT_AGENDA_SEED);
    }
})();
