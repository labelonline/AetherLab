/* AetherLab minimalist global audio player (no -5/+5 or speed controls). */
    function aetherAudioIcon(name){
        if(name === 'play') return '<svg viewBox="0 0 24 24"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" fill="currentColor" stroke="none"/></svg>';
        return '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/></svg>';
    }

    function aetherAudioFormatTime(sec){
        sec = Math.max(0, Number(sec) || 0);
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = Math.floor(sec % 60);
        return h ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${m}:${String(s).padStart(2,'0')}`;
    }

    function aetherMakeCustomAudioPlayer(audio){
        if(!audio || audio.dataset.aetherPlayerBound === '1' || !audio.hasAttribute('controls')) return;
        audio.dataset.aetherPlayerBound = '1';
        audio.classList.add('aether-audio-native-hidden');
        audio.removeAttribute('controls');

        const player = document.createElement('div');
        player.className = 'aether-audio-player global-audio-player minimalist-audio-player';
        const title = audio.getAttribute('data-title') || audio.getAttribute('title') || audio.getAttribute('aria-label') || 'Аудиофайл';
        player.innerHTML = `
            <div class="aether-player-main">
                <button type="button" class="aether-play-btn" title="Воспроизвести" aria-label="Воспроизвести">${aetherAudioIcon('play')}</button>
                <div class="aether-player-time">0:00 / 0:00</div>
                <div class="aether-progress" role="slider" aria-label="Позиция воспроизведения"><div class="aether-progress-fill"></div></div>
            </div>
            <div class="aether-player-bottom">
                <div class="aether-player-meta"></div>
            </div>`;
        const meta = player.querySelector('.aether-player-meta');
        if(meta) meta.textContent = title;
        audio.insertAdjacentElement('afterend', player);

        const playBtn = player.querySelector('.aether-play-btn');
        const timeEl = player.querySelector('.aether-player-time');
        const progress = player.querySelector('.aether-progress');
        const fill = player.querySelector('.aether-progress-fill');

        const update = () => {
            const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
            const cur = audio.currentTime || 0;
            if(playBtn) playBtn.innerHTML = audio.paused ? aetherAudioIcon('play') : aetherAudioIcon('pause');
            player.classList.toggle('is-playing', !audio.paused);
            if(timeEl) timeEl.textContent = `${aetherAudioFormatTime(cur)} / ${aetherAudioFormatTime(dur)}`;
            if(fill) fill.style.width = dur ? Math.min(100, Math.max(0, cur / dur * 100)) + '%' : '0%';
        };

        playBtn && playBtn.addEventListener('click', () => {
            document.querySelectorAll('audio').forEach(a => { if(a !== audio && !a.paused) a.pause(); });
            if(audio.paused) audio.play().catch(() => {}); else audio.pause();
            update();
        });

        const seekAt = (clientX) => {
            if(!progress || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
            const rect = progress.getBoundingClientRect();
            const pct = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
            audio.currentTime = pct * audio.duration;
            update();
        };

        let dragging = false;
        progress && progress.addEventListener('pointerdown', (e) => {
            dragging = true;
            try { progress.setPointerCapture(e.pointerId); } catch(err) {}
            seekAt(e.clientX);
        });
        progress && progress.addEventListener('pointermove', (e) => {
            if(dragging) seekAt(e.clientX);
        });
        const stopDrag = () => { dragging = false; };
        progress && progress.addEventListener('pointerup', stopDrag);
        progress && progress.addEventListener('pointercancel', stopDrag);

        ['loadedmetadata','durationchange','timeupdate','play','pause','ended','seeking','seeked'].forEach(ev => audio.addEventListener(ev, update));
        update();
    }

    function aetherUpgradeAllAudioPlayers(root=document){
        try{
            root.querySelectorAll && root.querySelectorAll('audio[controls]').forEach(aetherMakeCustomAudioPlayer);
        }catch(e){ console.warn('Aether audio player init skipped:', e); }
    }

    document.addEventListener('DOMContentLoaded', () => aetherUpgradeAllAudioPlayers());
    const aetherAudioObserver = new MutationObserver((mutations) => {
        mutations.forEach(m => {
            m.addedNodes && m.addedNodes.forEach(node => {
                if(node.nodeType !== 1) return;
                if(node.matches && node.matches('audio[controls]')) aetherMakeCustomAudioPlayer(node);
                aetherUpgradeAllAudioPlayers(node);
            });
        });
    });
    aetherAudioObserver.observe(document.documentElement, { childList:true, subtree:true });
