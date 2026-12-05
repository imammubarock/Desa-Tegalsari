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


function count(el) {
    var n = Number(String(el.dataset.n || '0').replace(/[^\d]/g, '')) || 0;
    if (n <= 0 || el.dataset.done) return;
    clearInterval(el._ct);
    el.dataset.done = '1';
    var i = 0, st = Math.max(1, Math.ceil(n / 36));
    el._ct = setInterval(function () {
        i = Math.min(n, i + st);
        el.textContent = i.toLocaleString('id-ID');
        if (i >= n) clearInterval(el._ct);
    }, 20);
}

var pages = document.querySelectorAll(".page");
var LEMBAGA_ROUTES = { "rt-rw": "RT/RW", "pkk": "PKK", "karang-taruna": "Karang Taruna", "posyandu": "Posyandu", "bumdes": "BUMDes", "kdmp": "KDMP" };
var POTENSI_ROUTES = { "potensi": "Semua", "wisata": "Wisata", "pertanian": "Pertanian" };

var SITE_LAZY_MODULES = {
    pemerintahan: { scripts: ["assets/js/site/pages-pemerintahan.js"] },
    apbdes:       { scripts: ["assets/js/site/pages-apbdes.js"] },
    pembangunan:  { scripts: ["assets/js/site/pages-pembangunan.js"] },
    transparansi: { scripts: ["assets/js/site/pages-transparansi.js"] },
    agenda:       { scripts: ["assets/js/site/pages-agenda.js"] },
    kontak:       { scripts: ["assets/js/site/pages-kontak.js"] },
    umkm:         { css: ["assets/css/site-umkm.css"], scripts: ["assets/js/site/pages-umkm.js"] }
};

var PAGE_TO_MODULE = {
    "pemerintah-desa": "pemerintahan",
    "bpd": "pemerintahan",
    "lembaga": "pemerintahan",
    "potensi": "pemerintahan",
    "apbdes": "apbdes",
    "pembangunan": "pembangunan",
    "transparansi": "transparansi",
    "agenda": "agenda",
    "kontak": "kontak",
    "umkm": "umkm"
};

function ensureSiteModule(modKey) {
    var spec = SITE_LAZY_MODULES[modKey];
    if (!spec || !window.LazyLoader) return Promise.resolve();
    var tasks = [];
    (spec.css || []).forEach(function (href) { tasks.push(LazyLoader.loadCssOnce(href)); });
    (spec.scripts || []).forEach(function (src) { tasks.push(LazyLoader.loadScriptOnce(src)); });
    return Promise.all(tasks);
}

function showPage(name) {
    var raw = String(name || "beranda").toLowerCase();
    var pageName = raw;
    if (raw === "perangkat") pageName = "pemerintah-desa";
    else if (raw === "produk-hukum") pageName = "transparansi";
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
        if (b) count(b);
    });
    if (activeName === "surat-online") {
        var ifr = target.querySelector("iframe");
        if (ifr && ifr.dataset.src && !ifr.getAttribute("src")) {
            ifr.src = ifr.dataset.src;
        }
    }

    // Muat modul CSS/JS halaman secara bertahap hanya saat halaman dibuka
    var modKey = PAGE_TO_MODULE[activeName];
    if (modKey) {
        ensureSiteModule(modKey).then(function () {
            if (activeName === "lembaga" && typeof renderLembagaView === "function") {
                renderLembagaView(window._pendingLembagaKat || "RT/RW");
            } else if (activeName === "potensi" && typeof renderPotensiView === "function") {
                renderPotensiView(window._pendingPotensiKat || "Semua");
            } else if (activeName === "pemerintah-desa" && typeof renderPerangkatGlass === "function") {
                renderPerangkatGlass();
            } else if (activeName === "bpd" && typeof renderBpdGlass === "function") {
                renderBpdGlass();
            }
        });
    }

    l.querySelectorAll("a, .drop").forEach(function (x) { x.classList.remove("active"); });
    var navHash = (raw === "perangkat") ? "pemerintah-desa" : (l.querySelector("a[href=\"#" + raw + "\"]") ? raw : activeName);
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

function route() {
    var name = (location.hash || "#beranda").slice(1);
    showPage(name);
}
window.addEventListener("hashchange", route);
bootSiteFromCache();
route();
syncFromSpreadsheet();
