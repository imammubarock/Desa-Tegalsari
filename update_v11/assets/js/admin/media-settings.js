/**
 * Pengaturan Website, Tema Warna, Pratinjau Ticker & Upload Media/PDF ke Google Drive.
 */
function updateAdminTickerPreview() {
    var box = document.getElementById('admTickerPrev');
    var track = document.getElementById('admTickerTrack');
    var aktif = (document.getElementById('inp_ticker_aktif') || {}).value || 'ya';
    var speed = (document.getElementById('inp_ticker_speed') || {}).value || 'normal';
    var teks = (document.getElementById('inp_ticker_teks') || {}).value || '';
    if (!box || !track) return;
    var lines = teks.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    box.style.opacity = (aktif === 'tidak' || !lines.length) ? '.45' : '1';
    if (!lines.length) {
        track.style.animation = 'none';
        track.innerHTML = '<span style="color:var(--muted);font-weight:500">Kosong — info berjalan tidak akan tampil di website sebelum diisi.</span>';
        return;
    }
    var spdMap = { lambat: 38, normal: 26, cepat: 18 };
    var dur = Math.max(14, Math.round((spdMap[speed] || 26) * Math.max(0.85, lines.join(' ').length / 180)));
    track.style.animation = '';
    track.style.setProperty('--adm-tk-dur', dur + 's');
    var grp = '<div class="adm-ticker-grp">' + lines.map(function (ln) {
        return '<span>' + esc(ln) + '</span><span class="adm-ticker-sep">◆</span>';
    }).join('') + '</div>';
    track.innerHTML = grp + grp;
}

function fillSettingsForm(map) {
    document.querySelectorAll('[data-set]').forEach(function (el) {
        var k = el.dataset.set;
        el.value = map[k] !== undefined ? map[k] : '';
    });
    var tkAkt = document.getElementById('inp_ticker_aktif');
    var tkSpd = document.getElementById('inp_ticker_speed');
    if (tkAkt && !tkAkt.value) tkAkt.value = 'ya';
    if (tkSpd && !tkSpd.value) tkSpd.value = 'normal';
    updateAdminTickerPreview();
    document.getElementById('prev_logo_url').src = map.logo_url || 'logo-desa-tegalsari.png';
    document.getElementById('prev_foto_kades').src = map.foto_kades || AVATAR_SVG;
    renderSlidePreviews();
    syncPerdesPreview();
    applyColorPalette(map.theme_preset || 'zamrud', map.theme_primary || '', map.theme_accent || '', map.theme_bg || '', true, map.theme_header || '', map.theme_card || '');
}

function syncPerdesPreview() {
    var inp = document.getElementById('inp_apbdes_perdes_url');
    var btn = document.getElementById('btnPreviewPerdes');
    if (!inp || !btn) return;
    var u = (inp.value || '').trim();
    if (u) {
        btn.href = u;
        btn.classList.remove('hidden');
    } else {
        btn.classList.add('hidden');
    }
}

async function uploadPerdesPdf(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
        toast('Ukuran PDF maksimal 8 MB. Untuk file lebih besar, upload manual ke Google Drive lalu tempel tautannya.');
        input.value = '';
        return;
    }
    toast('Mengupload PDF Perdes ke Google Drive...');
    try {
        var dataUrl = await new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onerror = function () { reject(new Error('Gagal membaca file PDF.')); };
            reader.onload = function (ev) { resolve(ev.target.result); };
            reader.readAsDataURL(file);
        });
        var res = await apiPost({
            action: 'uploadDocument',
            username: state.username,
            password: state.password,
            filename: file.name,
            mimeType: file.type || 'application/pdf',
            base64: dataUrl
        });
        document.getElementById('inp_apbdes_perdes_url').value = res.url;
        syncPerdesPreview();
        toast('PDF Perdes terupload ✓ (klik Simpan Dokumen Perdes untuk menerapkan)');
    } catch (err) {
        toast('Gagal upload PDF: ' + err.message);
    } finally {
        input.value = '';
    }
}

function compressImage(file, maxW, keepPng) {
    return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onerror = function () { reject(new Error('Gagal membaca file gambar.')); };
        reader.onload = function (ev) {
            var img = new Image();
            img.onerror = function () { reject(new Error('File bukan gambar yang valid.')); };
            img.onload = function () {
                var w = img.width, h = img.height;
                if (w > maxW) {
                    h = Math.round(h * (maxW / w));
                    w = maxW;
                }
                var canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                var isPng = keepPng && file.type === 'image/png';
                var mime = isPng ? 'image/png' : 'image/jpeg';
                var dataUrl = canvas.toDataURL(mime, 0.82);
                resolve({ base64: dataUrl, mimeType: mime, filename: file.name });
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });
}

async function uploadFileToGas(file, maxW, keepPng) {
    var comp = await compressImage(file, maxW || 800, !!keepPng);
    var res = await apiPost({
        action: 'uploadImage',
        username: state.username,
        password: state.password,
        filename: comp.filename,
        mimeType: comp.mimeType,
        base64: comp.base64
    });
    return res.url;
}

async function uploadSettingImage(key, input, maxW, keepPng) {
    var file = input.files && input.files[0];
    if (!file) return;
    toast('Mengupload gambar ke Google Drive...');
    try {
        var url = await uploadFileToGas(file, maxW, keepPng);
        document.getElementById('inp_' + key).value = url;
        document.getElementById('prev_' + key).src = url;
        toast('Gambar terupload ✓ (klik Simpan Pengaturan untuk menerapkan)');
    } catch (err) {
        toast('Gagal upload: ' + err.message);
    } finally {
        input.value = '';
    }
}

function clearSettingImage(key) {
    document.getElementById('inp_' + key).value = '';
    document.getElementById('prev_' + key).src = AVATAR_SVG;
    toast('Foto dikosongkan (klik Simpan untuk menerapkan)');
}

function getSlideUrls() {
    var raw = document.getElementById('inp_hero_slides').value || '';
    return raw.split(/\r?\n/).map(function (x) { return x.trim() }).filter(Boolean);
}

function setSlideUrls(urls) {
    document.getElementById('inp_hero_slides').value = urls.join('\n');
    renderSlidePreviews();
}

function renderSlidePreviews() {
    var grid = document.getElementById('slidePreviewGrid');
    var urls = getSlideUrls();
    if (!urls.length) {
        grid.innerHTML = '<p style="color:var(--muted);font-size:.85rem;margin:0">Belum ada gambar slide. Klik "+ Upload Gambar Slide".</p>';
        return;
    }
    grid.innerHTML = urls.map(function (u, idx) {
        return '<div class="slide-thumb"><img src="' + esc(u) + '" alt="Slide ' + (idx + 1) + '">' +
            '<button type="button" title="Hapus slide" onclick="removeSlide(' + idx + ')">×</button></div>';
    }).join('');
}

function removeSlide(idx) {
    var urls = getSlideUrls();
    urls.splice(idx, 1);
    setSlideUrls(urls);
}

async function uploadSlideImages(input) {
    var files = Array.from(input.files || []);
    if (!files.length) return;
    var urls = getSlideUrls();
    try {
        for (var i = 0; i < files.length; i++) {
            toast('Mengupload slide ' + (i + 1) + '/' + files.length + '...');
            var url = await uploadFileToGas(files[i], 1600, false);
            urls.push(url);
        }
        setSlideUrls(urls);
        toast('Slide berhasil diupload ✓ (klik Simpan Pengaturan)');
    } catch (err) {
        toast('Gagal upload slide: ' + err.message);
    } finally {
        input.value = '';
    }
}

async function uploadRowImage(tableName, idx, field, input, maxW) {
    var file = input.files && input.files[0];
    if (!file) return;
    toast('Mengupload foto...');
    try {
        var url = await uploadFileToGas(file, maxW || 600, false);
        updateCell(tableName, idx, field, url);
        renderTable(tableName);
        toast('Foto terupload ✓ (klik Simpan ' + tableName + ')');
    } catch (err) {
        toast('Gagal upload foto: ' + err.message);
    } finally {
        input.value = '';
    }
}

async function uploadRowPdf(tableName, idx, field, input) {
    var file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
        toast('Ukuran PDF maksimal 8 MB. Untuk file lebih besar, upload ke Google Drive lalu tempel tautannya.');
        input.value = '';
        return;
    }
    toast('Mengupload PDF ke Google Drive...');
    try {
        var dataUrl = await new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onerror = function () { reject(new Error('Gagal membaca file PDF.')); };
            reader.onload = function (ev) { resolve(ev.target.result); };
            reader.readAsDataURL(file);
        });
        var res = await apiPost({
            action: 'uploadDocument',
            username: state.username,
            password: state.password,
            filename: file.name,
            mimeType: file.type || 'application/pdf',
            base64: dataUrl
        });
        updateCell(tableName, idx, field, res.url);
        renderTable(tableName);
        toast('PDF terupload ✓ (klik Simpan ' + tableName + ')');
    } catch (err) {
        toast('Gagal upload PDF: ' + err.message);
    } finally {
        input.value = '';
    }
}

function switchUmumSubtab(sub) {
    var key = sub || 'identitas';
    document.querySelectorAll('#umumSubtabs .umum-subtab').forEach(function (b) {
        b.classList.toggle('active', b.dataset.us === key);
    });
    document.querySelectorAll('[data-panel="umum"] .umum-subpanel').forEach(function (p) {
        p.classList.toggle('hidden', p.dataset.upanel !== key);
    });
    if (key === 'ticker' && typeof updateAdminTickerPreview === 'function') {
        updateAdminTickerPreview();
    }
}

function switchProfilSubtab(sub) {
    var key = sub || 'visi';
    document.querySelectorAll('#profilSubtabs .umum-subtab').forEach(function (b) {
        b.classList.toggle('active', b.dataset.ps === key);
    });
    document.querySelectorAll('[data-panel="profil"] .profil-subpanel').forEach(function (p) {
        p.classList.toggle('hidden', p.dataset.ppanel !== key);
    });
    var saveBtn = document.getElementById('btnProfilSaveSet');
    var addDusunBtn = document.getElementById('btnProfilAddDusun');
    if (saveBtn) saveBtn.classList.toggle('hidden', key === 'dusun');
    if (addDusunBtn) addDusunBtn.classList.toggle('hidden', key !== 'dusun');
    if (key === 'dusun' && typeof renderSimpleItemTable === 'function') {
        renderSimpleItemTable('Dusun');
    }
}

var _activeKontenSubtab = 'Layanan';
function switchKontenSubtab(tbl) {
    var key = (tbl === 'Transparansi' || tbl === 'Potensi') ? tbl : 'Layanan';
    _activeKontenSubtab = key;
    document.querySelectorAll('#kontenSubtabs .umum-subtab').forEach(function (b) {
        b.classList.toggle('active', b.dataset.ks === key);
    });
    document.querySelectorAll('[data-panel="konten"] .konten-subpanel').forEach(function (p) {
        p.classList.toggle('hidden', p.dataset.kpanel !== key);
    });
    var addBtn = document.getElementById('btnKontenAddItem');
    if (addBtn) {
        var lbls = { Layanan: '➕ Tambah Layanan', Transparansi: '➕ Tambah Transparansi', Potensi: '➕ Tambah Potensi' };
        addBtn.textContent = lbls[key] || '➕ Tambah Data';
    }
    if (typeof renderSimpleItemTable === 'function') {
        renderSimpleItemTable(key);
    }
}

function addActiveKontenItem() {
    if (typeof openSimpleItemModal === 'function') {
        openSimpleItemModal(_activeKontenSubtab || 'Layanan', -1);
    }
}

var _isSavingAdmin = false;
async function saveSettingsForm() {
    if (_isSavingAdmin) return;
    _isSavingAdmin = true;
    var allSettings = {};
    document.querySelectorAll('[data-set]').forEach(function (el) {
        allSettings[el.dataset.set] = el.value;
    });
    // Kirim hanya field yang berubah (delta) agar payload ringan & super cepat
    var prevMap = (state.data && state.data.pengaturan) ? state.data.pengaturan : null;
    var settingsToSend = {};
    if (prevMap && Object.keys(prevMap).length > 0) {
        Object.keys(allSettings).forEach(function (k) {
            var oldVal = prevMap[k] !== undefined && prevMap[k] !== null ? String(prevMap[k]) : '';
            var newVal = allSettings[k] !== undefined && allSettings[k] !== null ? String(allSettings[k]) : '';
            if (newVal !== oldVal) settingsToSend[k] = newVal;
        });
        // Jika belum ada perbedaan tapi tombol diklik, tetap kirim 4 kunci tema agar sinkronisasi pasti jalan
        if (Object.keys(settingsToSend).length === 0) {
            ['theme_preset', 'theme_primary', 'theme_accent', 'theme_bg', 'theme_header', 'theme_card'].forEach(function (tk) {
                if (allSettings[tk] !== undefined) settingsToSend[tk] = allSettings[tk];
            });
        }
    } else {
        settingsToSend = allSettings;
    }
    var t0 = Date.now();
    try {
        toast('⏳ Menyimpan pengaturan...');
        await apiPost({ action: 'saveSettings', username: state.username, password: state.password, settings: settingsToSend });
        applyColorPalette(allSettings.theme_preset || 'zamrud', allSettings.theme_primary || '', allSettings.theme_accent || '', allSettings.theme_bg || '', true, allSettings.theme_header || '', allSettings.theme_card || '');
        if (state.data) {
            state.data.pengaturan = Object.assign({}, state.data.pengaturan || {}, allSettings);
            if (typeof renderMessages === "function") renderMessages(state.data.pesan || []);
            saveAdminLocalCache(state.data);
        }
        try { localStorage.removeItem('desa_site_cache_v1'); } catch (e) { }
        var dt = ((Date.now() - t0) / 1000).toFixed(1).replace('.', ',');
        toast('Pengaturan & tema tersimpan dalam ' + dt + ' dtk ✓');
    } catch (err) {
        toast('Gagal menyimpan: ' + err.message);
    } finally {
        _isSavingAdmin = false;
    }
}

