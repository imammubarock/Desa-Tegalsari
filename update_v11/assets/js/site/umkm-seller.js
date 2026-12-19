/**
 * Portal Seller Centre UMKM Warga Desa Tegalsari (Lazy-Loaded pada #umkm)
 * Fitur: Daftar Anggota UMKM (+ Upload Foto KTP), Login Penjual (Email/NIK),
 * Kelola Profil Toko, & Publikasi/Edit/Hapus Produk Sendiri langsung tayang di #umkm.
 */
(function () {
    var SELLER_SESSION_KEY = 'desa_umkm_seller_v1';
    var sellerSession = null; // { token, seller }
    var sellerProducts = [];
    var sellerEditProdId = '';
    var sellerKtpBase64 = '';
    var sellerKtpMime = 'image/jpeg';
    var sellerBusy = false;
    var verifiedNikData = null;

    try {
        var rawS = localStorage.getItem(SELLER_SESSION_KEY);
        if (rawS) sellerSession = JSON.parse(rawS);
    } catch (e) { sellerSession = null; }

    function saveSellerSession(obj) {
        sellerSession = obj || null;
        try {
            if (sellerSession) localStorage.setItem(SELLER_SESSION_KEY, JSON.stringify(sellerSession));
            else localStorage.removeItem(SELLER_SESSION_KEY);
        } catch (e) { }
        refreshSellerEntryUI();
    }

    function esc(s) {
        return typeof escHtml === 'function'
            ? escHtml(s)
            : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function getGasUrl() {
        return (typeof GAS_URL !== 'undefined' && GAS_URL)
            || (window.DESA_CONFIG && window.DESA_CONFIG.gasUrl)
            || '';
    }

    async function sellerApiPost(payload) {
        var url = getGasUrl();
        if (!url) throw new Error('Koneksi server desa belum dikonfigurasi.');
        var res = await fetch(url, {
            method: 'POST',
            redirect: 'follow',
            cache: 'no-store',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
        });
        var txt = await res.text();
        var json;
        try {
            json = JSON.parse(txt);
        } catch (e) {
            throw new Error('Respons server tidak valid. Pastikan Apps Script sudah di-Deploy versi terbaru.');
        }
        if (!json.ok) {
            throw new Error(json.error || 'Terjadi kesalahan pada server.');
        }
        return json;
    }

    function compressPhotoFile(file, maxW, quality) {
        return new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onerror = function () { reject(new Error('Gagal membaca file gambar.')); };
            reader.onload = function (ev) {
                var img = new Image();
                img.onerror = function () { reject(new Error('Format gambar tidak didukung.')); };
                img.onload = function () {
                    var w = img.naturalWidth || img.width;
                    var h = img.naturalHeight || img.height;
                    var limit = maxW || 1100;
                    if (w > limit) {
                        h = Math.round((h * limit) / w);
                        w = limit;
                    }
                    var canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    var ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, w, h);
                    ctx.drawImage(img, 0, 0, w, h);
                    var dataUrl = canvas.toDataURL('image/jpeg', quality || 0.82);
                    resolve({ dataUrl: dataUrl, mimeType: 'image/jpeg' });
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    function syncLiveUmkmList(allProducts) {
        if (!Array.isArray(allProducts)) return;
        if (typeof cachedUmkmRows !== 'undefined') {
            cachedUmkmRows = allProducts.slice();
        }
        if (window._siteData) {
            window._siteData.umkm = allProducts.slice();
        }
        try { localStorage.removeItem('desa_site_cache_v1'); } catch (e) { }
        if (typeof renderUmkmShop === 'function') renderUmkmShop();
    }

    function refreshSellerEntryUI() {
        var btn = document.getElementById('shpSellerEntryBtn');
        var lbl = document.getElementById('shpSellerEntryLbl');
        var scTitle = document.getElementById('shpScTitle');
        var scSub = document.getElementById('shpScSub');
        var scActs = document.getElementById('shpScActs');

        if (sellerSession && sellerSession.token && sellerSession.seller) {
            var s = sellerSession.seller;
            if (btn) btn.classList.add('logged-in');
            if (lbl) lbl.textContent = 'Kelola Lapak';
            if (scTitle) scTitle.textContent = '🏪 Lapak Aktif: ' + (s.toko || s.nama);
            if (scSub) scSub.textContent = 'Terverifikasi Pemdes Tegalsari • ' + (s.dusun || 'Desa Tegalsari') + ' • WA: ' + (s.wa || '-');
            if (scActs) {
                scActs.innerHTML =
                    '<button type="button" class="shp-sc-btn primary" onclick="openUmkmSellerPortal(\'dashboard\')">📦 Kelola Produk Saya</button>' +
                    '<button type="button" class="shp-sc-btn" onclick="openUmkmSellerPortal(\'new-product\')">➕ Tambah Produk</button>';
            }
        } else {
            if (btn) btn.classList.remove('logged-in');
            if (lbl) lbl.textContent = 'Buka Toko';
            if (scTitle) scTitle.textContent = 'Warga Desa Tegalsari punya usaha atau produk?';
            if (scSub) scSub.textContent = 'Daftar gratis sebagai Anggota UMKM Lapak Desa, upload produk sendiri, dan jual langsung ke warga!';
            if (scActs) {
                scActs.innerHTML =
                    '<button type="button" class="shp-sc-btn primary" onclick="openUmkmSellerPortal(\'register\')">📝 Daftar Anggota UMKM</button>' +
                    '<button type="button" class="shp-sc-btn" onclick="openUmkmSellerPortal(\'login\')">🔑 Masuk Penjual</button>';
            }
        }
    }

    function ensureSellerModalDom() {
        if (document.getElementById('shpSellerModal')) return;
        var wrap = document.createElement('div');
        wrap.className = 'slr-modal';
        wrap.id = 'shpSellerModal';
        wrap.setAttribute('role', 'dialog');
        wrap.setAttribute('aria-modal', 'true');
        wrap.onclick = function (e) { if (e.target === wrap) closeUmkmSellerPortal(); };

        wrap.innerHTML =
            '<div class="slr-dialog">' +
                '<div class="slr-head">' +
                    '<div>' +
                        '<h3 id="slrHeadTitle">🏪 Seller Centre UMKM Desa Tegalsari</h3>' +
                        '<small id="slrHeadSub">Khusus warga Desa Tegalsari — daftar gratis &amp; pasarkan produk UMKM Anda</small>' +
                    '</div>' +
                    '<button type="button" class="slr-close" onclick="closeUmkmSellerPortal()" aria-label="Tutup">×</button>' +
                '</div>' +
                '<div class="slr-body">' +
                    '<!-- VIEW 1: AUTH (LOGIN / DAFTAR) -->' +
                    '<div id="slrAuthView">' +
                        '<div class="slr-tabs">' +
                            '<button type="button" class="slr-tab active" data-slrtab="login" onclick="switchUmkmSellerTab(\'login\')">🔑 Masuk Penjual</button>' +
                            '<button type="button" class="slr-tab" data-slrtab="register" onclick="switchUmkmSellerTab(\'register\')">📝 Daftar Anggota UMKM</button>' +
                        '</div>' +
                        '<div id="slrStatusBanner" class="slr-alert slr-hidden" style="margin-top:12px"></div>' +

                        '<!-- PANEL LOGIN -->' +
                        '<form id="slrLoginPanel" style="margin-top:14px;display:flex;flex-direction:column;gap:12px" onsubmit="submitUmkmSellerLogin(event)">' +
                            '<div class="slr-field">' +
                                '<label for="slrLoginIdent">Email atau NIK (16 Digit) <span class="req">*</span></label>' +
                                '<input id="slrLoginIdent" type="text" required placeholder="Contoh: budi@gmail.com atau 351023xxxxxxxxxx">' +
                            '</div>' +
                            '<div class="slr-field">' +
                                '<label for="slrLoginPass">Password <span class="req">*</span></label>' +
                                '<input id="slrLoginPass" type="password" required placeholder="Masukkan password akun UMKM Anda">' +
                            '</div>' +
                            '<button type="submit" class="slr-btn primary" id="slrLoginBtn">🔑 Masuk ke Seller Centre</button>' +
                            '<p style="margin:0;font-size:.78rem;color:var(--muted);text-align:center">Belum punya akun toko? <a href="javascript:void(0)" onclick="switchUmkmSellerTab(\'register\')" style="color:var(--shp);font-weight:800">Daftar sebagai Anggota UMKM</a></p>' +
                        '</form>' +

                        '<!-- PANEL REGISTER -->' +
                        '<form id="slrRegPanel" class="slr-hidden" style="margin-top:14px;display:flex;flex-direction:column;gap:12px" onsubmit="submitUmkmSellerRegister(event)">' +
                            '<div class="slr-alert wait">ℹ️ Pendaftaran khusus <strong>warga Desa Tegalsari</strong>. Masukkan <strong>NIK 16 digit</strong> terlebih dahulu untuk mengecek data.</div>' +
                            '<div class="slr-field">' +
                                '<label for="slrRegNik">Langkah 1 — NIK Warga Desa Tegalsari (16 Digit) <span class="req">*</span></label>' +
                                '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                                    '<input id="slrRegNik" type="text" inputmode="numeric" maxlength="16" required style="flex:1;min-width:200px" placeholder="Ketik 16 digit NIK sesuai KTP..." oninput="onUmkmRegNikInput()">' +
                                    '<button type="button" class="slr-btn primary" id="slrCheckNikBtn" onclick="checkUmkmRegNik()">🔍 Cek NIK Warga</button>' +
                                '</div>' +
                            '</div>' +
                            '<div id="slrNikStatusBox" class="slr-alert slr-hidden"></div>' +

                            '<div id="slrRegRestFields" class="slr-hidden" style="display:flex;flex-direction:column;gap:12px;padding-top:10px;border-top:1px dashed var(--line)">' +
                                '<div style="font-size:.82rem;font-weight:800;color:var(--primary)">Langkah 2 — Lengkapi Data Lapak UMKM &amp; Foto KTP</div>' +
                                '<div class="slr-grid2">' +
                                    '<div class="slr-field"><label for="slrRegNama">Nama Lengkap <span class="req">*</span></label><input id="slrRegNama" type="text" required readonly style="opacity:.88;cursor:not-allowed"></div>' +
                                    '<div class="slr-field"><label for="slrRegDusun">Alamat Dusun <span class="req">*</span></label>' +
                                        '<select id="slrRegDusun" required>' +
                                            '<option value="Dusun Krajan 1">Dusun Krajan 1</option>' +
                                            '<option value="Dusun Krajan 2">Dusun Krajan 2</option>' +
                                            '<option value="Dusun Mojoroto">Dusun Mojoroto</option>' +
                                        '</select>' +
                                    '</div>' +
                                '</div>' +
                                '<div class="slr-grid2">' +
                                    '<div class="slr-field"><label for="slrRegEmail">Email Aktif <span class="req">*</span></label><input id="slrRegEmail" type="email" required placeholder="nama@gmail.com"></div>' +
                                    '<div class="slr-field"><label for="slrRegWa">Nomor WhatsApp Aktif <span class="req">*</span></label><input id="slrRegWa" type="tel" required placeholder="08xxxxxxxxxx"></div>' +
                                '</div>' +
                                '<div class="slr-field"><label for="slrRegToko">Nama Toko / Lapak UMKM <span class="req">*</span></label><input id="slrRegToko" type="text" required placeholder="Contoh: Dapur Bu Siti / Keripik Krajan"></div>' +
                                '<div class="slr-grid2">' +
                                    '<div class="slr-field"><label for="slrRegPass">Buat Password <span class="req">*</span></label><input id="slrRegPass" type="password" minlength="6" required placeholder="Minimal 6 karakter"></div>' +
                                    '<div class="slr-field"><label for="slrRegPass2">Ulangi Password <span class="req">*</span></label><input id="slrRegPass2" type="password" minlength="6" required placeholder="Ketik ulang password"></div>' +
                                '</div>' +
                                '<div class="slr-field">' +
                                    '<label>Foto KTP Asli (untuk Verifikasi Admin Desa) <span class="req">*</span></label>' +
                                    '<div class="slr-ktp-box">' +
                                        '<img id="slrRegKtpPrev" class="slr-ktp-prev slr-hidden" alt="Preview Foto KTP">' +
                                        '<input type="file" id="slrRegKtpFile" accept="image/*" class="slr-hidden" onchange="onUmkmKtpSelected(this)">' +
                                        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                                            '<button type="button" class="slr-btn sm" onclick="document.getElementById(\'slrRegKtpFile\').click()">📷 Pilih / Foto KTP</button>' +
                                            '<span id="slrRegKtpInfo" style="font-size:.76rem;color:var(--muted)">Foto KTP hanya dapat dilihat Admin Desa untuk verifikasi, tidak ditampilkan ke publik.</span>' +
                                        '</div>' +
                                    '</div>' +
                                '</div>' +
                                '<button type="submit" class="slr-btn primary" id="slrRegBtn">📨 Kirim Pendaftaran Anggota UMKM</button>' +
                            '</div>' +
                        '</form>' +
                    '</div>' +

                    '<!-- VIEW 2: DASHBOARD SELLER AKTIF -->' +
                    '<div id="slrDashView" class="slr-hidden" style="display:flex;flex-direction:column;gap:14px">' +
                        '<div class="slr-dash-bar">' +
                            '<div style="min-width:0">' +
                                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                                    '<strong id="slrDashToko" style="font-size:1rem">Nama Toko</strong>' +
                                    '<span class="slr-ver-badge">✓ Terverifikasi</span>' +
                                '</div>' +
                                '<div id="slrDashMeta" style="font-size:.78rem;color:var(--muted);margin-top:3px"></div>' +
                            '</div>' +
                            '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
                                '<button type="button" class="slr-btn sm" onclick="toggleUmkmProfileForm(true)">⚙️ Edit Toko</button>' +
                                '<button type="button" class="slr-btn sm" onclick="refreshUmkmSellerDash()">↻ Segarkan</button>' +
                                '<button type="button" class="slr-btn sm danger" onclick="logoutUmkmSeller()">🚪 Keluar</button>' +
                            '</div>' +
                        '</div>' +

                        '<!-- FORM EDIT PROFIL TOKO (COLLAPSIBLE) -->' +
                        '<form id="slrProfileForm" class="slr-hidden" style="padding:13px;border-radius:14px;border:1px solid var(--line);background:var(--bg);display:flex;flex-direction:column;gap:10px" onsubmit="submitUmkmSellerProfile(event)">' +
                            '<strong style="font-size:.86rem">⚙️ Ubah Profil Lapak / Toko</strong>' +
                            '<div class="slr-grid2">' +
                                '<div class="slr-field"><label>Nama Toko / Lapak</label><input id="slrProfToko" required></div>' +
                                '<div class="slr-field"><label>Nomor WhatsApp</label><input id="slrProfWa" type="tel" required></div>' +
                            '</div>' +
                            '<div class="slr-field"><label>Alamat Dusun</label>' +
                                '<select id="slrProfDusun" required>' +
                                    '<option value="Dusun Krajan 1">Dusun Krajan 1</option>' +
                                    '<option value="Dusun Krajan 2">Dusun Krajan 2</option>' +
                                    '<option value="Dusun Mojoroto">Dusun Mojoroto</option>' +
                                '</select>' +
                            '</div>' +
                            '<div style="display:flex;gap:8px;justify-content:flex-end">' +
                                '<button type="button" class="slr-btn sm" onclick="toggleUmkmProfileForm(false)">Batal</button>' +
                                '<button type="submit" class="slr-btn sm primary" id="slrProfSaveBtn">💾 Simpan Profil</button>' +
                            '</div>' +
                        '</form>' +

                        '<!-- KPI SELLER -->' +
                        '<div class="slr-kpi-row" id="slrKpiRow"></div>' +

                        '<!-- FORM TAMBAH / EDIT PRODUK -->' +
                        '<form id="slrProdForm" class="slr-hidden" style="padding:14px;border-radius:14px;border:1.5px solid rgba(238,77,45,.32);background:var(--bg);display:flex;flex-direction:column;gap:11px" onsubmit="submitUmkmSellerProduct(event)">' +
                            '<div style="display:flex;align-items:center;justify-content:space-between">' +
                                '<strong id="slrProdFormTitle" style="font-size:.92rem">➕ Tambah Produk Baru</strong>' +
                                '<button type="button" class="slr-btn sm" onclick="closeUmkmSellerProdForm()">✕ Tutup Form</button>' +
                            '</div>' +
                            '<div class="slr-field"><label>Nama Produk <span class="req">*</span></label><input id="slrPrdNama" required placeholder="Contoh: Keripik Pisang Cokelat Lumer 250g"></div>' +
                            '<div class="slr-grid2">' +
                                '<div class="slr-field"><label>Kategori</label>' +
                                    '<select id="slrPrdKat">' +
                                        '<option value="Kuliner">🍱 Kuliner</option>' +
                                        '<option value="Hasil Tani">🌾 Hasil Tani</option>' +
                                        '<option value="Minuman">🥤 Minuman</option>' +
                                        '<option value="Kerajinan">🧶 Kerajinan</option>' +
                                        '<option value="Fashion">👗 Fashion</option>' +
                                        '<option value="Tanaman">🪴 Tanaman</option>' +
                                        '<option value="Jasa">🔧 Jasa</option>' +
                                    '</select>' +
                                '</div>' +
                                '<div class="slr-field"><label>Label / Badge (Opsional)</label>' +
                                    '<select id="slrPrdBadge">' +
                                        '<option value="">Tanpa Label</option>' +
                                        '<option value="Baru">Baru</option>' +
                                        '<option value="Laris">Laris</option>' +
                                        '<option value="Halal">Halal</option>' +
                                        '<option value="Star+">Star+</option>' +
                                    '</select>' +
                                '</div>' +
                            '</div>' +
                            '<div class="slr-grid2">' +
                                '<div class="slr-field"><label>Harga Jual (Rp) <span class="req">*</span></label><input id="slrPrdHarga" type="number" min="100" required placeholder="Contoh: 18000"></div>' +
                                '<div class="slr-field"><label>Harga Sebelum Diskon / Coret (Opsional)</label><input id="slrPrdCoret" type="number" min="0" placeholder="Contoh: 25000 (kosongkan jika tidak promo)"></div>' +
                            '</div>' +
                            '<div class="slr-grid2">' +
                                '<div class="slr-field"><label>Satuan / Kemasan</label><input id="slrPrdSatuan" placeholder="Pouch 250g / Kg / Pcs / Botol"></div>' +
                                '<div class="slr-field"><label>Stok Tersedia</label><input id="slrPrdStok" type="number" min="0" value="20"></div>' +
                            '</div>' +
                            '<div class="slr-field"><label>Deskripsi Produk</label><textarea id="slrPrdDesk" rows="3" placeholder="Jelaskan keunggulan produk, komposisi, varian rasa, atau info COD area desa..."></textarea></div>' +
                            '<div class="slr-field">' +
                                '<label>Foto Produk (Otomatis diunggah ke Google Drive)</label>' +
                                '<div class="slr-ktp-box">' +
                                    '<img id="slrPrdFotoPrev" class="slr-ktp-prev slr-hidden" style="max-height:170px" alt="Foto Produk">' +
                                    '<input type="hidden" id="slrPrdFoto">' +
                                    '<input type="file" id="slrPrdFotoFile" accept="image/*" class="slr-hidden" onchange="onUmkmProdPhotoSelected(this)">' +
                                    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
                                        '<button type="button" class="slr-btn sm" id="slrPrdUploadBtn" onclick="document.getElementById(\'slrPrdFotoFile\').click()">📷 Upload Foto Produk</button>' +
                                        '<button type="button" class="slr-btn sm danger slr-hidden" id="slrPrdFotoClr" onclick="setSellerProdPhoto(\'\')">Hapus Foto</button>' +
                                    '</div>' +
                                '</div>' +
                            '</div>' +
                            '<div style="display:flex;gap:8px;justify-content:flex-end">' +
                                '<button type="button" class="slr-btn" onclick="closeUmkmSellerProdForm()">Batal</button>' +
                                '<button type="submit" class="slr-btn primary" id="slrPrdSaveBtn">🚀 Publikasikan Produk</button>' +
                            '</div>' +
                        '</form>' +

                        '<!-- DAFTAR PRODUK SELLER -->' +
                        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
                            '<strong style="font-size:.92rem">📦 Daftar Produk Lapak Saya</strong>' +
                            '<button type="button" class="slr-btn primary sm" onclick="openUmkmSellerProdForm(\'\')">➕ Tambah Produk Baru</button>' +
                        '</div>' +
                        '<div class="slr-prod-list" id="slrProdList"></div>' +
                    '</div>' +
                '</div>' +
            '</div>';
        document.body.appendChild(wrap);
    }

    function showBanner(type, html) {
        var el = document.getElementById('slrStatusBanner');
        if (!el) return;
        if (!html) {
            el.className = 'slr-alert slr-hidden';
            el.innerHTML = '';
            return;
        }
        el.className = 'slr-alert ' + (type || 'wait');
        el.innerHTML = html;
    }

    function setDialogSize(mode) {
        var dlg = document.querySelector('#shpSellerModal .slr-dialog');
        if (!dlg) return;
        dlg.classList.toggle('slr-wide-reg', mode === 'register');
        dlg.classList.toggle('slr-wide-dash', mode === 'dash');
    }

    function switchTab(tab) {
        var isReg = tab === 'register';
        document.querySelectorAll('#shpSellerModal .slr-tab').forEach(function (b) {
            b.classList.toggle('active', b.dataset.slrtab === (isReg ? 'register' : 'login'));
        });
        var lp = document.getElementById('slrLoginPanel');
        var rp = document.getElementById('slrRegPanel');
        if (lp) lp.classList.toggle('slr-hidden', isReg);
        if (rp) rp.classList.toggle('slr-hidden', !isReg);
        setDialogSize(isReg ? 'register' : 'login');
        showBanner('', '');
    }

    function renderSellerDash() {
        var authV = document.getElementById('slrAuthView');
        var dashV = document.getElementById('slrDashView');
        if (!sellerSession || !sellerSession.token || !sellerSession.seller) {
            if (authV) authV.classList.remove('slr-hidden');
            if (dashV) dashV.classList.add('slr-hidden');
            return;
        }
        if (authV) authV.classList.add('slr-hidden');
        if (dashV) dashV.classList.remove('slr-hidden');
        setDialogSize('dash');

        var s = sellerSession.seller;
        var tokoEl = document.getElementById('slrDashToko');
        var metaEl = document.getElementById('slrDashMeta');
        if (tokoEl) tokoEl.textContent = s.toko || s.nama;
        if (metaEl) metaEl.textContent = 'Pemilik: ' + (s.nama || '-') + ' • 📍 ' + (s.dusun || '-') + ' • 📱 ' + (s.wa || '-');

        var totStok = 0, promoCnt = 0;
        sellerProducts.forEach(function (p) {
            totStok += Number(String(p.stok || '0').replace(/[^\d]/g, '')) || 0;
            var h = Number(String(p.harga || '0').replace(/[^\d]/g, '')) || 0;
            var c = Number(String(p.harga_coret || '0').replace(/[^\d]/g, '')) || 0;
            if (c > h && h > 0) promoCnt++;
        });
        var kpi = document.getElementById('slrKpiRow');
        if (kpi) {
            kpi.innerHTML =
                '<div class="slr-kpi"><small>🛍️ Produk Tayang</small><strong>' + sellerProducts.length + ' Produk</strong></div>' +
                '<div class="slr-kpi"><small>📦 Total Stok</small><strong>' + totStok + ' Unit</strong></div>' +
                '<div class="slr-kpi"><small>🏷️ Produk Promo</small><strong>' + promoCnt + ' Promo</strong></div>';
        }

        var listBox = document.getElementById('slrProdList');
        if (!listBox) return;
        if (!sellerProducts.length) {
            listBox.innerHTML =
                '<div style="text-align:center;padding:28px 14px;border-radius:14px;border:1px dashed var(--line);color:var(--muted)">' +
                    '<div style="font-size:2rem;margin-bottom:6px">🛍️</div>' +
                    '<strong>Lapak Anda belum memiliki produk</strong>' +
                    '<p style="font-size:.8rem;margin:6px 0 12px">Klik tombol "Tambah Produk Baru" untuk mulai memajang dagangan Anda di Lapak Desa Tegalsari.</p>' +
                    '<button type="button" class="slr-btn primary sm" onclick="openUmkmSellerProdForm(\'\')">➕ Tambah Produk Pertama</button>' +
                '</div>';
            return;
        }

        listBox.innerHTML = sellerProducts.map(function (p) {
            var img = (typeof fixImgUrl === 'function' ? fixImgUrl(p.foto, 300) : p.foto) || (typeof AVATAR_SVG !== 'undefined' ? AVATAR_SVG : '');
            var hStr = typeof fmtRp === 'function' ? fmtRp(Number(String(p.harga || '0').replace(/[^\d]/g, '')) || 0) : ('Rp ' + p.harga);
            var stokNum = Number(String(p.stok === undefined || p.stok === null ? '0' : p.stok).replace(/[^\d]/g, '')) || 0;
            var isOos = stokNum <= 0;
            return '<div class="slr-prod-card' + (isOos ? ' is-oos' : '') + '">' +
                '<img referrerpolicy="no-referrer" src="' + esc(img) + '" alt="' + esc(p.nama) + '">' +
                '<div class="slr-prod-info">' +
                    '<h4>' + esc(p.nama) + '</h4>' +
                    '<div style="font-size:.82rem;font-weight:800;color:var(--shp)">' + esc(hStr) + (p.satuan ? ' <span style="font-weight:600;color:var(--muted)">/ ' + esc(p.satuan) + '</span>' : '') + '</div>' +
                    '<div class="slr-stock-bar">' +
                        '<span class="slr-stock-pill' + (isOos ? ' oos' : '') + '">' + (isOos ? '⛔ Stok Habis' : ('📦 Stok: ' + stokNum)) + '</span>' +
                        '<button type="button" class="slr-stk-btn" title="Kurangi 1 stok" onclick="quickUpdateSellerStock(\'' + esc(p.id) + '\',' + Math.max(0, stokNum - 1) + ')">−</button>' +
                        '<button type="button" class="slr-stk-btn" title="Tambah 1 stok" onclick="quickUpdateSellerStock(\'' + esc(p.id) + '\',' + (stokNum + 1) + ')">+</button>' +
                        (isOos
                            ? '<button type="button" class="slr-stk-btn ok" onclick="quickUpdateSellerStock(\'' + esc(p.id) + '\',10)">+10 Ready</button>'
                            : '<button type="button" class="slr-stk-btn off" onclick="quickUpdateSellerStock(\'' + esc(p.id) + '\',0)">Tandai Habis</button>') +
                    '</div>' +
                '</div>' +
                '<div class="slr-prod-acts">' +
                    '<button type="button" class="slr-btn sm" title="Bagikan link produk ke WA" onclick="shareSellerProduct(\'' + esc(p.id) + '\')">📤</button>' +
                    '<button type="button" class="slr-btn sm" onclick="openUmkmSellerProdForm(\'' + esc(p.id) + '\')">✏️ Edit</button>' +
                    '<button type="button" class="slr-btn sm danger" onclick="deleteUmkmSellerProduct(\'' + esc(p.id) + '\')">🗑️</button>' +
                '</div>' +
            '</div>';
        }).join('');
    }

    async function refreshDashFromServer() {
        if (!sellerSession || !sellerSession.token) return;
        var listBox = document.getElementById('slrProdList');
        if (listBox && !sellerProducts.length) {
            listBox.innerHTML = '<div style="text-align:center;padding:24px;color:var(--muted)">⏳ Memuat data lapak Anda...</div>';
        }
        try {
            var res = await sellerApiPost({ action: 'umkmSellerMe', token: sellerSession.token });
            if (res.seller) {
                saveSellerSession({ token: sellerSession.token, seller: res.seller });
            }
            sellerProducts = res.products || [];
            renderSellerDash();
        } catch (err) {
            if (/sesi|login|nonaktif|menunggu|ditolak/i.test(String(err.message || ''))) {
                saveSellerSession(null);
                renderSellerDash();
                switchTab('login');
                showBanner('err', '⚠️ ' + esc(err.message));
            } else if (typeof showShpToast === 'function') {
                showShpToast('Gagal memuat data lapak: ' + err.message);
            }
        }
    }

    window.openUmkmSellerPortal = function (mode) {
        ensureSellerModalDom();
        var m = document.getElementById('shpSellerModal');
        if (m) {
            m.classList.add('open');
            document.body.style.overflow = 'hidden';
        }
        if (sellerSession && sellerSession.token) {
            renderSellerDash();
            refreshDashFromServer();
            if (mode === 'new-product') {
                window.openUmkmSellerProdForm('');
            }
        } else {
            renderSellerDash();
            switchTab(mode === 'register' ? 'register' : 'login');
        }
    };

    window.closeUmkmSellerPortal = function () {
        if (sellerBusy) return;
        var m = document.getElementById('shpSellerModal');
        if (m) {
            m.classList.remove('open');
            document.body.style.overflow = '';
        }
    };

    window.switchUmkmSellerTab = switchTab;

    window.onUmkmKtpSelected = async function (input) {
        var file = input.files && input.files[0];
        if (!file) return;
        var infoEl = document.getElementById('slrRegKtpInfo');
        var prevEl = document.getElementById('slrRegKtpPrev');
        if (infoEl) infoEl.textContent = '⏳ Memproses & mengompresi foto KTP...';
        try {
            var c = await compressPhotoFile(file, 1200, 0.82);
            sellerKtpBase64 = c.dataUrl;
            sellerKtpMime = c.mimeType;
            if (prevEl) {
                prevEl.src = c.dataUrl;
                prevEl.classList.remove('slr-hidden');
            }
            if (infoEl) infoEl.textContent = '✅ Foto KTP siap diunggah (' + Math.round((c.dataUrl.length * 0.75) / 1024) + ' KB)';
        } catch (err) {
            sellerKtpBase64 = '';
            if (infoEl) infoEl.textContent = '❌ ' + err.message;
        } finally {
            input.value = '';
        }
    };

    window.onUmkmRegNikInput = function () {
        var nikEl = document.getElementById('slrRegNik');
        if (!nikEl) return;
        var clean = nikEl.value.replace(/[^\d]/g, '').slice(0, 16);
        if (nikEl.value !== clean) nikEl.value = clean;
        if (verifiedNikData && verifiedNikData.nik !== clean) {
            verifiedNikData = null;
            var rest = document.getElementById('slrRegRestFields');
            var stBox = document.getElementById('slrNikStatusBox');
            if (rest) rest.classList.add('slr-hidden');
            if (stBox) { stBox.className = 'slr-alert slr-hidden'; stBox.innerHTML = ''; }
        }
    };

    window.checkUmkmRegNik = async function () {
        if (sellerBusy) return;
        var nikEl = document.getElementById('slrRegNik');
        var stBox = document.getElementById('slrNikStatusBox');
        var rest = document.getElementById('slrRegRestFields');
        var btn = document.getElementById('slrCheckNikBtn');
        var nik = nikEl ? nikEl.value.replace(/[^\d]/g, '') : '';
        if (!/^\d{16}$/.test(nik)) {
            if (stBox) {
                stBox.className = 'slr-alert err';
                stBox.innerHTML = '❌ Masukkan <strong>16 digit NIK</strong> sesuai KTP terlebih dahulu.';
            }
            if (nikEl) nikEl.focus();
            return;
        }

        sellerBusy = true;
        verifiedNikData = null;
        if (rest) rest.classList.add('slr-hidden');
        if (btn) { btn.disabled = true; btn.textContent = '⏳ Mengecek NIK...'; }
        if (stBox) {
            stBox.className = 'slr-alert wait';
            stBox.innerHTML = '⏳ Sedang memeriksa NIK di database kependudukan Desa Tegalsari...';
        }
        try {
            var res = await sellerApiPost({ action: 'umkmCheckNik', nik: nik });
            verifiedNikData = {
                nik: nik,
                nama: res.nama || '',
                dusun: res.dusun || 'Dusun Krajan 1',
                rt: res.rt || '',
                rw: res.rw || ''
            };
            var namaEl = document.getElementById('slrRegNama');
            var dusEl = document.getElementById('slrRegDusun');
            if (namaEl) namaEl.value = verifiedNikData.nama;
            if (dusEl && verifiedNikData.dusun) dusEl.value = verifiedNikData.dusun;
            var rtrwTxt = (verifiedNikData.rt || verifiedNikData.rw)
                ? (' (RT ' + (verifiedNikData.rt || '-') + ' / RW ' + (verifiedNikData.rw || '-') + ')')
                : '';
            if (stBox) {
                stBox.className = 'slr-alert ok';
                stBox.innerHTML = '✅ <strong>NIK Terverifikasi — Warga Desa Tegalsari!</strong><br>' +
                    'Nama: <strong>' + esc(verifiedNikData.nama) + '</strong> • ' + esc(verifiedNikData.dusun) + esc(rtrwTxt) +
                    '<br><small>Silakan lengkapi data lapak &amp; foto KTP di bawah ini.</small>';
            }
            if (rest) rest.classList.remove('slr-hidden');
        } catch (err) {
            verifiedNikData = null;
            if (rest) rest.classList.add('slr-hidden');
            var errMsg = String(err.message || '');
            var isAlreadyUmkm = /sudah terdaftar sebagai anggota umkm|sudah terdaftar sebagai anggota|sudah mendaftar umkm/i.test(errMsg);
            var suratUrl = window.SURAT_ONLINE_URL || 'https://pelayanan.tegalsari.id/';
            var extraHint = '';
            if (isAlreadyUmkm) {
                extraHint = '<div style="margin-top:8px"><button type="button" class="slr-btn sm primary" onclick="goLoginWithNik(\'' + esc(nik) + '\')">🔑 Masuk Penjual Sekarang</button></div>';
            } else if (/tidak terdaftar/i.test(errMsg)) {
                extraHint = '<br><small>Warga Desa Tegalsari yang datanya belum tercatat dapat mengajukan penambahan data melalui <a href="' + esc(suratUrl) + '" target="_blank" rel="noopener noreferrer" style="color:inherit;font-weight:800;text-decoration:underline">pelayanan.tegalsari.id ↗</a>.</small>';
            }
            if (stBox) {
                stBox.className = 'slr-alert ' + (isAlreadyUmkm ? 'wait' : 'err');
                stBox.innerHTML = (isAlreadyUmkm ? '⚠️ <strong>NIK Sudah Terdaftar sebagai Anggota UMKM</strong><br>' : '❌ ') + esc(errMsg) + extraHint;
            }
        } finally {
            sellerBusy = false;
            if (btn) { btn.disabled = false; btn.textContent = '🔍 Cek NIK Warga'; }
        }
    };

    window.goLoginWithNik = function (nikVal) {
        switchTab('login');
        var identEl = document.getElementById('slrLoginIdent');
        var passEl = document.getElementById('slrLoginPass');
        if (identEl) identEl.value = nikVal || '';
        if (passEl) passEl.focus();
    };

    window.submitUmkmSellerRegister = async function (ev) {
        ev.preventDefault();
        if (sellerBusy) return;
        var nama = document.getElementById('slrRegNama').value.trim();
        var nik = document.getElementById('slrRegNik').value.replace(/[^\d]/g, '');
        var email = document.getElementById('slrRegEmail').value.trim();
        var wa = document.getElementById('slrRegWa').value.trim();
        var toko = document.getElementById('slrRegToko').value.trim();
        var dusun = document.getElementById('slrRegDusun').value;
        var pass = document.getElementById('slrRegPass').value;
        var pass2 = document.getElementById('slrRegPass2').value;

        if (!verifiedNikData || verifiedNikData.nik !== nik) {
            showBanner('err', '❌ Silakan klik tombol "🔍 Cek NIK Warga" terlebih dahulu untuk memverifikasi NIK Anda.');
            return;
        }
        if (!/^\d{16}$/.test(nik)) {
            showBanner('err', '❌ NIK harus terdiri dari 16 digit angka sesuai KTP.');
            return;
        }
        if (pass.length < 6) {
            showBanner('err', '❌ Password minimal 6 karakter.');
            return;
        }
        if (pass !== pass2) {
            showBanner('err', '❌ Konfirmasi password tidak cocok.');
            return;
        }
        if (!sellerKtpBase64) {
            showBanner('err', '❌ Foto KTP wajib diunggah terlebih dahulu untuk verifikasi warga Desa Tegalsari.');
            return;
        }

        sellerBusy = true;
        var btn = document.getElementById('slrRegBtn');
        if (btn) { btn.disabled = true; btn.textContent = '⏳ Mengunggah KTP & mengirim pendaftaran...'; }
        showBanner('', '');
        try {
            var res = await sellerApiPost({
                action: 'umkmSellerRegister',
                nama: nama,
                nik: nik,
                email: email,
                wa: wa,
                toko: toko,
                dusun: dusun,
                password: pass,
                ktp_base64: sellerKtpBase64,
                ktp_mime: sellerKtpMime
            });
            document.getElementById('slrRegPanel').reset();
            verifiedNikData = null;
            var rest = document.getElementById('slrRegRestFields');
            var stBox = document.getElementById('slrNikStatusBox');
            if (rest) rest.classList.add('slr-hidden');
            if (stBox) { stBox.className = 'slr-alert slr-hidden'; stBox.innerHTML = ''; }
            sellerKtpBase64 = '';
            var prevEl = document.getElementById('slrRegKtpPrev');
            if (prevEl) { prevEl.src = ''; prevEl.classList.add('slr-hidden'); }
            var infoEl = document.getElementById('slrRegKtpInfo');
            if (infoEl) infoEl.textContent = 'Foto KTP hanya dapat dilihat Admin Desa untuk verifikasi.';
            switchTab('login');
            document.getElementById('slrLoginIdent').value = email;
            showBanner('ok', '✅ <strong>Pendaftaran Berhasil Dikirim!</strong><br>' + esc(res.message) + '<br><small>Setelah Admin Desa menyetujui KTP Anda, silakan masuk menggunakan Email/NIK &amp; Password di bawah ini.</small>');
        } catch (err) {
            showBanner('err', '❌ ' + esc(err.message));
        } finally {
            sellerBusy = false;
            if (btn) { btn.disabled = false; btn.textContent = '📨 Kirim Pendaftaran Anggota UMKM'; }
        }
    };

    window.submitUmkmSellerLogin = async function (ev) {
        ev.preventDefault();
        if (sellerBusy) return;
        var ident = document.getElementById('slrLoginIdent').value.trim();
        var pass = document.getElementById('slrLoginPass').value;
        sellerBusy = true;
        var btn = document.getElementById('slrLoginBtn');
        if (btn) { btn.disabled = true; btn.textContent = '⏳ Memverifikasi akun...'; }
        showBanner('', '');
        try {
            var res = await sellerApiPost({
                action: 'umkmSellerLogin',
                identifier: ident,
                password: pass
            });
            if (res.status === 'Menunggu') {
                showBanner('wait', '⏳ <strong>Menunggu Verifikasi Admin Desa</strong><br>Halo <strong>' + esc(res.seller && res.seller.nama) + '</strong> (' + esc(res.seller && res.seller.toko) + '), pendaftaran Anda sudah kami terima dan sedang dalam proses verifikasi KTP oleh Admin Desa Tegalsari.');
                return;
            }
            if (res.status === 'Ditolak') {
                showBanner('err', '❌ <strong>Pendaftaran Ditolak</strong><br>Alasan Admin: <em>' + esc(res.catatan || 'Data atau foto KTP belum sesuai.') + '</em><br><button type="button" class="slr-btn sm" style="margin-top:8px" onclick="switchUmkmSellerTab(\'register\')">📝 Daftar Ulang Sekarang</button>');
                return;
            }
            if (res.status === 'Nonaktif') {
                showBanner('err', '⏸️ <strong>Akun Sedang Dinonaktifkan</strong><br>' + esc(res.catatan || 'Silakan hubungi Pemerintah Desa Tegalsari untuk informasi lebih lanjut.'));
                return;
            }
            saveSellerSession({ token: res.token, seller: res.seller });
            sellerProducts = res.products || [];
            document.getElementById('slrLoginPass').value = '';
            renderSellerDash();
            if (typeof showShpToast === 'function') showShpToast('🏪 Selamat datang, ' + (res.seller.toko || res.seller.nama) + '!');
        } catch (err) {
            showBanner('err', '❌ ' + esc(err.message));
        } finally {
            sellerBusy = false;
            if (btn) { btn.disabled = false; btn.textContent = '🔑 Masuk ke Seller Centre'; }
        }
    };

    window.logoutUmkmSeller = function () {
        if (!confirm('Keluar dari akun Seller Centre?')) return;
        saveSellerSession(null);
        sellerProducts = [];
        renderSellerDash();
        switchTab('login');
        if (typeof showShpToast === 'function') showShpToast('Anda telah keluar dari Seller Centre.');
    };

    window.refreshUmkmSellerDash = refreshDashFromServer;

    window.toggleUmkmProfileForm = function (show) {
        var f = document.getElementById('slrProfileForm');
        if (!f) return;
        f.classList.toggle('slr-hidden', !show);
        if (show && sellerSession && sellerSession.seller) {
            document.getElementById('slrProfToko').value = sellerSession.seller.toko || '';
            document.getElementById('slrProfWa').value = sellerSession.seller.wa || '';
            document.getElementById('slrProfDusun').value = sellerSession.seller.dusun || 'Dusun Krajan 1';
        }
    };

    window.submitUmkmSellerProfile = async function (ev) {
        ev.preventDefault();
        if (sellerBusy || !sellerSession) return;
        sellerBusy = true;
        var btn = document.getElementById('slrProfSaveBtn');
        if (btn) { btn.disabled = true; btn.textContent = '⏳ Menyimpan...'; }
        try {
            var res = await sellerApiPost({
                action: 'umkmSellerUpdateProfile',
                token: sellerSession.token,
                toko: document.getElementById('slrProfToko').value.trim(),
                wa: document.getElementById('slrProfWa').value.trim(),
                dusun: document.getElementById('slrProfDusun').value
            });
            saveSellerSession({ token: sellerSession.token, seller: res.seller });
            sellerProducts = res.products || sellerProducts;
            if (res.allProducts) syncLiveUmkmList(res.allProducts);
            window.toggleUmkmProfileForm(false);
            renderSellerDash();
            if (typeof showShpToast === 'function') showShpToast('✅ Profil toko diperbarui!');
        } catch (err) {
            alert('Gagal memperbarui profil: ' + err.message);
        } finally {
            sellerBusy = false;
            if (btn) { btn.disabled = false; btn.textContent = '💾 Simpan Profil'; }
        }
    };

    window.setSellerProdPhoto = function (url) {
        var inp = document.getElementById('slrPrdFoto');
        var prev = document.getElementById('slrPrdFotoPrev');
        var clr = document.getElementById('slrPrdFotoClr');
        var clean = String(url || '').trim();
        if (inp) inp.value = clean;
        if (prev) {
            prev.src = clean;
            prev.classList.toggle('slr-hidden', !clean);
        }
        if (clr) clr.classList.toggle('slr-hidden', !clean);
    };

    window.onUmkmProdPhotoSelected = async function (input) {
        var file = input.files && input.files[0];
        if (!file || !sellerSession) return;
        var btn = document.getElementById('slrPrdUploadBtn');
        if (btn) { btn.disabled = true; btn.textContent = '⏳ Mengupload foto...'; }
        try {
            var c = await compressPhotoFile(file, 900, 0.84);
            var res = await sellerApiPost({
                action: 'umkmSellerUploadImage',
                token: sellerSession.token,
                filename: 'PRD_' + Date.now() + '.jpg',
                mimeType: c.mimeType,
                base64: c.dataUrl
            });
            window.setSellerProdPhoto(res.url);
            if (typeof showShpToast === 'function') showShpToast('📷 Foto produk berhasil diunggah!');
        } catch (err) {
            alert('Gagal upload foto produk: ' + err.message);
        } finally {
            input.value = '';
            if (btn) { btn.disabled = false; btn.textContent = '📷 Upload Foto Produk'; }
        }
    };

    window.openUmkmSellerProdForm = function (prodId) {
        var f = document.getElementById('slrProdForm');
        if (!f) return;
        sellerEditProdId = prodId || '';
        var p = prodId ? sellerProducts.find(function (x) { return String(x.id) === String(prodId); }) : null;
        document.getElementById('slrProdFormTitle').textContent = p ? '✏️ Edit Produk Saya' : '➕ Tambah Produk Baru';
        document.getElementById('slrPrdSaveBtn').textContent = p ? '💾 Simpan Perubahan' : '🚀 Publikasikan Produk';
        document.getElementById('slrPrdNama').value = p ? (p.nama || '') : '';
        document.getElementById('slrPrdKat').value = p ? (p.kategori || 'Kuliner') : 'Kuliner';
        document.getElementById('slrPrdBadge').value = p ? (p.badge || '') : '';
        document.getElementById('slrPrdHarga').value = p ? String(p.harga || '').replace(/[^\d]/g, '') : '';
        document.getElementById('slrPrdCoret').value = p ? String(p.harga_coret || '').replace(/[^\d]/g, '') : '';
        document.getElementById('slrPrdSatuan').value = p ? (p.satuan || '') : '';
        document.getElementById('slrPrdStok').value = p ? String(p.stok || '10').replace(/[^\d]/g, '') : '20';
        document.getElementById('slrPrdDesk').value = p ? (p.deskripsi || '') : '';
        window.setSellerProdPhoto(p ? (p.foto || '') : '');
        f.classList.remove('slr-hidden');
        f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    window.closeUmkmSellerProdForm = function () {
        var f = document.getElementById('slrProdForm');
        if (f) f.classList.add('slr-hidden');
        sellerEditProdId = '';
    };

    window.submitUmkmSellerProduct = async function (ev) {
        ev.preventDefault();
        if (sellerBusy || !sellerSession) return;
        sellerBusy = true;
        var btn = document.getElementById('slrPrdSaveBtn');
        var prevTxt = btn ? btn.textContent : '';
        if (btn) { btn.disabled = true; btn.textContent = '⏳ Mempublikasikan...'; }
        try {
            var item = {
                id: sellerEditProdId || ('PRD-' + Date.now()),
                nama: document.getElementById('slrPrdNama').value.trim(),
                kategori: document.getElementById('slrPrdKat').value,
                badge: document.getElementById('slrPrdBadge').value,
                harga: document.getElementById('slrPrdHarga').value,
                harga_coret: document.getElementById('slrPrdCoret').value,
                satuan: document.getElementById('slrPrdSatuan').value.trim(),
                stok: document.getElementById('slrPrdStok').value,
                deskripsi: document.getElementById('slrPrdDesk').value.trim(),
                foto: document.getElementById('slrPrdFoto').value.trim()
            };
            var res = await sellerApiPost({
                action: 'umkmSellerSaveProduct',
                token: sellerSession.token,
                item: item
            });
            sellerProducts = res.products || [];
            if (res.allProducts) syncLiveUmkmList(res.allProducts);
            window.closeUmkmSellerProdForm();
            renderSellerDash();
            if (typeof showShpToast === 'function') showShpToast('✅ ' + (res.message || 'Produk tayang di Lapak Desa!'));
        } catch (err) {
            alert('Gagal menyimpan produk: ' + err.message);
        } finally {
            sellerBusy = false;
            if (btn) { btn.disabled = false; btn.textContent = prevTxt || '🚀 Publikasikan Produk'; }
        }
    };

    window.shareSellerProduct = function (prodId) {
        if (typeof shareUmkmProductWa === 'function') {
            shareUmkmProductWa(prodId);
        }
    };

    window.quickUpdateSellerStock = async function (prodId, nextStok) {
        if (sellerBusy || !sellerSession) return;
        var p = sellerProducts.find(function (x) { return String(x.id) === String(prodId); });
        if (!p) return;
        var targetStok = Math.max(0, Number(nextStok) || 0);
        sellerBusy = true;
        if (typeof showShpToast === 'function') showShpToast('⏳ Memperbarui stok "' + p.nama + '"...');
        try {
            var item = {
                id: p.id,
                nama: p.nama,
                kategori: p.kategori || 'Kuliner',
                badge: p.badge || '',
                harga: String(p.harga || '').replace(/[^\d]/g, ''),
                harga_coret: String(p.harga_coret || '').replace(/[^\d]/g, ''),
                satuan: p.satuan || 'Pcs',
                stok: String(targetStok),
                deskripsi: p.deskripsi || '',
                foto: p.foto || ''
            };
            var res = await sellerApiPost({
                action: 'umkmSellerSaveProduct',
                token: sellerSession.token,
                item: item
            });
            sellerProducts = res.products || [];
            if (res.allProducts) syncLiveUmkmList(res.allProducts);
            renderSellerDash();
            if (typeof showShpToast === 'function') {
                showShpToast(targetStok <= 0 ? '⛔ Produk ditandai Stok Habis.' : ('✅ Stok diperbarui menjadi ' + targetStok + ' unit.'));
            }
        } catch (err) {
            alert('Gagal memperbarui stok: ' + err.message);
        } finally {
            sellerBusy = false;
        }
    };

    window.deleteUmkmSellerProduct = async function (prodId) {
        if (sellerBusy || !sellerSession) return;
        var p = sellerProducts.find(function (x) { return String(x.id) === String(prodId); });
        if (!confirm('Hapus produk "' + (p ? p.nama : prodId) + '" dari Lapak Desa?')) return;
        sellerBusy = true;
        try {
            var res = await sellerApiPost({
                action: 'umkmSellerDeleteProduct',
                token: sellerSession.token,
                id: prodId
            });
            sellerProducts = res.products || [];
            if (res.allProducts) syncLiveUmkmList(res.allProducts);
            renderSellerDash();
            if (typeof showShpToast === 'function') showShpToast('🗑️ Produk berhasil dihapus.');
        } catch (err) {
            alert('Gagal menghapus produk: ' + err.message);
        } finally {
            sellerBusy = false;
        }
    };

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') window.closeUmkmSellerPortal();
    });

    refreshSellerEntryUI();
})();
