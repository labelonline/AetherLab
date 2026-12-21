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
            btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 1 0-7l1-1a5 5 0 0 1 7 7l-1 1"></path><path d="M14 11a5 5 0 0 1 0 7l-1 1a5 5 0 0 1-7-7l1-1"></path></svg><span>Скопировать ссылку</span>';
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
    // 2. ARTISTS DIRECTORY SECTION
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

    function getArtistsListForCurrentUser() {
        const u = getCurrentUserSafe();
        if (!u) return [];

        // Artist role: strictly ONE artist (the one from questionnaire)
        if (isArtistOnlyRole(u)) {
            const lockedName = getLockedArtistNameForUser(u);
            const savedMap = getUserSavedArtistProfilesMap(u);
            const lockedKey = normalizeArtistKey(lockedName);
            const existing = savedMap[lockedKey] || Object.values(savedMap)[0] || {};
            return [{
                key: lockedKey,
                name: lockedName,
                photo: existing.photo || '',
                description: existing.description || '',
                email: existing.email || u.email || '',
                socials: Object.assign({
                    telegram: '', tiktok: '', youtube: '', instagram: '', genius: '', website: ''
                }, existing.socials || {}),
                locked: true
            }];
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
            // Merge profile metadata from other users' artist profiles
            const allUsers = (typeof appState !== 'undefined' && Array.isArray(appState.users)) ? appState.users : [];
            allUsers.forEach(other => {
                if (!other || String(other.id) === String(u.id)) return;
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
                }, p.socials || {})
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

    function renderArtistsSection() {
        const grid = document.getElementById('artistsGrid');
        if (!grid) return;
        const u = getCurrentUserSafe();
        if (!u) return;

        const sub = document.getElementById('artistsSectionSubtitle');
        if (sub) {
            if (isMainAdminSafe(u)) sub.textContent = 'Все артисты со всех релизов AetherLab (редактирование, добавление и удаление)';
            else if (isArtistOnlyRole(u)) sub.textContent = 'Профиль вашего артиста из анкеты';
            else sub.textContent = 'Управление профилями артистов вашего кабинета';
        }

        const q = (document.getElementById('searchArtistsInput')?.value || '').trim().toLowerCase();
        let list = getArtistsListForCurrentUser();
        if (q) {
            list = list.filter(a => `${a.name} ${a.description || ''} ${a.email || ''}`.toLowerCase().includes(q));
        }

        if (!list.length) {
            grid.innerHTML = '<div class="empty-panel" style="grid-column:1/-1;">Артисты пока не найдены.</div>';
            return;
        }

        const socialLabels = [
            ['telegram', 'Telegram'],
            ['tiktok', 'TikTok'],
            ['youtube', 'YouTube'],
            ['instagram', 'Instagram'],
            ['genius', 'Genius'],
            ['website', 'Website']
        ];

        grid.innerHTML = list.map(a => {
            const initial = escapeHTML((a.name || 'A').trim().charAt(0).toUpperCase());
            const avatarHtml = a.photo
                ? `<img src="${escapeAttr(a.photo)}" alt="${escapeAttr(a.name)}">`
                : initial;
            const socialsHtml = socialLabels
                .map(([k, label]) => {
                    const val = a.socials && a.socials[k] ? String(a.socials[k]).trim() : '';
                    if (!val) return '';
                    const href = normalizeSocialHref(k, val);
                    return `<a class="artist-social-pill" href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`;
                })
                .filter(Boolean)
                .join('');

            const safeKey = escapeAttr(a.key);
            return `<div class="artist-card">
                <div class="artist-card-head">
                    <div class="artist-identity">
                        <div class="artist-avatar-box">${avatarHtml}</div>
                        <div class="artist-name-block">
                            <div class="artist-name-title">${escapeHTML(a.name)}</div>
                            ${a.email ? `<div class="artist-email-sub">${escapeHTML(a.email)}</div>` : ''}
                        </div>
                    </div>
                    <div class="artist-card-actions">
                        <button type="button" class="artist-icon-btn" title="Редактировать профиль артиста" onclick="openArtistEditModal('${safeKey}')">
                            <svg viewBox="0 0 24 24"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
                        </button>
                        <button type="button" class="artist-icon-btn danger" title="Удалить артиста" onclick="handleDeleteArtistClick('${safeKey}')">
                            <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>
                        </button>
                    </div>
                </div>
                ${a.description ? `<div class="artist-desc">${escapeHTML(a.description)}</div>` : '<div class="text-sm" style="opacity:.65;">Описание пока не добавлено.</div>'}
                ${socialsHtml ? `<div class="artist-socials">${socialsHtml}</div>` : ''}
            </div>`;
        }).join('');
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
        openArtistEditModal(null);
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

    function openArtistEditModal(key) {
        const u = getCurrentUserSafe();
        if (!u) return;
        const modal = document.getElementById('artistEditModal');
        if (!modal) return;
        ensureModalOnBody(modal);
        const list = getArtistsListForCurrentUser();
        const existing = key ? list.find(a => a.key === key) : null;
        const isAdd = !existing;
        const nameLocked = isArtistOnlyRole(u);

        editingArtistState = {
            mode: isAdd ? 'add' : 'edit',
            key: existing ? existing.key : '',
            originalName: existing ? existing.name : '',
            sourceKeys: existing && Array.isArray(existing.sourceKeys) ? existing.sourceKeys.slice() : [],
            photo: existing ? (existing.photo || '') : ''
        };

        const titleEl = document.getElementById('artistEditModalTitle');
        if (titleEl) titleEl.textContent = isAdd ? 'Добавить артиста' : 'Редактировать профиль артиста';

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
            ? getLockedArtistNameForUser(u)
            : String(nameInput ? nameInput.value : '').trim();

        if (!finalName) {
            if (nameInput) nameInput.classList.add('error-field');
            return UI.alert('Ошибка', 'Укажите имя артиста.');
        }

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
            updatedAt: Date.now()
        };

        const ownMap = getUserSavedArtistProfilesMap(u);
        const newKey = normalizeArtistKey(finalName);

        if (editingArtistState.mode === 'edit' && editingArtistState.key && editingArtistState.key !== newKey && !isArtistOnlyRole(u)) {
            delete ownMap[editingArtistState.key];
            if (!u.artistRenames || typeof u.artistRenames !== 'object') u.artistRenames = {};
            u.artistRenames[editingArtistState.key] = finalName;
            (editingArtistState.sourceKeys || []).forEach(sk => {
                u.artistRenames[sk] = finalName;
            });
        }

        ownMap[newKey] = profile;
        u.artistProfiles = ownMap;

        // If previously hidden, unhide
        if (Array.isArray(u.hiddenArtists)) {
            u.hiddenArtists = u.hiddenArtists.filter(hk => normalizeArtistKey(hk) !== newKey);
        }

        saveUserDB(u);
        closeArtistEditModal();
        renderArtistsSection();
        syncArtistDatalist();
    }

    // =========================================================================
    // 3. RELEASE FORM: ARTIST PICKER BUTTON (ARTIST ROLE) + LABEL FIELD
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

    function renderArtistFieldControl(containerId, val, placeholder) {
        const c = document.getElementById(containerId);
        if (!c) return;
        const u = getCurrentUserSafe();
        const isLockedArtist = isArtistOnlyRole(u);

        if (isLockedArtist) {
            const lockedName = getLockedArtistNameForUser(u);
            const artistObj = getArtistsListForCurrentUser()[0] || { name: lockedName, photo: '' };
            const selected = lockedName;
            const avatarHtml = artistObj.photo
                ? `<img class="artist-picker-mini-avatar" src="${escapeAttr(artistObj.photo)}" alt="">`
                : `<span class="artist-picker-mini-avatar">${escapeHTML(selected.charAt(0).toUpperCase())}</span>`;

            c.innerHTML = `
                <div class="artist-picker-wrap">
                    <input type="hidden" class="artist-picker-hidden-val" value="${escapeAttr(selected)}">
                    <button type="button" class="artist-picker-btn" onclick="toggleArtistPickerDropdown('${escapeAttr(containerId)}', event)">
                        <span class="artist-picker-btn-left">
                            ${avatarHtml}
                            <span class="artist-picker-btn-label">${escapeHTML(selected)}</span>
                        </span>
                        <span style="opacity:.7;font-size:12px;">▼</span>
                    </button>
                    <div class="artist-picker-menu hidden" id="${escapeAttr(containerId)}_menu">
                        <button type="button" class="artist-picker-item selected" onclick="selectLockedArtistOption('${escapeAttr(containerId)}', '${escapeAttr(selected)}')">
                            <span class="artist-picker-btn-left">
                                ${avatarHtml}
                                <span>${escapeHTML(selected)}</span>
                            </span>
                            <span style="color:#38bdf8;font-weight:800;">✓</span>
                        </button>
                        <div class="artist-picker-note">В кабинете Артист доступен только основной артист из анкеты. Для фитов используйте поле feat.</div>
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
        if (hidden) hidden.value = name;
        if (label) label.textContent = name;
        const menu = document.getElementById(containerId + '_menu');
        if (menu) menu.classList.add('hidden');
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

    // Keyboard accessibility for consent checkbox
    document.addEventListener('keydown', function (ev) {
        if (ev.target && ev.target.id === 'ru_consent_wrap' && (ev.key === ' ' || ev.key === 'Enter')) {
            ev.preventDefault();
            toggleRoleConsent();
        }
    });
})();
