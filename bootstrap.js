(async function(){
    'use strict';
    const root=document.getElementById('aether-root');
    const viewNames=['overview','catalog','releaseHub','releaseCalendar','activityLog','userChat','news','guide','karaoke','promoLinks','financialReports','cabinetRole','artists','adminChats','newRelease','trackEdit','adminContent','questionnaires','adminUsers','adminReleases'];
    const BASE_PATH = location.hostname === 'labelonline.github.io' ? '/AetherLab/' : '/';
    function withBase(path){ return /^https?:\/\//i.test(path) || path.startsWith('/') ? path : BASE_PATH + path; }
    async function get(path){ const full=withBase(path); const r=await fetch(full+(full.includes('?')?'&':'?')+'v=20261221-player2',{cache:'no-store'}); if(!r.ok)throw new Error(`${path}: HTTP ${r.status}`); return r.text(); }
    const LIVE_BUST = '20261221-player2-' + Date.now();
    function loadScript(src){ return new Promise((resolve,reject)=>{ const s=document.createElement('script');const full=withBase(src);s.src=full+(full.includes('?')?'&':'?')+'v='+LIVE_BUST;s.onload=resolve;s.onerror=()=>reject(new Error(`Не удалось загрузить ${src}`));document.body.appendChild(s); }); }
    function ensureFreshCss(href){ const clean=withBase(href); const old=Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find(l=>(l.getAttribute('href')||'').split('?')[0].endsWith(href)); const target=clean+'?v=20261221-player2'; if(old){ if(old.getAttribute('href')!==target) old.setAttribute('href',target); } else { const l=document.createElement('link'); l.rel='stylesheet'; l.href=target; document.head.appendChild(l); } }
    ensureFreshCss('css/audio.css'); ensureFreshCss('css/sidebar-v3.css'); ensureFreshCss('css/mobile.css'); ensureFreshCss('css/cabinet-features.css');
    try{
        const [globalHtml,sidebarHtml,footerHtml,...views]=await Promise.all([get('partials/global.html'),get('partials/sidebar.html'),get('partials/seo-footer.html'),...viewNames.map(v=>get(`views/${v}.html`))]);
        const fixRelAssets = (h) => String(h || '').replace(/src="logo\.png"/g, `src="${BASE_PATH}logo.png"`);
        root.innerHTML=fixRelAssets(globalHtml);
        const app=document.createElement('div'); app.id='appView'; app.className='app hidden';
        const content=document.createElement('div'); content.className='content'; content.setAttribute('onclick',"if(typeof closeMobileSidebar==='function') closeMobileSidebar(); else document.querySelector('.sidebar').classList.remove('open');");
        content.innerHTML='<h1 id="pageTitle">Обзор</h1>'+views.join('\n');
        const sideWrap=document.createElement('div'); sideWrap.innerHTML=fixRelAssets(sidebarHtml).trim();
        app.appendChild(sideWrap.firstElementChild); app.appendChild(content); root.appendChild(app); root.insertAdjacentHTML('beforeend',footerHtml);

        const scripts=[
            'js/config.js','js/firebase.js','js/core/ui.js','js/core/data.js','js/core/state.js','js/core/auth.js','js/sidebar.js','js/mobile.js','js/modules/content.js','js/modules/dashboard.js',
            'js/modules/chat-admin.js','js/modules/releases.js','js/modules/moderation.js','js/modules/promo.js','js/modules/date-picker.js','js/modules/karaoke.js','js/modules/audio.js',
            'js/modules/questionnaires.js','js/modules/cabinet-features.js','js/modules/support.js','js/modules/release-management.js','js/router.js','js/modules/ai.js','js/i18n.js','js/modules/finance.js','js/firebase-sync.js'
        ];
        for(const src of scripts) await loadScript(src);

        // The partials are fetched asynchronously, so DOMContentLoaded may already have fired.
        if(window.AetherLabDatePickerInit) try{window.AetherLabDatePickerInit();}catch(e){}
        if(typeof aetherUpgradeAllAudioPlayers==='function') try{aetherUpgradeAllAudioPlayers(document);}catch(e){}
        if(typeof restoreAetherLabSession==='function') try{await restoreAetherLabSession();}catch(e){console.warn(e);}
        document.documentElement.classList.add('aether-ready');
    }catch(err){
        console.error(err);
        if(root) root.innerHTML='<div style="min-height:100vh;display:grid;place-items:center;padding:30px;background:#0b0d12;color:#fff;font-family:Inter,Arial,sans-serif"><div style="max-width:560px"><h1 style="margin-bottom:12px">AetherLab</h1><p style="color:#aab0c0;line-height:1.6">Не удалось загрузить интерфейс. Обновите страницу. Если ошибка повторяется, проверьте, что папки <code>partials</code>, <code>views</code>, <code>css</code> и <code>js</code> загружены на GitHub Pages вместе с index.html.</p></div></div>';
    }
})();
