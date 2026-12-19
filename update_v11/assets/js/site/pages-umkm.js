/**
 * Modul Toko Online UMKM & Lapak Desa ala Shopee (Lazy-Loaded)
 */
// === UMKM & LAPAK DESA (ONLINE SHOP ALA SHOPEE) ===
var DEFAULT_UMKM_SEED = [
    { id: 'umkm-1', nama: 'Beras Organik Pandan Wangi Tegalsari 5 Kg', kategori: 'Hasil Tani', harga: 72000, harga_coret: 85000, satuan: 'Sak 5 Kg', toko: 'Gapoktan Tani Makmur', dusun: 'Dusun Mojoroto', wa: '6281234567890', rating: '4.9', terjual: '240', stok: '45', badge: 'BUMDes', deskripsi: 'Beras organik asli panen petani Desa Tegalsari, pulen, wangi alami tanpa pemutih dan pengawet. Siap antar area desa.', foto: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80' },
    { id: 'umkm-2', nama: 'Keripik Pisang Cokelat Lumer Khas Banyuwangi 250g', kategori: 'Kuliner', harga: 18000, harga_coret: 22000, satuan: 'Pouch 250g', toko: 'Dapur Bu Sari', dusun: 'Dusun Krajan 1', wa: '6281234567890', rating: '4.9', terjual: '410', stok: '80', badge: 'Star+', deskripsi: 'Keripik pisang kepok pilihan dibalut cokelat premium lumer, renyah tidak keras, halal dan cocok untuk oleh-oleh.', foto: 'https://images.unsplash.com/photo-1621939514649-280e2ee25f60?auto=format&fit=crop&w=600&q=80' },
    { id: 'umkm-3', nama: 'Kopi Robusta Sangrai Asli Banyuwangi 200g', kategori: 'Minuman', harga: 28000, harga_coret: 35000, satuan: 'Pack 200g', toko: 'Kopi Rakyat Tegalsari', dusun: 'Dusun Krajan 2', wa: '6281234567890', rating: '5.0', terjual: '185', stok: '36', badge: 'Laris', deskripsi: 'Biji kopi robusta petik merah disangrai medium-dark secara higienis. Aroma kuat dan nikmat diseduh tubruk atau V60.', foto: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=600&q=80' },
    { id: 'umkm-4', nama: 'Tas Anyaman Bambu & Rotan Handmade Estetik', kategori: 'Kerajinan', harga: 65000, harga_coret: 80000, satuan: 'Pcs', toko: 'Kriya Ibu PKK Tegalsari', dusun: 'Dusun Krajan 1', wa: '6281234567890', rating: '4.8', terjual: '92', stok: '18', badge: 'Star+', deskripsi: 'Tas anyaman tangan karya pengrajin lokal Desa Tegalsari. Kuat, rapi, berlapis furing dan cocok untuk hampers maupun harian.', foto: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=600&q=80' },
    { id: 'umkm-5', nama: 'Sambal Tempong & Pecel Mbak Yanti (Botol 200ml)', kategori: 'Kuliner', harga: 20000, harga_coret: 25000, satuan: 'Botol', toko: 'Warung Mbak Yanti', dusun: 'Dusun Mojoroto', wa: '6281234567890', rating: '4.9', terjual: '320', stok: '60', badge: 'Laris', deskripsi: 'Sambal tempong segar khas Banyuwangi pedas mantap dengan ranti dan jeruk sambal asli. Kemasan segel rapat tahan 2 minggu.', foto: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?auto=format&fit=crop&w=600&q=80' },
    { id: 'umkm-6', nama: 'Madu Murni Hutan & Jamu Kunyit Asam 500ml', kategori: 'Minuman', harga: 55000, harga_coret: 68000, satuan: 'Botol 500ml', toko: 'Herbal Sehat Desa', dusun: 'Dusun Krajan 2', wa: '6281234567890', rating: '4.9', terjual: '148', stok: '25', badge: 'Halal', deskripsi: 'Madu murni pilihan dipadu racikan herbal tradisional alami untuk menjaga daya tahan tubuh keluarga setiap hari.', foto: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=600&q=80' },
    { id: 'umkm-7', nama: 'Kain Batik Gajah Oling Cap Asli Tegalsari (2 Meter)', kategori: 'Fashion', harga: 135000, harga_coret: 165000, satuan: 'Potong 2m', toko: 'Sanggar Batik Sekar', dusun: 'Dusun Krajan 1', wa: '6281234567890', rating: '5.0', terjual: '64', stok: '14', badge: 'Star+', deskripsi: 'Kain katun primisima halus motif Gajah Oling khas Banyuwangi, pewarnaan awet tidak mudah luntur, nyaman dipakai.', foto: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=600&q=80' },
    { id: 'umkm-8', nama: 'Bibit Durian Musang King & Alpukat Aligator Unggul', kategori: 'Tanaman', harga: 45000, harga_coret: 55000, satuan: 'Polybag', toko: 'Kebun Bibit Pak Slamet', dusun: 'Dusun Mojoroto', wa: '6281234567890', rating: '4.8', terjual: '115', stok: '90', badge: 'Baru', deskripsi: 'Bibit okulasi sehat tinggi 60–80cm siap tanam, perakaran kuat, cepat berbuah dan bergaransi hidup untuk warga sekitar.', foto: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=600&q=80' }
];
var UMKM_CATS = [
    { k: 'Semua', l: 'Semua', ico: '🛒' },
    { k: 'Kuliner', l: 'Kuliner', ico: '🍱' },
    { k: 'Hasil Tani', l: 'Hasil Tani', ico: '🌾' },
    { k: 'Minuman', l: 'Minuman', ico: '🥤' },
    { k: 'Kerajinan', l: 'Kerajinan', ico: '🧶' },
    { k: 'Fashion', l: 'Fashion', ico: '👗' },
    { k: 'Tanaman', l: 'Tanaman', ico: '🪴' },
    { k: 'Jasa', l: 'Jasa & Lainnya', ico: '🔧' }
];
var UMKM_CART_KEY = 'desa_umkm_cart_v1';
var cachedUmkmRows = DEFAULT_UMKM_SEED.slice();
var umkmState = { cat: 'Semua', sort: 'terkait', store: '', detailQty: 1, detailId: '' };
var umkmCart = [];
var _umkmCartGroups = [];
try { umkmCart = JSON.parse(localStorage.getItem(UMKM_CART_KEY) || '[]') || []; } catch (e) { umkmCart = []; }

function saveUmkmCart() {
    try { localStorage.setItem(UMKM_CART_KEY, JSON.stringify(umkmCart)); } catch (e) { }
    updateUmkmCartBadge();
}
function updateUmkmCartBadge() {
    var totalQty = umkmCart.reduce(function (s, it) { return s + (Number(it.qty) || 0); }, 0);
    var b = document.getElementById('shpCartBadge');
    if (b) b.textContent = String(totalQty);
}
function showShpToast(msg) {
    var el = document.getElementById('shpToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window._shpToastTimer);
    window._shpToastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
}
function normWaNumber(raw) {
    var d = String(raw || '').replace(/[^\d]/g, '');
    if (!d) {
        var fallback = (cachedSiteSettings && cachedSiteSettings.telepon) ? String(cachedSiteSettings.telepon).replace(/[^\d]/g, '') : '';
        d = fallback;
    }
    if (d.indexOf('0') === 0) d = '62' + d.slice(1);
    return d;
}
function calcUmkmDisc(harga, coret) {
    var h = parseRp(harga), c = parseRp(coret);
    if (c > h && h > 0) return Math.round(((c - h) / c) * 100);
    return 0;
}
function setUmkmCat(cat) {
    umkmState.cat = cat || 'Semua';
    renderUmkmShop();
}
function setUmkmSort(s) {
    umkmState.sort = s || 'terkait';
    document.querySelectorAll('.shp-sbtn').forEach(function (b) {
        b.classList.toggle('active', b.dataset.sort === umkmState.sort);
    });
    var ps = document.getElementById('shpPriceSort');
    if (ps) {
        if (umkmState.sort === 'termurah' || umkmState.sort === 'termahal') ps.value = umkmState.sort;
        else ps.value = 'terkait';
    }
    renderUmkmShop();
}
function isUmkmOutOfStock(p) {
    if (!p) return false;
    var raw = String(p.stok === undefined || p.stok === null ? '' : p.stok).trim();
    if (!raw) return false;
    var num = Number(raw.replace(/[^\d]/g, ''));
    return !isNaN(num) && num <= 0;
}
function buildUmkmShareUrl(params) {
    var base = (window.location.origin && window.location.origin !== 'null')
        ? (window.location.origin + window.location.pathname)
        : 'https://tegalsari.id/';
    var qs = [];
    if (params && params.produk) qs.push('produk=' + encodeURIComponent(params.produk));
    if (params && params.toko) qs.push('toko=' + encodeURIComponent(params.toko));
    return base + '#umkm' + (qs.length ? ('?' + qs.join('&')) : '');
}
function copyUmkmLink(url, successMsg) {
    var done = function () { showShpToast(successMsg || '🔗 Tautan berhasil disalin!'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () {
            try {
                var ta = document.createElement('textarea');
                ta.value = url;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                done();
            } catch (e) { prompt('Salin tautan berikut:', url); }
        });
    } else {
        try {
            var ta2 = document.createElement('textarea');
            ta2.value = url;
            document.body.appendChild(ta2);
            ta2.select();
            document.execCommand('copy');
            document.body.removeChild(ta2);
            done();
        } catch (e2) { prompt('Salin tautan berikut:', url); }
    }
}
function copyUmkmProductLink(id) {
    var p = findUmkmById(id);
    if (!p) return;
    copyUmkmLink(buildUmkmShareUrl({ produk: p.id }), '🔗 Tautan produk "' + p.nama + '" disalin!');
}
function shareUmkmProductWa(id) {
    var p = findUmkmById(id);
    if (!p) return;
    var link = buildUmkmShareUrl({ produk: p.id });
    var h = parseRp(p.harga);
    var txt = '🛍️ *' + p.nama + '*\n' +
        '💰 Harga: *' + fmtRp(h) + '*' + (p.satuan ? ' / ' + p.satuan : '') + '\n' +
        '🏪 Toko: ' + (p.toko || 'Lapak Desa Tegalsari') + ' (' + (p.dusun || 'Desa Tegalsari') + ')\n\n' +
        'Lihat detail & pesan langsung via WhatsApp:\n' + link;
    window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
}
function shareUmkmStoreWa(storeName) {
    var st = String(storeName || umkmState.store || '').trim();
    if (!st) return;
    var link = buildUmkmShareUrl({ toko: st });
    var txt = '🏪 *Etalase UMKM Desa Tegalsari — ' + st + '*\n' +
        'Yuk lihat & pesan produk asli warga Desa Tegalsari langsung via WhatsApp:\n' + link;
    window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
}
function copyUmkmStoreLink() {
    if (!umkmState.store) return;
    copyUmkmLink(buildUmkmShareUrl({ toko: umkmState.store }), '🔗 Tautan toko "' + umkmState.store + '" disalin!');
}
function visitUmkmStore(storeName, skipScroll) {
    var st = String(storeName || '').trim();
    if (!st) return;
    umkmState.store = st;
    umkmState.cat = 'Semua';
    closeUmkmModal();
    renderUmkmShop();
    if (!skipScroll) {
        var b = document.getElementById('shpStoreBanner');
        if (b) b.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}
function visitUmkmStoreByProdId(id) {
    var p = findUmkmById(id);
    if (p && p.toko) visitUmkmStore(p.toko);
}
function clearUmkmStoreFilter() {
    umkmState.store = '';
    renderUmkmShop();
}
function renderUmkmStoreBanner(allList) {
    var box = document.getElementById('shpStoreBanner');
    if (!box) return;
    if (!umkmState.store) {
        box.classList.add('hidden');
        box.innerHTML = '';
        return;
    }
    var stLow = umkmState.store.toLowerCase();
    var items = (allList || []).filter(function (p) {
        return String(p.toko || '').trim().toLowerCase() === stLow;
    });
    var sample = items[0] || {};
    var readyCnt = items.filter(function (p) { return !isUmkmOutOfStock(p); }).length;
    var waNum = normWaNumber(sample.wa);
    var chatUrl = waNum
        ? ('https://wa.me/' + waNum + '?text=' + encodeURIComponent('Halo *' + umkmState.store + '*, saya melihat etalase toko Anda di Lapak Desa Tegalsari.'))
        : '';

    box.innerHTML =
        '<div class="shp-sb-left">' +
            '<span class="shp-sb-ico">🏪</span>' +
            '<div style="min-width:0">' +
                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                    '<strong>' + escHtml(sample.toko || umkmState.store) + '</strong>' +
                    '<span class="shp-sb-badge">✓ Lapak Warga Desa Tegalsari</span>' +
                '</div>' +
                '<small>📍 ' + escHtml(sample.dusun || 'Desa Tegalsari') + ' • 🛍️ ' + items.length + ' Produk (' + readyCnt + ' Ready)</small>' +
            '</div>' +
        '</div>' +
        '<div class="shp-sb-acts">' +
            (chatUrl ? '<a class="shp-sb-btn primary" href="' + escHtml(chatUrl) + '" target="_blank" rel="noopener">💬 Chat WA Toko</a>' : '') +
            '<button type="button" class="shp-sb-btn" onclick="shareUmkmStoreWa()">📤 Bagikan Toko</button>' +
            '<button type="button" class="shp-sb-btn" onclick="copyUmkmStoreLink()">🔗 Salin Link</button>' +
            '<button type="button" class="shp-sb-btn" onclick="clearUmkmStoreFilter()">← Semua Lapak</button>' +
        '</div>';
    box.classList.remove('hidden');
}
function applyUmkmDeepLink() {
    var params = window._hashParams || {};
    if (window._umkmDeepHandled) return;
    if (params.toko) {
        window._umkmDeepHandled = true;
        visitUmkmStore(params.toko, false);
        return;
    }
    if (params.produk) {
        var found = findUmkmById(params.produk);
        if (found) {
            window._umkmDeepHandled = true;
            openUmkmModal(found.id);
        }
    }
}
function quickSearchUmkm(term) {
    var inp = document.getElementById('shpSearch');
    if (inp) inp.value = term;
    umkmState.cat = 'Semua';
    if (!term) umkmState.store = '';
    renderUmkmShop();
}
function clearUmkmSearch() {
    var inp = document.getElementById('shpSearch');
    if (inp) {
        inp.value = '';
        inp.focus();
    }
    renderUmkmShop();
}
function renderUmkmShop() {
    var list = (cachedUmkmRows && cachedUmkmRows.length) ? cachedUmkmRows : DEFAULT_UMKM_SEED;

    // 1. Kategori Strip
    var catBox = document.getElementById('shpCats');
    if (catBox) {
        catBox.innerHTML = UMKM_CATS.map(function (c) {
            return '<button type="button" class="shp-cat-btn' + (umkmState.cat === c.k ? ' active' : '') + '" onclick="setUmkmCat(\'' + escHtml(c.k) + '\')">' +
                '<span class="c-ico">' + c.ico + '</span><span>' + escHtml(c.l) + '</span></button>';
        }).join('');
    }

    // 2. Filter Dusun dropdown
    var dusSel = document.getElementById('shpDusunFilter');
    if (dusSel) {
        var prevDus = dusSel.value || 'Semua';
        var dusList = [];
        list.forEach(function (p) {
            var d = String(p.dusun || '').trim();
            if (d && dusList.indexOf(d) === -1) dusList.push(d);
        });
        dusSel.innerHTML = '<option value="Semua">📍 Semua Dusun</option>' +
            dusList.map(function (d) { return '<option value="' + escHtml(d) + '">' + escHtml(d) + '</option>'; }).join('');
        dusSel.value = dusList.indexOf(prevDus) !== -1 ? prevDus : 'Semua';
    }

    // 3. Promo / Flash Section (produk yang punya diskon)
    var flashSec = document.getElementById('shpFlashSection');
    var flashRow = document.getElementById('shpFlashRow');
    var promos = list.filter(function (p) { return calcUmkmDisc(p.harga, p.harga_coret) > 0; }).slice(0, 5);
    if (flashSec && flashRow) {
        if (promos.length) {
            flashSec.style.display = '';
            flashRow.innerHTML = promos.map(function (p) {
                var disc = calcUmkmDisc(p.harga, p.harga_coret);
                var img = fixImgUrl(p.foto, 500) || AVATAR_SVG;
                var sold = Number(String(p.terjual || '0').replace(/[^\d]/g, '')) || 0;
                var barPct = Math.min(95, Math.max(25, Math.round((sold / 450) * 100)));
                return '<div class="shp-flash-item" onclick="openUmkmModal(\'' + escHtml(p.id) + '\')">' +
                    '<div class="shp-flash-img"><img loading="lazy" referrerpolicy="no-referrer" src="' + escHtml(img) + '" alt="' + escHtml(p.nama) + '">' +
                    '<span class="shp-disc">-' + disc + '%<small>OFF</small></span></div>' +
                    '<div class="shp-flash-body"><div class="shp-flash-price">' + fmtRp(parseRp(p.harga)) + '</div>' +
                    '<div class="shp-flash-bar"><i style="width:' + barPct + '%"></i><span>' + (sold > 150 ? '🔥 TERLARIS' : 'PROMO DESA') + '</span></div></div></div>';
            }).join('');
        } else {
            flashSec.style.display = 'none';
        }
    }

    // 3b. Banner Etalase per Toko (jika sedang mengunjungi toko tertentu)
    renderUmkmStoreBanner(list);

    // 4. Filter & Sort Produk Utama
    var qEl = document.getElementById('shpSearch');
    var q = (qEl ? qEl.value : '').trim().toLowerCase();
    var clrBtn = document.getElementById('shpSearchClear');
    if (clrBtn) clrBtn.classList.toggle('hidden', !q);
    var dusVal = dusSel ? dusSel.value : 'Semua';
    var filtered = list.filter(function (p) {
        if (umkmState.store) {
            if (String(p.toko || '').trim().toLowerCase() !== umkmState.store.toLowerCase()) return false;
        }
        if (umkmState.cat !== 'Semua') {
            var pk = String(p.kategori || '').trim().toLowerCase();
            if (pk.indexOf(umkmState.cat.toLowerCase()) === -1) return false;
        }
        if (dusVal !== 'Semua' && String(p.dusun || '').trim() !== dusVal) return false;
        if (q) {
            var hay = ((p.nama || '') + ' ' + (p.toko || '') + ' ' + (p.kategori || '') + ' ' + (p.dusun || '') + ' ' + (p.deskripsi || '')).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
        }
        return true;
    });

    if (umkmState.sort === 'termurah') {
        filtered.sort(function (a, b) { return parseRp(a.harga) - parseRp(b.harga); });
    } else if (umkmState.sort === 'termahal') {
        filtered.sort(function (a, b) { return parseRp(b.harga) - parseRp(a.harga); });
    } else if (umkmState.sort === 'terlaris') {
        filtered.sort(function (a, b) {
            var sa = Number(String(a.terjual || '0').replace(/[^\d]/g, '')) || 0;
            var sb = Number(String(b.terjual || '0').replace(/[^\d]/g, '')) || 0;
            return sb - sa;
        });
    } else if (umkmState.sort === 'terbaru') {
        filtered = filtered.slice().reverse();
    }

    var cntEl = document.getElementById('shpCountLabel');
    if (cntEl) cntEl.textContent = filtered.length + ' Produk';
    var infoEl = document.getElementById('shpLiveInfo');
    if (infoEl) {
        var tokoMap = {};
        list.forEach(function (p) { if (p.toko) tokoMap[p.toko] = true; });
        infoEl.textContent = list.length + ' Produk • ' + Object.keys(tokoMap).length + ' Lapak UMKM';
    }

    var grid = document.getElementById('shpGrid');
    if (!grid) return;
    if (!filtered.length) {
        grid.innerHTML = '<div class="apb-empty" style="grid-column:1 / -1">Produk UMKM tidak ditemukan untuk pencarian/filter ini. <button type="button" class="shp-sbtn active" style="margin-left:8px" onclick="quickSearchUmkm(\'\')">Reset Filter</button></div>';
        return;
    }

    grid.innerHTML = filtered.map(function (p) {
        var h = parseRp(p.harga), c = parseRp(p.harga_coret);
        var disc = calcUmkmDisc(h, c);
        var img = fixImgUrl(p.foto, 500) || AVATAR_SVG;
        var bdg = String(p.badge || '').trim();
        var bdgCls = /bumdes/i.test(bdg) ? ' bumdes' : (/halal/i.test(bdg) ? ' halal' : (/baru/i.test(bdg) ? ' baru' : ''));
        var rating = String(p.rating || '4.9').trim();
        var terjual = String(p.terjual || '0').trim();
        var oos = isUmkmOutOfStock(p);
        var storeLinkHtml = p.toko
            ? ' • <button type="button" class="shp-loc-store" onclick="event.stopPropagation();visitUmkmStoreByProdId(\'' + escHtml(p.id) + '\')" title="Kunjungi etalase ' + escHtml(p.toko) + '">' + escHtml(p.toko) + '</button>'
            : '';
        return '<article class="shp-card' + (oos ? ' out-of-stock' : '') + '" onclick="openUmkmModal(\'' + escHtml(p.id) + '\')">' +
            '<div class="shp-thumb">' +
            '<img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="' + escHtml(img) + '" alt="' + escHtml(p.nama) + '">' +
            (bdg && !oos ? '<span class="shp-badge' + bdgCls + '">' + escHtml(bdg) + '</span>' : '') +
            (disc > 0 && !oos ? '<span class="shp-disc">-' + disc + '%<small>OFF</small></span>' : '') +
            (oos ? '<div class="shp-oos-overlay"><span>STOK HABIS</span></div>' : '') +
            '</div>' +
            '<div class="shp-body">' +
            '<div class="shp-title">' + escHtml(p.nama) + '</div>' +
            '<div class="shp-tags">' + (oos ? '<span class="shp-tag oos">Stok Habis</span>' : '<span class="shp-tag cod">COD Desa</span>') + (p.satuan ? '<span class="shp-tag">' + escHtml(p.satuan) + '</span>' : '') + '</div>' +
            '<div class="shp-price-row"><span class="shp-price">' + fmtRp(h) + '</span>' + (c > h ? '<span class="shp-old">' + fmtRp(c) + '</span>' : '') + '</div>' +
            '<div class="shp-meta"><span class="shp-star">★ ' + escHtml(rating) + '</span><span>' + escHtml(terjual) + '+ terjual</span></div>' +
            '<div class="shp-loc">📍 ' + escHtml(p.dusun || 'Desa Tegalsari') + storeLinkHtml + '</div>' +
            (oos
                ? '<button type="button" class="shp-quick-add disabled" disabled onclick="event.stopPropagation()">⛔ Stok Habis</button>'
                : '<button type="button" class="shp-quick-add" onclick="event.stopPropagation();addToUmkmCart(\'' + escHtml(p.id) + '\',1)">+ Keranjang</button>') +
            '</div></article>';
    }).join('');
    updateUmkmCartBadge();
    applyUmkmDeepLink();
}

function findUmkmById(id) {
    var list = (cachedUmkmRows && cachedUmkmRows.length) ? cachedUmkmRows : DEFAULT_UMKM_SEED;
    return list.find(function (x) { return String(x.id) === String(id); }) || null;
}
function openUmkmModal(id) {
    var p = findUmkmById(id);
    if (!p) return;
    umkmState.detailId = String(p.id);
    umkmState.detailQty = 1;
    var h = parseRp(p.harga), c = parseRp(p.harga_coret), disc = calcUmkmDisc(h, c);
    var img = fixImgUrl(p.foto, 800) || AVATAR_SVG;
    var oos = isUmkmOutOfStock(p);
    var catEl = document.getElementById('shpDetCat');
    if (catEl) catEl.textContent = '🛍️ ' + (p.kategori || 'UMKM Desa') + (p.badge ? ' • ' + p.badge : '');
    var body = document.getElementById('shpDetBody');
    if (body) {
        var askWaNum = normWaNumber(p.wa);
        var askWaUrl = askWaNum
            ? ('https://wa.me/' + askWaNum + '?text=' + encodeURIComponent('Halo *' + (p.toko || 'Lapak Desa') + '*, apakah produk *' + p.nama + '* akan segera ready kembali?'))
            : '';
        body.innerHTML =
            '<div class="shp-modal-grid">' +
            '<div style="position:relative">' +
                '<img class="shp-modal-img" referrerpolicy="no-referrer" src="' + escHtml(img) + '" alt="' + escHtml(p.nama) + '">' +
                (oos ? '<div class="shp-oos-overlay" style="border-radius:12px"><span>STOK HABIS</span></div>' : '') +
            '</div>' +
            '<div>' +
            '<h2 id="shpDetTitle" style="margin:0 0 8px;font-size:1.22rem;line-height:1.3">' + escHtml(p.nama) + '</h2>' +
            '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:.82rem;color:var(--muted)">' +
            '<span style="color:#f59e0b;font-weight:800">★ ' + escHtml(p.rating || '4.9') + '</span>' +
            '<span>• ' + escHtml(p.terjual || '0') + '+ Terjual</span>' +
            (oos
                ? '<span style="color:#dc2626;font-weight:800">• ⛔ Stok Habis</span>'
                : '<span>• Stok: <strong>' + escHtml(p.stok || 'Tersedia') + '</strong></span>') +
            '</div>' +
            '<div class="shp-detail-pricebox">' +
            '<span class="shp-detail-price">' + fmtRp(h) + '</span>' +
            (c > h ? '<span class="shp-old" style="font-size:.92rem">' + fmtRp(c) + '</span>' : '') +
            (disc > 0 ? '<span class="shp-detail-disc">' + disc + '% OFF</span>' : '') +
            (p.satuan ? '<span style="font-size:.78rem;color:var(--muted);font-weight:700">/ ' + escHtml(p.satuan) + '</span>' : '') +
            '</div>' +
            '<div class="shp-det-store-card">' +
            '<span style="font-size:1.35rem">🏪</span>' +
            '<div style="font-size:.82rem;flex:1;min-width:0"><strong style="display:block">' + escHtml(p.toko || 'Lapak Warga Tegalsari') + '</strong><span style="color:var(--muted)">📍 ' + escHtml(p.dusun || 'Desa Tegalsari') + ' • Siap COD / Antar</span></div>' +
            (p.toko ? '<button type="button" class="shp-visit-btn" onclick="visitUmkmStoreByProdId(\'' + escHtml(p.id) + '\')">Kunjungi Toko →</button>' : '') +
            '</div>' +
            '<p style="margin:0 0 14px;font-size:.88rem;line-height:1.6;color:var(--ink)">' + escHtml(p.deskripsi || 'Produk unggulan asli warga Desa Tegalsari.') + '</p>' +
            (oos
                ? '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
                    '<button type="button" class="shp-btn-cart" disabled style="opacity:.55;cursor:not-allowed">⛔ Stok Sedang Habis</button>' +
                    (askWaUrl ? '<a class="shp-btn-buy" style="text-decoration:none;text-align:center" href="' + escHtml(askWaUrl) + '" target="_blank" rel="noopener">💬 Tanya Penjual via WA</a>' : '') +
                  '</div>'
                : '<div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">' +
                    '<span style="font-size:.84rem;font-weight:700;color:var(--muted)">Jumlah:</span>' +
                    '<div class="shp-qty"><button type="button" onclick="stepUmkmDetailQty(-1)">−</button><span id="shpDetQty">1</span><button type="button" onclick="stepUmkmDetailQty(1)">+</button></div>' +
                  '</div>' +
                  '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
                    '<button type="button" class="shp-btn-cart" onclick="addToUmkmCart(\'' + escHtml(p.id) + '\',umkmState.detailQty);closeUmkmModal()">🛒 Masukkan Keranjang</button>' +
                    '<button type="button" class="shp-btn-buy" onclick="buyNowUmkmWa(\'' + escHtml(p.id) + '\',umkmState.detailQty)">💬 Beli via WhatsApp</button>' +
                  '</div>') +
            '<div class="shp-share-row">' +
            '<button type="button" class="shp-share-btn" onclick="shareUmkmProductWa(\'' + escHtml(p.id) + '\')">📤 Bagikan ke WA</button>' +
            '<button type="button" class="shp-share-btn" onclick="copyUmkmProductLink(\'' + escHtml(p.id) + '\')">🔗 Salin Link Produk</button>' +
            '</div>' +
            '</div></div>';
    }
    var m = document.getElementById('shpProductModal');
    if (m) { m.classList.add('open'); document.body.style.overflow = 'hidden'; }
}
function stepUmkmDetailQty(delta) {
    umkmState.detailQty = Math.max(1, Math.min(99, (umkmState.detailQty || 1) + delta));
    var el = document.getElementById('shpDetQty');
    if (el) el.textContent = String(umkmState.detailQty);
}
function closeUmkmModal() {
    var m = document.getElementById('shpProductModal');
    if (m) { m.classList.remove('open'); document.body.style.overflow = ''; }
}
function addToUmkmCart(id, qty) {
    var p = findUmkmById(id);
    if (!p) return;
    if (isUmkmOutOfStock(p)) {
        showShpToast('⛔ Maaf, stok "' + p.nama + '" sedang habis.');
        return;
    }
    var n = Math.max(1, Number(qty) || 1);
    var existing = umkmCart.find(function (it) { return String(it.id) === String(p.id); });
    if (existing) existing.qty += n;
    else umkmCart.push({ id: p.id, qty: n });
    saveUmkmCart();
    showShpToast('🛒 "' + p.nama + '" masuk ke keranjang!');
}
function updateUmkmCartQty(id, delta) {
    var idx = umkmCart.findIndex(function (it) { return String(it.id) === String(id); });
    if (idx === -1) return;
    umkmCart[idx].qty += delta;
    if (umkmCart[idx].qty <= 0) umkmCart.splice(idx, 1);
    saveUmkmCart();
    renderUmkmCart();
}
function toggleUmkmCart(show) {
    var d = document.getElementById('shpCartDrawer');
    if (!d) return;
    if (show) {
        renderUmkmCart();
        d.classList.add('open');
        document.body.style.overflow = 'hidden';
    } else {
        d.classList.remove('open');
        document.body.style.overflow = '';
    }
}
function renderUmkmCart() {
    var listBox = document.getElementById('shpCartList');
    var footBox = document.getElementById('shpCartFoot');
    if (!listBox || !footBox) return;
    var validItems = [];
    umkmCart.forEach(function (it) {
        var p = findUmkmById(it.id);
        if (p) validItems.push({ p: p, qty: it.qty });
    });
    if (!validItems.length) {
        listBox.innerHTML = '<div style="text-align:center;padding:48px 16px;color:var(--muted)"><div style="font-size:2.6rem;margin-bottom:8px">🛒</div><strong>Keranjang belanja masih kosong</strong><p style="font-size:.82rem;margin-top:6px">Yuk pilih produk UMKM warga Desa Tegalsari!</p></div>';
        footBox.innerHTML = '<button type="button" class="shp-btn-buy" style="width:100%" onclick="toggleUmkmCart(false)">Mulai Belanja</button>';
        return;
    }
    // Kelompokkan keranjang berdasarkan masing-masing toko (Multi-Toko Checkout WA)
    var groupsMap = {};
    var groups = [];
    var grandTotal = 0;
    validItems.forEach(function (row) {
        var tokoName = String(row.p.toko || 'Lapak Desa Tegalsari').trim();
        var waNorm = normWaNumber(row.p.wa);
        var key = tokoName.toLowerCase() + '|' + waNorm;
        if (!groupsMap[key]) {
            groupsMap[key] = {
                toko: tokoName,
                dusun: row.p.dusun || 'Desa Tegalsari',
                wa: waNorm,
                subtotal: 0,
                items: []
            };
            groups.push(groupsMap[key]);
        }
        var sub = parseRp(row.p.harga) * row.qty;
        groupsMap[key].items.push({ p: row.p, qty: row.qty, sub: sub });
        groupsMap[key].subtotal += sub;
        grandTotal += sub;
    });
    _umkmCartGroups = groups;

    listBox.innerHTML = groups.map(function (grp, gIdx) {
        var rowsHtml = grp.items.map(function (row) {
            var p = row.p;
            var img = fixImgUrl(p.foto, 300) || AVATAR_SVG;
            return '<div class="shp-cart-item">' +
                '<img referrerpolicy="no-referrer" src="' + escHtml(img) + '" alt="' + escHtml(p.nama) + '">' +
                '<div style="min-width:0">' +
                '<div style="font-size:.82rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escHtml(p.nama) + '</div>' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px">' +
                '<strong style="color:var(--shp);font-size:.86rem">' + fmtRp(row.sub) + '</strong>' +
                '<div class="shp-qty"><button type="button" style="width:26px;height:26px" onclick="updateUmkmCartQty(\'' + escHtml(p.id) + '\',-1)">−</button><span style="min-width:28px;font-size:.8rem">' + row.qty + '</span><button type="button" style="width:26px;height:26px" onclick="updateUmkmCartQty(\'' + escHtml(p.id) + '\',1)">+</button></div>' +
                '</div></div></div>';
        }).join('');

        return '<div class="shp-cart-store">' +
            '<div class="shp-cart-store-head">' +
                '<div><strong>🏪 ' + escHtml(grp.toko) + '</strong><small>📍 ' + escHtml(grp.dusun) + '</small></div>' +
                '<strong style="color:var(--shp);font-size:.86rem">' + fmtRp(grp.subtotal) + '</strong>' +
            '</div>' +
            '<div class="shp-cart-store-items">' + rowsHtml + '</div>' +
            '<button type="button" class="shp-btn-buy shp-cart-store-btn" onclick="checkoutUmkmStoreWa(' + gIdx + ')">💬 Pesan ke ' + escHtml(grp.toko) + ' (' + fmtRp(grp.subtotal) + ')</button>' +
        '</div>';
    }).join('');

    var footAction = groups.length === 1
        ? '<button type="button" class="shp-btn-buy" style="width:100%" onclick="checkoutUmkmStoreWa(0)">💬 Checkout via WhatsApp (' + escHtml(groups[0].toko) + ')</button>'
        : '<div style="font-size:.76rem;color:var(--muted);text-align:center;line-height:1.4">Pesanan dari <strong>' + groups.length + ' toko berbeda</strong> — klik tombol <strong>💬 Pesan ke Toko</strong> pada masing-masing lapak di atas agar langsung masuk ke WA penjualnya.</div>';

    footBox.innerHTML =
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<input type="text" id="shpBuyerName" placeholder="Nama Pembeli" style="margin:0;padding:8px 10px;border:1px solid var(--line);border-radius:8px;font-size:.8rem;background:var(--bg);color:var(--ink)">' +
        '<input type="text" id="shpBuyerAddr" placeholder="Dusun / Alamat Antar" style="margin:0;padding:8px 10px;border:1px solid var(--line);border-radius:8px;font-size:.8rem;background:var(--bg);color:var(--ink)">' +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between">' +
        '<span style="font-size:.82rem;color:var(--muted);font-weight:700">Total (' + groups.length + ' toko • ' + validItems.length + ' produk):</span>' +
        '<strong style="font-size:1.12rem;color:var(--shp)">' + fmtRp(grandTotal) + '</strong>' +
        '</div>' +
        footAction;
}
function checkoutUmkmStoreWa(groupIdx) {
    var grp = _umkmCartGroups && _umkmCartGroups[groupIdx];
    if (!grp || !grp.items.length) return;
    var buyerName = (document.getElementById('shpBuyerName') ? document.getElementById('shpBuyerName').value : '').trim();
    var buyerAddr = (document.getElementById('shpBuyerAddr') ? document.getElementById('shpBuyerAddr').value : '').trim();
    var lines = grp.items.map(function (row, idx) {
        return (idx + 1) + '. ' + row.p.nama + ' (' + row.qty + 'x) — ' + fmtRp(row.sub);
    });
    var text = 'Halo *' + grp.toko + '*,\nSaya ingin memesan produk dari *Lapak Desa Tegalsari*:\n\n' +
        lines.join('\n') +
        '\n\n*Total Pesanan: ' + fmtRp(grp.subtotal) + '*' +
        (buyerName ? '\nNama Pembeli: ' + buyerName : '') +
        (buyerAddr ? '\nAlamat/Dusun: ' + buyerAddr : '') +
        '\n\nMohon konfirmasi ketersediaan & pengiriman. Terima kasih!';
    var url = grp.wa ? ('https://wa.me/' + grp.wa + '?text=' + encodeURIComponent(text)) : ('https://wa.me/?text=' + encodeURIComponent(text));
    window.open(url, '_blank', 'noopener');
}
function buyNowUmkmWa(id, qty) {
    var p = findUmkmById(id);
    if (!p) return;
    var n = Math.max(1, Number(qty) || 1);
    var sub = parseRp(p.harga) * n;
    var wa = normWaNumber(p.wa);
    var text = 'Halo *' + (p.toko || 'Lapak Desa Tegalsari') + '*,\n' +
        'Saya ingin memesan produk dari *Lapak Desa Tegalsari*:\n\n' +
        '• Produk: *' + p.nama + '*\n' +
        '• Jumlah: ' + n + (p.satuan ? ' ' + p.satuan : ' pcs') + '\n' +
        '• Total: *' + fmtRp(sub) + '*\n\n' +
        'Apakah stok masih tersedia? Terima kasih.';
    var url = wa ? ('https://wa.me/' + wa + '?text=' + encodeURIComponent(text)) : ('https://wa.me/?text=' + encodeURIComponent(text));
    window.open(url, '_blank', 'noopener');
}
function checkoutUmkmCartWa() {
    var validItems = [];
    umkmCart.forEach(function (it) {
        var p = findUmkmById(it.id);
        if (p) validItems.push({ p: p, qty: it.qty });
    });
    if (!validItems.length) return;
    var buyerName = (document.getElementById('shpBuyerName') ? document.getElementById('shpBuyerName').value : '').trim();
    var buyerAddr = (document.getElementById('shpBuyerAddr') ? document.getElementById('shpBuyerAddr').value : '').trim();
    var grand = 0;
    var lines = validItems.map(function (row, idx) {
        var sub = parseRp(row.p.harga) * row.qty;
        grand += sub;
        return (idx + 1) + '. ' + row.p.nama + ' (' + row.qty + 'x) — ' + fmtRp(sub) + ' [' + (row.p.toko || 'Lapak Desa') + ']';
    });
    var wa = normWaNumber(validItems[0].p.wa);
    var text = 'Halo *Lapak Desa Tegalsari*,\nSaya ingin memesan produk UMKM berikut:\n\n' +
        lines.join('\n') +
        '\n\n*Total Belanja: ' + fmtRp(grand) + '*' +
        (buyerName ? '\nNama: ' + buyerName : '') +
        (buyerAddr ? '\nAlamat/Dusun: ' + buyerAddr : '') +
        '\n\nMohon konfirmasi ketersediaan & pengiriman. Terima kasih!';
    var url = wa ? ('https://wa.me/' + wa + '?text=' + encodeURIComponent(text)) : ('https://wa.me/?text=' + encodeURIComponent(text));
    window.open(url, '_blank', 'noopener');
}

(function hydrateUmkmModule() {
    var d = window._siteData;
    if (d && d.umkm && d.umkm.length) {
        cachedUmkmRows = d.umkm;
    } else {
        cachedUmkmRows = DEFAULT_UMKM_SEED.slice();
    }
    renderUmkmShop();
})();
