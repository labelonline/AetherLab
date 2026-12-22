/* AetherLab module extracted from the former monolithic index.html. */
    function adminSubmitAllDrafts() {
        const drafts = getReleasesVisibleToCurrentUser().filter(r => r.status === 'Черновик' && !r.isDeleted);
        if(drafts.length === 0) return UI.alert("Инфо", "Нет доступных черновиков.");
        UI.confirm(`Вы уверены, что хотите отправить на модерацию все черновики (${drafts.length} шт.)?`, () => {
            drafts.forEach(r => { 
                r.status = 'Модерация'; 
                db.ref('releases/' + r.id).set(r); 
            });
            UI.alert("Успешно", "Черновики отправлены на модерацию.");
            renderAdminReleases(false);
        });
    }

    function admApprove(id) { 
        const r = appState.releases.find(x => x.id === id); 
        const isAlbum = r.type === 'Альбом/EP';

        const step1Fields = [{id:'upc', placeholder:'UPC', value: r.upc || ''}];
        if (!isAlbum) step1Fields.push({id:'isrc', placeholder:'ISRC', value: r.adminIsrc || (r.tracks && r.tracks[0] && r.tracks[0].isrc) || ''});

        UI.prompt(isAlbum ? "Принять релиз (Шаг 1: UPC)" : "Принять релиз", step1Fields, (res1) => { 
            if(res1.upc) r.upc = res1.upc; 
            if(!isAlbum && res1.isrc) { r.adminIsrc = res1.isrc; if(r.tracks && r.tracks.length > 0) r.tracks[0].isrc = res1.isrc; }
            
            if (isAlbum) {
                const trackFields = (r.tracks || []).map((t, i) => ({ id: 'isrc_'+i, label: `ISRC для: ${t.title}`, placeholder: 'ISRC', value: t.isrc || '' }));
                UI.prompt("Принять релиз (Шаг 2: ISRC треков)", trackFields, (res2) => {
                    r.tracks.forEach((t, i) => { if(res2['isrc_'+i]) t.isrc = res2['isrc_'+i]; });
                    finishAdmApprove(r);
                });
            } else { finishAdmApprove(r); }
        }); 
    }

    function finishAdmApprove(r) {
        r.status = 'Одобрен'; 
        
        if (currentUser.email === ADMIN_EMAIL && r.userEmail === ADMIN_EMAIL) {
            const userOptions = appState.users.filter(u => !u.isDeletedCabinet).map(u => ({v: u.email, t: `${u.login} (${u.email})`}));
            UI.prompt("Кому передать этот релиз?", [{id: 'targetUser', label: 'Выберите кабинет', type: 'select', options: userOptions}], (resTransfer) => {
                r.userEmail = resTransfer.targetUser;
                const targetU = appState.users.find(x => x.email === resTransfer.targetUser);
                if(targetU) r.userId = targetU.id;
                
                db.ref('releases/' + r.id).set(r);
                pushNotification(r.userEmail, `✅ Ваш релиз "${r.title}" был одобрен модератором.`); 
                renderAdminReleases(false); 
            });
        } else {
            db.ref('releases/' + r.id).set(r);
            pushNotification(r.userEmail, `✅ Ваш релиз "${r.title}" был одобрен модератором.`); 
            renderAdminReleases(false); 
        }
    }

    function admReject(id) { UI.prompt("Отклонить релиз", [{id:'reason', placeholder:'Причина'}], (res) => { const r = appState.releases.find(x => x.id === id); r.status = 'Отклонён'; r.rejectReason = res.reason || 'Не соответствует требованиям'; db.ref('releases/' + r.id).set(r); pushNotification(r.userEmail, `❌ Ваш релиз "${r.title}" был отклонен. Причина: ${r.rejectReason}`); renderAdminReleases(false); }); }
    function admDelete(id) { UI.confirm("Перенести в удаленные?", () => { const r = appState.releases.find(x => x.id === id); r.isDeleted = true; db.ref('releases/' + r.id).set(r); renderAdminReleases(false); }); }
    function admRestore(id) { const r = appState.releases.find(x => x.id === id); r.isDeleted = false; db.ref('releases/' + r.id).set(r); renderAdminReleases(true); }
    function admRevoke(id) { UI.confirm("Отозвать артисту?", () => { const r = appState.releases.find(x => x.id === id); r.status = 'Черновик'; db.ref('releases/' + r.id).set(r); pushNotification(r.userEmail, `⚠️ Ваш релиз "${r.title}" был отозван модератором и возвращен в Черновики.`); renderAdminReleases(false); }); }
    
    function viewReleaseAdmin(id) {
        const r = appState.releases.find(x => String(x.id) === String(id));
        if(!r) return UI.alert('Ошибка', 'Релиз не найден.');
        const coverUrl = r.coverFile || '';
        const tracks = Array.isArray(r.tracks) ? r.tracks : [];
        const safeId = escapeAttr(r.id);

        const coverImg = document.getElementById('admRelCover');
        if(coverImg) {
            coverImg.src = coverUrl;
            coverImg.classList.toggle('hidden', !coverUrl);
        }
        const dlCoverBtn = document.getElementById('admCoverDl');
        if(dlCoverBtn) {
            dlCoverBtn.onclick = () => {
                if(!coverUrl) return UI.alert('Обложка недоступна', 'У релиза нет загруженной обложки.');
                window.open(coverUrl, '_blank', 'noopener');
            };
        }

        const formatPill = document.getElementById('admRelFormatPill');
        if(formatPill) formatPill.textContent = r.type || 'Релиз';

        const headBadges = document.getElementById('admRelHeadBadges');
        if(headBadges) {
            const ownerChip = currentUser && currentUser.role === 'Administrator' && r.userEmail
                ? `<span class="rv-head-chip">${escapeHTML(r.userEmail)}</span>`
                : '';
            const statusChip = r.status ? `<span class="rv-head-chip is-accent">${escapeHTML(r.status)}</span>` : '';
            const createdChip = r.date ? `<span class="rv-head-chip">${escapeHTML(r.date)}</span>` : '';
            headBadges.innerHTML = ownerChip + statusChip + createdChip;
        }

        const coverAiSlot = document.getElementById('admRelCoverAi');
        if(coverAiSlot) {
            coverAiSlot.innerHTML = `
                <div class="rv-cover-ai-box">
                    <label class="ai-readonly-check">
                        <input type="checkbox" ${r.aiCoverUsed ? 'checked' : ''} disabled>
                        <span>При создании обложки использовался искусственный интеллект</span>
                    </label>
                </div>`;
        }

        const trackCountEl = document.getElementById('admRelTrackCount');
        if(trackCountEl) trackCountEl.textContent = tracks.length ? `Треков: ${tracks.length}` : '';

        const getTrackAudioUrl = (t) => String((t && (t.audioFile || t.audioUrl || t.fileUrl || t.url)) || '').trim();
        const ttmlName = (t) => t.ttmlName || t.ttmlFilename || (t.ttmlFile && t.ttmlFile.name) || (t.ttmlCloudinary && t.ttmlCloudinary.publicId) || '';
        const ttmlExists = (t) => !!(t && (t.ttmlText || t.ttmlFile || t.ttmlContent || t.ttmlUrl || t.ttmlCloudinary || ttmlName(t)));

        const fieldBox = (label, value, extraClass) => `
            <div class="rv-field-group${extraClass ? ' ' + extraClass : ''}">
                <div class="rv-field-label">${escapeHTML(label)}</div>
                <div class="rv-field-value">${escapeHTML(value || '—')}</div>
            </div>`;

        const trackDetailRow = (label, valueHtml, isHtml) => `
            <div class="rv-track-field">
                <div class="rv-field-label">${escapeHTML(label)}</div>
                <div class="rv-field-value">${isHtml ? valueHtml : escapeHTML(valueHtml || '—')}</div>
            </div>`;

        const ttmlDownloadName = `${(r.artist || 'Artist').trim()} - ${(r.title || 'Release').trim()}.ttml`;
        const dlIconSvg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>';

        const tracksHtml = tracks.map((t, idx) => {
            const audioUrl = getTrackAudioUrl(t);
            const trackTitle = t.title || r.title || 'Без названия';
            const trackArtist = typeof window.formatArtistWithFeat === 'function' ? window.formatArtistWithFeat(t.artist || r.artist, t.feat) : (t.artist || r.artist || '—');
            const hasTtml = ttmlExists(t);
            const ttmlCellHtml = hasTtml
                ? `<button type="button" class="rv-ttml-dl-btn" onclick="downloadTrackTTML('${safeId}', ${idx})" title="${escapeAttr(ttmlDownloadName)}">${dlIconSvg}<span>Скачать TTML</span></button>`
                : '<span>Не добавлен</span>';

            return `
            <div class="release-info-track-card rv-track-card">
                <div class="rv-track-head">
                    <div class="release-info-track-num">${idx + 1}</div>
                    <div class="rv-track-head-text">
                        <div class="release-info-track-title">${escapeHTML(trackTitle)}</div>
                        <div class="release-info-track-sub">${escapeHTML(trackArtist)}</div>
                    </div>
                </div>
                ${audioUrl ? `
                    <div class="rv-audio-block">
                        <audio controls preload="metadata" data-title="${escapeAttr(trackArtist)} — ${escapeAttr(trackTitle)}" src="${escapeAttr(audioUrl)}"></audio>
                        <div class="rv-audio-actions">
                            <button type="button" class="btn-outline rv-dl-btn" onclick="downloadTrackFile('${safeId}', ${idx})">${dlIconSvg}<span>Скачать аудио</span></button>
                        </div>
                    </div>
                ` : `<div class="empty-panel" style="padding:14px;box-shadow:none;margin:10px 0;">Аудиофайл для этого трека не найден.</div>`}
                <div class="rv-track-grid rv-track-grid-3">
                    ${trackDetailRow('Файл', t.filename || '—')}
                    ${trackDetailRow('Длительность', t.duration || '—')}
                    ${trackDetailRow('ISRC', t.isrc || '—')}
                </div>
                <div class="rv-track-grid rv-track-grid-3">
                    ${trackDetailRow('Версия', t.version || '—')}
                    ${trackDetailRow('Тип трека', t.type || '—')}
                    ${trackDetailRow('Язык', t.lang || '—')}
                </div>
                <div class="rv-track-grid rv-track-grid-2">
                    ${trackDetailRow('Автор слов', t.author || '—')}
                    ${trackDetailRow('Композитор', t.comp || '—')}
                </div>
                <div class="rv-track-grid rv-track-grid-2">
                    ${trackDetailRow('Нецензурная лексика', t.explicit || 'Нет')}
                    ${trackDetailRow('Начало предпрослушивания', t.previewStart ? (t.previewStart + ' сек.') : '—')}
                </div>
                <div class="rv-track-grid rv-track-grid-2">
                    ${trackDetailRow('Обычный текст', (t.lyrics || '').trim() ? 'Добавлен' : 'Не добавлен')}
                    ${trackDetailRow('Караоке TTML', ttmlCellHtml, true)}
                </div>
                <div class="rv-track-ai-slot"></div>
                ${(t.lyrics || '').trim() ? `<details class="release-info-details rv-lyrics-details"><summary class="rv-lyrics-summary"><span class="rv-lyrics-summary-left"><svg class="rv-lyrics-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg><span>Показать текст трека</span></span><button type="button" class="rv-copy-lyrics-btn" onclick="event.preventDefault(); event.stopPropagation(); copyTrackLyrics('${safeId}', ${idx}, this)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg><span>Скопировать текст</span></button></summary><pre class="rv-lyrics-pre">${escapeHTML(t.lyrics)}</pre></details>` : ''}
            </div>`;
        }).join('') || '<div class="empty-panel">Трек-лист пока пуст.</div>';

        const moderatorComment = (r.comment || '').trim();
        const labelVal = String(r.label || '').trim() || 'AetherLab';

        document.getElementById('admRelInfo').innerHTML = `
            <div class="rv-form-stack">
                <div class="rv-row-title-artist">
                    ${fieldBox('Название релиза', r.title || 'Без названия')}
                    ${fieldBox('Артист', r.artist || '—')}
                    ${fieldBox('feat.', r.feat || '—')}
                </div>
                <div class="rv-row-2">
                    ${fieldBox('Жанр', r.genre || '—')}
                    ${fieldBox('Год', r.year || '—')}
                </div>
                <div class="rv-row-1">
                    ${fieldBox('Лейбл', labelVal)}
                </div>
                <div class="rv-row-3">
                    ${fieldBox('Дата релиза', formatReleaseDate(r.releaseDate))}
                    ${fieldBox('Оригинальная дата релиза', formatReleaseDate(r.originalReleaseDate))}
                    ${fieldBox('UPC', r.upc || '—')}
                </div>
                <div class="rv-row-comment">
                    <div class="rv-field-label rv-label-center">Комментарий модератору</div>
                    <div class="release-info-comment">${moderatorComment ? escapeHTML(moderatorComment) : 'Комментарий не указан.'}</div>
                </div>
            </div>`;

        const admRelTracksBox = document.getElementById('admRelTracks');
        admRelTracksBox.innerHTML = tracksHtml;
        document.getElementById('adminReleaseModal').classList.remove('hidden');
        if(typeof aetherUpgradeAllAudioPlayers === 'function') setTimeout(() => aetherUpgradeAllAudioPlayers(document.getElementById('adminReleaseModal')), 0);
    }
