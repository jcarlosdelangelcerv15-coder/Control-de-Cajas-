/* Usuarios: el dueño da, cambia o quita el acceso de cada persona. Los nombres y correos viven solo en Firebase. */
(function(){
let U=null,S=null,ED={},ABRE=null,ESC=false,CORREO='';
const HN=()=>!!window.HAYNACIONAL;
const consola=()=>`https://console.firebase.google.com/project/${(window.FB_CONFIG||{}).projectId||''}/authentication/users`;
const enlace=()=>location.origin+location.pathname;
const re=()=>{if(F==='usr')pintaUsr()};
function escucha(){if(ESC||!ONDB||!esDueno())return;ESC=true;const mal=()=>{U=U||[];S=S||[];window._usrErr=1;re()};
 ONDB.collection('usuarios').onSnapshot(s=>{U=s.docs.map(d=>({id:d.id,...d.data()}));re()},mal);
 ONDB.collection('solicitudes').onSnapshot(s=>{S=s.docs.map(d=>({id:d.id,...d.data()}));re()},mal)}
const ed=x=>ED[x.id]=ED[x.id]||{nombre:x.nombre||'',nivel:x.nivel||'',laredo:!!x.laredo,nacional:!!x.nacional};
const seg=(id,k,L)=>`<div class="us">${L.map(([v,t,on,dis])=>`<button type="button" data-us="${esc(id)}" data-k="${k}" data-v="${v}" class="${on?'on':''}"${dis?' disabled':''}>${t}</button>`).join('')}</div>`;
const forma=(x,ok,no)=>{const e=ed(x);return `<label class="ul">Nombre<input class="in" data-un="${esc(x.id)}" value="${esc(e.nombre)}" autocomplete="off"></label>
 <div class="ul" style="font-size:13px;font-weight:600;margin-top:12px">¿Qué puede hacer?</div>${seg(x.id,'nivel',[['ver','Ver',e.nivel==='ver'],['gestionar','Gestionar',e.nivel==='gestionar']])}
 <div class="um" style="margin-top:6px">${e.nivel==='gestionar'?'Ve y cambia cajas, papeles y Flotilla. No puede borrar cajas ni dar permisos.':e.nivel==='ver'?'Solo consulta. No puede cambiar nada.':'Elige una de las dos.'}</div>
 <div style="font-size:13px;font-weight:600;margin-top:12px">¿De qué operación?</div>${seg(x.id,'op',[['laredo','Laredo',e.laredo],['nacional','Nacional',e.nacional,!HN()]])}
 ${HN()?'<div class="um" style="margin-top:6px">Puedes marcar las dos.</div>':'<div class="um" style="margin-top:6px">Nacional se activa cuando esa parte esté en la app.</div>'}
 <div class="ub"><button class="btn" data-ux="${no[0]}" data-id="${esc(x.id)}">${no[1]}</button><button class="btn p" data-ux="ok" data-id="${esc(x.id)}">${ok}</button></div>`};
const resumen=x=>`${x.nivel==='gestionar'?'Gestionar':'Ver'} · ${[x.laredo&&'Laredo',x.nacional&&'Nacional'].filter(Boolean).join(' y ')||'sin operación'}`;
window.pintaUsr=function(){const K=$('#kpi');if(!ONDB||!esDueno()){K.innerHTML='<div class="panel">Esta sección es solo para el administrador.</div>';return}
 escucha();const a=document.activeElement;if(a&&a.closest&&a.closest('.usr')&&a.matches('input')){window._usrP=1;return}window._usrP=0;
 if(!U||!S){K.innerHTML='<div class="panel">Cargando…</div>';return}
 const con=U.filter(x=>x.activo),sin=U.filter(x=>!x.activo),ids=new Set(U.map(x=>x.id)),pide=S.filter(x=>!ids.has(x.id)),nom=(x,y)=>(x.nombre||x.email||'').localeCompare(y.nombre||y.email||'','es');
 K.innerHTML=`<div class="usr">${window._usrErr?'<div class="panel">No pude leer la lista de personas. Revisa tu internet y vuelve a abrir la app.</div>':''}
 ${pide.length?`<div class="panel"><b>Piden acceso</b>${pide.map(x=>`<div class="up"><b>${esc(x.email||'Sin correo')}</b><div class="um">Si no conoces este correo, toca «Rechazar».</div>${forma(x,'Dar acceso',['no','Rechazar'])}</div>`).join('')}</div>`:''}
 <div class="panel"><b>Con acceso</b>${con.length?con.sort(nom).map(x=>`<div class="up"><b>${esc(x.nombre||x.email)}</b><div class="um">${esc(x.email||'')}</div><div style="margin-top:4px">${resumen(x)}</div>${ABRE===x.id?forma(x,'Guardar',['quita','Quitar acceso']):`<div class="ub"><button class="btn" data-ux="abre" data-id="${esc(x.id)}">Cambiar permiso</button></div>`}</div>`).join(''):'<p class="note">Por ahora solo entras tú.</p>'}</div>
 <div class="panel"><b>Dar de alta a alguien</b><ol>
 <li>Abre Firebase y toca «Agregar usuario». Escribe su correo y una contraseña cualquiera, larga. No hace falta que la guardes.<a class="btn ua" href="${consola()}" target="_blank" rel="noopener">Abrir Firebase</a></li>
 <li>Escribe aquí el mismo correo. Le llega un mensaje para que ponga su propia contraseña.<input class="in" id="usE" type="email" inputmode="email" autocapitalize="off" autocomplete="off" placeholder="Correo de la persona" value="${esc(CORREO)}"><button class="btn p ua" data-ux="correo">Enviar correo</button></li>
 <li>Mándale el enlace de la app. Cuando entre, aparece arriba en «Piden acceso» y tú decides.<button class="btn ua" data-ux="link">Copiar enlace</button></li></ol></div>
 ${sin.length?`<div class="panel"><b>Sin acceso</b>${sin.sort(nom).map(x=>`<div class="up"><b>${esc(x.nombre||x.email)}</b><div class="um">${esc(x.email||'')}</div>${ABRE===x.id?forma(x,'Dar acceso',['cierra','Cancelar']):`<div class="ub"><button class="btn" data-ux="abre" data-id="${esc(x.id)}">Volver a dar acceso</button></div>`}</div>`).join('')}</div>`:''}</div>`};
const K=$('#kpi');
K.addEventListener('focusout',()=>setTimeout(()=>{if(window._usrP)re()},150));
K.addEventListener('input',e=>{const t=e.target;if(t.dataset.un&&ED[t.dataset.un])ED[t.dataset.un].nombre=t.value;if(t.id==='usE')CORREO=t.value});
const guarda=(id,o)=>ONDB.fs.doc('usuarios/'+id).set(o);
K.addEventListener('click',async e=>{const b=e.target.closest('[data-us],[data-ux]');if(!b||F!=='usr'||!esDueno())return;const d=b.dataset;
 if(d.us){const o=ED[d.us];if(!o)return;if(d.k==='op')o[d.v]=!o[d.v];else o.nivel=d.v;re();return}
 const id=d.id,x=(U||[]).find(y=>y.id===id)||(S||[]).find(y=>y.id===id);
 if(d.ux==='link'){const l=enlace();try{await navigator.clipboard.writeText(l);toast('Enlace copiado')}catch(z){prompt('Copia el enlace:',l)}return}
 if(d.ux==='correo'){const m=CORREO.trim();if(!/^\S+@\S+\.\S+$/.test(m)){toast('Escribe el correo completo');return}b.disabled=true;firebase.auth().languageCode='es';
  try{await firebase.auth().sendPasswordResetEmail(m);CORREO='';toast('Listo. Si no le llega, revisa que esté dado de alta en Firebase');if(document.activeElement)document.activeElement.blur()}catch(z){toast(/not-found/.test(z.code||'')?'Ese correo todavía no está en Firebase (paso 1)':'No se pudo enviar. Intenta otra vez')}re();b.disabled=false;return}
 if(!x)return;
 if(d.ux==='abre'){ABRE=id;delete ED[id];re();return}
 if(d.ux==='cierra'){ABRE=null;delete ED[id];re();return}
 const base={email:x.email||'',ms:Date.now()};
 try{
  if(d.ux==='ok'){const o=ED[id]||ed(x),n=o.nombre.trim();if(!n){toast('Escribe su nombre');return}if(!o.nivel){toast('Elige Ver o Gestionar');return}if(!o.laredo&&!o.nacional){toast('Elige la operación');return}
   await guarda(id,{...base,nombre:n.slice(0,60),nivel:o.nivel,laredo:o.laredo,nacional:o.nacional,activo:true});toast(`${n} ya puede entrar`)}
  else if(d.ux==='no'||d.ux==='quita'){if(!confirm(d.ux==='no'?`¿Rechazar a ${x.email}?`:`¿Quitarle el acceso a ${x.nombre||x.email}?`))return;
   await guarda(id,{...base,nombre:x.nombre||'',nivel:x.nivel||'ver',laredo:!!x.laredo,nacional:!!x.nacional,activo:false});toast(d.ux==='no'?'Rechazado':'Ya no puede entrar')}
  else return;
  if((S||[]).some(y=>y.id===id))await ONDB.fs.doc('solicitudes/'+id).delete();ABRE=null;delete ED[id];re()
 }catch(z){toast('No se pudo guardar. Revisa tu internet')}});
})();
