// Короткая заставка при загрузке. Карта и справочная работают без фоновой анимации.
(() => {
  const $ = (s,r=document) => r.querySelector(s);
  const $$ = (s,r=document) => [...r.querySelectorAll(s)];
  const buildings=new Map(JSON.parse($('#building-data').textContent).map(b=>[b.key,b]));
  const kinds={
    warehouse:{name:'Склад',text:'Площадь для хранения и отгрузки товаров.'},
    office:{name:'Офис',text:'Рабочее пространство для вашей команды.'},
    production:{name:'Производство',text:'Помещение под оборудование и рабочие процессы.'},
    other:{name:'Помещение',text:'Расскажите о задаче — обсудим подходящий формат.'}
  };
  const views=$$('.view'), nav=$$('.section-nav a'), mapBuildings=$$('.building');
  const select=$('#building-select');
  const mapUI=createMapUI($('#estate-map'),$('.drawing'));
  const panelFit=createPanelFit();
  let selectedKind='other',selectedBuilding=null,currentRoute='',profileKey='17',requestBuilding=null;
  const profiles={
    '16':{title:'Универсальный корпус',functions:'Производство · склад',description:'Помещения для производства и хранения в одном корпусе.',kind:'production'},
    '17':{title:'Гибкая конфигурация',functions:'Склад · производство · офисы',description:'Хранение, производство и команда на одной территории.',kind:'office'},
    '18':{title:'Склад и логистика',functions:'Склад · грузовые операции',description:'Пространство для хранения и работы с поставками.',kind:'warehouse'}
  };
  const aliases={main:'territory',about:'territory',spaces:'rent',contacts:'contact'};
  function readHash(){let raw='';try{raw=decodeURIComponent(location.hash.slice(1));}catch{}return aliases[raw]||raw||'territory';}
  function show(focus=false){

    const route=readHash();let page='territory',selected=null;
    if(route.startsWith('space-')&&profiles[route.slice(6)]){profileKey=route.slice(6);selectedKind=profiles[profileKey].kind;}
    else if(route.startsWith('building-')){selected=buildings.get(route.slice(9));if(selected)page='building';}
    else if(route==='rent'||route.startsWith('rent-')){page='territory';selectedKind=kinds[route.slice(5)]?route.slice(5):selectedKind;profileKey=({warehouse:'18',office:'17',production:'16',other:'17'})[selectedKind];}
    else if(['access','cameras','logistics','documents','residents','contact'].includes(route))page=route;
    if(document.body.classList.contains('map-expanded')&&page!=='building'&&page!=='territory')setExpanded(false);
    document.body.dataset.page=page;
    setBuildingSheet(document.body.classList.contains('map-expanded')&&page==='building');
    selectedBuilding=selected?.key||null;
    views.forEach(v=>v.hidden=v.id!=='view-'+page);
    nav.forEach(a=>{const target=a.hash.slice(1);const active=target===page||target==='territory'&&page==='building'||target==='access'&&['cameras','logistics','documents'].includes(page);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    mapBuildings.forEach(g=>g.setAttribute('aria-pressed',String(g.dataset.building===selectedBuilding)));
    $$('[data-number]').forEach(n=>n.classList.toggle('selected',n.dataset.number===selectedBuilding));
    select.value=selectedBuilding||'';$('.map-index').classList.toggle('has-selection',Boolean(selected));
    $('#map-guide').hidden=Boolean(selectedBuilding);
    mapUI.select(selectedBuilding);$('#clear-building').hidden=!selectedBuilding;
    $('#map-instruction').textContent=selected?selected.label+' выбран':document.body.classList.contains('portrait-map')?'Нажмите на корпус — откроется карточка':'Нажмите на корпус — откроется карточка';
    $('#reference-label').textContent=selected?'ВЫБРАННЫЙ КОРПУС':'НАРТ · СПРАВОЧНАЯ';
    if(selected){$('#building-heading').textContent=selected.label;$('#building-address').textContent='Софийская ул., '+selected.address;$('#building-inquiry').href='mailto:info@nart.ru?subject='+encodeURIComponent('НАРТ — '+selected.label)+'&body='+encodeURIComponent('Здравствуйте! Интересуют помещения по адресу: Софийская улица, '+selected.address+'.\nНужная площадь: \nЗадача: ');}
    const residentSamples={
      '5':{name:'Red Bull Racing',kind:'Гоночная команда',logo:'redbull'},
      '24':{name:'Apple',kind:'Технологии',logo:'apple'}
    };
    const resident=residentSamples[selectedBuilding],residentBox=$('#building-resident');
    residentBox.hidden=!resident;
    $('#building-availability').hidden=Boolean(resident);
    residentBox.replaceChildren();
    if(resident){
      const img=document.createElement('img');img.src='assets/resident-'+resident.logo+'.svg';img.alt='';img.width=48;img.height=48;
      const details=document.createElement('span'),name=document.createElement('strong'),kind=document.createElement('small');
      name.textContent=resident.name;kind.textContent=resident.kind+' · демо-резидент';details.append(name,kind);
      residentBox.append(img,details);
    }
    if(page==='territory'){
      const profile=profiles[profileKey];
      $('#space-image').src='assets/spaces/building-'+profileKey+'.png';$('#space-image').alt='Архитектурный рендер корпуса '+profileKey;
      $('#space-number').textContent=profileKey;$('#space-title').textContent=profile.title;$('#space-functions').textContent=profile.functions;$('#space-description').textContent=profile.description;
      $('#rent-request').textContent='Запросить корпус '+profileKey;
      $$('[data-kind]').forEach(a=>{if(a.dataset.kind===selectedKind)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
      $$('[data-space]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.space===profileKey)));
    }
    mapBuildings.forEach(g=>g.classList.toggle('catalog-selected',page==='territory'&&g.dataset.building===profileKey));
    const buildingProfile=selected&&profiles[selected.key];$('#building-profile').hidden=!buildingProfile;
    if(buildingProfile){$('#building-profile-image').src='assets/spaces/building-'+selected.key+'.png';$('#building-profile-image').alt='Архитектурный рендер корпуса '+selected.key;$('#building-profile-title').textContent=buildingProfile.title;$('#building-profile-functions').textContent=buildingProfile.functions;}
    $('#building-availability').hidden=Boolean(resident||buildingProfile);

    currentRoute=route;
    if(focus){const h=$('#view-'+page+' h2');h.tabIndex=-1;h.focus({preventScroll:true});}
  }
  function setExpanded(expanded){
    document.body.classList.toggle('map-expanded',expanded);
    $('#map-expand').setAttribute('aria-expanded',String(expanded));
    $('#map-expand').textContent=expanded?'Свернуть карту':'Развернуть карту';
    setBuildingSheet(expanded&&Boolean(selectedBuilding));
  }
  function setBuildingSheet(open){
    const sheet=$('#reference');
    document.body.classList.toggle('building-sheet',open);
    sheet.inert=document.body.classList.contains('map-expanded')&&!open;
  }
  $('#sheet-dismiss').addEventListener('click',()=>{setBuildingSheet(false);$('#map-expand').focus({preventScroll:true});});
  $('#map-expand').addEventListener('click',()=>setExpanded(!document.body.classList.contains('map-expanded')));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.body.classList.contains('building-sheet'))setBuildingSheet(false);else setExpanded(false);}});
  function go(route,focus=false){if(readHash()!==route)history.pushState(null,'','#'+encodeURIComponent(route));show(focus);}
  document.addEventListener('click',e=>{
    const space=e.target.closest('[data-space]');if(space){go('space-'+space.dataset.space);return;}
    const building=e.target.closest('[data-building]');if(building){go('building-'+building.dataset.building,true);return;}
    if(e.target.closest('[data-entry]')){go('access');return;}
    const a=e.target.closest('a[href^="#"]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.classList.contains('skip'))return;
    e.preventDefault();go(a.hash.slice(1),true);
    if(a.classList.contains('all-buildings'))mapUI.overview();
  });
  $('#estate-map').addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key))return;const t=e.target.closest('[data-building],[data-entry]');if(!t)return;e.preventDefault();go(t.hasAttribute('data-entry')?'access':'building-'+t.dataset.building,true);});
  select.addEventListener('change',()=>go(select.value?'building-'+select.value:'territory'));
  $('#clear-building').addEventListener('click',()=>{go('territory');mapUI.overview();select.focus({preventScroll:true});});
  $('#focus-building').addEventListener('click',()=>mapUI.focus());
  $('#space-on-map').addEventListener('click',()=>{go('building-'+profileKey,true);mapUI.focus();});
  window.addEventListener('popstate',()=>show());window.addEventListener('hashchange',()=>show());

  function createPanelFit(){
    views.forEach(v=>v.classList.toggle('no-action',!$('.sheet-action',v)));
    // Геометрией управляет только CSS: навигация не запускает замеры вкладок.
    return ()=>{};
  }

  const dialog=$('#request-dialog'),form=$('#request-form');let formStep=0,requestTrigger=null;
  function usableViewport(){const vv=window.visualViewport;dialog.style.setProperty('--usable-height',(vv?.height||innerHeight)+'px');dialog.style.setProperty('--usable-top',(vv?.offsetTop||0)+'px');}
  function setFormStep(step){formStep=step;$$('[data-form-step]',dialog).forEach(s=>s.hidden=+s.dataset.formStep!==step);$('#dialog-back').hidden=step===0;$('#dialog-next').hidden=step!==0;$('#dialog-send').hidden=step!==1;dialog.setAttribute('aria-labelledby',step===0?'dialog-title':$('.dialog-content [data-form-step="1"] h2').id||'dialog-task-title');$('.dialog-content [data-form-step="1"] h2').id='dialog-task-title';}
  document.addEventListener('click',e=>{const t=e.target.closest('[data-request]');if(!t)return;requestTrigger=t;requestBuilding=t.id==='rent-request'?profileKey:null;$('#dialog-kind').textContent=(requestBuilding?'Корпус '+requestBuilding+' · ':'')+kinds[selectedKind].name+' · Софийская, 60';setFormStep(0);usableViewport();dialog.showModal();});
  $('#dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>requestTrigger?.focus({preventScroll:true}));
  $('#dialog-next').addEventListener('click',()=>{if(!$('#area').checkValidity()){$('#area').reportValidity();return;}setFormStep(1);$('#task').focus({preventScroll:true});});
  $('#dialog-back').addEventListener('click',()=>setFormStep(0));
  window.visualViewport?.addEventListener('resize',usableViewport);window.visualViewport?.addEventListener('scroll',usableViewport);window.addEventListener('resize',usableViewport);
  form.addEventListener('submit',e=>{
    e.preventDefault();if(formStep===0){$('#dialog-next').click();return;}
    const area=$('#area').value.trim(),task=$('#task').value.trim();
    const body='Здравствуйте!\nИнтересует: '+kinds[selectedKind].name+'.\n'+(requestBuilding?'Корпус: '+requestBuilding+'.\n':'')+(area?'Площадь: '+area+' м².\n':'')+(task?'Дополнительно: '+task+'\n':'')+'\nПрошу сообщить доступные варианты и условия аренды на Софийской, 60.';
    location.href='mailto:info@nart.ru?subject='+encodeURIComponent('НАРТ — запрос на аренду: '+kinds[selectedKind].name)+'&body='+encodeURIComponent(body);
  });
  function createMapUI(svg, stage) {
    const full = {x:-410,y:-480,w:870,h:540};
    const portrait = window.matchMedia('(max-width:1000px) and (orientation:portrait)');
    const areas = {entry:{x:-185,y:-195},north:{x:65,y:-375},east:{x:235,y:-190},south:{x:40,y:-40}};
    const buttons = $$('[data-map-area]');
    let mode = 'overview', lastArea = 'overview', key = null, view = null;
    let free = null, drag = null, moved = false;
    const pointers=new Map();let pinch=null;
    const size = () => ({w:Math.max(1,stage.clientWidth),h:Math.max(1,stage.clientHeight)});
    function constrain(v) {
      const minX = full.x-45, minY = full.y-45, maxX = full.x+full.w+45, maxY = full.y+full.h+45;
      if (v.w < maxX-minX) v.x = Math.min(maxX-v.w,Math.max(minX,v.x));
      else v.x = (minX+maxX-v.w)/2;
      if (v.h < maxY-minY) v.y = Math.min(maxY-v.h,Math.max(minY,v.y));
      else v.y = (minY+maxY-v.h)/2;
      return v;
    }
    function apply(v) {
      view = v;
      svg.setAttribute('viewBox',[v.x,v.y,v.w,v.h].map(n=>n.toFixed(2)).join(' '));
    }
    function fit(box,ratio) {
      const w = Math.max(box.w,box.h*ratio);
      return {x:box.x+(box.w-w)/2,y:box.y+(box.h-w/ratio)/2,w,h:w/ratio};
    }
    function render() {
      const s=size(), ratio=s.w/s.h;
      document.body.classList.toggle('portrait-map',portrait.matches);
      if (!key) $('#map-instruction').textContent='Нажмите на корпус — откроется карточка';
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapArea===mode)));
      if (!portrait.matches || mode==='overview') { apply(fit(full,ratio)); return; }
      if (mode==='building' && key) {
        const node=mapBuildings.find(g=>g.dataset.building===key);
        if (node) {
          const box=node.getBBox();
          apply(constrain(fit({x:box.x-40,y:box.y-40,w:Math.max(box.width+80,230),h:box.height+80},ratio)));
          return;
        }
      }
      const width=Math.max(430,Math.min(680,s.w*.85));
      const center=areas[mode]||areas[lastArea]||areas.entry;
      const v=mode==='free' && free ? {x:free.x-free.w/2,y:free.y-free.w/ratio/2,w:free.w,h:free.w/ratio} : {x:center.x-width/2,y:center.y-width/ratio/2,w:width,h:width/ratio};
      apply(constrain(v));
    }
    function choose(area) { mode=area; if (areas[area]) lastArea=area; free=null; render(); }
    buttons.forEach(b=>b.addEventListener('click',()=>choose(b.dataset.mapArea)));
    function zoom(factor) {
      if (!portrait.matches || !view) return;
      const width=Math.max(160,Math.min(full.w*1.3,view.w*factor));
      free={x:view.x+view.w/2,y:view.y+view.h/2,w:width};mode='free';render();
    }
    $('#map-zoom-in').addEventListener('click',()=>zoom(.75));
    $('#map-zoom-out').addEventListener('click',()=>zoom(1/.75));
    svg.addEventListener('pointerdown',e=>{
      if(!portrait.matches||e.pointerType!=='touch')return;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pointers.size===2){
        const [a,b]=[...pointers.values()],rect=svg.getBoundingClientRect();
        const mid={x:(a.x+b.x)/2-rect.left,y:(a.y+b.y)/2-rect.top};
        pinch={distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),width:view.w,anchorX:view.x+mid.x/rect.width*view.w,anchorY:view.y+mid.y/rect.height*view.h};
        drag=null;moved=true;
      }
    });
    svg.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId))return;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(!pinch||pointers.size!==2)return;
      const [a,b]=[...pointers.values()],rect=svg.getBoundingClientRect();
      const width=Math.max(160,Math.min(full.w*1.3,pinch.width*pinch.distance/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))));
      const height=width/rect.width*rect.height;
      const next=constrain({x:pinch.anchorX-((a.x+b.x)/2-rect.left)/rect.width*width,y:pinch.anchorY-((a.y+b.y)/2-rect.top)/rect.height*height,w:width,h:height});
      free={x:next.x+next.w/2,y:next.y+next.h/2,w:next.w};mode='free';apply(next);moved=true;
    });
    function endTouch(e){pointers.delete(e.pointerId);if(pinch){pinch=null;drag=null;moved=true;}}
    svg.addEventListener('pointerup',endTouch);svg.addEventListener('pointercancel',endTouch);
    svg.addEventListener('pointerdown',e=>{
      if (!portrait.matches || !e.isPrimary || e.button!==0 || pointers.size>1) return;
      moved=false;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...view},ratio:view.w/size().w};
    });
    svg.addEventListener('pointermove',e=>{
      if (!drag || drag.id!==e.pointerId) return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if (!moved && Math.hypot(dx,dy)<6) return;
      if (!moved) { moved=true;svg.setPointerCapture(e.pointerId);svg.classList.add('is-dragging'); }
      mode='free';
      const next=constrain({...drag.start,x:drag.start.x-dx*drag.ratio,y:drag.start.y-dy*drag.ratio});
      free={x:next.x+next.w/2,y:next.y+next.h/2,w:next.w};
      apply(next);
      buttons.forEach(b=>b.setAttribute('aria-pressed','false'));
    });
    function release(e) {
      if (!drag || drag.id!==e.pointerId) return;
      if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId);
      drag=null;svg.classList.remove('is-dragging');
    }
    svg.addEventListener('pointerup',release);
    svg.addEventListener('pointercancel',e=>{release(e);moved=false;});
    // После перетаскивания не выбираем случайный корпус под пальцем.
    svg.addEventListener('click',e=>{if(moved){moved=false;e.stopImmediatePropagation();e.preventDefault();}},true);
    portrait.addEventListener('change',render);
    let stageWidth=0,stageHeight=0;
    new ResizeObserver(()=>{
      const next=size();
      if(Math.abs(next.w-stageWidth)<1&&Math.abs(next.h-stageHeight)<1)return;
      stageWidth=next.w;stageHeight=next.h;render();
    }).observe(stage);
    render();
    return {
      select(next) { if(!next&&mode==='building')mode='overview';key=next;render(); },
      focus(){if(key&&portrait.matches){mode='building';render();}},
      overview(){choose('overview');}
    };
  }

  function startArrival(){
    const overlay=$('#arrival'),app=$('#app');let ended=false;
    function finish(){if(ended)return;ended=true;overlay.hidden=true;app.inert=false;document.documentElement.classList.remove('intro-pending');document.removeEventListener('keydown',escape);}
    function escape(e){if(e.key==='Escape')finish();}
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
    app.inert=true;overlay.hidden=false;document.documentElement.classList.remove('intro-pending');
    $('#arrival-skip').addEventListener('click',finish);
    overlay.addEventListener('animationend',e=>{if(e.target===overlay&&e.animationName==='arrival-open')finish();});
    document.addEventListener('keydown',escape);setTimeout(finish,1800);
  }
  show();panelFit();startArrival();
})();
