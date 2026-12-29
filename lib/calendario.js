/* Calendario de citas: días con cita y tiempos de traslado de cada caja (salida de Sinter → llegada a planta).
   Solo consulta: no escribe datos ni cambia estatus. Lee DB.viajes y las horas ya registradas en v.ts. */
(function(){
const css=`.cal{font-size:15px}.cal button{font:inherit;color:inherit;cursor:pointer}
.cal .cxh{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0 10px}.cal h2{font-size:18px;margin:0}
.cal .cxs{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#fff}.cal .cxs button{border:0;background:none;min-height:44px;padding:0 18px;font-weight:600}.cal .cxs .on{background:#2456c8;color:#fff}
.cal .cxn{display:grid;grid-template-columns:48px 1fr 48px auto;gap:6px;align-items:center;margin-bottom:8px}.cal .cxn b{text-align:center;font-size:16px}.cal .cxn button{min-height:44px;border:1px solid var(--line);background:#fff;border-radius:10px;font-weight:600;padding:0 12px}.cal .cxn button svg{display:block;margin:auto}
.cal .cxg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.cal .cxg>span{text-align:center;font-size:12px;font-weight:600;color:var(--soft);padding:7px 0}
.cal .cxd{border:0;border-top:1px solid #eef0f4;background:none;min-height:66px;padding:5px 2px;display:flex;flex-direction:column;align-items:center;gap:2px;border-radius:0;min-width:0}
.cal .cxd i{font-style:normal;font-weight:600;width:26px;height:26px;line-height:26px;border-radius:50%;text-align:center}.cal .cxd.fu i{color:#b3bac6;font-weight:400}.cal .cxd.hy i{box-shadow:inset 0 0 0 2px #2456c8;color:#2456c8}
.cal .cxd.on{background:#e9effb}.cal .cxd.on i{background:#2456c8;color:#fff}.cal .cxd small{font-size:11px;line-height:1.3;font-weight:600;color:#1b2433;white-space:nowrap}.cal .cxd.pa small{color:var(--soft);font-weight:500}
.cal h3{font-size:16px;margin:18px 2px 8px;display:flex;justify-content:space-between;gap:8px;align-items:baseline}.cal h3 span{font-size:13.5px;font-weight:500;color:var(--soft);white-space:nowrap}
.cal .cxv{color:var(--soft);font-size:14px;margin:0 2px 6px}
.cal .cxc{display:block;width:100%;text-align:left;background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:8px}
.cal .cxt{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.cal .cxt time{font-size:18px;font-weight:700}.cal .cxt b{font-size:16px}.cal .cxt span{color:var(--soft);font-size:14px}
.cal .cxe{font-size:14px;color:#3b4556;margin-top:2px;overflow-wrap:anywhere}
.cal .cxl{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:2px 10px;align-items:center;margin-top:10px;font-size:13px}.cal .cxl em{font-style:normal;color:var(--soft)}.cal .cxl strong{font-size:14px}.cal .cxl .r{text-align:right}.cal .cxl .pc{color:#6d7587;font-weight:500}
.cal .cxl .ln{grid-row:1/3;grid-column:2;text-align:center;font-size:13px;font-weight:700;color:#2456c8;padding-bottom:6px;border-bottom:3px solid #2456c8;align-self:center;margin-bottom:10px;line-height:1.25}.cal .cxl .ln.es{border-bottom-style:dashed;border-color:#a9b8d8;color:#4f5b73;font-weight:600}
.cal .cxx{font-size:13.5px;color:#3b4556;margin-top:8px;padding-top:8px;border-top:1px solid #eef0f4}
@media(min-width:900px){.cal .cxw{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px;align-items:start}.cal .cxw h3{margin-top:0}.cal .cxd{min-height:84px}.cal .cxd small{font-size:12.5px}}`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
const E=x=>esc(String(x??'')),DL=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],DC=['dom','lun','mar','mié','jue','vie','sáb'],ML=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const fe=i=>new Date(i+'T12:00'),may=s=>s[0].toUpperCase()+s.slice(1),z=n=>String(n).padStart(2,'0'),lunes=i=>dmas(i,-((fe(i).getDay()+6)%7));
const hm=ms=>{const d=new Date(ms);return `${DC[d.getDay()]} ${d.getDate()} · ${z(d.getHours())}:${z(d.getMinutes())}`};
/* duración en horas y minutos, siempre positiva */
const du=ms=>{const m=Math.round(Math.abs(ms)/6e4),h=Math.floor(m/60);return h?h+' h'+(m%60?' '+m%60+' min':''):m+' min'};
const FO=/^\d{4}-\d{2}-\d{2}$/,conCita=v=>FO.test(v.citaF||'')&&!isNaN(fe(v.citaF));
const hora=v=>/^\d{1,2}:\d{2}/.test(v.citaH||'')?v.citaH.slice(0,5).padStart(5,'0'):'';
let DIA='',VIS='m',VUE=0;
const ir=f=>{F=f;if(f==='act')DONDE='';document.querySelectorAll('#seg button').forEach(b=>b.classList.toggle('on',b.dataset.f===f));pintar()};

/* tiempos de una caja: lo registrado va en línea continua, lo estimado en línea punteada y con la palabra «estimado» */
function tiempos(v){const t=v.ts||{},sal=+t['T:sal']||0,lle=+t['P:lleg']||0,mo=+t['T:mor']||0,sm=+t['T:smor']||0,h=hora(v),cita=h?new Date(v.citaF+'T'+h).getTime():0,now=Date.now();
 const ya=lle||v.sent==='Expo'||v.enPl||!activo(v),mor=mo||v.ruta==='morelos',est=(viajeH(v)??trasl(v))*HR,pc='<strong class="pc">por confirmar</strong>',sr='<strong class="pc">sin registro</strong>';
 let a='Salida de Sinter',A=sal?`<strong>${hm(sal)}</strong>`:ya?sr:pc,b='Llegada a planta',B=lle?`<strong>${hm(lle)}</strong>`:ya?sr:pc,L='',es=true;const X=[];
 if(sal&&lle){if(lle>=sal){L=du(lle-sal);es=false}else X.push('La llegada registrada es anterior a la salida')}
 else if(sal&&!ya){L=(mo&&!sm?'En Morelos':'En camino')+'<br>'+du(now-sal);if(!mor){b='Llegada estimada';B=`<strong>${hm(sal+est)}</strong>`;if(cita){const d=sal+est-cita;X.push(`Traslado estimado de ${du(est)} · llegada ${Math.abs(d)<6e4?'a la hora de la cita':du(d)+(d<0?' antes de la cita':' después de la cita')}`)}}else X.push('Con parada en Morelos: sin llegada estimada')}
 else if(!sal&&!ya){L='Estimado<br>'+du(est);if(cita&&!mor){a='Salida límite estimada';A=`<strong>${hm(cita-est)}</strong>`;b='Cita en planta';B=`<strong>${hm(cita)}</strong>`}else if(mor)X.push('El traslado estimado no incluye la parada en Morelos')}
 if(lle&&cita){const d=lle-cita;X.push(Math.abs(d)<6e4?'Llegó a la hora de la cita':`Llegó ${du(d)} ${d<0?'antes':'después'} de la cita`)}
 if(mo&&sm&&sm>=mo){X.push(`Parada en Morelos: ${du(sm-mo)}`);if(sal&&lle&&lle-sal>sm-mo)X.push(`En carretera: ${du(lle-sal-(sm-mo))}`)}else if(mo&&!sm&&!ya)X.push(`En Morelos desde ${hm(mo)}`);
 if(!h)X.unshift('Hora de la cita por confirmar');else if(!ya&&cita<now)X.push('La hora de la cita ya pasó · llegada sin registro');
 return {a,A,b,B,L,es,X}}
function tarjeta(v){const T=tiempos(v),op=v.opCita||v.operador,ac=activo(v);
 return `<button class="cxc" data-cv="${E(v.id)}"><div class="cxt"><time>${hora(v)||'Sin hora'}</time><b>${E(v.caja||'Sin número')}</b><span>${E(v.cliente)}${v.sent?' · '+E(v.sent):''}</span></div>
 <div class="cxe">${ac?E(estado(v)[1]):'Viaje cerrado'}</div><div class="cxe">Operador a cita: ${op?E(op):'por confirmar'}</div>
 <div class="cxl"><em>${T.a}</em><div class="ln${T.es?' es':''}">${T.L||'Sin tiempo'}</div><em class="r">${T.b}</em><span>${T.A}</span><span class="r" style="grid-column:3">${T.B}</span></div>
 ${T.X.length?`<div class="cxx">${T.X.map(E).join('<br>')}</div>`:''}</button>`}

window.pintaCal=function(){const K=$('#kpi'),hoy=hoyD();if(!DIA)DIA=hoy;
 const V=DB.viajes.filter(v=>conCita(v)&&v.estatus!=='Cancelada'),M={};V.forEach(v=>(M[v.citaF]=M[v.citaF]||[]).push(v));
 Object.values(M).forEach(L=>L.sort((a,b)=>(hora(a)||'99').localeCompare(hora(b)||'99')||String(a.caja).localeCompare(String(b.caja))));
 const de=i=>M[i]||[],n=k=>k===1?'1 cita':k+' citas',d=fe(DIA);
 const dia=i=>`<h3>${may(DL[fe(i).getDay()])} ${fe(i).getDate()} de ${ML[fe(i).getMonth()]}${i===hoy?' (hoy)':''}<span>${de(i).length?n(de(i).length):''}</span></h3>${de(i).map(tarjeta).join('')||'<p class="cxv">Sin citas.</p>'}`;
 const l0=lunes(DIA),l6=dmas(l0,6),tit=VIS==='m'?may(ML[d.getMonth()])+' '+d.getFullYear():`${fe(l0).getDate()}${fe(l0).getMonth()!==fe(l6).getMonth()?' '+ML[fe(l0).getMonth()].slice(0,3):''} al ${fe(l6).getDate()} ${ML[fe(l6).getMonth()].slice(0,3)} ${fe(l6).getFullYear()}`;
 let c='';
 if(VIS==='m'){const p=DIA.slice(0,8)+'01';let i=lunes(p);const fin=dmas(lunes(`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(new Date(d.getFullYear(),d.getMonth()+1,0).getDate())}`),6);
  c=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(x=>`<span>${x}</span>`).join('');
  for(;i<=fin;i=dmas(i,1)){const L=de(i),G={};L.forEach(v=>{const k=v.cliente||'Sin cliente';G[k]=(G[k]||0)+1});
   c+=`<button class="cxd${i.slice(0,7)!==DIA.slice(0,7)?' fu':''}${i===hoy?' hy':''}${i===DIA?' on':''}${i<hoy?' pa':''}" data-cd="${i}" aria-label="${fe(i).getDate()} de ${ML[fe(i).getMonth()]}, ${n(L.length)}"><i>${fe(i).getDate()}</i>${Object.keys(G).sort().map(k=>`<small>${E(k)} ${G[k]}</small>`).join('')}</button>`}
  c=`<div class="cxw"><div class="cxg">${c}</div><div>${dia(DIA)}</div></div>`}
 else for(let k=0;k<7;k++)c+=dia(dmas(l0,k));
 const sin=DB.viajes.filter(v=>activo(v)&&v.sent==='Impo'&&!v.enPl&&!conCita(v));
 const fl=x=>`<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="${x}"/></svg>`;
 K.innerHTML=`<div class="cal"><div class="cxh"><h2>Calendario de citas</h2><div class="cxs"><button data-cz="m" class="${VIS==='m'?'on':''}">Mes</button><button data-cz="s" class="${VIS==='s'?'on':''}">Semana</button></div></div>
 <div class="cxn"><button data-cp="-1" aria-label="Anterior">${fl('M11 3 5 9l6 6')}</button><b>${tit}</b><button data-cp="1" aria-label="Siguiente">${fl('m7 3 6 6-6 6')}</button><button data-cp="0">Hoy</button></div>${c}
 ${sin.length?`<h3>Cita por confirmar<span>${sin.length===1?'1 caja':sin.length+' cajas'}</span></h3>${sin.map(v=>`<button class="cxc" data-cv="${E(v.id)}"><div class="cxt"><b>${E(v.caja||'Sin número')}</b><span>${E(v.cliente)}</span></div><div class="cxe">${E(estado(v)[1])}</div></button>`).join('')}`:''}</div>`;
 K.onclick=null;const q=(s,f)=>K.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b.dataset));
 q('[data-cd]',x=>{DIA=x.cd;pintaCal();const h=K.querySelector('.cxw h3');if(h&&innerWidth<900&&h.getBoundingClientRect().top>innerHeight*.7)h.scrollIntoView({block:'center',behavior:'smooth'})});
 q('[data-cz]',x=>{VIS=x.cz;pintaCal()});
 q('[data-cp]',x=>{const s=+x.cp;if(!s)DIA=hoy;else if(VIS==='s')DIA=dmas(DIA,7*s);else{const y=new Date(d.getFullYear(),d.getMonth()+s,1,12),i=`${y.getFullYear()}-${z(y.getMonth()+1)}-01`;DIA=i.slice(0,7)===hoy.slice(0,7)?hoy:i}pintaCal()});
 q('[data-cv]',x=>{const v=DB.viajes.find(w=>w.id===x.cv),scrollY0=scrollY;if(!v)return;if(activo(v)){ir('act');Q='';$('#q').value='';irACaja(v.caja);if(document.body.classList.contains('sheet-on')){VUE=scrollY0;new MutationObserver((m,o)=>{if(document.body.classList.contains('sheet-on'))return;o.disconnect();if(F!=='act')return;ir('cal');scrollTo(0,VUE)}).observe(document.body,{attributes:true,attributeFilter:['class']})}return}
  Q=String(v.caja||'');$('#q').value=Q;ir('all');scrollTo(0,0)})};
})();
