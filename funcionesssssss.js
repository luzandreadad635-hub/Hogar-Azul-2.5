(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
var store={get:function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
var calmDefault=false;try{calmDefault=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
var settings=Object.assign({size:0,hc:false,calm:calmDefault,sound:true},store.get('ha.settings',{}));
var DB=Object.assign({profiles:{},active:null},store.get('ha.db',{}));
if(!DB.profiles||typeof DB.profiles!=='object')DB.profiles={};
function me(){return DB.active&&DB.profiles[DB.active]||null}
function save(){store.set('ha.db',DB)}
function announce(m){var l=$('#live');l.textContent='';setTimeout(function(){l.textContent=m},30)}

/* sonido, vibración y voz */
var ac;
function tone(f,d,type){if(!settings.sound)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();var o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.value=f;o.connect(g);g.connect(ac.destination);var t=ac.currentTime,dur=d||.25;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.start(t);o.stop(t+dur+.03)}catch(e){}}
function buzz(p){if(!settings.sound)return;try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}}
var canSpeak='speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined';
function speak(t){if(!canSpeak)return;try{speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(t);u.lang='es-MX';u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
function listenBtn(){return canSpeak?'<button type="button" class="btn ghost sm" data-say>Escuchar</button>':''}

/* ajustes de accesibilidad */
function applySettings(){
  document.documentElement.style.setProperty('--zoom',[1,1.15,1.3][settings.size]);
  document.body.setAttribute('data-hc',settings.hc?'1':'0');
  document.body.classList.toggle('calm',!!settings.calm);
  $$('#size-seg button').forEach(function(b){b.setAttribute('aria-pressed',String(+b.dataset.size===settings.size))});
  $('#opt-hc').checked=settings.hc;$('#opt-calm').checked=settings.calm;$('#opt-sound').checked=settings.sound;
}
$('#size-seg').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;settings.size=+b.dataset.size;store.set('ha.settings',settings);applySettings()});
[['opt-hc','hc'],['opt-calm','calm'],['opt-sound','sound']].forEach(function(p){$('#'+p[0]).addEventListener('change',function(e){settings[p[1]]=e.target.checked;store.set('ha.settings',settings);applySettings();if(p[1]==='sound'&&settings.sound)tone(520,.2)})});
$('#a11y-btn').addEventListener('click',function(){var p=$('#a11y'),open=p.hidden;p.hidden=!open;this.setAttribute('aria-expanded',String(open))});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('#a11y').hidden){$('#a11y').hidden=true;$('#a11y-btn').setAttribute('aria-expanded','false');$('#a11y-btn').focus()}});

/* zonas de profundidad */
var ZONES=[
 {n:'Zona de luz',r:'0 – 200 m',bg:'linear-gradient(160deg,#8fe0ee,#46b3d1)',fg:'#06283a',l:'La luz del sol llega completa y hay mucha vida. Aquí viven casi todas las especies de esta app.',v:'tortugas, mantas, tiburón ballena, corales, atunes'},
 {n:'Zona de penumbra',r:'200 – 1 000 m',bg:'linear-gradient(160deg,#2c7da0,#1b5577)',fg:'#ffffff',l:'Llega muy poca luz del sol. Muchos animales producen su propia luz, y a eso se le llama bioluminiscencia.',v:'peces linterna, calamares, medusas'},
 {n:'Zona oscura',r:'1 000 – 4 000 m',bg:'linear-gradient(160deg,#173d63,#0d2440)',fg:'#ffffff',l:'No llega luz del sol. El agua está muy fría y la presión es enorme.',v:'peces pescador, medusas, calamares'},
 {n:'Zona abisal',r:'4 000 – 6 000 m',bg:'linear-gradient(160deg,#0d2440,#08142a)',fg:'#ffffff',l:'Oscuridad total y presión muy alta. Cubre gran parte del fondo del océano.',v:'pepinos de mar, estrellas de mar, gusanos'},
 {n:'Fosas oceánicas',r:'6 000 – 10 900 m',bg:'linear-gradient(160deg,#08142a,#03060f)',fg:'#ffffff',l:'Son los puntos más profundos. La Fosa de las Marianas llega a unos 10 900 metros.',v:'pequeños crustáceos llamados anfípodos'}];
function showZone(i){var z=ZONES[i],d=$('#dive');d.style.setProperty('--dive-bg',z.bg);d.style.setProperty('--dive-fg',z.fg);$('#dive-t').textContent=z.n;$('#dz-r').textContent=z.r;$('#dz-l').textContent=z.l;$('#dz-v').textContent=z.v;$('#dz').setAttribute('aria-valuetext',z.n+', '+z.r)}
$('#dz').addEventListener('input',function(e){showZone(+e.target.value)});showZone(0);

/* fauna */
var ST={CR:['En peligro crítico','danger'],EN:['En peligro','danger'],VU:['Vulnerable','warn'],LC:['Preocupación menor','ok'],AM:['Ecosistema amenazado','warn'],VR:['Depende de la especie','ok']};
var ESP=[
 {id:'ballena',n:'Ballena gris',sci:'Eschrichtius robustus',st:'LC',g:'otros',c:'#5B7C8D',c2:'#B9CBD5',size:'Hasta 14 m de largo',zona:'Zona de luz. Se reproduce en lagunas de Baja California Sur.',
  fact:'Viaja hasta 20 000 km cada año, entre Alaska y las lagunas de Baja California Sur, para tener a sus crías.',threat:'Choques con barcos, enredos en redes y ruido del mar.',help:'En el avistamiento, elige operadores autorizados y mantén la distancia.',
  img:"img/ballenagris.jpg",svg:'<path class="a" d="M14 70C18 46 68 36 116 50c22 6 34 12 48 14l20-16c0 12-2 22-8 28 8 4 12 12 16 22l-24-14c-18 2-30 6-48 12C80 108 20 104 14 70Z"/><path class="b" d="M40 86c30 12 70 12 98 2-26 16-78 18-98-2Z"/><path class="a" d="M82 88 68 112l30-18Z"/><circle class="eye" cx="38" cy="68" r="4"/><g class="w"><circle cx="60" cy="58" r="2"/><circle cx="90" cy="54" r="2.4"/><circle cx="112" cy="58" r="2"/></g>'},
 {id:'tortuga',n:'Tortuga golfina',sci:'Lepidochelys olivacea',st:'VU',g:'otros',c:'#4C8B5C',c2:'#A8D5B0',size:'Caparazón de unos 65 cm',zona:'Zona de luz. Anida en playas del Pacífico mexicano.',
  fact:'Miles de hembras llegan a la vez a desovar en una misma playa. A esto se le llama arribada, como en La Escobilla, Oaxaca.',threat:'Bolsas de plástico que parecen medusas, redes de pesca y luces en la playa.',help:'De noche, no uses luz ni flash en la playa y reduce las bolsas de plástico.',
  img:"img/tortugagolfina.jpg",svg:'<ellipse class="b" cx="62" cy="94" rx="26" ry="8" transform="rotate(-28 62 94)"/><ellipse class="b" cx="136" cy="96" rx="22" ry="7" transform="rotate(24 136 96)"/><ellipse class="b" cx="140" cy="38" rx="30" ry="9" transform="rotate(-28 140 38)"/><circle class="b" cx="168" cy="62" r="15"/><circle class="eye" cx="174" cy="58" r="3"/><path class="a" d="M44 70C44 30 150 30 156 70c0 10-112 10-112 0Z"/><path class="s2" d="M100 36v40M72 44l10 30M128 44l-10 30"/>'},
 {id:'tiburon',n:'Tiburón ballena',sci:'Rhincodon typus',st:'EN',g:'peligro',c:'#3E6FA3',c2:'#C9DDF0',size:'Hasta 12 m de largo',zona:'Zona de luz. Se le ve en Isla Holbox y La Paz.',
  fact:'Es el pez más grande del mundo y se alimenta de plancton. No ataca a las personas.',threat:'Choques con barcos y pesca accidental.',help:'Si lo ves, mantén al menos 3 metros de distancia y no lo toques.',
  img:"img/tiburonballena.jpg",svg:'<path class="a" d="M8 66c32-22 112-24 152-8l32-24-12 30 14 30-36-20C120 92 40 90 8 66Z"/><path class="a" d="M88 48 106 24l10 26Z"/><path class="a" d="m100 80-12 20 36-18Z"/><g class="w"><circle cx="50" cy="62" r="3"/><circle cx="68" cy="56" r="3"/><circle cx="86" cy="64" r="3"/><circle cx="104" cy="58" r="3"/><circle cx="122" cy="66" r="3"/><circle cx="76" cy="72" r="3"/><circle cx="140" cy="62" r="3"/><circle cx="96" cy="72" r="3"/></g><circle class="eye" cx="24" cy="64" r="3.5"/>'},
 {id:'vaquita',n:'Vaquita marina',sci:'Phocoena sinus',st:'CR',g:'peligro',c:'#6F869A',c2:'#D3DEE6',size:'Cerca de 1.5 m de largo',zona:'Zona de luz. Solo vive en el norte del Golfo de California.',
  fact:'Es el mamífero marino más amenazado del mundo. Quedan menos de 10 ejemplares, según las estimaciones recientes.',threat:'Quedar atrapada en redes de pesca ilegales.',help:'Compra pescado legal y de pesca responsable, y comparte su historia.',
  img:"img/vaquitamarina.jpg",svg:'<path class="a" d="M16 68c18-22 84-26 126-12 16 4 28 0 42-12l-6 20 10 18c-16-8-28-8-42-4-46 16-110 14-130-10Z"/><path class="b" d="M30 80c40 12 82 10 110 0-30 16-88 16-110 0Z"/><path class="a" d="M92 48c6-20 22-18 26 2Z"/><path class="a" d="m70 84-10 20 26-16Z"/><circle class="eye" cx="40" cy="64" r="9"/><circle class="b" cx="40" cy="64" r="3"/>'},
 {id:'manta',n:'Manta gigante',sci:'Mobula birostris',st:'EN',g:'peligro',c:'#2F4B6E',c2:'#BBD0E6',size:'Hasta 7 m entre aleta y aleta',zona:'Zona de luz. Se le ve en las islas Revillagigedo.',
  fact:'Parece volar bajo el agua. Visita “estaciones de limpieza” donde peces pequeños le quitan los parásitos.',threat:'Pesca por sus branquias y enredos en redes.',help:'No compres productos de rayas y no las toques al bucear.',
  img:"img/mantagigante.jpg",svg:'<path class="a" d="M100 28c22 24 60 14 94 24-16 22-52 36-82 34l-12 26-12-26C58 88 22 74 6 52c34-10 72 0 94-24Z"/><path class="b" d="M100 52c12 12 12 24 0 32-12-8-12-20 0-32Z"/><path class="s" stroke-width="4" d="M100 100v18"/><circle class="eye" cx="82" cy="46" r="3"/><circle class="eye" cx="118" cy="46" r="3"/>'},
 {id:'coral',n:'Coral',sci:'Anthozoa (pólipos)',st:'AM',g:'otros',c:'#D2613F',c2:'#F6C4A8',size:'Colonias de pólipos de pocos milímetros',zona:'Aguas cálidas y poco profundas, como el Sistema Arrecifal Mesoamericano en Quintana Roo.',
  fact:'Los arrecifes cubren menos del 1 % del fondo marino y dan casa a cerca de la cuarta parte de las especies marinas.',threat:'Calentamiento del agua, blanqueamiento, contaminación y pisotones.',help:'No pises ni toques el coral. Usa ropa con filtro UV o protector solar biodegradable.',
  img:"img/coral.jpg", svg:'<ellipse class="b" cx="100" cy="112" rx="56" ry="8"/><g class="s" stroke-width="9"><path d="M100 112V68M100 92 68 62l-8-28M68 62 44 54M100 82l34-30 8-28M134 52l24-6M100 102l22-20"/></g><g class="b"><circle cx="60" cy="32" r="6"/><circle cx="44" cy="54" r="6"/><circle cx="142" cy="22" r="6"/><circle cx="158" cy="46" r="6"/><circle cx="100" cy="66" r="6"/><circle cx="122" cy="82" r="6"/></g>'},
 {id:'pulpo',n:'Pulpo',sci:'Octopus vulgaris',st:'LC',g:'otros',c:'#B5527A',c2:'#F1C3D6',size:'Hasta 1 m con los brazos extendidos',zona:'Fondos rocosos y arrecifes, desde la orilla hasta cientos de metros.',
  fact:'Tiene tres corazones, sangre azul y miles de ventosas. Es uno de los invertebrados más inteligentes.',threat:'Pesca excesiva y contaminación de los fondos.',help:'Respeta las vedas y compra pulpo solo en temporada permitida.',
  img:"img/pulpo.jpg", svg:'<g class="s" stroke-width="10"><path d="M72 70C48 82 38 98 52 110"/><path d="M84 76c-10 18-14 30-2 38"/><path d="M100 78c0 16 0 28 6 36"/><path d="M116 76c10 18 14 30 4 38"/><path d="M128 70c24 12 34 28 20 40"/></g><ellipse class="a" cx="100" cy="46" rx="36" ry="32"/><circle class="w" cx="86" cy="52" r="8"/><circle class="w" cx="114" cy="52" r="8"/><circle class="eye" cx="88" cy="53" r="4"/><circle class="eye" cx="112" cy="53" r="4"/><g class="b"><circle cx="82" cy="30" r="3"/><circle cx="100" cy="24" r="3"/><circle cx="118" cy="30" r="3"/></g>'},
 {id:'loro',n:'Pez loro',sci:'Familia Scaridae',st:'VR',g:'otros',c:'#17958F',c2:'#A6E3DE',size:'De 30 cm a más de 1 m según la especie',zona:'Arrecifes de coral de aguas cálidas.',
  fact:'Come algas que cubren el coral y expulsa arena fina. Parte de la arena blanca de las playas tropicales viene de peces como él.',threat:'Pesca excesiva en arrecifes.',help:'Compra pescado solo de pesca regulada y evita capturarlo en arrecifes.',
  img:"img/ploro.jpg", svg:'<path class="a" d="M148 64 190 40l-6 24 6 24Z"/><ellipse class="a" cx="94" cy="64" rx="56" ry="34"/><path class="b" d="M60 36c28-22 64-18 78 2-28-8-54-8-78-2Z"/><path class="b" d="M56 88c28 18 68 16 88-4-24 12-60 14-88 4Z"/><path class="b" d="M30 58H18a7 7 0 0 0 0 14h12Z"/><circle class="w" cx="58" cy="56" r="7"/><circle class="eye" cx="56" cy="56" r="3.5"/><path class="s2" d="M80 52q8 6 0 12M98 48q8 6 0 12M116 52q8 6 0 12"/>'}
];
function svgArt(s, cls) {
  return '<svg viewBox="0 0 200 120" class="' + (cls || 'sp-svg') + '" aria-hidden="true" focusable="false" style="--sp:' + s.c + ';--sp2:' + s.c2 + '">' + s.svg + '</svg>';
}

function art(s, cls) {
  var c = cls || 'sp-svg';
  if (!s.img) return svgArt(s, c);
  return '<div class="art-box">' +
    '<img src="' + esc(s.img) + '" alt="' + esc(s.n) + '" class="' + esc(c) + '" loading="lazy" ' +
    'onerror="this.hidden=true;this.nextElementSibling.hidden=false">' +
    '<div hidden>' + svgArt(s, c) + '</div>' +
  '</div>';
}

var faFilter = 'all';

function renderFauna() {
  $('#fa-grid').innerHTML = ESP.filter(function(s) {
    return faFilter === 'all' || s.g === faFilter;
  }).map(function(s) {
    var st = ST[s.st];
    return '<article class="card sp-card" data-id="' + s.id + '">' +
      '<div class="sp-art">' + art(s) + '</div>' +
      '<div class="sp-body">' +
      '<h3>' + s.n + '</h3>' +
      '<p class="sci">' + s.sci + '</p>' +
      '<p><span class="chip ' + st[1] + '">' + st[0] + '</span></p>' +
      '<p>' + s.fact + '</p>' +
      '<div class="row">' + listenBtn() + '<button type="button" class="btn sm" data-more aria-expanded="false" aria-controls="m-' + s.id + '">Ver más</button></div>' +
      '<dl class="more" id="m-' + s.id + '" hidden>' +
        '<div><dt>Tamaño</dt><dd>' + s.size + '</dd></div>' +
        '<div><dt>Dónde vive</dt><dd>' + s.zona + '</dd></div>' +
        '<div><dt>Qué la amenaza</dt><dd>' + s.threat + '</dd></div>' +
        '<div><dt>Cómo ayudar</dt><dd>' + s.help + '</dd></div>' +
      '</dl>' +
      '</div></article>';
  }).join('');
}
$('#fa-filters').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;faFilter=b.dataset.f;$$('#fa-filters button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});renderFauna();announce($$('#fa-grid .sp-card').length+' especies')});
$('#fa-grid').addEventListener('click',function(e){
  var card=e.target.closest('.sp-card');if(!card)return;var s=ESP.filter(function(x){return x.id===card.dataset.id})[0];
  if(e.target.closest('[data-say]')){speak(s.n+'. '+s.fact+' Amenaza: '+s.threat+' Cómo ayudar: '+s.help);return}
  var b=e.target.closest('[data-more]');if(b){var d=$('#m-'+s.id),open=d.hidden;d.hidden=!open;b.setAttribute('aria-expanded',String(open));b.textContent=open?'Ver menos':'Ver más';
    var m0=me();if(open&&m0&&m0.seen.indexOf(s.id)<0){m0.seen.push(s.id);save()}}
});

/* resultados */
var GM={'memorama-4':{l:'Memorama de 4 pares',low:true,u:'intentos'},'memorama-6':{l:'Memorama de 6 pares',low:true,u:'intentos'},quiz:{l:'Preguntas',u:'aciertos'},residuos:{l:'Separar residuos',u:'aciertos'},patron:{l:'Patrón de olas',u:'pasos'},rescate:{l:'Rescate del océano',u:'puntos'},'eval-antes':{l:'Evaluación de antes',u:'aciertos'},'eval-despues':{l:'Evaluación de después',u:'aciertos'}};
function addResult(g,s,m){var p=me();if(!p)return;p.results.push({t:Date.now(),g:g,s:s,m:m||null});save()}

/* juegos */
var gid=0;
var activeGameCleanup=null;
function stage(){return $('#stage')}
function leaveGame(){if(activeGameCleanup){activeGameCleanup();activeGameCleanup=null}gid++;stage().hidden=true;stage().innerHTML='';$('#hub').hidden=false;try{speechSynthesis.cancel()}catch(e){}}
function openStage(title,body){
  $('#hub').hidden=true;var s=stage();s.hidden=false;s.className='stage';
  s.innerHTML='<div class="row" style="justify-content:space-between"><h2>'+title+'</h2><button type="button" class="btn ghost sm" data-back>Volver a los juegos</button></div><div id="gbody" class="stack">'+body+'</div>';
  return $('#gbody')
}
$('#hub').addEventListener('click',function(e){var b=e.target.closest('[data-g]');if(!b)return;gid++;({memorama:gameMemory,quiz:gameQuiz,residuos:gameSort,patron:gamePattern,rescate:gameRescue})[b.dataset.g]();stage().scrollIntoView({block:'start'});var h=$('#stage h2');if(h){h.tabIndex=-1;h.focus()}});
stage().addEventListener('click',function(e){if(e.target.closest('[data-back]')){leaveGame();$('#hub button').focus()}});

/* Memorama */
function gameMemory(){
  var g=openStage('Memorama del mar','<p>Une cada ilustración con su nombre. Elige cuántos pares quieres.</p><div class="row"><button type="button" class="btn" data-n="4">4 pares (fácil)</button><button type="button" class="btn ghost" data-n="6">6 pares</button></div>');
  g.addEventListener('click',function(e){var b=e.target.closest('[data-n]');if(b)playMemory(+b.dataset.n)});
}
function playMemory(n){
  var my=gid,g=$('#gbody'),sp=shuffle(ESP).slice(0,n),cards=[];
  sp.forEach(function(s){cards.push({sp:s,kind:'img'});cards.push({sp:s,kind:'name'})});cards=shuffle(cards);
  var first=null,lock=false,moves=0,found=0;
  g.innerHTML='<p id="mstat" class="muted">Intentos: 0 · Parejas: 0 de '+n+'</p><div class="mgrid" id="mgrid"></div>';
  var grid=$('#mgrid');
  cards.forEach(function(c,i){var b=document.createElement('button');b.type='button';b.className='mcard';b.dataset.i=i;grid.appendChild(b);paint(i)});
  function paint(i){var c=cards[i],b=grid.children[i];b.classList.toggle('open',!!c.open&&!c.done);b.classList.toggle('done',!!c.done);
    if(!c.open&&!c.done){b.innerHTML='<span class="back" aria-hidden="true">~</span>';b.setAttribute('aria-label','Carta '+(i+1)+', boca abajo')}
    else{b.innerHTML=(c.kind==='img'?art(c.sp,'sp-svg'):'<span>'+c.sp.n+'</span>')+(c.done?'<span class="tick">✓ Pareja</span>':'');
      b.setAttribute('aria-label','Carta '+(i+1)+': '+(c.kind==='img'?'ilustración de ':'nombre ')+c.sp.n+(c.done?', pareja encontrada':''))}}
  function stat(){$('#mstat').textContent='Intentos: '+moves+' · Parejas: '+found+' de '+n}
  grid.addEventListener('click',function(e){
    var b=e.target.closest('.mcard');if(!b||lock||my!==gid)return;var i=+b.dataset.i,c=cards[i];if(c.open||c.done)return;
    c.open=true;paint(i);tone(380+i*12,.15);
    if(first===null){first=i;return}
    moves++;var a=cards[first],f=first;first=null;
    if(a.sp===c.sp){a.done=c.done=true;found++;paint(f);paint(i);stat();tone(660,.25);buzz(40);announce('Pareja encontrada: '+c.sp.n);
      if(found===n){addResult('memorama-'+n,moves);g.insertAdjacentHTML('beforeend','<div class="fb" role="status"><strong>¡Lo lograste!</strong>Encontraste todas las parejas en '+moves+' intentos.</div><div class="row"><button type="button" class="btn" data-n="'+n+'">Jugar otra vez</button><button type="button" class="btn ghost" data-back>Volver a los juegos</button></div>');announce('Terminaste el memorama en '+moves+' intentos')}
    }else{lock=true;stat();tone(200,.3,'triangle');announce('No coinciden. Intenta de nuevo');
      setTimeout(function(){if(my!==gid)return;a.open=false;c.open=false;paint(f);paint(i);lock=false},1400)}
  });
}

/* Preguntas (la primera opción es la correcta; se mezclan al mostrar) */
var QZ=[
 {q:'¿Cuántos corazones tiene un pulpo?',o:['Tres','Uno','Cinco'],w:'El pulpo tiene tres corazones: dos para las branquias y uno para el resto del cuerpo.'},
 {q:'¿Qué expulsa el pez loro cuando come coral y algas?',o:['Arena fina','Burbujas de colores','Perlas'],w:'Su pico muele el coral y expulsa arena fina, que ayuda a formar playas.'},
 {q:'Ves una tortuga marina desovando de noche. ¿Qué haces?',o:['La observo de lejos, sin luz ni flash','La alumbro con mi linterna','La toco para ayudarla'],w:'La luz y el ruido la asustan y pueden hacer que regrese al mar sin poner sus huevos.'},
 {q:'¿Qué es el blanqueamiento del coral?',o:['Cuando pierde su color por estrés, como el calor del agua','Cuando nace blanco','Cuando lo lavan con jabón'],w:'Con agua demasiado caliente, el coral expulsa las algas que le dan color y puede morir.'},
 {q:'¿Qué hace la ballena gris cada año?',o:['Viaja miles de kilómetros a lagunas de México para tener crías','Se queda siempre en el mismo lugar','Vive en agua dulce'],w:'Sale de Alaska y llega a lagunas de Baja California Sur, un viaje de hasta 20 000 km ida y vuelta.'},
 {q:'¿Cuál es el pez más grande del mundo?',o:['El tiburón ballena','El atún','El pez loro'],w:'El tiburón ballena mide hasta 12 metros y solo come plancton.'},
 {q:'¿Qué objeto es de los más comunes en las playas del mundo?',o:['La colilla de cigarro','Las conchas','Las piedras'],w:'Las colillas tienen plástico y tardan años en degradarse. Son de lo que más se recoge en las limpiezas.'},
 {q:'¿Quién limpia a las mantas en las “estaciones de limpieza”?',o:['Peces pequeños que comen sus parásitos','Las personas','Las olas'],w:'Es una ayuda mutua: los peces se alimentan y la manta queda libre de parásitos.'},
 {q:'La vaquita marina está en peligro crítico. ¿Qué la amenaza más?',o:['Quedar atrapada en redes de pesca ilegales','El frío','Los tiburones'],w:'Las redes ilegales atrapan a las vaquitas sin que puedan salir a respirar.'},
 {q:'¿Qué puedes hacer en casa para cuidar el mar?',o:['Usar menos plástico desechable y no tirar basura','Tirar el aceite por el desagüe','Usar más bolsas de plástico'],w:'Lo que tiras en la calle y en el drenaje puede llegar al mar por ríos y lluvias.'}];
var EV=[
 {q:'¿Qué parte del planeta cubre el mar?',o:['Cerca de las tres cuartas partes','Cerca de una décima parte','Cerca de la mitad de un continente']},
 {q:'¿De qué se alimenta el tiburón ballena?',o:['Plancton','Personas','Tortugas']},
 {q:'¿Qué animal vive solo en el norte del Golfo de California?',o:['La vaquita marina','La ballena azul','El delfín nariz de botella']},
 {q:'¿Qué puede pasar si una tortuga se come una bolsa de plástico?',o:['Puede enfermar o morir','Se hace más fuerte','No le pasa nada']},
 {q:'¿Qué haces con una botella de plástico vacía?',o:['La llevo al contenedor de reciclaje','La dejo en la arena','La entierro']},
 {q:'¿Qué es el coral?',o:['Un grupo de animales pequeños que forma colonias','Una planta del fondo','Una roca de colores']},
 {q:'Si ves una ballena o una manta, ¿cómo te comportas?',o:['Mantengo distancia y no la toco','Me acerco para tocarla','La persigo para tomar una foto']},
 {q:'¿Para qué sirve limpiar una playa?',o:['Para que la basura no llegue al mar y dañe a los animales','Solo para que se vea bonita','No sirve de nada']}];
function runQuiz(g,qs,opts){
  var my=gid,i=0,score=0;
  function show(){
    var q=qs[i],os=shuffle(q.o.map(function(t,k){return {t:t,ok:k===0}}));
    g.innerHTML='<div><p class="muted" id="qn">Pregunta '+(i+1)+' de '+qs.length+'</p><div class="bar" aria-hidden="true"><span style="width:'+(i/qs.length*100)+'%"></span></div></div>'+
      '<h3 style="font-size:1.5rem">'+q.q+'</h3><div>'+listenBtn()+'</div><div class="opts" role="group" aria-label="Opciones">'+os.map(function(o,k){return '<button type="button" class="opt" data-k="'+k+'"><span class="L" aria-hidden="true">'+'ABC'[k]+'</span><span>'+o.t+'</span><span class="st"></span></button>'}).join('')+'</div><div id="qfb" aria-live="polite"></div>';
    var btns=$$('.opt',g);
    g.onclick=function(e){
      if(my!==gid)return;
      if(e.target.closest('[data-say]')){speak(q.q+' '+os.map(function(o,k){return 'Opción '+'ABC'[k]+': '+o.t}).join('. '));return}
      var b=e.target.closest('.opt');if(!b||b.disabled)return;var o=os[+b.dataset.k];
      btns.forEach(function(x){x.disabled=true});
      if(o.ok)score++;
      if(opts.reveal){
        btns.forEach(function(x,k){if(os[k].ok){x.classList.add('right');x.querySelector('.st').textContent='✓ Correcta'}});
        if(!o.ok){b.classList.add('wrong');b.querySelector('.st').textContent='✗ Tu respuesta'}
        tone(o.ok?660:220,.3,o.ok?'sine':'triangle');buzz(o.ok?40:[60,40,60]);
        $('#qfb',g).innerHTML='<div class="fb"><strong>'+(o.ok?'¡Correcto!':'Casi. Ahora ya lo sabes.')+'</strong>'+q.w+'</div>';
      }else{tone(440,.15);$('#qfb',g).innerHTML='<div class="fb"><strong>Respuesta guardada.</strong></div>'}
      $('#qfb',g).insertAdjacentHTML('beforeend','<div class="row" style="margin-top:.8rem"><button type="button" class="btn" id="qnext">'+(i+1<qs.length?'Siguiente pregunta':'Ver resultado')+'</button></div>');
      $('#qnext',g).focus();
      $('#qnext',g).onclick=function(){i++;if(i<qs.length)show();else finish()};
    };
  }
  function finish(){
    opts.done(score,qs.length);
    if(opts.onContinue){g.onclick=null;opts.onContinue();return}
    var msg=score===qs.length?'¡Perfecto!':score>=qs.length*.6?'¡Muy bien!':'Sigue aprendiendo, ya vas avanzando.';
    g.onclick=null;
    g.innerHTML='<div class="fb" role="status"><strong>'+msg+'</strong>Acertaste '+score+' de '+qs.length+'.</div>'+(opts.after||'');
    announce('Resultado: '+score+' de '+qs.length);
  }
  show();
}
function gameQuiz(){
  var g=openStage('¿Cuánto sabes del mar?','');
  runQuiz(g,shuffle(QZ).slice(0,5),{reveal:true,done:function(s,m){addResult('quiz',s,m);tone(s===m?784:520,.4)},after:'<div class="row"><button type="button" class="btn" id="again">Jugar otra vez</button><button type="button" class="btn ghost" data-back>Volver a los juegos</button></div>'});
  g.addEventListener('click',function(e){if(e.target.closest('#again')){gid++;gameQuiz()}});
}

/* Separar residuos */
var BINS=[{id:'r',n:'Reciclar',ic:'♻'},{id:'o',n:'Orgánico',ic:'🌱'},{id:'x',n:'No reciclable',ic:'🗑'}];
var ITEMS=[
 {e:'🥤',n:'Botella de plástico vacía',b:'r',w:'El plástico limpio se recicla y así no llega al mar.'},
 {e:'🥫',n:'Lata de aluminio',b:'r',w:'El metal se recicla muchas veces sin perder calidad.'},
 {e:'🍾',n:'Botella de vidrio',b:'r',w:'El vidrio se recicla una y otra vez. Que lo recoja un adulto.'},
 {e:'📰',n:'Periódico limpio',b:'r',w:'El papel limpio y seco se recicla.'},
 {e:'🍌',n:'Cáscara de plátano',b:'o',w:'Los restos de fruta se convierten en composta.'},
 {e:'🍎',n:'Resto de manzana',b:'o',w:'Es orgánico: se descompone rápido y sirve de abono.'},
 {e:'🥚',n:'Cascarón de huevo',b:'o',w:'Los cascarones van a la composta.'},
 {e:'🍃',n:'Hojas secas',b:'o',w:'Las hojas secas se vuelven tierra para las plantas.'},
 {e:'🚬',n:'Colilla de cigarro',b:'x',w:'Tiene plástico y es de lo que más se encuentra en las playas.'},
 {e:'🍟',n:'Empaque de papas fritas',b:'x',w:'Tiene capas de plástico y aluminio pegadas, y no se puede reciclar.'},
 {e:'🪥',n:'Cepillo de dientes de plástico',b:'x',w:'Mezcla varios materiales y no se recicla en la mayoría de los lugares.'},
 {e:'🧻',n:'Pañuelo desechable usado',b:'x',w:'Por estar sucio no se recicla. Tíralo en la basura.'}];
function gameSort(){
  var g=openStage('Separa los residuos','');var items=shuffle(ITEMS).slice(0,8),i=0,score=0,my=gid;
  function show(){
    var it=items[i];
    g.innerHTML='<div><p class="muted">Objeto '+(i+1)+' de '+items.length+'</p><div class="bar" aria-hidden="true"><span style="width:'+(i/items.length*100)+'%"></span></div></div>'+
     '<div class="item-big"><span class="em" aria-hidden="true">'+it.e+'</span><b>'+it.n+'</b>'+listenBtn()+'</div><p><strong>¿A dónde va?</strong></p>'+
     '<div class="bins">'+BINS.map(function(b){return '<button type="button" class="bin" data-b="'+b.id+'"><span class="ic" aria-hidden="true">'+b.ic+'</span>'+b.n+'</button>'}).join('')+'</div><div id="sfb" aria-live="polite"></div>';
    g.onclick=function(e){
      if(my!==gid)return;
      if(e.target.closest('[data-say]')){speak(it.n+'. ¿A dónde va? Reciclar, orgánico, o no reciclable.');return}
      var b=e.target.closest('.bin');if(!b||b.disabled)return;var ok=b.dataset.b===it.b;if(ok)score++;
      $$('.bin',g).forEach(function(x){x.disabled=true;if(x.dataset.b===it.b){x.style.borderWidth='4px';x.style.borderColor='var(--good)'}});
      if(!ok){b.style.borderStyle='dashed';b.style.borderColor='var(--bad)'}
      tone(ok?660:220,.3,ok?'sine':'triangle');buzz(ok?40:[60,40,60]);
      var right=BINS.filter(function(x){return x.id===it.b})[0].n;
      $('#sfb',g).innerHTML='<div class="fb"><strong>'+(ok?'¡Correcto!':'Casi. Va en: '+right+'.')+'</strong>'+it.w+'</div><div class="row" style="margin-top:.8rem"><button type="button" class="btn" id="snext">'+(i+1<items.length?'Siguiente objeto':'Ver resultado')+'</button></div>';
      $('#snext',g).focus();$('#snext',g).onclick=function(){i++;if(i<items.length)show();else end()};
    };
  }
  function end(){addResult('residuos',score,items.length);tone(score>=7?784:520,.4);g.onclick=function(e){if(e.target.closest('#again')){gid++;gameSort()}};
    g.innerHTML='<div class="fb" role="status"><strong>'+(score>=7?'¡Playa limpia!':'Buen intento.')+'</strong>Clasificaste bien '+score+' de '+items.length+' objetos.</div><div class="row"><button type="button" class="btn" id="again">Jugar otra vez</button><button type="button" class="btn ghost" data-back>Volver a los juegos</button></div>';announce('Clasificaste bien '+score+' de '+items.length)}
  show();
}

/* Patrón de olas */
var PAT=[{n:'Tortuga',f:262,c:'--p1',s:'<circle cx="30" cy="30" r="22"/>'},{n:'Pulpo',f:330,c:'--p2',s:'<rect x="9" y="9" width="42" height="42" rx="6"/>'},{n:'Ballena',f:392,c:'--p3',s:'<path d="M30 7 54 51H6Z"/>'},{n:'Coral',f:523,c:'--p4',s:'<path d="M30 5l6.5 17.500L55 23.500 40.500 35l5 18L30 43 14.500 53l5-18L5 23.500l18.500-1Z"/>'}];
function gamePattern(){
  var g=openStage('Patrón de olas','<p>Mira, escucha y repite el patrón en el mismo orden. Cada figura tiene su forma, su color, su nombre y su sonido.</p><div class="row"><button type="button" class="btn" data-sp="900">Empezar (lento)</button><button type="button" class="btn ghost" data-sp="600">Empezar (normal)</button></div>');
  g.addEventListener('click',function(e){var b=e.target.closest('[data-sp]');if(b)playPattern(+b.dataset.sp)});
}
function gameRescue(){
  var g=openStage('Rescate del océano','<p>Usa las flechas o los controles para mover a la guardiana. Pulsa espacio o “Limpiar” para lanzar una burbuja y retirar los residuos. Evita que te toquen; llega a 10 puntos para ganar.</p>'+
    '<div class="rescue-game"><p class="muted" id="rescue-score" aria-live="polite">Puntos: 0 · Meta: 10</p><canvas class="rescue-canvas" id="rescue-canvas" width="400" height="400" role="img" aria-label="Juego del océano. Usa las flechas para moverte y espacio para limpiar residuos."></canvas>'+
    '<div class="rescue-controls" aria-label="Controles del juego"><div class="rescue-pad" aria-label="Mover a la guardiana">'+
    '<button type="button" data-move="up" aria-label="Mover arriba">↑</button><button type="button" data-move="left" aria-label="Mover a la izquierda">←</button><button type="button" data-move="down" aria-label="Mover abajo">↓</button><button type="button" data-move="right" aria-label="Mover a la derecha">→</button></div>'+
    '<button type="button" class="rescue-fire" data-fire>Limpiar<br>●</button></div><p class="muted" id="rescue-status" role="status">¡A limpiar el océano!</p></div>');
  var canvas=$('#rescue-canvas',g),ctx=canvas.getContext('2d'),scoreEl=$('#rescue-score',g),status=$('#rescue-status',g);
  var my=gid,running=true,score=0,last=0,lastShot=0,keys={},shots=[],player={x:38,y:200,r:17};
  var trash=[{x:150,y:60,r:18,type:0},{x:300,y:215,r:19,type:1}],bubbles=[];
  for(var i=0;i<12;i++)bubbles.push({x:Math.random()*400,y:Math.random()*400,r:2+Math.random()*4,s:1+Math.random()*2});
  function resetTrash(t){t.x=40+Math.random()*330;t.y=-20-Math.random()*130}
  function fire(){
    if(!running||Date.now()-lastShot<280)return;
    lastShot=Date.now();shots.push({x:player.x+16,y:player.y,v:8});tone(520,.12);
  }
  function keyDown(e){
    var k=e.key.toLowerCase(),map={arrowup:'up',w:'up',arrowdown:'down',s:'down',arrowleft:'left',a:'left',arrowright:'right',d:'right'};
    if(map[k]){keys[map[k]]=true;e.preventDefault()}
    if(k===' '||k==='spacebar'){e.preventDefault();if(!e.repeat)fire()}
  }
  function keyUp(e){
    var k=e.key.toLowerCase(),map={arrowup:'up',w:'up',arrowdown:'down',s:'down',arrowleft:'left',a:'left',arrowright:'right',d:'right'};
    if(map[k])keys[map[k]]=false;
  }
  function pointerDown(e){
    var b=e.target.closest('[data-move],[data-fire]');if(!b)return;
    e.preventDefault();
    if(b.hasAttribute('data-fire'))fire();else keys[b.dataset.move]=true;
    if(b.setPointerCapture&&e.pointerId!==undefined)b.setPointerCapture(e.pointerId);
  }
  function pointerUp(e){var b=e.target.closest('[data-move]');if(b)keys[b.dataset.move]=false}
  function cleanup(){
    running=false;document.removeEventListener('keydown',keyDown);document.removeEventListener('keyup',keyUp);
    g.removeEventListener('pointerdown',pointerDown);g.removeEventListener('pointerup',pointerUp);
    g.removeEventListener('pointercancel',pointerUp);g.removeEventListener('lostpointercapture',pointerUp);
    keys={};
  }
  activeGameCleanup=cleanup;
  document.addEventListener('keydown',keyDown);document.addEventListener('keyup',keyUp);
  g.addEventListener('pointerdown',pointerDown);g.addEventListener('pointerup',pointerUp);
  g.addEventListener('pointercancel',pointerUp);g.addEventListener('lostpointercapture',pointerUp);
  g.addEventListener('click',function(e){
    if(e.target.closest('[data-restart]')){
      cleanup();activeGameCleanup=null;gid++;gameRescue();
    }
  });
  function circle(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
  function drawTrash(t){
    ctx.save();ctx.translate(t.x,t.y);
    if(t.type===0){
      ctx.fillStyle='#F3A712';ctx.beginPath();ctx.moveTo(-12,-13);ctx.lineTo(12,-13);ctx.lineTo(16,12);ctx.lineTo(-16,12);ctx.closePath();ctx.fill();
      ctx.fillStyle='#FFF3D1';ctx.fillRect(-8,-8,16,3);ctx.fillRect(-8,0,16,3);
    }else{
      ctx.fillStyle='#E8F0F2';ctx.beginPath();ctx.moveTo(-14,-10);ctx.lineTo(-8,-18);ctx.lineTo(8,-18);ctx.lineTo(14,-10);ctx.lineTo(12,13);ctx.quadraticCurveTo(0,20,-12,13);ctx.closePath();ctx.fill();
      ctx.fillStyle='#D84A37';ctx.fillRect(-10,-5,20,7);
    }
    ctx.restore();
  }
  function draw(){
    var grad=ctx.createLinearGradient(0,0,0,400);grad.addColorStop(0,'#1685a5');grad.addColorStop(1,'#063451');ctx.fillStyle=grad;ctx.fillRect(0,0,400,400);
    ctx.fillStyle='rgba(190,245,255,.13)';ctx.beginPath();ctx.ellipse(80,340,120,24,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(320,375,150,30,0,0,Math.PI*2);ctx.fill();
    bubbles.forEach(function(b){circle(b.x,b.y,b.r,'rgba(210,250,255,.65)')});
    trash.forEach(drawTrash);
    shots.forEach(function(s){circle(s.x,s.y,7,'#C9FAFF');circle(s.x,s.y,3,'#FFFFFF')});
    ctx.fillStyle='#F2C94C';ctx.beginPath();ctx.moveTo(player.x-15,player.y);ctx.lineTo(player.x-25,player.y-10);ctx.lineTo(player.x-25,player.y+10);ctx.closePath();ctx.fill();
    ctx.fillStyle='#E5F4F7';ctx.fillRect(player.x-9,player.y-13,19,27);circle(player.x,player.y-17,12,'#FFD5AE');circle(player.x+2,player.y-18,8,'#75D5E8');
    ctx.fillStyle='#E5F4F7';ctx.fillRect(player.x-16,player.y-5,6,17);ctx.fillStyle='#164D67';ctx.fillRect(player.x-13,player.y+10,7,9);ctx.fillRect(player.x+5,player.y+10,7,9);
    ctx.fillStyle='#FFFFFF';ctx.font='bold 17px sans-serif';ctx.fillText('RESCATA EL MAR',12,26);
    if(!running&&score>=10){ctx.fillStyle='rgba(2,31,49,.78)';ctx.fillRect(0,0,400,400);ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.font='bold 38px sans-serif';ctx.fillText('¡Ganaste!',200,190);ctx.font='bold 24px sans-serif';ctx.fillText('¡El océano está más limpio!',200,230);ctx.textAlign='start'}
  }
  function frame(now){
    if(!running||my!==gid)return;
    var dt=Math.min((now-last)/16.67||1,2);last=now;
    if(keys.up)player.y-=4.5*dt;if(keys.down)player.y+=4.5*dt;
    if(keys.left)player.x-=4.5*dt;if(keys.right)player.x+=4.5*dt;
    player.x=Math.max(20,Math.min(380,player.x));player.y=Math.max(25,Math.min(380,player.y));
    bubbles.forEach(function(b){b.x+=b.s*dt;if(b.x>405){b.x=-5;b.y=Math.random()*400}});
    shots.forEach(function(s){s.x+=s.v*dt});
    shots=shots.filter(function(s){return s.x<420});
    trash.forEach(function(t){
      if(!running)return;
      t.y+=2.2*dt;if(t.y>420)resetTrash(t);
      if(Math.hypot(t.x-player.x,t.y-player.y)<t.r+player.r){
        score--;resetTrash(t);scoreEl.textContent='Puntos: '+score+' · Meta: 10';status.textContent='¡Cuidado! Un residuo te tocó. Puntos: '+score;tone(180,.2,'triangle');buzz([50,30,50]);announce(status.textContent);
      }
      for(var j=shots.length-1;j>=0;j--){
        if(Math.hypot(t.x-shots[j].x,t.y-shots[j].y)<t.r+8){
          shots.splice(j,1);score++;resetTrash(t);scoreEl.textContent='Puntos: '+score+' · Meta: 10';status.textContent='¡Residuo retirado! Puntos: '+score;tone(660,.18);buzz(35);announce(status.textContent);
          if(score>=10){
            running=false;cleanup();activeGameCleanup=null;addResult('rescate',score,10);status.textContent='¡Ganaste! Limpiaste el océano y alcanzaste 10 puntos.';tone(784,.4);draw();
            g.insertAdjacentHTML('beforeend','<div class="fb" role="status"><strong>¡Ganaste!</strong>Limpiaste el océano y conseguiste '+score+' puntos.</div><div class="row"><button type="button" class="btn" data-restart>Jugar otra vez</button><button type="button" class="btn ghost" data-back>Volver a los juegos</button></div>');
            return;
          }
          break;
        }
      }
    });
    draw();requestAnimationFrame(frame);
  }
  draw();requestAnimationFrame(frame);
}
async function playPattern(speed){
  var my=gid,g=$('#gbody'),seq=[],pos=0,accept=false;
  g.innerHTML='<div class="cap" id="pcap" aria-hidden="true">Prepárate</div><div class="pgrid">'+PAT.map(function(p,i){return '<button type="button" class="pbtn" data-p="'+i+'" style="--pc:var('+p.c+')" disabled><svg viewBox="0 0 60 60" aria-hidden="true">'+p.s+'</svg>'+p.n+'</button>'}).join('')+'</div><p class="muted" id="pinfo" style="text-align:center">Patrón de 1 paso</p>';
  var btns=$$('.pbtn',g);
  function light(i,on){btns[i].classList.toggle('lit',on)}
  async function flash(i){light(i,true);$('#pcap').textContent=PAT[i].n;tone(PAT[i].f,speed/1000*.8);buzz(60);await sleep(speed*.75);light(i,false);$('#pcap').textContent='';await sleep(speed*.25)}
  async function round(){
    seq.push(Math.floor(Math.random()*4));pos=0;accept=false;btns.forEach(function(b){b.disabled=true});
    $('#pinfo').textContent='Patrón de '+seq.length+(seq.length===1?' paso':' pasos');$('#pcap').textContent='Mira y escucha';announce('Mira y escucha. Patrón de '+seq.length+' pasos');
    await sleep(900);
    for(var k=0;k<seq.length;k++){if(my!==gid)return;await flash(seq[k])}
    if(my!==gid)return;accept=true;btns.forEach(function(b){b.disabled=false});$('#pcap').textContent='Tu turno';announce('Tu turno');
  }
  g.onclick=async function(e){
    var b=e.target.closest('[data-p]');if(!b||!accept||my!==gid)return;var i=+b.dataset.p;
    light(i,true);tone(PAT[i].f,.3);buzz(40);$('#pcap').textContent=PAT[i].n;setTimeout(function(){light(i,false)},250);
    if(i===seq[pos]){pos++;if(pos===seq.length){accept=false;btns.forEach(function(x){x.disabled=true});
        if(seq.length>=8){end(true);return}
        $('#pcap').textContent='¡Bien!';tone(784,.3);announce('Correcto');await sleep(900);if(my===gid)round()}}
    else{accept=false;btns.forEach(function(x){x.disabled=true});tone(180,.5,'sawtooth');buzz([80,40,80]);end(false)}
  };
  function end(win){var best=win?seq.length:seq.length-1;addResult('patron',best);
    $('#pcap').textContent=win?'¡Lo lograste!':'Casi';
    g.insertAdjacentHTML('beforeend','<div class="fb" role="status"><strong>'+(win?'¡Completaste 8 pasos!':'Llegaste a '+best+(best===1?' paso':' pasos')+'.')+'</strong>El patrón correcto era: '+seq.map(function(k){return PAT[k].n}).join(', ')+'.</div><div class="row"><button type="button" class="btn" data-sp="'+speed+'">Jugar otra vez</button><button type="button" class="btn ghost" data-back>Volver a los juegos</button></div>');
    announce(win?'Completaste 8 pasos':'Llegaste a '+best+' pasos')}
  round();
}

/* campañas */
var ESTADOS=['Baja California','Baja California Sur','Sonora','Sinaloa','Nayarit','Jalisco','Colima','Michoacán','Guerrero','Oaxaca','Chiapas','Tamaulipas','Veracruz','Tabasco','Campeche','Yucatán','Quintana Roo'];
var MATS=['Guantes','Bolsas resistentes','Botes o costales','Agua para beber','Protector solar y gorra','Botiquín','Báscula para pesar'];
var ROLES=['Coordinación','Registro de kilos','Primeros auxilios','Actividades con niñas y niños','Voluntario o voluntaria'];
$('#c-state').innerHTML=ESTADOS.map(function(s){return '<option'+(s==='Quintana Roo'?' selected':'')+'>'+s+'</option>'}).join('');
$('#c-mats').innerHTML=MATS.map(function(m,i){return '<label><input type="checkbox" name="mat" value="'+m+'"'+(i<4?' checked':'')+'> '+m+'</label>'}).join('');
function roleOpts(){return ROLES.map(function(r){return '<option>'+r+'</option>'}).join('')}
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
(function(){var d=new Date();$('#c-date').min=iso(d);d.setDate(d.getDate()+(((6-d.getDay()+7)%7)||7));$('#c-date').value=iso(d)})();
function fmtDate(s){if(!s)return '';var p=s.split('-');try{return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}catch(e){return s}}
function shareText(c){return ['🌊 '+c.name,'📍 '+c.beach+', '+c.state,'📅 '+fmtDate(c.date)+(c.time?', '+c.time+' h':''),'Punto de encuentro: '+(c.meet||'por confirmar'),'Cupo: '+c.cap+' voluntarios','Lleva: '+(c.mats.length?c.mats.join(', '):'ropa cómoda y ganas de ayudar'),(c.contact?'Contacto: '+c.contact:''),'Organiza: '+(c.owner||'Hogar Azul')+'. ¡Ayúdanos a cuidar el mar!'].filter(Boolean).join('\n')}
var SAMPLE={id:'ej',name:'Limpiemos Playa Norte',beach:'Playa Norte',state:'Quintana Roo',date:'',time:'08:00',meet:'Entrada principal de la playa',cap:30,contact:'',mats:['Guantes','Bolsas resistentes','Botes o costales','Agua para beber'],owner:'Tu código',parts:[{a:'P-01',r:'Coordinación',p:true},{a:'P-02',r:'Registro de kilos',p:false}],done:null};
function campCard(c,sample){
  var d=c.done,ps=c.parts||[],lock=sample||d;
  var plist=ps.length?ps.map(function(x,i){return '<div class="prow"><label><input type="checkbox" data-act="present" data-i="'+i+'"'+(x.p?' checked':'')+(lock?' disabled':'')+' aria-label="Asistió: '+esc(x.a)+'"> Asistió</label><strong>'+esc(x.a)+'</strong><span class="chip">'+esc(x.r)+'</span>'+(lock?'':'<button type="button" class="btn ghost sm" data-act="rmp" data-i="'+i+'">Quitar</button>')+'</div>'}).join(''):'<p class="muted">Aún no hay participantes.</p>';
  return '<article class="card camp" data-id="'+c.id+'"><div class="camp-h"><h3>'+esc(c.name)+'</h3>'+(sample?'<span class="chip">Ejemplo</span>':'<span class="chip '+(d?'ok':'')+'">'+(d?'Realizada':'Próxima')+'</span>')+'</div>'+
   '<dl class="kv"><dt>Organiza</dt><dd>'+esc(c.owner||'')+'</dd><dt>Dónde</dt><dd>'+esc(c.beach)+', '+esc(c.state)+'</dd><dt>Cuándo</dt><dd>'+esc(sample?'Elige una fecha en el formulario':fmtDate(c.date))+(c.time?', '+esc(c.time)+' h':'')+'</dd><dt>Encuentro</dt><dd>'+esc(c.meet||'Por confirmar')+'</dd><dt>Voluntarios</dt><dd>'+ps.length+' de '+c.cap+'</dd><dt>Se necesita</dt><dd>'+(c.mats.length?esc(c.mats.join(', ')):'Ropa cómoda')+'</dd>'+(c.contact?'<dt>Contacto</dt><dd>'+esc(c.contact)+'</dd>':'')+'</dl>'+
   '<div class="stack" style="gap:.5rem"><p class="muted" style="font-weight:700">Participantes y roles</p><div class="plist">'+plist+'</div>'+
   (lock?'':'<form class="mini" data-act="addp" novalidate><div class="fld"><label for="pa-'+c.id+'">Código o apodo</label><input type="text" id="pa-'+c.id+'" maxlength="24" autocomplete="off"></div><div class="fld"><label for="pr-'+c.id+'">Rol</label><select id="pr-'+c.id+'">'+roleOpts()+'</select></div><button class="btn ghost sm" type="submit">Agregar</button></form>')+'</div>'+
   (d?'<p><strong>Resultado:</strong> '+d.kg+' kg en total ('+d.kr+' kg reciclable, '+d.ko+' kg orgánico, '+d.kx+' kg no reciclable) con '+d.people+' persona(s) asistente(s).'+(d.obs?' Observaciones: '+esc(d.obs):'')+'</p>':'')+
   '<div class="row"><button type="button" class="btn sm" data-act="copy">Copiar mensaje para compartir</button>'+(sample?'':'<button type="button" class="btn danger sm" data-act="del">Eliminar</button>')+'</div><div data-slot></div>'+
   (lock?'':'<form class="stack" data-act="res" novalidate><p class="muted" style="font-weight:700">Cierre de la campaña</p><div class="mini"><div class="fld"><label for="kr-'+c.id+'">Reciclable (kg)</label><input type="number" id="kr-'+c.id+'" min="0" step="0.5" inputmode="decimal"></div><div class="fld"><label for="ko-'+c.id+'">Orgánico (kg)</label><input type="number" id="ko-'+c.id+'" min="0" step="0.5" inputmode="decimal"></div><div class="fld"><label for="kx-'+c.id+'">No reciclable (kg)</label><input type="number" id="kx-'+c.id+'" min="0" step="0.5" inputmode="decimal"></div></div><div class="fld"><label for="ob-'+c.id+'">Observaciones (opcional)</label><input type="text" id="ob-'+c.id+'" maxlength="200" autocomplete="off"></div><div class="row"><button class="btn ghost sm" type="submit">Cerrar campaña y guardar resultados</button></div></form>')+'</article>'}
function renderCamps(){
  var m=me();$('#camp-form').hidden=!m;$('#camp-gate').hidden=!!m;$('#camp-tot').hidden=!m;
  var list=m?m.campaigns:[],kg=0,pp=0;list.forEach(function(c){if(c.done){kg+=+c.done.kg;pp+=+c.done.people}});
  $('#camp-tot').innerHTML='<div class="card"><p class="fact-n">'+list.length+'</p><p>campañas creadas</p></div><div class="card"><p class="fact-n">'+kg+' kg</p><p>de residuos recogidos</p></div><div class="card"><p class="fact-n">'+pp+'</p><p>personas participantes</p></div>';
  $('#camp-list').innerHTML=list.length?list.slice().reverse().map(function(c){return campCard(c,false)}).join(''):'<p class="muted">'+(m?'Todavía no hay campañas guardadas. Así se verá tu ficha:':'Así se ve una ficha de campaña:')+'</p>'+campCard(SAMPLE,true);
}
$('#camp-form').addEventListener('submit',function(e){
  e.preventDefault();var m=me(),err=$('#c-err');if(!m){err.textContent='Inicia sesión en “Cuenta” para crear la ficha.';return}
  var name=$('#c-name').value.trim(),beach=$('#c-beach').value.trim(),date=$('#c-date').value;
  if(!name||!beach||!date){err.textContent='Escribe el nombre de la campaña, la playa y la fecha.';return}
  err.textContent='';
  var c={id:'c'+Date.now(),name:name,beach:beach,state:$('#c-state').value,date:date,time:$('#c-time').value,meet:$('#c-meet').value.trim(),cap:Math.max(1,parseInt($('#c-cap').value,10)||30),contact:$('#c-contact').value.trim(),mats:$$('input[name=mat]:checked').map(function(x){return x.value}),owner:m.alias,parts:[{a:m.alias,r:'Coordinación',p:false}],done:null};
  m.campaigns.push(c);save();renderCamps();tone(660,.25);announce('Campaña creada: '+name);
  var card=$('[data-id="'+c.id+'"]');if(card)card.scrollIntoView({block:'center'});
});
function copyText(text,slot){
  function fallback(){slot.innerHTML='<label class="sr" for="cp-ta">Texto para copiar</label><textarea id="cp-ta" rows="7" readonly></textarea><p class="muted">No se pudo copiar solo. Selecciona el texto y cópialo.</p>';var t=$('#cp-ta',slot);t.value=text;t.focus();t.select()}
  try{navigator.clipboard.writeText(text).then(function(){slot.innerHTML='<p class="chip ok" role="status">Copiado</p>';setTimeout(function(){slot.innerHTML=''},3000)},fallback)}catch(e){fallback()}
}
function campOf(card){var m=me();if(card.dataset.id==='ej')return SAMPLE;return m?m.campaigns.filter(function(x){return x.id===card.dataset.id})[0]:null}
$('#camp-list').addEventListener('click',function(e){
  var b=e.target.closest('button[data-act]');if(!b)return;var card=b.closest('.camp'),c=campOf(card);if(!c)return;var act=b.dataset.act,m=me();
  if(act==='copy'){copyText(shareText(Object.assign({},c,card.dataset.id==='ej'?{date:$('#c-date').value}:{})),$('[data-slot]',card))}
  if(act==='rmp'){c.parts.splice(+b.dataset.i,1);save();renderCamps()}
  if(act==='del'){if(b.dataset.arm){m.campaigns=m.campaigns.filter(function(x){return x.id!==c.id});save();renderCamps();announce('Campaña eliminada')}else{b.dataset.arm='1';b.textContent='¿Seguro? Toca otra vez';setTimeout(function(){b.textContent='Eliminar';delete b.dataset.arm},4000)}}
});
$('#camp-list').addEventListener('change',function(e){
  var cb=e.target.closest('input[data-act=present]');if(!cb)return;var c=campOf(cb.closest('.camp'));if(!c)return;c.parts[+cb.dataset.i].p=cb.checked;save()
});
$('#camp-list').addEventListener('submit',function(e){
  e.preventDefault();var f=e.target,card=f.closest('.camp'),c=campOf(card),slot=$('[data-slot]',card);if(!c||c.id==='ej')return;
  if(f.dataset.act==='addp'){
    var a=$('input[id^=pa-]',f).value.trim(),r=$('select',f).value;
    if(a.length<1){slot.innerHTML='<p class="err" role="alert">Escribe un código o apodo.</p>';return}
    c.parts.push({a:a,r:r,p:false});save();renderCamps();var inp=$('#pa-'+c.id);if(inp)inp.focus();return}
  if(f.dataset.act==='res'){
    function num(p){var v=parseFloat($('#'+p+'-'+c.id).value);return v>=0?v:0}
    var kr=num('kr'),ko=num('ko'),kx=num('kx'),kg=kr+ko+kx,pres=c.parts.filter(function(x){return x.p}).length;
    if(!(kg>0)){slot.innerHTML='<p class="err" role="alert">Escribe los kilos recogidos, al menos en un tipo de residuo.</p>';return}
    if(pres<1){slot.innerHTML='<p class="err" role="alert">Marca a las personas que asistieron en la lista de participantes.</p>';return}
    c.done={kr:kr,ko:ko,kx:kx,kg:kg,people:pres,obs:$('#ob-'+c.id).value.trim(),t:Date.now()};save();renderCamps();tone(784,.3);announce('Campaña cerrada. Total: '+kg+' kilos')}
});

/* cuenta: perfiles locales, progreso y evaluación */
var AGES={'menor12':'Menor de 12 años','12-17':'12 a 17 años','18+':'18 años o más'};
function roleLabel(r){return r==='docente'?'Docente o tutor':'Participante'}
function lastOf(a){return a&&a.length?a[a.length-1]:null}
function lastEval(p,stage){return lastOf((p.evals||[]).filter(function(e){return e.stage===stage}))}
function pct(x,m){return Math.round(x/m*100)}
function dstr(t){return new Date(t).toLocaleString('es-MX')}
function renderWho(){var m=me();$('#who').textContent=m?m.alias:'Sin cuenta';$('#who').setAttribute('aria-label',m?'Sesión de '+m.alias+', ir a Cuenta':'Sin cuenta, ir a Cuenta')}
function afterAuth(){renderWho();renderCamps();renderAccount()}
function doLogin(id){DB.active=id;save();afterAuth();announce('Sesión iniciada como '+DB.profiles[id].alias)}
function doLogout(){gid++;DB.active=null;save();afterAuth();announce('Sesión cerrada')}
function regHtml(){return '<div class="card stack"><h2>Crear perfil</h2><form id="reg" class="stack" novalidate><div class="fgrid"><div class="fld"><label for="r-alias">Código o apodo</label><input type="text" id="r-alias" maxlength="24" autocomplete="off" placeholder="Ej. P-03"><span class="muted">No escribas tu nombre completo.</span></div><div class="fld"><label for="r-role">Quién usa el perfil</label><select id="r-role"><option value="participante">Participante</option><option value="docente">Docente o tutor</option></select></div><div class="fld"><label for="r-age">Edad</label><select id="r-age"><option value="menor12">Menor de 12 años</option><option value="12-17">12 a 17 años</option><option value="18+">18 años o más</option></select></div><div class="fld"><label for="r-pin">PIN de 4 números (opcional)</label><input type="password" id="r-pin" inputmode="numeric" maxlength="4" autocomplete="off"></div></div><div class="checks" style="grid-template-columns:1fr"><label><input type="checkbox" id="r-c1"> Entiendo que mis resultados se guardan solo en este dispositivo, que participo en pruebas de la app y que puedo pedir que se borren.</label><label id="r-c2l"><input type="checkbox" id="r-c2"> Mi madre, padre o tutor autorizó mi participación (formato FOHE firmado).</label></div><p class="err" id="r-err" role="alert"></p><div class="row"><button type="submit" class="btn">Crear perfil y entrar</button></div></form></div>'}
function loginHtml(){
  var ids=Object.keys(DB.profiles);
  var list=ids.length?'<div class="card stack"><h2>Entrar</h2><p>Elige tu perfil en este dispositivo.</p><div class="profs">'+ids.map(function(id){var p=DB.profiles[id];return '<button type="button" class="prof" data-act="pick" data-id="'+id+'">'+esc(p.alias)+' <span class="muted">· '+roleLabel(p.role)+(p.pin?' · con PIN':'')+'</span></button>'}).join('')+'</div><div id="pin-box"></div></div>':'';
  return list+regHtml()+'<div class="card"><h3>¿Prefieres no crear un perfil?</h3><p>Puedes ver la fauna y jugar sin cuenta. No se guardan tus resultados y no puedes crear campañas.</p></div>'}
function syncReg(){var f=$('#r-role');if(!f)return;if(f.value==='docente')$('#r-age').value='18+';$('#r-c2l').hidden=!(f.value==='participante'&&$('#r-age').value!=='18+')}
function hashPin(id,pin){
  try{if(window.crypto&&crypto.subtle&&window.TextEncoder){return crypto.subtle.digest('SHA-256',new TextEncoder().encode('ha:'+id+':'+pin)).then(function(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('')})}}catch(e){}
  var h=5381,s='ha:'+id+':'+pin;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return Promise.resolve('f'+h)}
var BADGES=[
 ['Primera partida','Termina cualquier juego.',function(m){return m.results.length>0}],
 ['Explorador del arrecife','Abre “Ver más” en 4 especies.',function(m){return m.seen.length>=4}],
 ['Memoria de ballena','Completa un memorama.',function(m){return m.results.some(function(r){return r.g.indexOf('memorama')===0})}],
 ['Mente de pulpo','Acierta todas las preguntas.',function(m){return m.results.some(function(r){return r.g==='quiz'&&r.s===r.m})}],
 ['Playa limpia','Clasifica bien 7 de 8 residuos.',function(m){return m.results.some(function(r){return r.g==='residuos'&&r.s>=7})}],
 ['Voluntario azul','Crea una ficha de campaña.',function(m){return m.campaigns.length>0}],
 ['Ciencia azul','Haz la evaluación de antes y de después.',function(m){return !!lastEval(m,'antes')&&!!lastEval(m,'despues')}]];
function best(m,g){var a=m.results.filter(function(r){return r.g===g}).map(function(r){return r.s});return a.length?(GM[g].low?Math.min.apply(null,a):Math.max.apply(null,a)):null}
function headHtml(m){return '<div class="card row" style="justify-content:space-between"><div><h2>Hola, '+esc(m.alias)+'</h2><p class="muted">'+roleLabel(m.role)+' · '+AGES[m.age]+'</p></div><button type="button" class="btn ghost" data-act="logout">Cerrar sesión</button></div>'}
function badgesHtml(m){var earned=BADGES.filter(function(b){return b[2](m)}).length;return '<div class="card stack"><h2>Medallas ('+earned+' de '+BADGES.length+')</h2><div class="badges">'+BADGES.map(function(b){var on=b[2](m);return '<div class="badge'+(on?' on':'')+'"><span class="dot" aria-hidden="true">'+(on?'✓':'')+'</span><div><strong>'+b[0]+'</strong><br><span class="muted" style="font-size:.92rem">'+(on?'Lograda':b[1])+'</span></div></div>'}).join('')+'</div></div>'}
function resHtml(m){var rows=Object.keys(GM).filter(function(g){return g.indexOf('eval')!==0}).map(function(g){var b=best(m,g),n=m.results.filter(function(r){return r.g===g}).length;return '<tr><td>'+GM[g].l+'</td><td>'+n+'</td><td>'+(b===null?'Sin jugar':b+' '+GM[g].u)+'</td></tr>'}).join('');return '<div class="card stack"><h2>Mejores resultados</h2><div class="tbl"><table><thead><tr><th scope="col">Juego</th><th scope="col">Partidas</th><th scope="col">Mejor</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'}
function cmpHtml(m){
  var a=lastEval(m,'antes'),d=lastEval(m,'despues'),o=lastOf(m.opinions);
  if(!a&&!d)return '<p class="muted">Todavía no hay evaluaciones. Haz la de “antes” para empezar.</p>';
  function bar(v,mx,cls,l){if(v===undefined)return '<div><p>'+l+': sin hacer</p><div class="bar '+cls+'"><span style="width:0"></span></div></div>';var p=pct(v,mx);return '<div><p><strong>'+l+':</strong> '+v+' de '+mx+' ('+p+' %)</p><div class="bar '+cls+'" aria-hidden="true"><span style="width:'+p+'%"></span></div></div>'}
  function block(t,ka,km,note){var diff=a&&d?pct(d[ka],d[km])-pct(a[ka],a[km]):null;return '<div class="cmp"><h3>'+t+'</h3>'+bar(a?a[ka]:undefined,a?a[km]:0,'','Antes')+bar(d?d[ka]:undefined,d?d[km]:0,'b2','Después')+(diff===null?'':'<p class="fb"><strong>'+(diff>0?'Subió '+diff+' puntos porcentuales.':diff===0?'Se mantuvo igual.':'Bajó '+Math.abs(diff)+' puntos porcentuales.')+'</strong>'+note+'</p>')+'</div>'}
  return block('Conocimientos sobre el mar','k','km','Compara tu evaluación de antes con la de después.')+block('Actitud y conducta (4 a 20 puntos)','a','am','La actitud mide lo que piensas y estás dispuesto a hacer.')+(o?'<p><strong>Opinión sobre la app:</strong> '+o.s+' de '+o.m+' puntos.</p>':'')}
function groupHtml(){
  var ps=Object.keys(DB.profiles).map(function(id){return DB.profiles[id]}).filter(function(p){return p.role==='participante'});
  var gains=[],norm=[];
  var rows=ps.map(function(p){var a=lastEval(p,'antes'),d=lastEval(p,'despues'),o=lastOf(p.opinions);
    if(a&&d){gains.push(d.k-a.k);if(a.k<a.km)norm.push((d.k-a.k)/(a.km-a.k))}
    return '<tr><td>'+esc(p.alias)+'</td><td>'+AGES[p.age]+'</td><td>'+(a?a.k+'/'+a.km:'—')+'</td><td>'+(d?d.k+'/'+d.km:'—')+'</td><td>'+(a?a.a+'/'+a.am:'—')+'</td><td>'+(d?d.a+'/'+d.am:'—')+'</td><td>'+(o?o.s+'/'+o.m:'—')+'</td><td>'+p.results.length+'</td><td><button type="button" class="btn danger sm" data-act="delp" data-id="'+p.id+'">Eliminar</button></td></tr>'}).join('');
  function mean(a){return a.length?(a.reduce(function(x,y){return x+y},0)/a.length):null}
  var mg=mean(gains),mn=mean(norm);
  return '<div class="card stack"><h2>Panel del grupo</h2><p>Perfiles de participantes en este dispositivo. Solo tú ves esto porque tu perfil es de docente o tutor.</p>'+
   (ps.length?'<div class="tbl"><table><thead><tr><th scope="col">Código</th><th scope="col">Edad</th><th scope="col">Conoc. antes</th><th scope="col">Conoc. después</th><th scope="col">Actitud antes</th><th scope="col">Actitud después</th><th scope="col">Opinión</th><th scope="col">Partidas</th><th scope="col"><span class="sr">Acciones</span></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p class="muted">Todavía no hay participantes.</p>')+
   '<p>'+(mg===null?'La ganancia se calcula cuando alguien tiene evaluación de antes y de después.':'Con '+gains.length+' participante(s) que hicieron ambas evaluaciones: ganancia media de conocimientos de '+(Math.round(mg*10)/10)+' puntos'+(mn===null?'':' y ganancia normalizada media de '+(Math.round(mn*100)/100))+'.')+'</p>'+
   '<div class="row"><button type="button" class="btn" data-act="copy-group">Copiar tabla del grupo para Excel</button></div><div id="copy-slot-g"></div><p class="muted">Usa un PIN en tu perfil de docente. Eliminar un perfil borra sus resultados de este dispositivo.</p></div>'}
function dataHtml(m){return '<div class="card stack"><h2>Mis datos</h2><p>Todo se guarda solo en este dispositivo. Puedes copiar tu registro o borrar tu perfil.</p><div class="row"><button type="button" class="btn" data-act="copy-me">Copiar mi registro</button><button type="button" class="btn danger" data-act="del-me">Borrar mi perfil</button></div><div id="copy-slot-m"></div></div>'}
function fillAcct(){var m=me();if(!m||!$('#a-head'))return;$('#a-head').innerHTML=headHtml(m);$('#a-badges').innerHTML=badgesHtml(m);$('#a-res').innerHTML=resHtml(m);$('#eval-cmp').innerHTML=cmpHtml(m);$('#a-group').innerHTML=m.role==='docente'?groupHtml():'';$('#a-data').innerHTML=dataHtml(m)}
function renderAccount(){
  var m=me(),el=$('#acct');
  if(!m){$('#acct-lead').textContent='Crea un perfil o entra con el tuyo. Puedes jugar sin cuenta, pero no se guarda nada.';el.innerHTML=loginHtml();syncReg();return}
  $('#acct-lead').textContent='Tus resultados y tus campañas se guardan solo en este dispositivo.';
  el.innerHTML='<div id="a-head"></div><div id="a-badges"></div><div id="a-res"></div><div class="card stack" id="eval-box"><h2>Evaluación de aprendizaje</h2><p>Mide lo que sabes del mar con ocho preguntas y cuatro afirmaciones sobre lo que piensas y haces. Hazla <strong>antes</strong> de usar la app y otra vez <strong>después</strong>. La de después termina con tu opinión sobre la app.</p><div class="row"><button type="button" class="btn" data-eval="antes">Hacer la evaluación de antes</button><button type="button" class="btn ghost" data-eval="despues">Hacer la evaluación de después</button></div><div id="eval-stage"></div><div id="eval-cmp"></div></div><div id="a-group"></div><div id="a-data"></div>';
  fillAcct();
}
var ATT=['Me importa que los animales del mar estén sanos.','Estoy dispuesto o dispuesta a usar menos plástico desechable.','Me gustaría participar en una limpieza de playa.','Creo que lo que hago en mi casa puede afectar al mar.'];
var OPI=['Fue fácil usar la app.','Me gustó jugar.','Entendí lo que tenía que hacer.','Aprendí algo nuevo.'];
function runLikert(g,items,o){
  var my=gid,i=0,sum=0,ans=[],simple=false;
  var L5=['Nada de acuerdo','Poco de acuerdo','Más o menos','De acuerdo','Totalmente de acuerdo'];
  g.innerHTML='<h3 style="font-size:1.5rem">'+o.title+'</h3><p>Contesta lo que tú piensas. No hay respuestas buenas ni malas.</p><div class="row"><button type="button" class="btn" data-s="0">Empezar</button><button type="button" class="btn ghost" data-s="1">Empezar con 3 opciones (más sencillo)</button></div>';
  g.onclick=function(e){var b=e.target.closest('[data-s]');if(!b||my!==gid)return;simple=b.dataset.s==='1';show()};
  function show(){
    var it=items[i],opts=simple?[[1,'No'],[3,'Más o menos'],[5,'Sí']]:[[1,L5[0]],[2,L5[1]],[3,L5[2]],[4,L5[3]],[5,L5[4]]];
    g.innerHTML='<div><p class="muted">Afirmación '+(i+1)+' de '+items.length+'</p><div class="bar" aria-hidden="true"><span style="width:'+(i/items.length*100)+'%"></span></div></div><h3 style="font-size:1.4rem">'+it+'</h3><div>'+listenBtn()+'</div><div class="opts" role="group" aria-label="Opciones">'+opts.map(function(p){return '<button type="button" class="opt" data-v="'+p[0]+'"><span class="L" aria-hidden="true">'+p[0]+'</span><span>'+p[1]+'</span></button>'}).join('')+'</div>';
    g.onclick=function(e){
      if(my!==gid)return;
      if(e.target.closest('[data-say]')){speak(it);return}
      var b=e.target.closest('[data-v]');if(!b)return;var v=+b.dataset.v;ans.push(v);sum+=v;tone(440,.12);i++;
      if(i<items.length)show();else after()};
  }
  function after(){
    if(!o.openQs){o.done(sum,items.length*5,ans,simple,[]);return}
    g.innerHTML='<h3 style="font-size:1.4rem">Cuéntanos más (opcional)</h3>'+o.openQs.map(function(q,k){return '<div class="fld"><label for="oq'+k+'">'+q+'</label><textarea id="oq'+k+'" rows="2" maxlength="300"></textarea></div>'}).join('')+'<div class="row"><button type="button" class="btn" id="oq-save">Guardar</button></div>';
    g.onclick=function(e){if(my!==gid)return;if(e.target.closest('#oq-save')){o.done(sum,items.length*5,ans,simple,o.openQs.map(function(q,k){return $('#oq'+k,g).value.trim()}))}};
  }
}
function runEval(kind){
  var m=me();if(!m)return;gid++;var g=$('#eval-stage'),cur={};g.className='stage stack';g.innerHTML='';
  runQuiz(g,shuffle(EV),{reveal:false,done:function(s,mx){cur.k=s;cur.km=mx},onContinue:function(){
    runLikert(g,ATT,{title:'Lo que pienso y lo que hago',done:function(sum,max,ans,simple){
      m.evals.push({stage:kind,t:Date.now(),k:cur.k,km:cur.km,a:sum,am:max,simple:simple});save();fillAcct();
      if(kind==='despues'){
        runLikert(g,OPI,{title:'Tu opinión sobre la app',openQs:['¿Qué fue lo mejor de la app?','¿Qué cambiarías?'],done:function(s2,m2,a2,sm2,open){
          m.opinions.push({t:Date.now(),s:s2,m:m2,open:open,simple:sm2});save();fillAcct();
          g.innerHTML='<div class="fb" role="status"><strong>Evaluación guardada.</strong>Tu resultado aparece abajo, en “Antes y después”.</div>';announce('Evaluación guardada')}})
      }else{g.innerHTML='<div class="fb" role="status"><strong>Evaluación de antes guardada.</strong>Ahora juega y explora. Cuando termines, haz la evaluación de después.</div>';announce('Evaluación de antes guardada')}
    }})}});
  g.scrollIntoView({block:'start'});
}
function myTSV(m){
  var L=['Hogar Azul · registro de resultados','Código: '+m.alias,'Rol: '+roleLabel(m.role)+' · Edad: '+AGES[m.age],'Fecha de copia: '+dstr(Date.now()),'','Fecha\tJuego o evaluación\tResultado'];
  m.results.forEach(function(r){L.push(dstr(r.t)+'\t'+(GM[r.g]?GM[r.g].l:r.g)+'\t'+r.s+(r.m?' de '+r.m:'')+' '+(GM[r.g]?GM[r.g].u:''))});
  (m.evals||[]).forEach(function(e){L.push(dstr(e.t)+'\tEvaluación de '+e.stage+'\tConocimientos '+e.k+' de '+e.km+'; actitud '+e.a+' de '+e.am+(e.simple?' (3 opciones)':''))});
  (m.opinions||[]).forEach(function(o){L.push(dstr(o.t)+'\tOpinión de uso\t'+o.s+' de '+o.m)});
  return L.join('\n')}
function groupTSV(){
  var L=['Código\tEdad\tConocimientos antes\tConocimientos después\tActitud antes\tActitud después\tOpinión\tPartidas'];
  Object.keys(DB.profiles).map(function(id){return DB.profiles[id]}).filter(function(p){return p.role==='participante'}).forEach(function(p){var a=lastEval(p,'antes'),d=lastEval(p,'despues'),o=lastOf(p.opinions);
    L.push([p.alias,AGES[p.age],a?a.k+'/'+a.km:'',d?d.k+'/'+d.km:'',a?a.a+'/'+a.am:'',d?d.a+'/'+d.am:'',o?o.s+'/'+o.m:'',p.results.length].join('\t'))});
  return L.join('\n')}
var acct=$('#acct');
acct.addEventListener('click',function(e){
  var ev=e.target.closest('[data-eval]');if(ev){runEval(ev.dataset.eval);return}
  var b=e.target.closest('button[data-act]');if(!b)return;var act=b.dataset.act,m=me();
  if(act==='pick'){var p=DB.profiles[b.dataset.id];if(!p.pin){doLogin(p.id)}else{$('#pin-box').innerHTML='<form id="pin-form" class="stack" data-id="'+p.id+'" novalidate><div class="fld"><label for="pin-in">PIN de '+esc(p.alias)+'</label><input type="password" id="pin-in" inputmode="numeric" maxlength="4" autocomplete="off"></div><p class="err" id="pin-err" role="alert"></p><div class="row"><button type="submit" class="btn">Entrar</button><button type="button" class="btn ghost" data-act="pin-cancel">Cancelar</button></div></form>';$('#pin-in').focus()}}
  if(act==='pin-cancel'){$('#pin-box').innerHTML=''}
  if(act==='logout'){doLogout()}
  if(act==='copy-me'&&m){copyText(myTSV(m),$('#copy-slot-m'))}
  if(act==='copy-group'&&m){copyText(groupTSV(),$('#copy-slot-g'))}
  if(act==='del-me'&&m){if(b.dataset.arm){delete DB.profiles[m.id];DB.active=null;save();afterAuth();announce('Perfil borrado')}else{b.dataset.arm='1';b.textContent='¿Seguro? Toca otra vez';setTimeout(function(){b.textContent='Borrar mi perfil';delete b.dataset.arm},4000)}}
  if(act==='delp'&&m&&m.role==='docente'){if(b.dataset.arm){delete DB.profiles[b.dataset.id];save();fillAcct();announce('Perfil eliminado')}else{b.dataset.arm='1';b.textContent='¿Seguro?';setTimeout(function(){b.textContent='Eliminar';delete b.dataset.arm},4000)}}
});
acct.addEventListener('change',function(e){if(e.target.id==='r-role'||e.target.id==='r-age')syncReg()});
acct.addEventListener('submit',function(e){
  e.preventDefault();
  if(e.target.id==='pin-form'){var id=e.target.dataset.id,p=DB.profiles[id];hashPin(id,$('#pin-in').value.trim()).then(function(h){if(h===p.pin)doLogin(id);else{$('#pin-err').textContent='PIN incorrecto. Intenta de nuevo.';$('#pin-in').select()}});return}
  if(e.target.id==='reg'){
    var alias=$('#r-alias').value.trim(),role=$('#r-role').value,age=$('#r-age').value,pin=$('#r-pin').value.trim(),err=$('#r-err');
    var need=role==='participante'&&age!=='18+';
    if(alias.length<2){err.textContent='Escribe un código o apodo de al menos 2 letras o números.';return}
    if(Object.keys(DB.profiles).some(function(k){return DB.profiles[k].alias.toLowerCase()===alias.toLowerCase()})){err.textContent='Ya existe un perfil con ese código. Elige otro.';return}
    if(pin&&!/^\d{4}$/.test(pin)){err.textContent='El PIN debe tener exactamente 4 números, o déjalo vacío.';return}
    if(!$('#r-c1').checked){err.textContent='Marca la casilla de consentimiento para crear el perfil.';return}
    if(need&&!$('#r-c2').checked){err.textContent='Una persona menor de 18 años necesita la autorización de su madre, padre o tutor.';return}
    var id2='p'+Date.now().toString(36);
    hashPin(id2,pin).then(function(h){DB.profiles[id2]={id:id2,alias:alias,role:role,age:age,pin:pin?h:'',created:Date.now(),results:[],seen:[],campaigns:[],evals:[],opinions:[]};doLogin(id2)});
  }
});

/* rutas */
var VIEWS=['inicio','fauna','juegos','campanas','cuenta'],firstRoute=true;
function route(){
  var h=location.hash.slice(1);if(h==='progreso')h='cuenta';if(VIEWS.indexOf(h)<0)h='inicio';
  VIEWS.forEach(function(v){$('#v-'+v).hidden=v!==h});
  $$('#nav a').forEach(function(a){if(a.dataset.v===h)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(h!=='juegos'&&!stage().hidden)leaveGame();
  if(h==='cuenta')renderAccount();
  if(h==='campanas')renderCamps();
  if(!firstRoute){window.scrollTo(0,0);$('#main').focus({preventScroll:true})}
  firstRoute=false;
}
window.addEventListener('hashchange',route);
applySettings();renderFauna();renderCamps();renderWho();route();
})();
