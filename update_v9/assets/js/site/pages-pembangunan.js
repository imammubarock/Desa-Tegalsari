/**
 * Modul Halaman Realisasi Pembangunan Desa (Lazy-Loaded)
 */
// === TRANSPARANSI REALISASI PEMBANGUNAN ===
var cachedPembRows = [];
var PEMB_PAGE_LIMIT = 8;
var pembState = { year: '', userPickedYear: false, status: 'Semua', view: 'grid', showAll: false, meta: null };
function setPembView(v) {
    pembState.view = v === 'table' ? 'table' : 'grid';
    document.querySelectorAll('#pembViewToggle .apb-vbtn').forEach(function (b) {
        b.classList.toggle('active', b.dataset.v === pembState.view);
    });
    drawPembangunanView();
}
function togglePembShowAll() {
    pembState.showAll = !pembState.showAll;
    drawPembangunanView();
}
var PEMB_CAT_META = {
    'Jalan & Paving': { ico: '🛣️', color: '#2f7d4f' },
    'Irigasi & Drainase': { ico: '💧', color: '#0ea5e9' },
    'Jembatan': { ico: '🌉', color: '#8b5cf6' },
    'Rehab RTLH': { ico: '🏠', color: '#e9a23b' },
    'Fasilitas Desa': { ico: '🏛️', color: '#14b8a6' }
};
function setPembYear(yr) {
    pembState.year = String(yr);
    pembState.userPickedYear = true;
    drawPembangunanView();
}
function setPembStatus(st) {
    pembState.status = st || 'Semua';
    drawPembangunanView();
}
function renderPembangunanSection(rows, meta) {
    cachedPembRows = Array.isArray(rows) ? rows : [];
    pembState.meta = meta || null;

    var liveEl = document.getElementById('pembLiveBadge');
    if (liveEl) {
        if (pembState.meta && pembState.meta.source === 'external') {
            liveEl.style.display = 'inline-flex';
            liveEl.textContent = '🟢 Live PBJ / TPK' + (pembState.meta.syncedAt ? ' • ' + pembState.meta.syncedAt : '');
        } else {
            liveEl.style.display = 'none';
        }
    }

    var metaActiveYr = (pembState.meta && (pembState.meta.activeYear || pembState.meta.year))
        ? String(pembState.meta.activeYear || pembState.meta.year).trim()
        : '';
    var fallbackRowYr = '';
    cachedPembRows.forEach(function (r) {
        var y = String(r.tahun || '').trim();
        if (/^\d{4}$/.test(y) && (!fallbackRowYr || Number(y) > Number(fallbackRowYr))) {
            fallbackRowYr = y;
        }
    });
    var activeYr = (/^\d{4}$/.test(metaActiveYr) ? metaActiveYr : '') || fallbackRowYr || String(new Date().getFullYear());
    pembState.year = activeYr;

    var pillsBox = document.getElementById('pembYearPills');
    if (pillsBox) {
        pillsBox.innerHTML = '<button type="button" class="apb-yr-pill active" onclick="setPembYear(\'' + escHtml(activeYr) + '\')">' + escHtml(activeYr) + '</button>';
    }
    drawPembangunanView();
}
function drawPembangunanView() {
    var yr = pembState.year;
    document.querySelectorAll('#pembYearPills .apb-yr-pill').forEach(function (b) {
        b.classList.toggle('active', b.textContent.trim() === yr);
    });
    var sub = document.getElementById('pembSubtitle');
    if (sub) sub.textContent = 'Transparansi Proyek Fisik dan Realisasi Pembangunan Desa • Tahun ' + yr;

    var yearRows = cachedPembRows.filter(function (r) {
        return String(r.tahun || '2026').trim() === yr;
    });

    var totPagu = 0, totReal = 0;
    var cntDone = 0, cntRun = 0, cntPlan = 0;
    var byCat = {};
    yearRows.forEach(function (r) {
        var p = parseRp(r.pagu), re = parseRp(r.realisasi);
        totPagu += p; totReal += re;
        if (r.status === 'Selesai') cntDone++;
        else if (r.status === 'Berjalan') cntRun++;
        else cntPlan++;

        var cat = r.kategori || 'Fasilitas Desa';
        if (!byCat[cat]) byCat[cat] = { count: 0, pagu: 0, real: 0 };
        byCat[cat].count++;
        byCat[cat].pagu += p;
        byCat[cat].real += re;
    });

    var realPct = totPagu > 0 ? Math.round((totReal / totPagu) * 1000) / 10 : 0;
    var realPctStr = (realPct % 1 === 0 ? String(realPct) : realPct.toFixed(1).replace('.', ',')) + '%';
    var donePct = yearRows.length > 0 ? Math.round((cntDone / yearRows.length) * 100) : 0;
    var sisaTot = Math.max(0, totPagu - totReal);

    var ov = document.getElementById('pembOverview');
    if (ov) {
        ov.innerHTML =
            '<div class="apb-kpi" style="--kpi-c:#2f7d4f">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">🏗️ Total Paket Fisik</span><span class="apb-chip ok" data-pkpi="donePct">' + donePct + '% selesai</span></div>' +
            '<strong class="apb-kpi-val" data-pkpi="cnt">' + yearRows.length + ' Paket</strong>' +
            '<div class="apb-kpi-sub"><span>✅ ' + cntDone + ' Selesai</span><span>🗓️ ' + cntPlan + ' Persiapan</span></div></div>' +

            '<div class="apb-kpi" style="--kpi-c:#0ea5e9">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">💰 Total Pagu Fisik</span><span class="apb-chip">' + yr + '</span></div>' +
            '<strong class="apb-kpi-val" data-pkpi="pagu">' + fmtRp(totPagu) + '</strong>' +
            '<div class="apb-kpi-sub"><span>Anggaran pembangunan fisik</span></div></div>' +

            '<div class="apb-kpi" style="--kpi-c:#14b8a6">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">✅ Total Realisasi</span><span class="apb-chip ok" data-pkpi="realPct">' + realPctStr + '</span></div>' +
            '<strong class="apb-kpi-val" data-pkpi="real">' + fmtRp(totReal) + '</strong>' +
            '<div class="apb-kpi-sub"><span>Sisa Pagu: <b data-pkpi="sisa">' + fmtRpShort(sisaTot) + '</b></span></div></div>';

        animateNumber(ov.querySelector('[data-pkpi="cnt"]'), yearRows.length, { format: 'int', suffix: ' Paket', duration: 900 });
        animateNumber(ov.querySelector('[data-pkpi="donePct"]'), donePct, { format: 'pct', suffix: ' selesai', duration: 900 });
        animateNumber(ov.querySelector('[data-pkpi="pagu"]'), totPagu, { format: 'rp', duration: 1050 });
        animateNumber(ov.querySelector('[data-pkpi="real"]'), totReal, { format: 'rp', duration: 1050 });
        animateNumber(ov.querySelector('[data-pkpi="realPct"]'), realPct, { format: 'pct', duration: 950 });
        animateNumber(ov.querySelector('[data-pkpi="sisa"]'), sisaTot, { format: 'rpShort', duration: 950 });
    }

    // Category bars
    var catKeys = Object.keys(byCat).sort(function (a, b) { return byCat[b].pagu - byCat[a].pagu; });
    var maxCat = catKeys.length ? (byCat[catKeys[0]].pagu || 1) : 1;
    var catCountEl = document.getElementById('pembCatCount');
    if (catCountEl) catCountEl.textContent = catKeys.length + ' kategori';
    var catBox = document.getElementById('pembCatBars');
    if (catBox) {
        if (!catKeys.length) {
            catBox.innerHTML = '<p style="margin:0;color:var(--muted);font-size:.85rem">Belum ada data proyek pembangunan untuk tahun ' + escHtml(yr) + '.</p>';
        } else {
            catBox.innerHTML = catKeys.map(function (cat, ci) {
                var cm = PEMB_CAT_META[cat] || { ico: '🏗️', color: '#2f7d4f' };
                var w = Math.max(6, Math.round((byCat[cat].pagu / maxCat) * 100));
                return '<div class="pemb-cat-row">' +
                    '<span><strong>' + cm.ico + ' ' + escHtml(cat) + '</strong> <small style="color:var(--muted)">(' + byCat[cat].count + ')</small></span>' +
                    '<div class="pemb-cat-bar"><div class="pemb-cat-fill" data-w="' + w + '%" style="width:' + w + '%;background:' + cm.color + '"></div></div>' +
                    '<strong data-pcat-val="' + ci + '" style="text-align:right">' + fmtRpShort(byCat[cat].pagu) + '</strong></div>';
            }).join('');
            animateProgressBars(catBox, '.pemb-cat-fill', 60);
            catKeys.forEach(function (cat, ci) {
                animateNumber(catBox.querySelector('[data-pcat-val="' + ci + '"]'), byCat[cat].pagu, { format: 'rpShort', duration: 950 });
            });
        }
    }

    // Progress & Status Split + TPK Info
    var doneEl = document.getElementById('pembDoneBadge');
    if (doneEl) animateNumber(doneEl, cntDone, { format: 'int', suffix: ' / ' + yearRows.length + ' Selesai', duration: 850 });
    var splitBox = document.getElementById('pembSplitBox');
    if (splitBox) {
        var totP = yearRows.length || 1;
        var wDone = Math.round((cntDone / totP) * 100);
        var wRun = Math.round((cntRun / totP) * 100);
        var wPlan = Math.max(0, 100 - wDone - wRun);
        splitBox.innerHTML =
            '<div class="pemb-split-bar">' +
            '<div class="pemb-split-seg" data-w="' + wDone + '%" style="width:' + wDone + '%;background:#2f7d4f" title="Selesai ' + wDone + '%"></div>' +
            '<div class="pemb-split-seg" data-w="' + wRun + '%" style="width:' + wRun + '%;background:#0ea5e9" title="Berjalan ' + wRun + '%"></div>' +
            '<div class="pemb-split-seg" data-w="' + wPlan + '%" style="width:' + wPlan + '%;background:#e9a23b" title="Persiapan ' + wPlan + '%"></div>' +
            '</div>' +
            '<div class="apb-gauge-stats">' +
            '<div class="apb-g-row"><span>✅ Proyek Selesai</span><strong data-psplit="done" style="color:var(--primary)">' + cntDone + ' Paket (' + donePct + '%)</strong></div>' +
            '<div class="apb-g-row"><span>🚧 Sedang Berjalan</span><strong data-psplit="run">' + cntRun + ' Paket</strong></div>' +
            '<div class="apb-g-row"><span>🗓️ Tahap Persiapan</span><strong data-psplit="plan">' + cntPlan + ' Paket</strong></div>' +
            '</div>';
        animateProgressBars(splitBox, '.pemb-split-seg', 70);
        animateNumber(splitBox.querySelector('[data-psplit="done"]'), cntDone, { format: 'int', suffix: ' Paket (' + donePct + '%)', duration: 850 });
        animateNumber(splitBox.querySelector('[data-psplit="run"]'), cntRun, { format: 'int', suffix: ' Paket', duration: 850 });
        animateNumber(splitBox.querySelector('[data-psplit="plan"]'), cntPlan, { format: 'int', suffix: ' Paket', duration: 850 });
    }
    var tpkEl = document.getElementById('pembTpkBox');
    if (tpkEl) {
        var tpk = pembState.meta && pembState.meta.tpk;
        if (tpk && (tpk.ketua || tpk.nama)) {
            tpkEl.style.display = 'block';
            tpkEl.innerHTML = '<strong>👷 Tim Pelaksana Kegiatan (TPK) ' + escHtml(tpk.nama || 'Desa') + '</strong><br>' +
                'Ketua: <b>' + escHtml(tpk.ketua || '-') + '</b> • Sekretaris: <b>' + escHtml(tpk.sekretaris || '-') + '</b> • Anggota: <b>' + escHtml(tpk.anggota || '-') + '</b>' +
                (tpk.noSk ? '<br><small>SK: ' + escHtml(tpk.noSk) + '</small>' : '');
        } else {
            tpkEl.style.display = 'none';
        }
    }

    // Update status tabs counts
    document.getElementById('pCntAll').textContent = yearRows.length;
    document.getElementById('pCntDone').textContent = cntDone;
    document.getElementById('pCntRun').textContent = cntRun;
    document.getElementById('pCntPlan').textContent = cntPlan;
    document.querySelectorAll('#pembStatusTabs .apb-tab').forEach(function (b) {
        b.classList.toggle('active', b.dataset.ps === pembState.status);
    });

    // Filter by status, category, and search text
    var catVal = (document.getElementById('pembCatFilter') || {}).value || 'Semua';
    var q = String((document.getElementById('pembSearch') || {}).value || '').trim().toLowerCase();
    var filtered = yearRows.filter(function (r) {
        if (pembState.status !== 'Semua' && r.status !== pembState.status) return false;
        if (catVal !== 'Semua' && (r.kategori || 'Fasilitas Desa') !== catVal) return false;
        if (q) {
            var hay = ((r.kode || '') + ' ' + (r.nama || '') + ' ' + (r.sumber || '') + ' ' + (r.pelaksana || '') + ' ' + (r.kategori || '')).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
        }
        return true;
    });
    window._pembCurrentItems = filtered;

    var listBox = document.getElementById('pembList');
    var moreWrap = document.getElementById('pembMoreWrap');
    var isFiltering = pembState.status !== 'Semua' || catVal !== 'Semua' || !!q;
    var limitActive = !isFiltering && !pembState.showAll && filtered.length > PEMB_PAGE_LIMIT;
    var shown = limitActive ? filtered.slice(0, PEMB_PAGE_LIMIT) : filtered;

    listBox.classList.toggle('table-mode', pembState.view === 'table' || !filtered.length);
    if (!filtered.length) {
        var emptyPembMsg = 'Sedang memuat data Realisasi Pembangunan dari Spreadsheet Desa...';
        if (pembState.meta && pembState.meta.source === 'external') {
            emptyPembMsg = yearRows.length
                ? 'Tidak ada proyek pembangunan yang cocok dengan filter pencarian.'
                : ('Belum ada paket proyek pembangunan yang tercatat untuk Tahun ' + escHtml(yr) + '.');
        } else if (cachedPembRows.length) {
            emptyPembMsg = 'Tidak ada proyek pembangunan yang cocok dengan filter pencarian.';
        }
        listBox.innerHTML = '<div class="apb-empty">' + emptyPembMsg + '</div>';
        if (moreWrap) moreWrap.innerHTML = '';
        return;
    }

    if (pembState.view === 'table') {
        listBox.innerHTML = '<div class="apb-tbl-wrap"><table class="apb-tbl"><thead><tr>' +
            '<th>Proyek Pembangunan</th><th>Sumber</th><th class="num">Pagu</th>' +
            '<th class="num">Realisasi</th><th class="num">Progres</th><th>Status</th>' +
            '</tr></thead><tbody>' +
            shown.map(function (r, idx) {
                var cm = PEMB_CAT_META[r.kategori] || { ico: '🏗️', color: '#2f7d4f' };
                var pagu = parseRp(r.pagu), re = parseRp(r.realisasi);
                var pct = pagu > 0 ? Math.min(100, Math.round((re / pagu) * 100)) : 0;
                var stChip = r.status === 'Selesai'
                    ? '<span class="apb-chip ok">✅ Selesai</span>'
                    : (r.status === 'Berjalan' ? '<span class="apb-chip">🚧 Berjalan</span>' : '<span class="apb-chip warn">🗓️ Persiapan</span>');
                var sumberShort = String(r.sumber || '-').replace(/\s*\([^)]*\)/g, '').trim();
                return '<tr>' +
                    '<td><div class="apb-tbl-name"><span class="apb-tbl-dot" style="background:' + cm.color + '"></span><span>' + escHtml(r.nama) +
                    '<span class="apb-tbl-sub">' + escHtml((r.kode ? r.kode + ' • ' : '') + (r.kategori || 'Fisik')) + '</span></span></div></td>' +
                    '<td data-label="Sumber"><span class="apb-chip">' + escHtml(sumberShort) + '</span></td>' +
                    '<td class="num" data-label="Pagu"><strong>' + fmtRp(pagu) + '</strong></td>' +
                    '<td class="num" data-label="Realisasi" style="color:var(--primary);font-weight:700">' + fmtRp(re) + '</td>' +
                    '<td class="num" data-label="Progres"><span class="apb-mini-bar"><div data-w="' + pct + '%" style="width:' + pct + '%;background:' + cm.color + '"></div></span><strong data-ptbl-pct="' + idx + '">' + pct + '%</strong></td>' +
                    '<td data-label="Status">' + stChip + '</td></tr>';
            }).join('') +
            '</tbody></table></div>';
        animateProgressBars(listBox, '.apb-mini-bar > div', 30);
        shown.forEach(function (r, idx) {
            var pagu = parseRp(r.pagu), re = parseRp(r.realisasi);
            var pct = pagu > 0 ? Math.min(100, Math.round((re / pagu) * 100)) : 0;
            animateNumber(listBox.querySelector('[data-ptbl-pct="' + idx + '"]'), pct, { format: 'pct', duration: 900 });
        });
    } else {
        listBox.innerHTML = shown.map(function (r, idx) {
            var cm = PEMB_CAT_META[r.kategori] || { ico: '🏗️', color: '#2f7d4f' };
            var pagu = parseRp(r.pagu), re = parseRp(r.realisasi);
            var pct = pagu > 0 ? Math.min(100, Math.round((re / pagu) * 100)) : 0;
            var stChip = r.status === 'Selesai'
                ? '<span class="apb-chip ok">✅ Selesai</span>'
                : (r.status === 'Berjalan' ? '<span class="apb-chip">🚧 Berjalan</span>' : '<span class="apb-chip warn">🗓️ Persiapan</span>');
            var sumberShort = String(r.sumber || '').replace(/\s*\([^)]*\)/g, '').trim();

            return '<div class="apb-item" data-pidx="' + idx + '" style="--item-c:' + cm.color + '">' +
                '<div class="apb-head">' +
                '<div class="apb-head-left">' +
                '<div class="apb-ico">' + cm.ico + '</div>' +
                '<div style="min-width:0">' +
                '<div class="apb-badges">' +
                (r.kode ? '<span class="org-badge">' + escHtml(r.kode) + '</span>' : '') +
                (sumberShort ? '<span class="apb-chip">' + escHtml(sumberShort) + '</span>' : '') +
                stChip +
                '</div>' +
                '<h3 class="apb-title">' + escHtml(r.nama) + '</h3>' +
                '</div></div>' +
                '<div class="apb-pct"><span data-pitem-pct="' + idx + '">' + pct + '%</span><small>Realisasi</small></div>' +
                '</div>' +
                '<div>' +
                '<div class="apb-bar"><div class="apb-fill" data-w="' + pct + '%" style="width:' + pct + '%"></div></div>' +
                '<div class="apb-nums">' +
                '<div><small>Pagu</small><strong data-pitem-p="' + idx + '">' + fmtRp(pagu) + '</strong></div>' +
                '<div><small>Realisasi</small><strong data-pitem-r="' + idx + '" style="color:var(--primary)">' + fmtRp(re) + '</strong></div>' +
                '<div><small>Sisa</small><strong data-pitem-s="' + idx + '">' + fmtRp(Math.max(0, pagu - re)) + '</strong></div>' +
                '</div></div></div>';
        }).join('');
        shown.forEach(function (r, idx) {
            var cardEl = listBox.querySelector('.apb-item[data-pidx="' + idx + '"]');
            if (!cardEl) return;
            var pagu = parseRp(r.pagu), re = parseRp(r.realisasi);
            var pct = pagu > 0 ? Math.min(100, Math.round((re / pagu) * 100)) : 0;
            runWhenVisible(cardEl, function () {
                animateProgressBars(cardEl, '.apb-fill', 0);
                animateNumber(cardEl.querySelector('[data-pitem-pct="' + idx + '"]'), pct, { format: 'pct', duration: 900 });
                animateNumber(cardEl.querySelector('[data-pitem-p="' + idx + '"]'), pagu, { format: 'rp', duration: 950 });
                animateNumber(cardEl.querySelector('[data-pitem-r="' + idx + '"]'), re, { format: 'rp', duration: 950 });
                animateNumber(cardEl.querySelector('[data-pitem-s="' + idx + '"]'), Math.max(0, pagu - re), { format: 'rp', duration: 950 });
            });
        });
    }

    if (moreWrap) {
        if (!isFiltering && filtered.length > PEMB_PAGE_LIMIT) {
            moreWrap.innerHTML = pembState.showAll
                ? '<button type="button" class="apb-btn" onclick="togglePembShowAll()">▴ Tampilkan Ringkas (' + PEMB_PAGE_LIMIT + ' Proyek)</button>'
                : '<span style="font-size:.83rem;color:var(--muted)">Menampilkan ' + shown.length + ' dari ' + filtered.length + ' proyek</span>' +
                  '<button type="button" class="apb-btn primary" onclick="togglePembShowAll()">▾ Tampilkan Semua (' + filtered.length + ' Proyek)</button>';
        } else {
            moreWrap.innerHTML = '';
        }
    }
}

(function hydratePembangunanModule() {
    var d = window._siteData;
    if (d && d.pembangunan) {
        renderPembangunanSection(d.pembangunan, d.pembangunan_meta);
    } else {
        renderPembangunanSection([], null);
    }
})();
