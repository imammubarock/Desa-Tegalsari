/**
 * Router & Pemuat Modul Halaman Bertahap (Lazy Loading per Menu)
 */
var l = document.getElementById('links');
var mobMenuBtn = document.getElementById('mobMenuBtn');
function toggleMobileNav(force) {
    var isOpen = typeof force === 'boolean' ? force : !l.classList.contains('open');
    l.classList.toggle('open', isOpen);
    if (mobMenuBtn) mobMenuBtn.classList.toggle('active', isOpen);
}
document.getElementById('burger').onclick = function (e) { e.stopPropagation(); toggleMobileNav(); };
if (mobMenuBtn) mobMenuBtn.onclick = function (e) {
    e.stopPropagation();
    toggleMobileNav();
    if (l.classList.contains('open')) window.scrollTo({ top: 0, behavior: 'smooth' });
};
document.addEventListener('click', function (e) {
    if (l.classList.contains('open') && !l.contains(e.target) && e.target.id !== 'burger' && e.target !== mobMenuBtn) {
        toggleMobileNav(false);
    }
});
l.querySelectorAll('.drop-btn').forEach(function (btn) {
    btn.onclick = function (e) {
        e.stopPropagation();
        var d = btn.parentElement, wasOpen = d.classList.contains('open');
        l.querySelectorAll('.drop.open').forEach(function (x) { x.classList.remove('open') });
        if (!wasOpen) d.classList.add('open');
    };
});
l.querySelectorAll('a').forEach(function (a) {
    a.onclick = function () {
        toggleMobileNav(false);
        l.querySelectorAll('.drop.open').forEach(function (x) { x.classList.remove('open') });
        a.blur();
    };
});


function count(el, forceReplay) {
    var n = Number(String(el.dataset.n || '0').replace(/[^\d]/g, '')) || 0;
    if (n <= 0) return;
    if (!forceReplay && el.dataset.done) return;
    el.dataset.done = '1';
    if (typeof animateNumber === 'function') {
        animateNumber(el, n, { format: 'int', duration: 950 });
    } else {
        el.textContent = n.toLocaleString('id-ID');
    }
}

var pages = document.querySelectorAll(".page");
var LEMBAGA_ROUTES = { "rt-rw": "RT/RW", "pkk": "PKK", "karang-taruna": "Karang Taruna", "posyandu": "Posyandu", "bumdes": "BUMDes", "kdmp": "KDMP" };
var POTENSI_ROUTES = { "potensi": "Semua", "wisata": "Wisata", "pertanian": "Pertanian" };

var SITE_LAZY_MODULES = {
    pemerintahan: { scripts: ["assets/js/site/pages-pemerintahan.js"] },
    apbdes:       { scripts: ["assets/js/site/pages-apbdes.js"] },
    pembangunan:  { scripts: ["assets/js/site/pages-pembangunan.js"] },
    transparansi: { scripts: ["assets/js/site/pages-transparansi.js"] },
    data:         { scripts: ["assets/js/site/pages-data.js"] },
    agenda:       { scripts: ["assets/js/site/pages-agenda.js"] },
    kontak:       { scripts: ["assets/js/site/pages-kontak.js"] },
    umkm:         { css: ["assets/css/site-umkm.css"], scripts: ["assets/js/site/pages-umkm.js", "assets/js/site/umkm-seller.js"] }
};

var PAGE_TO_MODULE = {
    "pemerintah-desa": "pemerintahan",
    "bpd": "pemerintahan",
    "lembaga": "pemerintahan",
    "potensi": "pemerintahan",
    "apbdes": "apbdes",
    "pembangunan": "pembangunan",
    "transparansi": "transparansi",
    "data": "data",
    "agenda": "agenda",
    "kontak": "kontak",
    "umkm": "umkm"
};

function ensureSiteModule(modKey) {
    var spec = SITE_LAZY_MODULES[modKey];
    if (!spec || !window.LazyLoader) return Promise.resolve();
    var cssTasks = (spec.css || []).map(function (href) { return LazyLoader.loadCssOnce(href); });
    return Promise.all(cssTasks).then(function () {
        var jsTasks = (spec.scripts || []).map(function (src) { return LazyLoader.loadScriptOnce(src); });
        return Promise.all(jsTasks);
    });
}

function showPage(name) {
    var raw = String(name || "beranda").toLowerCase();
    var pageName = raw;
    if (raw === "perangkat") pageName = "pemerintah-desa";
    else if (raw === "produk-hukum") pageName = "transparansi";
    else if (raw === "data-penduduk" || raw === "penduduk") pageName = "data";
    else if (LEMBAGA_ROUTES[raw]) {
        pageName = "lembaga";
        window._pendingLembagaKat = LEMBAGA_ROUTES[raw];
        if (typeof renderLembagaView === "function") renderLembagaView(LEMBAGA_ROUTES[raw]);
    } else if (POTENSI_ROUTES[raw]) {
        pageName = "potensi";
        window._pendingPotensiKat = POTENSI_ROUTES[raw];
        if (typeof renderPotensiView === "function") renderPotensiView(POTENSI_ROUTES[raw]);
    }

    var target = document.querySelector(".page[data-page=\"" + pageName + "\"]") || document.querySelector(".page[data-page=\"beranda\"]");
    var activeName = target.dataset.page;
    pages.forEach(function (p) { p.classList.toggle("active", p === target); });
    target.querySelectorAll(".reveal").forEach(function (el) {
        el.classList.add("in");
        var b = el.querySelector("[data-n]");
        if (b) {
            if (typeof runWhenVisible === "function") {
                runWhenVisible(b, function () { count(b, true); });
            } else {
                count(b, true);
            }
        }
    });
    if (activeName === "beranda" && window._hasHomeTransData) {
        var apbCardEl = document.getElementById("homeApbCard");
        var pembCardEl = document.getElementById("homePembCard");
        if (apbCardEl && typeof window._playHomeApbAnim === "function") runWhenVisible(apbCardEl, window._playHomeApbAnim);
        if (pembCardEl && typeof window._playHomePembAnim === "function") runWhenVisible(pembCardEl, window._playHomePembAnim);
    }
    if (activeName === "surat-online") {
        var directBtn = document.getElementById("suratOnlineDirectBtn");
        var suratUrl = window.SURAT_ONLINE_URL || "https://pelayanan.tegalsari.id/";
        if (directBtn) directBtn.href = suratUrl;
    }
    if (activeName === "profil" && typeof ensureDesaMapLoaded === "function") {
        ensureDesaMapLoaded(false);
    }

    // Muat modul CSS/JS halaman secara bertahap hanya saat halaman dibuka
    var modKey = PAGE_TO_MODULE[activeName];
    if (modKey) {
        var alreadyLoaded = (SITE_LAZY_MODULES[modKey].scripts || []).every(function (s) { return window.LazyLoader && LazyLoader.isLoaded(s); });
        ensureSiteModule(modKey).then(function () {
            if (activeName === "lembaga" && typeof renderLembagaView === "function") {
                renderLembagaView(window._pendingLembagaKat || "RT/RW");
            } else if (activeName === "potensi" && typeof renderPotensiView === "function") {
                renderPotensiView(window._pendingPotensiKat || "Semua");
            } else if (activeName === "pemerintah-desa" && typeof renderPerangkatGlass === "function") {
                renderPerangkatGlass();
            } else if (activeName === "bpd" && typeof renderBpdGlass === "function") {
                renderBpdGlass();
            } else if (alreadyLoaded && activeName === "apbdes" && typeof drawApbdesView === "function") {
                drawApbdesView();
            } else if (alreadyLoaded && activeName === "pembangunan" && typeof drawPembangunanView === "function") {
                drawPembangunanView();
            } else if (alreadyLoaded && activeName === "agenda" && typeof drawAgendaView === "function") {
                drawAgendaView();
            } else if (alreadyLoaded && activeName === "transparansi" && typeof drawProdukHukumView === "function") {
                drawProdukHukumView();
            } else if (activeName === "umkm" && typeof applyUmkmDeepLink === "function") {
                applyUmkmDeepLink();
            } else if (alreadyLoaded && activeName === "data" && typeof renderPendudukSection === "function") {
                if (typeof cachedPendudukData !== "undefined" && cachedPendudukData && cachedPendudukData.total > 0) {
                    renderPendudukSection(cachedPendudukData);
                } else if (typeof fetchPendudukFallback === "function") {
                    fetchPendudukFallback();
                }
            }
        });
    }

    l.querySelectorAll("a, .drop").forEach(function (x) { x.classList.remove("active"); });
    var navHash = (raw === "perangkat") ? "pemerintah-desa"
        : ((raw === "data" || raw === "penduduk" || raw === "data-penduduk") ? "data-penduduk"
            : (l.querySelector("a[href=\"#" + raw + "\"]") ? raw : activeName));
    l.querySelectorAll("a[href=\"#" + navHash + "\"]").forEach(function (a) {
        a.classList.add("active");
        var d = a.closest(".drop");
        if (d) d.classList.add("active");
    });
    document.querySelectorAll("#mobDock a").forEach(function (a) {
        a.classList.toggle("active", a.dataset.dock === activeName);
    });
    toggleMobileNav(false);
    window.scrollTo({ top: 0, behavior: "instant" });
    if (window.SiteLoader) SiteLoader.pulse();
}

function parseHashParams(qs) {
    var out = {};
    String(qs || "").split("&").forEach(function (pair) {
        if (!pair) return;
        var eq = pair.indexOf("=");
        var k = eq >= 0 ? pair.slice(0, eq) : pair;
        var v = eq >= 0 ? pair.slice(eq + 1) : "";
        try {
            out[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, " "));
        } catch (e) {
            out[k] = v;
        }
    });
    return out;
}

function route() {
    var rawHash = (location.hash || "#beranda").slice(1);
    var qPos = rawHash.indexOf("?");
    var name = qPos >= 0 ? rawHash.slice(0, qPos) : rawHash;
    var qs = qPos >= 0 ? rawHash.slice(qPos + 1) : "";
    window._hashParams = parseHashParams(qs);
    window._umkmDeepHandled = false;
    showPage(name);
}
window.addEventListener("hashchange", route);
bootSiteFromCache();
route();
syncFromSpreadsheet();
