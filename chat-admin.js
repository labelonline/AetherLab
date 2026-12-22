/* AetherLab module extracted from the former monolithic index.html. */
    function getChat(email) { return normalizeChat(appState.chats[safeChatKey(email)]); }
    function renderUserChat() {
        if(currentUser.unreadAdminMsg) { currentUser.unreadAdminMsg = false; saveUserDB(currentUser); }
        const box = document.getElementById('userChatBox'); const msgs = getChat(currentUser.email);
        box.innerHTML = msgs.length ? msgs.map(m => `<div class="msg ${m.from === 'admin' ? 'msg-them' : 'msg-me'}">${escapeHTML(m.text)}<div class="msg-time">${escapeHTML(m.time)}</div></div>`).join('') : `<p class="text-sm" style="text-align:center; margin-top:20px;">У вас пока нет сообщений.</p>`;
        if(box.scrollHeight > 0) box.scrollTop = box.scrollHeight;
    }
    function sendMessageAsUser() {
        const input = document.getElementById('userChatInput');
        if(!input || !input.value.trim()) return;
        const msgText = input.value.trim();
        const msg = makeChatMessage('user', msgText);
        input.value = '';
        notifyTyping(false, 'admin');
        appendChatMessage(currentUser.email, msg);
        renderUserChat();
        markAdminsUnreadForChat(currentUser.email);
        refreshUnreadIndicators();
        sendEmailNotification("Новое сообщение в поддержку AetherLab", `Артист ${currentUser.login} (${currentUser.email}) написал вам:\n\n"${msgText}"`);
    }
    function renderAdminChatList() {
        const list = document.getElementById('adminChatUserList'); const searchVal = document.getElementById('adminChatSearch').value.toLowerCase();
        let usersToChat = appState.users.filter(u => u.id !== currentUser.id && !u.isDeletedCabinet);
        if (searchVal) usersToChat = usersToChat.filter(u => u.login.toLowerCase().includes(searchVal) || u.email.toLowerCase().includes(searchVal));
        const unreadMap = getUnreadArtistChats();
        list.innerHTML = usersToChat.map(u => { 
            const msgs = getChat(u.email); const lastMsg = msgs.length ? msgs[msgs.length-1].text : 'Нет сообщений';
            const safe = u.email.replace(/\./g, '_');
            const unread = !!unreadMap[safe];
            return `<div class="admin-chat-user ${activeAdminChatUser === u.email ? 'active' : ''}" onclick="selectAdminChat('${u.email}')"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;"><div style="font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(u.login)}</div><span class="nav-unread-dot ${unread ? '' : 'hidden'}"></span></div><div class="role-glow" style="font-size:9px;margin-bottom:4px;">${getUserRoleName(u)}</div><div class="text-sm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${msgs.length ? '#fff' : 'var(--text-muted)'};">${escapeHTML(lastMsg)}</div></div>`; 
        }).join('');
        if (activeAdminChatUser) {
            const box = document.getElementById('adminChatBox'); const msgs = getChat(activeAdminChatUser);
            box.innerHTML = msgs.length ? msgs.map(m => `<div class="msg ${m.from === 'admin' ? 'msg-me' : 'msg-them'}">${escapeHTML(m.text)}<div class="msg-time">${escapeHTML(m.time)}</div></div>`).join('') : `<p class="text-sm" style="text-align:center;margin-top:20px;">Диалог пуст</p>`; 
            box.scrollTop = box.scrollHeight;
            clearArtistChatUnread(activeAdminChatUser, true);
        }
    }
    function selectAdminChat(email) { activeAdminChatUser = email; document.getElementById('adminChatInputArea').classList.remove('hidden'); clearArtistChatUnread(email, true); renderAdminChatList(); refreshUnreadIndicators(); }
    function sendMessageAsAdmin() {
        if(!activeAdminChatUser) return;
        const input = document.getElementById('adminChatInput');
        if(!input || !input.value.trim()) return;
        const targetEmail = activeAdminChatUser;
        const msgText = input.value.trim();
        const msg = makeChatMessage('admin', msgText);
        input.value = '';
        notifyTyping(false, targetEmail);
        appendChatMessage(targetEmail, msg);
        renderAdminChatList();
        const u = appState.users.find(x => x.email === targetEmail);
        if(u) {
            u.unreadAdminMsg = true;
            saveUserDB(u);
        }
        refreshUnreadIndicators();
    }
    function showCreateCabinetDialog() {
        const roles = [{v: 'Administrator', t: 'Администратор'}, {v: 'Label', t: 'Лейбл'}, {v: 'Artist', t: 'Артист'}];
        UI.prompt("Выберите роль нового кабинета", [{ id: 'role', label: 'Роль', type: 'select', options: roles }], (res) => {
            const selectedRole = roles.find(r => r.v === res.role);
            UI.prompt(`Открытие кабинета: ${selectedRole.t}`, [{id: 'login', label: 'Логин', placeholder: 'Введите логин'}, {id: 'email', label: 'Почта', type: 'email', placeholder: 'Введите почту'}, {id: 'pass', label: 'Пароль', placeholder: 'Введите пароль'}], (userData) => {
                if(!userData.login || !userData.email || !userData.pass) return UI.alert("Ошибка", "Заполните все поля");
                let checkEmail = userData.email.toLowerCase();
                if(appState.users.find(x => x.email === checkEmail)) return UI.alert("Ошибка", "Почта уже занята");
                if(appState.users.find(x => String(x.login || '').trim().toLowerCase() === String(userData.login || '').trim().toLowerCase() && !x.isDeletedCabinet)) return UI.alert("Ошибка", "Логин уже занят");
                const newUser = { id: 'u' + Date.now(), login: userData.login, email: checkEmail, pass: userData.pass, role: res.role, createdByAdminId: currentUser && currentUser.id ? String(currentUser.id) : '', createdByAdminEmail: currentUser && currentUser.email ? String(currentUser.email).toLowerCase().trim() : '', createdByAdminLogin: currentUser && currentUser.login ? String(currentUser.login) : '', passwordHistory: [{pass: userData.pass, date: new Date().toLocaleString()}], isBanned: false, banReason: '', unreadAdminMsg: false, unreadArtistChats: {}, readContent: {}, avatar: '', isDeletedCabinet: false };
                saveUserDB(newUser); if(typeof aetherRecordActivity==='function') aetherRecordActivity('user','Создан кабинет',`${newUser.login} (${newUser.email})`,null,{userEmail:newUser.email}); UI.alert("Успешно", "Новый кабинет успешно открыт."); if(currentSection === 'adminUsers') renderAdminUsers();
        if(currentSection === 'questionnaires') renderQuestionnaires();
            });
        });
    }
    function showCabinetInfo(id) {
        const u = appState.users.find(x => x.id === id); if(!u) return;
        let historyHtml = (u.passwordHistory && u.passwordHistory.length > 0) ? u.passwordHistory.slice().reverse().map((h, i) => `<div style="margin-bottom:8px; padding:8px; background:var(--bg-glass); border: 1px solid var(--border); border-radius:8px;"><span class="${i===0?'pass-current':'pass-old'}">${i===0?'Текущий':'Старый'}</span> <code style="margin: 0 10px; font-size:14px; color:#fff;">${h.pass}</code> <span class="text-sm">(${h.date})</span></div>`).join('') : `<p class="text-sm">История паролей отсутствует.</p>`;
        let infoContent = `<div style="text-align:left;"><p style="margin-bottom:8px;"><b>Логин:</b> ${u.login}</p><p style="margin-bottom:8px;"><b>Почта:</b> ${u.email}</p><p style="margin-bottom:16px;"><b>Роль:</b> <span class="role-glow" style="display:inline-block; margin:0;">${getUserRoleName(u)}</span></p><h4 style="margin-bottom:12px; border-bottom:1px solid var(--border); padding-bottom:6px;">Все пароли:</h4><div style="max-height: 200px; overflow-y: auto;">${historyHtml}</div></div>`;
        UI.alert(`Информация: ${u.login}`, infoContent);
    }
    function changeUserRole(id) {
        const u = appState.users.find(x => x.id === id); if(u.email === ADMIN_EMAIL) return UI.alert("Ошибка", "Нельзя изменить роль главного администратора.");
        UI.prompt("Изменение роли", [{ id: 'role', label: `Текущая роль: ${getRoleName(u.role)}`, type: 'select', value: u.role, options: [{v: 'Artist', t: 'Артист'}, {v: 'Label', t: 'Лейбл'}, {v: 'Administrator', t: 'Администратор'}] }], (res) => { const oldRole=u.role; u.role = res.role; saveUserDB(u); if(typeof aetherRecordActivity==='function') aetherRecordActivity('user','Изменена роль кабинета',`${u.login}: ${getRoleName(oldRole)} → ${getRoleName(res.role)}`,null,{userEmail:u.email}); UI.alert("Успешно", `Роль кабинета изменена на: ${getRoleName(res.role)}`); renderAdminUsers(); });
    }
    let editingCabinetState = null;

    function ensureAdminModalOnBody(modal) {
        if (modal && modal.parentElement !== document.body) {
            document.body.appendChild(modal);
        }
    }

    function copyCabinetPassword(pass, el) {
        const val = String(pass || '').trim();
        if (!val) return;
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(val);
            }
        } catch (e) {}
        if (el) {
            const old = el.textContent;
            el.textContent = 'Скопировано!';
            setTimeout(() => { el.textContent = old; }, 1200);
        }
    }

    function renderAdminUsers() {
        const container = document.getElementById('adminUsersList');
        if (!container) return;
        const q = (document.getElementById('searchAdminUsersInput')?.value || '').trim().toLowerCase();
        const users = (Array.isArray(appState.users) ? appState.users : [])
            .filter(u => u && !u.isDeletedCabinet)
            .filter(u => !q || `${u.login || ''} ${u.email || ''} ${getUserRoleName(u)}`.toLowerCase().includes(q));

        if (!users.length) {
            container.innerHTML = '<div class="empty-panel">Кабинеты не найдены.</div>';
            return;
        }

        const pencilSvg = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>';
        const trashSvg = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';

        const rowsHtml = users.map(u => {
            const safeId = escapeAttr(u.id);
            const loginText = u.login || 'Без логина';
            const emailText = u.email || '—';
            const roleText = getUserRoleName(u);
            const passText = String(u.pass || (Array.isArray(u.passwordHistory) && u.passwordHistory.length ? u.passwordHistory[u.passwordHistory.length - 1].pass : '') || '—');
            const initial = escapeHTML(loginText.trim().charAt(0).toUpperCase() || 'U');
            const avatarHtml = u.avatar ? `<img src="${escapeAttr(u.avatar)}" alt="${escapeAttr(loginText)}">` : initial;
            const roleClass = (u.email === ADMIN_EMAIL || u.role === 'Administrator') ? ' is-admin' : (u.role === 'Label' ? ' is-label' : '');

            return `<div class="cab-list-row${u.isBanned ? ' is-banned' : ''}">
                <div class="cab-col cab-col-login">
                    <div class="cab-row-avatar">${avatarHtml}</div>
                    <div class="cab-login-stack">
                        <div class="cab-row-login-text">${escapeHTML(loginText)}</div>
                        ${u.isBanned ? '<span class="cab-banned-tag">Заблокирован</span>' : ''}
                    </div>
                </div>
                <div class="cab-col cab-col-email" data-col-label="Почта">
                    <div class="cab-row-email-text" title="${escapeAttr(emailText)}">${escapeHTML(emailText)}</div>
                </div>
                <div class="cab-col cab-col-role" data-col-label="Роль">
                    <span class="cab-role-pill${roleClass}">${escapeHTML(roleText)}</span>
                </div>
                <div class="cab-col cab-col-pass" data-col-label="Текущий пароль">
                    <span class="cab-pass-chip" title="Нажмите, чтобы скопировать пароль" onclick="copyCabinetPassword('${escapeAttr(passText)}', this)">${escapeHTML(passText)}</span>
                </div>
                <div class="cab-col cab-col-actions">
                    <button type="button" class="cab-row-action-btn" title="Редактировать кабинет" aria-label="Редактировать кабинет" onclick="openCabinetEditModal('${safeId}')">${pencilSvg}</button>
                    <button type="button" class="cab-row-action-btn danger" title="${u.isBanned ? 'Управление блокировкой' : 'Заблокировать кабинет'}" aria-label="${u.isBanned ? 'Управление блокировкой' : 'Заблокировать кабинет'}" onclick="handleCabinetTrashClick('${safeId}')">${trashSvg}</button>
                </div>
            </div>`;
        }).join('');

        container.innerHTML = `
            <div class="cab-list-head">
                <div>Логин</div>
                <div>Почта</div>
                <div>Роль</div>
                <div>Текущий пароль</div>
                <div></div>
            </div>
            <div class="cab-list-body">${rowsHtml}</div>
        `;
    }

    function renderCabinetAvatarPreview(photoSrc, login) {
        const box = document.getElementById('ce_avatar_preview');
        const removeBtn = document.getElementById('ce_avatar_remove_btn');
        if (!box) return;
        if (photoSrc) {
            box.innerHTML = `<img src="${escapeAttr(photoSrc)}" alt="Аватарка">`;
            if (removeBtn) removeBtn.classList.remove('hidden');
        } else {
            box.textContent = String(login || 'U').trim().charAt(0).toUpperCase() || 'U';
            if (removeBtn) removeBtn.classList.add('hidden');
        }
    }

    function openCabinetEditModal(id) {
        const u = appState.users.find(x => String(x.id) === String(id));
        if (!u) return;
        const modal = document.getElementById('cabinetEditModal');
        if (!modal) return;
        ensureAdminModalOnBody(modal);

        const isMain = u.email === ADMIN_EMAIL;
        editingCabinetState = {
            id: u.id,
            avatar: u.avatar || ''
        };

        const titleEl = document.getElementById('cabinetEditModalTitle');
        if (titleEl) titleEl.textContent = `Редактировать кабинет: ${u.login || u.email}`;

        const loginEl = document.getElementById('ce_login');
        const emailEl = document.getElementById('ce_email');
        const emailHint = document.getElementById('ce_email_locked_hint');
        const passEl = document.getElementById('ce_pass');
        const roleEl = document.getElementById('ce_role');
        const roleHint = document.getElementById('ce_role_locked_hint');

        [loginEl, emailEl, passEl, roleEl].forEach(el => el && el.classList.remove('error-field'));
        if (loginEl) loginEl.value = u.login || '';
        if (emailEl) {
            emailEl.value = u.email || '';
            emailEl.disabled = isMain;
            emailEl.readOnly = isMain;
            emailEl.classList.toggle('aether-input-locked', isMain);
        }
        if (emailHint) emailHint.classList.toggle('hidden', !isMain);

        const curPass = String(u.pass || (Array.isArray(u.passwordHistory) && u.passwordHistory.length ? u.passwordHistory[u.passwordHistory.length - 1].pass : '') || '');
        if (passEl) passEl.value = curPass;

        const histDetails = document.getElementById('ce_pass_history_details');
        const histList = document.getElementById('ce_pass_history_list');
        if (histDetails && histList) {
            const hist = Array.isArray(u.passwordHistory) ? u.passwordHistory : [];
            if (hist.length > 0) {
                histDetails.classList.remove('hidden');
                histDetails.open = false;
                histList.innerHTML = hist.slice().reverse().map((h, i) => `<div style="padding:7px 9px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;font-size:12px;"><span class="${i===0?'pass-current':'pass-old'}">${i===0?'Текущий':'Старый'}</span> <code style="margin:0 8px;color:#fff;">${escapeHTML(h.pass || '')}</code> <span class="text-sm">(${escapeHTML(h.date || '')})</span></div>`).join('');
            } else {
                histDetails.classList.add('hidden');
                histList.innerHTML = '';
            }
        }

        if (roleEl) {
            const validRoles = ['Artist', 'Label', 'Administrator'];
            roleEl.value = validRoles.includes(u.role) ? u.role : (isMain ? 'Administrator' : 'Artist');
            roleEl.disabled = isMain;
            roleEl.classList.toggle('aether-input-locked', isMain);
        }
        if (roleHint) roleHint.classList.toggle('hidden', !isMain);

        const fileIn = document.getElementById('ce_avatar_input');
        if (fileIn) fileIn.value = '';
        renderCabinetAvatarPreview(editingCabinetState.avatar, u.login || u.email || 'U');

        if (typeof refreshCustomSelectLabels === 'function') setTimeout(refreshCustomSelectLabels, 0);
        modal.classList.remove('hidden');
    }

    function closeCabinetEditModal() {
        const modal = document.getElementById('cabinetEditModal');
        if (modal) modal.classList.add('hidden');
        editingCabinetState = null;
    }

    function handleCabinetAvatarSelect(input) {
        const file = input && input.files && input.files[0];
        if (!file || !editingCabinetState) return;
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
                const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
                editingCabinetState.avatar = dataUrl;
                renderCabinetAvatarPreview(dataUrl, document.getElementById('ce_login')?.value || 'U');
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    function clearCabinetAvatarUpload() {
        if (!editingCabinetState) return;
        editingCabinetState.avatar = '';
        const fileIn = document.getElementById('ce_avatar_input');
        if (fileIn) fileIn.value = '';
        renderCabinetAvatarPreview('', document.getElementById('ce_login')?.value || 'U');
    }

    function saveCabinetEditForm() {
        if (!editingCabinetState) return;
        const u = appState.users.find(x => String(x.id) === String(editingCabinetState.id));
        if (!u) return closeCabinetEditModal();

        const isMain = u.email === ADMIN_EMAIL;
        const loginEl = document.getElementById('ce_login');
        const emailEl = document.getElementById('ce_email');
        const passEl = document.getElementById('ce_pass');
        const roleEl = document.getElementById('ce_role');

        [loginEl, emailEl, passEl, roleEl].forEach(el => el && el.classList.remove('error-field'));

        const newLogin = String(loginEl ? loginEl.value : '').trim();
        const newEmail = isMain ? u.email : String(emailEl ? emailEl.value : '').trim().toLowerCase();
        const newPass = String(passEl ? passEl.value : '').trim();
        const newRole = isMain ? 'Administrator' : String(roleEl ? roleEl.value : u.role);

        if (!newLogin) { if (loginEl) loginEl.classList.add('error-field'); return UI.alert('Ошибка', 'Введите логин.'); }
        if (!newEmail || !newEmail.includes('@')) { if (emailEl) emailEl.classList.add('error-field'); return UI.alert('Ошибка', 'Введите корректную почту.'); }
        if (!newPass) { if (passEl) passEl.classList.add('error-field'); return UI.alert('Ошибка', 'Введите пароль.'); }

        const loginTaken = appState.users.find(x => String(x.id) !== String(u.id) && !x.isDeletedCabinet && String(x.login || '').trim().toLowerCase() === newLogin.toLowerCase());
        if (loginTaken) { if (loginEl) loginEl.classList.add('error-field'); return UI.alert('Ошибка', 'Логин уже занят'); }

        const emailTaken = appState.users.find(x => String(x.id) !== String(u.id) && !x.isDeletedCabinet && String(x.email || '').trim().toLowerCase() === newEmail);
        if (emailTaken) { if (emailEl) emailEl.classList.add('error-field'); return UI.alert('Ошибка', 'Почта уже занята'); }

        const oldEmail = String(u.email || '').toLowerCase();
        u.login = newLogin;
        u.email = newEmail;
        u.avatar = editingCabinetState.avatar || '';
        if (!isMain) u.role = newRole;

        if (newPass !== u.pass) {
            u.pass = newPass;
            if (!Array.isArray(u.passwordHistory)) u.passwordHistory = [];
            u.passwordHistory.push({ pass: newPass, date: new Date().toLocaleString() });
        }

        saveUserDB(u);

        // Keep releases linked if the cabinet's email was changed
        if (oldEmail && newEmail !== oldEmail && Array.isArray(appState.releases)) {
            appState.releases.forEach(r => {
                if (r && (String(r.userId || '') === String(u.id) || String(r.userEmail || '').toLowerCase() === oldEmail)) {
                    r.userEmail = newEmail;
                    r.userId = u.id;
                    try { db.ref('releases/' + r.id + '/userEmail').set(newEmail); } catch (e) {}
                }
            });
        }

        // Sync sidebar display if editing the currently logged-in account
        if (currentUser && String(currentUser.id) === String(u.id)) {
            Object.assign(currentUser, u);
            const nameDisp = document.getElementById('userNameDisplay');
            const roleDisp = document.getElementById('userRoleDisplay');
            const avDisp = document.getElementById('userAvatar');
            if (nameDisp) nameDisp.innerText = currentUser.login;
            if (roleDisp) roleDisp.innerText = getUserRoleName(currentUser);
            if (avDisp) avDisp.src = currentUser.avatar || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
            try { if (typeof saveAetherLabSession === 'function') saveAetherLabSession(currentUser); } catch (e) {}
        }

        if(typeof aetherRecordActivity==='function') aetherRecordActivity('user','Обновлён кабинет',`${u.login} (${u.email})`,null,{userEmail:u.email});
        closeCabinetEditModal();
        renderAdminUsers();
        UI.alert('Успешно', 'Данные кабинета обновлены.');
    }

    function closeCabinetBanConfirmModal() {
        const modal = document.getElementById('cabinetBanConfirmModal');
        if (modal) modal.classList.add('hidden');
    }

    function openCabinetBanReasonPrompt(id) {
        closeCabinetBanConfirmModal();
        const u = appState.users.find(x => String(x.id) === String(id));
        if (!u) return;
        UI.prompt("Причина блокировки", [{id: 'r', label: 'Причина блокировки', placeholder: 'Введите причину блокировки'}], (res) => {
            u.isBanned = true;
            u.banReason = (res && res.r && res.r.trim()) ? res.r.trim() : 'Нарушение правил';
            saveUserDB(u);
            if(typeof aetherRecordActivity==='function') aetherRecordActivity('user','Кабинет заблокирован',`${u.login}: ${u.banReason}`,null,{userEmail:u.email});
            renderAdminUsers();
        });
    }

    function handleCabinetTrashClick(id) {
        const u = appState.users.find(x => String(x.id) === String(id));
        if (!u) return;
        if (u.email === ADMIN_EMAIL) return UI.alert("Ошибка", "Нельзя заблокировать главного администратора.");
        if (u.role === 'Administrator' && currentUser.email !== ADMIN_EMAIL) return UI.alert("Ошибка", "Только главный администратор может блокировать других администраторов.");

        const modal = document.getElementById('cabinetBanConfirmModal');
        const titleEl = document.getElementById('cabinetBanConfirmTitle');
        const subEl = document.getElementById('cabinetBanConfirmSubtitle');
        const actionsEl = document.getElementById('cabinetBanConfirmActions');
        if (!modal || !titleEl || !subEl || !actionsEl) {
            return toggleBan(id);
        }
        ensureAdminModalOnBody(modal);

        const safeId = escapeAttr(u.id);
        if (!u.isBanned) {
            titleEl.textContent = 'Вы точно хотите заблокировать данный кабинет?';
            subEl.textContent = `${u.login || 'Без логина'} (${u.email || '—'})`;
            actionsEl.classList.remove('is-three');
            actionsEl.innerHTML = `
                <button type="button" class="btn-outline" onclick="closeCabinetBanConfirmModal()">Нет</button>
                <button type="button" class="btn-danger" onclick="openCabinetBanReasonPrompt('${safeId}')">Да</button>
            `;
        } else {
            titleEl.textContent = 'Кабинет уже заблокирован';
            subEl.textContent = `Причина: ${u.banReason || 'Не указана'}`;
            actionsEl.classList.add('is-three');
            actionsEl.innerHTML = `
                <button type="button" class="btn-primary" onclick="closeCabinetBanConfirmModal(); toggleBan('${safeId}')">Разблокировать</button>
                <button type="button" class="btn-danger" onclick="closeCabinetBanConfirmModal(); deleteCabinet('${safeId}')">Удалить навсегда</button>
                <button type="button" class="btn-outline" onclick="closeCabinetBanConfirmModal()">Нет</button>
            `;
        }
        modal.classList.remove('hidden');
    }

    function toggleBan(id) {
        const u = appState.users.find(x => String(x.id) === String(id));
        if (!u) return;
        if(u.email === ADMIN_EMAIL) return UI.alert("Ошибка", "Нельзя заблокировать главного администратора.");
        if (u.role === 'Administrator' && currentUser.email !== ADMIN_EMAIL) return UI.alert("Ошибка", "Только главный администратор может блокировать других администраторов.");
        if(u.isBanned) {
            u.isBanned = false;
            u.banReason = '';
            saveUserDB(u);
            if(typeof aetherRecordActivity==='function') aetherRecordActivity('user','Кабинет разблокирован',`${u.login} (${u.email})`,null,{userEmail:u.email});
            renderAdminUsers();
        } else {
            openCabinetBanReasonPrompt(id);
        }
    }
    function deleteCabinet(id) {
        UI.confirm("Полностью удалить этот кабинет? Он исчезнет из списка навсегда.", () => {
            const u = appState.users.find(x => x.id === id);
            if(u) { u.isDeletedCabinet = true; u.isBanned = true; u.banReason = "Ваш кабинет был навсегда удален администрацией."; saveUserDB(u);
                if (activeAdminChatUser === u.email) { activeAdminChatUser = null; document.getElementById('adminChatInputArea').classList.add('hidden'); document.getElementById('adminChatBox').innerHTML = `<div class="empty-state"><h2>Выберите диалог</h2></div>`; }
                renderAdminUsers(); if(currentSection === 'adminChats') renderAdminChatList();
        if(currentSection === 'karaoke') renderKaraoke();
        if(currentSection === 'promoLinks') renderPromoLinks();
            }
        });
    }
    function wipeOldAccounts() {
        if(currentUser.email !== ADMIN_EMAIL) return;
        UI.confirm("ВНИМАНИЕ! Вы уверены, что хотите УДАЛИТЬ ВСЕ АККАУНТЫ кроме вашего?", () => {
            appState.users.forEach(u => { if(u.email !== ADMIN_EMAIL) { db.ref('users/' + u.id).remove(); db.ref('chats/' + u.email.replace(/\./g, '_')).remove(); } });
            UI.alert("Успешно", "Все сторонние аккаунты удалены из базы."); renderAdminUsers();
        });
    }

