/**
 * Sinkronisasi Data Admin Panel (Cache-First + Lazy External Data) & Auto-Boot Sesi.
 */
function updateAdminMsgBadge(list) {
    var badge = document.getElementById("badgePesan");
    if (!badge) return;
    var unread = (list || []).filter(function (m) { return String(m.status || "Baru") === "Baru"; }).length;
    badge.textContent = String(unread);
    badge.classList.toggle("hidden", unread === 0);
}

function updateAdminUmkmPendingBadge(list) {
    var pending = (list || []).filter(function (s) { return String(s.status || "Menunggu") === "Menunggu"; }).length;
    var sideBadge = document.getElementById("badgeUmkmPending");
    var subBadge = document.getElementById("umkmSubPendingBadge");
    if (sideBadge) {
        sideBadge.textContent = String(pending);
        sideBadge.classList.toggle("hidden", pending === 0);
    }
    if (subBadge) {
        subBadge.textContent = String(pending);
        subBadge.classList.toggle("hidden", pending === 0);
    }
}

function applyAdminDataToUI(res, preserveExternal) {
    if (res.apbdes && res.apbdes.length) {
        res.apbdes.forEach(function (r) {
            if (!r.jenis || !String(r.jenis).trim()) r.jenis = 'Belanja';
        });
    }
    if (res.user) {
        state.user = res.user;
        applyUserPermissions(res.user);
    }
    if (preserveExternal && state.data) {
        if (res.external_deferred) {
            if (state.data.apbdes && state.data.apbdes.length) res.apbdes = state.data.apbdes;
            if (state.data.apbdes_meta && state.data.apbdes_meta.source !== 'loading') res.apbdes_meta = state.data.apbdes_meta;
            if (state.data.pembangunan && state.data.pembangunan.length) res.pembangunan = state.data.pembangunan;
            if (state.data.pembangunan_meta && state.data.pembangunan_meta.source !== 'loading') res.pembangunan_meta = state.data.pembangunan_meta;
        }
    }
    state.data = res;
    _renderedTables = {};
    fillSettingsForm(res.pengaturan || {});
    ensureTabRendered(getActiveAdminTab());
    updateAdminMsgBadge(res.pesan || []);
    updateAdminUmkmPendingBadge(res.umkm_sellers || []);
    if (typeof renderMessages === "function") renderMessages(res.pesan || []);
    if (typeof renderUmkmSellersAdmin === "function") renderUmkmSellersAdmin();
}

async function loadExternalAdminData(forceRefresh, silent) {
    if (_extLoadingPromise && !forceRefresh) return _extLoadingPromise;
    _extLoadingPromise = (async function () {
        try {
            var extRes = await apiPost({
                action: 'getExternalData',
                username: state.username,
                password: state.password,
                forceRefresh: !!forceRefresh
            }, { silent: !!silent, timeoutMs: 45000 });
            if (!state.data) state.data = {};
            if (extRes.apbdes && extRes.apbdes.length) {
                extRes.apbdes.forEach(function (r) {
                    if (!r.jenis || !String(r.jenis).trim()) r.jenis = 'Belanja';
                });
            }
            state.data.apbdes = extRes.apbdes || [];
            state.data.apbdes_meta = extRes.apbdes_meta || { source: 'local' };
            state.data.pembangunan = extRes.pembangunan || [];
            state.data.pembangunan_meta = extRes.pembangunan_meta || { source: 'none' };
            state.data.external_deferred = false;
            _extLoadedThisSession = true;
            _renderedTables['APBDes'] = false;
            if (getActiveAdminTab() === 'apbdes') {
                renderTable('APBDes');
                _renderedTables['APBDes'] = true;
            }
            if (typeof updateApbdesSourceUI === "function") updateApbdesSourceUI();
            if (typeof updateApbdesSummary === "function") updateApbdesSummary();
            if (typeof renderPembangunanAdmin === "function") renderPembangunanAdmin();
            saveAdminLocalCache(state.data);
            return extRes;
        } catch (err) {
            console.warn('Gagal muat data eksternal:', err.message);
            return null;
        } finally {
            _extLoadingPromise = null;
        }
    })();
    return _extLoadingPromise;
}

var _isLoadingAdmin = false;
async function loadAdminData(forceRefresh) {
    if (_isLoadingAdmin) return;
    _isLoadingAdmin = true;
    var isForce = forceRefresh === true;
    var btnRef = document.getElementById('btnRefresh');
    if (btnRef) { btnRef.disabled = true; btnRef.textContent = '⏳ Memuat...'; }

    // 1. Tampilkan INSTAN dari cache lokal (0 detik) saat buka awal
    var hadCache = false;
    if (!isForce) {
        var cached = readAdminLocalCache();
        if (cached && cached.pengaturan) {
            hadCache = true;
            applyAdminDataToUI(cached, false);
        }
    }

    var t0 = Date.now();
    toast(hadCache ? '↻ Menyinkronkan data terbaru...' : '⏳ Memuat data Admin Panel...');
    try {
        // 2. Muat data lokal Website saja (1 Spreadsheet, super cepat, tanpa bentrok request eksternal)
        var res = await apiPost({
            action: 'getAdminData',
            username: state.username,
            password: state.password,
            skipExternal: true,
            forceRefresh: isForce
        }, { silent: hadCache, timeoutMs: 35000 });
        applyAdminDataToUI(res, true);
        saveAdminLocalCache(state.data);
        var dt = ((Date.now() - t0) / 1000).toFixed(1).replace('.', ',');
        toast('Data siap dalam ' + dt + ' dtk ✓');

        // 3. Muat data eksternal (Siskeudes & SPJ) HANYA jika tabnya aktif atau diminta refresh paksa
        var curTab = getActiveAdminTab();
        if (isForce || curTab === 'apbdes' || curTab === 'pembangunan') {
            await loadExternalAdminData(isForce, !isForce);
            if (isForce) toast('Data APBDes & Pembangunan ikut diperbarui ✓');
        }
    } catch (err) {
        toast('Gagal memuat: ' + err.message);
    } finally {
        _isLoadingAdmin = false;
        if (btnRef) { btnRef.disabled = false; btnRef.textContent = '↻ Muat Ulang'; }
    }
}


if (state.gasUrl && state.username && state.password) {
    enterDashboard();
}
