/**
 * Modul Produk Hukum Desa & Penampil PDF (Lazy-Loaded)
 */
// === PRODUK HUKUM DESA (PDF) ===
var DEFAULT_PRODUK_HUKUM_SEED = [];
var PH_TYPE_META = {
    'Keputusan Kepala Desa': { ico: '✍️', color: '#d97706', short: 'SK Kades' },
    'Peraturan Kepala Desa': { ico: '📋', color: '#0ea5e9', short: 'Perkades' },
    'Peraturan Desa': { ico: '📜', color: '#1b7a46', short: 'Perdes' }
};
var cachedPhRows = [];
var phState = { year: 'Semua', type: 'Semua', view: 'grid' };

function toPdfPreviewUrl(rawUrl) {
    var u = safeExtUrl(rawUrl);
    if (!u) return '';
    var m = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) || u.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
    if (m) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
    return u;
}
function setPhYear(yr) { phState.year = String(yr || 'Semua'); drawProdukHukumView(); }
function setPhType(tp) { phState.type = tp || 'Semua'; drawProdukHukumView(); }
function setPhView(v) {
    phState.view = v === 'table' ? 'table' : 'grid';
    document.querySelectorAll('#phViewToggle .apb-vbtn').forEach(function (b) {
        b.classList.toggle('active', b.dataset.v === phState.view);
    });
    drawProdukHukumView();
}
function openPdfModal(idx) {
    var item = window._phCurrentItems && window._phCurrentItems[idx];
    if (!item) return;
    var url = safeExtUrl(item.pdfUrl);
    if (!url) return;
    var prevUrl = toPdfPreviewUrl(url);
    document.getElementById('pdfModalTitle').textContent = item.judul || 'Dokumen Produk Hukum';
    document.getElementById('pdfModalSub').textContent = [item.jenis, item.nomor, item.tahun].filter(Boolean).join(' • ');
    document.getElementById('pdfModalExt').href = url;
    document.getElementById('pdfModalFrame').src = prevUrl;
    document.getElementById('pdfModal').classList.add('open');
    document.body.style.overflow = 'hidden';
}
function closePdfModal() {
    var modal = document.getElementById('pdfModal');
    if (modal && modal.classList.contains('open')) {
        modal.classList.remove('open');
        var f = document.getElementById('pdfModalFrame');
        if (f) f.src = '';
        document.body.style.overflow = '';
    }
}
function renderProdukHukumSection(rows) {
    cachedPhRows = (Array.isArray(rows) && rows.length) ? rows : DEFAULT_PRODUK_HUKUM_SEED;
    var years = [];
    cachedPhRows.forEach(function (r) {
        var y = String(r.tahun || '2026').trim();
        if (y && years.indexOf(y) === -1) years.push(y);
    });
    years.sort().reverse();
    var pills = document.getElementById('phYearPills');
    if (pills) {
        pills.innerHTML = ['Semua'].concat(years).map(function (y) {
            return '<button type="button" class="apb-yr-pill' + (y === phState.year ? ' active' : '') + '" onclick="setPhYear(\'' + escHtml(y) + '\')">' + escHtml(y) + '</button>';
        }).join('');
    }
    drawProdukHukumView();
}
function drawProdukHukumView() {
    document.querySelectorAll('#phYearPills .apb-yr-pill').forEach(function (b) {
        b.classList.toggle('active', b.textContent.trim() === phState.year);
    });
    var yrRows = phState.year === 'Semua'
        ? cachedPhRows
        : cachedPhRows.filter(function (r) { return String(r.tahun || '').trim() === phState.year; });

    var cSk = 0, cPk = 0, cPd = 0;
    yrRows.forEach(function (r) {
        if (r.jenis === 'Keputusan Kepala Desa') cSk++;
        else if (r.jenis === 'Peraturan Kepala Desa') cPk++;
        else if (r.jenis === 'Peraturan Desa') cPd++;
    });
    animateNumber(document.getElementById('phTotalBadge'), yrRows.length, { format: 'int', suffix: ' Dokumen', duration: 800 });
    animateNumber(document.getElementById('phCntAll'), yrRows.length, { format: 'int', duration: 750 });
    animateNumber(document.getElementById('phCntSk'), cSk, { format: 'int', duration: 750 });
    animateNumber(document.getElementById('phCntPerkades'), cPk, { format: 'int', duration: 750 });
    animateNumber(document.getElementById('phCntPerdes'), cPd, { format: 'int', duration: 750 });
    document.querySelectorAll('#phTypeTabs .apb-tab').forEach(function (b) {
        b.classList.toggle('active', b.dataset.pht === phState.type);
    });

    var q = String((document.getElementById('phSearch') || {}).value || '').trim().toLowerCase();
    var list = yrRows.filter(function (r) {
        if (phState.type !== 'Semua' && r.jenis !== phState.type) return false;
        if (q) {
            var hay = ((r.nomor || '') + ' ' + (r.judul || '') + ' ' + (r.tentang || '') + ' ' + (r.jenis || '') + ' ' + (r.tahun || '')).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
        }
        return true;
    });
    window._phCurrentItems = list;

    var box = document.getElementById('phList');
    box.classList.toggle('table-mode', phState.view === 'table' || !list.length);
    if (!list.length) {
        box.innerHTML = '<div class="apb-empty">Belum ada dokumen produk hukum yang cocok dengan filter ini.</div>';
        return;
    }

    if (phState.view === 'table') {
        box.innerHTML = '<div class="apb-tbl-wrap"><table class="apb-tbl"><thead><tr>' +
            '<th>Judul &amp; Nomor Dokumen</th><th>Jenis</th><th>Tahun</th><th class="num">Dokumen PDF</th>' +
            '</tr></thead><tbody>' +
            list.map(function (r, idx) {
                var m = PH_TYPE_META[r.jenis] || { ico: '📄', color: '#1b7a46', short: r.jenis || 'Dokumen' };
                var u = safeExtUrl(r.pdfUrl);
                var act = u
                    ? '<button type="button" class="apb-btn" style="padding:4px 10px;font-size:.76rem" onclick="openPdfModal(' + idx + ')">👁️ Baca</button> ' +
                      '<a class="apb-btn primary" style="padding:4px 10px;font-size:.76rem" href="' + escHtml(u) + '" target="_blank" rel="noopener">📥 PDF</a>'
                    : '<span class="apb-chip">Segera Tersedia</span>';
                return '<tr>' +
                    '<td><div class="apb-tbl-name"><span class="apb-tbl-dot" style="background:' + m.color + '"></span><span>' + escHtml(r.judul) +
                    '<span class="apb-tbl-sub">' + escHtml(r.nomor || '-') + '</span></span></div></td>' +
                    '<td data-label="Jenis"><span class="apb-chip">' + m.ico + ' ' + escHtml(m.short) + '</span></td>' +
                    '<td data-label="Tahun"><strong>' + escHtml(r.tahun || '-') + '</strong></td>' +
                    '<td class="num" data-label="Dokumen PDF">' + act + '</td></tr>';
            }).join('') +
            '</tbody></table></div>';
        return;
    }

    box.innerHTML = list.map(function (r, idx) {
        var m = PH_TYPE_META[r.jenis] || { ico: '📄', color: '#1b7a46', short: r.jenis || 'Dokumen' };
        var u = safeExtUrl(r.pdfUrl);
        var actHtml = u
            ? '<button type="button" class="apb-btn" style="padding:6px 12px;font-size:.8rem" onclick="openPdfModal(' + idx + ')">👁️ Baca PDF</button>' +
              '<a class="apb-btn primary" style="padding:6px 12px;font-size:.8rem" href="' + escHtml(u) + '" target="_blank" rel="noopener">📥 Unduh PDF ↗</a>'
            : '<span class="apb-chip">📄 PDF Segera Tersedia</span>';
        return '<div class="apb-item" style="--item-c:' + m.color + '">' +
            '<div class="apb-head">' +
            '<div class="apb-head-left">' +
            '<div class="apb-ico">' + m.ico + '</div>' +
            '<div style="min-width:0">' +
            '<div class="apb-badges">' +
            '<span class="org-badge">' + escHtml(m.short) + '</span>' +
            (r.tahun ? '<span class="apb-chip">' + escHtml(r.tahun) + '</span>' : '') +
            (r.nomor ? '<span class="apb-chip">' + escHtml(r.nomor) + '</span>' : '') +
            '</div>' +
            '<h3 class="apb-title">' + escHtml(r.judul) + '</h3>' +
            '</div></div></div>' +
            (r.tentang ? '<p class="ph-desc">' + escHtml(r.tentang) + '</p>' : '') +
            '<div class="ph-acts">' + actHtml + '</div>' +
            '</div>';
    }).join('');
}

(function hydrateTransparansiModule() {
    var d = window._siteData;
    if (d && d.produk_hukum && d.produk_hukum.length) {
        renderProdukHukumSection(d.produk_hukum);
    } else {
        renderProdukHukumSection(DEFAULT_PRODUK_HUKUM_SEED);
    }
})();
