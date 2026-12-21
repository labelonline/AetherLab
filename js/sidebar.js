/* AetherLab desktop sidebar collapse controller with smooth auto-collapse on New Release. */
(function(){
    'use strict';
    const STORAGE_KEY='aetherlab_sidebar_collapsed_v1';
    const mq=window.matchMedia('(min-width: 769px)');
    const labels={
        ru:{collapse:'Свернуть боковую панель',expand:'Развернуть боковую панель'},
        en:{collapse:'Collapse sidebar',expand:'Expand sidebar'},
        uk:{collapse:'Згорнути бічну панель',expand:'Розгорнути бічну панель'}
    };
    let autoCollapsedForNewRelease=false;
    let transitionTimer=null;
    let pendingCollapseTimer=null;
    let pendingRaf1=null;
    let pendingRaf2=null;

    function sidebar(){ return document.querySelector('.sidebar'); }
    function currentLang(){
        try{
            const value=localStorage.getItem('aetherlab_language_v1');
            return /^(ru|en|uk)$/.test(value||'') ? value : 'ru';
        }catch(e){ return 'ru'; }
    }
    function storedCollapsed(){
        try{return localStorage.getItem(STORAGE_KEY)==='1';}catch(e){return false;}
    }
    function saveCollapsed(value){
        try{localStorage.setItem(STORAGE_KEY,value?'1':'0');}catch(e){}
    }
    function cancelPendingCollapse(){
        if(pendingCollapseTimer){ clearTimeout(pendingCollapseTimer); pendingCollapseTimer=null; }
        if(pendingRaf1){ cancelAnimationFrame(pendingRaf1); pendingRaf1=null; }
        if(pendingRaf2){ cancelAnimationFrame(pendingRaf2); pendingRaf2=null; }
    }
    function markTransitioning(s){
        if(!s || !mq.matches) return;
        s.classList.add('sidebar-transitioning');
        if(transitionTimer) clearTimeout(transitionTimer);
        transitionTimer=setTimeout(function(){
            s.classList.remove('sidebar-transitioning');
            transitionTimer=null;
        }, 460);
    }
    function updateButton(){
        const s=sidebar();
        const btn=document.getElementById('sidebarCollapseBtn');
        if(!s||!btn)return;
        const collapsed=s.classList.contains('collapsed')&&mq.matches;
        const copy=labels[currentLang()]||labels.ru;
        const text=collapsed?copy.expand:copy.collapse;
        btn.title=text;
        btn.setAttribute('aria-label',text);
        btn.setAttribute('aria-expanded',collapsed?'false':'true');
    }
    function setCollapsed(value,persist=true,animate=false){
        const s=sidebar();
        if(!s)return;
        const shouldCollapse=!!value&&mq.matches;
        const wasCollapsed=s.classList.contains('collapsed');
        if(animate && mq.matches && wasCollapsed!==shouldCollapse){
            markTransitioning(s);
            // Force style recalc before toggling so the width glide always animates visibly
            void s.offsetWidth;
        }
        s.classList.toggle('collapsed',shouldCollapse);
        document.documentElement.classList.toggle('aether-sidebar-collapsed',shouldCollapse);
        if(persist)saveCollapsed(shouldCollapse);
        updateButton();
    }
    function addMenuTitles(){
        const s=sidebar();
        if(!s)return;
        s.querySelectorAll('.menu-btn').forEach(btn=>{
            if(btn.id==='sidebarCollapseBtn')return;
            const label=btn.querySelector('.mil > span:not(.ico)');
            if(label&&label.textContent.trim()){
                const text=label.textContent.trim();
                btn.setAttribute('title',text);
                btn.setAttribute('data-sidebar-label',text);
            }
        });
        const profile=document.querySelector('.profile-card');
        if(profile){
            if(!profile.title)profile.title='Профиль';
            profile.setAttribute('data-sidebar-label','Профиль');
        }
    }

    window.toggleSidebarCollapsed=function(force){
        const s=sidebar();
        if(!s||!mq.matches)return;
        cancelPendingCollapse();
        autoCollapsedForNewRelease=false;
        const next=typeof force==='boolean'?force:!s.classList.contains('collapsed');
        setCollapsed(next,true,true);
    };

    window.syncSidebarForSection=function(section){
        const s=sidebar();
        if(!s||!mq.matches)return;
        cancelPendingCollapse();

        if(section==='newRelease'){
            if(typeof collapseSidebarMenus==='function'){
                try{ collapseSidebarMenus(); }catch(e){}
            }
            if(!s.classList.contains('collapsed')){
                autoCollapsedForNewRelease=true;
                // Wait for the New Release section to paint first so the user sees
                // the sidebar smoothly fold closed right as the section opens.
                pendingRaf1=requestAnimationFrame(function(){
                    pendingRaf1=null;
                    pendingRaf2=requestAnimationFrame(function(){
                        pendingRaf2=null;
                        pendingCollapseTimer=setTimeout(function(){
                            pendingCollapseTimer=null;
                            const sec=typeof currentSection!=='undefined'?currentSection:'';
                            if(sec==='newRelease'||sec==='trackEdit'){
                                setCollapsed(true,false,true);
                            }
                        }, 45);
                    });
                });
            }
            return;
        }

        if(section==='trackEdit'){
            return;
        }

        if(autoCollapsedForNewRelease){
            autoCollapsedForNewRelease=false;
            if(!storedCollapsed() && s.classList.contains('collapsed')){
                setCollapsed(false,false,true);
            }
        }
    };

    // Parent icons need their labels to choose a submenu. When clicked in icon-only
    // mode, expand first and then open the requested group.
    document.addEventListener('click',function(ev){
        const s=sidebar();
        if(!s||!mq.matches||!s.classList.contains('collapsed'))return;
        const parent=ev.target.closest('.nav-parent');
        if(!parent||!s.contains(parent))return;
        ev.preventDefault();
        ev.stopPropagation();
        if(typeof ev.stopImmediatePropagation==='function')ev.stopImmediatePropagation();
        cancelPendingCollapse();
        autoCollapsedForNewRelease=false;
        const menuId=parent.getAttribute('data-nav-toggle');
        setCollapsed(false,true,true);
        if(menuId&&typeof window.toggleNavMenu==='function'){
            setTimeout(()=>window.toggleNavMenu(menuId),60);
        }
    },true);

    function syncViewport(){
        cancelPendingCollapse();
        if(mq.matches){
            const sec=typeof currentSection!=='undefined'?currentSection:'';
            if(sec==='newRelease'||sec==='trackEdit'){
                autoCollapsedForNewRelease=!storedCollapsed();
                setCollapsed(true,false,false);
            } else {
                setCollapsed(storedCollapsed(),false,false);
            }
        } else {
            autoCollapsedForNewRelease=false;
            setCollapsed(false,false,false);
        }
    }
    function init(){
        addMenuTitles();
        syncViewport();
        updateButton();
    }

    if(typeof mq.addEventListener==='function')mq.addEventListener('change',syncViewport);
    else if(typeof mq.addListener==='function')mq.addListener(syncViewport);
    window.addEventListener('storage',function(e){if(e.key===STORAGE_KEY)syncViewport();});
    document.addEventListener('aether-language-changed',updateButton);
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
    else init();
})();
