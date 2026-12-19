/**
 * Modul Beranda: Hero Slideshow, Pengumuman Kilat (Ticker), Ringkasan Live & Modal Berita.
 */
var DEFAULT_SLIDES = [
    'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80',
    'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1600&q=80',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=80'
];
var slideIdx = 0, slideTimer = null, slideList = [];
function setSlide(i) {
    if (!slideList.length) return;
    slideIdx = (i + slideList.length) % slideList.length;
    document.querySelectorAll('#heroSlides .hero-slide').forEach(function (el, idx) {
        el.classList.toggle('active', idx === slideIdx);
    });
    document.querySelectorAll('#heroDots .hero-dot').forEach(function (el, idx) {
        el.classList.toggle('active', idx === slideIdx);
    });
}
function resetSlideTimer() {
    clearInterval(slideTimer);
    if (slideList.length > 1) {
        slideTimer = setInterval(function () { setSlide(slideIdx + 1) }, 5000);
    }
}
function initHeroSlideshow(urls) {
    slideList = (urls && urls.length) ? urls : DEFAULT_SLIDES;
    var box = document.getElementById('heroSlides');
    var dots = document.getElementById('heroDots');
    if (!box || !dots) return;
    box.innerHTML = slideList.map(function (u, idx) {
        return '<div class="hero-slide' + (idx === 0 ? ' active' : '') + '" style="background-image:url(\'' + escHtml(u) + '\')"></div>';
    }).join('');
    dots.innerHTML = slideList.map(function (_, idx) {
        return '<button class="hero-dot' + (idx === 0 ? ' active' : '') + '" type="button" aria-label="Slide ' + (idx + 1) + '"></button>';
    }).join('');
    dots.querySelectorAll('.hero-dot').forEach(function (btn, idx) {
        btn.onclick = function () { setSlide(idx); resetSlideTimer(); };
    });
    slideIdx = 0;
    resetSlideTimer();
}
document.getElementById('slidePrev').onclick = function () { setSlide(slideIdx - 1); resetSlideTimer(); };
document.getElementById('slideNext').onclick = function () { setSlide(slideIdx + 1); resetSlideTimer(); };
if (!GAS_URL) initHeroSlideshow(DEFAULT_SLIDES);

// Pengumuman Kilat / Ticker Info Berjalan (hanya tampil jika diisi di pengaturan)
var tickerDismissed = false;
function renderNewsTicker(aktif, teks, speed) {
    var wrap = document.getElementById('newsTicker');
    var track = document.getElementById('tickerTrack');
    if (!wrap || !track) return;
    if (tickerDismissed || String(aktif || 'ya').toLowerCase() === 'tidak') {
        wrap.classList.add('hidden');
        return;
    }
    var lines = String(teks || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) {
        wrap.classList.add('hidden');
        return;
    }
    var spdMap = { lambat: 38, normal: 26, cepat: 18 };
    var baseDur = spdMap[String(speed || 'normal').toLowerCase()] || 26;
    var totalChars = lines.join(' ').length;
    var dur = Math.max(14, Math.round(baseDur * Math.max(0.85, totalChars / 180)));
    track.style.setProperty('--ticker-dur', dur + 's');
    var grp = '<div class="ticker-group">' + lines.map(function (ln) {
        return '<span class="ticker-item">' + escHtml(ln) + '</span><span class="ticker-sep" aria-hidden="true">◆</span>';
    }).join('') + '</div>';
    track.innerHTML = grp + grp;
    wrap.classList.remove('hidden');
}
var tkClose = document.getElementById('tickerClose');
if (tkClose) tkClose.onclick = function () {
    tickerDismissed = true;
    var wrap = document.getElementById('newsTicker');
    if (wrap) wrap.classList.add('hidden');
};

// Render data website (dari cache lokal atau Google Spreadsheet)

function renderHomeSections(d) {
    var p = (d && d.pengaturan) || {};
    // Sambutan & Visi Kades
    var kFoto = document.getElementById('homeKadesFoto');
    if (kFoto) kFoto.src = fixImgUrl(p.foto_kades, 360) || AVATAR_SVG;
    var kNama = document.getElementById('homeKadesNama');
    if (kNama && p.nama_kades) kNama.textContent = p.nama_kades;
    var kSub = document.getElementById('homeKadesSub');
    if (kSub && p.nama_desa) kSub.textContent = 'Pemerintah ' + p.nama_desa;
    var kVisi = document.getElementById('homeKadesVisi');
    if (kVisi && p.visi_kades) kVisi.textContent = '“' + p.visi_kades + '”';
    var kIntro = document.getElementById('homeKadesIntro');
    if (kIntro && p.sejarah_p1) kIntro.textContent = p.sejarah_p1;

    // Live Ringkasan APBDes (mengikuti Tahun Aktif Siskeudes)
    var clearObs = function (el) {
        if (el && el._visObs) {
            try { el._visObs.disconnect(); } catch (e) { }
            el._visObs = null;
        }
    };
    var setTxt = function (id, val) { var el = document.getElementById(id); if (el) el.textContent = val; };
    var apbCard = document.getElementById('homeApbCard');
    var pembCard = document.getElementById('homePembCard');
    clearObs(apbCard);
    clearObs(document.getElementById('homeApbBar'));
    clearObs(pembCard);
    clearObs(document.getElementById('homePembBar'));

    var apbRows = (d && Array.isArray(d.apbdes) && d.apbdes.length) ? d.apbdes : DEFAULT_APBDES_SEED;
    var hasApbData = apbRows && apbRows.length > 0;
    var aYr = String(new Date().getFullYear());
    if (!hasApbData) {
        setTxt('homeApbBadge', '⏳ Memuat...');
        window._playHomeApbAnim = null;
    } else {
        var apbMetaYr = (d && d.apbdes_meta && d.apbdes_meta.year) ? String(d.apbdes_meta.year).trim() : '';
        var apbYears = [];
        if (apbMetaYr) apbYears.push(apbMetaYr);
        apbRows.forEach(function (r) {
            var y = String(r.tahun || '').trim();
            if (y && apbYears.indexOf(y) === -1) apbYears.push(y);
        });
        apbYears.sort(function (a, b) { return Number(b) - Number(a); });
        aYr = (apbMetaYr && apbYears.indexOf(apbMetaYr) !== -1) ? apbMetaYr : (apbYears[0] || aYr);
        var aList = apbRows.filter(function (r) { return String(r.tahun || '').trim() === aYr; });
        var penR = 0, pemInR = 0, pemOutR = 0, belA = 0, belR = 0;
        aList.forEach(function (r) {
            var j = normApbJenis(r);
            var a = parseRp(r.anggaran), re = parseRp(r.realisasi);
            if (j === 'Pendapatan') penR += re;
            else if (j === 'Pembiayaan') {
                if (isPembiayaanKeluar(r.bidang)) pemOutR += re;
                else pemInR += re;
            } else {
                belA += a; belR += re;
            }
        });
        var kasCair = penR + (pemInR - pemOutR);
        var sisaKas = kasCair - belR;
        var serapanPct = kasCair > 0 ? Math.round((belR / kasCair) * 1000) / 10 : (belA > 0 ? Math.round((belR / belA) * 1000) / 10 : 0);
        setTxt('homeApbYr', aYr);
        var playHomeApb = function () {
            animateNumber(document.getElementById('homeApbBadge'), serapanPct, { format: 'pct', suffix: kasCair > 0 ? ' kas' : ' pagu', duration: 850 });
            animateNumber(document.getElementById('homeApbBelR'), belR, { format: 'rp', duration: 950 });
            animateNumber(document.getElementById('homeApbPct'), serapanPct, { format: 'pct', suffix: kasCair > 0 ? ' dari kas cair' : ' dari pagu', duration: 850 });
            animateNumber(document.getElementById('homeApbKas'), kasCair, { format: 'rpShort', duration: 850 });
            animateNumber(document.getElementById('homeApbPagu'), belA, { format: 'rpShort', duration: 850 });
            animateNumber(document.getElementById('homeApbSisa'), sisaKas, { format: 'signedRpShort', duration: 850 });
            var aBar = document.getElementById('homeApbBar');
            if (aBar) {
                aBar.dataset.w = Math.max(0, Math.min(100, serapanPct)) + '%';
                animateProgressBars(aBar.parentElement, '#homeApbBar', 0);
            }
        };
        window._playHomeApbAnim = playHomeApb;
        // Langsung tampilkan angka asli tanpa menunggu scroll agar selalu terbaca saat buka awal
        playHomeApb();
    }

    // Live Ringkasan Pembangunan (mengikuti Tahun Aktif SPJ BARU atau tahun terbaru)
    var pRows = (d && Array.isArray(d.pembangunan)) ? d.pembangunan : [];
    var hasPembData = pRows.length > 0;
    if (!hasPembData) {
        setTxt('homePembBadge', '⏳ Memuat...');
        window._playHomePembAnim = null;
    } else {
        var pMeta = (d && d.pembangunan_meta) || null;
        var pYears = [];
        var pushPYear = function (val) {
            var y = String(val || '').trim();
            if (/^\d{4}$/.test(y) && pYears.indexOf(y) === -1) pYears.push(y);
        };
        if (pMeta && Array.isArray(pMeta.availableYears)) pMeta.availableYears.forEach(pushPYear);
        if (pMeta && (pMeta.activeYear || pMeta.year)) pushPYear(pMeta.activeYear || pMeta.year);
        pRows.forEach(function (r) { pushPYear(r.tahun); });
        pYears.sort(function (a, b) { return Number(b) - Number(a); });
        var pMetaAct = (pMeta && (pMeta.activeYear || pMeta.year)) ? String(pMeta.activeYear || pMeta.year).trim() : '';
        var pYr = (pMetaAct && pYears.indexOf(pMetaAct) !== -1) ? pMetaAct : (pYears[0] || aYr);
        var pList = pRows.filter(function (r) { return String(r.tahun || '').trim() === pYr; });
        var pPagu = 0, pReal = 0, pDone = 0;
        pList.forEach(function (r) {
            pPagu += parseRp(r.pagu);
            pReal += parseRp(r.realisasi);
            if (r.status === 'Selesai') pDone++;
        });
        var pPct = pPagu > 0 ? Math.round((pReal / pPagu) * 1000) / 10 : 0;
        setTxt('homePembYr', pYr);
        var playHomePemb = function () {
            animateNumber(document.getElementById('homePembBadge'), pDone, { format: 'int', suffix: ' / ' + pList.length + ' Selesai', duration: 800 });
            animateNumber(document.getElementById('homePembReal'), pReal, { format: 'rp', duration: 950 });
            animateNumber(document.getElementById('homePembPct'), pPct, { format: 'pct', suffix: ' terealisasi', duration: 850 });
            animateNumber(document.getElementById('homePembCount'), pList.length, { format: 'int', suffix: ' Paket', duration: 800 });
            animateNumber(document.getElementById('homePembPagu'), pPagu, { format: 'rpShort', duration: 850 });
            animateNumber(document.getElementById('homePembSisa'), Math.max(0, pPagu - pReal), { format: 'rpShort', duration: 850 });
            var pBar = document.getElementById('homePembBar');
            if (pBar) {
                pBar.dataset.w = Math.max(0, Math.min(100, pPct)) + '%';
                animateProgressBars(pBar.parentElement, '#homePembBar', 0);
            }
        };
        window._playHomePembAnim = playHomePemb;
        playHomePemb();
    }
    window._hasHomeTransData = hasApbData || hasPembData;

    // Potensi & Wilayah Dusun
    var hPot = document.getElementById('homePotensi');
    if (hPot && d && d.potensi && d.potensi.length) {
        hPot.innerHTML = d.potensi.slice(0, 3).map(function (x) {
            return '<a class="card reveal in" href="#potensi"><span class="ico">' + escHtml(x.ikon || '🌾') + '</span><h3>' + escHtml(x.judul) + '</h3><p>' + escHtml(x.deskripsi) + '</p></a>';
        }).join('');
    }
    var hDus = document.getElementById('homeDusun');
    if (hDus && d && d.dusun && d.dusun.length) {
        hDus.innerHTML = d.dusun.map(function (x) {
            return '<a class="home-dusun-item" href="#profil"><span class="d-ico">' + escHtml(x.ikon || '🏡') + '</span><div><strong>' + escHtml(x.nama) + '</strong><small>' + escHtml(x.deskripsi || '') + '</small></div></a>';
        }).join('');
    }

    // CTA Kantor Desa
    if (p.alamat) setTxt('homeCtaAlamat', '📍 ' + p.alamat);
    if (p.jam_layanan) setTxt('homeCtaJam', '🕗 ' + p.jam_layanan);
    if (p.telepon) setTxt('homeCtaTelp', '📞 ' + p.telepon);
}
renderHomeSections({});

var currentNewsIdx = -1;
var currentNewsMode = 'desa';
function openNewsModal(idx) {
    var list = window._beritaItems || [];
    if (idx < 0 || idx >= list.length) return;
    currentNewsMode = 'desa';
    currentNewsIdx = idx;
    var item = list[idx];
    var modal = document.getElementById('newsModal');
    var imgEl = document.getElementById('newsModalImg');
    var dateEl = document.getElementById('newsModalDate');
    var titleEl = document.getElementById('newsModalTitle');
    var bodyEl = document.getElementById('newsModalBody');
    var prevBtn = document.getElementById('newsPrevBtn');
    var nextBtn = document.getElementById('newsNextBtn');

    if (dateEl) dateEl.textContent = '📰 ' + (fmtDateId(item.tanggal) || 'Berita Desa') + (item.lembaga ? ' • ' + item.lembaga : '');
    if (titleEl) titleEl.textContent = item.judul || '';
    var fUrl = fixImgUrl(item.foto, 1200);
    if (imgEl) {
        imgEl.style.objectFit = 'cover';
        imgEl.style.maxHeight = '';
        if (fUrl) {
            imgEl.src = fUrl;
            imgEl.alt = item.judul || 'Foto Berita';
            imgEl.style.display = 'block';
        } else {
            imgEl.style.display = 'none';
            imgEl.src = '';
        }
    }
    if (bodyEl) {
        var rawBody = String(item.ringkasan || '').trim();
        if (!rawBody) {
            bodyEl.innerHTML = '<p>Belum ada isi berita.</p>';
        } else if (/<[a-z][\s\S]*>/i.test(rawBody)) {
            bodyEl.innerHTML = sanitizeRichHtml(rawBody);
        } else {
            var paras = rawBody.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
            bodyEl.innerHTML = paras.map(function (p) { return '<p>' + escHtml(p) + '</p>'; }).join('');
        }
    }
    if (prevBtn) prevBtn.style.display = idx > 0 ? '' : 'none';
    if (nextBtn) nextBtn.style.display = idx < list.length - 1 ? '' : 'none';
    if (modal) {
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
}
function openBwiNewsModal(idx) {
    var list = window._bwiNewsItems || [];
    if (idx < 0 || idx >= list.length) return;
    currentNewsMode = 'bwi';
    currentNewsIdx = idx;
    var item = list[idx];
    var modal = document.getElementById('newsModal');
    var imgEl = document.getElementById('newsModalImg');
    var dateEl = document.getElementById('newsModalDate');
    var titleEl = document.getElementById('newsModalTitle');
    var bodyEl = document.getElementById('newsModalBody');
    var prevBtn = document.getElementById('newsPrevBtn');
    var nextBtn = document.getElementById('newsNextBtn');

    if (dateEl) dateEl.textContent = '🌐 BWI24JAM.CO.ID • ' + (fmtDateId(item.tanggal) || 'Kabar Banyuwangi');
    if (titleEl) titleEl.textContent = item.judul || '';
    var fUrl = safeExtUrl(item.foto);
    if (imgEl) {
        imgEl.style.objectFit = 'cover';
        imgEl.style.maxHeight = '';
        if (fUrl) {
            imgEl.src = fUrl;
            imgEl.alt = item.judul || 'Foto Berita BWI24JAM';
            imgEl.style.display = 'block';
        } else {
            imgEl.style.display = 'none';
            imgEl.src = '';
        }
    }
    if (bodyEl) {
        var safeLink = safeExtUrl(item.link) || 'https://bwi24jam.co.id/';
        var rawBody = String(item.ringkasan || '').trim();
        var descHtml = rawBody
            ? '<p>' + escHtml(rawBody) + '</p>'
            : '<p>Klik tombol di bawah untuk membaca berita selengkapnya di portal BWI24JAM.CO.ID.</p>';
        bodyEl.innerHTML = descHtml +
            '<div class="bwi-modal-cta">' +
                '<div><strong>🌐 Sumber: BWI24JAM.CO.ID</strong><small>Ringkasan berita daerah Banyuwangi. Baca artikel lengkapnya di media sumber.</small></div>' +
                '<a class="apb-btn primary" href="' + escHtml(safeLink) + '" target="_blank" rel="noopener noreferrer">Baca Selengkapnya di BWI24JAM ↗</a>' +
            '</div>';
    }
    if (prevBtn) prevBtn.style.display = idx > 0 ? '' : 'none';
    if (nextBtn) nextBtn.style.display = idx < list.length - 1 ? '' : 'none';
    if (modal) {
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
}
function stepNewsModal(delta) {
    if (currentNewsMode === 'bwi') openBwiNewsModal(currentNewsIdx + delta);
    else openNewsModal(currentNewsIdx + delta);
}
function closeNewsModal() {
    var modal = document.getElementById('newsModal');
    if (modal) modal.classList.remove('open');
    document.body.style.overflow = '';
}
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        closeNewsModal();
        if (typeof closePdfModal === 'function') closePdfModal();
        if (typeof closeUmkmModal === 'function') closeUmkmModal();
        if (typeof toggleUmkmCart === 'function') toggleUmkmCart(false);
    }
});

