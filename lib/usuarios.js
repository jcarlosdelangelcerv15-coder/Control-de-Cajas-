/* Usuarios: el dueño invita, cambia o quita el acceso de cada persona. Los nombres y correos viven solo en Firebase. */
(function(){
let U=null,I=null,ED={},ABRE=null,ESC=false;const DIAS=3,NV='nuevo';
const HN=()=>!!window.HAYNACIONAL;
const re=()=>{if(F==='usr')pintaUsr()};
function escucha(){if(ESC||!ONDB||!esDueno())return;ESC=true;const mal=()=>{U=U||[];I=I||[];window._usrErr=1;re()};
 ONDB.collection('usuarios').onSnapshot(s=>{U=s.docs.map(d=>({id:d.id,...d.data()}));re()},mal);
 ONDB.collection('invitaciones').onSnapshot(s=>{I=s.docs.map(d=>({id:d.id,...d.data()}));re()},mal)}
const ed=x=>ED[x.id]=ED[x.id]||{nombre:x.nombre||'',nivel:x.nivel||'',laredo:HN()?!!x.laredo:true,nacional:HN()&&!!x.nacional};
const seg=(id,k,L)=>`<div class="us">${L.map(([v,t,on])=>`<button type="button" data-us="${esc(id)}" data-k="${k}" data-v="${v}" class="${on?'on':''}">${t}</button>`).join('')}</div>`;
const tit=t=>`<div style="font-size:13px;font-weight:600;margin-top:12px">${t}</div>`;
const forma=(x,ok,no)=>{const e=ed(x);return `<label class="ul">Nombre<input class="in" data-un="${esc(x.id)}" value="${esc(e.nombre)}" autocomplete="off"></label>
 ${tit('¿Qué puede hacer?')}${seg(x.id,'nivel',[['ver','Ver',e.nivel==='ver'],['gestionar','Gestionar',e.nivel==='gestionar']])}
 ${e.nivel?`<div class="um" style="margin-top:6px">${e.nivel==='gestionar'?'Ve y cambia cajas, papeles y Flotilla. No puede borrar cajas ni dar permisos.':'Solo consulta. No puede cambiar nada.'}</div>`:''}
 ${HN()?tit('¿De qué operación? Puedes marcar las dos.')+seg(x.id,'op',[['laredo','Laredo',e.laredo],['nacional','Nacional',e.nacional]]):''}
 <div class="ub">${no?`<button class="btn" data-ux="${no[0]}" data-id="${esc(x.id)}">${no[1]}</button>`:''}<button class="btn p" data-ux="${x.id===NV?'invita':'ok'}" data-id="${esc(x.id)}">${ok}</button></div>`};
const resumen=x=>`${x.nivel==='gestionar'?'Gestionar':'Ver'} · ${[x.laredo&&'Laredo',x.nacional&&'Nacional'].filter(Boolean).join(' y ')||'sin operación'}`;
const wa=i=>'https://wa.me/?text='+encodeURIComponent(`Hola, ${i.nombre}. Para entrar a la app de cajas abre este enlace, pon tu correo e inventa una contraseña de 8 o más:\n${location.origin+location.pathname}#inv=${i.id}\nEs solo para ti, sirve una vez y vence en ${DIAS} días.`);
window.pintaUsr=function(){const K=$('#kpi');if(!ONDB||!esDueno()){K.innerHTML='<div class="panel">Esta sección es solo para el administrador.</div>';return}
 escucha();const a=document.activeElement;if(a&&a.closest&&a.closest('.usr')&&a.matches('input')){window._usrP=1;return}window._usrP=0;
 if(!U||!I){K.innerHTML='<div class="panel">Cargando…</div>';return}
 const con=U.filter(x=>x.activo),sin=U.filter(x=>!x.activo),inv=I.filter(x=>!x.por),nom=(x,y)=>(x.nombre||x.email||'').localeCompare(y.nombre||y.email||'','es');
 K.innerHTML=`<div class="usr">${window._usrErr?'<div class="panel">No pude leer la lista de personas. Revisa tu internet y vuelve a abrir la app.</div>':''}
 <div class="panel"><b>Invitar a alguien</b>${forma({id:NV},'Mandar por WhatsApp')}</div>
 ${inv.length?`<div class="panel"><b>Invitaciones sin usar</b>${inv.sort(nom).map(x=>{const v=x.vence<Date.now();return `<div class="up"><b>${esc(x.nombre)}</b><div style="margin-top:4px">${resumen(x)}${v?' · venció':''}</div><div class="ub"><button class="btn" data-ux="cancela" data-id="${esc(x.id)}">${v?'Quitar':'Cancelar'}</button>${v?'':`<a class="btn" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="${esc(wa(x))}" target="_blank" rel="noopener">Mandar otra vez</a>`}</div></div>`}).join('')}</div>`:''}
 <div class="panel"><b>Con acceso</b>${con.length?con.sort(nom).map(x=>`<div class="up"><b>${esc(x.nombre||x.email)}</b><div class="um">${esc(x.email||'')}</div><div style="margin-top:4px">${resumen(x)}</div>${ABRE===x.id?forma(x,'Guardar',['quita','Quitar acceso']):`<div class="ub"><button class="btn" data-ux="abre" data-id="${esc(x.id)}">Cambiar permiso</button></div>`}</div>`).join(''):'<p class="note">Por ahora solo entras tú.</p>'}</div>
 ${sin.length?`<div class="panel"><b>Sin acceso</b>${sin.sort(nom).map(x=>`<div class="up"><b>${esc(x.nombre||x.email)}</b><div class="um">${esc(x.email||'')}</div>${ABRE===x.id?forma(x,'Dar acceso',['cierra','Cancelar']):`<div class="ub"><button class="btn" data-ux="abre" data-id="${esc(x.id)}">Volver a dar acceso</button></div>`}</div>`).join('')}</div>`:''}</div>`};
const K=$('#kpi');
K.addEventListener('focusout',()=>setTimeout(()=>{if(window._usrP)re()},150));
K.addEventListener('input',e=>{const t=e.target;if(t.dataset.un&&ED[t.dataset.un])ED[t.dataset.un].nombre=t.value});
const falta=o=>!o.nombre.trim()?'Escribe su nombre':!o.nivel?'Elige Ver o Gestionar':!o.laredo&&!o.nacional?'Elige la operación':'';
const clave=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>b.toString(16).padStart(2,'0')).join('');
K.addEventListener('click',async e=>{const b=e.target.closest('[data-us],[data-ux]');if(!b||F!=='usr'||!esDueno())return;const d=b.dataset;
 if(d.us){const o=ED[d.us];if(!o)return;if(d.k==='op')o[d.v]=!o[d.v];else o.nivel=d.v;re();return}
 const id=d.id,fs=ONDB.fs;
 try{
  if(d.ux==='invita'){const o=ED[NV],f=falta(o);if(f){toast(f);return}const t=clave(),i={nombre:o.nombre.trim().slice(0,60),nivel:o.nivel,laredo:o.laredo,nacional:o.nacional,vence:Date.now()+DIAS*864e5,ms:Date.now()};
   const g=fs.doc('invitaciones/'+t).set(i);delete ED[NV];window.open(wa({id:t,...i}),'_blank');re();await g;return}
  if(d.ux==='cancela'){if(!confirm('¿Cancelar esta invitación? El enlace deja de servir.'))return;await fs.doc('invitaciones/'+id).delete();toast('Invitación cancelada');return}
  const x=U.find(y=>y.id===id);if(!x)return;
  if(d.ux==='abre'){ABRE=id;delete ED[id];re();return}
  if(d.ux==='cierra'){ABRE=null;delete ED[id];re();return}
  const base={email:x.email||'',ms:Date.now(),...(x.inv?{inv:x.inv}:{})};
  if(d.ux==='ok'){const o=ED[id]||ed(x),f=falta(o);if(f){toast(f);return}await fs.doc('usuarios/'+id).set({...base,nombre:o.nombre.trim().slice(0,60),nivel:o.nivel,laredo:o.laredo,nacional:o.nacional,activo:true});toast('Permiso guardado')}
  else if(d.ux==='quita'){if(!confirm(`¿Quitarle el acceso a ${x.nombre||x.email}?`))return;await fs.doc('usuarios/'+id).set({...base,nombre:x.nombre||'',nivel:x.nivel||'ver',laredo:!!x.laredo,nacional:!!x.nacional,activo:false});toast('Ya no puede entrar')}
  ABRE=null;delete ED[id];re()
 }catch(z){toast('No se pudo guardar. Revisa tu internet')}});
})();
