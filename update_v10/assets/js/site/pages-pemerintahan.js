/**
 * Modul Pemerintahan (Bagan Perangkat & BPD), Lembaga Desa & Potensi Desa (Lazy-Loaded)
 */
var DEFAULT_LEMBAGA_SEED = [];
var LEMBAGA_META = {
    'RT/RW':         { grp: 'LKD', title: 'RT / RW Desa Tegalsari', sub: 'Lembaga Kemasyarakatan Desa (LKD) — Pengurus Rukun Tetangga & Rukun Warga' },
    'PKK':           { grp: 'LKD', title: 'TP-PKK Desa Tegalsari', sub: 'Lembaga Kemasyarakatan Desa (LKD) — Tim Penggerak Pemberdayaan & Kesejahteraan Keluarga' },
    'Karang Taruna': { grp: 'LKD', title: 'Karang Taruna Desa Tegalsari', sub: 'Lembaga Kemasyarakatan Desa (LKD) — Organisasi Kepemudaan, Olahraga & Sosial' },
    'Posyandu':      { grp: 'LKD', title: 'Posyandu Desa Tegalsari', sub: 'Lembaga Kemasyarakatan Desa (LKD) — Pos Pelayanan Terpadu Ibu, Balita & Lansia' },
    'BUMDes':        { grp: 'Ekonomi', title: 'BUMDes Desa Tegalsari', sub: 'Lembaga Ekonomi Desa — Badan Usaha Milik Desa untuk Kemandirian Ekonomi Warga' },
    'KDMP':          { grp: 'Ekonomi', title: 'KDMP Desa Tegalsari', sub: 'Lembaga Ekonomi Desa — Koperasi Desa Merah Putih' }
};
var cachedLembagaRows = [];
var activeLembagaKat = 'RT/RW';
function renderLembagaEconCard() {
    var box = document.getElementById('lembagaEconInfo');
    if (!box) return;
    var p = cachedSiteSettings || {};
    var isBum = activeLembagaKat === 'BUMDes';
    var isKdmp = activeLembagaKat === 'KDMP';
    if (!isBum && !isKdmp) {
        box.style.display = 'none';
        box.innerHTML = '';
        return;
    }
    var pref = isBum ? 'bumdes_' : 'kdmp_';
    var nama = String(p[pref + 'nama'] || '').trim();
    var usaha = String(p[pref + 'usaha'] || '').trim();
    var wa = String(p[pref + 'wa'] || '').trim();
    var ket = String(p[pref + 'ket'] || '').trim();
    if (!nama && !usaha && !wa && !ket) {
        box.style.display = 'none';
        box.innerHTML = '';
        return;
    }
    var ico = isBum ? '🏪' : '🏬';
    var defTitle = isBum ? 'BUMDes Desa Tegalsari' : 'Koperasi Desa Merah Putih (KDMP)';
    var tags = usaha ? usaha.split(/[,;\n]+/).map(function (t) { return t.trim(); }).filter(Boolean) : [];
    var waNorm = normWaNum(wa);
    var waHref = waNorm ? 'https://wa.me/' + waNorm + '?text=' + encodeURIComponent('Halo pengurus ' + (nama || defTitle) + ', saya ingin menanyakan informasi layanan/usaha.') : '';
    box.style.display = '';
    box.innerHTML = '<div class="lem-econ-card reveal in">' +
        '<div class="lem-econ-info">' +
        '<span class="org-badge" style="margin-bottom:8px">' + ico + ' Profil Lembaga Ekonomi Desa</span>' +
        '<h3>' + escHtml(nama || defTitle) + '</h3>' +
        (ket ? '<p>' + escHtml(ket) + '</p>' : '') +
        (tags.length ? '<div class="lem-econ-tags">' + tags.map(function (t) { return '<span class="apb-chip ok">✦ ' + escHtml(t) + '</span>'; }).join('') + '</div>' : '') +
        '</div>' +
        (waHref ? '<div><a class="aduan-btn wa" style="padding:10px 16px;font-size:.84rem" href="' + escHtml(waHref) + '" target="_blank" rel="noopener">💬 Hubungi via WA</a></div>' : '') +
        '</div>';
}
function openLembagaDetail(idx) {
    var item = (cachedLembagaRows || [])[idx];
    if (!item) return;
    var modal = document.getElementById('newsModal');
    var imgEl = document.getElementById('newsModalImg');
    var dateEl = document.getElementById('newsModalDate');
    var titleEl = document.getElementById('newsModalTitle');
    var bodyEl = document.getElementById('newsModalBody');
    var prevBtn = document.getElementById('newsPrevBtn');
    var nextBtn = document.getElementById('newsNextBtn');

    var role = item.jabatan || item.kategori || 'Pengurus';
    if (dateEl) dateEl.textContent = '🏘️ ' + (item.kategori || 'Lembaga Desa') + ' • ' + role;
    if (titleEl) titleEl.textContent = item.nama || role;
    var fUrl = fixImgUrl(item.foto, 800);
    if (imgEl) {
        if (fUrl) {
            imgEl.src = fUrl;
            imgEl.alt = item.nama || role;
            imgEl.style.display = 'block';
            imgEl.style.objectFit = 'contain';
            imgEl.style.maxHeight = '340px';
        } else {
            imgEl.style.display = 'none';
            imgEl.src = '';
        }
    }
    if (bodyEl) {
        var metaHtml = '<div class="ag-meta" style="margin-bottom:14px">' +
            '<div><span>🏅</span><span><strong>Jabatan / Unit:</strong> ' + escHtml(role) + '</span></div>' +
            '<div><span>🏛️</span><span><strong>Lembaga:</strong> ' + escHtml(item.kategori || '-') + '</span></div>' +
            (item.wilayah ? '<div><span>📍</span><span><strong>Wilayah:</strong> ' + escHtml(item.wilayah) + '</span></div>' : '') +
            '</div>';
        var ketStr = String(item.keterangan || '').trim();
        var phoneMatch = ketStr.match(/(?:\+?62|0)8[\d\s-]{7,14}/);
        var waBtnHtml = '';
        if (phoneMatch && typeof normWaNum === 'function') {
            var waN = normWaNum(phoneMatch[0]);
            if (waN) {
                waBtnHtml = '<p style="margin:14px 0 0"><a class="aduan-btn wa" style="display:inline-flex;padding:8px 14px;font-size:.82rem" href="https://wa.me/' + escHtml(waN) + '?text=' + encodeURIComponent('Halo ' + (item.nama || role) + ', saya warga Desa Tegalsari ingin berkoordinasi.') + '" target="_blank" rel="noopener">💬 Hubungi via WhatsApp</a></p>';
            }
        }
        bodyEl.innerHTML = metaHtml +
            '<p style="margin:0;line-height:1.65">' + escHtml(ketStr || 'Pengurus resmi ' + (item.kategori || 'Lembaga Desa') + ' Desa Tegalsari.') + '</p>' +
            waBtnHtml;
    }
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';
    if (modal) {
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
}
// === HIERARKI 3 TINGKAT RT / RW (3 DUSUN -> RW -> RT) ===
var RTRW_DUSUN_LIST = ['Dusun Krajan 1', 'Dusun Krajan 2', 'Dusun Mojoroto'];
var rtrwState = { dusun: 'Semua', query: '', collapsed: {} };

function pad2Num(n) {
    return String(n).padStart(2, '0');
}
function detectRtRwDusun(raw) {
    var s = String(raw || '').toLowerCase();
    if (/krajan\s*(1|i\b)/.test(s)) return 'Dusun Krajan 1';
    if (/krajan\s*(2|ii\b)/.test(s)) return 'Dusun Krajan 2';
    if (/mojoroto/.test(s)) return 'Dusun Mojoroto';
    return 'Wilayah Lainnya';
}
function parseRtRwRow(item, origIdx) {
    var wil = String((item && item.wilayah) || '').trim();
    var jab = String((item && item.jabatan) || '').trim();
    var combined = wil + ' ' + jab;
    var dusun = detectRtRwDusun(combined);

    var rwMatch = wil.match(/\brw[\s.:_-]*0*(\d+)/i) || jab.match(/\brw[\s.:_-]*0*(\d+)/i);
    var rtMatch = jab.match(/\brt[\s.:_-]*0*(\d+)/i) || wil.match(/\brt[\s.:_-]*0*(\d+)/i);

    var rwNum = rwMatch ? parseInt(rwMatch[1], 10) : 999;
    var rtNum = rtMatch ? parseInt(rtMatch[1], 10) : 0;
    var level = rtNum > 0 ? 'rt' : ((rwNum < 999 || /\brw\b/i.test(jab)) ? 'rw' : 'other');

    return {
        item: item,
        origIdx: origIdx,
        dusun: dusun,
        rwNum: rwNum,
        rwKey: rwNum < 999 ? ('RW ' + pad2Num(rwNum)) : 'RW Lainnya',
        rtNum: rtNum,
        rtLabel: rtNum > 0 ? ('RT ' + pad2Num(rtNum)) : (jab || 'Pengurus'),
        level: level
    };
}
function findKadusForDusun(dusunName) {
    var list = window._perangkatItems || [];
    var rx = /krajan\s*1/i.test(dusunName) ? /krajan\s*(1|i\b)/i
        : (/krajan\s*2/i.test(dusunName) ? /krajan\s*(2|ii\b)/i : /mojoroto/i);
    var found = list.find(function (x) {
        return /kadus|dusun/i.test(String(x.kategori || '') + ' ' + String(x.jabatan || '')) &&
            rx.test(String(x.jabatan || '') + ' ' + String(x.tugas || ''));
    });
    return found && found.nama ? found.nama : '';
}
function setRtRwDusun(dusun) {
    rtrwState.dusun = dusun || 'Semua';
    renderLembagaView('RT/RW');
}
function onRtRwSearch(val) {
    rtrwState.query = String(val || '');
    renderRtRwTreeOnly();
}
function toggleRtRwCard(cardKey) {
    rtrwState.collapsed[cardKey] = !rtrwState.collapsed[cardKey];
    var el = document.querySelector('.rtrw-rw-card[data-rw-key="' + cardKey.replace(/"/g, '\\"') + '"]');
    if (el) el.classList.toggle('collapsed', !!rtrwState.collapsed[cardKey]);
}
function toggleAllRtRw(collapseAll) {
    document.querySelectorAll('.rtrw-rw-card[data-rw-key]').forEach(function (el) {
        var k = el.getAttribute('data-rw-key');
        rtrwState.collapsed[k] = !!collapseAll;
        el.classList.toggle('collapsed', !!collapseAll);
    });
}
function buildRtRwData(list) {
    var parsed = list.map(function (x) {
        return parseRtRwRow(x, cachedLembagaRows.indexOf(x));
    });
    var dusunOrder = RTRW_DUSUN_LIST.slice();
    parsed.forEach(function (p) {
        if (dusunOrder.indexOf(p.dusun) === -1) dusunOrder.push(p.dusun);
    });
    var map = {};
    dusunOrder.forEach(function (d) { map[d] = { name: d, rwMap: {}, others: [], rwCount: 0, rtCount: 0, total: 0 }; });

    parsed.forEach(function (p) {
        var dObj = map[p.dusun];
        dObj.total++;
        if (p.level === 'other') {
            dObj.others.push(p);
            return;
        }
        if (!dObj.rwMap[p.rwKey]) {
            dObj.rwMap[p.rwKey] = { rwKey: p.rwKey, rwNum: p.rwNum, leader: null, extraLeaders: [], rts: [] };
        }
        var rwObj = dObj.rwMap[p.rwKey];
        if (p.level === 'rw') {
            if (!rwObj.leader) rwObj.leader = p;
            else rwObj.extraLeaders.push(p);
        } else {
            rwObj.rts.push(p);
            dObj.rtCount++;
        }
    });

    var totRw = 0, totRt = 0;
    var dusuns = dusunOrder.map(function (d) {
        var dObj = map[d];
        dObj.rws = Object.keys(dObj.rwMap).map(function (k) {
            var rwObj = dObj.rwMap[k];
            rwObj.rts.sort(function (a, b) { return a.rtNum - b.rtNum; });
            return rwObj;
        }).sort(function (a, b) { return a.rwNum - b.rwNum; });
        dObj.rwCount = dObj.rws.filter(function (r) { return r.rwNum < 999 || r.leader; }).length;
        totRw += dObj.rwCount;
        totRt += dObj.rtCount;
        return dObj;
    });

    return { dusuns: dusuns, totRw: totRw, totRt: totRt, totAll: list.length };
}
function renderRtRwTreeOnly() {
    var treeBox = document.getElementById('rtrwTreeBox');
    if (!treeBox || !window._rtrwModel) return;
    var model = window._rtrwModel;
    var q = rtrwState.query.trim().toLowerCase();

    var visibleDusuns = model.dusuns.filter(function (d) {
        if (rtrwState.dusun !== 'Semua' && d.name !== rtrwState.dusun) return false;
        if (d.name === 'Wilayah Lainnya' && d.total === 0) return false;
        return true;
    });

    var html = '';
    var matchedCount = 0;

    visibleDusuns.forEach(function (d) {
        var rwsFiltered = d.rws.map(function (rw) {
            if (!q) return rw;
            var rwHit = (d.name + ' ' + rw.rwKey + ' ' + (rw.leader ? (rw.leader.item.nama + ' ' + rw.leader.item.jabatan + ' ' + rw.leader.item.keterangan) : '')).toLowerCase().indexOf(q) !== -1;
            var rtHits = rw.rts.filter(function (rt) {
                var hay = (d.name + ' ' + rw.rwKey + ' ' + rt.rtLabel + ' ' + rt.item.nama + ' ' + rt.item.jabatan + ' ' + rt.item.wilayah + ' ' + rt.item.keterangan).toLowerCase();
                return hay.indexOf(q) !== -1;
            });
            if (rwHit) return rw;
            if (rtHits.length) return { rwKey: rw.rwKey, rwNum: rw.rwNum, leader: rw.leader, extraLeaders: rw.extraLeaders, rts: rtHits };
            return null;
        }).filter(Boolean);

        var othersFiltered = !q ? d.others : d.others.filter(function (o) {
            return (d.name + ' ' + o.item.nama + ' ' + o.item.jabatan + ' ' + o.item.wilayah + ' ' + o.item.keterangan).toLowerCase().indexOf(q) !== -1;
        });

        if (q && !rwsFiltered.length && !othersFiltered.length) return;
        matchedCount++;

        var kadusNama = findKadusForDusun(d.name);
        var subLine = kadusNama ? ('Kepala Dusun: ' + kadusNama) : 'Struktur Rukun Warga (RW) dan Rukun Tetangga (RT)';

        html += '<section class="rtrw-dusun-sec reveal in">';
        html += '<div class="rtrw-dusun-head">' +
            '<div class="rtrw-dusun-title">' +
            '<div class="rtrw-dusun-ico">🏡</div>' +
            '<div><h3>' + escHtml(d.name) + '</h3><small>' + escHtml(subLine) + '</small></div>' +
            '</div>' +
            '<div class="rtrw-dusun-badges">' +
            '<span class="apb-chip ok">' + d.rwCount + ' RW</span>' +
            '<span class="apb-chip">' + d.rtCount + ' RT</span>' +
            '</div></div>';

        if (!rwsFiltered.length && !othersFiltered.length) {
            html += '<p class="rtrw-rt-empty">Belum ada data pengurus RW/RT yang dimasukkan untuk ' + escHtml(d.name) + '.</p>';
        } else {
            html += '<div class="rtrw-rw-list">';
            rwsFiltered.forEach(function (rw) {
                var cardKey = d.name + '|' + rw.rwKey;
                var isCol = !q && !!rtrwState.collapsed[cardKey];
                var ld = rw.leader ? rw.leader.item : null;
                var ldIdx = rw.leader ? rw.leader.origIdx : -1;
                var ldFoto = ld ? (fixImgUrl(ld.foto, 300) || AVATAR_SVG) : AVATAR_SVG;
                var ldNama = ld ? (ld.nama || ('Ketua ' + rw.rwKey)) : ('Ketua ' + rw.rwKey + ' (Belum Diisi)');
                var ldRole = ld ? (ld.jabatan || ('Ketua ' + rw.rwKey)) : ('Wilayah ' + rw.rwKey);
                var ldSub = ld && ld.keterangan ? ld.keterangan : (d.name + ' • Membawahi ' + rw.rts.length + ' RT');

                html += '<div class="rtrw-rw-card' + (isCol ? ' collapsed' : '') + '" data-rw-key="' + escHtml(cardKey) + '">';
                html += '<div class="rtrw-rw-head" onclick="toggleRtRwCard(\'' + escHtml(cardKey).replace(/'/g, "\\'") + '\')">' +
                    '<div class="rtrw-rw-lead">' +
                    '<img class="rtrw-rw-avatar" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="' + escHtml(ldFoto) + '" alt="' + escHtml(ldNama) + '">' +
                    '<div class="rtrw-rw-meta">' +
                    '<div class="rtrw-rw-toptags">' +
                    '<span class="rtrw-rw-tag">' + escHtml(rw.rwKey) + '</span>' +
                    '<span class="apb-chip">' + escHtml(ldRole) + '</span>' +
                    '<span class="apb-chip ok">' + rw.rts.length + ' RT</span>' +
                    '</div>' +
                    '<h4 class="rtrw-rw-name">' + escHtml(ldNama) + '</h4>' +
                    '<span class="rtrw-rw-sub">' + escHtml(ldSub) + '</span>' +
                    '</div></div>' +
                    '<div class="rtrw-rw-acts">' +
                    (ldIdx >= 0 ? '<button type="button" class="apb-btn" style="padding:5px 10px;font-size:.74rem" onclick="event.stopPropagation();openLembagaDetail(' + ldIdx + ')">👁️ Profil</button>' : '') +
                    '<span class="rtrw-chev" aria-hidden="true">▾</span>' +
                    '</div></div>';

                html += '<div class="rtrw-rt-body">';
                if (rw.rts.length) {
                    html += '<div class="rtrw-rt-grid">' + rw.rts.map(function (rt) {
                        var it = rt.item;
                        var rtFoto = fixImgUrl(it.foto, 300) || AVATAR_SVG;
                        var rtNama = it.nama || ('Ketua ' + rt.rtLabel);
                        return '<article class="rtrw-rt-card" onclick="openLembagaDetail(' + rt.origIdx + ')" title="Klik untuk melihat detail ' + escHtml(rt.rtLabel) + '">' +
                            '<img class="rtrw-rt-avatar" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="' + escHtml(rtFoto) + '" alt="' + escHtml(rtNama) + '">' +
                            '<div class="rtrw-rt-info">' +
                            '<span class="rtrw-rt-badge">' + escHtml(rt.rtLabel) + ' • ' + escHtml(rw.rwKey) + '</span>' +
                            '<h5 class="rtrw-rt-name">' + escHtml(rtNama) + '</h5>' +
                            '<span class="rtrw-rt-note">' + escHtml(it.keterangan || it.jabatan || ('Ketua ' + rt.rtLabel)) + '</span>' +
                            '</div></article>';
                    }).join('') + '</div>';
                } else {
                    html += '<p class="rtrw-rt-empty">Belum ada data Ketua RT yang terdaftar di bawah ' + escHtml(rw.rwKey) + '.</p>';
                }
                html += '</div></div>';
            });

            if (othersFiltered.length) {
                html += '<div class="rtrw-rt-grid" style="margin-top:4px">' + othersFiltered.map(function (o) {
                    var it = o.item;
                    var f = fixImgUrl(it.foto, 300) || AVATAR_SVG;
                    return '<article class="rtrw-rt-card" onclick="openLembagaDetail(' + o.origIdx + ')">' +
                        '<img class="rtrw-rt-avatar" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="' + escHtml(f) + '" alt="' + escHtml(it.nama || '') + '">' +
                        '<div class="rtrw-rt-info">' +
                        '<span class="rtrw-rt-badge">' + escHtml(it.jabatan || 'Pengurus RT/RW') + '</span>' +
                        '<h5 class="rtrw-rt-name">' + escHtml(it.nama || it.jabatan || 'Pengurus') + '</h5>' +
                        '<span class="rtrw-rt-note">' + escHtml(it.wilayah || it.keterangan || d.name) + '</span>' +
                        '</div></article>';
                }).join('') + '</div>';
            }
            html += '</div>';
        }
        html += '</section>';
    });

    if (!matchedCount) {
        treeBox.innerHTML = '<div class="apb-empty">Tidak ada pengurus RT/RW yang cocok dengan pencarian "<strong>' + escHtml(rtrwState.query) + '</strong>".</div>';
    } else {
        treeBox.innerHTML = html;
    }
}
function renderRtRwHierarchy(grid, list) {
    var model = buildRtRwData(list);
    window._rtrwModel = model;

    var kpiHtml = '<div class="rtrw-kpi-grid">' +
        '<div class="rtrw-kpi" style="--rk-c:#1b7a46"><small>🏡 Wilayah Dusun</small><strong data-rtrw-kpi="dusun">3</strong><span>Krajan 1 • Krajan 2 • Mojoroto</span></div>' +
        '<div class="rtrw-kpi" style="--rk-c:#0ea5e9"><small>🏘️ Total Rukun Warga</small><strong data-rtrw-kpi="rw">' + model.totRw + '</strong><span>Kelompok RW aktif</span></div>' +
        '<div class="rtrw-kpi" style="--rk-c:#e59824"><small>🏠 Total Rukun Tetangga</small><strong data-rtrw-kpi="rt">' + model.totRt + '</strong><span>Unit RT di 3 dusun</span></div>' +
        '<div class="rtrw-kpi" style="--rk-c:#8b5cf6"><small>👥 Total Pengurus</small><strong data-rtrw-kpi="all">' + model.totAll + '</strong><span>Ketua RW &amp; Ketua RT</span></div>' +
        '</div>';

    var pillsHtml = '<button type="button" class="rtrw-dpill' + (rtrwState.dusun === 'Semua' ? ' active' : '') + '" onclick="setRtRwDusun(\'Semua\')">Semua Dusun <em>' + model.totAll + '</em></button>' +
        model.dusuns.filter(function (d) { return d.name !== 'Wilayah Lainnya' || d.total > 0; }).map(function (d) {
            var shortName = d.name.replace(/^Dusun\s+/i, '');
            return '<button type="button" class="rtrw-dpill' + (rtrwState.dusun === d.name ? ' active' : '') + '" onclick="setRtRwDusun(\'' + escHtml(d.name) + '\')">🏡 ' + escHtml(shortName) + ' <em>' + d.rwCount + ' RW • ' + d.rtCount + ' RT</em></button>';
        }).join('');

    var toolbarHtml = '<div class="rtrw-toolbar">' +
        '<div class="rtrw-dusun-pills">' + pillsHtml + '</div>' +
        '<div class="rtrw-search-wrap">' +
        '<input type="search" class="rtrw-search" value="' + escHtml(rtrwState.query) + '" placeholder="🔍 Cari nama, RT 01, RW 02..." oninput="onRtRwSearch(this.value)">' +
        '<button type="button" class="apb-btn" style="padding:6px 10px;font-size:.76rem" onclick="toggleAllRtRw(false)">▾ Buka Semua</button>' +
        '<button type="button" class="apb-btn" style="padding:6px 10px;font-size:.76rem" onclick="toggleAllRtRw(true)">▴ Lipat</button>' +
        '</div></div>';

    grid.innerHTML = kpiHtml + toolbarHtml + '<div id="rtrwTreeBox"></div>';
    if (typeof animateNumber === 'function') {
        animateNumber(grid.querySelector('[data-rtrw-kpi="dusun"]'), RTRW_DUSUN_LIST.length, { format: 'int', duration: 750 });
        animateNumber(grid.querySelector('[data-rtrw-kpi="rw"]'), model.totRw, { format: 'int', duration: 850 });
        animateNumber(grid.querySelector('[data-rtrw-kpi="rt"]'), model.totRt, { format: 'int', duration: 900 });
        animateNumber(grid.querySelector('[data-rtrw-kpi="all"]'), model.totAll, { format: 'int', duration: 900 });
    }
    renderRtRwTreeOnly();
}

function renderLembagaView(kat) {
    if (kat) activeLembagaKat = kat;
    var meta = LEMBAGA_META[activeLembagaKat] || { title: 'Lembaga Desa', sub: 'Lembaga Desa Tegalsari' };
    var tEl = document.getElementById('lembagaTitle');
    var sEl = document.getElementById('lembagaSub');
    if (tEl) tEl.textContent = meta.title;
    if (sEl) sEl.textContent = meta.sub;
    document.querySelectorAll('#lembagaTabs .apb-tab').forEach(function (a) {
        a.classList.toggle('active', a.dataset.lem === activeLembagaKat);
    });
    renderLembagaEconCard();
    var grid = document.getElementById('lembagaGrid');
    if (!grid) return;
    var list = (cachedLembagaRows || []).filter(function (x) {
        return String(x.kategori || '').trim().toLowerCase() === activeLembagaKat.toLowerCase();
    });
    if (activeLembagaKat === 'RT/RW') {
        renderRtRwHierarchy(grid, list);
        return;
    }
    if (!list.length) {
        grid.innerHTML = '<div class="apb-empty">Data pengurus <strong>' + escHtml(activeLembagaKat) + '</strong> belum tersedia saat ini.</div>';
        return;
    }
    var makeNode = function (x, extraCls) {
        var origIdx = cachedLembagaRows.indexOf(x);
        var fUrl = fixImgUrl(x.foto, 500) || AVATAR_SVG;
        var role = x.jabatan || x.kategori || 'Pengurus';
        var nama = x.nama || role;
        return '<article class="org-node ' + (extraCls || '') + ' reveal in" onclick="openLembagaDetail(' + origIdx + ')" title="Klik untuk melihat detail">' +
            '<span class="org-ghint" aria-hidden="true">i</span>' +
            '<div class="org-avatar-wrap"><img class="org-avatar-img" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="' + escHtml(fUrl) + '" alt="' + escHtml(nama) + '"></div>' +
            '<span class="org-nrole">' + escHtml(role) + '</span>' +
            '<h3 class="org-nname">' + escHtml(nama) + '</h3>' +
            (x.wilayah ? '<span class="org-nsub">📍 ' + escHtml(x.wilayah) + '</span>' : '') +
            '</article>';
    };
    var leaders = list.filter(function (x) {
        var j = String(x.jabatan || '');
        return /^(ketua|direktur)\b/i.test(j) && !/wakil/i.test(j);
    });
    var others = list.filter(function (x) { return leaders.indexOf(x) === -1; });
    var html = '<div class="org-tree">';
    if (leaders.length === 1 && others.length > 0) {
        html += makeNode(leaders[0], 'featured');
        html += '<div class="org-trunk"></div>';
        var wrapCls = others.length > 3 ? ' wrap-branch' : '';
        html += '<div class="org-branch' + wrapCls + '">' + others.map(function (x) {
            return '<div class="org-bitem">' + makeNode(x, '') + '</div>';
        }).join('') + '</div>';
    } else {
        var wrapAll = list.length > 3 ? ' wrap-branch' : '';
        html += '<div class="org-branch' + wrapAll + '">' + list.map(function (x) {
            return '<div class="org-bitem">' + makeNode(x, '') + '</div>';
        }).join('') + '</div>';
    }
    html += '</div>';
    grid.innerHTML = html;
}

var cachedPotensiRows = [];
var activePotensiKat = 'Semua';
function renderPotensiView(kat) {
    if (kat) activePotensiKat = kat;
    var titles = {
        'Semua': ['Potensi Desa', 'Produk lokal, wisata, dan sumber daya unggulan desa'],
        'UMKM': ['UMKM & Lapak Desa', 'Produk usaha mikro, kerajinan, dan olahan warga Desa Tegalsari'],
        'Wisata': ['Wisata Desa', 'Destinasi wisata alam, agrowisata, dan kuliner lokal desa'],
        'Pertanian': ['Pertanian Desa', 'Sektor pertanian, perkebunan, dan sumber daya pangan desa']
    };
    var pair = titles[activePotensiKat] || titles['Semua'];
    var tEl = document.getElementById('potensiTitle');
    var sEl = document.getElementById('potensiSub');
    if (tEl) tEl.textContent = pair[0];
    if (sEl) sEl.textContent = pair[1];
    document.querySelectorAll('#potensiTabs .apb-tab').forEach(function (a) {
        a.classList.toggle('active', a.dataset.pot === activePotensiKat);
    });
    var potGrid = document.getElementById('potensiGrid');
    if (!potGrid) return;
    var list = cachedPotensiRows || [];
    if (activePotensiKat !== 'Semua') {
        var rx = activePotensiKat === 'UMKM' ? /umkm|lapak|usaha|kerajinan|kuliner/i
            : (activePotensiKat === 'Wisata' ? /wisata|agro|destinasi/i : /tani|pertanian|padi|sawah|sda|ikan|ternak/i);
        var matched = list.filter(function (x) { return rx.test((x.judul || '') + ' ' + (x.deskripsi || '')); });
        if (matched.length) list = matched;
    }
    if (!list.length) {
        potGrid.innerHTML = '<div class="apb-empty" style="grid-column:1 / -1">Data potensi desa belum tersedia.</div>';
        return;
    }
    potGrid.innerHTML = list.map(function (x) {
        return '<div class="card reveal in"><span class="ico">' + escHtml(x.ikon || '🌾') + '</span><h3>' + escHtml(x.judul) + '</h3><p>' + escHtml(x.deskripsi) + '</p></div>';
    }).join('');
}


// === BAGAN STRUKTUR ORGANISASI: FOTO BULAT + GARIS CABANG ===
var orgDivFilter = 'Semua';
function setOrgDivFilter(div) {
    orgDivFilter = div || 'Semua';
    renderPerangkatGlass();
}
function glassOrgCardHtml(item, kind, origIdx, extraCls) {
    var fUrl = fixImgUrl(item.foto, 500) || AVATAR_SVG;
    var role = item.jabatan || item.posisi || item.kategori || '';
    var nama = item.nama || role;
    var sub = kind === 'bpd' && item.dusun ? '<span class="org-nsub">📍 ' + escHtml(item.dusun) + '</span>' : '';
    return '<article class="org-node ' + (extraCls || '') + ' reveal in" onclick="openOrgDetail(\'' + kind + '\',' + origIdx + ')" title="Klik untuk melihat tugas pokok &amp; profil">' +
        '<span class="org-ghint" aria-hidden="true">i</span>' +
        '<div class="org-avatar-wrap"><img class="org-avatar-img" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="' + escHtml(fUrl) + '" alt="' + escHtml(nama) + '"></div>' +
        '<span class="org-nrole">' + escHtml(role) + '</span>' +
        '<h3 class="org-nname">' + escHtml(nama) + '</h3>' +
        sub +
        '</article>';
}
function renderOrgBranchHtml(items, kind, idxOf) {
    if (!items || !items.length) return '';
    var wrapCls = items.length > 3 ? ' wrap-branch' : '';
    return '<div class="org-branch' + wrapCls + '">' + items.map(function (x) {
        return '<div class="org-bitem">' + glassOrgCardHtml(x, kind, idxOf(x), '') + '</div>';
    }).join('') + '</div>';
}
function renderPerangkatGlass() {
    var perBlock = document.getElementById('perangkatBlock');
    var list = window._perangkatItems || [];
    if (!perBlock) return;
    if (!list.length) {
        perBlock.innerHTML = '';
        return;
    }
    var byKat = function (k) { return list.filter(function (x) { return x.kategori === k; }); };
    var idxOf = function (x) { return list.indexOf(x); };
    var divs = [
        { k: 'Semua', l: 'Semua' },
        { k: 'Pimpinan', l: 'Pimpinan' },
        { k: 'Sekretariat', l: 'Sekretariat' },
        { k: 'Kasi', l: 'Kepala Seksi' },
        { k: 'Kadus', l: 'Kepala Dusun' },
        { k: 'Staf', l: 'Staf & Pendukung' }
    ];
    var tabsHtml = '<div class="org-div-tabs">' + divs.map(function (dv) {
        return '<button type="button" class="org-div-pill' + (orgDivFilter === dv.k ? ' active' : '') + '" onclick="setOrgDivFilter(\'' + dv.k + '\')">' + dv.l + '</button>';
    }).join('') + '</div>';

    var kades = byKat('Kepala Desa');
    var sekdes = byKat('Sekretaris Desa');
    var kaurs = byKat('Kaur');
    var kasis = byKat('Kasi');
    var kadus = byKat('Kadus');
    var staf = list.filter(function (x) {
        var k = String(x.kategori || '').trim();
        return k === 'Staf & Pendukung' || /^staf/i.test(k);
    });

    var h = tabsHtml + '<div class="org-tree">';
    if (orgDivFilter === 'Semua') {
        kades.forEach(function (x) { h += glassOrgCardHtml(x, 'perangkat', idxOf(x), 'featured'); });
        if (sekdes.length || kaurs.length) {
            if (kades.length) h += '<div class="org-trunk"></div>';
            h += '<span class="org-sec-pill">Sekretariat Desa</span>';
            if (sekdes.length) {
                h += '<div class="org-trunk short"></div>';
                sekdes.forEach(function (x) { h += glassOrgCardHtml(x, 'perangkat', idxOf(x), 'sub-lead'); });
            }
            if (kaurs.length) {
                h += '<div class="org-trunk short"></div>';
                h += renderOrgBranchHtml(kaurs, 'perangkat', idxOf);
            }
        }
        if (kasis.length) {
            h += '<div class="org-trunk"></div>';
            h += '<span class="org-sec-pill">Pelaksana Teknis (Kepala Seksi)</span>';
            h += '<div class="org-trunk short"></div>';
            h += renderOrgBranchHtml(kasis, 'perangkat', idxOf);
        }
        if (kadus.length) {
            h += '<div class="org-trunk"></div>';
            h += '<span class="org-sec-pill">Pelaksana Kewilayahan (' + kadus.length + ' Dusun)</span>';
            h += '<div class="org-trunk short"></div>';
            h += renderOrgBranchHtml(kadus, 'perangkat', idxOf);
        }
        if (staf.length) {
            h += '<div class="org-trunk"></div>';
            h += '<span class="org-sec-pill">Unsur Staf &amp; Tenaga Pendukung Kantor</span>';
            h += '<div class="org-trunk short"></div>';
            h += renderOrgBranchHtml(staf, 'perangkat', idxOf);
        }
    } else if (orgDivFilter === 'Pimpinan') {
        kades.forEach(function (x) { h += glassOrgCardHtml(x, 'perangkat', idxOf(x), 'featured'); });
        if (sekdes.length) {
            if (kades.length) h += '<div class="org-trunk"></div>';
            h += renderOrgBranchHtml(sekdes, 'perangkat', idxOf);
        }
    } else if (orgDivFilter === 'Sekretariat') {
        sekdes.forEach(function (x) { h += glassOrgCardHtml(x, 'perangkat', idxOf(x), 'featured'); });
        if (kaurs.length) {
            if (sekdes.length) h += '<div class="org-trunk"></div>';
            h += renderOrgBranchHtml(kaurs, 'perangkat', idxOf);
        }
    } else if (orgDivFilter === 'Kasi') {
        h += '<span class="org-sec-pill">Pelaksana Teknis (Kepala Seksi)</span><div class="org-trunk short"></div>';
        h += renderOrgBranchHtml(kasis, 'perangkat', idxOf);
    } else if (orgDivFilter === 'Kadus') {
        h += '<span class="org-sec-pill">Pelaksana Kewilayahan (' + kadus.length + ' Dusun)</span><div class="org-trunk short"></div>';
        h += renderOrgBranchHtml(kadus, 'perangkat', idxOf);
    } else if (orgDivFilter === 'Staf') {
        h += '<span class="org-sec-pill">Unsur Staf &amp; Tenaga Pendukung Kantor</span><div class="org-trunk short"></div>';
        h += staf.length
            ? renderOrgBranchHtml(staf, 'perangkat', idxOf)
            : '<div class="apb-empty">Belum ada data Staf &amp; Tenaga Pendukung Kantor yang ditambahkan.</div>';
    }
    h += '</div>';
    perBlock.innerHTML = h;
}
function renderBpdGlass() {
    var bpdBlock = document.getElementById('bpdBlock');
    var list = window._bpdItems || [];
    if (!bpdBlock) return;
    if (!list.length) {
        bpdBlock.innerHTML = '';
        return;
    }
    var idxOf = function (x) { return list.indexOf(x); };
    var ketua = list.filter(function (x) { return x.posisi === 'Ketua'; });
    var pim2 = list.filter(function (x) { return x.posisi === 'Wakil Ketua' || x.posisi === 'Sekretaris'; });
    var angg = list.filter(function (x) { return x.posisi === 'Anggota'; });
    var bh = '<div class="org-tree">';
    ketua.forEach(function (x) { bh += glassOrgCardHtml(x, 'bpd', idxOf(x), 'featured'); });
    if (pim2.length) {
        if (ketua.length) bh += '<div class="org-trunk"></div>';
        bh += renderOrgBranchHtml(pim2, 'bpd', idxOf);
    }
    if (angg.length) {
        bh += '<div class="org-trunk"></div>';
        bh += '<span class="org-sec-pill">Anggota BPD (' + angg.length + ' Orang)</span>';
        bh += '<div class="org-trunk short"></div>';
        bh += renderOrgBranchHtml(angg, 'bpd', idxOf);
    }
    bh += '</div>';
    bpdBlock.innerHTML = bh;
}
function openOrgDetail(kind, idx) {
    var list = kind === 'bpd' ? (window._bpdItems || []) : (window._perangkatItems || []);
    var item = list[idx];
    if (!item) return;
    var modal = document.getElementById('newsModal');
    var imgEl = document.getElementById('newsModalImg');
    var dateEl = document.getElementById('newsModalDate');
    var titleEl = document.getElementById('newsModalTitle');
    var bodyEl = document.getElementById('newsModalBody');
    var prevBtn = document.getElementById('newsPrevBtn');
    var nextBtn = document.getElementById('newsNextBtn');

    var role = item.jabatan || item.posisi || item.kategori || 'Perangkat Desa';
    if (dateEl) dateEl.textContent = (kind === 'bpd' ? '👥 BPD • ' : '👔 Pemerintah Desa • ') + role;
    if (titleEl) titleEl.textContent = item.nama || role;
    var fUrl = fixImgUrl(item.foto, 800);
    if (imgEl) {
        imgEl.style.objectFit = 'cover';
        imgEl.style.maxHeight = '';
        if (fUrl) {
            imgEl.src = fUrl;
            imgEl.alt = item.nama || role;
            imgEl.style.display = 'block';
            imgEl.style.objectFit = 'contain';
            imgEl.style.maxHeight = '340px';
        } else {
            imgEl.style.display = 'none';
            imgEl.src = '';
        }
    }
    if (bodyEl) {
        var detailTxt = kind === 'bpd' ? (item.keterangan || '') : (item.tugas || '');
        var metaHtml = '<div class="ag-meta" style="margin-bottom:14px">' +
            '<div><span>🏅</span><span><strong>Jabatan:</strong> ' + escHtml(role) + '</span></div>' +
            (item.kategori ? '<div><span>🏛️</span><span><strong>Bidang / Unsur:</strong> ' + escHtml(item.kategori) + '</span></div>' : '') +
            (item.dusun ? '<div><span>📍</span><span><strong>Wilayah Keterwakilan:</strong> ' + escHtml(item.dusun) + '</span></div>' : '') +
            '</div>';
        bodyEl.innerHTML = metaHtml +
            '<p style="margin:0;line-height:1.65">' + escHtml(detailTxt || 'Melaksanakan tugas pelayanan dan pemerintahan Desa Tegalsari sesuai bidang jabatan.') + '</p>';
    }
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';
    if (modal) {
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
}


(function hydratePemerintahanModule() {
    var d = window._siteData;
    if (d) {
        window._perangkatItems = Array.isArray(d.perangkat) ? d.perangkat : [];
        window._bpdItems = Array.isArray(d.bpd) ? d.bpd : [];
        renderPerangkatGlass();
        renderBpdGlass();
        if (Array.isArray(d.lembaga)) cachedLembagaRows = d.lembaga;
        if (Array.isArray(d.potensi)) cachedPotensiRows = d.potensi;
    }
    renderLembagaView(window._pendingLembagaKat || activeLembagaKat || "RT/RW");
    renderPotensiView(window._pendingPotensiKat || activePotensiKat || "Semua");
})();
