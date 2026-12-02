// Содержание из nart-site. Помещения и схема этажа демонстрационные.
(() => {
  const $=s=>document.querySelector(s),data=window.NART||{};
  const rooms=[...(data.free||[]).map(r=>({...r,occupied:false})),...(data.occupied||[]).map(r=>({...r,occupied:true}))];
  const buildingKeys=[...new Set(rooms.map(r=>String(r.building)))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  const dialog=$('#floor-dialog'),buildingSelect=$('#floor-building'),levelSelect=$('#floor-level'),layoutSelect=$('#layout-building'),svg=$('#floor-map');
  let selectedBuilding='25',selectedRoom=null,trigger=null,view={x:0,y:0,w:720,h:380},drag=null,dragged=false;
  function applyView(){svg.setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));}
  function zoom(factor){const w=Math.max(180,Math.min(720,view.w*factor)),h=w*380/720;let x=view.x+view.w/2,y=view.y+view.h/2;if(selectedRoom){const node=svg.querySelector('[data-room="'+roomKey(selectedRoom)+'"]');if(node){const b=node.getBBox();x=b.x+b.width/2;y=b.y+b.height/2;}}view={x:Math.max(0,Math.min(720-w,x-w/2)),y:Math.max(0,Math.min(380-h,y-h/2)),w,h};applyView();}
  $('#floor-plus').addEventListener('click',()=>zoom(.65));$('#floor-minus').addEventListener('click',()=>zoom(1/.65));$('#floor-fit').addEventListener('click',()=>{view={x:0,y:0,w:720,h:380};applyView();});
  svg.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;dragged=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...view}};});
  svg.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||view.w===720)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!dragged&&Math.hypot(dx,dy)<5)return;dragged=true;svg.setPointerCapture(e.pointerId);const r=svg.getBoundingClientRect(),scale=Math.max(view.w/r.width,view.h/r.height);view={...drag.start,x:Math.max(0,Math.min(720-view.w,drag.start.x-dx*scale)),y:Math.max(0,Math.min(380-view.h,drag.start.y-dy*scale))};applyView();});
  function release(e){if(drag?.id===e.pointerId){if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);drag=null;}}svg.addEventListener('pointerup',release);svg.addEventListener('pointercancel',release);svg.addEventListener('click',e=>{if(dragged){e.stopImmediatePropagation();e.preventDefault();dragged=false;}},true);
  const ns='http://www.w3.org/2000/svg';
  function element(tag,attrs={},text){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(text!==undefined)e.textContent=text;return e;}
  for(const key of buildingKeys){for(const select of [buildingSelect,layoutSelect]){const o=document.createElement('option');o.value=key;o.textContent='Корпус '+key;select.append(o);}}
  layoutSelect.value=selectedBuilding;
  function roomKey(r){return r.unit+'-'+r.floor;}
  function details(room){
    selectedRoom=room;$('#floor-room-title').textContent=room.unit+' · '+room.area+' м²';$('#floor-room-type').textContent=room.type+' · '+(room.occupied?'Занято в примере':'Свободно в примере');
    const facts=$('#floor-room-facts');facts.replaceChildren();
    for(const [label,value] of [['Этаж',room.floor],['Высота',room.height?room.height+' м':'Уточняется'],['Мощность',room.power?room.power+' кВт':'Уточняется'],['Отопление',room.heating||'Уточняется']]){const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;row.append(dt,dd);facts.append(row);}
    $('#floor-enquiry').href='mailto:info@nart.ru?subject='+encodeURIComponent('НАРТ — корпус '+selectedBuilding+', '+room.unit)+'&body='+encodeURIComponent('Здравствуйте! Интересует помещение '+room.unit+' в корпусе '+selectedBuilding+' (в демонстрационной схеме '+room.area+' м²). Подскажите фактическое наличие, планировку и условия аренды.');
    svg.querySelectorAll('[data-room]').forEach(g=>g.setAttribute('aria-pressed',String(g.dataset.room===roomKey(room))));
  }
  function draw(){
    view={x:0,y:0,w:720,h:380};applyView();
    const list=rooms.filter(r=>String(r.building)===selectedBuilding&&String(r.floor)===levelSelect.value);
    svg.replaceChildren(element('title',{id:'floor-map-title'},'Демонстрационная планировка корпуса '+selectedBuilding+', этаж '+levelSelect.value));
    svg.append(element('rect',{x:20,y:20,width:680,height:340,fill:'#eceee3',stroke:'#9ba58c','stroke-width':2}),element('rect',{x:35,y:166,width:650,height:48,fill:'#f6f5ee'}),element('text',{x:360,y:194,'text-anchor':'middle',class:'floor-corridor'},'ОБЩИЙ ПРОХОД'));
    const groups=[list.filter((_,i)=>i%2===0),list.filter((_,i)=>i%2===1)];
    groups.forEach((row,index)=>{
      if(!row.length)return;const total=row.reduce((n,r)=>n+Number(r.area),0),gap=8,min=64,available=634-gap*(row.length-1)-min*row.length;let x=43;
      row.forEach(room=>{const width=min+Math.max(0,available)*room.area/total,y=index?225:38;
        const g=element('g',{class:'floor-room'+(room.occupied?' is-occupied':''),role:'button',tabindex:'0','aria-label':room.unit+', '+room.type+', '+room.area+' м², '+(room.occupied?'занято в примере':'свободно в примере'),'aria-pressed':'false','data-room':roomKey(room)});
        g.append(element('rect',{x,y,width,height:116,rx:0}),element('text',{x:x+width/2,y:y+48,'text-anchor':'middle',class:'floor-unit'},room.unit),element('text',{x:x+width/2,y:y+73,'text-anchor':'middle',class:'floor-area'},room.area+' м²'));
        g.addEventListener('click',()=>details(room));g.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();details(room);}});svg.append(g);x+=width+gap;
      });
    });
    if(list.length)details(list[0]);
  }
  function levels(){
    const previous=levelSelect.value;levelSelect.replaceChildren();
    [...new Set(rooms.filter(r=>String(r.building)===selectedBuilding).map(r=>String(r.floor)))].sort((a,b)=>Number(a)-Number(b)).forEach(f=>{const o=document.createElement('option');o.value=f;o.textContent=f+' этаж';levelSelect.append(o);});
    if([...levelSelect.options].some(o=>o.value===previous))levelSelect.value=previous;draw();
  }
  document.addEventListener('click',e=>{const button=e.target.closest('[data-open-floor]');if(!button)return;trigger=button;selectedBuilding=button.dataset.floorBuilding||layoutSelect.value||'25';buildingSelect.value=selectedBuilding;$('#floor-title').textContent='Корпус '+selectedBuilding+' · планировка';levels();dialog.showModal();});
  buildingSelect.addEventListener('change',()=>{selectedBuilding=buildingSelect.value;$('#floor-title').textContent='Корпус '+selectedBuilding+' · планировка';levels();});
  levelSelect.addEventListener('change',draw);
  $('#floor-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>trigger?.focus({preventScroll:true}));
})();
