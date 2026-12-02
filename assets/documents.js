// Локальные оригиналы документов с nart.ru: файлы и страницы не изменены.
(() => {
  const $=s=>document.querySelector(s);
  const files={access:{title:'Пропускной режим',slug:'access-rules',pages:7},operation:{title:'Правила эксплуатации',slug:'operation-rules',pages:7}};
  const dialog=$('#document-reader'),image=$('#document-page-image'),stage=$('#document-stage'),kind=$('#document-kind'),pageSelect=$('#document-page-select');
  let key='access',page=1,zoom=1,pan={x:0,y:0},drag=null,trigger=null;
  function constrain(){const r=stage.getBoundingClientRect(),maxX=Math.max(0,(image.clientWidth*zoom-r.width)/2),maxY=Math.max(0,(image.clientHeight*zoom-r.height)/2);pan.x=Math.max(-maxX,Math.min(maxX,pan.x));pan.y=Math.max(-maxY,Math.min(maxY,pan.y));}
  function paint(){constrain();image.style.transform=`translate(${pan.x}px,${pan.y}px) scale(${zoom})`;$('#document-scale').textContent=Math.round(zoom*100)+'%';$('#document-minus').disabled=zoom<=1;$('#document-plus').disabled=zoom>=3;}
  function reset(){zoom=1;pan={x:0,y:0};paint();}
  function showPage(next){page=Math.min(files[key].pages,Math.max(1,next));pageSelect.value=String(page);image.hidden=false;$('#document-error').hidden=true;image.alt=files[key].title+', страница '+page+' из '+files[key].pages;image.src='assets/documents/'+files[key].slug+'/page-'+page+'.webp';reset();}
  function choose(next){key=next;kind.value=key;$('#document-download').href='assets/documents/'+files[key].slug+'.pdf';$('#document-download').download=files[key].slug+'.pdf';pageSelect.replaceChildren();for(let i=1;i<=files[key].pages;i++){const o=document.createElement('option');o.value=i;o.textContent=i+' из '+files[key].pages;pageSelect.append(o);}showPage(1);}
  document.addEventListener('click',e=>{const link=e.target.closest('[data-document]');if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();trigger=link;choose(link.dataset.document);dialog.showModal();reset();});
  kind.addEventListener('change',()=>choose(kind.value));pageSelect.addEventListener('change',()=>showPage(Number(pageSelect.value)));
  image.addEventListener('load',reset);image.addEventListener('error',()=>{image.hidden=true;$('#document-error').hidden=false;});
  $('#document-plus').addEventListener('click',()=>{zoom=Math.min(3,zoom+.5);paint();});$('#document-minus').addEventListener('click',()=>{zoom=Math.max(1,zoom-.5);paint();});$('#document-fit').addEventListener('click',reset);
  stage.addEventListener('pointerdown',e=>{if(zoom<=1||!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...pan}};stage.setPointerCapture(e.pointerId);});
  stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;pan={x:drag.start.x+e.clientX-drag.x,y:drag.start.y+e.clientY-drag.y};paint();});
  function release(e){if(drag?.id===e.pointerId){if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);drag=null;}}stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);
  document.addEventListener('keydown',e=>{if(!dialog.open||e.target.closest('select,input,textarea'))return;if(e.key==='ArrowRight'){e.preventDefault();showPage(page+1);}if(e.key==='ArrowLeft'){e.preventDefault();showPage(page-1);}});
  $('#document-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>trigger?.focus({preventScroll:true}));
  new ResizeObserver(()=>paint()).observe(stage);
})();
