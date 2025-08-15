// Tiny House Person+ Deluxe – Pixel PWA (eigene Assets)
const R = ['bath','kitchen','living','office','hall','bedroom','garden','balcony'];
const POS = {bath:[0,0],kitchen:[1,0],living:[2,0],office:[3,0],hall:[0,1],bedroom:[1,1],garden:[2,1],balcony:[3,1]};

const S = {
  t:0, day:1, speed:1, mute:false, scale:4,
  weather:'klar',
  person:{name:'Lina', room:'living', action:'steht', hunger:30, energy:40, fun:40, social:40, hygiene:20, mood:'neutral', persona: pick(['Gesellig','Kreativ','Sportlich'])},
  dog:{room:'hall', wantPlay:false},
  mailbox:[], phone:false
};

// DOM
const el = (id)=>document.getElementById(id);
const clockEl = el('clock'), dayEl = el('day'), weatherEl = el('weather'), personalityEl = el('personality');
const sprite = el('sprite'), dogEl = el('dog');
const needEls = {hunger:el('need-hunger'), energy:el('need-energy'), fun:el('need-fun'), social:el('need-social'), hygiene:el('need-hygiene')};
const logEl = el('log'); const a2hs = el('a2hs');

// Audio
const audio = { ctx:null, beep(f=880,d=.08){ if(S.mute) return; try{ this.ctx||(this.ctx=new (window.AudioContext||window.webkitAudioContext)()); const o=this.ctx.createOscillator(), g=this.ctx.createGain(); o.frequency.value=f; o.connect(g); g.connect(this.ctx.destination); g.gain.value=.03; o.start(); setTimeout(()=>o.stop(), d*1000); }catch{} } };
function haptic(){ navigator.vibrate && navigator.vibrate(10); }
function pick(a){ return a[(Math.random()*a.length)|0]; }

function place(elm, room, dx=0, dy=0){
  const grid = document.querySelector('.grid');
  const cell = grid.querySelector(`.room.${room}`);
  const rect = cell.getBoundingClientRect();
  const parentRect = grid.getBoundingClientRect();
  const x = rect.left - parentRect.left + rect.width/2 - 16 + dx;
  const y = rect.top - parentRect.top + rect.height/2 - 16 + dy;
  elm.style.transform = `translate(${x}px, ${y}px) scale(${S.scale/4})`;
}

function setSprite(action){
  const map = {
    'steht':'px_person_idle.png',
    'isst':'px_person_eat.png',
    'kocht':'px_person_cook.png',
    'tanzt':'px_person_dance.png',
    'schläft':'px_person_sleep.png',
    'duscht':'px_person_shower.png',
    'telefoniert':'px_person_phone.png',
    'arbeitet':'px_person_pc.png',
    'liest':'px_person_read.png',
    'gartnet':'px_person_garden.png'
  };
  sprite.style.backgroundImage = `url('${map[action]||'px_person_idle.png'}')`;
}

function log(m){ const p=document.createElement('div'); p.textContent='• '+m; logEl.prepend(p); while(logEl.childElementCount>12) logEl.lastChild.remove(); }

// Loop
let last = performance.now();
requestAnimationFrame(function loop(now){
  const dt = Math.min(0.05, (now-last)/1000) * S.speed; last = now; S.t += dt; update(dt); requestAnimationFrame(loop);
});

function update(dt){
  // clock
  const minutes = Math.floor(10*S.t) % 1440;
  const hh = String(Math.floor(minutes/60)).padStart(2,'0');
  const mm = String(minutes%60).padStart(2,'0');
  clockEl.textContent = `${hh}:${mm}`;
  if(minutes===0){ S.day++; dayEl.textContent=`Tag ${S.day}`; rollWeather(); }
  personalityEl.textContent = `Persönlichkeit: ${S.person.persona}`;

  // needs drift
  const p = S.person;
  p.hunger = Math.min(100, p.hunger + dt*2.0);
  p.energy = Math.min(100, p.energy + dt*1.1);
  p.fun    = Math.min(100, p.fun    + dt*0.9);
  p.social = Math.min(100, p.social + dt*0.8);
  p.hygiene= Math.min(100, p.hygiene+ dt*0.7);

  routine(dt, hh, mm);
  // UI
  needEls.hunger.value=p.hunger; needEls.energy.value=p.energy; needEls.fun.value=p.fun; needEls.social.value=p.social; needEls.hygiene.value=p.hygiene;
  place(sprite, p.room); place(dogEl, S.dog.room, -18, 10);
  setSprite(p.action);
}

function routine(dt, hh, mm){
  const p=S.person;
  // schedule
  if(hh==='07'&&mm==='30'){ go('kitchen'); act('frühstückt'); p.hunger=Math.max(0,p.hunger-25); }
  if(hh==='12'&&mm==='00'){ go('kitchen'); act('isst'); p.hunger=Math.max(0,p.hunger-30); }
  if(hh==='18'&&mm==='30'){ go('kitchen'); act('kocht'); p.hunger=Math.max(0,p.hunger-35); }
  if(hh==='23'&&mm==='00'){ go('bedroom'); act('schläft'); p.energy=Math.max(0,p.energy-50); }

  // mailbox
  if(hh==='09'&&mm==='00' && S.mailbox.length < S.day){ S.mailbox.push(pick(['Ein Freund schreibt: Komm vorbei!','Rechnung vom Pizzaservice','Eine Postkarte: Grüße!','Kleines Paket: Buch'])) ; log('Post ist da 📬'); audio.beep(1100,.1); }

  // phone random
  if(!S.phone && Math.random()<0.0015*S.speed){ S.phone=true; log('Telefon klingelt 📞'); audio.beep(1000,.1); }

  // dog wants play
  if(!S.dog.wantPlay && Math.random()<0.001*S.speed){ S.dog.wantPlay=true; log('Der Hund will spielen 🐶'); }

  // choose worst need with personality bias
  const bias = (k)=> (p.persona==='Gesellig'&&k==='social')?+5:(p.persona==='Kreativ'&&k==='fun')?+5:(p.persona==='Sportlich'&&k==='hygiene')?+3:0;
  const needs = [['hunger',p.hunger+bias('hunger')],['energy',p.energy+bias('energy')],['fun',p.fun+bias('fun')],['social',p.social+bias('social')],['hygiene',p.hygiene+bias('hygiene')]].sort((a,b)=>b[1]-a[1])[0][0];
  switch(needs){
    case 'hunger': go('kitchen'); act('kocht'); p.hunger=Math.max(0,p.hunger-15*dt); break;
    case 'energy': go('bedroom'); act('schläft'); p.energy=Math.max(0,p.energy-18*dt); break;
    case 'fun': go('living'); act('tanzt'); p.fun=Math.max(0,p.fun-14*dt); break;
    case 'social': go('hall'); act('telefoniert'); p.social=Math.max(0,p.social-10*dt); break;
    case 'hygiene': go('bath'); act('duscht'); p.hygiene=Math.max(0,p.hygiene-9*dt); break;
  }

  // weather influences balcony/garden
  if(S.weather==='sonnig' && Math.random()<0.001){ go(pick(['balcony','garden'])); act('gartnet'); p.fun=Math.max(0,p.fun-10); }
}

function rollWeather(){
  S.weather = pick(['sonnig','bewölkt','regen','klar']);
  weatherEl.textContent = 'Wetter: ' + S.weather;
}

function go(room){ if(S.person.room!==room){ S.person.room=room; audio.beep(660,.05); haptic(); } }
function act(a){ S.person.action=a; }

// Controls
document.querySelector('.controls').addEventListener('click', e=>{
  const a=e.target.closest('button')?.dataset.action; if(!a) return;
  const p=S.person;
  switch(a){
    case 'feed': go('kitchen'); act('isst'); p.hunger=Math.max(0,p.hunger-40); log('Du hast etwas gekocht.'); break;
    case 'chat': go('living'); act('telefoniert'); p.social=Math.max(0,p.social-35); log('Ein gutes Gespräch.'); break;
    case 'music': go('living'); act('tanzt'); p.fun=Math.max(0,p.fun-45); log('Plattenspieler an 🎶'); audio.beep(880,.08); break;
    case 'nap': go('bedroom'); act('schläft'); p.energy=Math.max(0,p.energy-55); log('Kurzer Schlaf.'); break;
    case 'shower': go('bath'); act('duscht'); p.hygiene=Math.max(0,p.hygiene-50); log('Erfrischt!'); break;
    case 'walkdog': go('garden'); act('gartnet'); S.dog.wantPlay=false; p.fun=Math.max(0,p.fun-20); p.social=Math.max(0,p.social-10); log('Mit dem Hund draußen.'); break;
    case 'computer': go('office'); act('arbeitet'); p.fun=Math.max(0,p.fun-15); p.social=Math.max(0,p.social-5); log('Am Computer beschäftigt.'); break;
    case 'balcony': go('balcony'); act('gartnet'); p.fun=Math.max(0,p.fun-10); log('Frische Luft am Balkon.'); break;
    case 'openmail':
      go('hall'); if(S.mailbox.length){ const m=S.mailbox.shift(); log('Post geöffnet: '+m); audio.beep(760,.08); } else { log('Keine neue Post.'); } break;
  }
  haptic();
});

// Commands text
document.getElementById('cmd-form').addEventListener('submit', (e)=>{
  e.preventDefault();
  const v=(document.getElementById('cmd').value||'').trim().toLowerCase(); document.getElementById('cmd').value='';
  if(!v) return;
  const map=[['musik','music'],['tanz','music'],['schlaf','nap'],['dus','shower'],['essen','feed'],['fütter','feed'],['chat','chat'],['rede','chat'],['telefon','chat'],['computer','computer'],['balkon','balcony'],['post','openmail'],['brief','openmail'],['hund','walkdog']];
  const hit = map.find(([k])=>v.includes(k));
  if(hit){ document.querySelector(`[data-action="${hit[1]}"]`).click(); } else { log('Befehl nicht verstanden 🤔'); }
});

// Settings
document.getElementById('speed').oninput = e => S.speed = parseFloat(e.target.value);
document.getElementById('mute').onchange = e => S.mute = e.target.checked;
document.getElementById('scale').oninput = e => { S.scale = parseInt(e.target.value,10); place(sprite,S.person.room); place(dogEl,S.dog.room,-18,10); };

document.getElementById('save').onclick = ()=>{ localStorage.setItem('thp-deluxe', JSON.stringify(S)); log('Spielstand gespeichert.'); haptic(); };
document.getElementById('load').onclick = ()=>{ const s=localStorage.getItem('thp-deluxe'); if(s){ Object.assign(S, JSON.parse(s)); log('Spielstand geladen.'); } else { log('Kein Spielstand gefunden.'); } haptic(); };
document.getElementById('reset').onclick = ()=>{ localStorage.removeItem('thp-deluxe'); location.reload(); };

// PWA hint
document.getElementById('hide-a2hs').onclick = ()=> a2hs.hidden = true;
setTimeout(()=> a2hs.hidden = false, 1500);

window.addEventListener('load', ()=>{
  rollWeather();
  place(sprite,S.person.room); place(dogEl,S.dog.room,-18,10);
  const s=localStorage.getItem('thp-deluxe'); if(s){ try{ Object.assign(S, JSON.parse(s)); log('Autosave geladen.'); }catch{} }
});

if('serviceWorker' in navigator){ navigator.serviceWorker.register('service-worker.js'); }
