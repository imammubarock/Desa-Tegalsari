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
        bodyEl.innerHTML = metaHtml +
            '<p style="margin:0;line-height:1.65">' + escHtml(item.keterangan || 'Pengurus resmi ' + (item.kategori || 'Lembaga Desa') + ' Desa Tegalsari.') + '</p>';
    }
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';
    if (modal) {
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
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
        { k: 'Kadus', l: 'Kepala Dusun' }
    ];
    var tabsHtml = '<div class="org-div-tabs">' + divs.map(function (dv) {
        return '<button type="button" class="org-div-pill' + (orgDivFilter === dv.k ? ' active' : '') + '" onclick="setOrgDivFilter(\'' + dv.k + '\')">' + dv.l + '</button>';
    }).join('') + '</div>';

    var kades = byKat('Kepala Desa');
    var sekdes = byKat('Sekretaris Desa');
    var kaurs = byKat('Kaur');
    var kasis = byKat('Kasi');
    var kadus = byKat('Kadus');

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
