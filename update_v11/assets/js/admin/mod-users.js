/**
 * Modul Tab Kelola Pengguna & Matriks Hak Akses Peran (Lazy-Loaded — Tampilan Minimalis Tabel + Pop-up Modal)
 */
var USER_MENU_LIST = [
    { k: 'umum', l: '⚙️ Umum & Statistik' },
    { k: 'profil', l: '🏛️ Profil & Dusun' },
    { k: 'perangkat', l: '👔 Perangkat Desa' },
    { k: 'bpd', l: '👥 BPD' },
    { k: 'lembaga', l: '🏘️ Lembaga Desa' },
    { k: 'apbdes', l: '💰 APBDes' },
    { k: 'pembangunan', l: '🏗️ Pembangunan' },
    { k: 'produk-hukum', l: '📜 Produk Hukum' },
    { k: 'konten', l: '📋 Layanan & Potensi' },
    { k: 'umkm', l: '🛍️ UMKM & Lapak Desa' },
    { k: 'berita', l: '📰 Berita Desa' },
    { k: 'agenda', l: '📅 Agenda Kegiatan' },
    { k: 'pesan', l: '💬 Pesan Warga' },
    { k: 'users', l: '👤 Kelola Pengguna' },
    { k: 'sistem', l: '🔐 Keamanan & Koneksi' }
];
var ALL_MENU_KEYS = USER_MENU_LIST.map(function (m) { return m.k; });
var USER_ROLE_PRESETS = {
    admin:            { label: '🛡️ Administrator', grp: 'admin', tabs: ALL_MENU_KEYS.slice(), caps: ['settings', 'allnews'] },
    operator:         { label: '💻 Operator Desa', grp: 'perangkat', tabs: ['umum', 'profil', 'perangkat', 'bpd', 'lembaga', 'produk-hukum', 'konten', 'umkm', 'berita', 'agenda', 'pesan'], caps: ['settings'] },
    kaur_keuangan:    { label: '💰 Kaur Keuangan', grp: 'perangkat', tabs: ['apbdes', 'produk-hukum'], caps: ['settings'] },
    kasi_pembangunan: { label: '🏗️ Kasi Pembangunan / TPK', grp: 'perangkat', tabs: ['pembangunan', 'berita', 'agenda'], caps: [] },
    pelayanan:        { label: '📞 Pelayanan & Pengaduan', grp: 'perangkat', tabs: ['konten', 'pesan', 'agenda', 'berita'], caps: ['settings'] },
    bpd:              { label: '👥 BPD', grp: 'lembaga', tabs: ['bpd', 'berita', 'agenda', 'pesan'], caps: [] },
    karang_taruna:    { label: '⚡ Karang Taruna', grp: 'lembaga', tabs: ['umkm', 'berita', 'agenda'], caps: [] },
    pkk:              { label: '👩 TP-PKK', grp: 'lembaga', tabs: ['umkm', 'berita', 'agenda'], caps: [] },
    posyandu:         { label: '🩺 Posyandu', grp: 'lembaga', tabs: ['berita', 'agenda'], caps: [] },
    bumdes:           { label: '🏪 BUMDes', grp: 'lembaga', tabs: ['lembaga', 'umkm', 'berita', 'agenda'], caps: [] },
    kdmp:             { label: '🏬 KDMP (Koperasi Merah Putih)', grp: 'lembaga', tabs: ['lembaga', 'umkm', 'berita', 'agenda'], caps: [] },
    kustom:           { label: '🎛️ Peran Kustom', grp: 'kustom', tabs: ['berita', 'agenda'], caps: [] }
};

var usersFilterGroup = 'semua';
var _userModalEditIdx = -1;
var _userModalCustomTabs = '';
var _userModalCustomCaps = '';

function setUsersFilter(grp) {
    usersFilterGroup = grp || 'semua';
    document.querySelectorAll('#usersFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.uf === usersFilterGroup);
    });
    renderUsersManager();
}

function getEffectiveUserTabs(row) {
    var role = String((row && row.role) || 'operator').toLowerCase();
    if (role === 'admin') return ALL_MENU_KEYS.slice();
    var raw = String((row && row.custom_tabs) || '').trim();
    if (raw) {
        return raw.split(',').map(function (x) { return x.trim(); }).filter(function (x) {
            return ALL_MENU_KEYS.indexOf(x) !== -1;
        });
    }
    var pr = USER_ROLE_PRESETS[role] || USER_ROLE_PRESETS.kustom;
    return pr.tabs.slice();
}

function getEffectiveUserCaps(row) {
    var role = String((row && row.role) || 'operator').toLowerCase();
    if (role === 'admin') return ['settings', 'allnews'];
    var raw = String((row && row.custom_caps) || '').trim();
    if (raw) {
        if (raw.toLowerCase() === 'none') return [];
        return raw.split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
    }
    var pr = USER_ROLE_PRESETS[role] || USER_ROLE_PRESETS.kustom;
    return pr.caps.slice();
}

function toggleUsrPwVis(inputId, btn) {
    var inp = document.getElementById(inputId);
    if (!inp) return;
    var show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.textContent = show ? '🙈' : '👁️';
}

function addUserRow() {
    openUserModal(-1);
}

function ensureUserModalRoleOptions() {
    var sel = document.getElementById('umRole');
    if (!sel || sel.options.length) return;
    sel.innerHTML = Object.keys(USER_ROLE_PRESETS).map(function (rk) {
        return '<option value="' + rk + '">' + USER_ROLE_PRESETS[rk].label + '</option>';
    }).join('');
}

function openUserModal(idx) {
    ensureUserModalRoleOptions();
    var list = (state.data && state.data.users) || [];
    var targetIdx = typeof idx === 'number' ? idx : -1;
    var row = (targetIdx >= 0 && list[targetIdx]) ? list[targetIdx] : null;
    _userModalEditIdx = row ? targetIdx : -1;

    var titleEl = document.getElementById('userModalTitle');
    var subEl = document.getElementById('userModalSub');
    var saveBtn = document.getElementById('btnSaveUserModal');
    if (titleEl) titleEl.textContent = row ? '✏️ Edit Pengguna' : '➕ Tambah Pengguna Baru';
    if (subEl) subEl.textContent = row
        ? 'Perbarui data akun atau peran hak akses lalu klik Simpan Perubahan.'
        : 'Isi nama, username, password, dan pilih peran pengguna lalu klik Simpan Pengguna.';
    if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = row ? '💾 Simpan Perubahan' : '💾 Simpan Pengguna';
    }

    var namaEl = document.getElementById('umNama');
    var unEl = document.getElementById('umUsername');
    var pwEl = document.getElementById('umPassword');
    var pwEye = document.getElementById('umPwEye');
    var stEl = document.getElementById('umStatus');
    var roleEl = document.getElementById('umRole');

    var role = row ? String(row.role || 'operator').toLowerCase() : 'operator';
    if (!USER_ROLE_PRESETS[role]) role = 'kustom';

    if (namaEl) namaEl.value = row ? (row.nama || '') : '';
    if (unEl) unEl.value = row ? (row.username || '') : '';
    if (pwEl) {
        pwEl.value = row ? (row.password || '') : '';
        pwEl.type = 'password';
    }
    if (pwEye) pwEye.textContent = '👁️';
    if (stEl) stEl.value = (row && String(row.status || 'Aktif').toLowerCase() === 'nonaktif') ? 'Nonaktif' : 'Aktif';
    if (roleEl) roleEl.value = role;

    _userModalCustomTabs = row ? String(row.custom_tabs || '').trim() : '';
    _userModalCustomCaps = row ? String(row.custom_caps || '').trim() : '';

    var drawer = document.getElementById('umPermDrawer');
    var shouldOpenPerms = role === 'kustom' || (role !== 'admin' && (!!_userModalCustomTabs || !!_userModalCustomCaps));
    if (drawer) drawer.classList.toggle('hidden', !shouldOpenPerms);
    renderUserModalPerms();

    var modal = document.getElementById('userModal');
    if (modal) modal.classList.add('open');
    setTimeout(function () {
        if (namaEl) namaEl.focus();
    }, 60);
}

function closeUserModal() {
    var modal = document.getElementById('userModal');
    if (modal) modal.classList.remove('open');
    _userModalEditIdx = -1;
}

function toggleUserModalPermsDrawer() {
    var drawer = document.getElementById('umPermDrawer');
    if (!drawer) return;
    drawer.classList.toggle('hidden');
    var caret = document.getElementById('umPermCaret');
    if (caret) caret.textContent = drawer.classList.contains('hidden') ? 'Sesuaikan ▾' : 'Tutup ▴';
}

function onUserModalRoleChange() {
    var role = (document.getElementById('umRole') || {}).value || 'operator';
    if (role === 'kustom') {
        var curTabs = getEffectiveUserTabs({ role: role, custom_tabs: _userModalCustomTabs });
        var curCaps = getEffectiveUserCaps({ role: role, custom_caps: _userModalCustomCaps });
        _userModalCustomTabs = curTabs.join(',');
        _userModalCustomCaps = curCaps.length ? curCaps.join(',') : 'none';
        var drawer = document.getElementById('umPermDrawer');
        if (drawer) drawer.classList.remove('hidden');
    } else {
        _userModalCustomTabs = '';
        _userModalCustomCaps = '';
    }
    renderUserModalPerms();
}

function renderUserModalPerms() {
    var role = (document.getElementById('umRole') || {}).value || 'operator';
    var isAdm = role === 'admin';
    var pseudoRow = { role: role, custom_tabs: _userModalCustomTabs, custom_caps: _userModalCustomCaps };
    var effTabs = getEffectiveUserTabs(pseudoRow);
    var effCaps = getEffectiveUserCaps(pseudoRow);
    var hasCustom = !isAdm && (!!_userModalCustomTabs || !!_userModalCustomCaps);

    var lbl = document.getElementById('umPermSummaryLbl');
    if (lbl) {
        lbl.innerHTML = '🔐 Hak Akses Menu: <strong>' +
            (isAdm ? 'Akses Penuh (Semua Menu)' : (effTabs.length + ' menu aktif' + (hasCustom ? ' • Disesuaikan' : ' • Bawaan Peran'))) +
            '</strong>';
    }
    var drawer = document.getElementById('umPermDrawer');
    var caret = document.getElementById('umPermCaret');
    if (caret && drawer) caret.textContent = drawer.classList.contains('hidden') ? 'Sesuaikan ▾' : 'Tutup ▴';

    var qBox = document.getElementById('umPermQuickActs');
    if (qBox) {
        qBox.innerHTML = isAdm
            ? '<span style="font-size:.76rem;color:var(--primary);font-weight:700">Administrator otomatis memiliki akses penuh ke semua menu.</span>'
            : '<button type="button" class="btn sm" onclick="setUserModalAllTabs(true)">✓ Centang Semua Konten</button>' +
              '<button type="button" class="btn sm" onclick="setUserModalAllTabs(false)">↺ Reset Bawaan Peran</button>';
    }

    var grid = document.getElementById('umPermGrid');
    if (grid) {
        grid.innerHTML = USER_MENU_LIST.map(function (m) {
            var checked = isAdm || effTabs.indexOf(m.k) !== -1;
            return '<label class="usr-perm-chk' + (checked ? ' checked' : '') + (isAdm ? ' locked' : '') + '">' +
                '<input type="checkbox"' + (checked ? ' checked' : '') + (isAdm ? ' disabled' : ' onchange="toggleUserModalPerm(\'' + m.k + '\',this.checked)"') + '>' +
                '<span>' + m.l + '</span></label>';
        }).join('');
    }

    var capsRow = document.getElementById('umCapsRow');
    if (capsRow) {
        var capSet = isAdm || effCaps.indexOf('settings') !== -1;
        var capNews = isAdm || effCaps.indexOf('allnews') !== -1;
        capsRow.innerHTML =
            '<label class="usr-perm-chk' + (capSet ? ' checked' : '') + (isAdm ? ' locked' : '') + '">' +
            '<input type="checkbox"' + (capSet ? ' checked' : '') + (isAdm ? ' disabled' : ' onchange="toggleUserModalCap(\'settings\',this.checked)"') + '>' +
            '<span>⚙️ Boleh simpan pengaturan di menu yang diakses</span></label>' +
            '<label class="usr-perm-chk' + (capNews ? ' checked' : '') + (isAdm ? ' locked' : '') + '">' +
            '<input type="checkbox"' + (capNews ? ' checked' : '') + (isAdm ? ' disabled' : ' onchange="toggleUserModalCap(\'allnews\',this.checked)"') + '>' +
            '<span>📰 Boleh edit/hapus semua berita (bukan hanya berita sendiri)</span></label>';
    }
}

function toggleUserModalPerm(tabKey, checked) {
    var role = (document.getElementById('umRole') || {}).value || 'operator';
    if (role === 'admin') return;
    var tabs = getEffectiveUserTabs({ role: role, custom_tabs: _userModalCustomTabs });
    var pos = tabs.indexOf(tabKey);
    if (checked && pos === -1) tabs.push(tabKey);
    if (!checked && pos !== -1) tabs.splice(pos, 1);
    _userModalCustomTabs = tabs.join(',');
    renderUserModalPerms();
}

function toggleUserModalCap(capKey, checked) {
    var role = (document.getElementById('umRole') || {}).value || 'operator';
    if (role === 'admin') return;
    var caps = getEffectiveUserCaps({ role: role, custom_caps: _userModalCustomCaps });
    var pos = caps.indexOf(capKey);
    if (checked && pos === -1) caps.push(capKey);
    if (!checked && pos !== -1) caps.splice(pos, 1);
    _userModalCustomCaps = caps.length ? caps.join(',') : 'none';
    renderUserModalPerms();
}

function setUserModalAllTabs(selectAll) {
    var role = (document.getElementById('umRole') || {}).value || 'operator';
    if (role === 'admin') return;
    if (selectAll) {
        _userModalCustomTabs = ALL_MENU_KEYS.filter(function (k) { return k !== 'users' && k !== 'sistem'; }).join(',');
    } else {
        _userModalCustomTabs = '';
        _userModalCustomCaps = '';
    }
    renderUserModalPerms();
}

async function submitUserModal() {
    var nama = (document.getElementById('umNama').value || '').trim();
    var username = (document.getElementById('umUsername').value || '').trim();
    var password = (document.getElementById('umPassword').value || '').trim();
    var status = (document.getElementById('umStatus').value || 'Aktif');
    var role = (document.getElementById('umRole').value || 'operator');

    if (!nama) {
        toast('Nama lengkap / unit wajib diisi.');
        document.getElementById('umNama').focus();
        return;
    }
    if (!username || /\s/.test(username)) {
        toast('Username wajib diisi tanpa spasi.');
        document.getElementById('umUsername').focus();
        return;
    }
    if (password.length < 4) {
        toast('Password minimal 4 karakter.');
        document.getElementById('umPassword').focus();
        return;
    }

    if (!state.data) state.data = {};
    if (!Array.isArray(state.data.users)) state.data.users = [];
    var list = state.data.users;
    var unLow = username.toLowerCase();
    for (var i = 0; i < list.length; i++) {
        if (i === _userModalEditIdx) continue;
        if (String((list[i] && list[i].username) || '').trim().toLowerCase() === unLow) {
            toast('Username "' + username + '" sudah dipakai akun lain!');
            document.getElementById('umUsername').focus();
            return;
        }
    }

    var isEdit = _userModalEditIdx >= 0 && !!list[_userModalEditIdx];
    var backup = list.map(function (x) { return Object.assign({}, x); });
    if (isEdit) {
        var cur = list[_userModalEditIdx];
        cur.nama = nama;
        cur.username = username;
        cur.password = password;
        cur.status = status;
        cur.role = role;
        cur.custom_tabs = role === 'admin' ? '' : _userModalCustomTabs;
        cur.custom_caps = role === 'admin' ? '' : _userModalCustomCaps;
    } else {
        list.unshift({
            id: 'USR-' + Date.now(),
            username: username,
            password: password,
            nama: nama,
            role: role,
            status: status,
            last_login: '',
            custom_tabs: role === 'admin' ? '' : _userModalCustomTabs,
            custom_caps: role === 'admin' ? '' : _userModalCustomCaps
        });
    }

    var btn = document.getElementById('btnSaveUserModal');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Menyimpan...'; }
    try {
        await saveUsersTable();
        closeUserModal();
        renderUsersManager();
    } catch (err) {
        state.data.users = backup;
        renderUsersManager();
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = isEdit ? '💾 Simpan Perubahan' : '💾 Simpan Pengguna'; }
    }
}

async function quickToggleUserStatus(idx) {
    var list = (state.data && state.data.users) || [];
    var u = list[idx];
    if (!u) return;
    var nextSt = String(u.status || 'Aktif').toLowerCase() === 'nonaktif' ? 'Aktif' : 'Nonaktif';
    if (!confirm((nextSt === 'Nonaktif' ? 'Nonaktifkan' : 'Aktifkan kembali') + ' akun "' + (u.nama || u.username) + '"?')) return;
    var prev = u.status;
    u.status = nextSt;
    renderUsersManager();
    try {
        await saveUsersTable();
    } catch (err) {
        u.status = prev;
        renderUsersManager();
    }
}

async function delUserRow(idx) {
    var list = (state.data && state.data.users) || [];
    var u = list[idx];
    if (!u) return;
    if (!confirm('Hapus akun pengguna "' + (u.nama || u.username || ('#' + (idx + 1))) + '" secara permanen?')) return;
    var removed = list.splice(idx, 1)[0];
    renderUsersManager();
    try {
        await saveUsersTable();
    } catch (err) {
        list.splice(idx, 0, removed);
        renderUsersManager();
    }
}

async function saveUsersTable() {
    var list = (state.data && state.data.users) || [];
    var seen = {};
    for (var i = 0; i < list.length; i++) {
        var r = list[i] || {};
        var un = String(r.username || '').trim().toLowerCase();
        var pw = String(r.password || '').trim();
        if (!un || !pw) {
            toast('Pengguna #' + (i + 1) + ': Username dan password wajib diisi!');
            throw new Error('Data pengguna tidak lengkap.');
        }
        if (seen[un]) {
            toast('Username "' + r.username + '" ganda! Setiap pengguna harus punya username unik.');
            throw new Error('Username ganda.');
        }
        seen[un] = true;
    }
    await saveTableData('Users');
}

function updateUsersSummary() {
    var box = document.getElementById('usersSummary');
    if (!box) return;
    var list = (state.data && state.data.users) || [];
    var aktif = 0, nonaktif = 0, admCnt = 0;
    list.forEach(function (r) {
        if (String(r.status || 'Aktif').toLowerCase() === 'nonaktif') nonaktif++;
        else aktif++;
        if (String(r.role || '').toLowerCase() === 'admin') admCnt++;
    });
    box.innerHTML =
        '<span class="usr-stat-chip">👥 Total <strong>' + list.length + '</strong></span>' +
        '<span class="usr-stat-chip ok">✅ Aktif <strong>' + aktif + '</strong></span>' +
        '<span class="usr-stat-chip off">⛔ Nonaktif <strong>' + nonaktif + '</strong></span>' +
        '<span class="usr-stat-chip adm">🛡️ Admin <strong>' + admCnt + '</strong></span>';
}

function renderUsersManager() {
    var box = document.getElementById('list-Users');
    if (!box) return;
    var list = (state.data && state.data.users) || [];
    updateUsersSummary();

    var grpCounts = { semua: list.length, admin: 0, perangkat: 0, lembaga: 0, kustom: 0 };
    list.forEach(function (r) {
        var rl = String((r && r.role) || 'operator').toLowerCase();
        var pr = USER_ROLE_PRESETS[rl] || USER_ROLE_PRESETS.kustom;
        if (grpCounts[pr.grp] !== undefined) grpCounts[pr.grp]++;
        if (pr.grp !== 'kustom' && !!String((r && r.custom_tabs) || '').trim()) grpCounts.kustom++;
    });
    document.querySelectorAll('#usersFilterBar .apb-pill').forEach(function (b) {
        var f = b.dataset.uf;
        var base = b.dataset.baseLabel;
        if (!base) {
            base = b.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
            b.dataset.baseLabel = base;
        }
        b.textContent = base + ' (' + (grpCounts[f] || 0) + ')';
        b.classList.toggle('active', f === usersFilterGroup);
    });

    var qEl = document.getElementById('usersSearchInp');
    var q = qEl ? String(qEl.value || '').trim().toLowerCase() : '';

    var entries = list.map(function (row, idx) { return { row: row, idx: idx }; });
    if (usersFilterGroup !== 'semua') {
        entries = entries.filter(function (e) {
            var rl = String(e.row.role || 'operator').toLowerCase();
            var pr = USER_ROLE_PRESETS[rl] || USER_ROLE_PRESETS.kustom;
            return pr.grp === usersFilterGroup || (usersFilterGroup === 'kustom' && !!String(e.row.custom_tabs || '').trim());
        });
    }
    if (q) {
        entries = entries.filter(function (e) {
            var r = e.row || {};
            var rl = String(r.role || 'operator').toLowerCase();
            var pr = USER_ROLE_PRESETS[rl] || USER_ROLE_PRESETS.kustom;
            var hay = [r.nama || '', r.username || '', pr.label || '', r.status || ''].join(' ').toLowerCase();
            return hay.indexOf(q) !== -1;
        });
    }

    var pill = document.getElementById('usersCountPill');
    if (pill) {
        pill.textContent = (entries.length === list.length)
            ? (list.length + ' Akun')
            : ('Menampilkan ' + entries.length + ' / ' + list.length + ' Akun');
    }

    if (!entries.length) {
        box.innerHTML =
            '<div class="row-item" style="text-align:center;padding:24px 16px">' +
            '<p style="color:var(--muted);margin:0 0 10px">Tidak ada pengguna pada filter ini.</p>' +
            '<button type="button" class="btn sm p" onclick="openUserModal(-1)">➕ Tambah Pengguna</button>' +
            '</div>';
        return;
    }

    var rowsHtml = entries.map(function (e) {
        var r = e.row || {};
        var idx = e.idx;
        var role = String(r.role || 'operator').toLowerCase();
        var pr = USER_ROLE_PRESETS[role] || USER_ROLE_PRESETS.kustom;
        var isAdm = role === 'admin';
        var isInactive = String(r.status || 'Aktif').toLowerCase() === 'nonaktif';
        var effTabs = getEffectiveUserTabs(r);
        var hasCustom = !isAdm && (!!String(r.custom_tabs || '').trim() || !!String(r.custom_caps || '').trim());
        var initials = String(r.nama || r.username || 'U').trim().charAt(0).toUpperCase();

        return '<tr class="' + (isInactive ? 'usr-row-off' : '') + '">' +
            '<td>' +
                '<div class="usr-row-user">' +
                    '<span class="usr-avatar-sm">' + esc(initials) + '</span>' +
                    '<div style="min-width:0">' +
                        '<div class="usr-row-name">' + esc(r.nama || '(Tanpa Nama)') + '</div>' +
                        '<div class="usr-row-un">@' + esc(r.username || '-') + '</div>' +
                    '</div>' +
                '</div>' +
            '</td>' +
            '<td>' +
                '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">' +
                    '<span class="usr-role-pill">' + esc(pr.label) + '</span>' +
                    '<span class="usr-perm-pill">' + (isAdm ? 'Semua Menu' : (effTabs.length + ' Menu')) + '</span>' +
                    (hasCustom ? '<span class="usr-perm-pill custom">Kustom</span>' : '') +
                '</div>' +
            '</td>' +
            '<td>' +
                '<button type="button" class="usr-st-btn ' + (isInactive ? 'off' : 'ok') + '" title="Klik untuk ubah status aktif/nonaktif" onclick="quickToggleUserStatus(' + idx + ')">' +
                    (isInactive ? '○ Nonaktif' : '● Aktif') +
                '</button>' +
            '</td>' +
            '<td class="usr-col-login">' + esc(r.last_login || '—') + '</td>' +
            '<td style="text-align:right;white-space:nowrap">' +
                '<button type="button" class="btn sm" onclick="openUserModal(' + idx + ')">✏️ Edit</button> ' +
                '<button type="button" class="btn sm d" title="Hapus pengguna" onclick="delUserRow(' + idx + ')">🗑️</button>' +
            '</td>' +
        '</tr>';
    }).join('');

    box.innerHTML =
        '<div class="lem-tbl-wrap">' +
            '<table class="lem-tbl usr-tbl">' +
                '<thead><tr>' +
                    '<th>Pengguna</th>' +
                    '<th>Peran &amp; Akses</th>' +
                    '<th>Status</th>' +
                    '<th class="usr-col-login">Login Terakhir</th>' +
                    '<th style="text-align:right">Aksi</th>' +
                '</tr></thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
            '</table>' +
        '</div>';
}
