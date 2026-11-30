/* Map list uses the same business-alarm presentation contract as platform popups. */
(()=>{
const style=document.createElement('style');style.textContent=`
.alarms{display:flex;flex-direction:column;min-height:0;overflow:hidden}
#alarms{display:block!important;overflow-y:auto;min-height:0;flex:1;padding:0 10px}
#alarms .alarm{display:block;height:auto;min-height:min-content;overflow:hidden;flex:none;padding:12px 0;margin:0;border:0;border-bottom:1px solid rgba(139,219,239,.24);border-radius:0;background:transparent}
#alarms .map-alarm-heading{display:flex;gap:8px;align-items:flex-start;margin-bottom:8px}
#alarms h3{margin:0;color:#e4f5ff;font-size:16px;line-height:1.5;font-weight:600;flex:1;min-width:0;overflow-wrap:anywhere}
#alarms .map-alarm-level{flex:none;font-size:12px;line-height:22px;padding:0 6px;border-radius:4px;color:var(--alarm-tone);background:rgba(255,255,255,.07)}
#alarms dl{margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 12px;font-size:12px;line-height:1.5}
#alarms dl div{min-width:0}
#alarms dt{color:#9cb9ca}#alarms dd{margin:0;color:#d7e8f1;overflow-wrap:anywhere}
#alarms dd.map-alarm-band{color:var(--alarm-tone)}
#alarms .alarm-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
#alarms .alarm-actions .button{flex:1 1 auto;justify-content:center;font-size:12px;min-height:30px;padding:4px 7px}
#alarms .alarm-actions .button:disabled{opacity:.55;cursor:not-allowed}
.map-alarm-empty{padding:20px 4px;color:#a9c4d5;text-align:center;font-size:12px}`;document.head.append(style);
let selectedAlarmId=null,currentRows=[],currentSaved=null;
const pointButtons=()=>Array.from(document.querySelectorAll('#scene > button.hotspot')).filter(b=>/^[A-D]-0[1-3] 巡检点$/.test(b.getAttribute('aria-label')||''));
function pointFor(a){
 const monitor=(currentSaved?.monitorRecords||[]).find(m=>m.id===a.monitor);
 const tokens=[a.pointId,a.pointName,a.patrolPointId,a.patrolPointName,a.monitorName,a.id,monitor?.pointId,monitor?.pointName,monitor?.name];
 for(const value of tokens){const match=String(value||'').match(/(?:^|[^A-Z0-9])([A-D]-0[1-3])(?:$|[^0-9])/);if(match)return match[1];}
 // The map's existing A-02 abnormal demonstration is the A-tank pressure alarm.
 if(/PI414007A/i.test(String(a.monitorName||'')+' '+String(monitor?.name||'')))return 'A-02';
 return null;
}
function pressureSeverity(tag,rows,saved){
 const rank={'一级':1,'二级':2,'三级':3};let severity=null;
 for(const alarm of rows){
  if(alarm.alarmState==='RECOVERED'||alarm.state==='已判误报')continue;
  const record=(saved?.monitorRecords||[]).find(m=>m.id===alarm.monitor);
  const names=[alarm.monitorName,alarm.monitorTag,alarm.tag,alarm.id,record?.name,record?.tag,record?.code];
  if(!names.some(name=>String(name||'').toUpperCase()===tag.toUpperCase()))continue;
  const level=AlertRecordRules.level(alarm,record);const next=rank[level];if(next&&(!severity||next<severity))severity=next;
 }
 return severity;
}
function syncPressureColors(){
 document.querySelectorAll('[data-pressure-tag]').forEach(value=>{
  const severity=pressureSeverity(value.dataset.pressureTag,currentRows,currentSaved);
  value.classList.remove('pressure-level-1','pressure-level-2','pressure-level-3');
  if(severity){value.classList.add('pressure-level-'+severity);value.setAttribute('aria-label',value.textContent+'，'+['','一级报警','二级报警','三级报警'][severity]);value.title=['','一级报警','二级报警','三级报警'][severity];}
  else{value.removeAttribute('aria-label');value.removeAttribute('title');}
 });
}
function syncSelection(scroll){
 const active=currentRows.find(a=>String(a.id)===String(selectedAlarmId));const selectedPoint=active?pointFor(active):null;
 document.querySelectorAll('#alarms [data-alarm-id]').forEach(card=>{const selected=card.dataset.alarmId===String(selectedAlarmId);card.classList.toggle('is-map-selected',selected);card.setAttribute('aria-current',String(selected));if(selected&&scroll)card.scrollIntoView({block:'nearest',behavior:'smooth'});});
 pointButtons().forEach(button=>{const id=button.getAttribute('aria-label').split(' ')[0];const abnormal=id==='A-02'||currentRows.some(a=>pointFor(a)===id&&a.alarmState!=='RECOVERED');button.classList.toggle('is-alarm-abnormal',abnormal);button.classList.toggle('is-alarm-selected',id===selectedPoint);button.setAttribute('aria-pressed',String(id===selectedPoint));});
}
function selectAlarm(id,scroll=false){selectedAlarmId=id;syncSelection(scroll);}
// Capture before the map's non-interactive hotspot guard; never open a point dialog.
const scene=document.getElementById('scene');
scene.addEventListener('click',event=>{const button=event.target.closest('button.hotspot');if(!button)return;const id=(button.getAttribute('aria-label')||'').match(/^([A-D]-0[1-3]) 巡检点$/)?.[1];if(!id)return;const linked=currentRows.filter(a=>pointFor(a)===id);if(!linked.length)return;event.preventDefault();event.stopImmediatePropagation();selectAlarm((linked.find(a=>a.alarmState!=='RECOVERED')||linked[0]).id,true);},true);
const linkedStyle=document.createElement('style');linkedStyle.textContent=`
.tank-c-tip-row span.pressure-level-1{color:#ff6274}
.tank-c-tip-row span.pressure-level-2{color:#ffca70}
.tank-c-tip-row span.pressure-level-3{color:#71baff}
#alarms .alarm{cursor:pointer}
#alarms .alarm.is-map-selected{background:rgba(8,121,255,.2);box-shadow:inset 3px 0 #45caff,inset 0 0 0 1px #45caff;border-radius:6px;padding-left:8px;padding-right:8px}
#scene .hotspot.is-alarm-abnormal{background:rgba(239,47,79,.12);border:1px solid rgba(255,86,106,.75);border-radius:10px;cursor:pointer}
#scene .hotspot.is-alarm-selected,#scene .hotspot.is-alarm-selected:hover{outline:2px solid #78e5ff;outline-offset:3px;box-shadow:0 0 14px rgba(69,202,255,.8);background:rgba(8,121,255,.2)}
#scene .hotspot.is-alarm-abnormal.is-alarm-selected{border:2px solid #ff526b;background:rgba(239,47,79,.2)}
`;document.head.append(linkedStyle);
const esc=v=>String(v??'未提供').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function alarmCamerasFor(alarm,saved){
 const monitors=saved?.monitorRecords||[];
 const object=monitors.find(m=>m.id===alarm.monitor);
 const point=(saved?.points||[]).find(p=>p.id===alarm.point);
 const candidates=[alarm.cameraId,alarm.deviceId,alarm.deviceCode,alarm.monitor,...(alarm.auxVideos||[]),...(object?.auxVideos||[]),...(point?.links||[])];
 const cameras=new Map();
 for(const id of candidates.filter(Boolean)){
  const monitor=monitors.find(m=>m.id===id);
  const code=[monitor?.deviceId,monitor?.deviceCode,monitor?.code,id].find(value=>/^(?:CAM|CCTV|OGI)-\d+$/i.test(value||''));
  if(!code)continue;
  const [prefix,number]=code.toUpperCase().split('-');
  const cameraId=(prefix==='CAM'?'CCTV':prefix)+'-'+String(Number(number)).padStart(2,'0');
  if(!cameras.has(cameraId))cameras.set(cameraId,{id:cameraId,name:monitor?.name||cameraId});
 }
 return [...cameras.values()];
}
function render(){
let saved=null;try{saved=JSON.parse(localStorage.getItem('duolun-platform-v1'))}catch{}
const rows=(Array.isArray(saved?.alarms)?saved.alarms:[]).filter(a=>!AlertRecordRules.isHistoricalAlarm(a));
currentRows=rows;currentSaved=saved;syncPressureColors();
if(!rows.some(a=>String(a.id)===String(selectedAlarmId)))selectedAlarmId=(rows.find(a=>pointFor(a)==='A-02'&&a.alarmState!=='RECOVERED')||{}).id??null;
const root=document.getElementById('alarms');
const tasks=saved?.tasks||[];
root.innerHTML=rows.map(a=>{
 const monitor=(saved?.monitorRecords||[]).find(m=>m.id===a.monitor);
 const fields=AlertRecordRules.business(a,saved?.monitorRecords||[],tasks).fields.filter(([label])=>!['报警名称','报警等级'].includes(label));
 const videoCount=alarmCamerasFor(a,saved).length;
 const buttons=[{key:'video',label:'视频联动 '+videoCount+'路',reason:videoCount?'':'未配置关联摄像头'},{key:'detail',label:'核查佐证'}];
 if(AlertRecordRules.hasRobotReviewBinding(a,monitor)){
  const progress=AlertRecordRules.robotReviewProgress(a,tasks);
  const reason=progress.phase==='idle'?AlertRecordRules.alarmActionReason(a,monitor,tasks):'';
  buttons.push({key:'robot',label:progress.label,reason});
 }
 if((saved?.events||[]).some(e=>e.alarmId===a.id))buttons.push({key:'event',label:'隐患处置记录'});
 const tone=a.level==='一级'?'#ff6274':a.level==='二级'?'#ffca70':'#71baff';
 return `<article class="alarm" data-alarm-id="${esc(a.id)}" style="--alarm-tone:${tone}"><div class="map-alarm-heading"><h3>${esc(a.name)}</h3><span class="map-alarm-level" aria-label="报警等级：${esc(a.level)}">${esc(a.level)}</span></div><dl>${fields.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd${label==='报警档位'||label==='报警值'?' class="map-alarm-band"':''}>${esc(value??'—')}</dd></div>`).join('')}</dl><div class="alarm-actions">${buttons.map(button=>`<button type="button" class="button" data-map-action="${button.key}"${button.reason?` disabled title="${esc(button.reason)}"`:''}>${esc(button.label)}</button>`).join('')}</div></article>`;
}).join('')||'<div class="map-alarm-empty">暂无实时报警</div>';
syncSelection(false);
root.onclick=event=>{
 const card=event.target.closest('[data-alarm-id]');
 if(!card)return;
 selectAlarm(card.dataset.alarmId);
 const button=event.target.closest('[data-map-action]');
 if(!button||button.disabled)return;
 if(button.dataset.mapAction==='video'){
  const alarm=currentRows.find(a=>String(a.id)===card.dataset.alarmId);
  const camera=alarm&&alarmCamerasFor(alarm,currentSaved)[0];
  if(camera)showAlarmCameraLinkage(alarm,camera);
  return;
 }
 const query=new URLSearchParams({mapAlarm:card.dataset.alarmId,mapAlarmAction:button.dataset.mapAction});
 location.href='多伦智能巡检平台.html?'+query+'#alarms';
};
}
render();window.addEventListener('storage',e=>{if(e.key==='duolun-platform-v1')render()});window.addEventListener('pageshow',render);
})();
