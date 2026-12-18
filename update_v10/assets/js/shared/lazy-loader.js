/**
 * LazyLoader - Pemuat modul JS & CSS bertahap (on-demand) tanpa build tool.
 * Aman di HTTPS (Cloudflare/GitHub Pages), HTTP lokal, maupun file://.
 */
window.LazyLoader = (function () {
    var scriptPromises = {};
    var cssLoaded = {};

    function loadScriptOnce(src) {
        if (scriptPromises[src]) return scriptPromises[src];
        var existing = document.querySelector('script[data-lazy-src="' + src + '"]');
        if (existing && existing.dataset.loaded === '1') {
            scriptPromises[src] = Promise.resolve();
            return scriptPromises[src];
        }
        scriptPromises[src] = new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = src;
            s.async = false;
            s.dataset.lazySrc = src;
            s.onload = function () {
                s.dataset.loaded = '1';
                resolve();
            };
            s.onerror = function () {
                delete scriptPromises[src];
                reject(new Error('Gagal memuat modul: ' + src));
            };
            document.head.appendChild(s);
        });
        return scriptPromises[src];
    }

    function loadCssOnce(href) {
        if (cssLoaded[href]) return Promise.resolve();
        var existing = document.querySelector('link[data-lazy-href="' + href + '"]');
        if (existing) {
            cssLoaded[href] = true;
            return Promise.resolve();
        }
        return new Promise(function (resolve) {
            var link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href;
            link.dataset.lazyHref = href;
            link.onload = function () { cssLoaded[href] = true; resolve(); };
            link.onerror = function () { resolve(); };
            document.head.appendChild(link);
        });
    }

    function isLoaded(src) {
        return !!scriptPromises[src];
    }

    return {
        loadScriptOnce: loadScriptOnce,
        loadCssOnce: loadCssOnce,
        isLoaded: isLoaded
    };
})();
