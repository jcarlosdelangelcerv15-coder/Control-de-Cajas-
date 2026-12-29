/* Calendario de relevos: planear hacia adelante qué caja baja, con qué operador y a qué hora llegaría.
   El plan vive en v.plan {ruta, op, sal, op2, sal2} (sal = 'AAAA-MM-DD' o 'AAAA-MM-DDTHH:MM'); no asigna operador ni cambia estatus.
   Lo ya ocurrido (v.ts) manda sobre el plan. Toda hora calculada se muestra con «aprox.» y no se guarda. */
(function(){
const css=`.cal{font-size:15px}.cal button,#calP button{font:inherit;color:inherit;cursor:pointer}

.cal .cxt{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#fff;margin-bottom:10px}.cal .cxt button{border:0;background:none;min-height:46px;font-weight:600}.cal .cxt .on{background:#2456c8;color:#fff}
.cal .cxg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden}.cal .cxg>span{text-align:center;font-size:12px;font-weight:600;color:var(--soft);padding:7px 0}
.cal .cxd{border:0;border-top:1px solid #eef0f4;background:none;min-height:78px;padding:4px 1px 6px;display:flex;flex-direction:column;align-items:center;gap:2px;border-radius:0;min-width:0}.cal .cxd i{font-style:normal;font-weight:600;min-width:26px;height:26px;line-height:26px;border-radius:13px;text-align:center;font-size:14px;white-space:nowrap}.cal .cxd:disabled{cursor:default}.cal .cxd:disabled i{color:#c3c9d3;font-weight:400}.cal .cxd.hy i{background:#e9effb;color:#2456c8}
.cal .cxp{font-size:11px;line-height:16px;font-weight:700;border-radius:4px;background:#2456c8;color:#fff;width:calc(100% - 4px);text-align:center;box-sizing:border-box;overflow:hidden}.cal .cxp.s{background:#fff;color:#2456c8;box-shadow:inset 0 0 0 1px #8fa9e2}.cal .cxk{display:flex;gap:14px;font-size:14px;color:var(--soft);margin:8px 2px 0}.cal .cxk span{display:flex;align-items:center;gap:6px}.cal .cxk .cxp{width:18px;height:12px}
.cal .cxn{display:grid;grid-template-columns:48px 1fr 48px;gap:6px;align-items:center;margin-bottom:12px}.cal .cxn b{text-align:center;font-size:17px;line-height:1.25}.cal .cxn button{min-height:48px;border:1px solid var(--line);background:#fff;border-radius:10px}.cal .cxn button:disabled{opacity:.35}.cal .cxn svg{display:block;margin:auto}
.cal h3{font-size:17px;margin:0 2px 8px}.cal h3 span{color:#2456c8;font-size:14px}.cal section{margin-bottom:18px;min-width:0}.cal .cxk~h3,.cal .cxs~h3{margin-top:20px}.cal .cxv{color:var(--soft);font-size:14px;margin:0 2px 6px}.pc_{color:#a15c00;font-weight:600;font-style:normal}
.cal .cxr{display:grid;grid-template-columns:52px minmax(0,1fr);gap:8px;width:100%;text-align:left;background:#fff;border:1px solid var(--line);border-top-width:0;padding:10px 12px;border-radius:0;align-items:baseline}.cal h3+.cxr{border-top-width:1px;border-radius:12px 12px 0 0}.cal .cxr:last-child{border-radius:0 0 12px 12px}.cal h3+.cxr:last-child{border-radius:12px}.cal .cxr.so{grid-template-columns:1fr;border-width:1px;border-radius:12px;margin-bottom:6px}
.cal .cxr time{font-weight:600;font-size:15.5px}.cal .cxr b{font-size:16.5px}.cal .cxr span{font-size:15.5px}.cal .cxr p{margin:1px 0 0;color:var(--soft);font-size:14.5px;overflow-wrap:anywhere}.cal .cxr.ci{background:#e9effb}.cal .cxr.ci time,.cal .cxr.ci p{color:#2456c8;font-weight:700}
.cal details{margin-top:18px}.cal summary{min-height:44px;display:flex;align-items:center;font-weight:600;cursor:pointer}.cal .cxh{display:grid;grid-template-columns:1fr 96px;gap:8px 12px;align-items:center;font-size:14.5px}.cal .cxh input{font:inherit;font-size:16px;min-height:44px;width:100%;box-sizing:border-box;border:1px solid #c9d0dc;border-radius:10px;padding:4px 10px;background:#fff}
#calP{position:fixed;inset:0;background:rgba(15,25,45,.45);z-index:950;display:flex;align-items:flex-end;justify-content:center;font-size:15px;color:var(--ink)}#calP[hidden]{display:none}
#calP form{background:#fff;width:100%;max-width:520px;max-height:90vh;overflow:auto;overscroll-behavior:contain;border-radius:18px 18px 0 0;padding:0 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box}
#calP header{position:sticky;top:0;background:#fff;color:inherit;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 0 10px;border-bottom:1px solid #eef1f5;box-shadow:none;z-index:2;flex-wrap:nowrap}#calP header b{font-size:20px}#calP header span{display:block;color:var(--soft);font-size:14px}
#calP h4{margin:18px 0 2px;font-size:16px}#calP label{display:block;font-size:14px;font-weight:600;margin-top:10px;color:inherit}#calP select,#calP input{display:block;width:100%;box-sizing:border-box;min-height:46px;margin-top:4px;border:1px solid #c9d0dc;border-radius:10px;padding:6px 10px;background:#fff;color:var(--ink);font:inherit;font-size:16px;font-weight:400}
#calP .d2{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:8px}#calP .rt{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}#calP .rt button{min-height:48px;border:1px solid #c9d0dc;border-radius:10px;background:#fff;font-weight:600}#calP .rt .on{background:#2456c8;border-color:#2456c8;color:#fff}
#calP .ap{background:#f1f4fa;border-radius:10px;padding:9px 11px;margin-top:10px;font-size:14.5px;line-height:1.5}#calP .bt{display:block;width:100%;min-height:48px;border-radius:10px;border:1px solid var(--line);background:#fff;font-weight:600;margin-top:8px;font-size:16px}#calP .bt.p{background:#2456c8;border-color:#2456c8;color:#fff;margin-top:16px}#calP .ce{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #d5dbe5;background:#f4f6fa;font-weight:600}
@media(min-width:1000px){.cal .cxs{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:10px;align-items:start}.cal .cxs .cxr{grid-template-columns:1fr;gap:2px;padding:9px 10px}.cal .cxn,.cal .cxt{max-width:520px;margin-inline:auto}.cal .cxd{min-height:100px}.cal .cxd .cxp{font-size:13px;line-height:20px;max-width:120px}#calP{align-items:center}#calP form{border-radius:16px}}`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
const E=x=>esc(String(x??'')),DL=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],DC=['dom','lun','mar','mié','jue','vie','sáb'],ML=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],PC='<span class="pc_">por confirmar</span>';
const fe=i=>new Date(i+'T12:00'),may=s=>s[0].toUpperCase()+s.slice(1),z=n=>String(n).padStart(2,'0'),lunes=i=>dmas(i,-((fe(i).getDay()+6)%7));
const iso=ms=>{const d=new Date(ms);return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`},hh=ms=>{const d=new Date(ms);return z(d.getHours())+':'+z(d.getMinutes())},cor=ms=>{const d=new Date(ms);return `${DC[d.getDay()]} ${d.getDate()}, ${hh(ms)}`};
const du=ms=>{const m=Math.round(Math.abs(ms)/6e4),h=Math.floor(m/60);return h?h+' h'+(m%60?' '+m%60+' min':''):m+' min'};
const nk=s=>String(s||'').trim().toLowerCase(),FD=/^\d{4}-\d{2}-\d{2}$/,FT=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,mt=s=>FT.test(s||'')?new Date(s).getTime():0,dt=s=>FD.test(String(s||'').slice(0,10))?s.slice(0,10):'';
/* Sinter a Morelos: 7 h 30 min de camino, se planea con 9 h (Carlos, 29-dic). Morelos a Denso: 4 h de manejo + 1 h de colchón = 5 h, dato de Carlos (29-dic); no sumar otro margen. Los demás tramos sin dato quedan por confirmar. */
const BASE={vSM:9,vMPD:5},horas=k=>{const n=relNum(k);return n>0?n*HR:(BASE[k]||0)*HR},kMP=v=>v.cliente==='JAC'?'vMPJ':'vMPD',gest=()=>puede('laredo','gestionar');
let OFF=0,VIS='s';

/* Morelos a Denso (regla de Carlos, 29-dic): no se sale de madrugada; si la hora límite cae entre 22:00 y 06:00,
   se sale a más tardar a las 22:00 de la noche anterior y el operador descansa cerca de la planta hasta la cita. */
const noche=ms=>{const d=new Date(ms),h=d.getHours()+d.getMinutes()/60;if(h<=22&&h>=6)return ms;if(h<6)d.setDate(d.getDate()-1);d.setHours(22,0,0,0);return d.getTime()};
/* JAC (Carlos, 29-dic): viajes esporádicos; cruza y va directo a la cita, sin relevo en Morelos. Las 14 h ya incluyen unas 10 h 30 min de manejo y el sueño del operador. */
/* regreso a Sinter: desde la salida registrada de planta; si no hay, desde la hora de la cita.
   Denso (Carlos, 29-dic): si llegan con anticipación los cargan rápido y salen unos 15 min después de la cita. Aquí «con anticipación» = 2 h o más.
   Si llegan justos o tarde, o en JAC, no hay dato: no se suma nada y se avisa. */
const ant=(v,cita,lle)=>v.cliente!=='JAC'&&!!cita&&!!lle&&cita-lle>=2*HR,minP=()=>relNum('mPl')??15;
const regM=(v,cita,lle)=>{const p=+(v.ts||{})['P:sal']||0;return p?p+trasl(v)*HR:cita?cita+(ant(v,cita,lle)?minP()*6e4:0)+trasl(v)*HR:0};
/* tiempos de una caja, de adelante hacia atrás desde su cita */
function calc(v,P){P=P||v.plan||{};const t=v.ts||{},h=/^\d{1,2}:\d{2}/.test(v.citaH||'')?v.citaH.slice(0,5).padStart(5,'0'):'',fc=dt(v.citaF),cita=fc&&h?new Date(fc+'T'+h).getTime():0,sb=sub(v);
 const tv=(viajeH(v)??trasl(v))*HR,h1=horas('vSM'),h2=horas(kMP(v)),sal=+t['T:sal']||0,mo=+t['T:mor']||0,sm=+t['T:smor']||0,enM=sb==='M',bajo=!!sal||sb==='C'||enM||!!mo,rt=P.ruta||v.ruta||(v.cliente==='JAC'?'directo':'');
 const mor=enM||!!mo||(!(bajo&&sm)&&rt==='morelos')||(!rt&&!!v.opCita&&!!v.operador&&nk(v.opCita)!==nk(v.operador));
 const R={v,fc,h,cita,mor,bajo,enM,rt,salio2:!!sm||(mor&&bajo&&!enM&&!!mo),reg:0,falta:[]};
 R.op1=bajo?v.operador||'':(P.op||v.operador||'');
 if(!mor){R.op2=R.op1=bajo?quienTiene(v)||'':(P.op||v.opCita||v.operador||'');R.lim1=cita?cita-tv:0;R.sal=sal||(bajo?0:mt(P.sal));R.dia=sal?iso(sal):bajo?'':dt(P.sal);R.lle=R.sal?R.sal+tv:0}
 else{R.op2=R.salio2?v.opCita||v.operador||'':(P.op2||v.opCita||'');R.lim2=cita&&h2?(v.cliente==='JAC'?cita-h2:noche(cita-h2)):0;R.lim1=R.lim2&&h1?R.lim2-h1:0;R.sal=sal||(bajo?0:mt(P.sal));R.dia=sal?iso(sal):bajo?'':dt(P.sal);R.lleM=mo||(R.sal&&h1?R.sal+h1:0);
  R.sal2=sm||(R.salio2?0:mt(P.sal2));R.dia2=sm?iso(sm):R.salio2?'':dt(P.sal2);R.lle=R.sal2&&h2?R.sal2+h2:0;R.lleL=R.lim2?R.lim2+h2:0;if(!h1)R.falta.push('Sinter a Morelos');if(!h2)R.falta.push('Morelos a planta')}
 R.reg=regM(v,cita,R.lle||(R.mor?R.lleL:0));R.sinP=!!R.reg&&!(v.ts||{})['P:sal']&&!ant(v,cita,R.lle||(R.mor?R.lleL:0));
 return R}
const impos=()=>DB.viajes.filter(v=>activo(v)&&v.sent==='Impo'&&!v.enPl);
const regresan=()=>DB.viajes.filter(v=>activo(v)&&dt(v.citaF)&&v.citaH&&(v.sent==='Impo'&&v.enPl||v.sent==='Expo'&&!(v.d||{}).sin&&!enSin(v)&&!(v.d||{}).cruzo&&!(v.d||{}).enc&&!(v.d||{}).tcr));
/* tramos de cada operador, para ver cuándo queda disponible y dónde */
function tramos(sin,extra){const L=[];const pon=(op,v,a,b,c,lugar,o,est)=>{if(op&&b)L.push({k:nk(op),op:op.trim(),v,a:a||b,b,c:c||0,lugar,o,est:!!est,sa:!!a})};
 impos().forEach(v=>{if(v.id===sin&&!extra)return;const c=calc(v,v.id===sin?extra:null);if(!c.mor){pon(c.op1,v,c.sal||c.lim1,c.cita,c.reg,'Sinter','Sinter',!c.sal);return}
  if(c.op1&&c.lleM&&!c.enM&&!c.salio2)pon(c.op1,v,c.sal,c.lleM,0,'Morelos','Sinter');else if(c.enM&&c.lleM&&nk(c.op1)!==nk(c.op2))L.push({k:nk(c.op1),op:c.op1,v,a:c.lleM,b:c.lleM,c:0,lugar:'Morelos',ya:1});
  pon(c.op2,v,c.sal2||c.lim2,c.cita,c.reg,'Sinter','Morelos',!c.sal2)});
 regresan().forEach(v=>{const f=regM(v,citaMs(v),+(v.ts||{})['P:lleg']||0),op=quienTiene(v);if(op&&f)L.push({k:nk(op),op,v,a:0,b:Math.min(Date.now(),f),c:f,lugar:'Sinter',reg:1})});
 return L.filter(x=>x.k)}
function dispo(L){const D={},CH=RELC().ch||{},now=Date.now();L.forEach(x=>{const f=x.c||x.b;if(!D[x.k]||D[x.k].f<f)D[x.k]={op:x.op,f,lugar:x.lugar,caja:x.v.caja}});
 Object.entries(CH).forEach(([k,c])=>{if(!c.st&&!c.t&&!c.m)return;const f=c.t?new Date(c.t).getTime():c.st==='sinter'?now:0;if(f&&!(D[k]&&D[k].f>f&&c.st==='sinter'))D[k]={op:c.n||k,f,lugar:c.st==='descansa'?'':'Sinter',caja:''};else if(!D[k])D[k]={op:c.n||k,f:0}});
 DB.viajes.filter(v=>activo(v)&&v.sent==='Expo'&&enSin(v)&&quienTiene(v)).forEach(v=>{const k=nk(quienTiene(v));if(!D[k])D[k]={op:quienTiene(v),f:(v.ts||{})['Expo:sin']||now,lugar:'Sinter',caja:v.caja}});
 (DB.operadores||[]).forEach(o=>{const k=nk(o&&o.nombre);if(k&&!D[k]&&!(typeof chFuera==='function'&&chFuera(o.nombre)))D[k]={op:o.nombre.trim(),f:0}});
 return Object.values(D).sort((a,b)=>(a.f||9e15)-(b.f||9e15)||a.op.localeCompare(b.op))}
const txD=d=>!d.f?'sin viaje registrado':d.f<=Date.now()&&d.lugar==='Morelos'?`dejó la ${d.caja} en Morelos`:d.f<=Date.now()?'disponible'+(d.lugar?' en '+d.lugar:''):`disponible aprox. ${cor(d.f)}`+(d.lugar?' en '+d.lugar:'');

const ubi=v=>{const s=sub(v);return s==='I'?(v.cliente==='JAC'?'En Buckland, por cruzar':'En JAS, por cruzar'):s==='T'?'En Sinter':s==='M'?'En Morelos':s==='C'?'En camino':s==='P'?'En planta':'Expo de regreso'};
const fin=x=>x.c||x.b;
/* movimientos de una caja, desde donde está hasta que el operador regresa: {ms, i: día, op, t, k: 'c' cita, 's' salida} */
function pasos(v,T){const c=calc(v),L=[],h0=hoyD(),pl=v.cliente==='JAC'?'JAC':'Denso',q=(ms,d,op,t,k)=>{const i=ms?iso(ms):d;if(i&&i>=h0)L.push({v,ms:ms||0,i,op,t,k})},ya=(a,b)=>a&&b-a>=HR?`, descansa ${du(b-a)}`:'';
 if(!c.bajo)q(c.sal||(c.dia?0:c.lim1),c.dia,c.op1,c.sal||c.dia?'Sale de Sinter':'Sale de Sinter, a más tardar','s');
 if(c.mor&&!c.salio2){const s2=c.sal2||(c.dia2?0:c.lim2),mis=c.op1&&nk(c.op1)===nk(c.op2);if(!c.enM)q(c.lleM,'',c.op1,'Llega a Morelos'+(mis?ya(c.lleM,s2):''));q(s2,c.dia2,c.op2,c.sal2||c.dia2?'Sale de Morelos':'Sale de Morelos, a más tardar','s')}
 const ll=c.lle||(c.mor?c.lleL:0);if(ll&&c.cita&&Math.abs(ll-c.cita)>=6e4)q(ll,'',c.op2,v.cliente==='JAC'?'Llega a JAC':'Llega cerca de Denso'+ya(ll,c.cita));
 if(c.fc)q(c.cita,c.fc,c.op2,`Cita en ${pl}`,'c');if(c.reg)q(c.reg,'',c.op2,'Regresa a Sinter'+(c.sinP?' (falta sumar el tiempo en planta)':sig(T,c.op2,v,c.reg)));
 return L}
/* descanso en Sinter hasta su siguiente salida, si es dentro de 48 h */
const sig=(T,op,v,ms)=>{const n=op&&T.filter(x=>x.k===nk(op)&&x.v!==v&&!x.ya&&!x.reg&&x.sa&&x.o==='Sinter'&&x.a>=ms&&x.a-ms<48*HR).sort((a,b)=>a.a-b.a)[0];return n?`, descansa ${du(n.a-ms)}`:''};

window.pintaCal=function(){const K=$('#kpi'),hoy=hoyD(),T=tramos(),I=impos(),ed=gest(),M=I.flatMap(v=>pasos(v,T));
 regresan().forEach(v=>{const f=regM(v,citaMs(v),+(v.ts||{})['P:lleg']||0),op=quienTiene(v)||'';if(f&&iso(f)>=hoy)M.push({v,ms:f,i:iso(f),op,t:'Regresa a Sinter'+sig(T,op,v,f)})});
 const ms=VIS==='m',a=dmas(lunes(hoy),(ms?28:7)*OFF),b=dmas(a,ms?34:6),ma=ML[fe(a).getMonth()],mb=ML[fe(b).getMonth()],sc=I.filter(v=>!dt(v.citaF)),fl=x=>`<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="${x}"/></svg>`;
 const fila=p=>`<button class="cxr${p.k==='c'?' ci':''}" data-pv="${E(p.v.id)}"><time>${p.ms?hh(p.ms):'—'}</time><div><b>${E(p.v.caja||'Sin número')}</b> <span>${p.op?E(p.op):'<i class="pc_">Operador por asignar</i>'}</span><p>${E(p.t)}${p.ms?'':', hora por confirmar'}</p></div></button>`;
 let c='';const me=fe(dmas(a,17));if(ms){for(let k=0,i=a;k<35;k++,i=dmas(i,1)){const L=M.filter(p=>p.k&&p.i===i).sort((x,y)=>(x.ms||9e15)-(y.ms||9e15)),n=fe(i).getDate();c+=`<button class="cxd${i===hoy?' hy':''}" data-cd="${i}"${i<hoy?' disabled':''} aria-label="${n} de ${ML[fe(i).getMonth()]}, ${L.length} salidas y citas"><i>${n===1||k===0?n+' '+ML[fe(i).getMonth()].slice(0,3):n}</i>${L.map(p=>`<span class="cxp${p.k==='c'?'':' s'}">${E(p.v.caja||'—')}</span>`).join('')}</button>`}}
 else for(let k=0,i=a;k<7;k++,i=dmas(i,1)){if(i<hoy)continue;const L=M.filter(p=>p.i===i).sort((x,y)=>(x.ms||9e15)-(y.ms||9e15)),d=fe(i);c+=`<section data-dd="${i}"><h3>${may(DL[d.getDay()])} ${d.getDate()}${i===hoy?' <span>Hoy</span>':''}</h3>${L.map(fila).join('')||'<p class="cxv">Sin movimientos</p>'}</section>`}
 const inp=(k,t,ph)=>`<span>${t}</span><input type="number" inputmode="decimal" min="0" step="0.5" data-ch="${k}" aria-label="${t}" value="${RELC()[k]??''}" placeholder="${ph}"${ed?'':' disabled'}>`;
 K.innerHTML=`<div class="cal"><div class="cxt">${[['s','Semana'],['m','Mes']].map(([k,n])=>`<button data-cz="${k}" class="${VIS===k?'on':''}">${n}</button>`).join('')}</div><div class="cxn"><button data-cp="-1" aria-label="Anterior"${OFF?'':' disabled'}>${fl('M11 3 5 9l6 6')}</button><b>${ms?may(ML[me.getMonth()])+' '+me.getFullYear():`Semana del ${fe(a).getDate()}${ma===mb?'':' de '+ma} al ${fe(b).getDate()} de ${mb}`}</b><button data-cp="1" aria-label="Siguiente">${fl('m7 3 6 6-6 6')}</button></div>
 ${ms?`<div class="cxg">${['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(x=>`<span>${x}</span>`).join('')}${c}</div><div class="cxk"><span><i class="cxp"></i>Cita</span><span><i class="cxp s"></i>Salida</span></div>`:`<div class="cxs">${c}</div><p class="cxv">Llegadas y regresos aproximados.</p>`}
 ${sc.length?`<h3>Sin fecha de cita</h3>${sc.map(v=>`<button class="cxr so" data-pv="${E(v.id)}"><div><b>${E(v.caja||'Sin número')}</b> <span>${E(v.cliente)} · ${ubi(v)}</span></div></button>`).join('')}`:''}
 <details><summary>Ajustar tiempos</summary><div class="cxh">${inp('vSM','Sinter a Morelos (horas)',BASE.vSM)}${inp('vMPD','Morelos a Denso (horas)',BASE.vMPD)}${inp('vDenso','Sinter a Denso directo (horas)',trasl({cliente:'Denso'}))}${inp('vJAC','Sinter a JAC directo (horas)',trasl({cliente:'JAC'}))}${I.some(v=>v.cliente==='JAC'&&calc(v).mor)?inp('vMPJ','Morelos a JAC (horas)','por conf.'):''}${inp('mPl','Salida de Denso después de la cita (minutos)',15)}</div></details></div>`;
 const q=(s,f)=>K.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b.dataset));
 q('[data-cz]',x=>{VIS=x.cz;OFF=0;pintaCal()});q('[data-cd]',x=>{VIS='s';OFF=Math.round((fe(x.cd)-fe(lunes(hoy)))/6048e5-.45);pintaCal();const e=K.querySelector(`[data-dd="${x.cd}"]`);if(e)scrollTo(0,Math.max(0,e.getBoundingClientRect().top+scrollY-(document.querySelector('header')?.offsetHeight||0)-12))});q('[data-cp]',x=>{OFF=Math.max(0,OFF+ +x.cp);pintaCal()});q('[data-pv]',x=>planea(x.pv));
 K.querySelectorAll('[data-ch]').forEach(i=>i.onchange=()=>{const n=parseFloat(i.value);RELC()[i.dataset.ch]=(i.dataset.ch==='mPl'?n>=0:n>0)&&n<200?n:'';guardar();pintaCal()})};

/* hoja para planear una caja */
const H=document.createElement('div');H.id='calP';H.hidden=true;document.body.appendChild(H);const cierra=()=>{H.hidden=true;H.innerHTML='';document.body.style.overflow=''};
H.addEventListener('click',e=>{if(e.target===H)cierra()});
function aFicha(v){cierra();const y=scrollY,ir=f=>{F=f;if(f==='act')DONDE='';document.querySelectorAll('#seg button').forEach(b=>b.classList.toggle('on',b.dataset.f===f));pintar()};ir('act');Q='';$('#q').value='';irACaja(v.caja);
 if(document.body.classList.contains('sheet-on'))new MutationObserver((m,o)=>{if(document.body.classList.contains('sheet-on'))return;o.disconnect();if(F!=='act')return;ir('cal');scrollTo(0,y)}).observe(document.body,{attributes:true,attributeFilter:['class']})}
function planea(id){const v=DB.viajes.find(w=>w.id===id);if(!v)return;const c0=calc(v);if(!gest()||v.sent!=='Impo'||v.enPl||(c0.bajo&&(!c0.mor||c0.salio2))){aFicha(v);return}
 const p0=v.plan||{},P={ruta:c0.mor?'morelos':c0.rt,op:c0.op1,sal:p0.sal||'',op2:c0.op2,sal2:p0.sal2||''};
 const D=dispo(tramos(v.id)),ops=s=>`<option value="">Por asignar</option>${D.some(d=>nk(d.op)===nk(s))||!s?'':`<option selected>${E(s)}</option>`}${D.map(d=>`<option value="${E(d.op)}"${nk(d.op)===nk(s)?' selected':''}>${E(d.op)} · ${E(txD(d))}</option>`).join('')}`;
 const fh=(n,t,s)=>`<div class="d2"><label>${t}<input type="date" name="${n}F" value="${dt(s)}"></label><label>Hora<input type="time" name="${n}H" value="${FT.test(s||'')?s.slice(11):''}"></label></div>`;
 const pinta=()=>{const c=calc(v,P),m=P.ruta==='morelos';H.innerHTML=`<form><header><div><b>${E(v.caja||'Sin número')}</b><span>${E(v.cliente)} · ${ubi(v)} · Cita: ${c.cita?cor(c.cita):c.fc?DC[fe(c.fc).getDay()]+' '+fe(c.fc).getDate()+', hora por confirmar':'por confirmar'}</span></div><button type="button" class="ce" data-x="c">Cerrar</button></header>
 ${c.bajo?'':`${v.cliente==='JAC'&&!m?'<h4>Ruta: directo a la cita</h4>':`<h4>Ruta</h4><div class="rt"><button type="button" data-x="directo" class="${P.ruta==='directo'?'on':''}">Directo a planta</button><button type="button" data-x="morelos" class="${m?'on':''}">Parada en Morelos</button></div>`}
 <h4>${m?'Baja la caja a Morelos':'Baja la caja y va a la cita'}</h4><label>Operador<select name="op">${ops(P.op)}</select></label>${fh('sal','Salida de Sinter',P.sal)}<div class="ap" id="ap1"></div>`}
 ${m?`<h4>Va a la cita y regresa</h4><label>Operador<select name="op2">${ops(P.op2)}</select></label>${c.bajo?'':'<button type="button" class="bt" data-x="m">El mismo que la baja</button>'}${fh('sal2','Salida de Morelos',P.sal2)}<div class="ap" id="ap2"></div>`:''}
 <button class="bt p">Guardar plan</button><button type="button" class="bt" data-x="f">Abrir la caja</button>${v.plan?'<button type="button" class="bt" data-x="q">Quitar plan</button>':''}</form>`;res()};
 const lee=()=>{const f=H.querySelector('form');['op','op2'].forEach(n=>{if(f[n])P[n]=f[n].value});['sal','sal2'].forEach(n=>{if(f[n+'F'])P[n]=f[n+'F'].value?f[n+'F'].value+(f[n+'H'].value?'T'+f[n+'H'].value:''):''})};
 const res=()=>{const c=calc(v,P),pon=(i,L)=>{const e=H.querySelector(i);if(!e)return;L=L.filter(Boolean);e.innerHTML=L.map(E).join('<br>');e.hidden=!L.length};const vs=c.lle&&c.cita?(d=>Math.abs(d)<6e4?', a la hora de la cita':`, ${du(d)} ${d<0?'antes':'después'} de la cita`)(c.lle-c.cita):'';
  if(!c.mor)pon('#ap1',[c.lim1&&`Salida límite aprox.: ${cor(c.lim1)}`,c.lle&&`Llegada aprox. a planta: ${cor(c.lle)}${vs}`,c.reg&&`Regreso aprox. a Sinter: ${cor(c.reg)}${c.sinP?', sin contar el tiempo en planta':''}`,]);
  else{pon('#ap1',[c.lim1&&`Salida límite aprox.: ${cor(c.lim1)}`,c.lleM&&`Llegada aprox. a Morelos: ${cor(c.lleM)}`,!horas('vSM')&&'Tiempo de Sinter a Morelos por confirmar',c.sal2&&c.lleM>c.sal2&&'La salida de Morelos quedaría antes de que llegue la caja']);
   pon('#ap2',[c.lim2&&`Salida límite aprox.: ${cor(c.lim2)}`,c.lle&&`Llegada aprox. a planta: ${cor(c.lle)}${vs}`,v.cliente!=='JAC'&&c.sal2&&noche(c.sal2)!==c.sal2&&'Salida en horario de madrugada (después de las 22:00)',!horas(kMP(v))&&`Tiempo de Morelos a ${v.cliente==='JAC'?'JAC':'Denso'} por confirmar`,P.op2&&nk(P.op)===nk(P.op2)&&c.lleM&&c.sal2>=c.lleM&&!c.enM?`Pausa en Morelos: ${du(c.sal2-c.lleM)}`:'',c.reg&&`Regreso aprox. a Sinter: ${cor(c.reg)}${c.sinP?', sin contar el tiempo en planta':''}`])}};
 pinta();H.hidden=false;document.body.style.overflow='hidden';
 H.oninput=H.onchange=()=>{lee();res()};
 H.onsubmit=e=>{e.preventDefault();lee();const w=DB.viajes.find(x=>x.id===id);if(!w){cierra();return}w.plan=P.ruta==='morelos'?{...P}:{ruta:P.ruta,op:P.op,sal:P.sal,op2:'',sal2:''};const c=calc(w);w.hist=w.hist||[];
  w.hist.push({t:ahora(),x:`Plan de relevo: ${c.bajo?'':`${P.op||'operador por asignar'}, sale de Sinter ${c.sal?cor(c.sal):'por confirmar'}`}${c.mor?`${c.bajo?'':'; '}a la cita ${P.op2||'operador por asignar'}, sale de Morelos ${c.sal2?cor(c.sal2):'por confirmar'}`:''}`,ms:Date.now()});guardar();cierra();pintaCal();toast(`${w.caja}: plan guardado`)};
 H.onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x;if(x==='c')cierra();else if(x==='f')aFicha(v);else if(x==='m'){lee();if(!P.op){toast('Elige primero quién la baja');return}P.op2=P.op;const t=H.querySelector('form').scrollTop;pinta();H.querySelector('form').scrollTop=t}else if(x==='q'){const w=DB.viajes.find(y=>y.id===id);if(w){delete w.plan;w.hist=w.hist||[];w.hist.push({t:ahora(),x:'Plan de relevo eliminado',ms:Date.now()});guardar()}cierra();pintaCal();toast(`${v.caja}: plan eliminado`)}else{lee();P.ruta=P.ruta===x?'':x;const t=H.querySelector('form').scrollTop;pinta();H.querySelector('form').scrollTop=t}}}
})();
