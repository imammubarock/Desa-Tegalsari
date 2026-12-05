/**
 * Modul Tab Kelola Pengguna & Matriks Hak Akses Peran (Lazy-Loaded)
 */
// === KELOLA PENGGUNA & HAK AKSES PERAN (KHUSUS ADMINISTRATOR) ===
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
    admin:            { label: '🛡️ Administrator (Akses Penuh)', grp: 'admin', tabs: ALL_MENU_KEYS.slice(), caps: ['settings', 'allnews'] },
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
    kustom:           { label: '🎛️ Peran Kustom (Atur Sendiri)', grp: 'kustom', tabs: ['berita', 'agenda'], caps: [] }
};


var usersFilterGroup = 'semua';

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
function onUserFieldChange(idx, field, val) {
    var list = (state.data && state.data.users) || [];
    if (!list[idx]) return;
    list[idx][field] = val;
    if (field === 'role') {
        // Saat peran diganti, otomatis reset custom_tabs & custom_caps ke bawaan peran baru
        if (val === 'kustom') {
            var curTabs = getEffectiveUserTabs(list[idx]);
            var curCaps = getEffectiveUserCaps(list[idx]);
            list[idx].custom_tabs = curTabs.join(',');
            list[idx].custom_caps = curCaps.length ? curCaps.join(',') : 'none';
        } else {
            list[idx].custom_tabs = '';
            list[idx].custom_caps = '';
        }
        renderUsersManager();
    } else if (field === 'status' || field === 'nama' || field === 'username') {
        updateUsersSummary();
    }
}
function toggleUserTabPerm(idx, tabKey, checked) {
    var list = (state.data && state.data.users) || [];
    var row = list[idx];
    if (!row || String(row.role || '').toLowerCase() === 'admin') return;
    var tabs = getEffectiveUserTabs(row);
    var pos = tabs.indexOf(tabKey);
    if (checked && pos === -1) tabs.push(tabKey);
    if (!checked && pos !== -1) tabs.splice(pos, 1);
    row.custom_tabs = tabs.join(',');
    renderUsersManager();
}
function toggleUserCapPerm(idx, capKey, checked) {
    var list = (state.data && state.data.users) || [];
    var row = list[idx];
    if (!row || String(row.role || '').toLowerCase() === 'admin') return;
    var caps = getEffectiveUserCaps(row);
    var pos = caps.indexOf(capKey);
    if (checked && pos === -1) caps.push(capKey);
    if (!checked && pos !== -1) caps.splice(pos, 1);
    row.custom_caps = caps.length ? caps.join(',') : 'none';
    renderUsersManager();
}
function setAllUserTabs(idx, selectAll) {
    var list = (state.data && state.data.users) || [];
    var row = list[idx];
    if (!row || String(row.role || '').toLowerCase() === 'admin') return;
    if (selectAll) {
        row.custom_tabs = ALL_MENU_KEYS.filter(function (k) { return k !== 'users' && k !== 'sistem'; }).join(',');
    } else {
        row.custom_tabs = '';
        row.custom_caps = '';
    }
    renderUsersManager();
}
function toggleUsrPwVis(inputId, btn) {
    var inp = document.getElementById(inputId);
    if (!inp) return;
    var show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.textContent = show ? '🙈' : '👁️';
}
function addUserRow() {
    if (!state.data) return;
    if (!Array.isArray(state.data.users)) state.data.users = [];
    state.data.users.unshift({
        id: 'USR-' + Date.now(),
        username: '',
        password: '',
        nama: '',
        role: 'operator',
        status: 'Aktif',
        last_login: '',
        custom_tabs: '',
        custom_caps: ''
    });
    usersFilterGroup = 'semua';
    document.querySelectorAll('#usersFilterBar .apb-pill').forEach(function (b) {
        b.classList.toggle('active', b.dataset.uf === 'semua');
    });
    renderUsersManager();
    toast('Baris pengguna baru ditambahkan — isi username, password & perannya lalu klik Simpan Pengguna.');
}
function delUserRow(idx) {
    var list = (state.data && state.data.users) || [];
    var u = list[idx];
    if (!u) return;
    if (!confirm('Hapus pengguna "' + (u.nama || u.username || ('#' + (idx + 1))) + '"?')) return;
    list.splice(idx, 1);
    renderUsersManager();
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
            return;
        }
        if (seen[un]) {
            toast('Username "' + r.username + '" ganda! Setiap pengguna harus punya username unik.');
            return;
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
        '<div class="apb-kpi-box"><small>Total Pengguna</small><strong>' + list.length + ' Akun</strong><span>Tersimpan di sheet Users</span></div>' +
        '<div class="apb-kpi-box"><small>Akun Aktif</small><strong>' + aktif + ' Akun</strong><span>Dapat login ke panel</span></div>' +
        '<div class="apb-kpi-box"><small>Dinonaktifkan</small><strong>' + nonaktif + ' Akun</strong><span>Login diblokir sementara</span></div>' +
        '<div class="apb-kpi-box"><small>Administrator</small><strong>' + admCnt + ' Akun</strong><span>+ Akun Master Pengaturan</span></div>';
}
function renderUsersManager() {
    var box = document.getElementById('list-Users');
    if (!box) return;
    var list = (state.data && state.data.users) || [];
    updateUsersSummary();

    var entries = list.map(function (row, idx) { return { row: row, idx: idx }; });
    if (usersFilterGroup !== 'semua') {
        entries = entries.filter(function (e) {
            var rl = String(e.row.role || 'operator').toLowerCase();
            var pr = USER_ROLE_PRESETS[rl] || USER_ROLE_PRESETS.kustom;
            return pr.grp === usersFilterGroup || (usersFilterGroup === 'kustom' && !!String(e.row.custom_tabs || '').trim());
        });
    }

    if (!entries.length) {
        box.innerHTML = '<p style="color:var(--muted);margin:0">Belum ada pengguna pada kategori ini. Klik <b>+ Tambah Pengguna</b> untuk membuat akun baru.</p>';
        return;
    }

    box.innerHTML = entries.map(function (e) {
        var r = e.row, idx = e.idx;
        var role = String(r.role || 'operator').toLowerCase();
        var pr = USER_ROLE_PRESETS[role] || USER_ROLE_PRESETS.kustom;
        var isAdm = role === 'admin';
        var isInactive = String(r.status || 'Aktif').toLowerCase() === 'nonaktif';
        var effTabs = getEffectiveUserTabs(r);
        var effCaps = getEffectiveUserCaps(r);
        var hasCustom = !isAdm && (!!String(r.custom_tabs || '').trim() || !!String(r.custom_caps || '').trim());
        var initials = String(r.nama || r.username || 'U').trim().charAt(0).toUpperCase();
        var pwId = 'usr_pw_' + idx;

        var roleOpts = Object.keys(USER_ROLE_PRESETS).map(function (rk) {
            return '<option value="' + rk + '"' + (role === rk ? ' selected' : '') + '>' + USER_ROLE_PRESETS[rk].label + '</option>';
        }).join('');

        var menuChecks = USER_MENU_LIST.map(function (m) {
            var isChecked = isAdm || effTabs.indexOf(m.k) !== -1;
            return '<label class="usr-perm-chk' + (isChecked ? ' checked' : '') + (isAdm ? ' locked' : '') + '">' +
                '<input type="checkbox"' + (isChecked ? ' checked' : '') + (isAdm ? ' disabled' : ' onchange="toggleUserTabPerm(' + idx + ',\'' + m.k + '\',this.checked)"') + '>' +
                '<span>' + m.l + '</span></label>';
        }).join('');

        var capSet = isAdm || effCaps.indexOf('settings') !== -1;
        var capNews = isAdm || effCaps.indexOf('allnews') !== -1;

        return '<div class="usr-card' + (isInactive ? ' inactive' : '') + '">' +
            '<div class="usr-head">' +
            '<div class="usr-ident">' +
            '<div class="usr-avatar">' + esc(initials) + '</div>' +
            '<div style="min-width:0">' +
            '<span class="usr-meta-title">' + esc(r.nama || '(Pengguna Baru)') + '</span>' +
            '<span class="usr-meta-sub">@' + esc(r.username || 'belum_diisi') + ' • ' + esc(pr.label) +
            (r.last_login ? ' • Login terakhir: ' + esc(r.last_login) : '') + '</span>' +
            '</div></div>' +
            '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
            (hasCustom ? '<span class="status-pill" style="background:rgba(233,162,59,.22);color:#b4690e">🎛️ Izin Disesuaikan</span>' : '') +
            '<span class="status-pill ' + (isInactive ? '' : 'Selesai') + '">' + (isInactive ? '⛔ Nonaktif' : '✅ Aktif') + '</span>' +
            '<button type="button" class="btn sm d" onclick="delUserRow(' + idx + ')">Hapus</button>' +
            '</div></div>' +

            '<div class="row-grid">' +
            '<div class="field" style="margin:0"><label>Nama Lengkap / Unit</label>' +
            '<input value="' + esc(r.nama || '') + '" placeholder="Contoh: Imam Mubarok" oninput="onUserFieldChange(' + idx + ',\'nama\',this.value)"></div>' +
            '<div class="field" style="margin:0"><label>Username Login</label>' +
            '<input value="' + esc(r.username || '') + '" placeholder="tanpa spasi, mis. kaur_keu" oninput="onUserFieldChange(' + idx + ',\'username\',this.value)"></div>' +
            '<div class="field" style="margin:0"><label>Password Login</label>' +
            '<div class="usr-pw-wrap"><input id="' + pwId + '" type="password" value="' + esc(r.password || '') + '" placeholder="Minimal 6 karakter" oninput="onUserFieldChange(' + idx + ',\'password\',this.value)">' +
            '<button type="button" class="usr-pw-eye" onclick="toggleUsrPwVis(\'' + pwId + '\',this)" title="Tampilkan/sembunyikan password">👁️</button></div></div>' +
            '<div class="field" style="margin:0"><label>Status Akun</label>' +
            '<select onchange="onUserFieldChange(' + idx + ',\'status\',this.value)">' +
            '<option value="Aktif"' + (!isInactive ? ' selected' : '') + '>✅ Aktif</option>' +
            '<option value="Nonaktif"' + (isInactive ? ' selected' : '') + '>⛔ Nonaktif</option></select></div>' +
            '<div class="field" style="margin:0;grid-column:1 / -1"><label>Peran (Role Preset)</label>' +
            '<select onchange="onUserFieldChange(' + idx + ',\'role\',this.value)">' + roleOpts + '</select></div>' +
            '</div>' +

            '<div class="usr-perm-box">' +
            '<div class="usr-perm-head">' +
            '<strong>🔐 Hak Akses Menu (' + (isAdm ? 'Semua Menu — Akses Penuh' : effTabs.length + ' menu aktif') + ')</strong>' +
            (isAdm
                ? '<span style="font-size:.75rem;color:var(--primary);font-weight:700">Administrator otomatis mendapat semua akses</span>'
                : '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
                  '<button type="button" class="btn sm" onclick="setAllUserTabs(' + idx + ',true)">✓ Centang Semua Menu Konten</button>' +
                  '<button type="button" class="btn sm" onclick="setAllUserTabs(' + idx + ',false)">↺ Reset Bawaan Peran</button></div>') +
            '</div>' +
            '<div class="usr-perm-grid">' + menuChecks + '</div>' +
            '<div class="usr-caps-row">' +
            '<label class="usr-perm-chk' + (capSet ? ' checked' : '') + (isAdm ? ' locked' : '') + '">' +
            '<input type="checkbox"' + (capSet ? ' checked' : '') + (isAdm ? ' disabled' : ' onchange="toggleUserCapPerm(' + idx + ',\'settings\',this.checked)"') + '>' +
            '<span>⚙️ Boleh simpan pengaturan di menu yang diakses</span></label>' +
            '<label class="usr-perm-chk' + (capNews ? ' checked' : '') + (isAdm ? ' locked' : '') + '">' +
            '<input type="checkbox"' + (capNews ? ' checked' : '') + (isAdm ? ' disabled' : ' onchange="toggleUserCapPerm(' + idx + ',\'allnews\',this.checked)"') + '>' +
            '<span>📰 Boleh edit/hapus semua berita (tidak hanya berita sendiri)</span></label>' +
            '</div></div>' +
            '</div>';
    }).join('');
}

