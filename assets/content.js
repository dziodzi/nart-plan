// Планировка перенесена из nart-site: этажи, лестницы, двери, окна, помещения и все параметры.
(() => {
  const $=s=>document.querySelector(s),data=window.NART||{};
  const all=[...(data.free||[]),...(data.occupied||[])];
  const keys=[...new Set(all.map(r=>String(r.building)))].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true}));
  const dialog=$('#floor-dialog'),buildingSelect=$('#fp-building'),layoutSelect=$('#layout-building'),workspace=$('#fp-workspace'),viewport=$('#fp-viewport'),sheet=$('#fp-sheet');
  let building='25',floor='1',room=null,trigger=null,zoom=100,pan={x:0,y:0},drag=null,dragged=false,mode='drawing';
  const roomControls=new Map();
  function node(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
  keys.forEach(key=>[buildingSelect,layoutSelect].forEach(select=>{const o=node('option','',`Корпус ${key}`);o.value=key;select.append(o);}));layoutSelect.value=building;
  const levels=()=>[...new Set(all.filter(r=>String(r.building)===building).map(r=>String(r.floor)))].sort((a,b)=>Number(a)-Number(b));
  const shortLandscape=()=>matchMedia('(max-height:500px) and (orientation:landscape)').matches;
  function setMode(next){mode=next;workspace.dataset.mode=next;dialog.dataset.mode=next;document.querySelectorAll('[data-fp-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fpMode===next)));}
  document.querySelectorAll('[data-fp-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.fpMode)));
  function paintZoom(){sheet.style.transform=`translate(${pan.x}px,${pan.y}px) scale(${zoom/100})`;$('#fp-percent').textContent=zoom+'%';$('#fp-minus').disabled=zoom<=100;$('#fp-plus').disabled=zoom>=175;}
  function resetZoom(){zoom=100;pan={x:0,y:0};paintZoom();}
  function changeZoom(delta){const previous=zoom;zoom=Math.min(175,Math.max(100,zoom+delta));if(zoom===100)pan={x:0,y:0};else{pan.x=pan.x*zoom/previous;pan.y=pan.y*zoom/previous;}constrainPan();paintZoom();}
  function constrainPan(){const r=viewport.getBoundingClientRect();pan.x=Math.max(-Math.max(0,r.width*(zoom/100-1)),Math.min(0,pan.x));pan.y=Math.max(-Math.max(0,r.height*(zoom/100-1)),Math.min(0,pan.y));}
  $('#fp-minus').addEventListener('click',()=>changeZoom(-25));$('#fp-plus').addEventListener('click',()=>changeZoom(25));$('#fp-reset').addEventListener('click',resetZoom);
  viewport.addEventListener('pointerdown',e=>{if(zoom<=100||!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...pan}};dragged=false;});
  viewport.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!dragged&&Math.hypot(dx,dy)<5)return;dragged=true;viewport.setPointerCapture(e.pointerId);pan={x:drag.start.x+dx,y:drag.start.y+dy};constrainPan();paintZoom();});
  function release(e){if(drag?.id===e.pointerId){if(viewport.hasPointerCapture(e.pointerId))viewport.releasePointerCapture(e.pointerId);drag=null;}}
  viewport.addEventListener('pointerup',release);viewport.addEventListener('pointercancel',release);viewport.addEventListener('click',e=>{if(dragged){e.stopImmediatePropagation();e.preventDefault();dragged=false;}},true);
  function selectRoom(next,fromUser=false){
    room=next;
    roomControls.forEach((controls,item)=>controls.forEach(b=>b.setAttribute('aria-pressed',String(item===next))));
    $('#fp-room-title').textContent=next.unit+' · '+next.area+' м²';$('#fp-room-status').textContent=next.type+' · '+(next.resident?'занято в примере':'свободно в примере');
    const specs=$('#fp-specs');specs.replaceChildren();
    for(const [label,value] of [['Площадь',next.area+' м²'],['Мощность',next.power?next.power+' кВт':'Уточняется'],['Высота потолка',next.height?String(next.height).replace('.',',')+' м':'Уточняется'],['Этаж',next.floor],['Отопление',next.heating||'Уточняется'],['Доступ',next.access||'Уточняется'],['Особенности',next.note||'Уточняются']]){
      const row=node('div'),dt=node('dt','',label),dd=node('dd','',value);row.append(dt,dd);specs.append(row);
    }
    $('#fp-enquiry').href='mailto:info@nart.ru?subject='+encodeURIComponent('НАРТ — корпус '+building+', '+next.unit)+'&body='+encodeURIComponent('Здравствуйте! Интересует помещение '+next.unit+' в корпусе '+building+' (пример на схеме: '+next.area+' м², этаж '+next.floor+'). Уточните фактическое наличие, параметры и условия аренды.');
    if(fromUser&&shortLandscape())setMode('details');
  }
  function drawLevel(nextFloor,preferred){
    floor=nextFloor;resetZoom();roomControls.clear();
    document.querySelectorAll('[data-fp-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fpLevel===floor)));
    const list=all.filter(r=>String(r.building)===building&&String(r.floor)===floor),split=Math.ceil(list.length/2),bands=[$('#fp-units-top'),$('#fp-units-bottom')];
    bands.forEach((band,i)=>{const subset=i?list.slice(split):list.slice(0,split);band.replaceChildren();band.classList.toggle('is-empty',!subset.length);band.style.gridTemplateColumns=subset.map(r=>Math.max(1,Math.sqrt(Number(r.area)||0))+'fr').join(' ');});
    const index=$('#fp-room-list');index.replaceChildren();
    list.forEach((item,i)=>{
      const occupied=Boolean(item.resident),shape=node(occupied?'div':'button','fp-unit'+(occupied?' is-occupied':'')+(['Офис','Свободная'].includes(item.type)?' has-window':''));
      shape.append(node('span','fp-unit-id',item.unit),node('small','',occupied?'Занято':item.area+' м²'));
      const fixture=node('span','fp-fixture');fixture.dataset.kind=item.type==='Офис'?'desk':item.type==='Склад'?'rack':'workbench';fixture.setAttribute('aria-hidden','true');shape.append(fixture);
      if(!occupied){shape.type='button';shape.setAttribute('aria-label',`${item.unit}, ${item.type}, ${item.area} м²`);}else shape.setAttribute('aria-label',item.unit+', занято в примере');
      const row=node(occupied?'div':'button','fp-room-row'+(occupied?' is-occupied':''));row.append(node('strong','',item.unit),node('span','',item.area+' м²'+(occupied?' · Занято':'')));
      if(!occupied){row.type='button';roomControls.set(item,[shape,row]);[shape,row].forEach(b=>{b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>selectRoom(item,true));});}
      bands[i<split?0:1].append(shape);index.append(row);
    });
    $('#fp-entry').hidden=floor!=='1';
    const stairLinks=$('#fp-stair-links');stairLinks.replaceChildren();const sorted=levels(),at=sorted.indexOf(floor);
    [sorted[at-1],sorted[at+1]].filter(Boolean).forEach(target=>{const b=node('button','',`На ${target} этаж`);b.type='button';b.addEventListener('click',()=>{drawLevel(target);$('#fp-levels [data-fp-level="'+target+'"]').focus({preventScroll:true});});stairLinks.append(b);});
    const initial=roomControls.has(preferred)?preferred:list.find(r=>!r.resident)||list[0];if(initial)selectRoom(initial);
  }
  function chooseBuilding(key,preferred){
    building=key;buildingSelect.value=key;$('#fp-title').textContent='Корпус '+building+' · планировка';const list=$('#fp-levels');list.replaceChildren();
    levels().forEach(level=>{const b=node('button','',level+' этаж');b.type='button';b.dataset.fpLevel=level;b.addEventListener('click',()=>drawLevel(level));list.append(b);});
    drawLevel(preferred?String(preferred.floor):levels()[0],preferred);setMode('drawing');
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-open-floor]');if(!b)return;trigger=b;chooseBuilding(b.dataset.floorBuilding||layoutSelect.value||'25');dialog.showModal();resetZoom();});
  buildingSelect.addEventListener('change',()=>chooseBuilding(buildingSelect.value));$('#fp-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>trigger?.focus({preventScroll:true}));
  new ResizeObserver(()=>{constrainPan();paintZoom();}).observe(viewport);
  window.addEventListener('resize',()=>{if(mode==='details'&&!shortLandscape())setMode('drawing');});
})();
