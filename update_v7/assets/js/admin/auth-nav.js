/**
 * Autentikasi, Hak Akses Peran, Navigasi Sidebar & Lazy-Loader Modul Tab Admin.
 */
document.getElementById('btnLogin').onclick = doLogin;
document.getElementById('btnTogglePass').onclick = function () {
    var p = document.getElementById('loginPass');
    var show = p.type === 'password';
    p.type = show ? 'text' : 'password';
    this.textContent = show ? '🙈' : '👁️';
};
document.getElementById('loginPass').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') doLogin();
});
document.getElementById('loginUser').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') document.getElementById('loginPass').focus();
});

function shakeLoginCard() {
    var c = document.getElementById('loginCard');
    if (!c) return;
    c.classList.remove('shake');
    void c.offsetWidth;
    c.classList.add('shake');
}

async function doLogin() {
    var url = state.gasUrl || (window.DESA_CONFIG && window.DESA_CONFIG.gasUrl) || localStorage.getItem('desa_gas_url') || '';
    var username = document.getElementById('loginUser').value.trim();
    var password = document.getElementById('loginPass').value.trim();
    var errEl = document.getElementById('loginErr');
    var btn = document.getElementById('btnLogin');
    errEl.style.display = 'none';

    if (!url) {
        errEl.textContent = 'Koneksi backend belum dikonfigurasi pada config.js.';
        errEl.style.display = 'block';
        shakeLoginCard();
        return;
    }
    if (!username || !password) {
        errEl.textContent = 'Username dan password wajib diisi.';
        errEl.style.display = 'block';
        shakeLoginCard();
        return;
    }
    btn.disabled = true;
    btn.textContent = '⏳ Memverifikasi akun...';
    try {
        state.gasUrl = url;
        var loginRes = await apiPost({ action: 'login', username: username, password: password });
        state.username = username;
        state.password = password;
        state.user = loginRes.user || null;
        sessionStorage.setItem('desa_admin_user', username);
        sessionStorage.setItem('desa_admin_pass', password);
        enterDashboard();
    } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
        shakeLoginCard();
    } finally {
        btn.disabled = false;
        btn.textContent = 'Masuk Admin Panel';
    }
}

function enterDashboard() {
    document.getElementById('loginView').classList.add('hidden');
    document.getElementById('appView').classList.remove('hidden');
    document.getElementById('sysGasUrl').value = state.gasUrl;
    document.getElementById('newUser').value = state.username;
    var uChip = document.getElementById('topUserChip');
    if (uChip) uChip.textContent = '👤 ' + (state.username || 'admin');
    loadAdminData();
}

document.getElementById('btnLogout').onclick = function () {
    try { localStorage.removeItem(getAdminCacheKey()); } catch (e) { }
    sessionStorage.removeItem('desa_admin_user');
    sessionStorage.removeItem('desa_admin_pass');
    state.username = '';
    state.password = '';
    location.reload();
};

document.getElementById('btnRefresh').onclick = function () { loadAdminData(true); };
function closeMobileMenu() {
    document.getElementById('sidebar').classList.remove('open');
    var bd = document.getElementById('sideBackdrop');
    if (bd) bd.classList.remove('show');
}
document.getElementById('btnMobMenu').onclick = function () {
    var open = document.getElementById('sidebar').classList.toggle('open');
    var bd = document.getElementById('sideBackdrop');
    if (bd) bd.classList.toggle('show', open);
};


var ADMIN_LAZY_MODULES = {
    apbdes_pemb:  "assets/js/admin/mod-apbdes-pemb.js",
    users:        "assets/js/admin/mod-users.js",
    messages_sys: "assets/js/admin/mod-messages-sys.js"
};

var ADMIN_TAB_MODULE = {
    apbdes:      "apbdes_pemb",
    pembangunan: "apbdes_pemb",
    users:       "users",
    pesan:       "messages_sys",
    sistem:      "messages_sys"
};

function ensureAdminModule(modKey) {
    var src = ADMIN_LAZY_MODULES[modKey];
    if (!src || !window.LazyLoader) return Promise.resolve();
    return LazyLoader.loadScriptOnce(src);
}

var _renderedTables = {};
var _extLoadedThisSession = false;
var _extLoadingPromise = null;

function ensureTabRendered(tab) {
    var modKey = ADMIN_TAB_MODULE[tab];
    var runRender = function () {
        var list = TAB_TABLE_MAP[tab] || [];
        list.forEach(function (t) {
            if (!_renderedTables[t]) {
                renderTable(t);
                _renderedTables[t] = true;
            }
        });
        if (tab === "apbdes") {
            if (typeof updateApbdesSourceUI === "function") updateApbdesSourceUI();
            if (typeof updateApbdesSummary === "function") updateApbdesSummary();
            if (!_extLoadedThisSession) loadExternalAdminData(false);
        }
        if (tab === "pembangunan") {
            if (typeof renderPembangunanAdmin === "function") renderPembangunanAdmin();
            if (!_extLoadedThisSession) loadExternalAdminData(false);
        }
        if (tab === "umkm" && typeof updateUmkmAdminSummary === "function") updateUmkmAdminSummary();
        if (tab === "agenda" && typeof updateAgendaAdminSummary === "function") updateAgendaAdminSummary();
        if (tab === "pesan" && typeof renderMessages === "function") renderMessages((state.data && state.data.pesan) || []);
    };

    if (modKey) {
        ensureAdminModule(modKey).then(runRender);
    } else {
        runRender();
    }
}

function getActiveAdminTab() {
    var act = document.querySelector(".nav-item.active");
    return act ? act.dataset.tab : "umum";
}

// Tab Navigation
document.querySelectorAll(".nav-item").forEach(function (btn) {
    btn.onclick = function () {
        var tab = btn.dataset.tab;
        document.querySelectorAll(".nav-item").forEach(function (x) { x.classList.toggle("active", x === btn); });
        document.querySelectorAll(".tab-panel").forEach(function (p) { p.classList.toggle("hidden", p.dataset.panel !== tab); });
        document.getElementById("pageTitle").textContent = btn.textContent.replace(/\d+$/, "").trim();
        ensureTabRendered(tab);
        closeMobileMenu();
    };
});

function applyUserPermissions(user) {
    if (!user) return;
    var uChip = document.getElementById('topUserChip');
    if (uChip) uChip.textContent = '👤 ' + (user.nama || user.username) + ' (' + (user.label || user.role) + ')';
    var allowedTabs = user.tabs || [];
    var firstAllowedBtn = null;
    var activeStillAllowed = false;

    document.querySelectorAll('.nav-item').forEach(function (btn) {
        var ok = allowedTabs.indexOf(btn.dataset.tab) !== -1;
        btn.classList.toggle('hidden', !ok);
        if (ok && !firstAllowedBtn) firstAllowedBtn = btn;
        if (ok && btn.classList.contains('active')) activeStillAllowed = true;
    });

    // Sembunyikan header grup sidebar jika tidak ada menu di bawahnya yang tampil
    document.querySelectorAll('aside .nav-group').forEach(function (grp) {
        var next = grp.nextElementSibling;
        var hasVisible = false;
        while (next && !next.classList.contains('nav-group') && !next.classList.contains('side-foot')) {
            if (next.classList.contains('nav-item') && !next.classList.contains('hidden')) hasVisible = true;
            next = next.nextElementSibling;
        }
        grp.classList.toggle('hidden', !hasVisible);
    });

    if (!activeStillAllowed && firstAllowedBtn) {
        firstAllowedBtn.click();
    }
}

