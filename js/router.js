(function () {
    const sectionRoutes = {
        overview: '/dashboard',
        releaseCalendar: '/calendar',
        releaseHub: '/release',
        activityLog: '/activity-log',
        newRelease: '/new-release',
        news: '/news',
        guide: '/instruction',
        userChat: '/support',
        adminChats: '/support',
        adminUsers: '/cabinets',
        adminReleases: '/admin-releases',
        adminDeleted: '/deleted',
        adminContent: '/content-manager',
        karaoke: '/lyrics-karaoke',
        promoLinks: '/promo-links',
        questionnaires: '/questionnaires',
        financialReports: '/financial-reports',
        cabinetRole: '/cabinet-role',
        artists: '/artists'
    };

    const catalogRoutes = {
        all: '/releases',
        drafts: '/drafts',
        mod: '/moderation',
        fix: '/fixes'
    };

    const adminOnlyPaths = new Set([
        '/cabinets',
        '/questionnaires',
        '/admin-releases',
        '/deleted',
        '/content-manager',
        '/activity-log'
    ]);

    const adminOnlySections = new Set([
        'adminUsers',
        'questionnaires',
        'adminReleases',
        'adminDeleted',
        'adminContent',
        'activityLog'
    ]);

    const AETHERLAB_IS_GITHUB_HOST = location.hostname === 'labelonline.github.io';
    const AETHERLAB_BASE_PREFIX = AETHERLAB_IS_GITHUB_HOST ? '/AetherLab' : '';
    const AETHERLAB_ROUTE_KEY = 'aetherlab_last_route_v1';
    const LANG_STORAGE_KEY = 'aetherlab_language_v1';
    const LANG_TO_URL = { ru: 'RU', en: 'EN', uk: 'UA' };
    const URL_TO_LANG = { RU: 'ru', EN: 'en', UA: 'uk', UK: 'uk' };
    let initialRouteOpened = false;

    function getAetherUser() {
        try { return typeof currentUser !== 'undefined' ? currentUser : null; } catch (e) { return null; }
    }

    function getAetherSection() {
        try { return typeof currentSection !== 'undefined' ? currentSection : ''; } catch (e) { return ''; }
    }

    function getCurrentUrlLangCode() {
        let lang = '';
        try {
            if (window.AetherI18n && /^(ru|en|uk)$/.test(window.AetherI18n.language || '')) {
                lang = window.AetherI18n.language;
            }
        } catch (e) {}
        if (!lang) {
            try {
                const saved = localStorage.getItem(LANG_STORAGE_KEY);
                if (/^(ru|en|uk)$/.test(saved || '')) lang = saved;
            } catch (e) {}
        }
        return LANG_TO_URL[lang] || 'RU';
    }

    function splitRouteAndLang(raw) {
        let s = String(raw || '/').split('?')[0].split('#')[0].trim();
        if (s.indexOf('/AetherLab/') === 0) {
            s = '/' + s.slice('/AetherLab/'.length);
        } else if (s === '/AetherLab') {
            s = '/';
        }
        if (!s.startsWith('/')) s = '/' + s;
        s = s.replace(/\/+$/, '') || '/';

        let urlLang = '';
        const m = s.match(/^(.*)\/(RU|UA|EN|UK)$/i);
        if (m) {
            s = m[1] || '/';
            urlLang = URL_TO_LANG[m[2].toUpperCase()] || '';
        }
        return { base: s || '/', urlLang };
    }

    function normalizeAetherLabPath(path) {
        const parsed = splitRouteAndLang(path);
        const base = parsed.base;
        if (!base || base === '/' || base === '/AetherLab' || base === '/index.html') {
            return '/dashboard';
        }
        return base;
    }

    function buildBrowserUrl(routePath) {
        const clean = normalizeAetherLabPath(routePath);
        const langCode = getCurrentUrlLangCode();
        return AETHERLAB_BASE_PREFIX + clean + '/' + langCode;
    }

    function extractIncomingRoute() {
        try {
            const params = new URLSearchParams(location.search || '');
            const redirected = params.get('__route');
            if (redirected) {
                const parsed = splitRouteAndLang(redirected);
                return { path: normalizeAetherLabPath(parsed.base), urlLang: parsed.urlLang, fromUrl: true };
            }
        } catch (e) {}

        const rawPath = String(location.pathname || '/').replace(/\/+$/, '') || '/';
        const isRoot = rawPath === '/' || rawPath === '/AetherLab' || rawPath === '/index.html' || rawPath === '/AetherLab/index.html';
        if (!isRoot) {
            const parsed = splitRouteAndLang(rawPath);
            return { path: normalizeAetherLabPath(parsed.base), urlLang: parsed.urlLang, fromUrl: true };
        }
        return { path: '', urlLang: '', fromUrl: false };
    }

    function kiteIsArtist() {
        const u = getAetherUser();
        return !!(u && u.role !== 'Administrator');
    }

    function kiteIsAdmin() {
        const u = getAetherUser();
        return !!(u && u.role === 'Administrator');
    }

    function ensureAetherLabAccess404Styles() {
        if (document.getElementById('kiteAccess404Styles')) return;

        const style = document.createElement('style');
        style.id = 'kiteAccess404Styles';
        style.textContent = `
            body.kite-access-404-lock {
                overflow: hidden !important;
            }

            .kite-access-404 {
                position: fixed;
                inset: 0;
                z-index: 2147483647;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 24px;
                background: radial-gradient(circle at top, rgba(68,110,240,.18), transparent 34%), #0b0d12;
                color: #fff;
                text-align: center;
            }

            .kite-access-404-card {
                width: min(100%, 460px);
                padding: 34px 28px;
                border-radius: 28px;
                border: 1px solid rgba(255,255,255,.10);
                background: linear-gradient(180deg, rgba(23,28,39,.96), rgba(15,19,26,.96));
                box-shadow: 0 28px 80px rgba(0,0,0,.55);
            }

            .kite-access-404-code {
                margin-bottom: 14px;
                font-size: clamp(76px, 18vw, 124px);
                line-height: .9;
                font-weight: 900;
                letter-spacing: -.08em;
                color: #fff;
                text-shadow: 0 0 34px rgba(68,110,240,.35);
            }

            .kite-access-404-card h1 {
                margin: 0 0 10px;
                font-size: 26px;
                font-weight: 800;
                letter-spacing: -.03em;
            }

            .kite-access-404-card p {
                margin: 0 0 24px;
                color: #aab0c0;
                font-size: 14px;
                line-height: 1.6;
            }

            .kite-access-404-card button {
                width: 100%;
                padding: 14px 20px;
                border: 0;
                border-radius: 999px;
                background: linear-gradient(135deg, var(--accent, #446EF0), #5D83FF);
                color: #fff;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 16px 34px rgba(68,110,240,.28);
            }
        `;
        document.head.appendChild(style);
    }

    function showAetherLabAccess404() {
        ensureAetherLabAccess404Styles();
        document.body.classList.add('kite-access-404-lock');

        let screen = document.getElementById('kiteAccess404Screen');
        if (!screen) {
            screen = document.createElement('div');
            screen.id = 'kiteAccess404Screen';
            screen.className = 'kite-access-404';
            document.body.appendChild(screen);
        }

        screen.innerHTML = `
            <div class="kite-access-404-card">
                <div class="kite-access-404-code">404</div>
                <h1>Страница не найдена</h1>
                <p>Эта страница недоступна для вашего кабинета.</p>
                <button type="button" id="kiteAccess404HomeBtn">Вернуться домой</button>
            </div>
        `;

        const homeBtn = document.getElementById('kiteAccess404HomeBtn');
        if (homeBtn) {
            homeBtn.onclick = function () {
                hideAetherLabAccess404();
                setAetherLabPath('/dashboard', true);

                window.__kiteRouteOpening = true;
                try { nav('overview', true); } catch (e) { console.warn('AetherLab dashboard open error:', e); }
                window.__kiteRouteOpening = false;
            };
        }
    }

    function hideAetherLabAccess404() {
        document.body.classList.remove('kite-access-404-lock');
        const screen = document.getElementById('kiteAccess404Screen');
        if (screen) screen.remove();
    }

    const pathToAction = {
        '/': () => nav('overview'),
        '/dashboard': () => nav('overview'),
        '/calendar': () => {
            if (document.getElementById('sec-releaseCalendar')) nav('releaseCalendar');
            else nav('overview');
        },
        '/release': () => {
            if (document.getElementById('sec-releaseHub') && window.currentReleaseHubId) nav('releaseHub');
            else navCatalog('all');
        },
        '/activity-log': () => {
            if (document.getElementById('sec-activityLog')) nav('activityLog');
            else nav('overview');
        },
        '/new-release': () => startNewRelease(),
        '/catalog': () => navCatalog('all'),
        '/releases': () => navCatalog('all'),
        '/drafts': () => navCatalog('drafts'),
        '/moderation': () => navCatalog('mod'),
        '/fixes': () => navCatalog('fix'),
        '/news': () => nav('news'),
        '/instruction': () => nav('guide'),
        '/support': () => {
            window.__aetherSupportTab = 'qa';
            if (typeof supportSetTab === 'function') supportSetTab('qa');
            nav(kiteIsAdmin() ? 'adminChats' : 'userChat');
        },
        '/support-ticket': () => {
            window.__aetherSupportTab = 'tickets';
            if (typeof supportSetTab === 'function') supportSetTab('tickets');
            nav(kiteIsAdmin() ? 'adminChats' : 'userChat');
        },
        '/cabinets': () => nav('adminUsers'),
        '/admin-releases': () => nav('adminReleases'),
        '/deleted': () => {
            if (document.getElementById('sec-adminDeleted')) nav('adminDeleted');
            else nav('adminReleases');
        },
        '/content-manager': () => nav('adminContent'),
        '/lyrics-karaoke': () => nav('karaoke'),
        '/karaoke': () => nav('karaoke'),
        '/promo-links': () => nav('promoLinks'),
        '/questionnaires': () => nav('questionnaires'),
        '/cabinet-role': () => nav('cabinetRole'),
        '/artists': () => nav('artists'),
        '/financial-reports': () => {
            if (typeof window.openFinancialReports === 'function') {
                window.openFinancialReports();
                if (getAetherSection() !== 'financialReports') {
                    nav('overview', true);
                }
            } else {
                nav('overview');
            }
        }
    };

    function setAetherLabPath(path, replace = false) {
        path = normalizeAetherLabPath(path);

        if (kiteIsArtist() && adminOnlyPaths.has(path)) {
            showAetherLabAccess404();
            return;
        }

        try { sessionStorage.setItem(AETHERLAB_ROUTE_KEY, path); } catch (e) {}

        const targetUrl = buildBrowserUrl(path);
        const currentUrl = location.pathname + location.search;
        if (currentUrl !== targetUrl) {
            try {
                if (replace) history.replaceState({ kitePath: path }, '', targetUrl);
                else history.pushState({ kitePath: path }, '', targetUrl);
            } catch (e) {}
        }
    }

    function syncInitialBrowserUrl() {
        const incoming = extractIncomingRoute();
        if (incoming.fromUrl && incoming.path && pathToAction[incoming.path]) {
            try { sessionStorage.setItem(AETHERLAB_ROUTE_KEY, incoming.path); } catch (e) {}
            const targetUrl = buildBrowserUrl(incoming.path);
            if (location.pathname + location.search !== targetUrl) {
                try { history.replaceState({ kitePath: incoming.path }, '', targetUrl); } catch (e) {}
            }
        }
    }

    function openCurrentPath(options) {
        patchNavigation();
        const fromPopState = !!(options && options.fromPopState);
        let path = '';

        if (fromPopState) {
            path = normalizeAetherLabPath(location.pathname);
        } else {
            const incoming = extractIncomingRoute();
            if (incoming.fromUrl && incoming.path && pathToAction[incoming.path]) {
                path = incoming.path;
            } else {
                path = '/dashboard';
            }
        }

        path = normalizeAetherLabPath(path);
        if (!pathToAction[path]) path = '/dashboard';

        try { sessionStorage.setItem(AETHERLAB_ROUTE_KEY, path); } catch (e) {}

        if (!fromPopState) {
            const targetUrl = buildBrowserUrl(path);
            if (location.pathname + location.search !== targetUrl) {
                try { history.replaceState({ kitePath: path }, '', targetUrl); } catch (e) {}
            }
        }

        if (kiteIsArtist() && adminOnlyPaths.has(path)) {
            initialRouteOpened = true;
            showAetherLabAccess404();
            return;
        }

        hideAetherLabAccess404();

        const action = pathToAction[path] || pathToAction['/dashboard'];

        initialRouteOpened = true;
        window.__kiteRouteOpening = true;
        try {
            action();
        } catch (e) {
            console.warn('AetherLab route open error:', e);
        }
        window.__kiteRouteOpening = false;
    }

    function patchNavigation() {
        if (typeof window.nav === 'function' && !window.nav.__kitePatched) {
            const oldNav = window.nav;
            window.nav = function (section) {
                if (kiteIsArtist() && adminOnlySections.has(section)) {
                    showAetherLabAccess404();
                    return;
                }

                hideAetherLabAccess404();

                const result = oldNav.apply(this, arguments);
                if (!window.__kiteRouteOpening && sectionRoutes[section] && getAetherSection() === section) {
                    let targetRoute = sectionRoutes[section];
                    if ((section === 'userChat' || section === 'adminChats') && window.__aetherSupportTab === 'tickets') {
                        targetRoute = '/support-ticket';
                    }
                    setAetherLabPath(targetRoute);
                }
                return result;
            };
            window.nav.__kitePatched = true;
            try { nav = window.nav; } catch (e) {}
        }

        if (typeof window.navCatalog === 'function' && !window.navCatalog.__kitePatched) {
            const oldNavCatalog = window.navCatalog;
            window.navCatalog = function (type) {
                hideAetherLabAccess404();

                const result = oldNavCatalog.apply(this, arguments);
                if (!window.__kiteRouteOpening && catalogRoutes[type] && getAetherSection() === 'catalog') {
                    setAetherLabPath(catalogRoutes[type]);
                }
                return result;
            };
            window.navCatalog.__kitePatched = true;
            try { navCatalog = window.navCatalog; } catch (e) {}
        }

        if (typeof window.startNewRelease === 'function' && !window.startNewRelease.__kitePatched) {
            const oldStartNewRelease = window.startNewRelease;
            window.startNewRelease = function () {
                hideAetherLabAccess404();

                const result = oldStartNewRelease.apply(this, arguments);
                if (!window.__kiteRouteOpening && getAetherSection() === 'newRelease') {
                    setAetherLabPath('/new-release');
                }
                return result;
            };
            window.startNewRelease.__kitePatched = true;
            try { startNewRelease = window.startNewRelease; } catch (e) {}
        }

        if (typeof window.openFinancialReports === 'function' && !window.openFinancialReports.__kitePatched) {
            const oldOpenFinance = window.openFinancialReports;
            window.openFinancialReports = function () {
                hideAetherLabAccess404();

                const result = oldOpenFinance.apply(this, arguments);
                if (!window.__kiteRouteOpening && getAetherSection() === 'financialReports') {
                    setAetherLabPath('/financial-reports');
                }
                return result;
            };
            window.openFinancialReports.__kitePatched = true;
            try { openFinancialReports = window.openFinancialReports; } catch (e) {}
        }
    }

    syncInitialBrowserUrl();
    window.getAetherLabUrlLangCode = getCurrentUrlLangCode;
    window.setAetherLabPath = setAetherLabPath;
    window.openAetherLabCurrentPath = openCurrentPath;
    window.addEventListener('popstate', function () {
        if (getAetherUser()) {
            openCurrentPath({ fromPopState: true });
        }
    });

    function bootAetherRouter() {
        patchNavigation();
        let ticks = 0;
        const routeTimer = setInterval(function () {
            ticks++;
            patchNavigation();
            const app = document.getElementById('appView');
            if (app && !app.classList.contains('hidden')) {
                if (!initialRouteOpened) {
                    openCurrentPath();
                }
                if (window.openFinancialReports && window.openFinancialReports.__kitePatched) {
                    clearInterval(routeTimer);
                }
            }
            if (ticks > 100) clearInterval(routeTimer);
        }, 300);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAetherRouter);
    else bootAetherRouter();
})();
