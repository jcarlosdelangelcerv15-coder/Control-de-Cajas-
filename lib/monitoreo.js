// ===== Monitoreo (28-dic): Consola por tracto, Bitácora del viaje (reportes al cliente) y Perímetros =====
// GPS sin conectar: lo que viene del GPS sale «por confirmar». Nada cambia estatus por su cuenta.
// Se guarda en su Firebase: DB.conf.mon (protocolos, límites, perímetros, puntos, folio) y v.mon en cada viaje (reportes generados, paradas y motivos).
(function(){
const MOT=[['desc','Descanso del operador','Driver rest break'],['bano','Baño y agua','Restroom and water'],['llan','Revisión de llantas','Tire check'],['rev','Revisión en carretera','Road inspection'],['traf','Tráfico o camino cerrado','Traffic or road closure'],['mec','Falla mecánica','Mechanical issue'],['otro','Otro (va en la nota interna)','']];
const PDEF={parado:{n:'Parado fuera de punto permitido',p:['Ver en el mapa dónde está y si es un punto permitido','Llamar al operador (teléfono: por definir)','Si no contesta en __ min (por definir), llamar al permisionario','Si no hay respuesta, avisar a: por definir','Anotar por qué se paró']},
 senal:{n:'Sin señal del GPS',p:['Ver la última ubicación y la hora de la señal','Llamar al operador (teléfono: por definir)','Si no contesta en __ min (por definir), llamar al permisionario','Si no hay respuesta, avisar a: por definir','Anotar qué pasó con la señal']},
 cita:{n:'Llegaría después de la cita',p:['Ver dónde va y a qué velocidad','Llamar al operador para saber cómo va','Decidir si se avisa al cliente (lo decide Logística Clean)','Anotar qué se hizo']}};
const SIT={sinter:{n:'Patio Sinter',es:'Patio Sinter, Nuevo Laredo',en:'Sinter yard, Nuevo Laredo',c:[-99.505,27.472]},morelos:{n:'Patio Morelos',es:'Patio Morelos, Zac.',en:'Morelos yard, Zac.',c:[-102.62,22.853]},denso:{n:'Planta Denso (Silao)',es:'Planta Denso, Silao',en:'Denso plant, Silao',c:[-101.43,20.944]},jac:{n:'Planta JAC (Querétaro)',es:'Planta JAC, Querétaro',en:'JAC plant, Querétaro',c:[-100.14,20.5]}};
const TAM=[1,3,5,10,15];
const MON=()=>{const c=C();return c.mon||{}};
const MONw=()=>{const c=C();c.mon=c.mon||{};return c.mon};
const protos=()=>{const m=MON();return m.protos||PDEF};
// todas las horas en hora del centro de México, sin importar la zona del teléfono
const TZF=new Intl.DateTimeFormat('en-US',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const mx=t=>{const o={};TZF.formatToParts(new Date(t)).forEach(p=>o[p.type]=p.value);return{y:+o.year,m:+o.month,d:+o.day,h:+o.hour%24,mi:+o.minute}};
const lt=t=>{if(!t)return null;const d=mx(t),p=n=>String(n).padStart(2,'0');return `${d.y}-${p(d.m)}-${p(d.d)}T${p(d.h)}:${p(d.mi)}`};
const hm=t=>t?new Date(t).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'America/Mexico_City'}):'';
const planta=v=>v.cliente==='JAC'?'jac':'denso';
const mor=v=>viaMor(v)||enMor(v)||!!tsOf(v)['T:mor'];
const enPatioMor=v=>v.sent!=='Expo'&&!tsOf(v)['T:smor']&&(enMor(v)||!!tsOf(v)['T:mor']);
// tracto y permisionario son de cada operador: si lo guardado en la caja no cuadra con Flotilla, no se imprime como cierto
function chk(op,tr,pm){const fl=op?trDeOp(op):null,own=tr?trDe(tr):null,bad=[];
 if(tr&&own&&own.operador&&op&&nkO(own.operador)!==nkO(op))bad.push(`En Flotilla, el tracto ${tr} es de ${own.operador}`);
 if(tr&&fl&&String(fl.num)!==String(tr))bad.push(`En Flotilla, ${op} trae el tracto ${fl.num}${fl.permisionario?' de '+fl.permisionario:''}`);
 if(pm&&own&&own.permisionario&&nkO(own.permisionario)!==nkO(pm))bad.push(`En Flotilla, el tracto ${tr} es de ${own.permisionario}`);
 const ok=!bad.length;return{op:op||null,tr:ok?(tr||null):null,pm:ok?(pm||null):null,bad:[...new Set(bad)],fl,trG:tr||'',pmG:pm||''}}
const plTr=n=>{const t=n?trDe(n):null;return t&&t.placas&&t.plOk?t.placas:null};
const pierna=v=>({baja:chk(v.operador,v.unidad,v.permisionario),cita:chk(v.opCita,v.unCita,v.pmCita)});
// quién trae la caja ahora: en Morelos, mientras no salga, la caja está en el patio
function trActual(v){const t=tsOf(v),L=pierna(v);
 if(v.sent==='Expo'){if(v.opExpo&&v.opExpo!==v.opCita)return{op:v.opExpo,tr:null,pm:null};return{op:L.cita.op,tr:L.cita.tr,pm:L.cita.pm}}
 if(enPatioMor(v))return{yard:true,op:null,tr:null,pm:null};
 if(mor(v)&&t['T:smor'])return{op:L.cita.op,tr:L.cita.tr,pm:L.cita.pm};
 return{op:L.baja.op,tr:L.baja.tr,pm:L.baja.pm}}
const MES3=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],MON3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fLargo=(ms,L)=>{if(!ms)return L==='en'?'to be confirmed':'por confirmar';const d=mx(ms),h=d.h,h12=h%12||12,mm=String(d.mi).padStart(2,'0');return L==='en'?`${MON3[d.m-1]} ${d.d}, ${d.y}, ${h12}:${mm} ${h<12?'AM':'PM'}`:`${d.d} ${MES3[d.m-1]} ${d.y}, ${h12}:${mm} ${h<12?'a. m.':'p. m.'}`};
const citaMs2=v=>v.citaF&&v.citaH?new Date(v.citaF+'T'+v.citaH).getTime():null;
const citaTxt=(v,L)=>{if(!v.citaF)return L==='en'?'to be confirmed':'por confirmar';const [y,m,d]=v.citaF.split('-').map(Number);if(!v.citaH)return (L==='en'?`${MON3[m-1]} ${d}, ${y}, time to be confirmed`:`${d} ${MES3[m-1]} ${y}, hora por confirmar`);const [h,mi]=v.citaH.split(':').map(Number),h12=h%12||12,mm=String(mi||0).padStart(2,'0');return L==='en'?`${MON3[m-1]} ${d}, ${y}, ${h12}:${mm} ${h<12?'AM':'PM'}`:`${d} ${MES3[m-1]} ${y}, ${h12}:${mm} ${h<12?'a. m.':'p. m.'}`};
const tsOf=v=>v.ts||{};
// viajes en ruta: impo que ya salió de Sinter o está en planta; expo que aún no llega a Sinter
const enRuta=v=>{const e=etapa(v),t=tsOf(v),d=v.d||{};if(e==='T')return !!t['T:sal']&&!enSin(v);if(e==='P')return true;if(e==='E')return !d.sin&&!d.cruzo&&!!(t['P:sal']||t['T:sal']);return false};
function estatus(v){const t=tsOf(v),d=v.d||{};
 if(v.sent==='Expo'){if(d.cruzo||t['Expo:cruzo'])return{es:'Cruzó a Estados Unidos',en:'Crossed into the U.S.'};if(d.sin||t['Expo:sin'])return{es:'En Patio Sinter, Nuevo Laredo',en:'At Sinter yard, Nuevo Laredo'};return{es:'De regreso a Nuevo Laredo',en:'Returning to Nuevo Laredo'}}
 if(t['P:sal'])return{es:'Salió de planta',en:'Departed plant'};if(t['P:lleg']||v.enPl)return{es:'En planta',en:'At plant'};
 if(!t['T:sal'])return{es:'En Patio Sinter, por salir',en:'At Sinter yard, ready to depart'};
 if(enPatioMor(v))return{es:'En Patio Morelos',en:'At Morelos yard'};
 if(viaMor(v)&&!t['T:smor'])return{es:'En camino a Patio Morelos',en:'En route to Morelos yard'};
 return{es:'En camino a la cita',en:'En route to appointment'}}
function ubicMarcada(v){const t=tsOf(v),d=v.d||{},P=SIT[planta(v)];
 if(v.sent==='Expo'){if(d.sin||t['Expo:sin'])return[SIT.sinter,t['Expo:sin']];return null}
 if(t['P:lleg']&&!t['P:sal'])return[P,t['P:lleg']];if(enPatioMor(v))return[SIT.morelos,t['T:mor']||null];if(!t['T:sal']&&cruzado(v))return[SIT.sinter,t['Impo:cruzo']];return null}
function datos(v,kind){const t=tsOf(v),m=v.mon||{},imp=v.sent!=='Expo',P=SIT[planta(v)],cur=trActual(v);
 const cita=v.citaF&&v.citaH?v.citaF+'T'+v.citaH:null;
 const et=imp?[{n:SIT.sinter,c:SIT.sinter.c,hecho:!!t['T:sal'],sal:lt(t['T:sal'])},...(mor(v)?[{n:SIT.morelos,c:SIT.morelos.c,hecho:!!t['T:mor']||enPatioMor(v)||!!t['T:smor'],lleg:lt(t['T:mor']),sal:lt(t['T:smor'])}]:[]),{n:P,c:P.c,hecho:!!t['P:lleg'],lleg:lt(t['P:lleg']),sal:lt(t['P:sal'])}]
  :[{n:P,c:P.c,hecho:!!t['P:sal'],sal:lt(t['P:sal'])},{n:SIT.sinter,c:SIT.sinter.c,hecho:!!t['Expo:sin'],lleg:lt(t['Expo:sin'])}];
 const relevo=!!t['T:smor']&&v.opCita&&nkO(v.opCita)!==nkO(v.operador),LG=pierna(v);
 const R=[];const add=(k,u,e,o)=>{if(t[k])R.push({ms:t[k],t:lt(t[k]),u,e,o})};
 add('Impo:cruzo','Nuevo Laredo, Tamps.',{es:'Cruzó a México',en:'Crossed into Mexico'});
 add('T:sal','Nuevo Laredo, Tamps.',{es:'Salida',en:'Departed'},{es:'Sale del Patio Sinter'+(LG.baja.op?' con '+LG.baja.op:'')+(LG.baja.tr?', tracto '+LG.baja.tr:''),en:'Left Sinter yard'+(LG.baja.op?' with '+LG.baja.op:'')+(LG.baja.tr?', tractor '+LG.baja.tr:'')});
 add('T:mor','Morelos, Zac.',{es:'En patio',en:'At yard'},{es:'Llega al Patio Morelos',en:'Arrived at Morelos yard'});
 add('T:smor','Morelos, Zac.',{es:'Salida',en:'Departed'},relevo?{es:`Cambio de operador: ${v.opCita}${LG.cita.tr?', tracto '+LG.cita.tr:''}`,en:`Driver change: ${v.opCita}${LG.cita.tr?', tractor '+LG.cita.tr:''}`}:{es:'Sale del Patio Morelos',en:'Left Morelos yard'});
 add('P:lleg',P.es,{es:'En planta',en:'At plant'},{es:'Llega a la planta',en:'Arrived at plant'});
 add('P:carg',P.es,{es:'Cargada',en:'Loaded'});
 add('P:sal',P.es,{es:'Salida',en:'Departed'},{es:'Sale de la planta',en:'Left the plant'});
 add('Expo:sin','Nuevo Laredo, Tamps.',{es:'En patio',en:'At yard'},{es:'Llega al Patio Sinter',en:'Arrived at Sinter yard'});
 add('Expo:cruzo','Nuevo Laredo, Tamps.',{es:'Cruzó',en:'Crossed'});
 const par=[];if(t['T:mor'])par.push({u:'Morelos, Zac.',i:lt(t['T:mor']),f:lt(t['T:smor']),m:relevo?{es:'Parada planeada y cambio de operador',en:'Planned stop and driver change'}:{es:'Parada planeada',en:'Planned stop'},planeada:true,ms:t['T:mor']});
 (m.paradas||[]).forEach(p=>{const dm=((p.f||Date.now())-p.i)/6e4;if(dm<5)return;const mo=MOT.find(x=>x[0]===p.mot);par.push({u:p.u||null,i:lt(p.i),f:lt(p.f),op:p.op||null,tr:p.tr||null,coord:p.c||null,m:mo&&mo[0]!=='otro'?{es:mo[1],en:mo[2]}:null,ms:p.i});
  R.push({ms:p.i,t:lt(p.i),u:p.u||null,e:{es:'Detenido',en:'Stopped'},o:mo&&mo[0]!=='otro'?{es:mo[1],en:mo[2]}:null})});
 par.sort((a,b)=>a.ms-b.ms);R.sort((a,b)=>a.ms-b.ms);
 const ub=ubicMarcada(v);
 return{folio:m.folio||null,reporte:m.rep||null,emitido:lt(Date.now()),frecuencia_h:m.frec||null,cliente:v.cliente||null,caja:v.caja,placas:placaDe(v.caja)||null,
  carga:v.carga==='Cargada'?{es:'Cargada',en:'Loaded'}:v.carga==='Vacía'?{es:'Vacía',en:'Empty'}:null,operacion:imp?{es:'Importación',en:'Import'}:{es:'Exportación',en:'Export'},
  tracto:cur.yard?{es:'Ninguno · la caja está en el Patio Morelos',en:'None · trailer is at Morelos yard'}:cur.tr||null,operador:cur.yard?{es:'Ninguno · la caja está en el Patio Morelos',en:'None · trailer is at Morelos yard'}:cur.op||null,tractos:[LG.baja.tr,relevo?LG.cita.tr:null],operadores:[LG.baja.op,relevo?LG.cita.op:null],
  origen:imp?'Nuevo Laredo, Tamps.':P,destino:imp?P:'Nuevo Laredo, Tamps.',
  ruta:{clave:v.cliente==='JAC'?'jac':mor(v)?'morelos':'directo',es:mor(v)?'Con parada en Morelos, Zac.':v.ruta==='directo'?'Directo a la cita':null,en:mor(v)?'With a stop in Morelos, Zac.':v.ruta==='directo'?'Direct to appointment':null},
  cita,eta:null,estatus:estatus(v),movimiento:null,ubicacion:ub?{es:ub[0].es,en:ub[0].en}:null,hora_ubicacion:ub?lt(ub[1]):null,coord:null,
  etapas:et.map(e=>({n:{es:e.n.es,en:e.n.en},coord:e.c,hecho:e.hecho,lleg:e.lleg,sal:e.sal})),recorrido:R,paradas:par,
  llegada_planta:lt(t['P:lleg']),salida_planta:lt(t['P:sal']),monitoreo:'Logística Clean',gps:false,placas_tracto:cur.yard?{es:'Ninguno · la caja está en el Patio Morelos',en:'None · trailer is at Morelos yard'}:plTr(cur.tr),completa:kind==='cliente',minimo_parada_min:5,
  logos:{yajoh:'icons/bita_yajoh.png',clean:'icons/bita_clean.png'}}}
// ---- Excel del cliente (mismos campos que la hoja) e interno
function excel(v,kind,L){const D=datos(v,kind),T=BITA.TX[L],x=o=>o==null||o===''?T.pc:typeof o==='object'?o[L]:o;
 const f=s=>{if(!s)return T.pc;const [a,b]=s.split('T'),[y,m,d]=a.split('-').map(Number),[h,mi]=b.split(':').map(Number),h12=h%12||12,mm=String(mi).padStart(2,'0');return L==='en'?`${MON3[m-1]} ${d}, ${y}, ${h12}:${mm} ${h<12?'AM':'PM'}`:`${d} ${MES3[m-1]} ${y}, ${h12}:${mm} ${h<12?'a. m.':'p. m.'}`};
 const wb=XLSX.utils.book_new(),hoja=(rows,n,w)=>{const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=w.map(c=>({wch:c}));XLSX.utils.book_append_sheet(wb,ws,n)};
 const viaje=[[kind==='cliente'?T.titc:T.tit,''],['YAJOH Trucking · Clean Transport',''],['',''],[T.folio,x(D.folio)],[T.rep,x(D.reporte)],[T.emi,f(D.emitido)],[T.cli,x(D.cliente)],
  [T.est,x(D.estatus)],[T.ubi,x(D.ubicacion)],[T.mov,x(D.movimiento)],[T.eta,T.pc],[T.cita,f(D.cita)],[T.ruta,x(D.ruta)],
  [T.caja,x(D.caja)],[T.pla,x(D.placas)],[T.carga,x(D.carga)],[T.op,x(D.operacion)],[T.tr,x(D.tracto)],[T.plt,x(D.placas_tracto)],[T.opr,x(D.operador)],[T.ori,x(D.origen)],[T.des,x(D.destino)]];
 if(kind==='cliente')viaje.push([T.lle,D.llegada_planta?f(D.llegada_planta):T.pend],[T.sal,D.salida_planta?f(D.salida_planta):T.pend],[T.mon,D.monitoreo]);
 hoja(viaje,kind==='cliente'?(L==='es'?'Viaje':'Trip'):(L==='es'?'Reporte del momento':'Current report'),[26,44]);
 if(kind==='cliente'){hoja([[T.fh,T.ubi,T.est,T.obs],...D.recorrido.map(r=>[f(r.t),x(r.u),x(r.e),r.o?x(r.o):''])],L==='es'?'Recorrido':'Trip log',[18,30,18,44]);
  const mins=p=>p.i?((p.f?Date.parse(p.f+':00Z'):Date.now())-Date.parse(p.i+':00Z'))/6e4:0,dur=m=>{m=Math.round(m);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
  hoja([[T.lug,T.ini,T.fin,T.dur,L==='es'?'Operador':'Driver',L==='es'?'Tracto':'Tractor',L==='es'?'Planeada':'Planned',T.mot],...D.paradas.map(p=>[x(p.u),f(p.i),p.f?f(p.f):T.ahora,dur(mins(p)),x(p.op),x(p.tr),p.planeada?(L==='es'?'Sí':'Yes'):'No',x(p.m)])],L==='es'?'Paradas':'Stops',[24,18,18,12,22,10,10,34]);
  const t0=D.recorrido[0]&&D.recorrido[0].t,tot=t0&&D.llegada_planta?(Date.parse(D.llegada_planta)-Date.parse(t0))/6e4:null,enc=D.paradas.filter(p=>!p.planeada),pl=D.paradas.filter(p=>p.planeada),s=a=>a.reduce((q,p)=>q+mins(p),0);
  hoja([[T.dt,tot==null?T.pc:dur(tot)],[T.mov,tot==null?T.pc:dur(tot-s(D.paradas))],[T.pcam,dur(s(enc))],[T.npar(enc.length),''],[T.pbase,pl.length?dur(s(pl)):'—']],L==='es'?'Totales':'Totals',[24,18])}
 const nm=(kind==='cliente'?(L==='es'?'Bitacora_completa':'Complete_trip_log'):(L==='es'?'Reporte_del_momento':'Current_report'))+'_'+(L==='es'?'caja':'trailer')+v.caja+'_'+hoyISO()+'.xlsx';
 XLSX.writeFile(wb,nm)}
function excelInterno(v){const t=tsOf(v),m=v.mon||{},cur=trActual(v),LG=pierna(v),PC='por confirmar',q=x=>x==null||x===''?PC:String(x);
 const flTxt=l=>l.fl?`${l.op} · tracto ${l.fl.num}${l.fl.permisionario?' · '+l.fl.permisionario:''}`:(l.op?'no está en Flotilla':PC);
 const guard=l=>l.bad.length?`${q(l.op)} · tracto ${q(l.trG)} · ${q(l.pmG)} (no cuadra con Flotilla)`:null;
 const rows=[['Monitoreo interno · Caja '+v.caja,''],['Generado el '+fLargo(Date.now(),'es')+' · solo para Logística Clean',''],['',''],
  ['VIAJE',''],['Caja',q(v.caja)],['Cliente',q(v.cliente)],['Operación',q(v.sent)],['Carga',q(v.carga)],['Placas',q(placaDe(v.caja))],['Ruta',mor(v)?'Con parada en Morelos':v.ruta==='directo'?'Directo a la cita':PC],['Cita',citaTxt(v,'es')],['Estatus en el tablero',q(estado(v)[1].replace(' · la lleva ',' · la llevará a la cita '))],['Ubicación marcada',q(v.ubic)],['',''],
  [mor(v)?'LA BAJA A MORELOS':'BAJA LA CAJA',''],['Operador',q(LG.baja.op)],['Tracto',q(LG.baja.tr)],['Placas del tracto',q(plTr(LG.baja.tr))],['Permisionario',q(LG.baja.pm)],['Según Flotilla',flTxt(LG.baja)],...(guard(LG.baja)?[['Guardado en la caja',guard(LG.baja)]]:[]),['',''],
  ['VA A LA CITA Y LA REGRESA',''],['Operador',q(LG.cita.op)],['Tracto',q(LG.cita.tr)],['Placas del tracto',q(plTr(LG.cita.tr))],['Permisionario',q(LG.cita.pm)],['Según Flotilla',flTxt(LG.cita)],...(guard(LG.cita)?[['Guardado en la caja',guard(LG.cita)]]:[]),['',''],
  ['AHORA',''],['Tracto actual',cur.yard?'Ninguno · la caja está en el Patio Morelos':q(cur.tr)],['Placas del tracto actual',cur.yard?'Ninguno':q(plTr(cur.tr))],['Operador actual',cur.yard?'Ninguno · la caja está en el Patio Morelos':q(cur.op)],['Ubicación del GPS','GPS sin conectar'],['',''],
  ['MONITOREO',''],['Folio',m.folio||'se asigna al generar el primer reporte'],['Reportes del momento generados',String(m.rep||0)],['Cada cuánto lo pide el cliente',m.frec?'cada '+m.frec+' h':PC]];
 const wb=XLSX.utils.book_new(),a=XLSX.utils.aoa_to_sheet(rows);a['!cols']=[{wch:30},{wch:58}];a['!merges']=[{s:{r:0,c:0},e:{r:0,c:1}},{s:{r:1,c:0},e:{r:1,c:1}}];XLSX.utils.book_append_sheet(wb,a,'Viaje');
 const ev=HITOS.filter(([k])=>t[k]).map(([k,n])=>[t[k],n]).concat((m.env||[]).map(e=>[e.t,'Reporte al cliente: '+e.k+' en '+e.l+(e.f==='xls'?' (Excel)':' (hoja)')])).sort((x,y)=>x[0]-y[0]).map(([ms,n])=>[fLargo(ms,'es'),n]);
 const b=XLSX.utils.aoa_to_sheet([['Bitácora interna · Caja '+v.caja,''],['',''],['Fecha y hora','Evento'],...(ev.length?ev:[[PC,'Todavía no hay marcas del viaje']])]);b['!cols']=[{wch:26},{wch:56}];b['!merges']=[{s:{r:0,c:0},e:{r:0,c:1}}];XLSX.utils.book_append_sheet(wb,b,'Bitácora interna');
 const pr=(m.paradas||[]).map(p=>[fLargo(p.i,'es'),p.f?fLargo(p.f,'es'):'sigue parado',q(p.u),(MOT.find(x=>x[0]===p.mot)||['',PC])[1],q(p.nota)]);
 const c=XLSX.utils.aoa_to_sheet([['Paradas del GPS · Caja '+v.caja,'','','',''],['',''],['Inicio','Fin','Lugar','Motivo','Nota interna'],...(pr.length?pr:[['GPS sin conectar','','','','']])]);c['!cols']=[{wch:26},{wch:26},{wch:28},{wch:26},{wch:40}];c['!merges']=[{s:{r:0,c:0},e:{r:0,c:4}}];XLSX.utils.book_append_sheet(wb,c,'Paradas (GPS)');
 XLSX.writeFile(wb,'Monitoreo_interno_caja'+v.caja+'_'+hoyISO()+'.xlsx')}
// numeración: el folio se da la primera vez; el número de reporte sube con cada reporte del momento
function sello(v,kind,L,fmt){const m=v.mon=v.mon||{};if(!m.folio){const c=MONw();c.folioN=(c.folioN||0)+1;m.folio='BM-'+String(c.folioN).padStart(4,'0')}if(kind==='momento')m.rep=(m.rep||0)+1;
 (m.env=m.env||[]).push({t:Date.now(),k:kind==='momento'?'reporte del momento':'bitácora completa',l:L==='es'?'español':'inglés',f:fmt});if(m.env.length>80)m.env=m.env.slice(-80);guardar()}
let MAPA=null;const mapa=()=>MAPA?Promise.resolve(MAPA):fetch('lib/mapa-mx.json?v='+(window.APPV||'')).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>MAPA=j).catch(()=>null);
async function hojaPDF(v,kind,L){sello(v,kind,L,'hoja');const M=await mapa();if(!M)toast('No se pudo cargar el mapa. Revisa tu internet y vuelve a generar la hoja.');const h=BITA.html(datos(v,kind),L,M);
 let o=document.getElementById('bitOv');if(!o){o=document.createElement('div');o.id='bitOv';document.body.appendChild(o)}
 o.innerHTML=`<div class="bov"><div class="bovb"><button class="btn p" id="bovP">Imprimir o guardar PDF</button><button class="btn" id="bovX">Cerrar</button></div><iframe id="bovF" title="Hoja del reporte"></iframe><p class="note" style="margin:6px 12px">En iPhone: toca «Imprimir o guardar PDF» y luego el botón de compartir para guardarlo o mandarlo.</p></div>`;
 const fr=o.querySelector('#bovF');fr.srcdoc=h;o.hidden=false;
 o.querySelector('#bovX').onclick=()=>{o.hidden=true;o.innerHTML=''};
 o.querySelector('#bovP').onclick=()=>{try{fr.contentWindow.focus();fr.contentWindow.print()}catch(e){const w=window.open(URL.createObjectURL(new Blob([h],{type:'text/html'})));if(!w)toast('No se pudo abrir la hoja')}}}
// ---- pantallas
let BSEL=null,PEDIT=null;
const lista=()=>DB.viajes.filter(v=>activo(v)&&enRuta(v));
const terminados=()=>{const d30=Date.now()-30*864e5;return DB.viajes.filter(v=>!activo(v)&&Object.values(tsOf(v)).some(n=>typeof n==='number'&&n>d30)).sort((a,b)=>Math.max(...Object.values(tsOf(b)).filter(Number))-Math.max(...Object.values(tsOf(a)).filter(Number))).slice(0,30)};
const sinGPS=()=>`<div class="panel mnG"><b>GPS sin conectar</b><div class="note">Cuando se conecte, aquí salen por tracto las alertas de parado más de ${(MON().lim||{}).parado||30} min, sin señal y llegaría tarde, con su protocolo. Mientras, ves los viajes en ruta con lo que marcas en el tablero.</div></div>`;
function tarjeta(v){const c=trActual(v),pend=((v.mon||{}).paradas||[]).filter(p=>!p.mot&&((p.f||Date.now())-p.i)/6e4>=((MON().lim||{}).parado||30));
 return `<div class="panel mnT"><div class="mnH"><b>${c.yard?'En Patio Morelos':'Tracto '+esc(c.tr||'por confirmar')}</b><span>${pend.length} ${pend.length===1?'alerta':'alertas'}</span></div><div class="note">Caja ${esc(v.caja)} · ${esc(v.sent||'')} ${esc(v.cliente||'')} · ${c.yard?'la llevará a la cita '+esc(v.opCita||'por confirmar'):esc(c.op||'operador por confirmar')}</div><div class="mnE">${esc(estado(v)[1])}</div><div class="note">Ubicación: GPS sin conectar</div>${pend.map(p=>`<div class="mnA">Parado ${hm(p.i)} · ${Math.round(((p.f||Date.now())-p.i)/6e4)} min · ${p.f?'ya avanzó · falta anotar por qué':'sigue parado'}</div>`).join('')}<button class="btn" data-mnb="${esc(v.id)}">Bitácora de este viaje</button></div>`}
function protoHTML(){const P=protos(),m=MON();return `<details class="panel"><summary><b>Protocolos de monitoreo</b> <span class="note">${m.protoOk?'aprobados el '+hm(m.protoOk):'borrador por aprobar'}</span></summary>
 <p class="note">Un paso por renglón. Lo que dice «por definir» lo llenas tú.</p>${Object.entries(P).map(([k,o])=>`<div class="mnP"><b>${esc(o.n)}</b>${PEDIT===k?`<textarea class="in" id="mnPT" rows="6">${esc(o.p.join('\n'))}</textarea><div class="mnR"><button class="btn p" data-mnps="${k}">Guardar</button><button class="btn" data-mnpx>Cancelar</button></div>`:`<ol>${o.p.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><button class="btn" data-mnpe="${k}">Editar</button>`}</div>`).join('')}
 <div class="mnR">${m.protoOk?`<button class="btn" id="mnPN">Volver a borrador</button>`:`<button class="btn p" id="mnPA">Aprobar protocolos</button>`}</div>
 <div class="mnP"><b>Límites</b><div class="note">Parado más de ${(m.lim||{}).parado||30} min fuera de patios, plantas y puntos permitidos (tu regla, según la norma). Sin señal: ${(m.lim||{}).senal?m.lim.senal+' min':'por definir'}.</div><div class="mnR"><span class="note">Sin señal</span><button class="btn" data-mnl="-5">−</button><button class="btn" data-mnl="5">+</button></div></div></details>`}
function pintaCon(K){const L=lista(),by={};L.forEach(v=>{const k=trActual(v).tr||('—'+v.id);(by[k]=by[k]||[]).push(v)});
 K.innerHTML=`<div class="mon">${sinGPS()}<div class="fst">En ruta · ${L.length} ${L.length===1?'viaje':'viajes'}</div>${L.length?Object.values(by).flat().map(tarjeta).join(''):'<div class="panel note">No hay viajes en ruta ahora. Un viaje entra aquí cuando marcas que salió de Sinter.</div>'}${protoHTML()}</div>`}
function pintaBit(K){if(BSEL){const v=DB.viajes.find(q=>q.id===BSEL);if(v)return pintaUno(K,v);BSEL=null}
 const fila=v=>{const c=trActual(v);return `<button class="panel mnV" data-mnb="${esc(v.id)}"><b>Caja ${esc(v.caja)} · ${esc(v.sent||'')} ${esc(v.cliente||'')}</b><span class="note">${c.yard?'En Patio Morelos · la llevará a la cita '+esc(v.opCita||'por confirmar'):'Tracto '+esc(c.tr||'por confirmar')+' · '+esc(c.op||'operador por confirmar')} · ${esc(mor(v)?'con parada en Morelos':v.ruta==='directo'?'directo':'ruta por confirmar')}</span><span class="note">${esc(estado(v)[1])}</span></button>`};
 const T=terminados();K.innerHTML=`<div class="mon"><p class="note">Escoge el viaje del que quieres sacar el reporte o la bitácora para el cliente.</p><div class="fst">Viajes en ruta</div>${lista().map(fila).join('')||'<div class="panel note">Ninguno ahora.</div>'}<div class="fst">Terminados · últimos 30 días</div>${T.map(fila).join('')||'<div class="panel note">Ninguno todavía.</div>'}</div>`}
function avisoHTML(v){const LG=pierna(v),it=[];
 [['baja',mor(v)?'Operador a Morelos':'Operador a planta',LG.baja],['cita','Operador a cita y retorno',LG.cita]].forEach(([k,n,l])=>{if(!l.op)return;
  if(l.bad.length)it.push(`<div class="mnP"><b>${n}: ${esc(l.op)}</b><div class="note">Guardado en la caja: tracto ${esc(l.trG||'sin tracto')} · ${esc(l.pmG||'sin permisionario')}</div><div class="note">${l.bad.map(esc).join('. ')}.</div><div class="note">En los reportes sale «por confirmar» hasta que lo corrijas.</div>${l.fl?`<div class="mnR"><button class="btn p" data-mnfix="${k}">Usar lo de Flotilla: tracto ${esc(l.fl.num)}${l.fl.permisionario?' · '+esc(l.fl.permisionario):''}</button></div>`:''}</div>`);
  else if(!l.trG&&l.fl)it.push(`<div class="mnP"><b>${n}: ${esc(l.op)}</b><div class="note">La caja no tiene tracto guardado. En los reportes sale «por confirmar».</div><div class="mnR"><button class="btn p" data-mnfix="${k}">¿Tracto ${esc(l.fl.num)}${l.fl.permisionario?' · '+esc(l.fl.permisionario):''}? Sí</button></div></div>`)});
 return it.length?`<div class="panel mnW"><b>Revisa antes de generar el reporte</b>${it.join('')}<div class="note" style="margin-top:6px">Si Flotilla está viejo, corrígelo en ☰ → Flotilla.</div></div>`:''}
function pintaUno(K,v){const D=datos(v,'cliente'),m=v.mon||{},c=trActual(v),x=o=>o==null?'<i>por confirmar</i>':esc(typeof o==='object'?o.es:o);
 const two=(k,fmt)=>`<div class="mnR"><button class="btn p" data-mnx="${k}:${fmt}:es">Español</button><button class="btn p" data-mnx="${k}:${fmt}:en">English</button></div>`;
 K.innerHTML=`<div class="mon"><button class="btn" id="mnBk">Ver todos los viajes</button>
 <div class="panel"><b style="font-size:18px">Caja ${esc(v.caja)} · ${esc(v.sent||'')} ${esc(v.cliente||'')}</b><div class="note">Folio ${esc(m.folio||'se asigna al generar el primer reporte')} · reportes generados: ${m.rep||0}</div>
 <dl class="mnD"><dt>Estatus</dt><dd>${x(D.estatus)}</dd><dt>Ubicación</dt><dd>${x(D.ubicacion)}${D.ubicacion?' <span class="note">(lo que marcaste)</span>':' <span class="note">(GPS sin conectar)</span>'}</dd><dt>Tracto actual</dt><dd>${x(D.tracto)}</dd><dt>Placas del tracto</dt><dd>${x(D.placas_tracto)}</dd><dt>Operador actual</dt><dd>${x(D.operador)}</dd><dt>Ruta planeada</dt><dd>${x(D.ruta.es?D.ruta:null)}</dd><dt>Cita</dt><dd>${esc(citaTxt(v,'es'))}</dd><dt>ETA aproximada</dt><dd><i>por confirmar (GPS)</i></dd><dt>Placas</dt><dd>${x(D.placas)}</dd><dt>Carga</dt><dd>${x(D.carga)}</dd></dl></div>
 ${avisoHTML(v)}<div class="fst">Para el cliente · solo este viaje</div><p class="note">Escoge el idioma cada vez que lo sacas. Aquí lo ves en español.</p>
 <div class="panel"><b>Reporte del momento</b><div class="note">Ubicación, ruta planeada y datos del viaje.</div><div class="note" style="margin-top:6px">Hoja membretada</div>${two('momento','hoja')}<div class="note">Excel</div>${two('momento','xls')}
 <div class="note" style="margin-top:6px">Cada cuánto lo pide el cliente</div><div class="mnR">${[1,2,4,6].map(h=>`<button class="btn${m.frec===h?' p':''}" data-mnf="${h}">Cada ${h} h${m.frec===h?' · elegido':''}</button>`).join('')}</div></div>
 <div class="panel"><b>Bitácora completa del viaje</b><div class="note">Todo el recorrido, las paradas de 5 min o más y los totales. Sin permisionario, protocolos ni notas internas.</div><div class="note" style="margin-top:6px">Hoja membretada</div>${two('cliente','hoja')}<div class="note">Excel</div>${two('cliente','xls')}</div>
 <div class="fst">Uso interno</div><button class="btn" id="mnXI" style="width:100%">Excel interno</button>
 <div class="fst">Paradas del GPS</div>${(m.paradas||[]).length?m.paradas.map((p,i)=>`<div class="panel"><b>${hm(p.i)} a ${p.f?hm(p.f):'sigue parado'}</b><div class="note">${esc(p.u||'lugar por confirmar')}</div><div class="mnR">${MOT.map(o=>`<button class="btn${p.mot===o[0]?' p':''}" data-mnm="${i}:${o[0]}">${esc(o[1])}</button>`).join('')}</div></div>`).join(''):'<div class="panel note">Las paradas llegan del GPS. Todavía no está conectado.</div>'}
 <div class="fst">Recorrido</div><div class="panel">${D.recorrido.map(r=>`<div class="mnL"><span>${esc(r.e.es)}${r.o?' · '+esc(r.o.es):''}</span><span class="note">${hm(Date.parse(r.t))}</span></div>`).join('')||'<span class="note">Todavía no hay marcas del viaje.</span>'}</div>
 ${(m.env||[]).length?`<div class="fst">Reportes generados</div><div class="panel">${m.env.slice().reverse().map(e=>`<div class="mnL"><span>${esc(e.k)} · ${esc(e.l)}${e.f==='xls'?' · Excel':''}</span><span class="note">${hm(e.t)}</span></div>`).join('')}</div>`:''}${m.rep||(m.env||[]).length||m.folio?`<button class="btn" id="mnRs" style="width:100%;margin-top:8px">Borrar reportes de prueba</button><p class="note">El contador de reportes regresa a cero y se quita el folio de prueba. No toca los datos del viaje.</p>`:''}</div>`}
function pintaPer(K){const m=MON(),per=m.per||{},pts=m.pts||[];
 const blk=(k,n,o)=>`<div class="panel"><b>${esc(n)}</b><div class="note">${o&&o.lat!=null?`Centro: ${o.lat}, ${o.lon}`:'Ubicación por confirmar'}</div><label class="note">Pega la ubicación (latitud, longitud)<input class="in" data-mnc="${k}" placeholder="Ej. 27.4720, -99.5050" value="${o&&o.lat!=null?o.lat+', '+o.lon:''}" inputmode="decimal"></label><div class="note" style="margin-top:6px">Tamaño</div><div class="mnR">${TAM.map(r=>`<button class="btn${o&&o.r===r?' p':''}" data-mnr="${k}:${r}">${r} km</button>`).join('')}</div>${k.startsWith('pt:')?`<button class="btn" data-mnq="${k.slice(3)}">Quitar este punto</button>`:''}</div>`;
 K.innerHTML=`<div class="mon"><p class="note">Para sacar la ubicación: en Google Maps deja el dedo sobre el lugar y copia los dos números que salen arriba. Las alertas de parado no cuentan dentro de estos lugares.</p><div class="fst">Patios y plantas</div>${Object.entries(SIT).map(([k,s])=>blk(k,s.n,per[k])).join('')}
 <div class="fst">Puntos de parada permitidos · los marcas tú</div>${pts.map(p=>blk('pt:'+p.id,p.n,p)).join('')||'<div class="panel note">Todavía no hay ninguno.</div>'}
 <div class="panel"><label class="note">Nombre del punto nuevo<input class="in" id="mnPtN" placeholder="Ej. Oxxo de la caseta"></label><button class="btn p" id="mnPtA" style="margin-top:8px">Agregar punto</button></div></div>`}
window.pintaMonitoreo=function(F){const K=$('#kpi');if(!DB)return;if(F==='mon')pintaCon(K);else if(F==='bit')pintaBit(K);else pintaPer(K);wire(F)};
function wire(F){const K=$('#kpi'),re=()=>{pintaMonitoreo(F)};
 K.onclick=e=>{const b=e.target.closest('button');if(!b)return;const ds=b.dataset;
  if(ds.mnb){BSEL=ds.mnb;const s=document.querySelector('#seg button[data-f="bit"]');if(F!=='bit'&&s){s.click()}else re();scrollTo(0,0);return}
  if(b.id==='mnBk'){BSEL=null;re();return}
  const v=BSEL&&DB.viajes.find(q=>q.id===BSEL);
  if(ds.mnx&&v){const [k,fmt,L]=ds.mnx.split(':');if(fmt==='hoja')hojaPDF(v,k,L);else{sello(v,k,L,'xls');excel(v,k,L)}setTimeout(re,50);return}
  if(b.id==='mnXI'&&v){excelInterno(v);return}
  if(ds.mnfix&&v){const l=pierna(v)[ds.mnfix];if(!l.fl)return;if(ds.mnfix==='baja'){v.unidad=String(l.fl.num);v.permisionario=l.fl.permisionario||''}else{v.unCita=String(l.fl.num);v.pmCita=l.fl.permisionario||''}v.hist=v.hist||[];v.hist.push({t:ahora(),x:`Tracto de ${l.op} corregido con Flotilla: ${l.fl.num}${l.fl.permisionario?' · '+l.fl.permisionario:''}`});guardar();toast('Corregido');re();return}
  if(ds.mnf&&v){v.mon=v.mon||{};const h=+ds.mnf;v.mon.frec=v.mon.frec===h?null:h;guardar();re();return}
  if(ds.mnm&&v){const [i,k]=ds.mnm.split(':');const p=v.mon.paradas[+i];p.mot=p.mot===k?null:k;guardar();re();return}
  if(ds.mnpe){PEDIT=ds.mnpe;re();return}if('mnpx' in ds){PEDIT=null;re();return}
  if(ds.mnps){const M=MONw();M.protos=JSON.parse(JSON.stringify(protos()));M.protos[ds.mnps].p=$('#mnPT').value.split('\n').map(s=>s.trim()).filter(Boolean);M.protoOk=null;PEDIT=null;guardar();re();return}
  if(b.id==='mnRs'&&v){if(!confirmar('mnRs','¿Borrar las pruebas de esta caja? El reporte vuelve a empezar en 1.'))return;const m=v.mon=v.mon||{},M=MONw();if(m.folio&&+m.folio.slice(3)===M.folioN)M.folioN--;delete m.folio;m.rep=0;m.env=[];guardar();re();toast('Listo: el próximo reporte será el 1');return}
  if(b.id==='mnPA'){if(!confirmar('mnPA','¿Apruebas los protocolos como están?'))return;const M=MONw();M.protos=JSON.parse(JSON.stringify(protos()));M.protoOk=Date.now();guardar();re();return}
  if(b.id==='mnPN'){MONw().protoOk=null;guardar();re();return}
  if(ds.mnl){const M=MONw();M.lim=M.lim||{parado:30};M.lim.senal=Math.max(0,(M.lim.senal||0)+ +ds.mnl)||null;guardar();re();return}
  if(ds.mnr){const [k,r]=ds.mnr.split(/:(?=[^:]+$)/);const o=perObj(k,true);o.r=+r;guardar();re();return}
  if(ds.mnq){if(!confirmar('mnq'+ds.mnq,'¿Quitar este punto de parada?'))return;const M=MONw();M.pts=(M.pts||[]).filter(p=>p.id!==ds.mnq);guardar();re();return}
  if(b.id==='mnPtA'){const n=$('#mnPtN').value.trim();if(!n){toast('Escribe el nombre del punto');return}const M=MONw();(M.pts=M.pts||[]).push({id:Date.now().toString(36),n,lat:null,lon:null,r:null});guardar();re();return}};
 K.onchange=e=>{const i=e.target.closest('[data-mnc]');if(!i)return;const m=i.value.match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/);const o=perObj(i.dataset.mnc,true);
  if(!i.value.trim()){o.lat=o.lon=null}else if(!m||Math.abs(+m[1])>90||Math.abs(+m[2])>180){toast('No entendí la ubicación. Pega latitud y longitud, ej. 27.4720, -99.5050');return}else{o.lat=+(+m[1]).toFixed(5);o.lon=+(+m[2]).toFixed(5)}guardar();re()}}
function perObj(k,w){const M=w?MONw():MON();if(k.startsWith('pt:'))return (M.pts||[]).find(p=>p.id===k.slice(3))||{};M.per=M.per||{};return M.per[k]=M.per[k]||{lat:null,lon:null,r:null}}
// ---- Placas de los tractos (en ☰ → Flotilla). Solo se imprimen en los reportes las que él confirma.
let PLPREV=null;
function placasHTML(){const T=(DB.tractos||[]).filter(t=>!t.fuera).sort((a,b)=>String(a.num).localeCompare(String(b.num),'es',{numeric:true}));
 return `<div class="panel mon" id="plP"><b>Placas de los tractos</b> <span class="note">Salen en los reportes como «Placas del tracto» del tracto que lleva la caja. Solo salen las que confirmas.</span>
 ${T.map(t=>`<div class="mnL"><span><b>Tracto ${esc(t.num)}</b> <span class="note">${esc(t.operador||'sin chofer')}</span><input class="in" data-plt="${esc(t.num)}" value="${esc(t.placas||'')}" placeholder="por confirmar" autocapitalize="characters"></span><span class="note" style="min-width:7.5em;text-align:right">${t.placas?(t.plOk?'confirmada':`<button class="btn" data-plok="${esc(t.num)}">¿Es correcta? Sí</button>`):'por confirmar'}</span></div>`).join('')||'<p class="note">Todavía no hay tractos en Flotilla.</p>'}
 <div class="fst">Agregar varias</div><p class="note">Una por renglón: número del tracto y placas. Ej. «182 ABC1234».</p><textarea class="in" id="plTx" rows="3"></textarea><button class="btn p" id="plRev" style="margin-top:6px">Revisar</button>
 ${PLPREV?`<div class="mnP">${PLPREV.map(r=>`<div class="mnL"><span>Tracto ${esc(r.n)} · <b>${esc(r.p)}</b></span><span class="note">${r.t?(r.t.placas&&r.t.placas!==r.p?'antes '+esc(r.t.placas):'nueva'):'no está en Flotilla, no se guarda'}</span></div>`).join('')}<div class="mnR"><button class="btn p" id="plOk">Guardar estas placas</button><button class="btn" id="plNo">Cancelar</button></div></div>`:''}</div>`}
function placasWire(){const P=document.getElementById('plP');if(!P)return;const re=()=>{PLPREV=PLPREV;pintaFlo()};
 P.addEventListener('change',e=>{const i=e.target.closest('[data-plt]');if(!i)return;e.stopPropagation();const t=trDe(i.dataset.plt);if(!t)return;const v=i.value.trim().toUpperCase().replace(/\s+/g,'');t.placas=v;t.plOk=v?Date.now():null;guardar();toast(v?'Placas guardadas':'Placas quitadas');re()},true);
 P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
  if(b.dataset.plok){const t=trDe(b.dataset.plok);if(t){t.plOk=Date.now();guardar();toast('Confirmada')}re();return}
  if(b.id==='plRev'){const L=$('#plTx').value.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{const m=x.match(/^\s*(\d{1,5})\s*[-·,:]?\s+([A-Za-z0-9-]{4,10})\s*$/);return m?{n:m[1],p:m[2].toUpperCase().replace(/-/g,''),t:trDe(m[1])}:null}).filter(Boolean);if(!L.length){toast('No entendí. Pon «182 ABC1234», una por renglón');return}PLPREV=L;re();return}
  if(b.id==='plNo'){PLPREV=null;re();return}
  if(b.id==='plOk'){let n=0;(PLPREV||[]).forEach(r=>{if(r.t){r.t.placas=r.p;r.t.plOk=Date.now();n++}});PLPREV=null;guardar();toast(n===1?'1 placa guardada':n+' placas guardadas');re();return}},true)}
if(typeof window.pintaFlo==='function'){const _pf=window.pintaFlo;window.pintaFlo=function(){_pf.apply(this,arguments);try{const f=document.querySelector('#kpi .flo');if(f){f.insertAdjacentHTML('beforeend',placasHTML());placasWire()}}catch(e){console.error(e)}}}
window.MONI={datos,MOT,PDEF};
})();
