/* AetherLab module extracted from the former monolithic index.html. */
    /* ===== Artist & Label questionnaires ===== */
    let labelAppConsentChecked = false;

    function syncLabelAppConsentUI() {
        const wrap = document.getElementById('lq_consent_wrap');
        const input = document.getElementById('lq_consent');
        const submitBtn = document.getElementById('lq_submitBtn');
        if (wrap) {
            wrap.classList.toggle('checked', labelAppConsentChecked);
            wrap.setAttribute('aria-checked', labelAppConsentChecked ? 'true' : 'false');
        }
        if (input) input.checked = labelAppConsentChecked;
        if (submitBtn) submitBtn.disabled = !labelAppConsentChecked;
    }

    function toggleLabelAppConsent() {
        labelAppConsentChecked = !labelAppConsentChecked;
        syncLabelAppConsentUI();
    }

    function openQuestionnaireForm() {
        authMode = 'login';
        const auth = document.getElementById('authView');
        const lq = document.getElementById('labelQuestionnaireView');
        const q = document.getElementById('questionnaireView');
        if(auth) auth.classList.add('hidden');
        if(lq) lq.classList.add('hidden');
        if(q) q.classList.remove('hidden');
        ['qLogin','qArtistName','qFirstName','qLastName','qSocialSpotify','qSocialAppleMusic','qSocialTelegram','qSocialYandexMusic','qSocialVkMusic','qSocialYoutube','qMusicLinks','qArtistDescription','qWhyAetherLab','qEmail','qTelegram'].forEach(id => {
            const el = document.getElementById(id);
            if(el) el.classList.remove('error-field');
        });
    }

    function closeQuestionnaireForm() {
        const q = document.getElementById('questionnaireView');
        const auth = document.getElementById('authView');
        if(q) q.classList.add('hidden');
        if(auth) auth.classList.remove('hidden');
    }

    function openLabelQuestionnaireForm() {
        authMode = 'login';
        const auth = document.getElementById('authView');
        const q = document.getElementById('questionnaireView');
        const lq = document.getElementById('labelQuestionnaireView');
        if(auth) auth.classList.add('hidden');
        if(q) q.classList.add('hidden');
        if(lq) lq.classList.remove('hidden');
        ['lq_email','lq_labelName','lq_socials','lq_reason'].forEach(id => {
            const el = document.getElementById(id);
            if(el) el.classList.remove('error-field');
        });
        labelAppConsentChecked = false;
        syncLabelAppConsentUI();
    }

    function closeLabelQuestionnaireForm() {
        const lq = document.getElementById('labelQuestionnaireView');
        const auth = document.getElementById('authView');
        if(lq) lq.classList.add('hidden');
        if(auth) auth.classList.remove('hidden');
    }

    function showQuestionnaireCheck() {
        UI.alert('Проверка анкеты', 'Проверьте свою электронную почту, которую вы указывали при заполнении анкеты. Также не забывайте проверить спам, ведь письмо с ответом может попасть туда.');
    }

    function getQuestionnaireStatusClass(status) {
        const st = String(status || '').toLowerCase();
        if(st.includes('прин')) return 'accepted';
        if(st.includes('отк')) return 'rejected';
        return 'pending';
    }

    function getQuestionnaireStatusText(status) {
        return status || 'На проверке';
    }

    function formatQuestionnaireSocials(q) {
        if(q && q.socialPlatforms && typeof q.socialPlatforms === 'object') {
            const labels = [
                ['spotify', 'Spotify'],
                ['appleMusic', 'Apple Music'],
                ['telegram', 'Telegram'],
                ['yandexMusic', 'Yandex Music'],
                ['vkMusic', 'VK Music'],
                ['youtube', 'YouTube']
            ];
            const lines = labels
                .map(([k, label]) => {
                    const v = String(q.socialPlatforms[k] || '').trim();
                    return v ? `${label}: ${v}` : '';
                })
                .filter(Boolean);
            if(lines.length) return lines.join('\n');
        }
        return String((q && q.socialLinks) || '').trim() || '—';
    }

    async function submitQuestionnaire(ev) {
        const loginEl = document.getElementById('qLogin');
        const artistNameEl = document.getElementById('qArtistName');
        const firstNameEl = document.getElementById('qFirstName');
        const lastNameEl = document.getElementById('qLastName');
        const spotifyEl = document.getElementById('qSocialSpotify');
        const appleEl = document.getElementById('qSocialAppleMusic');
        const socTgEl = document.getElementById('qSocialTelegram');
        const yandexEl = document.getElementById('qSocialYandexMusic');
        const vkEl = document.getElementById('qSocialVkMusic');
        const ytEl = document.getElementById('qSocialYoutube');
        const musicLinksEl = document.getElementById('qMusicLinks');
        const artistDescriptionEl = document.getElementById('qArtistDescription');
        const whyAetherLabEl = document.getElementById('qWhyAetherLab');
        const emailEl = document.getElementById('qEmail');
        const telegramEl = document.getElementById('qTelegram');

        const allFields = [loginEl, artistNameEl, firstNameEl, lastNameEl, spotifyEl, appleEl, socTgEl, yandexEl, vkEl, ytEl, musicLinksEl, artistDescriptionEl, whyAetherLabEl, emailEl, telegramEl];
        allFields.forEach(el => el && el.classList.remove('error-field'));

        const login = (loginEl?.value || '').trim();
        const artistName = (artistNameEl?.value || '').trim();
        const firstName = (firstNameEl?.value || '').trim();
        const lastName = (lastNameEl?.value || '').trim();
        const socialPlatforms = {
            spotify: (spotifyEl?.value || '').trim(),
            appleMusic: (appleEl?.value || '').trim(),
            telegram: (socTgEl?.value || '').trim(),
            yandexMusic: (yandexEl?.value || '').trim(),
            vkMusic: (vkEl?.value || '').trim(),
            youtube: (ytEl?.value || '').trim()
        };
        const socialLinks = formatQuestionnaireSocials({ socialPlatforms });
        const musicLinks = (musicLinksEl?.value || '').trim();
        const artistDescription = (artistDescriptionEl?.value || '').trim();
        const whyAetherLab = (whyAetherLabEl?.value || '').trim();
        const email = (emailEl?.value || '').toLowerCase().trim();
        const telegram = (telegramEl?.value || '').trim();

        let hasError = false;
        if(!login) { loginEl && loginEl.classList.add('error-field'); hasError = true; }
        if(!artistName) { artistNameEl && artistNameEl.classList.add('error-field'); hasError = true; }
        if(!firstName) { firstNameEl && firstNameEl.classList.add('error-field'); hasError = true; }
        if(!lastName) { lastNameEl && lastNameEl.classList.add('error-field'); hasError = true; }
        if(!musicLinks) { musicLinksEl && musicLinksEl.classList.add('error-field'); hasError = true; }
        if(!artistDescription) { artistDescriptionEl && artistDescriptionEl.classList.add('error-field'); hasError = true; }
        if(!whyAetherLab) { whyAetherLabEl && whyAetherLabEl.classList.add('error-field'); hasError = true; }
        if(!email || !email.includes('@')) { emailEl && emailEl.classList.add('error-field'); hasError = true; }
        if(!telegram) { telegramEl && telegramEl.classList.add('error-field'); hasError = true; }
        if(hasError) return UI.alert('Ошибка', 'Заполните все обязательные поля анкеты.');

        const btn = (ev && ev.currentTarget) || (typeof event !== 'undefined' && event && event.target) || null;
        const oldText = btn ? btn.innerText : '';
        if(btn) { btn.disabled = true; btn.innerText = 'Отправка...'; }
        const id = 'q_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        const item = {
            id,
            type: 'artist_application',
            requestedRole: 'Artist',
            login,
            artistName,
            firstName,
            lastName,
            socialPlatforms,
            socialLinks: socialLinks === '—' ? '' : socialLinks,
            musicLinks,
            artistDescription,
            whyAetherLab,
            email,
            telegram,
            description: artistDescription,
            status: 'На проверке',
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        try {
            appState.questionnaires = [item].concat((appState.questionnaires || []).filter(q => q.id !== id));
            await db.ref('questionnaires/' + id).set(item);
            closeQuestionnaireForm();
            allFields.forEach(el => { if(el) el.value = ''; });
            UI.alert('Анкета отправлена', 'Спасибо! Ваша анкета отправлена на рассмотрение. Проверьте электронную почту, которую вы указали при заполнении анкеты.');
        } catch (err) {
            console.error(err);
            UI.alert('Ошибка', 'Не удалось отправить анкету. Проверьте подключение к интернету и попробуйте ещё раз.');
        } finally {
            if(btn) { btn.disabled = false; btn.innerText = oldText || 'Отправить анкету'; }
        }
    }

    async function submitLabelApplicationQuestionnaire(ev) {
        const emailEl = document.getElementById('lq_email');
        const labelEl = document.getElementById('lq_labelName');
        const socialsEl = document.getElementById('lq_socials');
        const reasonEl = document.getElementById('lq_reason');
        const fields = [emailEl, labelEl, socialsEl, reasonEl];
        fields.forEach(el => el && el.classList.remove('error-field'));

        const email = (emailEl?.value || '').trim().toLowerCase();
        const labelName = (labelEl?.value || '').trim();
        const socialLinks = (socialsEl?.value || '').trim();
        const reason = (reasonEl?.value || '').trim();

        let hasErr = false;
        if(!email || !email.includes('@')) { emailEl && emailEl.classList.add('error-field'); hasErr = true; }
        if(!labelName) { labelEl && labelEl.classList.add('error-field'); hasErr = true; }
        if(!socialLinks) { socialsEl && socialsEl.classList.add('error-field'); hasErr = true; }
        if(!reason) { reasonEl && reasonEl.classList.add('error-field'); hasErr = true; }
        if(hasErr) return UI.alert('Ошибка', 'Заполните все поля анкеты.');
        if(!labelAppConsentChecked) return UI.alert('Требуется согласие', 'Поставьте галочку согласия с условиями, чтобы отправить анкету.');

        const btn = document.getElementById('lq_submitBtn') || (ev && ev.currentTarget) || null;
        const oldText = btn ? btn.innerText : '';
        if(btn) { btn.disabled = true; btn.innerText = 'Отправка...'; }

        const id = 'ql_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        const item = {
            id,
            type: 'label_application',
            requestedRole: 'Label',
            email,
            labelName,
            artistName: labelName,
            socialLinks,
            reason,
            description: reason,
            consentAccepted: true,
            status: 'На проверке',
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        try {
            appState.questionnaires = [item].concat((appState.questionnaires || []).filter(q => q.id !== id));
            await db.ref('questionnaires/' + id).set(item);
            fields.forEach(el => { if(el) el.value = ''; });
            labelAppConsentChecked = false;
            syncLabelAppConsentUI();
            closeLabelQuestionnaireForm();
            UI.alert('Анкета отправлена', 'Спасибо! Ваша заявка на кабинет с ролью «Лейбл» отправлена на рассмотрение. Проверьте электронную почту, которую вы указали при заполнении анкеты.');
        } catch (err) {
            console.error(err);
            UI.alert('Ошибка', 'Не удалось отправить анкету. Проверьте подключение к интернету и попробуйте ещё раз.');
        } finally {
            if(btn) {
                btn.innerText = oldText || 'Отправить';
                btn.disabled = !labelAppConsentChecked;
            }
        }
    }

    function renderQuestionnaires() {
        const area = document.getElementById('questionnairesList');
        if(!area) return;
        const canSeeRoleUpgrades = typeof isMainAdministrator === 'function' ? isMainAdministrator(currentUser) : false;
        const list = (appState.questionnaires || [])
            .filter(q => q && (q.type !== 'role_upgrade' || canSeeRoleUpgrades))
            .slice()
            .sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));
        const countEl = document.getElementById('questionnairesCount');
        if(countEl) countEl.innerText = String(list.filter(q => (q.status || 'На проверке') === 'На проверке').length || list.length || 0);
        if(!list.length) {
            area.innerHTML = '<div class="empty-panel">Пока нет отправленных анкет.</div>';
            return;
        }
        area.innerHTML = list.map(q => {
            const status = getQuestionnaireStatusText(q.status);
            const cls = getQuestionnaireStatusClass(status);
            const created = q.createdAt ? new Date(q.createdAt).toLocaleString('ru-RU') : '—';
            const isRoleUpgrade = q.type === 'role_upgrade';
            const isLabelApp = q.type === 'label_application';
            const typeBadge = isRoleUpgrade
                ? '<div class="questionnaire-type-badge">Смена роли кабинета</div>'
                : (isLabelApp ? '<div class="questionnaire-type-badge">Заявка на кабинет «Лейбл»</div>' : '');
            const cardTitle = (isRoleUpgrade || isLabelApp)
                ? (q.labelName || q.userLogin || 'Заявка на роль Лейбл')
                : (q.artistName || q.login || ((q.firstName || '') + ' ' + (q.lastName || '')).trim() || 'Артист');
            const previewText = (isRoleUpgrade || isLabelApp) ? (q.reason || q.description || '') : (q.artistDescription || q.description || '');
            return `<div class="questionnaire-card" onclick="openQuestionnaireDetails('${escapeAttr(q.id)}')">
                <div class="questionnaire-card-head">
                    <div>
                        ${typeBadge}
                        <div class="questionnaire-name">${escapeHTML(cardTitle)}</div>
                        <div class="questionnaire-email">${escapeHTML(q.email || '—')}${isRoleUpgrade && q.userLogin ? ' • ' + escapeHTML(q.userLogin) : (q.login && !isLabelApp ? ' • ' + escapeHTML(q.login) : '')}</div>
                        <div class="text-sm" style="margin-top:4px;">Отправлена: ${escapeHTML(created)}</div>
                    </div>
                    <span class="questionnaire-status ${cls}">${escapeHTML(status)}</span>
                </div>
                <div class="questionnaire-desc-preview">${escapeHTML(previewText)}</div>
            </div>`;
        }).join('');
    }

    function openQuestionnaireDetails(id) {
        const q = (appState.questionnaires || []).find(item => String(item.id) === String(id));
        if(!q) return UI.alert('Ошибка', 'Анкета не найдена.');
        const existing = document.getElementById('questionnaireDetailModal');
        if(existing) existing.remove();
        const status = getQuestionnaireStatusText(q.status);
        const cls = getQuestionnaireStatusClass(status);
        const created = q.createdAt ? new Date(q.createdAt).toLocaleString('ru-RU') : '—';

        if(q.type === 'role_upgrade') {
            document.body.insertAdjacentHTML('beforeend', `<div id="questionnaireDetailModal" class="overlay" style="z-index:10004; padding:24px; overflow-y:auto; align-items:flex-start;">
                <button type="button" class="kite-modal-close" onclick="closeQuestionnaireDetails()" aria-label="Закрыть">×</button>
                <div class="dialog questionnaire-dialog" style="margin:auto;">
                    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:18px;">
                        <div>
                            <div class="questionnaire-type-badge">Смена роли кабинета</div>
                            <h2 style="margin:0 0 8px;font-size:26px;font-weight:800;">Смена роли кабинета → Лейбл</h2>
                            <span class="questionnaire-status ${cls}">${escapeHTML(status)}</span>
                        </div>
                    </div>
                    <div class="questionnaire-detail-grid">
                        <div class="questionnaire-detail-box"><span>Электронный адрес</span><strong>${escapeHTML(q.email || '—')}</strong></div>
                        <div class="questionnaire-detail-box"><span>Название лейбла</span><strong>${escapeHTML(q.labelName || '—')}</strong></div>
                        <div class="questionnaire-detail-box"><span>Кабинет (логин)</span><strong>${escapeHTML(q.userLogin || '—')}</strong></div>
                        <div class="questionnaire-detail-box"><span>Текущая роль</span><strong>${escapeHTML(q.currentRoleName || q.currentRole || '—')}</strong></div>
                        <div class="questionnaire-detail-box"><span>Согласие с правилами</span><strong>${q.consentAccepted ? 'Подтверждено ✓' : 'Нет'}</strong></div>
                        <div class="questionnaire-detail-box"><span>Дата отправки</span><strong>${escapeHTML(created)}</strong></div>
                    </div>
                    <div class="questionnaire-detail-box" style="margin-bottom:18px;"><span>Соц. сети на лейбл</span><strong style="white-space:pre-wrap;font-weight:600;line-height:1.6;">${escapeHTML(q.socialLinks || '—')}</strong></div>
                    <div class="questionnaire-detail-box" style="margin-bottom:18px;"><span>Почему решили заменить роль</span><strong style="white-space:pre-wrap;font-weight:600;line-height:1.6;">${escapeHTML(q.reason || q.description || '—')}</strong></div>
                    <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:flex-end;">
                        <button class="btn-danger" onclick="setQuestionnaireStatus('${escapeAttr(q.id)}','Отклонена')">Отклонить</button>
                        <button class="btn-success" onclick="approveRoleUpgradeQuestionnaire('${escapeAttr(q.id)}')">Принять и выдать роль Лейбл</button>
                    </div>
                </div>
            </div>`);
            return;
        }

        if(q.type === 'label_application') {
            document.body.insertAdjacentHTML('beforeend', `<div id="questionnaireDetailModal" class="overlay" style="z-index:10004; padding:24px; overflow-y:auto; align-items:flex-start;">
                <button type="button" class="kite-modal-close" onclick="closeQuestionnaireDetails()" aria-label="Закрыть">×</button>
                <div class="dialog questionnaire-dialog" style="margin:auto;">
                    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:18px;">
                        <div>
                            <div class="questionnaire-type-badge">Заявка на кабинет «Лейбл»</div>
                            <h2 style="margin:0 0 8px;font-size:26px;font-weight:800;">Заявка на роль Лейбл</h2>
                            <span class="questionnaire-status ${cls}">${escapeHTML(status)}</span>
                        </div>
                    </div>
                    <div class="questionnaire-detail-grid">
                        <div class="questionnaire-detail-box"><span>Электронный адрес</span><strong>${escapeHTML(q.email || '—')}</strong></div>
                        <div class="questionnaire-detail-box"><span>Название лейбла</span><strong>${escapeHTML(q.labelName || '—')}</strong></div>
                        <div class="questionnaire-detail-box"><span>Согласие с правилами</span><strong>${q.consentAccepted ? 'Подтверждено ✓' : 'Нет'}</strong></div>
                        <div class="questionnaire-detail-box"><span>Дата отправки</span><strong>${escapeHTML(created)}</strong></div>
                    </div>
                    <div class="questionnaire-detail-box" style="margin-bottom:18px;"><span>Соц. сети на лейбл</span><strong style="white-space:pre-wrap;font-weight:600;line-height:1.6;">${escapeHTML(q.socialLinks || '—')}</strong></div>
                    <div class="questionnaire-detail-box" style="margin-bottom:18px;"><span>Почему решили выбрать роль Лейбл</span><strong style="white-space:pre-wrap;font-weight:600;line-height:1.6;">${escapeHTML(q.reason || q.description || '—')}</strong></div>
                    <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:flex-end;">
                        <button class="btn-danger" onclick="setQuestionnaireStatus('${escapeAttr(q.id)}','Отклонена')">Отклонить</button>
                        <button class="btn-success" onclick="openQuestionnaireCabinetDialog('${escapeAttr(q.id)}')">Принять и открыть кабинет «Лейбл»</button>
                    </div>
                </div>
            </div>`);
            return;
        }

        const socialsFormatted = formatQuestionnaireSocials(q);
        document.body.insertAdjacentHTML('beforeend', `<div id="questionnaireDetailModal" class="overlay" style="z-index:10004; padding:24px; overflow-y:auto; align-items:flex-start;">
            <button type="button" class="kite-modal-close" onclick="closeQuestionnaireDetails()" aria-label="Закрыть">×</button>
            <div class="dialog questionnaire-dialog" style="margin:auto;">
                <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:18px;">
                    <div>
                        <h2 style="margin:0 0 8px;font-size:26px;font-weight:800;">Анкета артиста</h2>
                        <span class="questionnaire-status ${cls}">${escapeHTML(status)}</span>
                    </div>
                </div>
                <div class="questionnaire-detail-grid">
                    ${q.login ? `<div class="questionnaire-detail-box"><span>Логин</span><strong>${escapeHTML(q.login)}</strong></div>` : ''}
                    <div class="questionnaire-detail-box"><span>Имя артиста</span><strong>${escapeHTML(q.artistName || '—')}</strong></div>
                    <div class="questionnaire-detail-box"><span>Имя</span><strong>${escapeHTML(q.firstName || '—')}</strong></div>
                    <div class="questionnaire-detail-box"><span>Фамилия</span><strong>${escapeHTML(q.lastName || '—')}</strong></div>
                    <div class="questionnaire-detail-box"><span>Почта</span><strong>${escapeHTML(q.email || '—')}</strong></div>
                    <div class="questionnaire-detail-box"><span>Telegram</span><strong>${escapeHTML(q.telegram || '—')}</strong></div>
                    <div class="questionnaire-detail-box"><span>Дата отправки</span><strong>${escapeHTML(created)}</strong></div>
                </div>
                <div class="questionnaire-detail-box" style="margin-bottom:18px;"><span>Соц. сети и музыкальные площадки</span><strong style="white-space:pre-wrap;font-weight:600;line-height:1.6;">${escapeHTML(socialsFormatted)}</strong></div>
                <div class="questionnaire-detail-box" style="margin-bottom:18px;"><span>Музыкальные платформы</span><strong style="white-space:pre-wrap;font-weight:600;line-height:1.6;">${escapeHTML(q.musicLinks || '—')}</strong></div>
                <div class="questionnaire-detail-box" style="margin-bottom:18px;"><span>Описание артиста</span><strong style="white-space:pre-wrap;font-weight:600;line-height:1.6;">${escapeHTML(q.artistDescription || q.description || '—')}</strong></div>
                <div class="questionnaire-detail-box" style="margin-bottom:18px;"><span>Почему AetherLab</span><strong style="white-space:pre-wrap;font-weight:600;line-height:1.6;">${escapeHTML(q.whyAetherLab || '—')}</strong></div>
                <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:flex-end;">
                    <button class="btn-danger" onclick="setQuestionnaireStatus('${escapeAttr(q.id)}','Отклонена')">Отклонить</button>
                    <button class="btn-success" onclick="openQuestionnaireCabinetDialog('${escapeAttr(q.id)}')">Принять</button>
                </div>
            </div>
        </div>`);
    }

    async function approveRoleUpgradeQuestionnaire(id) {
        const q = (appState.questionnaires || []).find(item => String(item.id) === String(id));
        if(!q) return UI.alert('Ошибка', 'Анкета не найдена.');
        const targetEmail = String(q.userEmail || q.email || '').toLowerCase().trim();
        const user = (appState.users || []).find(u =>
            (q.userId && String(u.id) === String(q.userId)) ||
            (targetEmail && String(u.email || '').toLowerCase().trim() === targetEmail)
        );
        if(!user) {
            return UI.alert('Кабинет не найден', 'Не удалось найти кабинет пользователя для смены роли.');
        }
        if(String(user.email || '').toLowerCase().trim() === String(ADMIN_EMAIL || '').toLowerCase().trim()) {
            return UI.alert('Ошибка', 'Нельзя изменить роль главного администратора.');
        }
        user.role = 'Label';
        if(q.labelName) user.labelName = String(q.labelName).trim();
        q.status = 'Принята';
        q.updatedAt = Date.now();
        q.reviewedBy = currentUser ? currentUser.email : '';
        try {
            await db.ref('users/' + user.id).set(user);
            await db.ref('questionnaires/' + q.id).set(q);
            closeQuestionnaireDetails();
            renderQuestionnaires();
            if(currentSection === 'adminUsers' && typeof renderAdminUsers === 'function') renderAdminUsers();
            UI.alert('Роль обновлена', `Кабинету <b>${escapeHTML(user.login || user.email)}</b> выдана роль <b>Лейбл</b>.`);
        } catch(err) {
            console.error(err);
            UI.alert('Ошибка', 'Не удалось обновить роль кабинета в базе.');
        }
    }

    function closeQuestionnaireDetails(){
        const modal = document.getElementById('questionnaireDetailModal');
        if(modal) modal.remove();
    }

    function generateAetherLabPassword(length = 16) {
        const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?';
        const randomValues = new Uint32Array(length);
        if(window.crypto && crypto.getRandomValues) crypto.getRandomValues(randomValues);
        else for(let i = 0; i < length; i++) randomValues[i] = Math.floor(Math.random() * alphabet.length);
        let password = '';
        for(let i = 0; i < length; i++) password += alphabet[randomValues[i] % alphabet.length];
        return password;
    }

    function openQuestionnaireCabinetDialog(id) {
        const q = (appState.questionnaires || []).find(item => String(item.id) === String(id));
        if(!q) return UI.alert('Ошибка', 'Анкета не найдена.');
        const isLabelApp = q.type === 'label_application';
        const defaultLogin = isLabelApp
            ? (q.labelName || 'Новый лейбл').trim()
            : (q.login || q.artistName || `${(q.firstName || '').trim()} ${(q.lastName || '').trim()}`.trim() || 'Новый артист').trim();
        const email = String(q.email || '').toLowerCase().trim();
        if(!email || !email.includes('@')) return UI.alert('Ошибка', 'В анкете указана некорректная почта.');
        if(appState.users.find(x => String(x.email || '').toLowerCase() === email && !x.isDeletedCabinet)) {
            return UI.alert('Кабинет уже существует', 'Кабинет с этой почтой уже есть в разделе «Кабинеты».');
        }
        closeQuestionnaireDetails();
        const dialogTitle = isLabelApp ? 'Открытие кабинета: Лейбл' : 'Открытие кабинета: Артист';
        UI.prompt(dialogTitle, [
            {id: 'login', label: 'Логин', placeholder: 'Введите логин', value: defaultLogin},
            {id: 'email', label: 'Почта', type: 'email', placeholder: 'Введите почту', value: email},
            {id: 'pass', label: 'Пароль', placeholder: 'Введите пароль', value: generateAetherLabPassword()}
        ], async (userData) => {
            const login = String(userData.login || '').trim();
            const userEmail = String(userData.email || '').toLowerCase().trim();
            const pass = String(userData.pass || '').trim();
            if(!login || !userEmail || !userEmail.includes('@') || !pass) return UI.alert('Ошибка', 'Заполните логин, почту и пароль.');
            if(appState.users.find(x => String(x.email || '').toLowerCase() === userEmail && !x.isDeletedCabinet)) return UI.alert('Ошибка', 'Почта уже занята.');
            if(appState.users.find(x => String(x.login || '').trim().toLowerCase() === login.toLowerCase() && !x.isDeletedCabinet)) return UI.alert('Ошибка', 'Логин уже занят.');

            const artistDisplayName = isLabelApp ? '' : (q.artistName || defaultLogin || login).trim();
            const initialProfiles = {};
            if(!isLabelApp && artistDisplayName) {
                const sp = (q.socialPlatforms && typeof q.socialPlatforms === 'object') ? q.socialPlatforms : {};
                const extraLinks = [sp.spotify, sp.appleMusic, sp.yandexMusic, sp.vkMusic].map(s => String(s || '').trim()).filter(Boolean);
                const key = artistDisplayName.toLowerCase().replace(/\s+/g, ' ');
                initialProfiles[key] = {
                    name: artistDisplayName,
                    photo: '',
                    description: String(q.artistDescription || '').trim(),
                    email: userEmail,
                    socials: {
                        telegram: String(sp.telegram || q.telegram || '').trim(),
                        tiktok: '',
                        youtube: String(sp.youtube || '').trim(),
                        instagram: '',
                        genius: '',
                        website: ''
                    },
                    extraLinks,
                    updatedAt: Date.now()
                };
            }

            const newUser = {
                id: 'u' + Date.now(),
                login,
                email: userEmail,
                pass,
                role: isLabelApp ? 'Label' : 'Artist',
                labelName: isLabelApp ? String(q.labelName || login).trim() : '',
                createdByAdminId: currentUser && currentUser.id ? String(currentUser.id) : '',
                createdByAdminEmail: currentUser && currentUser.email ? String(currentUser.email).toLowerCase().trim() : '',
                createdByAdminLogin: currentUser && currentUser.login ? String(currentUser.login) : '',
                passwordHistory: [{pass, date: new Date().toLocaleString()}],
                isBanned: false,
                banReason: '',
                unreadAdminMsg: false,
                unreadArtistChats: {},
                readContent: {},
                avatar: '',
                isDeletedCabinet: false,
                mustChangePassword: true,
                passwordChangedOnFirstLogin: false,
                createdFromQuestionnaire: q.id,
                lockedArtistName: isLabelApp ? '' : artistDisplayName,
                artistProfiles: initialProfiles,
                createdAt: Date.now()
            };
            q.status = 'Принята';
            q.updatedAt = Date.now();
            q.reviewedBy = currentUser ? currentUser.email : '';
            q.createdCabinetId = newUser.id;
            try {
                appState.users.push(newUser);
                await db.ref('users/' + newUser.id).set(newUser);
                await db.ref('questionnaires/' + q.id).set(q);
                try{ if(typeof aetherRecordActivity==='function') aetherRecordActivity('user','Создан новый пользователь',`Создан кабинет ${login} (${userEmail}) из анкеты.`,null,{userEmail:userEmail,targetUserId:newUser.id}); }catch(e){}
                renderQuestionnaires();
                if(currentSection === 'adminUsers') renderAdminUsers();
                const createdMsg = isLabelApp
                    ? `Анкета принята, кабинет лейбла создан.<br><br><b>Логин:</b> ${escapeHTML(login)}<br><b>Почта:</b> ${escapeHTML(userEmail)}<br><b>Пароль:</b> <code>${escapeHTML(pass)}</code>`
                    : `Анкета принята, кабинет артиста создан.<br><br><b>Логин:</b> ${escapeHTML(login)}<br><b>Почта:</b> ${escapeHTML(userEmail)}<br><b>Пароль:</b> <code>${escapeHTML(pass)}</code>`;
                UI.alert('Кабинет открыт', createdMsg);
            } catch(err) {
                console.error(err);
                appState.users = appState.users.filter(u => u.id !== newUser.id);
                UI.alert('Ошибка', 'Не удалось создать кабинет. Проверьте подключение к Firebase и попробуйте ещё раз.');
            }
        });
    }

    async function setQuestionnaireStatus(id, status) {
        const q = (appState.questionnaires || []).find(item => String(item.id) === String(id));
        if(!q) return UI.alert('Ошибка', 'Анкета не найдена.');
        q.status = status;
        q.updatedAt = Date.now();
        q.reviewedBy = currentUser ? currentUser.email : '';
        try {
            await db.ref('questionnaires/' + q.id).set(q);
            closeQuestionnaireDetails();
            renderQuestionnaires();
            UI.alert('Готово', status === 'Принята' ? 'Анкета принята.' : 'Анкета отклонена.');
        } catch(err) {
            console.error(err);
            UI.alert('Ошибка', 'Не удалось изменить статус анкеты.');
        }
    }

    document.addEventListener('keydown', function(ev) {
        if(ev.target && ev.target.id === 'lq_consent_wrap' && (ev.key === ' ' || ev.key === 'Enter')) {
            ev.preventDefault();
            toggleLabelAppConsent();
        }
    });

    document.addEventListener('DOMContentLoaded', restoreAetherLabSession);
    window.addEventListener('pageshow', () => { if(!currentUser) restoreAetherLabSession(); });
