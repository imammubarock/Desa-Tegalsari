/**
 * Modul Halaman Data & Statistik Kependudukan Desa (Lazy-Loaded)
 * Sumber: Spreadsheet Kependudukan Desa (Read-Only, agregasi server-side tanpa data pribadi).
 */
var cachedPendudukData = null;
var pendState = { dusun: 'Semua', rw: 'Semua', view: 'grid', query: '', collapsed: {}, fetching: false };

function setPendDusun(dusun) {
    pendState.dusun = dusun || 'Semua';
    pendState.rw = 'Semua';
    drawPendudukRtRw();
}
function setPendRw(rw) {
    pendState.rw = rw || 'Semua';
    drawPendudukRtRw();
}
function setPendView(v) {
    pendState.view = v === 'table' ? 'table' : 'grid';
    document.querySelectorAll('#pendViewToggle .apb-vbtn').forEach(function (b) {
        b.classList.toggle('active', b.dataset.v === pendState.view);
    });
    drawPendudukRtRw();
}
function onPendSearch(val) {
    pendState.query = String(val || '');
    drawPendudukRtRw();
}
function togglePendRwCard(key) {
    pendState.collapsed[key] = !pendState.collapsed[key];
    var el = document.querySelector('.pend-rw-card[data-prw="' + key.replace(/"/g, '\\"') + '"]');
    if (el) el.classList.toggle('collapsed', !!pendState.collapsed[key]);
}
function toggleAllPendRw(collapseAll) {
    document.querySelectorAll('.pend-rw-card[data-prw]').forEach(function (el) {
        var k = el.getAttribute('data-prw');
        pendState.collapsed[k] = !!collapseAll;
        el.classList.toggle('collapsed', !!collapseAll);
    });
}

function renderPendudukSection(data) {
    cachedPendudukData = data || null;
    var liveBadge = document.getElementById('pendLiveBadge');
    var ov = document.getElementById('pendOverview');
    var viz = document.getElementById('pendViz');
    var rwCard = document.getElementById('pendRwChartCard');
    var ctrl = document.getElementById('pendControls');
    var box = document.getElementById('pendRtRwBox');

    if (!data || !data.total) {
        if (liveBadge) liveBadge.style.display = 'none';
        if (ov) ov.innerHTML = '';
        if (viz) viz.style.display = 'none';
        if (rwCard) rwCard.style.display = 'none';
        if (ctrl) ctrl.style.display = 'none';
        if (box) {
            var errMsg = (data && data.error)
                ? ('⚠️ ' + escHtml(data.error))
                : '⏳ Sedang memuat statistik kependudukan live dari Spreadsheet Desa... (Pastikan Code.gs terbaru sudah di-Deploy Versi Baru di Apps Script).';
            box.innerHTML = '<div class="apb-empty">' + errMsg + '</div>';
        }
        return;
    }

    if (viz) viz.style.display = '';
    if (ctrl) ctrl.style.display = '';

    var total = Number(data.total) || 0;
    var kk = Number(data.kk) || 0;
    var laki = Number(data.laki) || 0;
    var perempuan = Number(data.perempuan) || 0;
    var pctL = total > 0 ? Math.round((laki / total) * 1000) / 10 : 0;
    var pctP = total > 0 ? Math.round((perempuan / total) * 1000) / 10 : 0;
    var avgKk = kk > 0 ? (total / kk).toFixed(1).replace('.', ',') : '0';
    var sexRatio = perempuan > 0 ? Math.round((laki / perempuan) * 1000) / 10 : 0;

    if (liveBadge) {
        liveBadge.style.display = 'inline-flex';
        liveBadge.textContent = '🟢 Live Kependudukan' + (data.syncedAt ? ' • ' + data.syncedAt : '');
    }

    // 1. 4 Kartu KPI Utama (dengan animasi hitung maju)
    if (ov) {
        ov.innerHTML =
            '<div class="apb-kpi" style="--kpi-c:#1b7a46">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">👥 Jumlah Penduduk</span><span class="apb-chip ok">' + (data.dusunCount || (data.dusuns || []).length) + ' Dusun</span></div>' +
            '<strong class="apb-kpi-val" data-dkpi="total">' + total.toLocaleString('id-ID') + '</strong>' +
            '<div class="apb-kpi-sub"><span>' + (data.rwCount || 0) + ' RW • ' + (data.rtCount || 0) + ' RT</span><span>Jiwa tercatat</span></div></div>' +

            '<div class="apb-kpi" style="--kpi-c:#e59824">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">👨‍👩‍👧‍👦 Kepala Keluarga</span><span class="apb-chip">KK Aktif</span></div>' +
            '<strong class="apb-kpi-val" data-dkpi="kk">' + kk.toLocaleString('id-ID') + '</strong>' +
            '<div class="apb-kpi-sub"><span>Rata-rata <b>' + avgKk + '</b> jiwa / KK</span></div></div>' +

            '<div class="apb-kpi" style="--kpi-c:#1d4ed8">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">👨 Laki-laki</span><span class="apb-chip" data-dkpi="pctL">' + pctL.toFixed(1).replace('.', ',') + '%</span></div>' +
            '<strong class="apb-kpi-val" data-dkpi="laki">' + laki.toLocaleString('id-ID') + '</strong>' +
            '<div class="apb-kpi-sub"><span>Rasio L/P: <b>' + sexRatio.toFixed(1).replace('.', ',') + '</b></span></div></div>' +

            '<div class="apb-kpi" style="--kpi-c:#ea580c">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">👩 Perempuan</span><span class="apb-chip" data-dkpi="pctP">' + pctP.toFixed(1).replace('.', ',') + '%</span></div>' +
            '<strong class="apb-kpi-val" data-dkpi="perempuan">' + perempuan.toLocaleString('id-ID') + '</strong>' +
            '<div class="apb-kpi-sub"><span>Dari total penduduk desa</span></div></div>';

        if (typeof animateNumber === 'function') {
            animateNumber(ov.querySelector('[data-dkpi="total"]'), total, { format: 'int', duration: 1000 });
            animateNumber(ov.querySelector('[data-dkpi="kk"]'), kk, { format: 'int', duration: 1000 });
            animateNumber(ov.querySelector('[data-dkpi="laki"]'), laki, { format: 'int', duration: 1000 });
            animateNumber(ov.querySelector('[data-dkpi="perempuan"]'), perempuan, { format: 'int', duration: 1000 });
            animateNumber(ov.querySelector('[data-dkpi="pctL"]'), pctL, { format: 'pct', duration: 900 });
            animateNumber(ov.querySelector('[data-dkpi="pctP"]'), pctP, { format: 'pct', duration: 900 });
        }
    }

    // 2. Diagram Donat Jenis Kelamin (SVG sweep)
    var gSvg = document.getElementById('pendGenderSvg');
    var gCenter = document.getElementById('pendGenderCenter');
    var gLegend = document.getElementById('pendGenderLegend');
    var gRatioBadge = document.getElementById('pendSexRatioBadge');
    if (gRatioBadge) gRatioBadge.textContent = 'Rasio L/P: ' + sexRatio.toFixed(1).replace('.', ',');

    var genderItems = [
        { label: 'Laki-laki', a: laki, color: '#1d4ed8', share: pctL },
        { label: 'Perempuan', a: perempuan, color: '#ea580c', share: pctP }
    ];
    if (gSvg && typeof animateSvgDonut === 'function') {
        animateSvgDonut(gSvg, genderItems, total, 66, 1000);
    }
    if (gCenter) {
        gCenter.innerHTML = '<small>Total Jiwa</small><strong id="pendDonutTotal">' + total.toLocaleString('id-ID') + '</strong><span>' + kk.toLocaleString('id-ID') + ' KK</span>';
        if (typeof animateNumber === 'function') {
            animateNumber(document.getElementById('pendDonutTotal'), total, { format: 'int', duration: 1000 });
        }
    }
    if (gLegend) {
        gLegend.innerHTML = genderItems.map(function (it, idx) {
            return '<div class="apb-leg-item" style="cursor:default">' +
                '<span class="apb-leg-left"><span class="apb-leg-dot" style="background:' + it.color + '"></span>' +
                '<span class="apb-leg-name"><strong>' + it.label + '</strong> <small style="color:var(--muted)">(' + it.a.toLocaleString('id-ID') + ' jiwa)</small></span></span>' +
                '<span class="apb-leg-pct" data-gleg="' + idx + '">' + it.share.toFixed(1).replace('.', ',') + '%</span></div>';
        }).join('');
        if (typeof animateNumber === 'function') {
            genderItems.forEach(function (it, idx) {
                animateNumber(gLegend.querySelector('[data-gleg="' + idx + '"]'), it.share, { format: 'pct', duration: 950 });
            });
        }
    }

    // 3. Diagram Sebaran Penduduk per Dusun (horizontal bars)
    var dBars = document.getElementById('pendDusunBars');
    var dBadge = document.getElementById('pendDusunBadge');
    var dusuns = data.dusuns || [];
    if (dBadge) dBadge.textContent = dusuns.length + ' Dusun';
    if (dBars) {
        var dColors = ['#15803d', '#1d4ed8', '#ea580c', '#4f46e5'];
        var maxD = Math.max.apply(null, dusuns.map(function (x) { return x.total; })) || 1;
        dBars.innerHTML = dusuns.map(function (d, idx) {
            var w = Math.max(8, Math.round((d.total / maxD) * 100));
            var share = total > 0 ? Math.round((d.total / total) * 1000) / 10 : 0;
            var lp = d.total > 0 ? Math.round((d.laki / d.total) * 100) : 50;
            var col = dColors[idx % dColors.length];
            return '<div class="pend-dusun-bar-card" onclick="setPendDusun(\'' + escHtml(d.nama) + '\')" title="Klik untuk memfilter ' + escHtml(d.nama) + '">' +
                '<div class="pend-db-top"><strong>🏡 ' + escHtml(d.nama) + '</strong><span><b data-db-tot="' + idx + '">' + d.total.toLocaleString('id-ID') + '</b> jiwa (' + share.toFixed(1).replace('.', ',') + '%)</span></div>' +
                '<div class="pemb-cat-bar" style="height:11px"><div class="pemb-cat-fill" data-w="' + w + '%" style="width:' + w + '%;background:' + col + '"></div></div>' +
                '<div class="pend-db-meta"><span>👨‍👩‍👧‍👦 <b>' + d.kk.toLocaleString('id-ID') + '</b> KK</span><span>🏘️ ' + d.rwCount + ' RW • ' + d.rtCount + ' RT</span><span>👨 ' + d.laki.toLocaleString('id-ID') + ' (' + lp + '%) • 👩 ' + d.perempuan.toLocaleString('id-ID') + '</span></div>' +
                '</div>';
        }).join('');
        if (typeof animateProgressBars === 'function') animateProgressBars(dBars, '.pemb-cat-fill', 80);
        if (typeof animateNumber === 'function') {
            dusuns.forEach(function (d, idx) {
                animateNumber(dBars.querySelector('[data-db-tot="' + idx + '"]'), d.total, { format: 'int', duration: 950 });
            });
        }
    }

    drawPendudukRtRw();
}

function selectPendChartRw(dusunName, rwCode) {
    if (pendState.dusun === dusunName && pendState.rw === rwCode) {
        pendState.rw = 'Semua';
    } else {
        pendState.dusun = dusunName;
        pendState.rw = rwCode;
    }
    drawPendudukRtRw();
}

function drawPendRwColumnChart(activeDusuns) {
    var card = document.getElementById('pendRwChartCard');
    var chart = document.getElementById('pendRwChart');
    var titleEl = document.getElementById('pendRwChartTitle');
    var badgeEl = document.getElementById('pendRwChartBadge');
    if (!card || !chart) return;

    var cols = [];
    (activeDusuns || []).forEach(function (d) {
        var shortD = d.nama.replace(/^Dusun\s+/i, '');
        (d.rws || []).forEach(function (rw) {
            cols.push({
                dusun: d.nama,
                shortD: shortD,
                rw: rw.rw,
                label: rw.label,
                total: rw.total,
                kk: rw.kk,
                laki: rw.laki,
                perempuan: rw.perempuan
            });
        });
    });

    if (!cols.length) {
        card.style.display = 'none';
        return;
    }
    card.style.display = '';
    if (titleEl) {
        titleEl.textContent = pendState.dusun === 'Semua'
            ? 'Diagram Sebaran Penduduk per RW (3 Dusun)'
            : ('Diagram Sebaran Penduduk per RW — ' + pendState.dusun);
    }
    if (badgeEl) badgeEl.textContent = cols.length + ' RW';

    var maxTot = Math.max.apply(null, cols.map(function (c) { return c.total; })) || 1;
    chart.innerHTML = cols.map(function (c, idx) {
        var hPct = Math.max(10, Math.round((c.total / maxTot) * 100));
        var lPct = c.total > 0 ? Math.round((c.laki / c.total) * 100) : 50;
        var pPct = Math.max(0, 100 - lPct);
        var isAct = pendState.dusun === c.dusun && pendState.rw === c.rw;
        var tip = c.dusun + ' • ' + c.label + ': ' + c.total.toLocaleString('id-ID') + ' jiwa (' + c.kk.toLocaleString('id-ID') + ' KK | L: ' + c.laki.toLocaleString('id-ID') + ', P: ' + c.perempuan.toLocaleString('id-ID') + ')';
        return '<div class="pend-col-item' + (isAct ? ' active' : '') + '" title="' + escHtml(tip) + '" onclick="selectPendChartRw(\'' + escHtml(c.dusun) + '\',\'' + escHtml(c.rw) + '\')">' +
            '<span class="pend-col-val" data-prw-val="' + idx + '">' + c.total.toLocaleString('id-ID') + '</span>' +
            '<div class="pend-col-track">' +
            '<div class="pend-col-bar" data-h="' + hPct + '%" style="height:0%">' +
            '<div class="pend-col-seg-p" style="height:' + pPct + '%"></div>' +
            '<div class="pend-col-seg-l" style="height:' + lPct + '%"></div>' +
            '</div></div>' +
            '<div class="pend-col-lbl"><strong>' + escHtml(c.label) + '</strong><small>' + escHtml(c.shortD) + '</small></div>' +
            '</div>';
    }).join('');

    // Animasi tumbuh ke atas untuk setiap batang RW + angka di atasnya
    var bars = chart.querySelectorAll('.pend-col-bar');
    bars.forEach(function (bar, idx) {
        var targetH = bar.dataset.h || '0%';
        setTimeout(function () {
            bar.style.height = targetH;
        }, 40 + Math.min(idx * 45, 450));
    });
    if (typeof animateNumber === 'function') {
        cols.forEach(function (c, idx) {
            animateNumber(chart.querySelector('[data-prw-val="' + idx + '"]'), c.total, { format: 'int', duration: 900 });
        });
    }
}

function drawPendudukRtRw() {
    var data = cachedPendudukData;
    var pillsBox = document.getElementById('pendDusunPills');
    var rwSel = document.getElementById('pendRwFilter');
    var box = document.getElementById('pendRtRwBox');
    if (!data || !box) return;

    var dusuns = data.dusuns || [];

    // Update Dusun pills
    if (pillsBox) {
        pillsBox.innerHTML =
            '<button type="button" class="rtrw-dpill' + (pendState.dusun === 'Semua' ? ' active' : '') + '" onclick="setPendDusun(\'Semua\')">Semua Dusun <em>' + (data.total || 0).toLocaleString('id-ID') + '</em></button>' +
            dusuns.map(function (d) {
                var shortN = d.nama.replace(/^Dusun\s+/i, '');
                return '<button type="button" class="rtrw-dpill' + (pendState.dusun === d.nama ? ' active' : '') + '" onclick="setPendDusun(\'' + escHtml(d.nama) + '\')">🏡 ' + escHtml(shortN) + ' <em>' + d.total.toLocaleString('id-ID') + '</em></button>';
            }).join('');
    }

    // Update RW dropdown based on selected Dusun
    var activeDusuns = pendState.dusun === 'Semua'
        ? dusuns
        : dusuns.filter(function (d) { return d.nama === pendState.dusun; });

    drawPendRwColumnChart(activeDusuns);

    if (rwSel) {
        var rwMap = {};
        activeDusuns.forEach(function (d) {
            (d.rws || []).forEach(function (rw) { rwMap[rw.rw] = rw.label; });
        });
        var rwKeys = Object.keys(rwMap).sort();
        rwSel.innerHTML = '<option value="Semua">Semua RW (' + rwKeys.length + ')</option>' +
            rwKeys.map(function (k) { return '<option value="' + escHtml(k) + '">' + escHtml(rwMap[k]) + '</option>'; }).join('');
        if (rwMap[pendState.rw]) rwSel.value = pendState.rw;
        else { pendState.rw = 'Semua'; rwSel.value = 'Semua'; }
    }

    var q = pendState.query.trim().toLowerCase();

    // Flatten filtered rows for table or grouped cards
    var filteredDusuns = activeDusuns.map(function (d) {
        var rws = (d.rws || []).filter(function (rw) {
            if (pendState.rw !== 'Semua' && rw.rw !== pendState.rw) return false;
            return true;
        }).map(function (rw) {
            var rts = (rw.rts || []).filter(function (rt) {
                if (!q) return true;
                var hay = (d.nama + ' ' + rw.label + ' ' + rt.label).toLowerCase();
                return hay.indexOf(q) !== -1;
            });
            if (q && !rts.length && (d.nama + ' ' + rw.label).toLowerCase().indexOf(q) === -1) return null;
            return { rw: rw.rw, label: rw.label, total: rw.total, kk: rw.kk, laki: rw.laki, perempuan: rw.perempuan, rts: q && rts.length ? rts : rw.rts };
        }).filter(Boolean);
        if (!rws.length) return null;
        return { nama: d.nama, total: d.total, kk: d.kk, laki: d.laki, perempuan: d.perempuan, rwCount: rws.length, rtCount: rws.reduce(function (s, x) { return s + x.rts.length; }, 0), rws: rws };
    }).filter(Boolean);

    if (!filteredDusuns.length) {
        box.innerHTML = '<div class="apb-empty">Tidak ada data wilayah RW/RT yang cocok dengan filter pencarian.</div>';
        return;
    }

    if (pendState.view === 'table') {
        var sumTot = 0, sumKk = 0, sumL = 0, sumP = 0;
        var rowsHtml = '';
        filteredDusuns.forEach(function (d) {
            d.rws.forEach(function (rw) {
                rw.rts.forEach(function (rt) {
                    sumTot += rt.total; sumKk += rt.kk; sumL += rt.laki; sumP += rt.perempuan;
                    var lp = rt.total > 0 ? Math.round((rt.laki / rt.total) * 100) : 50;
                    rowsHtml += '<tr>' +
                        '<td><strong>' + escHtml(d.nama) + '</strong></td>' +
                        '<td data-label="RW"><span class="apb-chip">' + escHtml(rw.label) + '</span></td>' +
                        '<td data-label="RT"><span class="apb-chip ok">' + escHtml(rt.label) + '</span></td>' +
                        '<td class="num" data-label="Penduduk"><strong>' + rt.total.toLocaleString('id-ID') + '</strong></td>' +
                        '<td class="num" data-label="KK">' + rt.kk.toLocaleString('id-ID') + '</td>' +
                        '<td class="num" data-label="Laki-laki" style="color:#1d4ed8;font-weight:700">' + rt.laki.toLocaleString('id-ID') + '</td>' +
                        '<td class="num" data-label="Perempuan" style="color:#ea580c;font-weight:700">' + rt.perempuan.toLocaleString('id-ID') + '</td>' +
                        '<td class="num" data-label="Proporsi L/P"><span class="pend-lp-mini"><i style="width:' + lp + '%"></i></span> <small>' + lp + '% / ' + (100 - lp) + '%</small></td>' +
                        '</tr>';
                });
            });
        });
        box.innerHTML = '<div class="apb-tbl-wrap"><table class="apb-tbl"><thead><tr>' +
            '<th>Dusun</th><th>RW</th><th>RT</th><th class="num">Penduduk</th><th class="num">KK</th>' +
            '<th class="num">Laki-laki</th><th class="num">Perempuan</th><th class="num">Proporsi L/P</th>' +
            '</tr></thead><tbody>' + rowsHtml +
            '<tr style="font-weight:800;background:rgba(27,122,70,.08)">' +
            '<td colspan="3">TOTAL TERFILTER</td>' +
            '<td class="num">' + sumTot.toLocaleString('id-ID') + '</td>' +
            '<td class="num">' + sumKk.toLocaleString('id-ID') + '</td>' +
            '<td class="num" style="color:#1d4ed8">' + sumL.toLocaleString('id-ID') + '</td>' +
            '<td class="num" style="color:#ea580c">' + sumP.toLocaleString('id-ID') + '</td>' +
            '<td class="num">' + (sumTot > 0 ? Math.round((sumL / sumTot) * 100) : 0) + '% / ' + (sumTot > 0 ? (100 - Math.round((sumL / sumTot) * 100)) : 0) + '%</td>' +
            '</tr></tbody></table></div>';
        return;
    }

    // Mode Kartu Hierarki Dusun -> RW -> RT
    box.innerHTML = filteredDusuns.map(function (d) {
        return '<section class="rtrw-dusun-sec reveal in">' +
            '<div class="rtrw-dusun-head">' +
            '<div class="rtrw-dusun-title">' +
            '<div class="rtrw-dusun-ico">🏡</div>' +
            '<div><h3>' + escHtml(d.nama) + '</h3><small>👥 ' + d.total.toLocaleString('id-ID') + ' Jiwa • 👨‍👩‍👧‍👦 ' + d.kk.toLocaleString('id-ID') + ' KK • 👨 ' + d.laki.toLocaleString('id-ID') + ' L • 👩 ' + d.perempuan.toLocaleString('id-ID') + ' P</small></div>' +
            '</div>' +
            '<div class="rtrw-dusun-badges">' +
            '<span class="apb-chip ok">' + d.rwCount + ' RW</span>' +
            '<span class="apb-chip">' + d.rtCount + ' RT</span>' +
            '</div></div>' +
            '<div class="rtrw-rw-list">' +
            d.rws.map(function (rw) {
                var key = d.nama + '|' + rw.rw;
                var isCol = !q && !!pendState.collapsed[key];
                var lpRw = rw.total > 0 ? Math.round((rw.laki / rw.total) * 100) : 50;
                return '<div class="rtrw-rw-card pend-rw-card' + (isCol ? ' collapsed' : '') + '" data-prw="' + escHtml(key) + '">' +
                    '<div class="rtrw-rw-head" onclick="togglePendRwCard(\'' + escHtml(key).replace(/'/g, "\\'") + '\')">' +
                    '<div class="rtrw-rw-lead">' +
                    '<div class="pend-rw-badge-big">' + escHtml(rw.label) + '</div>' +
                    '<div class="rtrw-rw-meta">' +
                    '<div class="rtrw-rw-toptags">' +
                    '<span class="apb-chip ok">👥 ' + rw.total.toLocaleString('id-ID') + ' Jiwa</span>' +
                    '<span class="apb-chip">👨‍👩‍👧‍👦 ' + rw.kk.toLocaleString('id-ID') + ' KK</span>' +
                    '<span class="apb-chip">' + rw.rts.length + ' RT</span>' +
                    '</div>' +
                    '<span class="rtrw-rw-sub">👨 Laki-laki: <b>' + rw.laki.toLocaleString('id-ID') + '</b> (' + lpRw + '%) • 👩 Perempuan: <b>' + rw.perempuan.toLocaleString('id-ID') + '</b> (' + (100 - lpRw) + '%)</span>' +
                    '</div></div>' +
                    '<div class="rtrw-rw-acts"><span class="rtrw-chev" aria-hidden="true">▾</span></div>' +
                    '</div>' +
                    '<div class="rtrw-rt-body"><div class="pend-rt-grid">' +
                    rw.rts.map(function (rt) {
                        var lp = rt.total > 0 ? Math.round((rt.laki / rt.total) * 100) : 50;
                        return '<div class="pend-rt-tile">' +
                            '<div class="pend-rt-top"><span class="rtrw-rt-badge">' + escHtml(rt.label) + ' • ' + escHtml(rw.label) + '</span><strong>' + rt.total.toLocaleString('id-ID') + ' <small>jiwa</small></strong></div>' +
                            '<div class="pend-lp-bar"><i data-w="' + lp + '%" style="width:' + lp + '%"></i></div>' +
                            '<div class="pend-rt-nums"><span>👨‍👩‍👧‍👦 ' + rt.kk.toLocaleString('id-ID') + ' KK</span><span>👨 ' + rt.laki.toLocaleString('id-ID') + ' • 👩 ' + rt.perempuan.toLocaleString('id-ID') + '</span></div>' +
                            '</div>';
                    }).join('') +
                    '</div></div></div>';
            }).join('') +
            '</div></section>';
    }).join('');
}

async function fetchPendudukFallback() {
    if (pendState.fetching || !GAS_URL) return;
    pendState.fetching = true;
    try {
        var res = await fetch(GAS_URL + '?action=getPenduduk', { redirect: 'follow' });
        var j = await res.json();
        if (j && j.ok && j.total > 0) {
            if (window._siteData) window._siteData.penduduk = j;
            renderPendudukSection(j);
        } else if (j && j.error) {
            renderPendudukSection(j);
        }
    } catch (e) {
        console.warn('Gagal mengambil data penduduk langsung:', e.message);
    } finally {
        pendState.fetching = false;
    }
}

(function hydrateDataModule() {
    var d = window._siteData;
    if (d && d.penduduk && d.penduduk.total > 0) {
        renderPendudukSection(d.penduduk);
    } else {
        renderPendudukSection(null);
        fetchPendudukFallback();
    }
})();
