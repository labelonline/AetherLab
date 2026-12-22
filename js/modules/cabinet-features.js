/* AetherLab Cabinet Role, Label Role, Artists Directory & Pretty Unicode URL Helpers */
(function () {
    'use strict';

    const PRETTY_ORIGIN = 'https://аетхерлаб.online';
    const PUNYCODE_HOST_RE = /https?:\/\/(?:www\.)?xn--80aadoa0b8ao1a\.online/gi;
    let roleConsentChecked = false;
    let editingArtistState = null; // { mode: 'edit'|'add', key: '', originalName: '', photo: '' }

    function getCurrentUserSafe() {
        try { return typeof currentUser !== 'undefined' ? currentUser : null; } catch (e) { return null; }
    }

    function isMainAdminSafe(user) {
        const u = user || getCurrentUserSafe();
        if (!u) return false;
        if (typeof isMainAdministrator === 'function') return isMainAdministrator(u);
        try { return String(u.email || '').toLowerCase().trim() === String(ADMIN_EMAIL || '').toLowerCase().trim(); } catch (e) { return false; }
    }

    function isArtistOnlyRole(user) {
        const u = user || getCurrentUserSafe();
        return !!(u && u.role === 'Artist' && !isMainAdminSafe(u));
    }

    function isLabelRole(user) {
        const u = user || getCurrentUserSafe();
        return !!(u && u.role === 'Label');
    }

    function isAdminRole(user) {
        const u = user || getCurrentUserSafe();
        return !!(u && (u.role === 'Administrator' || isMainAdminSafe(u)));
    }

    function normalizeArtistKey(name) {
        return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
    }

    function splitArtistNames(raw) {
        return String(raw || '')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);
    }

    function getLockedArtistNameForUser(user) {
        const u = user || getCurrentUserSafe();
        if (!u) return '';
        if (u.lockedArtistName && String(u.lockedArtistName).trim()) {
            return String(u.lockedArtistName).trim();
        }
        const qs = (typeof appState !== 'undefined' && Array.isArray(appState.questionnaires)) ? appState.questionnaires : [];
        if (u.createdFromQuestionnaire) {
            const byId = qs.find(q => q && String(q.id) === String(u.createdFromQuestionnaire) && q.type !== 'role_upgrade');
            if (byId && byId.artistName && String(byId.artistName).trim()) {
                return String(byId.artistName).trim();
            }
        }
        const uEmail = String(u.email || '').toLowerCase().trim();
        if (uEmail) {
            const byEmail = qs.find(q => q && q.type !== 'role_upgrade' && String(q.email || '').toLowerCase().trim() === uEmail && q.artistName);
            if (byEmail && String(byEmail.artistName).trim()) {
                return String(byEmail.artistName).trim();
            }
        }
        return String(u.login || '').trim() || 'Артист';
    }

    function getPrettyAetherLabUrl(pathOverride) {
        let p = pathOverride;
        if (typeof p !== 'string') {
            p = String(location.pathname || '/');
            if (location.hostname === 'labelonline.github.io' && p.indexOf('/AetherLab/') === 0) {
                p = '/' + p.slice('/AetherLab/'.length);
            }
        }
        p = String(p || '/').replace(/\/+$/, '') || '/dashboard';
        if (!p.startsWith('/')) p = '/' + p;
        if (p === '/') p = '/dashboard';
        const langCode = typeof window.getAetherLabUrlLangCode === 'function' ? window.getAetherLabUrlLangCode() : 'RU';
        if (!/\/(?:RU|UA|EN)$/i.test(p)) {
            p = p + '/' + langCode;
        }
        const isCustom = location.hostname === 'xn--80aadoa0b8ao1a.online' || location.hostname === 'www.xn--80aadoa0b8ao1a.online';
        if (isCustom) {
            return PRETTY_ORIGIN + p;
        }
        return (location.origin + (location.hostname === 'labelonline.github.io' ? '/AetherLab' : '') + p)
            .replace(PUNYCODE_HOST_RE, PRETTY_ORIGIN);
    }

    async function copyPrettyAetherLabUrl(btn) {
        const pretty = getPrettyAetherLabUrl();
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(pretty);
            } else {
                const ta = document.createElement('textarea');
                ta.value = pretty;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
            }
            if (btn) {
                const span = btn.querySelector('span');
                const old = span ? span.textContent : '';
                if (span) span.textContent = 'Скопировано!';
                setTimeout(() => { if (span) span.textContent = old || 'Скопировать ссылку'; }, 1600);
            }
        } catch (e) {
            if (typeof UI !== 'undefined' && UI.alert) {
                UI.alert('Ссылка на раздел', `<code style="word-break:break-all;">${escapeHTML(pretty)}</code>`);
            }
        }
    }

    function syncPageCopyUrlButton() {
        const titleEl = document.getElementById('pageTitle');
        if (!titleEl) return;
        let wrap = document.getElementById('aetherPageHeaderRow');
        if (!wrap) {
            wrap = document.createElement('div');
            wrap.id = 'aetherPageHeaderRow';
            wrap.className = 'aether-page-header-row';
            titleEl.parentNode.insertBefore(wrap, titleEl);
            wrap.appendChild(titleEl);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'aetherCopyPrettyUrlBtn';
            btn.className = 'aether-copy-url-btn';
            btn.title = 'Скопировать ссылку в виде https://аетхерлаб.online/...';
            btn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 1 0-7l1-1a5 5 0 0 1 7 7l-1 1"></path><path d="M14 11a5 5 0 0 1 0 7l-1 1a5 5 0 0 1-7-7l1-1"></path></svg><span>Скопировать ссылку</span>';
            btn.onclick = function () { copyPrettyAetherLabUrl(btn); };
            wrap.appendChild(btn);
        }
    }

    // Normalize any copied text on the page that contains punycode domain to Unicode Cyrillic domain
    document.addEventListener('copy', function (ev) {
        try {
            const sel = window.getSelection ? String(window.getSelection().toString() || '') : '';
            if (sel && PUNYCODE_HOST_RE.test(sel)) {
                ev.clipboardData.setData('text/plain', sel.replace(PUNYCODE_HOST_RE, PRETTY_ORIGIN));
                ev.preventDefault();
            }
        } catch (e) {}
    });

    // =========================================================================
    // 1. CABINET ROLE SECTION & ROLE UPGRADE QUESTIONNAIRE
    // =========================================================================
    function renderCabinetRole() {
        const u = getCurrentUserSafe();
        if (!u) return;

        const isMain = isMainAdminSafe(u);
        const rawRole = isMain ? 'Administrator' : String(u.role || 'Artist');
        const isArtistCurrent = !isMain && rawRole === 'Artist';
        const isLabelCurrent = !isMain && rawRole === 'Label';
        const isAdminCurrent = isMain || rawRole === 'Administrator';

        const artistCard = document.getElementById('roleCardArtist');
        const labelCard = document.getElementById('roleCardLabel');
        const artistBadge = document.getElementById('roleBadgeArtist');
        const labelBadge = document.getElementById('roleBadgeLabel');
        const adminBanner = document.getElementById('cabinetRoleAdminBanner');
        const roleEl = document.getElementById('cabinetRoleCurrentValue');
        const upgradeBtn = document.getElementById('btnUpgradeRoleOpen');

        if (artistCard) artistCard.classList.toggle('is-current-role', isArtistCurrent);
        if (labelCard) labelCard.classList.toggle('is-current-role', isLabelCurrent);
        if (artistBadge) artistBadge.classList.toggle('hidden', !isArtistCurrent);
        if (labelBadge) labelBadge.classList.toggle('hidden', !isLabelCurrent);

        if (adminBanner) adminBanner.classList.toggle('hidden', !isAdminCurrent);
        if (roleEl) {
            roleEl.textContent = typeof getUserRoleName === 'function' ? getUserRoleName(u) : (u.role || 'Артист');
        }

        if (upgradeBtn) {
            if (isLabelCurrent) {
                upgradeBtn.textContent = 'Ваша текущая роль';
                upgradeBtn.disabled = true;
            } else {
                upgradeBtn.textContent = 'Перейти на роль «Лейбл»';
                upgradeBtn.disabled = false;
            }
        }

        const intro = document.getElementById('cabinetRoleIntroPanel');
        const form = document.getElementById('cabinetRoleFormPanel');
        if (intro && form && !window.__aetherRoleFormOpen) {
            intro.classList.remove('hidden');
            form.classList.add('hidden');
        }
    }

    function openRoleUpgradeForm() {
        const u = getCurrentUserSafe();
        window.__aetherRoleFormOpen = true;
        const intro = document.getElementById('cabinetRoleIntroPanel');
        const form = document.getElementById('cabinetRoleFormPanel');
        if (intro) intro.classList.add('hidden');
        if (form) form.classList.remove('hidden');
        const emailEl = document.getElementById('ru_email');
        if (emailEl && !emailEl.value && u && u.email) emailEl.value = u.email;
        roleConsentChecked = false;
        syncRoleConsentUI();
        ['ru_email', 'ru_labelName', 'ru_socials', 'ru_reason'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.remove('error-field');
        });
    }

    function closeRoleUpgradeForm() {
        window.__aetherRoleFormOpen = false;
        const intro = document.getElementById('cabinetRoleIntroPanel');
        const form = document.getElementById('cabinetRoleFormPanel');
        if (form) form.classList.add('hidden');
        if (intro) intro.classList.remove('hidden');
    }

    function syncRoleConsentUI() {
        const wrap = document.getElementById('ru_consent_wrap');
        const input = document.getElementById('ru_consent');
        const submitBtn = document.getElementById('ru_submitBtn');
        if (wrap) {
            wrap.classList.toggle('checked', !!roleConsentChecked);
            wrap.setAttribute('aria-checked', roleConsentChecked ? 'true' : 'false');
        }
        if (input) input.checked = !!roleConsentChecked;
        if (submitBtn) submitBtn.disabled = !roleConsentChecked;
    }

    function toggleRoleConsent() {
        roleConsentChecked = !roleConsentChecked;
        syncRoleConsentUI();
    }

    async function submitRoleUpgradeQuestionnaire() {
        const u = getCurrentUserSafe();
        if (!u) return;
        const emailEl = document.getElementById('ru_email');
        const labelEl = document.getElementById('ru_labelName');
        const socialsEl = document.getElementById('ru_socials');
        const reasonEl = document.getElementById('ru_reason');
        const fields = [emailEl, labelEl, socialsEl, reasonEl];
        fields.forEach(el => el && el.classList.remove('error-field'));

        const email = (emailEl ? emailEl.value : '').toLowerCase().trim();
        const labelName = (labelEl ? labelEl.value : '').trim();
        const socialLinks = (socialsEl ? socialsEl.value : '').trim();
        const reason = (reasonEl ? reasonEl.value : '').trim();

        let hasErr = false;
        if (!email || !email.includes('@')) { if (emailEl) emailEl.classList.add('error-field'); hasErr = true; }
        if (!labelName) { if (labelEl) labelEl.classList.add('error-field'); hasErr = true; }
        if (!socialLinks) { if (socialsEl) socialsEl.classList.add('error-field'); hasErr = true; }
        if (!reason) { if (reasonEl) reasonEl.classList.add('error-field'); hasErr = true; }
        if (hasErr) return UI.alert('Ошибка', 'Заполните все поля анкеты.');

        if (!roleConsentChecked) {
            return UI.alert('Требуется согласие', 'Поставьте галочку согласия с условиями, чтобы отправить анкету.');
        }

        const btn = document.getElementById('ru_submitBtn');
        const oldText = btn ? btn.innerText : 'Отправить';
        if (btn) { btn.disabled = true; btn.innerText = 'Отправка...'; }

        const id = 'q_role_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        const item = {
            id,
            type: 'role_upgrade',
            questionnaireLabel: 'Смена роли кабинета',
            targetRole: 'Label',
            userId: String(u.id || ''),
            userLogin: String(u.login || ''),
            userEmail: String(u.email || '').toLowerCase().trim(),
            currentRole: String(u.role || 'Artist'),
            currentRoleName: typeof getUserRoleName === 'function' ? getUserRoleName(u) : String(u.role || 'Артист'),
            email,
            labelName,
            artistName: labelName,
            socialLinks,
            reason,
            artistDescription: reason,
            description: reason,
            consentAccepted: true,
            status: 'На проверке',
            createdAt: Date.now(),
            updatedAt: Date.now()
        };

        try {
            appState.questionnaires = [item].concat((appState.questionnaires || []).filter(q => q.id !== id));
            await db.ref('questionnaires/' + id).set(item);
            fields.forEach(el => { if (el) el.value = ''; });
            roleConsentChecked = false;
            syncRoleConsentUI();
            closeRoleUpgradeForm();
            UI.alert('Заявка отправлена', 'Ваша анкета на смену роли кабинета (Лейбл) отправлена главному администратору на рассмотрение.');
        } catch (err) {
            console.error(err);
            UI.alert('Ошибка', 'Не удалось отправить анкету. Проверьте подключение к интернету и попробуйте ещё раз.');
        } finally {
            if (btn) {
                btn.innerText = oldText || 'Отправить';
                btn.disabled = !roleConsentChecked;
            }
        }
    }

    // =========================================================================
    // 2. ARTISTS DIRECTORY SECTION (Single-Row Table, Domain Logos, Cabinet Picker)
    // =========================================================================
    function getUserSavedArtistProfilesMap(user) {
        const u = user || getCurrentUserSafe();
        const raw = u && u.artistProfiles ? u.artistProfiles : {};
        const map = {};
        if (Array.isArray(raw)) {
            raw.forEach(p => {
                if (p && p.name) map[normalizeArtistKey(p.name)] = Object.assign({}, p);
            });
        } else if (raw && typeof raw === 'object') {
            Object.keys(raw).forEach(k => {
                const p = raw[k];
                if (p && p.name) map[normalizeArtistKey(p.name)] = Object.assign({}, p);
            });
        }
        return map;
    }

    function getAllowedArtistsForArtistUser(user) {
        const u = user || getCurrentUserSafe();
        if (!u) return [];
        const savedMap = getUserSavedArtistProfilesMap(u);
        const hiddenSet = new Set((Array.isArray(u.hiddenArtists) ? u.hiddenArtists : []).map(normalizeArtistKey));
        const namesOrdered = [];
        const seen = new Set();

        const pushName = (rawName, ignoreHidden) => {
            const clean = String(rawName || '').trim();
            const key = normalizeArtistKey(clean);
            if (!clean || !key || seen.has(key)) return;
            if (!ignoreHidden && hiddenSet.has(key)) return;
            seen.add(key);
            namesOrdered.push({ key, name: clean });
        };

        // 1. Primary locked artist from questionnaire / login (always present)
        pushName(getLockedArtistNameForUser(u), true);

        // 2. Additional artists explicitly granted by Main Administrator
        if (Array.isArray(u.allowedArtists)) {
            u.allowedArtists.forEach(n => pushName(n, false));
        }

        // 3. Backward-compatible fallback: profiles marked addedByAdmin
        Object.values(savedMap).forEach(p => {
            if (p && p.name && p.addedByAdmin) pushName(p.name, false);
        });

        return namesOrdered.map((entry, idx) => {
            const existing = savedMap[entry.key] || (idx === 0 && Object.keys(savedMap).length === 1 && !Object.values(savedMap)[0].addedByAdmin ? Object.values(savedMap)[0] : {}) || {};
            return {
                key: entry.key,
                name: entry.name,
                photo: existing.photo || '',
                description: existing.description || '',
                email: existing.email || (idx === 0 ? (u.email || '') : ''),
                socials: Object.assign({
                    telegram: '', tiktok: '', youtube: '', instagram: '', genius: '', website: ''
                }, existing.socials || {}),
                extraLinks: Array.isArray(existing.extraLinks) ? existing.extraLinks.slice() : [],
                locked: true
            };
        });
    }

    function getArtistsListForCurrentUser() {
        const u = getCurrentUserSafe();
        if (!u) return [];

        // Artist role: primary artist from questionnaire + any extra artists added by Main Administrator
        if (isArtistOnlyRole(u)) {
            return getAllowedArtistsForArtistUser(u);
        }

        const hiddenSet = new Set((Array.isArray(u.hiddenArtists) ? u.hiddenArtists : []).map(normalizeArtistKey));
        const renameMap = (u.artistRenames && typeof u.artistRenames === 'object') ? u.artistRenames : {};
        const byKey = {};

        const upsert = (name, meta, sourceKey) => {
            let finalName = String(name || '').trim();
            if (!finalName) return;
            const origKey = normalizeArtistKey(sourceKey || finalName);
            if (hiddenSet.has(origKey)) return;
            if (renameMap[origKey]) finalName = String(renameMap[origKey]).trim();
            const key = normalizeArtistKey(finalName);
            if (!key || hiddenSet.has(key)) return;
            const prev = byKey[key] || {
                key,
                name: finalName,
                photo: '',
                description: '',
                email: '',
                socials: { telegram: '', tiktok: '', youtube: '', instagram: '', genius: '', website: '' },
                extraLinks: [],
                sourceKeys: []
            };
            if (!prev.sourceKeys.includes(origKey)) prev.sourceKeys.push(origKey);
            if (meta) {
                if (meta.name) prev.name = meta.name;
                if (meta.photo) prev.photo = meta.photo;
                if (meta.description) prev.description = meta.description;
                if (meta.email) prev.email = meta.email;
                if (meta.socials) {
                    prev.socials = Object.assign({}, prev.socials, meta.socials);
                }
                if (Array.isArray(meta.extraLinks) && meta.extraLinks.length) {
                    prev.extraLinks = meta.extraLinks.slice();
                }
            }
            byKey[key] = prev;
        };

        if (isMainAdminSafe(u)) {
            // Main Administrator: ALL artists from ALL releases on the entire site (split by comma!)
            const allReleases = (typeof appState !== 'undefined' && Array.isArray(appState.releases)) ? appState.releases : [];
            allReleases.forEach(r => {
                if (!r) return;
                splitArtistNames(r.artist).forEach(a => upsert(a, null, a));
                if (Array.isArray(r.tracks)) {
                    r.tracks.forEach(t => {
                        if (t && t.artist) splitArtistNames(t.artist).forEach(a => upsert(a, null, a));
                    });
                }
            });
            // Merge profile metadata & allowed artists from all users
            const allUsers = (typeof appState !== 'undefined' && Array.isArray(appState.users)) ? appState.users : [];
            allUsers.forEach(other => {
                if (!other || other.isDeletedCabinet || String(other.id) === String(u.id)) return;
                if (Array.isArray(other.allowedArtists)) {
                    other.allowedArtists.forEach(a => upsert(a, null, a));
                }
                const oMap = getUserSavedArtistProfilesMap(other);
                Object.values(oMap).forEach(p => upsert(p.name, p, p.name));
            });
        } else {
            // Label or regular Administrator: artists from visible releases (split by comma)
            const rels = typeof getReleasesVisibleToCurrentUser === 'function' ? getReleasesVisibleToCurrentUser() : [];
            rels.forEach(r => {
                if (!r) return;
                splitArtistNames(r.artist).forEach(a => upsert(a, null, a));
                if (Array.isArray(r.tracks)) {
                    r.tracks.forEach(t => {
                        if (t && t.artist) splitArtistNames(t.artist).forEach(a => upsert(a, null, a));
                    });
                }
            });
            if (Array.isArray(u.allowedArtists)) {
                u.allowedArtists.forEach(a => upsert(a, null, a));
            }
        }

        // Apply current user's own saved / manually added / edited profiles last (highest priority)
        const ownMap = getUserSavedArtistProfilesMap(u);
        Object.values(ownMap).forEach(p => {
            const key = normalizeArtistKey(p.name);
            if (!key || hiddenSet.has(key)) return;
            const existing = byKey[key] || {
                key,
                name: p.name,
                photo: '',
                description: '',
                email: '',
                socials: { telegram: '', tiktok: '', youtube: '', instagram: '', genius: '', website: '' },
                extraLinks: [],
                sourceKeys: [key]
            };
            byKey[key] = Object.assign({}, existing, {
                key,
                name: p.name,
                photo: p.photo || '',
                description: p.description || '',
                email: p.email || '',
                socials: Object.assign({
                    telegram: '', tiktok: '', youtube: '', instagram: '', genius: '', website: ''
                }, p.socials || {}),
                extraLinks: Array.isArray(p.extraLinks) ? p.extraLinks.slice() : (existing.extraLinks || [])
            });
        });

        const list = Object.values(byKey);
        if (!list.length && u.login && !hiddenSet.has(normalizeArtistKey(u.login))) {
            list.push({
                key: normalizeArtistKey(u.login),
                name: String(u.login).trim(),
                photo: '',
                description: '',
                email: u.email || '',
                socials: { telegram: '', tiktok: '', youtube: '', instagram: '', genius: '', website: '' },
                extraLinks: [],
                sourceKeys: [normalizeArtistKey(u.login)]
            });
        }

        return list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ru', { sensitivity: 'base' }));
    }

    function normalizeSocialHref(platform, value) {
        const raw = String(value || '').trim();
        if (!raw) return '';
        if (/^https?:\/\//i.test(raw)) return raw;
        if (platform === 'telegram') {
            return 'https://t.me/' + raw.replace(/^@+/, '');
        }
        if (platform === 'instagram') {
            return 'https://instagram.com/' + raw.replace(/^@+/, '');
        }
        if (platform === 'tiktok') {
            const handle = raw.startsWith('@') ? raw : '@' + raw;
            return 'https://tiktok.com/' + handle;
        }
        return 'https://' + raw.replace(/^\/+/, '');
    }

    function detectSocialPlatform(href, fallbackKey) {
        let host = '';
        try {
            host = new URL(href).hostname.toLowerCase().replace(/^www\./, '');
        } catch (e) {
            host = String(href || '').toLowerCase();
        }

        if (host.includes('spotify.com') || host.includes('spoti.fi')) {
            return {
                id: 'spotify', name: 'Spotify', color: '#1DB954',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.42a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.56-1.15a.75.75 0 0 1-.33-1.46c4.58-1.05 8.5-.6 11.67 1.33a.75.75 0 0 1 .25 1.03zm1.22-2.72a.94.94 0 0 1-1.29.31c-3.23-1.99-8.15-2.56-11.97-1.4a.94.94 0 1 1-.55-1.8c4.37-1.32 9.8-.68 13.5 1.6a.94.94 0 0 1 .31 1.29zm.11-2.83C14.04 8.57 7.66 8.36 3.96 9.48a1.12 1.12 0 1 1-.65-2.15c4.25-1.29 11.3-1.04 15.75 1.6a1.12 1.12 0 0 1-1.15 1.94z"/></svg>'
            };
        }
        if (host.includes('music.apple.com') || host.includes('itunes.apple.com') || host.includes('apple.co')) {
            return {
                id: 'apple', name: 'Apple Music', color: '#FA243C',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M18.5 3.2v11.15a3.35 3.35 0 1 1-1.8-2.97V7.45l-7.9 1.68v7.67a3.35 3.35 0 1 1-1.8-2.97V6.6c0-.72.5-1.34 1.2-1.49l8.5-1.82c.93-.2 1.8.51 1.8 1.46z"/></svg>'
            };
        }
        if (host.includes('music.yandex') || host.includes('yandex.')) {
            return {
                id: 'yandex', name: 'Яндекс Музыка', color: '#FFCC00',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.1 15h-1.85v-4.25h-1.02L9.9 17H7.82l2.58-4.63A3.57 3.57 0 0 1 8.4 9.1c0-2.1 1.47-3.45 3.87-3.45h2.83V17zm-1.85-9.8h-.98c-1.22 0-1.95.73-1.95 1.93 0 1.23.7 1.95 1.95 1.95h.98V7.2z"/></svg>'
            };
        }
        if (host.includes('vk.com') || host.includes('vk.ru') || host.includes('vk.me')) {
            return {
                id: 'vk', name: 'VK', color: '#0077FF',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12.78 17.5c-5.47 0-8.59-3.75-8.72-10h2.74c.09 4.59 2.11 6.53 3.71 6.93V7.5h2.58v3.96c1.58-.17 3.24-1.98 3.8-3.96h2.58a7.83 7.83 0 0 1-3.57 4.98 8.08 8.08 0 0 1 4.18 5.02h-2.84c-.6-1.87-2.1-3.32-4.1-3.52v3.52h-.36z"/></svg>'
            };
        }
        if (host.includes('t.me') || host.includes('telegram.') || (!host && fallbackKey === 'telegram')) {
            return {
                id: 'telegram', name: 'Telegram', color: '#29B6F6',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M21.4 4.3 2.9 11.4c-1.26.5-1.25 1.21-.23 1.53l4.75 1.48 11-6.94c.52-.32 1-.15.6.2l-8.9 8.04-.35 4.94c.5 0 .72-.23 1-.5l2.4-2.33 4.98 3.68c.92.5 1.58.24 1.8-.85l3.27-15.4c.33-1.34-.5-1.95-1.82-1.45z"/></svg>'
            };
        }
        if (host.includes('tiktok.com') || (!host && fallbackKey === 'tiktok')) {
            return {
                id: 'tiktok', name: 'TikTok', color: '#25F4EE',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-2.59-2.59c.27 0 .54.04.79.12V9.77a5.7 5.7 0 1 0 4.89 5.63V9.09a7.35 7.35 0 0 0 4.3 1.38V7.4a4.28 4.28 0 0 1-3.24-1.58z"/></svg>'
            };
        }
        if (host.includes('youtube.com') || host.includes('youtu.be') || (!host && fallbackKey === 'youtube')) {
            return {
                id: 'youtube', name: 'YouTube', color: '#FF3B30',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M21.8 8s-.2-1.4-.8-2c-.8-.8-1.6-.8-2-.9C16.2 4.9 12 4.9 12 4.9h0s-4.2 0-7 .2c-.4.1-1.2.1-2 .9-.6.6-.8 2-.8 2S2 9.6 2 11.2v1.5c0 1.6.2 3.2.2 3.2s.2 1.4.8 2c.8.8 1.8.8 2.2.9 1.6.1 6.8.2 6.8.2s4.2 0 7-.2c.4-.1 1.2-.1 2-.9.6-.6.8-2 .8-2s.2-1.6.2-3.2v-1.5C22 9.6 21.8 8 21.8 8zM9.9 14.8V9.2l5.4 2.8-5.4 2.8z"/></svg>'
            };
        }
        if (host.includes('instagram.com') || host.includes('instagr.am') || (!host && fallbackKey === 'instagram')) {
            return {
                id: 'instagram', name: 'Instagram', color: '#E1306C',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"></circle></svg>'
            };
        }
        if (host.includes('genius.com') || (!host && fallbackKey === 'genius')) {
            return {
                id: 'genius', name: 'Genius', color: '#FFFF64',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12.2 4C7.5 4 4 7.45 4 12s3.5 8 8.2 8c4.4 0 7.6-2.95 7.8-7.45V11h-7.8v2.6h4.6c-.45 2.05-2.1 3.5-4.6 3.5-3.05 0-5.2-2.2-5.2-5.1s2.15-5.1 5.2-5.1c1.55 0 2.9.6 3.85 1.55l2.15-2.1C16.7 4.9 14.65 4 12.2 4z"/></svg>'
            };
        }
        if (host.includes('soundcloud.com')) {
            return {
                id: 'soundcloud', name: 'SoundCloud', color: '#FF5500',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 10.5c-.4 0-.8.08-1.15.22A4.5 4.5 0 0 0 12 7c-.35 0-.7.04-1.02.12v9.88h6.52a3.25 3.25 0 1 0 0-6.5zM9.2 8.2a.65.65 0 0 0-.65.65v7.5a.65.65 0 1 0 1.3 0v-7.5a.65.65 0 0 0-.65-.65zm-2.3 1.9a.65.65 0 0 0-.65.65v5.6a.65.65 0 1 0 1.3 0v-5.6a.65.65 0 0 0-.65-.65zm-2.3 1.7a.65.65 0 0 0-.65.65v3.9a.65.65 0 1 0 1.3 0v-3.9a.65.65 0 0 0-.65-.65z"/></svg>'
            };
        }
        if (host.includes('x.com') || host.includes('twitter.com')) {
            return {
                id: 'x', name: 'X', color: '#E2E8F0',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M18.24 3H21l-6.56 7.5L22 21h-6.06l-4.74-6.2L5.77 21H3l7.02-8.02L2.5 3h6.21l4.29 5.67L18.24 3zm-1.06 16.2h1.68L7.64 4.7H5.84l11.34 14.5z"/></svg>'
            };
        }
        if (host.includes('discord.gg') || host.includes('discord.com')) {
            return {
                id: 'discord', name: 'Discord', color: '#5865F2',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M19.54 5.3A16.5 16.5 0 0 0 15.4 4a11.3 11.3 0 0 0-.52 1.07 15.3 15.3 0 0 0-5.76 0A11.3 11.3 0 0 0 8.6 4a16.5 16.5 0 0 0-4.14 1.3C1.83 9.25 1.12 13.1 1.48 16.9a16.7 16.7 0 0 0 5.08 2.58c.41-.56.78-1.15 1.1-1.78-.6-.23-1.18-.5-1.72-.83.14-.1.28-.21.42-.32 3.32 1.55 6.94 1.55 10.22 0 .14.11.28.22.42.32-.54.33-1.12.6-1.72.83.32.63.69 1.22 1.1 1.78a16.6 16.6 0 0 0 5.08-2.58c.42-4.4-.72-8.22-3.02-11.6zM8.68 14.56c-.99 0-1.8-.91-1.8-2.03s.8-2.03 1.8-2.03 1.82.91 1.8 2.03c0 1.12-.8 2.03-1.8 2.03zm6.64 0c-.99 0-1.8-.91-1.8-2.03s.8-2.03 1.8-2.03 1.82.91 1.8 2.03c0 1.12-.8 2.03-1.8 2.03z"/></svg>'
            };
        }
        if (host.includes('twitch.tv')) {
            return {
                id: 'twitch', name: 'Twitch', color: '#9146FF',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M4.2 3L3 6.2v13.6h4.2V22l2.6-2.2h3.8L21 12.6V3H4.2zm14.8 8.8l-3 3h-4.6l-2.6 2.2v-2.2H5.6V4.8h13.4v7zM15 7.4h-1.8v4.2H15V7.4zm-4.4 0H8.8v4.2h1.8V7.4z"/></svg>'
            };
        }
        if (host.includes('deezer.com')) {
            return {
                id: 'deezer', name: 'Deezer', color: '#A238FF',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="15" width="3.5" height="3" rx=".7"/><rect x="8" y="12" width="3.5" height="6" rx=".7"/><rect x="13" y="9" width="3.5" height="9" rx=".7"/><rect x="18" y="6" width="3.5" height="12" rx=".7"/></svg>'
            };
        }
        if (host.includes('band.link') || host.includes('bandlink')) {
            return {
                id: 'bandlink', name: 'BandLink', color: '#FF3366',
                svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>'
            };
        }

        // Default Website globe icon
        return {
            id: 'website', name: host || 'Website', color: '#38BDF8',
            svg: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><line x1="3.6" y1="9" x2="20.4" y2="9"></line><line x1="3.6" y1="15" x2="20.4" y2="15"></line><path d="M11.5 3a17 17 0 0 0 0 18"></path><path d="M12.5 3a17 17 0 0 1 0 18"></path></svg>'
        };
    }

    function collectArtistSocialLinks(artist) {
        const items = [];
        const seenHref = new Set();
        const soc = (artist && artist.socials) ? artist.socials : {};
        ['telegram', 'tiktok', 'youtube', 'instagram', 'genius', 'website'].forEach(k => {
            const val = String(soc[k] || '').trim();
            if (!val) return;
            const href = normalizeSocialHref(k, val);
            if (!href || seenHref.has(href.toLowerCase())) return;
            seenHref.add(href.toLowerCase());
            items.push({ href, key: k });
        });
        const extras = Array.isArray(artist && artist.extraLinks) ? artist.extraLinks : [];
        extras.forEach(raw => {
            const val = String(raw || '').trim();
            if (!val) return;
            const href = normalizeSocialHref('website', val);
            if (!href || seenHref.has(href.toLowerCase())) return;
            seenHref.add(href.toLowerCase());
            items.push({ href, key: 'website' });
        });
        return items;
    }

    function buildDescPreview(desc) {
        const clean = String(desc || '').replace(/\s+/g, ' ').trim();
        if (!clean) return '';
        const words = clean.split(' ');
        if (words.length <= 3 && clean.length <= 24) return clean;
        let snippet = words.slice(0, 3).join(' ');
        if (snippet.length > 26) snippet = snippet.slice(0, 24).trim();
        return snippet;
    }

    function buildEmailPreview(email) {
        const clean = String(email || '').trim();
        if (!clean) return '';
        return clean.slice(0, Math.min(6, clean.length));
    }

    function renderArtistsSection() {
        const grid = document.getElementById('artistsGrid');
        if (!grid) return;
        const u = getCurrentUserSafe();
        if (!u) return;

        const sub = document.getElementById('artistsSectionSubtitle');
        if (sub) {
            if (isMainAdminSafe(u)) sub.textContent = 'Все артисты со всех релизов AetherLab (редактирование, добавление и удаление)';
            else if (isArtistOnlyRole(u)) {
                const cnt = getAllowedArtistsForArtistUser(u).length;
                sub.textContent = cnt > 1 ? 'Профили артистов, доступных в вашем кабинете' : 'Профиль вашего артиста из анкеты';
            } else {
                sub.textContent = 'Управление профилями артистов вашего кабинета';
            }
        }

        const q = (document.getElementById('searchArtistsInput')?.value || '').trim().toLowerCase();
        let list = getArtistsListForCurrentUser();
        if (q) {
            list = list.filter(a => `${a.name} ${a.description || ''} ${a.email || ''}`.toLowerCase().includes(q));
        }

        if (!list.length) {
            grid.innerHTML = '<div class="empty-panel">Артисты пока не найдены.</div>';
            return;
        }

        const vinylPlaceholderSvg = '<svg class="artist-vinyl-placeholder" width="42" height="42" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#e5e7eb"/><circle cx="20" cy="20" r="14" fill="#d1d5db"/><circle cx="20" cy="20" r="3.4" fill="#9ca3af"/></svg>';
        const pencilSvg = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>';
        const trashSvg = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';

        const rowsHtml = list.map(a => {
            const safeKey = escapeAttr(a.key);
            const avatarHtml = a.photo
                ? `<img src="${escapeAttr(a.photo)}" alt="${escapeAttr(a.name)}">`
                : vinylPlaceholderSvg;

            const descText = String(a.description || '').trim();
            const descCellHtml = descText
                ? `<span class="artist-cell-snippet">${escapeHTML(buildDescPreview(descText))}…</span><button type="button" class="artist-more-btn" onclick="openArtistDetailPopup('${safeKey}', 'description')">Далее</button>`
                : '<span class="artist-cell-empty">—</span>';

            const links = collectArtistSocialLinks(a);
            const socialsCellHtml = links.length
                ? `<div class="artist-social-icons">${links.map(item => {
                    const plat = detectSocialPlatform(item.href, item.key);
                    return `<a class="artist-social-icon-btn" href="${escapeAttr(item.href)}" target="_blank" rel="noopener noreferrer" title="${escapeAttr(plat.name)}" aria-label="${escapeAttr(plat.name)}" style="--brand-color:${escapeAttr(plat.color)};">${plat.svg}</a>`;
                }).join('')}</div>`
                : '<span class="artist-cell-empty">—</span>';

            const emailText = String(a.email || '').trim();
            const emailCellHtml = emailText
                ? `<span class="artist-cell-snippet">${escapeHTML(buildEmailPreview(emailText))}…</span><button type="button" class="artist-more-btn" onclick="openArtistDetailPopup('${safeKey}', 'email')">Далее</button>`
                : '<span class="artist-cell-empty">—</span>';

            return `<div class="artist-list-row">
                <div class="artist-col artist-col-name">
                    <div class="artist-row-avatar">${avatarHtml}</div>
                    <div class="artist-row-name-text">${escapeHTML(a.name)}</div>
                </div>
                <div class="artist-col artist-col-desc" data-col-label="Описание">
                    <div class="artist-col-inline">${descCellHtml}</div>
                </div>
                <div class="artist-col artist-col-socials" data-col-label="Соц. сети">
                    ${socialsCellHtml}
                </div>
                <div class="artist-col artist-col-email" data-col-label="Почта">
                    <div class="artist-col-inline">${emailCellHtml}</div>
                </div>
                <div class="artist-col artist-col-actions">
                    <button type="button" class="artist-row-action-btn" title="Редактировать профиль артиста" aria-label="Редактировать профиль артиста" onclick="openArtistEditModal('${safeKey}')">${pencilSvg}</button>
                    <button type="button" class="artist-row-action-btn danger" title="Удалить артиста" aria-label="Удалить артиста" onclick="handleDeleteArtistClick('${safeKey}')">${trashSvg}</button>
                </div>
            </div>`;
        }).join('');

        grid.innerHTML = `
            <div class="artist-list-head">
                <div>Имя</div>
                <div>Описание</div>
                <div>Соц. сети</div>
                <div>Почта</div>
                <div></div>
            </div>
            <div class="artist-list-body">${rowsHtml}</div>
        `;
    }

    function openArtistDetailPopup(key, field) {
        const list = getArtistsListForCurrentUser();
        const artist = list.find(a => a.key === key);
        if (!artist) return;
        const modal = document.getElementById('artistDetailModal');
        const kicker = document.getElementById('artistDetailKicker');
        const title = document.getElementById('artistDetailTitle');
        const body = document.getElementById('artistDetailBody');
        const actions = document.getElementById('artistDetailActions');
        if (!modal || !body) return;
        ensureModalOnBody(modal);

        if (title) title.textContent = artist.name || 'Артист';
        if (field === 'email') {
            if (kicker) kicker.textContent = 'Почта';
            const email = String(artist.email || '').trim();
            body.innerHTML = `<div class="artist-detail-email-box">${escapeHTML(email || '—')}</div>`;
            if (actions) {
                actions.innerHTML = email
                    ? `<button type="button" class="btn-primary" onclick="copyArtistEmailText('${escapeAttr(email)}', this)">Скопировать почту</button><a class="btn-outline" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center;" href="mailto:${escapeAttr(email)}">Написать</a>`
                    : '';
            }
        } else {
            if (kicker) kicker.textContent = 'Описание';
            body.innerHTML = `<div class="artist-detail-desc-box">${escapeHTML(artist.description || 'Описание пока не добавлено.')}</div>`;
            if (actions) actions.innerHTML = '';
        }
        modal.classList.remove('hidden');
    }

    function closeArtistDetailModal() {
        const modal = document.getElementById('artistDetailModal');
        if (modal) modal.classList.add('hidden');
    }

    async function copyArtistEmailText(email, btn) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(email);
            }
            if (btn) {
                const old = btn.textContent;
                btn.textContent = 'Скопировано!';
                setTimeout(() => { btn.textContent = old; }, 1500);
            }
        } catch (e) {}
    }

    function ensureModalOnBody(modal) {
        if (modal && modal.parentElement !== document.body) {
            document.body.appendChild(modal);
        }
    }

    function openArtistNoticeModal(html) {
        const modal = document.getElementById('artistNoticeModal');
        const text = document.getElementById('artistNoticeText');
        if (!modal || !text) return;
        ensureModalOnBody(modal);
        text.innerHTML = html;
        modal.classList.remove('hidden');
    }

    function closeArtistNoticeModal() {
        const modal = document.getElementById('artistNoticeModal');
        if (modal) modal.classList.add('hidden');
    }

    // Main Administrator cabinet picker ("Выбрать кабинет" dropdown)
    let selectedCabinetIdForArtist = '';

    function resetArtistCabinetTriggerLabel() {
        const label = document.getElementById('artistCabTriggerLabel');
        const contBtn = document.getElementById('artistCabContinueBtn');
        if (label) label.innerHTML = '<span class="artist-cab-trigger-text">Выбрать кабинет</span>';
        if (contBtn) contBtn.disabled = true;
    }

    function setArtistCabinetDropdownOpen(open) {
        const panel = document.getElementById('artistCabDropdownPanel');
        const btn = document.getElementById('artistCabTriggerBtn');
        if (panel) panel.classList.toggle('hidden', !open);
        if (btn) {
            btn.classList.toggle('is-open', !!open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
        if (open) {
            renderArtistCabinetPickerList();
            const search = document.getElementById('artistCabinetSearchInput');
            if (search) setTimeout(() => { try { search.focus(); } catch (e) {} }, 30);
        }
    }

    function toggleArtistCabinetDropdown(ev) {
        if (ev) ev.stopPropagation();
        const panel = document.getElementById('artistCabDropdownPanel');
        const isClosed = !panel || panel.classList.contains('hidden');
        setArtistCabinetDropdownOpen(isClosed);
    }

    function openArtistCabinetPickerModal() {
        const modal = document.getElementById('artistCabinetPickerModal');
        if (!modal) return openArtistEditModal(null);
        ensureModalOnBody(modal);
        selectedCabinetIdForArtist = '';
        resetArtistCabinetTriggerLabel();
        const search = document.getElementById('artistCabinetSearchInput');
        if (search) search.value = '';
        setArtistCabinetDropdownOpen(false);
        renderArtistCabinetPickerList();
        modal.classList.remove('hidden');
    }

    function closeArtistCabinetPickerModal() {
        setArtistCabinetDropdownOpen(false);
        const modal = document.getElementById('artistCabinetPickerModal');
        if (modal) modal.classList.add('hidden');
    }

    function renderArtistCabinetPickerList() {
        const box = document.getElementById('artistCabinetPickerList');
        if (!box) return;
        const q = (document.getElementById('artistCabinetSearchInput')?.value || '').trim().toLowerCase();
        const users = ((typeof appState !== 'undefined' && Array.isArray(appState.users)) ? appState.users : [])
            .filter(x => x && !x.isDeletedCabinet)
            .filter(x => !q || `${x.login || ''} ${x.email || ''} ${typeof getUserRoleName === 'function' ? getUserRoleName(x) : (x.role || '')}`.toLowerCase().includes(q));

        if (!users.length) {
            box.innerHTML = '<div class="empty-panel" style="padding:16px;box-shadow:none;">Кабинеты не найдены.</div>';
            return;
        }

        box.innerHTML = users.map(cab => {
            const roleLabel = typeof getUserRoleName === 'function' ? getUserRoleName(cab) : (cab.role || 'Артист');
            const initial = escapeHTML((cab.login || cab.email || 'U').trim().charAt(0).toUpperCase());
            const av = cab.avatar
                ? `<img src="${escapeAttr(cab.avatar)}" alt="">`
                : initial;
            const artistCount = isArtistOnlyRole(cab) ? getAllowedArtistsForArtistUser(cab).length : Object.keys(getUserSavedArtistProfilesMap(cab)).length;
            const countHint = isArtistOnlyRole(cab) ? `Артистов в кабинете: ${artistCount}` : '';
            const isSel = selectedCabinetIdForArtist && String(selectedCabinetIdForArtist) === String(cab.id);
            return `<button type="button" class="artist-cabinet-option${isSel ? ' is-selected' : ''}" onclick="selectCabinetForNewArtist('${escapeAttr(cab.id)}')">
                <div class="artist-cabinet-option-left">
                    <div class="artist-cabinet-avatar">${av}</div>
                    <div class="artist-cabinet-meta">
                        <div class="artist-cabinet-login">${escapeHTML(cab.login || 'Без логина')}</div>
                        <div class="artist-cabinet-email">${escapeHTML(cab.email || '—')}</div>
                        ${countHint ? `<div class="artist-cabinet-subline">${escapeHTML(countHint)}</div>` : ''}
                    </div>
                </div>
                <span class="artist-cabinet-role-pill">${escapeHTML(roleLabel)}</span>
            </button>`;
        }).join('');
    }

    function selectCabinetForNewArtist(userId) {
        selectedCabinetIdForArtist = String(userId || '');
        const users = (typeof appState !== 'undefined' && Array.isArray(appState.users)) ? appState.users : [];
        const cab = users.find(x => String(x.id) === selectedCabinetIdForArtist);
        const label = document.getElementById('artistCabTriggerLabel');
        const contBtn = document.getElementById('artistCabContinueBtn');
        if (cab && label) {
            const roleLabel = typeof getUserRoleName === 'function' ? getUserRoleName(cab) : (cab.role || 'Артист');
            const initial = escapeHTML((cab.login || cab.email || 'U').trim().charAt(0).toUpperCase());
            const av = cab.avatar ? `<img src="${escapeAttr(cab.avatar)}" alt="">` : initial;
            label.innerHTML = `<span class="artist-cabinet-avatar" style="width:28px!important;height:28px!important;min-width:28px!important;min-height:28px!important;font-size:11px!important;">${av}</span><span class="artist-cab-trigger-text">${escapeHTML(cab.login || cab.email || 'Кабинет')} <span style="opacity:.65;font-weight:600;">(${escapeHTML(roleLabel)})</span></span>`;
        }
        if (contBtn) contBtn.disabled = !selectedCabinetIdForArtist;
        setArtistCabinetDropdownOpen(false);
    }

    function confirmSelectedCabinetForArtist() {
        if (!selectedCabinetIdForArtist) return;
        const chosenId = selectedCabinetIdForArtist;
        closeArtistCabinetPickerModal();
        openArtistEditModal(null, chosenId);
    }

    function handleAddArtistClick() {
        const u = getCurrentUserSafe();
        if (!u) return;
        if (isArtistOnlyRole(u)) {
            const ticketHref = getPrettyAetherLabUrl('/support-ticket');
            openArtistNoticeModal(
                'Упс! Кажется у вас кабинет не подходит по критериям. Чтобы вы могли добавлять других артистов в свой личный кабинет создайте тикет: ' +
                '<a class="artist-notice-link" href="' + escapeAttr(ticketHref) + '" onclick="event.preventDefault(); closeArtistNoticeModal(); if(typeof navSupport===\'function\') navSupport(\'tickets\');">' + escapeHTML(ticketHref) + '</a>'
            );
            return;
        }
        if (isMainAdminSafe(u)) {
            openArtistCabinetPickerModal();
            return;
        }
        openArtistEditModal(null, u.id);
    }

    function handleDeleteArtistClick(key) {
        const u = getCurrentUserSafe();
        if (!u) return;
        if (isArtistOnlyRole(u)) {
            openArtistNoticeModal('Упс! Кажется у вас и так остался один артист. Меньше чем одного артиста вы не можете иметь.');
            return;
        }
        const list = getArtistsListForCurrentUser();
        const artist = list.find(a => a.key === key);
        if (!artist) return;

        UI.confirm(`Удалить артиста «${artist.name}» из вашего кабинета?`, () => {
            const ownMap = getUserSavedArtistProfilesMap(u);
            delete ownMap[artist.key];
            if (Array.isArray(artist.sourceKeys)) {
                artist.sourceKeys.forEach(sk => delete ownMap[sk]);
            }
            u.artistProfiles = ownMap;
            const hidden = new Set((Array.isArray(u.hiddenArtists) ? u.hiddenArtists : []).map(normalizeArtistKey));
            hidden.add(artist.key);
            if (Array.isArray(artist.sourceKeys)) {
                artist.sourceKeys.forEach(sk => hidden.add(sk));
            }
            u.hiddenArtists = Array.from(hidden);
            saveUserDB(u);
            renderArtistsSection();
            syncArtistDatalist();
        });
    }

    function renderArtistPhotoPreview(photoSrc, name) {
        const box = document.getElementById('ap_photo_preview');
        const removeBtn = document.getElementById('ap_photo_remove_btn');
        if (!box) return;
        if (photoSrc) {
            box.innerHTML = `<img src="${escapeAttr(photoSrc)}" alt="Фото артиста">`;
            if (removeBtn) removeBtn.classList.remove('hidden');
        } else {
            box.textContent = String(name || 'A').trim().charAt(0).toUpperCase() || 'A';
            if (removeBtn) removeBtn.classList.add('hidden');
        }
    }

    function openArtistEditModal(key, targetUserId) {
        const u = getCurrentUserSafe();
        if (!u) return;
        const modal = document.getElementById('artistEditModal');
        if (!modal) return;
        ensureModalOnBody(modal);
        const list = getArtistsListForCurrentUser();
        const existing = key ? list.find(a => a.key === key) : null;
        const isAdd = !existing;
        const nameLocked = isArtistOnlyRole(u);

        const resolvedTargetId = (isAdd && targetUserId) ? String(targetUserId) : String(u.id || '');
        const targetUser = (typeof appState !== 'undefined' && Array.isArray(appState.users))
            ? (appState.users.find(x => String(x.id) === resolvedTargetId) || u)
            : u;

        editingArtistState = {
            mode: isAdd ? 'add' : 'edit',
            key: existing ? existing.key : '',
            originalName: existing ? existing.name : '',
            sourceKeys: existing && Array.isArray(existing.sourceKeys) ? existing.sourceKeys.slice() : [],
            photo: existing ? (existing.photo || '') : '',
            targetUserId: String(targetUser.id || u.id || '')
        };

        const titleEl = document.getElementById('artistEditModalTitle');
        if (titleEl) titleEl.textContent = isAdd ? 'Добавить артиста' : 'Редактировать профиль артиста';

        const targetBadge = document.getElementById('ap_target_cabinet_badge');
        if (targetBadge) {
            if (isAdd && isMainAdminSafe(u) && targetUser) {
                const roleLabel = typeof getUserRoleName === 'function' ? getUserRoleName(targetUser) : (targetUser.role || 'Артист');
                targetBadge.textContent = `Кабинет: ${targetUser.login || targetUser.email} (${roleLabel})`;
                targetBadge.classList.remove('hidden');
            } else {
                targetBadge.classList.add('hidden');
                targetBadge.textContent = '';
            }
        }

        const nameInput = document.getElementById('ap_name');
        const nameHint = document.getElementById('ap_name_locked_hint');
        if (nameInput) {
            nameInput.value = existing ? existing.name : '';
            nameInput.disabled = nameLocked;
            nameInput.readOnly = nameLocked;
            nameInput.classList.toggle('aether-input-locked', nameLocked);
            nameInput.classList.remove('error-field');
        }
        if (nameHint) nameHint.classList.toggle('hidden', !nameLocked);

        const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
        setVal('ap_description', existing ? existing.description : '');
        setVal('ap_email', existing ? existing.email : '');
        const soc = (existing && existing.socials) ? existing.socials : {};
        setVal('ap_telegram', soc.telegram || '');
        setVal('ap_tiktok', soc.tiktok || '');
        setVal('ap_youtube', soc.youtube || '');
        setVal('ap_instagram', soc.instagram || '');
        setVal('ap_genius', soc.genius || '');
        setVal('ap_website', soc.website || '');
        setVal('ap_extra_links', existing && Array.isArray(existing.extraLinks) ? existing.extraLinks.join('\n') : '');

        const fileIn = document.getElementById('ap_photo_input');
        if (fileIn) fileIn.value = '';
        renderArtistPhotoPreview(editingArtistState.photo, existing ? existing.name : 'A');
        modal.classList.remove('hidden');
    }

    function closeArtistEditModal() {
        const modal = document.getElementById('artistEditModal');
        if (modal) modal.classList.add('hidden');
        editingArtistState = null;
    }

    function handleArtistPhotoSelect(input) {
        const file = input && input.files && input.files[0];
        if (!file || !editingArtistState) return;
        const reader = new FileReader();
        reader.onload = function (ev) {
            const img = new Image();
            img.onload = function () {
                const maxSide = 360;
                const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
                const w = Math.max(1, Math.round((img.width || 1) * scale));
                const h = Math.max(1, Math.round((img.height || 1) * scale));
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
                editingArtistState.photo = dataUrl;
                renderArtistPhotoPreview(dataUrl, document.getElementById('ap_name')?.value || 'A');
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    function clearArtistPhotoUpload() {
        if (!editingArtistState) return;
        editingArtistState.photo = '';
        const fileIn = document.getElementById('ap_photo_input');
        if (fileIn) fileIn.value = '';
        renderArtistPhotoPreview('', document.getElementById('ap_name')?.value || 'A');
    }

    function saveArtistProfileForm() {
        const u = getCurrentUserSafe();
        if (!u || !editingArtistState) return;
        const nameInput = document.getElementById('ap_name');
        let finalName = isArtistOnlyRole(u)
            ? (editingArtistState.originalName || getLockedArtistNameForUser(u))
            : String(nameInput ? nameInput.value : '').trim();

        if (!finalName) {
            if (nameInput) nameInput.classList.add('error-field');
            return UI.alert('Ошибка', 'Укажите имя артиста.');
        }

        const extraRaw = String(document.getElementById('ap_extra_links')?.value || '');
        const extraLinks = extraRaw
            .split(/[\n,]+/)
            .map(s => s.trim())
            .filter(Boolean);

        const isAddToTarget = editingArtistState.mode === 'add' && editingArtistState.targetUserId && String(editingArtistState.targetUserId) !== String(u.id);
        const targetUser = (editingArtistState.mode === 'add' && editingArtistState.targetUserId && typeof appState !== 'undefined' && Array.isArray(appState.users))
            ? (appState.users.find(x => String(x.id) === String(editingArtistState.targetUserId)) || u)
            : u;

        const profile = {
            name: finalName,
            photo: editingArtistState.photo || '',
            description: String(document.getElementById('ap_description')?.value || '').trim(),
            email: String(document.getElementById('ap_email')?.value || '').trim(),
            socials: {
                telegram: String(document.getElementById('ap_telegram')?.value || '').trim(),
                tiktok: String(document.getElementById('ap_tiktok')?.value || '').trim(),
                youtube: String(document.getElementById('ap_youtube')?.value || '').trim(),
                instagram: String(document.getElementById('ap_instagram')?.value || '').trim(),
                genius: String(document.getElementById('ap_genius')?.value || '').trim(),
                website: String(document.getElementById('ap_website')?.value || '').trim()
            },
            extraLinks,
            addedByAdmin: isAddToTarget ? true : undefined,
            updatedAt: Date.now()
        };
        if (!profile.addedByAdmin) delete profile.addedByAdmin;

        const targetMap = getUserSavedArtistProfilesMap(targetUser);
        const newKey = normalizeArtistKey(finalName);

        if (editingArtistState.mode === 'edit' && editingArtistState.key && editingArtistState.key !== newKey && !isArtistOnlyRole(u)) {
            delete targetMap[editingArtistState.key];
            if (!targetUser.artistRenames || typeof targetUser.artistRenames !== 'object') targetUser.artistRenames = {};
            targetUser.artistRenames[editingArtistState.key] = finalName;
            (editingArtistState.sourceKeys || []).forEach(sk => {
                targetUser.artistRenames[sk] = finalName;
            });
        }

        targetMap[newKey] = profile;
        targetUser.artistProfiles = targetMap;

        if (editingArtistState.mode === 'add') {
            // Ensure allowedArtists includes original locked artist + newly added artist
            const allowed = Array.isArray(targetUser.allowedArtists) ? targetUser.allowedArtists.slice() : [];
            if (isArtistOnlyRole(targetUser)) {
                const baseName = getLockedArtistNameForUser(targetUser);
                if (baseName && !allowed.some(n => normalizeArtistKey(n) === normalizeArtistKey(baseName))) {
                    allowed.unshift(baseName);
                }
            }
            if (!allowed.some(n => normalizeArtistKey(n) === newKey)) {
                allowed.push(finalName);
            }
            targetUser.allowedArtists = allowed;
        }

        if (Array.isArray(targetUser.hiddenArtists)) {
            targetUser.hiddenArtists = targetUser.hiddenArtists.filter(hk => normalizeArtistKey(hk) !== newKey);
        }

        saveUserDB(targetUser);

        // If Main Admin added an artist to another cabinet, make sure it's not hidden in Main Admin's own view
        if (isAddToTarget && Array.isArray(u.hiddenArtists) && u.hiddenArtists.some(hk => normalizeArtistKey(hk) === newKey)) {
            u.hiddenArtists = u.hiddenArtists.filter(hk => normalizeArtistKey(hk) !== newKey);
            saveUserDB(u);
        }

        const savedTargetLogin = targetUser.login || targetUser.email || '';
        closeArtistEditModal();
        renderArtistsSection();
        syncArtistDatalist();

        if (isAddToTarget) {
            UI.alert('Артист добавлен', `Артист <b>${escapeHTML(finalName)}</b> успешно добавлен в кабинет <b>${escapeHTML(savedTargetLogin)}</b>.`);
        }
    }

    // =========================================================================
    // 3. RELEASE FORM: ARTIST PICKER BUTTON (ARTIST ROLE — 1 OR MORE ARTISTS) + LABEL FIELD
    // =========================================================================
    function syncArtistDatalist() {
        let dl = document.getElementById('aetherArtistSuggestions');
        if (!dl) {
            dl = document.createElement('datalist');
            dl.id = 'aetherArtistSuggestions';
            document.body.appendChild(dl);
        }
        const list = getArtistsListForCurrentUser();
        dl.innerHTML = list.map(a => `<option value="${escapeAttr(a.name)}"></option>`).join('');
    }

    function getSelectedArtistForArtistRole(containerId, preferredVal) {
        const u = getCurrentUserSafe();
        const allowed = getAllowedArtistsForArtistUser(u);
        if (!allowed.length) return getLockedArtistNameForUser(u);

        let candidate = '';
        if (containerId) {
            const c = document.getElementById(containerId);
            const hidden = c ? c.querySelector('input[type="hidden"]') : null;
            if (hidden && hidden.value) candidate = String(hidden.value).trim();
        }
        if (!candidate && preferredVal) candidate = String(preferredVal).trim();

        if (candidate) {
            const candKey = normalizeArtistKey(candidate);
            const matched = allowed.find(a => a.key === candKey);
            if (matched) return matched.name;
        }
        return allowed[0].name;
    }

    function renderArtistFieldControl(containerId, val, placeholder) {
        const c = document.getElementById(containerId);
        if (!c) return;
        const u = getCurrentUserSafe();
        const isLockedArtist = isArtistOnlyRole(u);

        if (isLockedArtist) {
            const allowedList = getAllowedArtistsForArtistUser(u);
            const fallbackName = getLockedArtistNameForUser(u);
            if (!allowedList.length) allowedList.push({ key: normalizeArtistKey(fallbackName), name: fallbackName, photo: '' });

            const valKey = normalizeArtistKey(val);
            const activeObj = allowedList.find(a => a.key === valKey) || allowedList[0];
            const selected = activeObj.name;

            const makeAvatar = (obj) => obj.photo
                ? `<img class="artist-picker-mini-avatar" src="${escapeAttr(obj.photo)}" alt="">`
                : `<span class="artist-picker-mini-avatar">${escapeHTML((obj.name || 'A').charAt(0).toUpperCase())}</span>`;

            const itemsHtml = allowedList.map(obj => {
                const isSel = obj.key === activeObj.key;
                return `<button type="button" class="artist-picker-item${isSel ? ' selected' : ''}" data-artist-name="${escapeAttr(obj.name)}" onclick="selectLockedArtistOption('${escapeAttr(containerId)}', '${escapeAttr(obj.name)}')">
                    <span class="artist-picker-btn-left">
                        ${makeAvatar(obj)}
                        <span>${escapeHTML(obj.name)}</span>
                    </span>
                    <span class="artist-picker-check" style="color:#38bdf8;font-weight:800;${isSel ? '' : 'opacity:0;'}">✓</span>
                </button>`;
            }).join('');

            const noteText = allowedList.length > 1
                ? 'Выберите основного артиста из доступных в вашем кабинете. Для фитов используйте поле feat.'
                : 'В кабинете Артист доступен только основной артист из анкеты. Для фитов используйте поле feat.';

            c.innerHTML = `
                <div class="artist-picker-wrap">
                    <input type="hidden" class="artist-picker-hidden-val" value="${escapeAttr(selected)}">
                    <button type="button" class="artist-picker-btn" onclick="toggleArtistPickerDropdown('${escapeAttr(containerId)}', event)">
                        <span class="artist-picker-btn-left">
                            <span class="artist-picker-btn-avatar">${makeAvatar(activeObj)}</span>
                            <span class="artist-picker-btn-label">${escapeHTML(selected)}</span>
                        </span>
                        <span style="opacity:.7;font-size:12px;">▼</span>
                    </button>
                    <div class="artist-picker-menu hidden" id="${escapeAttr(containerId)}_menu">
                        ${itemsHtml}
                        <div class="artist-picker-note">${escapeHTML(noteText)}</div>
                    </div>
                </div>
            `;
            return;
        }

        // Label, Administrator, Main Administrator: standard multi-input with blue "+" button
        syncArtistDatalist();
        c.innerHTML = '';
        const parts = val ? String(val).split(/,\s*/).filter(Boolean) : [''];
        if (!parts.length) parts.push('');
        parts.forEach((p, i) => {
            const div = document.createElement('div');
            div.style.cssText = 'display:flex; margin-bottom:8px;';
            const btnHtml = i === 0
                ? `<button type="button" class="btn-add-plus" onclick="addMultiInput('${escapeAttr(containerId)}', '${escapeAttr(placeholder || 'Артист')}')">+</button>`
                : `<button type="button" class="btn-add-minus" onclick="this.parentElement.remove(); isDraftDirty=true;">-</button>`;
            div.innerHTML = `<input type="text" list="aetherArtistSuggestions" placeholder="${escapeAttr(placeholder || 'Артист')}" value="${escapeAttr(p)}" oninput="isDraftDirty=true;">${btnHtml}`;
            c.appendChild(div);
        });
    }

    function toggleArtistPickerDropdown(containerId, ev) {
        if (ev) ev.stopPropagation();
        const menu = document.getElementById(containerId + '_menu');
        if (!menu) return;
        document.querySelectorAll('.artist-picker-menu').forEach(m => {
            if (m !== menu) m.classList.add('hidden');
        });
        menu.classList.toggle('hidden');
    }

    function selectLockedArtistOption(containerId, name) {
        const c = document.getElementById(containerId);
        if (!c) return;
        const hidden = c.querySelector('input[type="hidden"]');
        const label = c.querySelector('.artist-picker-btn-label');
        const avatarWrap = c.querySelector('.artist-picker-btn-avatar');
        if (hidden) hidden.value = name;
        if (label) label.textContent = name;

        const allowedList = getAllowedArtistsForArtistUser(getCurrentUserSafe());
        const obj = allowedList.find(a => a.key === normalizeArtistKey(name));
        if (avatarWrap) {
            avatarWrap.innerHTML = (obj && obj.photo)
                ? `<img class="artist-picker-mini-avatar" src="${escapeAttr(obj.photo)}" alt="">`
                : `<span class="artist-picker-mini-avatar">${escapeHTML((name || 'A').charAt(0).toUpperCase())}</span>`;
        }

        const menu = document.getElementById(containerId + '_menu');
        if (menu) {
            menu.querySelectorAll('.artist-picker-item').forEach(btn => {
                const isSel = normalizeArtistKey(btn.dataset.artistName) === normalizeArtistKey(name);
                btn.classList.toggle('selected', isSel);
                const chk = btn.querySelector('.artist-picker-check');
                if (chk) chk.style.opacity = isSel ? '1' : '0';
            });
            menu.classList.add('hidden');
        }
        try { isDraftDirty = true; } catch (e) {}
    }

    document.addEventListener('click', function (ev) {
        if (!ev.target || !ev.target.closest || !ev.target.closest('.artist-picker-wrap')) {
            document.querySelectorAll('.artist-picker-menu').forEach(m => m.classList.add('hidden'));
        }
    });

    function syncReleaseLabelField(existingRelease) {
        const group = document.getElementById('r_label_group');
        const input = document.getElementById('r_label');
        const wrap = document.getElementById('r_label_field_wrap');
        const lockIcon = document.getElementById('r_label_lock_icon');
        const infoTip = document.getElementById('r_label_info_tip');
        const reqStar = document.getElementById('r_label_req_star');
        if (!group || !input) return;

        const u = getCurrentUserSafe();
        const owner = existingRelease && typeof getReleaseOwnerAccount === 'function' ? getReleaseOwnerAccount(existingRelease) : null;
        const lockedForArtist = isArtistOnlyRole(u);

        group.classList.remove('hidden');
        input.classList.remove('error-field');

        if (lockedForArtist) {
            input.value = 'AetherLab';
            input.disabled = true;
            input.readOnly = true;
            input.setAttribute('tabindex', '-1');
            if (wrap) wrap.classList.add('is-locked');
            if (lockIcon) lockIcon.classList.remove('hidden');
            if (infoTip) infoTip.classList.remove('hidden');
            if (reqStar) reqStar.classList.add('hidden');
        } else {
            input.disabled = false;
            input.readOnly = false;
            input.removeAttribute('tabindex');
            if (wrap) wrap.classList.remove('is-locked');
            if (lockIcon) lockIcon.classList.add('hidden');
            if (infoTip) infoTip.classList.add('hidden');
            if (reqStar) reqStar.classList.remove('hidden');

            if (existingRelease) {
                input.value = existingRelease.label || (owner && owner.labelName) || '';
            } else if (u && (u.role === 'Label' || isAdminRole(u))) {
                input.value = u.labelName || '';
            } else {
                input.value = '';
            }
        }
    }

    function formatArtistWithFeat(artist, feat) {
        const a = String(artist || '').trim();
        const f = String(feat || '').trim();
        if (!a && !f) return '—';
        if (!f) return a;
        return `${a || '—'} feat. ${f}`;
    }

    // Export globals
    window.isArtistOnlyRole = isArtistOnlyRole;
    window.isLabelRole = isLabelRole;
    window.splitArtistNames = splitArtistNames;
    window.getLockedArtistNameForUser = getLockedArtistNameForUser;
    window.getPrettyAetherLabUrl = getPrettyAetherLabUrl;
    window.copyPrettyAetherLabUrl = copyPrettyAetherLabUrl;
    window.syncPageCopyUrlButton = syncPageCopyUrlButton;
    window.renderCabinetRole = renderCabinetRole;
    window.openRoleUpgradeForm = openRoleUpgradeForm;
    window.closeRoleUpgradeForm = closeRoleUpgradeForm;
    window.toggleRoleConsent = toggleRoleConsent;
    window.submitRoleUpgradeQuestionnaire = submitRoleUpgradeQuestionnaire;
    window.getArtistsListForCurrentUser = getArtistsListForCurrentUser;
    window.renderArtistsSection = renderArtistsSection;
    window.handleAddArtistClick = handleAddArtistClick;
    window.handleDeleteArtistClick = handleDeleteArtistClick;
    window.openArtistEditModal = openArtistEditModal;
    window.closeArtistEditModal = closeArtistEditModal;
    window.handleArtistPhotoSelect = handleArtistPhotoSelect;
    window.clearArtistPhotoUpload = clearArtistPhotoUpload;
    window.saveArtistProfileForm = saveArtistProfileForm;
    window.closeArtistNoticeModal = closeArtistNoticeModal;
    window.renderArtistFieldControl = renderArtistFieldControl;
    window.toggleArtistPickerDropdown = toggleArtistPickerDropdown;
    window.selectLockedArtistOption = selectLockedArtistOption;
    window.syncReleaseLabelField = syncReleaseLabelField;
    window.formatArtistWithFeat = formatArtistWithFeat;
    window.getAllowedArtistsForArtistUser = getAllowedArtistsForArtistUser;
    window.getSelectedArtistForArtistRole = getSelectedArtistForArtistRole;
    window.openArtistDetailPopup = openArtistDetailPopup;
    window.closeArtistDetailModal = closeArtistDetailModal;
    window.copyArtistEmailText = copyArtistEmailText;
    window.openArtistCabinetPickerModal = openArtistCabinetPickerModal;
    window.closeArtistCabinetPickerModal = closeArtistCabinetPickerModal;
    window.renderArtistCabinetPickerList = renderArtistCabinetPickerList;
    window.selectCabinetForNewArtist = selectCabinetForNewArtist;
    window.toggleArtistCabinetDropdown = toggleArtistCabinetDropdown;
    window.confirmSelectedCabinetForArtist = confirmSelectedCabinetForArtist;

    // Keyboard accessibility for consent checkbox
    document.addEventListener('keydown', function (ev) {
        if (ev.target && ev.target.id === 'ru_consent_wrap' && (ev.key === ' ' || ev.key === 'Enter')) {
            ev.preventDefault();
            toggleRoleConsent();
        }
    });
})();
