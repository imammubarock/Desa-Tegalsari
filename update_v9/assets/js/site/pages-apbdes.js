/**
 * Modul Halaman Transparansi APBDes (Lazy-Loaded)
 */
var cachedApbdesRows = [];
var apbState = { year: '', userPickedYear: false, tab: 'Belanja', view: 'grid', perdesTitle: '', perdesUrl: '', activeIdx: -1 };
function setApbView(v) {
    apbState.view = v === 'table' ? 'table' : 'grid';
    document.querySelectorAll('#apbViewToggle .apb-vbtn').forEach(function (b) {
        b.classList.toggle('active', b.dataset.v === apbState.view);
    });
    drawApbdesView();
}

function getApbIcon(jenis, name) {
    var s = String(name || '');
    if (jenis === 'Pendapatan') {
        if (/pades|asli/i.test(s)) return '🌾';
        if (/dana desa|\(dd\)/i.test(s)) return '💵';
        if (/alokasi|add/i.test(s)) return '🏦';
        if (/pajak|retribusi/i.test(s)) return '🧾';
        return '💰';
    }
    if (jenis === 'Pembiayaan') {
        if (/bumdes|modal/i.test(s)) return '🏪';
        if (/silpa/i.test(s)) return '💼';
        return '🔄';
    }
    if (/pemerintahan/i.test(s)) return '🏛️';
    if (/pembangunan/i.test(s)) return '🏗️';
    if (/pembinaan|kemasyarakatan/i.test(s)) return '🤝';
    if (/pemberdayaan/i.test(s)) return '🌱';
    if (/bencana|darurat|mendesak|blt/i.test(s)) return '🚨';
    return '📊';
}
function getStatusBadge(pct) {
    if (pct >= 80) return { label: 'Optimal', cls: 'ok' };
    if (pct >= 50) return { label: 'Berjalan', cls: '' };
    return { label: 'Tahap Awal', cls: 'warn' };
}

function setApbYear(yr) {
    apbState.year = String(yr);
    apbState.userPickedYear = true;
    apbState.activeIdx = -1;
    drawApbdesView();
}
function setApbTab(tab) {
    apbState.tab = tab;
    apbState.activeIdx = -1;
    drawApbdesView();
}
function focusApbItem(idx, scrollIt) {
    apbState.activeIdx = idx;
    document.querySelectorAll('#apbDonutSvg .apb-donut-seg').forEach(function (el) {
        el.classList.toggle('active', Number(el.dataset.idx) === idx);
    });
    document.querySelectorAll('#apbLegend .apb-leg-item').forEach(function (el) {
        el.classList.toggle('active', Number(el.dataset.idx) === idx);
    });
    var cards = document.querySelectorAll('#apbList [data-idx]');
    cards.forEach(function (c) {
        c.classList.toggle('hl', Number(c.dataset.idx) === idx);
    });
    var center = document.getElementById('apbDonutCenter');
    if (center && window._apbCurrentItems) {
        if (idx >= 0 && window._apbCurrentItems[idx]) {
            var it = window._apbCurrentItems[idx];
            center.innerHTML = '<small>' + escHtml(it.bidang) + '</small><strong>' + escHtml(fmtRpShort(it.a)) + '</strong><span>' + it.share + '% porsi</span>';
        } else {
            center.innerHTML = '<small>Total ' + escHtml(apbState.tab) + '</small><strong>' + escHtml(fmtRpShort(window._apbCurrentTotal || 0)) + '</strong><span>' + (window._apbCurrentItems.length) + ' pos</span>';
        }
    }
    if (scrollIt && idx >= 0) {
        var target = document.querySelector('#apbList [data-idx="' + idx + '"]');
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }
}

function renderApbdesSection(rows, settings, meta) {
    cachedApbdesRows = (rows && rows.length) ? rows : DEFAULT_APBDES_SEED;
    if (settings) {
        apbState.perdesTitle = settings.apbdes_perdes_judul || '';
        apbState.perdesUrl = settings.apbdes_perdes_url || '';
    }
    apbState.meta = meta || null;
    var liveEl = document.getElementById('apbLiveBadge');
    if (liveEl) {
        if (apbState.meta && apbState.meta.source === 'external') {
            liveEl.style.display = 'inline-flex';
            liveEl.textContent = '🟢 Live Keuangan' + (apbState.meta.syncedAt ? ' • ' + apbState.meta.syncedAt : '');
        } else {
            liveEl.style.display = 'none';
        }
    }
    var years = [];
    if (apbState.meta && apbState.meta.year) {
        var my = String(apbState.meta.year).trim();
        if (my && years.indexOf(my) === -1) years.push(my);
    }
    cachedApbdesRows.forEach(function (r) {
        var y = String(r.tahun || '').trim();
        if (y && years.indexOf(y) === -1) years.push(y);
    });
    if (!years.length) years.push(String(new Date().getFullYear()));
    years.sort(function (a, b) { return Number(b) - Number(a); });
    var prefApbYr = (apbState.meta && apbState.meta.year && years.indexOf(String(apbState.meta.year).trim()) !== -1)
        ? String(apbState.meta.year).trim()
        : years[0];
    if (!apbState.userPickedYear || years.indexOf(apbState.year) === -1) apbState.year = prefApbYr;

    var pillsBox = document.getElementById('apbYearPills');
    if (pillsBox) {
        pillsBox.innerHTML = years.map(function (y) {
            return '<button type="button" class="apb-yr-pill' + (y === apbState.year ? ' active' : '') + '" onclick="setApbYear(\'' + escHtml(y) + '\')">' + escHtml(y) + '</button>';
        }).join('');
    }
    updatePerdesButtons();
    drawApbdesView();
}

function updatePerdesButtons() {
    var rawUrl = String(apbState.perdesUrl || '').trim();
    var url = /^https?:\/\//i.test(rawUrl) ? rawUrl : (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(rawUrl) ? 'https://' + rawUrl : '');
    var title = String(apbState.perdesTitle || '').trim() || ('Peraturan Desa tentang APBDes Tahun ' + apbState.year);
    var topBtn = document.getElementById('apbPerdesBtn');
    var banTitle = document.getElementById('apbPerdesTitle');
    var banDesc = document.getElementById('apbPerdesDesc');
    var banBtn = document.getElementById('apbPerdesBannerBtn');

    if (banTitle) banTitle.textContent = '📜 ' + title;
    if (url) {
        if (topBtn) {
            topBtn.href = url;
            topBtn.target = '_blank';
            topBtn.className = 'apb-btn primary';
            topBtn.textContent = '📄 Unduh Perdes (PDF)';
            topBtn.onclick = null;
        }
        if (banBtn) {
            banBtn.href = url;
            banBtn.target = '_blank';
            banBtn.className = 'apb-btn primary';
            banBtn.textContent = '📥 Unduh Dokumen Perdes (PDF)';
            banBtn.onclick = null;
        }
        if (banDesc) banDesc.textContent = 'Dokumen resmi Peraturan Desa APBDes tersedia untuk diunduh dan dipelajari secara terbuka oleh seluruh warga.';
    } else {
        var infoClick = function (e) {
            e.preventDefault();
            alert('Dokumen PDF Perdes APBDes belum tersedia saat ini.');
        };
        if (topBtn) {
            topBtn.href = '#apbdes';
            topBtn.removeAttribute('target');
            topBtn.className = 'apb-btn muted';
            topBtn.textContent = '📄 Perdes Belum Diunggah';
            topBtn.onclick = infoClick;
        }
        if (banBtn) {
            banBtn.href = '#apbdes';
            banBtn.removeAttribute('target');
            banBtn.className = 'apb-btn muted';
            banBtn.textContent = '📄 Segera Tersedia';
            banBtn.onclick = infoClick;
        }
        if (banDesc) banDesc.textContent = 'Dokumen PDF Perdes APBDes akan segera tersedia untuk diunduh secara terbuka oleh warga.';
    }
}

function drawApbdesView() {
    var yr = apbState.year;
    document.querySelectorAll('#apbYearPills .apb-yr-pill').forEach(function (b) {
        b.classList.toggle('active', b.textContent.trim() === yr);
    });
    var sub = document.getElementById('apbSubtitle');
    if (sub) sub.textContent = 'Infografis Pendapatan, Belanja, dan Pembiayaan Desa • Tahun Anggaran ' + yr;
    updatePerdesButtons();

    var yearRows = cachedApbdesRows.filter(function (r) {
        return String(r.tahun || '2026').trim() === yr;
    });

    var groups = { Pendapatan: [], Belanja: [], Pembiayaan: [] };
    yearRows.forEach(function (r) {
        groups[normApbJenis(r)].push(r);
    });

    // Auto-switch tab if current tab is empty and Belanja has rows
    if (groups[apbState.tab].length === 0) {
        if (groups.Belanja.length) apbState.tab = 'Belanja';
        else if (groups.Pendapatan.length) apbState.tab = 'Pendapatan';
        else if (groups.Pembiayaan.length) apbState.tab = 'Pembiayaan';
    }

    document.getElementById('cntPendapatan').textContent = groups.Pendapatan.length;
    document.getElementById('cntBelanja').textContent = groups.Belanja.length;
    document.getElementById('cntPembiayaan').textContent = groups.Pembiayaan.length;
    document.querySelectorAll('#apbTabs .apb-tab').forEach(function (b) {
        b.classList.toggle('active', b.dataset.apbTab === apbState.tab);
    });

    // Compute executive overview KPIs
    var sumGroup = function (arr) {
        var a = 0, re = 0;
        arr.forEach(function (r) { a += parseRp(r.anggaran); re += parseRp(r.realisasi); });
        return { a: a, r: re, pct: a > 0 ? Math.round((re / a) * 100) : 0 };
    };
    var fmtPctVal = function (val) {
        var rounded = Math.round(val * 10) / 10;
        return (rounded % 1 === 0 ? String(rounded) : rounded.toFixed(1).replace('.', ',')) + '%';
    };
    var fmtSignedRp = function (val) {
        return (val < 0 ? '- ' : '') + fmtRp(Math.abs(val));
    };
    var sPen = sumGroup(groups.Pendapatan);
    var sBel = sumGroup(groups.Belanja);
    var pemInA = 0, pemOutA = 0, pemInR = 0, pemOutR = 0;
    groups.Pembiayaan.forEach(function (r) {
        var a = parseRp(r.anggaran), re = parseRp(r.realisasi);
        if (isPembiayaanKeluar(r.bidang)) {
            pemOutA += a; pemOutR += re;
        } else {
            pemInA += a; pemInR += re;
        }
    });
    var pemNettoA = pemInA - pemOutA;
    var pemNettoR = pemInR - pemOutR;
    var kasCair = sPen.r + pemNettoR;
    var sisaKas = kasCair - sBel.r;
    var serapanKasNum = kasCair > 0 ? (sBel.r / kasCair) * 100 : 0;
    var serapanPaguNum = sBel.a > 0 ? (sBel.r / sBel.a) * 100 : 0;
    var sisaKasCls = sisaKas >= 0 ? 'ok' : 'warn';
    var sisaKasBadge = kasCair <= 0 ? 'Belum Ada Kas' : (sisaKas >= 0 ? 'Kas Tersedia' : 'Melebihi Kas');

    var ov = document.getElementById('apbOverview');
    if (ov) {
        ov.innerHTML =
            '<div class="apb-kpi" style="--kpi-c:#2f7d4f">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">💰 Total Pendapatan</span><span class="apb-chip ok" data-anim-kpi="penPct">' + sPen.pct + '%</span></div>' +
            '<strong class="apb-kpi-val" data-anim-kpi="penA">' + fmtRp(sPen.a) + '</strong>' +
            '<div class="apb-kpi-sub"><span>Sudah Cair: <b data-anim-kpi="penR">' + fmtRpShort(sPen.r) + '</b></span><span>' + groups.Pendapatan.length + ' sumber</span></div></div>' +

            '<div class="apb-kpi" style="--kpi-c:#0ea5e9">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">📊 Total Belanja</span><span class="apb-chip ok" data-anim-kpi="belPct">' + fmtPctVal(serapanKasNum) + ' kas</span></div>' +
            '<strong class="apb-kpi-val" data-anim-kpi="belA">' + fmtRp(sBel.a) + '</strong>' +
            '<div class="apb-kpi-sub"><span>Belanja Riil: <b data-anim-kpi="belR">' + fmtRpShort(sBel.r) + '</b></span><span>' + groups.Belanja.length + ' bidang</span></div></div>' +

            '<div class="apb-kpi" style="--kpi-c:#e9a23b">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">🔄 Pembiayaan Netto</span><span class="apb-chip">' + groups.Pembiayaan.length + ' pos</span></div>' +
            '<strong class="apb-kpi-val" data-anim-kpi="pemA">' + fmtSignedRp(pemNettoA) + '</strong>' +
            '<div class="apb-kpi-sub"><span>Netto Cair: <b data-anim-kpi="pemR">' + fmtRpShort(pemNettoR) + '</b></span><span>Masuk ' + fmtRpShort(pemInR) + '</span></div></div>' +

            '<div class="apb-kpi" style="--kpi-c:' + (sisaKas >= 0 ? '#14b8a6' : '#ef4444') + '">' +
            '<div class="apb-kpi-top"><span class="apb-kpi-lbl">💵 Sisa Kas Desa</span><span class="apb-chip ' + sisaKasCls + '">' + sisaKasBadge + '</span></div>' +
            '<strong class="apb-kpi-val" data-anim-kpi="sisaKas" style="color:' + (sisaKas < 0 ? '#ef4444' : 'var(--text)') + '">' + fmtSignedRp(sisaKas) + '</strong>' +
            '<div class="apb-kpi-sub"><span>Kas Cair ' + fmtRpShort(kasCair) + ' − Belanja ' + fmtRpShort(sBel.r) + '</span></div></div>';

        animateNumber(ov.querySelector('[data-anim-kpi="penA"]'), sPen.a, { format: 'rp', duration: 1000 });
        animateNumber(ov.querySelector('[data-anim-kpi="penPct"]'), sPen.pct, { format: 'pct', duration: 900 });
        animateNumber(ov.querySelector('[data-anim-kpi="penR"]'), sPen.r, { format: 'rpShort', duration: 950 });
        animateNumber(ov.querySelector('[data-anim-kpi="belA"]'), sBel.a, { format: 'rp', duration: 1050 });
        animateNumber(ov.querySelector('[data-anim-kpi="belPct"]'), Math.round(serapanKasNum * 10) / 10, { format: 'pct', suffix: ' kas', duration: 950 });
        animateNumber(ov.querySelector('[data-anim-kpi="belR"]'), sBel.r, { format: 'rpShort', duration: 950 });
        animateNumber(ov.querySelector('[data-anim-kpi="pemA"]'), pemNettoA, { format: 'signedRp', duration: 1050 });
        animateNumber(ov.querySelector('[data-anim-kpi="pemR"]'), pemNettoR, { format: 'signedRpShort', duration: 950 });
        animateNumber(ov.querySelector('[data-anim-kpi="sisaKas"]'), sisaKas, { format: 'signedRp', duration: 1100 });
    }

    // Prepare active tab list & sort
    var activeRows = groups[apbState.tab].map(function (r, i) {
        var a = parseRp(r.anggaran);
        var re = parseRp(r.realisasi);
        var pct = a > 0 ? Math.min(100, Math.round((re / a) * 100)) : 0;
        return {
            origIdx: i,
            bidang: r.bidang || ('Pos ' + (i + 1)),
            keterangan: r.keterangan || '',
            rincian: Array.isArray(r.rincian) ? r.rincian : [],
            a: a,
            re: re,
            sisa: Math.max(0, a - re),
            pct: pct
        };
    });
    var sortMode = (document.getElementById('apbSort') || {}).value || 'default';
    if (sortMode === 'anggaran') activeRows.sort(function (x, y) { return y.a - x.a; });
    else if (sortMode === 'persen') activeRows.sort(function (x, y) { return y.pct - x.pct; });

    var tabTotA = 0, tabTotR = 0;
    activeRows.forEach(function (it) { tabTotA += it.a; tabTotR += it.re; });
    var tabTotS = Math.max(0, tabTotA - tabTotR);
    var tabPct = tabTotA > 0 ? Math.min(100, Math.round((tabTotR / tabTotA) * 100)) : 0;

    activeRows.forEach(function (it, i) {
        it.color = APB_COLORS[i % APB_COLORS.length];
        it.share = tabTotA > 0 ? ((it.a / tabTotA) * 100).toFixed(1).replace('.', ',') : '0';
    });
    window._apbCurrentItems = activeRows;
    window._apbCurrentTotal = tabTotA;

    // Update Donut & Gauge titles & metrics
    var tabLabel = apbState.tab === 'Pendapatan' ? 'Pendapatan Desa' : (apbState.tab === 'Pembiayaan' ? 'Pembiayaan Desa' : 'Belanja Desa');
    document.getElementById('apbDonutTitle').textContent = 'Proporsi ' + tabLabel;
    var isBelanjaTab = apbState.tab === 'Belanja';
    var gaugePctNum = isBelanjaTab ? serapanKasNum : tabPct;
    var gaugeArcPct = Math.max(0, Math.min(100, gaugePctNum));
    var gNote = document.getElementById('apbGaugeNote');
    var elS = document.getElementById('apbTabS');

    if (isBelanjaTab) {
        document.getElementById('apbGaugeTitle').textContent = 'Serapan Belanja terhadap Kas Cair';
        document.getElementById('apbGaugeSub').textContent = 'dari Kas Cair';
        document.getElementById('apbLblA').textContent = 'Realisasi Kas Cair';
        document.getElementById('apbLblR').textContent = 'Belanja Riil';
        document.getElementById('apbLblS').textContent = 'Sisa Kas (Cair − Belanja)';
        elS.style.color = sisaKas < 0 ? '#ef4444' : 'var(--text)';
        animateNumber(document.getElementById('apbTabA'), kasCair, { format: 'signedRp', duration: 1050 });
        animateNumber(document.getElementById('apbTabR'), sBel.r, { format: 'rp', duration: 1050 });
        animateNumber(elS, sisaKas, { format: 'signedRp', duration: 1050 });
        animateNumber(document.getElementById('apbGaugePct'), Math.round(serapanKasNum * 10) / 10, { format: 'pct', duration: 1050 });
        if (gNote) {
            gNote.style.display = 'block';
            gNote.innerHTML = (kasCair > 0
                ? 'Kas Cair = Realisasi Pendapatan (' + fmtRpShort(sPen.r) + ') + Pembiayaan Netto Cair (' + fmtRpShort(pemNettoR) + ').<br>Pagu Belanja Setahun: <strong>' + fmtRp(sBel.a) + '</strong> (' + fmtPctVal(serapanPaguNum) + ' dari pagu).'
                : 'Data realisasi Pendapatan / Pembiayaan belum tersedia. Pagu Belanja: <strong>' + fmtRp(sBel.a) + '</strong> (' + fmtPctVal(serapanPaguNum) + ' dari pagu).');
        }
    } else {
        document.getElementById('apbGaugeTitle').textContent = 'Realisasi ' + tabLabel;
        document.getElementById('apbGaugeSub').textContent = 'dari Pagu';
        document.getElementById('apbLblA').textContent = 'Pagu Anggaran';
        document.getElementById('apbLblR').textContent = 'Realisasi';
        document.getElementById('apbLblS').textContent = 'Sisa Anggaran';
        elS.style.color = 'var(--text)';
        animateNumber(document.getElementById('apbTabA'), tabTotA, { format: 'rp', duration: 1050 });
        animateNumber(document.getElementById('apbTabR'), tabTotR, { format: 'rp', duration: 1050 });
        animateNumber(elS, tabTotS, { format: 'rp', duration: 1050 });
        animateNumber(document.getElementById('apbGaugePct'), tabPct, { format: 'pct', duration: 1050 });
        if (gNote) gNote.style.display = 'none';
    }

    var st = (isBelanjaTab && sisaKas < 0)
        ? { label: 'Melebihi Kas', cls: 'warn' }
        : getStatusBadge(gaugePctNum);
    var stEl = document.getElementById('apbGaugeStatus');
    if (stEl) {
        stEl.textContent = st.label;
        stEl.className = 'apb-chip ' + st.cls;
    }

    // Draw & Animate SVG Gauge
    var gSvg = document.getElementById('apbGaugeSvg');
    if (gSvg) {
        var gaugeColor = (isBelanjaTab && sisaKas < 0) ? '#ef4444' : 'var(--primary)';
        animateSvgGauge(gSvg, gaugeArcPct, gaugeColor, 1050);
    }

    // Draw Multi-year comparison if >= 2 years
    var cmpBox = document.getElementById('apbCompareBox');
    if (cmpBox) {
        var byYr = {};
        cachedApbdesRows.forEach(function (r) {
            if (normApbJenis(r) !== apbState.tab) return;
            var y = String(r.tahun || '2026').trim();
            if (!byYr[y]) byYr[y] = { a: 0, r: 0 };
            byYr[y].a += parseRp(r.anggaran);
            byYr[y].r += parseRp(r.realisasi);
        });
        var yKeys = Object.keys(byYr).sort().reverse();
        if (yKeys.length >= 2) {
            var maxA = Math.max.apply(null, yKeys.map(function (k) { return byYr[k].a; })) || 1;
            cmpBox.style.display = 'block';
            var cmpYrs = yKeys.slice(0, 4);
            cmpBox.innerHTML = '<div class="apb-compare-title">📈 Perbandingan ' + escHtml(tabLabel) + ' Antar Tahun</div>' +
                cmpYrs.map(function (k, ci) {
                    var w = Math.max(6, Math.round((byYr[k].a / maxA) * 100));
                    return '<div class="apb-cmp-row"><strong>' + escHtml(k) + '</strong>' +
                        '<div class="apb-cmp-track"><div class="apb-cmp-fill" data-w="' + w + '%" style="width:' + w + '%"></div></div>' +
                        '<span data-cmp-val="' + ci + '" style="text-align:right;font-weight:700">' + fmtRpShort(byYr[k].a) + '</span></div>';
                }).join('');
            animateProgressBars(cmpBox, '.apb-cmp-fill', 80);
            cmpYrs.forEach(function (k, ci) {
                animateNumber(cmpBox.querySelector('[data-cmp-val="' + ci + '"]'), byYr[k].a, { format: 'rpShort', duration: 950 });
            });
        } else {
            cmpBox.style.display = 'none';
        }
    }

    // Draw & Animate SVG Donut & Legend
    var dSvg = document.getElementById('apbDonutSvg');
    var leg = document.getElementById('apbLegend');
    var center = document.getElementById('apbDonutCenter');
    if (activeRows.length === 0 || tabTotA === 0) {
        if (dSvg) dSvg.innerHTML = '<circle cx="90" cy="90" r="66" fill="none" stroke="var(--line)" stroke-width="24"></circle>';
        if (leg) leg.innerHTML = '<p style="margin:0;font-size:.84rem;color:var(--muted)">Belum ada data ' + escHtml(apbState.tab) + ' untuk tahun ' + escHtml(yr) + '.</p>';
        if (center) center.innerHTML = '<small>Total ' + escHtml(apbState.tab) + '</small><strong>Rp 0</strong><span>0 pos</span>';
    } else {
        if (dSvg) {
            animateSvgDonut(dSvg, activeRows, tabTotA, 66, 1050);
        }
        if (center) {
            center.innerHTML = '<small>Total ' + escHtml(apbState.tab) + '</small><strong id="apbDonutTotalNum">' + escHtml(fmtRpShort(tabTotA)) + '</strong><span>' + activeRows.length + ' pos</span>';
            animateNumber(document.getElementById('apbDonutTotalNum'), tabTotA, { format: 'rpShort', duration: 1050 });
        }
        if (leg) {
            leg.innerHTML = activeRows.map(function (it, idx) {
                return '<button type="button" class="apb-leg-item" data-idx="' + idx + '" ' +
                    'onmouseenter="focusApbItem(' + idx + ',false)" onmouseleave="focusApbItem(-1,false)" onclick="focusApbItem(' + idx + ',true)">' +
                    '<span class="apb-leg-left"><span class="apb-leg-dot" style="background:' + it.color + '"></span>' +
                    '<span class="apb-leg-name">' + escHtml(it.bidang) + '</span></span>' +
                    '<span class="apb-leg-pct" data-leg-pct="' + idx + '">' + it.share + '%</span></button>';
            }).join('');
            activeRows.forEach(function (it, idx) {
                var shareNum = tabTotA > 0 ? Math.round((it.a / tabTotA) * 1000) / 10 : 0;
                animateNumber(leg.querySelector('[data-leg-pct="' + idx + '"]'), shareNum, { format: 'pct', duration: 950 });
            });
        }
    }

    // Draw Cards Grid or Compact Table
    var box = document.getElementById('apbList');
    box.classList.toggle('table-mode', apbState.view === 'table' || !activeRows.length);
    if (!activeRows.length) {
        box.innerHTML = '<div class="apb-empty">Belum ada rincian <strong>' + escHtml(apbState.tab) + '</strong> untuk tahun anggaran ' + escHtml(yr) + '.</div>';
        return;
    }
    if (apbState.view === 'table') {
        box.innerHTML = '<div class="apb-tbl-wrap"><table class="apb-tbl"><thead><tr>' +
            '<th>Bidang / Pos Anggaran</th><th class="num">Porsi</th><th class="num">Pagu Anggaran</th>' +
            '<th class="num">Realisasi</th><th class="num">Sisa</th><th class="num">Serapan</th>' +
            '</tr></thead><tbody>' +
            activeRows.map(function (it, idx) {
                var badge = getStatusBadge(it.pct);
                return '<tr data-idx="' + idx + '" onmouseenter="focusApbItem(' + idx + ',false)" onmouseleave="focusApbItem(-1,false)">' +
                    '<td><div class="apb-tbl-name"><span class="apb-tbl-dot" style="background:' + it.color + '"></span><span>' + escHtml(it.bidang) + '</span></div></td>' +
                    '<td class="num" data-label="Porsi">' + it.share + '%</td>' +
                    '<td class="num" data-label="Pagu Anggaran"><strong>' + fmtRp(it.a) + '</strong></td>' +
                    '<td class="num" data-label="Realisasi" style="color:var(--primary);font-weight:700">' + fmtRp(it.re) + '</td>' +
                    '<td class="num" data-label="Sisa">' + fmtRp(it.sisa) + '</td>' +
                    '<td class="num" data-label="Serapan"><span class="apb-mini-bar"><div data-w="' + it.pct + '%" style="width:' + it.pct + '%;background:' + it.color + '"></div></span><strong data-tbl-pct="' + idx + '">' + it.pct + '%</strong> <span class="apb-chip ' + badge.cls + '" style="margin-left:4px">' + badge.label + '</span></td>' +
                    '</tr>';
            }).join('') +
            '</tbody></table></div>';
        animateProgressBars(box, '.apb-mini-bar > div', 30);
        activeRows.forEach(function (it, idx) {
            animateNumber(box.querySelector('[data-tbl-pct="' + idx + '"]'), it.pct, { format: 'pct', duration: 900 });
        });
        return;
    }
    box.innerHTML = activeRows.map(function (it, idx) {
        var ico = getApbIcon(apbState.tab, it.bidang);
        var badge = getStatusBadge(it.pct);
        var subTag = apbState.tab === 'Pembiayaan'
            ? (isPembiayaanKeluar(it.bidang) ? 'Pengeluaran' : 'Penerimaan')
            : (apbState.tab === 'Belanja' ? 'Bidang ' + (it.origIdx + 1) : 'Sumber ' + (it.origIdx + 1));

        return '<div class="apb-item" data-idx="' + idx + '" style="--item-c:' + it.color + '">' +
            '<div class="apb-head">' +
            '<div class="apb-head-left">' +
            '<div class="apb-ico">' + ico + '</div>' +
            '<div style="min-width:0">' +
            '<div class="apb-badges">' +
            '<span class="org-badge">' + escHtml(subTag) + '</span>' +
            '<span class="apb-chip">' + it.share + '%</span>' +
            '<span class="apb-chip ' + badge.cls + '">' + badge.label + '</span>' +
            '</div>' +
            '<h3 class="apb-title">' + escHtml(it.bidang) + '</h3>' +
            '</div></div>' +
            '<div class="apb-pct"><span data-item-pct="' + idx + '">' + it.pct + '%</span><small>Realisasi</small></div>' +
            '</div>' +
            '<div>' +
            '<div class="apb-bar"><div class="apb-fill" data-w="' + it.pct + '%" style="width:' + it.pct + '%"></div></div>' +
            '<div class="apb-nums">' +
            '<div><small>Pagu</small><strong data-item-a="' + idx + '">' + fmtRp(it.a) + '</strong></div>' +
            '<div><small>Realisasi</small><strong data-item-r="' + idx + '" style="color:var(--primary)">' + fmtRp(it.re) + '</strong></div>' +
            '<div><small>Sisa</small><strong data-item-s="' + idx + '">' + fmtRp(it.sisa) + '</strong></div>' +
            '</div></div></div>';
    }).join('');
    activeRows.forEach(function (it, idx) {
        var cardEl = box.querySelector('.apb-item[data-idx="' + idx + '"]');
        if (!cardEl) return;
        runWhenVisible(cardEl, function () {
            animateProgressBars(cardEl, '.apb-fill', 0);
            animateNumber(cardEl.querySelector('[data-item-pct="' + idx + '"]'), it.pct, { format: 'pct', duration: 900 });
            animateNumber(cardEl.querySelector('[data-item-a="' + idx + '"]'), it.a, { format: 'rp', duration: 950 });
            animateNumber(cardEl.querySelector('[data-item-r="' + idx + '"]'), it.re, { format: 'rp', duration: 950 });
            animateNumber(cardEl.querySelector('[data-item-s="' + idx + '"]'), it.sisa, { format: 'rp', duration: 950 });
        });
    });
}

(function hydrateApbdesModule() {
    var d = window._siteData;
    if (d && d.apbdes && d.apbdes.length) {
        renderApbdesSection(d.apbdes, d.pengaturan || {}, d.apbdes_meta);
    } else if (d) {
        renderApbdesSection(DEFAULT_APBDES_SEED, d.pengaturan || {}, d.apbdes_meta);
    } else {
        renderApbdesSection(DEFAULT_APBDES_SEED, {}, null);
    }
})();
