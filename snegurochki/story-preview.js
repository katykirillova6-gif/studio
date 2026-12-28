"use strict";
const scene=$('scene'), journey=$('journey'), intro=$('intro');
const stage=$('stage'),lock=$('lock'),salon=$('salon'),room=salon.querySelector('img,video');
let raf=0,flight=0;
// The aperture follows the inner edge of the gold frame in the 941 × 1672 artwork.
// Only the frame and the clipping path travel together. The room has its own depth.
const doorImg=$('door');
// Дверь (2048 × 1153): отверстие скважины x 818–1228, y 264–961; круглая часть с центром в y 469, радиус 205.
function paintDoor(p,w,h){
 const s=Math.max(w/2048,h/1153),W=2048*s,top=(h-1153*s)/2;
 doorImg.style.cssText='width:'+W+'px;height:'+(1153*s)+'px;left:'+((w-W)/2)+'px;top:'+top+'px';
 const ccY=top+469*s,hcY=top+612.5*s,holeH=697*s;
 const hole=$('hole');hole.style.top=(hcY-holeH/2)+'px';hole.style.height=holeH+'px';hole.style.width=(410*s)+'px';
 const t=reduce()?(p>.42?1:0):sine(seg(p,0,.92));
 const R=Math.hypot(w/2,Math.max(ccY,h-ccY));
 const end=1.08*R/(205*s);
 const zoom=Math.pow(end,t);
 /* скважина только расширяется вокруг своего центра, комната за ней неподвижна */
 scene.style.transformOrigin=(w/2)+'px '+ccY+'px';
 scene.style.transform='scale('+zoom+')';
 const full=t>=1;
 scene.style.visibility=full?'hidden':'visible';
 salon.style.clipPath='none';salon.style.visibility='visible';
 const shift=.10*h*(1-sine(seg(t,0,.55)));
 room.style.transform='translateY('+shift+'px)';
 intro.style.opacity=String(1-sine(seg(p,0,.29)));
 intro.inert=p>.29;
}

// Мобильная дверь (941 × 1672, отверстие прозрачное): круглая часть скважины — центр (470; 742), радиус 147; всё отверстие y 595–1095, x 323–617.
const doorM=$('doorM');
const DW=941,DH=1672,DCX=470,DCY=742,DR=147,DHY=845,DHH=500,DHW=294; // размеры картинки двери и параметры отверстия

function paintDoorM(p,w,h){
 const s=Math.max(w/DW,h/DH),W=DW*s,H=DH*s,left=(w-W)/2,top=(h-H)/2;
 doorM.style.cssText='width:'+W+'px;height:'+H+'px;left:'+left+'px;top:'+top+'px';
 const ccX=left+DCX*s,ccY=top+DCY*s;
 const hole=$('hole'),holeH=DHH*s;
 hole.style.top=(top+DHY*s-holeH/2)+'px';hole.style.height=holeH+'px';hole.style.width=(DHW*s)+'px';
 const t=reduce()?(p>.42?1:0):sine(seg(p,0,.92));
 const R=Math.hypot(Math.max(ccX,w-ccX),Math.max(ccY,h-ccY));
 const end=1.08*R/(DR*s);
 const zoom=Math.pow(end,t);
 scene.style.transformOrigin=ccX+'px '+ccY+'px';
 scene.style.transform='scale('+zoom+')';
 scene.style.visibility=t>=1?'hidden':'visible';
 salon.style.clipPath='none';salon.style.visibility='visible';
 const shift=.10*h*(1-sine(seg(t,0,.55)));
 room.style.transform='translateY('+shift+'px)';
 intro.style.opacity=String(1-sine(seg(p,0,.29)));
 intro.inert=p>.29;
}
/* плавность как на сайте «Тайный Санта»: показанный прогресс мягко догоняет прокрутку (два звена подряд) */
let PP=0,P1=0,tLast=0;
const main=journey.parentElement;
const doorTravel=()=>main.classList.contains('film')?1.29*stage.clientHeight:journey.offsetHeight-stage.clientHeight;
const targetP=()=>clamp(-main.getBoundingClientRect().top/Math.max(1,doorTravel()));
function paint(now){
 raf=0;
 const tgt=targetP();
 if(reduce()){PP=P1=tgt}
 else{
  const dt=Math.min(64,(now&&tLast)?now-tLast:16);tLast=now||0;
  const k=1-Math.exp(-dt/170);P1+=(tgt-P1)*k;PP+=(P1-PP)*k;
  if(Math.abs(tgt-PP)<.0002&&Math.abs(tgt-P1)<.0002){PP=P1=tgt}
 }
 paintNow(PP);
 if(window.sceneHook)window.sceneHook();
 if(PP!==tgt)raf=requestAnimationFrame(paint);else tLast=0;
}
function paintNow(p){
 const r=journey.getBoundingClientRect(),h=stage.clientHeight,w=stage.clientWidth;
 document.body.classList.toggle('portrait-scene',p>.72);
 const doorMode=w/h>1.1;
 document.body.classList.toggle('door-mode',doorMode);
 document.body.classList.toggle('door-mode-m',!doorMode);
 if(r.bottom<0)return;
 salon.style.setProperty('--glow',1-sine(seg(p,0,.58)));
 if(doorMode){paintDoor(p,w,h);return}
 paintDoorM(p,w,h);return;
 hole_reset();
 const unit=lock.offsetHeight/1672,base=lock.offsetTop;
 const t=reduce()?(p>.42?1:0):sine(seg(p,0,.92));
 const end=Math.max(w/174,h/479)/unit*1.04;
 const zoom=Math.pow(end,t),u=unit*zoom;
 const ratio=514*unit/h;
 const roomScale=Math.min(1,ratio*zoom);
 const depth=seg(roomScale,ratio,1);
 const cy=lerp(base,h*.5,sine(depth));
 scene.style.transformOrigin='50% '+base+'px';
 scene.style.transform='translateY('+(cy-base)+'px) scale('+zoom+')';
 const x=w/2;
 const xy=(a,b)=>(x+a*u)+' '+(cy+b*u);
 const full=t>=1;
 scene.style.visibility=full?'hidden':'visible';
 salon.style.clipPath=full?'none':"path('M"+xy(-89,-8)+" C"+xy(-202,-94)+" "+xy(-129,-258)+" "+xy(0,-258)+" C"+xy(129,-258)+" "+xy(202,-94)+" "+xy(89,-8)+" L"+xy(148,249)+" L"+xy(-148,249)+" Z')";
 salon.style.visibility='visible';
 room.style.transform='translateY('+(cy-h/2-(1-depth)*u)+'px) scale('+roomScale+')';
 intro.style.opacity=String(1-sine(seg(p,0,.29)));
 intro.inert=p>.29;
}
function hole_reset(){const hl=$('hole');hl.style.top='';hl.style.height='';hl.style.width=''}
const drawSoon=()=>{if(!raf)raf=requestAnimationFrame(paint)};
addEventListener('scroll',drawSoon,{passive:true});addEventListener('resize',drawSoon);
function interruptFlight(){cancelAnimationFrame(flight);flight=0}
for(const type of ['wheel','touchstart','keydown','pointerdown'])addEventListener(type,interruptFlight,{passive:true});
function enterRoom(){
 interruptFlight();
 const from=window.scrollY, to=from+main.getBoundingClientRect().top+doorTravel();
 if(reduce()){window.scrollTo(0,to);return}
 const start=performance.now();
 function step(now){
  const t=clamp((now-start)/2100);
  window.scrollTo(0,lerp(from,to,t));
  if(t<1)flight=requestAnimationFrame(step);
 }
 flight=requestAnimationFrame(step);
}
paint();
const air=document.createElement('div');air.id='air';air.setAttribute('aria-hidden','true');document.body.append(air);
for(let i=0;i<40;i++){
 const a=document.createElement('i');a.className='dust';
 const size=.8+Math.random()**2*1.9;
 a.style.cssText='left:'+Math.random()*100+'%;width:'+size+'px;height:'+size+'px;opacity:'+(.22+Math.random()*.55)+';animation-duration:'+(9+Math.random()*19)+'s;animation-delay:-'+Math.random()*28+'s';
 air.append(a);
}
for(const [x,y,size] of [[50,26.8,24],[25,32,14],[34,58,18],[64,58.4,22],[74.8,34.4,15],[50,64.5,14]]){
 lock.insertAdjacentHTML('beforeend','<svg class="glint" style="left:'+x+'%;top:'+y+'%;width:'+size+'px;animation-delay:-'+Math.random()*5+'s" viewBox="0 0 24 24"><use href="#spark"/></svg>');
}
let music=$('melody');music.volume=.32;
$('sound').onclick=async()=>{
 if(!music.paused)music.pause();else try{await music.play()}catch{}
 $('sound').setAttribute('aria-pressed',String(!music.paused));
 $('sound').title=music.paused?'Включить музыку':'Выключить музыку';$('sound').setAttribute('aria-label',$('sound').title);
};

function wait(ms){return new Promise(r=>setTimeout(r,ms))}
async function go(el,focus=null){
 const behavior=reduce()?'instant':'smooth';
 if(el.dataset.stop!=null){
  const target=scrollY+main.getBoundingClientRect().top+Number(el.dataset.stop);
  window.scrollTo({top:target,behavior});
  // Фокус до остановки может прервать плавную прокрутку в браузере.
  if(focus){
   for(let i=0;i<100&&Math.abs(scrollY-target)>1;i++)await wait(16);
   if(el.inert||Math.abs(scrollY-target)>1)return;
  }
 }else el.scrollIntoView({block:'start',behavior});
 if(focus){focus.setAttribute('tabindex','-1');focus.focus({preventScroll:true})}
}
$('hole').onclick=$('enter').onclick=enterRoom;
$('back').onclick=()=>go($('presents'),$('giftTitle'));
const deviceKey='elka-2027-device';
let owner=crypto.randomUUID();
try{owner=localStorage.getItem(deviceKey)||owner;localStorage.setItem(deviceKey,owner)}catch{}
const treeURL='https://studio.esagensy.ru/snegurochki/';
const invitation=$('invitation').textContent;
$('sharedURL').textContent=treeURL;
$('tgShare').href='https://t.me/share/url?url='+encodeURIComponent(treeURL)+'&text='+encodeURIComponent(invitation);
$('shareMagic').onclick=async()=>{
 if(navigator.share){
  try{await navigator.share({text:invitation,url:treeURL});return}
  catch(error){if(error.name==='AbortError')return}
 }
 $('copyResult').textContent='';
 $('invite').showModal();
};
$('copyMagic').onclick=async()=>{
 try{
  await navigator.clipboard.writeText(invitation+'\n'+treeURL);
  $('copyResult').textContent='Текст и ссылка скопированы';
 }catch{
  const range=document.createRange();
  range.setStartBefore($('invitation'));range.setEndAfter($('sharedURL'));
  const selection=window.getSelection();
  selection.removeAllRanges();selection.addRange(range);
  $('copyResult').textContent='Скопируй выделенный текст и ссылку.';
 }
};
let game={current:null,history:[],swaps:2},working=false;
const giftLink=transfer=>treeURL+'#gift='+transfer;
const errors={active:'Сначала передари свой текущий подарок, затем снова открой ссылку.',own:'Это твоя ссылка. Поделись ей с другом.',taken:'Этот подарок уже приняли.',invalidLink:'Ссылка на подарок недействительна.',used:'Этот конверт уже открывали.',claimed:'Ты уже забрала свой подарок.',empty:'Подарки для тебя закончились.',rate:'Слишком много запросов. Подожди минуту.'};
async function request(action,extra={}){
 const body=JSON.stringify({owner,action,...extra});
 const response=CFG.api?await (async()=>{const order=[CFG.api,...API_ALT.filter(x=>x!==CFG.api)];let last;for(const base of order){try{const r=await fetch(base+'/api/gifts',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(7000)});CFG.api=base;return r}catch(e){last=e}}throw last})():await previewRequest('/api/gifts',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(12000)});
 const result=await response.json();
 if(!response.ok)throw new Error(errors[result.error]||'Попробуй ещё раз.');
 return result;
}
function failed(error,target=$('feedback')){
 target.textContent=Object.values(errors).includes(error.message)?error.message:'Не удалось получить ответ. Попробуй ещё раз.';
}
async function share(url,target,specific=false){
 target.textContent='';
 if(navigator.share){
  try{await navigator.share({title:'Ёлка желаний',text:specific?'Для тебя подарок под ёлкой!':'Загадай желание на 2027-й и открой подарок под ёлкой.',url});return}catch(err){if(err.name==='AbortError')return}
 }
 try{await navigator.clipboard.writeText(url);target.textContent=specific?'Ссылка на подарок скопирована':'Ссылка на ёлку скопирована'}
 catch{const input=document.createElement('input');input.readOnly=true;input.value=url;target.append(input);input.select()}
}
$('presents').classList.add('show-letters');
ENV.forEach((v,i)=>{
 const b=document.createElement('button');
 b.className='env';b.innerHTML='<img alt="" src="img/env'+(i+1)+'.webp">';
 b.onclick=()=>openGift(i);$('letters').append(b);
});
function sync(){
 const {current:t,history,swaps}=game;
 const times=n=>n===1?'1 раз':n+' раза';
 $('guide').textContent=(t?'Твой подарок можно посмотреть ещё раз. ':'Выбери конверт и узнай, что приготовили для тебя Снегурочки. ')+(swaps>0?(t||history.length?'Если подарок не подойдёт, можно открыть другой конверт: осталось замен — '+swaps+'.':'Если подарок не подойдёт, можно ещё '+times(swaps)+' выбрать другой конверт.'):'Замены закончились.');
 $('mine').hidden=!t;
 $('passes').replaceChildren();
 history.forEach((item,index)=>{
  if(item.used)return;
  const b=document.createElement('button');b.className='link';
  b.textContent='Ссылка на подарок для друга'+(history.length>1?' № '+(index+1):'');
  b.onclick=()=>transferDialog(item);$('passes').append(b);
 });
 Array.from($('letters').children).forEach((el,i)=>{
  const chosen=t?.slot===i;
  el.disabled=working||(t?(t.status!=='open'||chosen||swaps<=0||history.some(x=>x.slot===i)):history.some(x=>x.slot===i));
  el.classList.toggle('chosen',chosen);
  el.setAttribute('aria-label','Конверт '+(i+1)+(chosen?', мой подарок':''));
 })
}
function show(html){
 $('message').innerHTML=html;$('notice').textContent='';
 if(!$('present').open)$('present').showModal();$('present').scrollTop=0;
}
function transferDialog(t){
 show(`<div class="trim">Для друга</div><h2 id="giftName">${GIFTS[t.gift-1].title}</h2>
 <p>Эта ссылка открывает именно твой подарок. Принять его сможет один человек.</p>
 <div class="actions"><button class="primary" id="forward">Отправить ссылку</button></div>
 <button class="link" id="copyPass">Скопировать ссылку</button>
 <button id="more" class="link">Открыть другой конверт</button>`);
 $('forward').onclick=()=>share(giftLink(t.transfer),$('notice'),true);
 $('copyPass').onclick=async()=>{try{await navigator.clipboard.writeText(giftLink(t.transfer));$('notice').textContent='Ссылка на подарок скопирована'}catch{$('notice').textContent=giftLink(t.transfer)}};
 $('more').onclick=()=>{$('present').close();go($('presents'),$('giftTitle'))};
}
function passDialog(t){
 show(`<div class="trim">Для друга</div><h2 id="giftName">Передарить подарок?</h2>
 <p>После подтверждения ты получишь ссылку для друга и сможешь открыть другой конверт. Вернуть этот подарок уже не получится.</p>
  <p>После замены останется ещё ${game.swaps-1}.</p>
 <div class="actions"><button class="primary" id="confirm">Создать ссылку</button></div>
 <button class="link" id="cancel">Оставить себе</button>`);
 $('cancel').onclick=()=>renderGift();
 $('confirm').onclick=async ev=>{
  ev.target.disabled=true;
  try{
   game=await request('pass',{ticket:t.id});sync();
   const sent=game.history.find(x=>x.id===t.id);
   if(sent)transferDialog(sent);else renderGift()
  }catch(error){failed(error,$('notice'));ev.target.disabled=false}
 };
}
const AVA={'Дарья Шугай':'daria','Мари Краснова':'mari','Екатерина Кияткина':'ekaterina','Ольга Злаказова':'olga','Анна Солнечная':'anna'};
const AVA2={'Ольга и Анна':['olga','anna']};
const byLine=name=>`<p class="by">${AVA2[name]?AVA2[name].map(k=>'<img class="ava" src="img/av-'+k+'.webp" alt="" width="56" height="56">').join(''):AVA[name]?'<img class="ava" src="img/av-'+AVA[name]+'.webp" alt="" width="56" height="56">':''}<span>${name}</span></p>`;
const predFor=t=>{let h=0;for(const ch of String(t.id||t.slot))h=(h*31+ch.charCodeAt(0))>>>0;return PRED[h%PRED.length]};
const LIMITED=new Set([1,3,4,5,6,7,10,11,12,17]);
function renderGift(){
 const t=game.current;if(!t){$('present').close();return}
 const g=GIFTS[t.gift-1],draw=!!g.pool,done=t.status!=='open';
 const author=g.by||(draw?'Мари Краснова':'Екатерина Кияткина');
 const link='https://t.me/'+CFG.bot+'?start=gift'+t.gift+'_'+t.id;
 const action=done?'Мой подарок в Telegram':'Забрать подарок себе';
 show(`<div class="trim lbl">Предсказание от Снегурочки</div><p class="greeting">${predFor(t)}</p>
 <div class="trim lbl">Твой подарок</div><h2 id="giftName">${g.title}</h2>
 <p>${g.desc}</p>
 ${(g.price||g.worth)?'<p class="price"><s>'+(g.price?g.price[0]:g.worth)+'</s><b>'+(g.price?g.price[1]:'0 ₽')+'</b></p>':''}
 ${g.until?'<p class="condition">'+g.until+'</p>':''}
 ${g.link?'<p class="glink"><a href="'+g.link.href+'" target="_blank" rel="noopener noreferrer">'+g.link.text+'</a></p>':''}
 ${done?'<p><b>Подарок получен</b></p>':''}
 ${byLine(author)}
 ${!done&&LIMITED.has(t.gift)?'<p class="hold">Количество этих подарков ограничено. Мы придерживаем его за тобой двое суток. Если за это время ты его не заберёшь, этот подарок может получить другая участница.</p>':''}
 <div class="actions"><a class="primary" href="${link}" target="_blank" rel="noopener noreferrer">${action}</a>
 ${done?'':'<button class="primary ghost" id="pass">Порадовать близкого</button>'}</div>
 ${CFG.api?'':'<small class="demo">Предпросмотр оформления: в рабочей версии кнопки ведут в Telegram-бот.</small>'}`);
 if($('pass'))$('pass').onclick=()=>passDialog(t);
}
$('mine').onclick=()=>openGift(game.current.slot);
const sleep=ms=>new Promise(r=>setTimeout(r,reduce()?Math.min(ms,60):ms));
function sparks(host,x,y){if(reduce())return;for(let k=0;k<12;k++){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','tspark');s.innerHTML='<use href="#star"/>';const a=-Math.PI*Math.random(),r=40+Math.random()*90;s.style.left=x+'px';s.style.top=y+'px';s.style.setProperty('--dx',(Math.cos(a)*r).toFixed(1)+'px');s.style.setProperty('--dy',(Math.sin(a)*r).toFixed(1)+'px');s.style.animationDelay=(Math.random()*.25)+'s';host.appendChild(s);setTimeout(()=>s.remove(),1500)}}
/* шорох бумаги: синтезируется в браузере, играет только при включённой музыке */
let rcx=null,rnb=null;
function rustle(kind){try{
 const m=(typeof music!=='undefined')?music:$('melody');if(!m||(m.paused&&!(typeof fbA!=='undefined'&&fbA.src)))return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 if(!rcx)rcx=new AC();if(rcx.state==='suspended')rcx.resume();
 if(!rnb){rnb=rcx.createBuffer(1,rcx.sampleRate*1.2,rcx.sampleRate);const d=rnb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const dur=kind==='open'?.55:kind==='card'?.7:.45,peak=kind==='open'?.16:.11,t0=rcx.currentTime+.01;
 const src=rcx.createBufferSource();src.buffer=rnb;src.playbackRate.value=.9+Math.random()*.3;
 const hp=rcx.createBiquadFilter();hp.type='highpass';hp.frequency.value=1800;
 const bp=rcx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=4200;bp.Q.value=.6;
 const g=rcx.createGain();g.gain.setValueAtTime(0,t0);
 const n=kind==='card'?5:7;
 for(let k=0;k<n;k++){const t=t0+Math.random()*dur*.85,v=peak*(.35+Math.random()*.65);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.linearRampToValueAtTime(v*.2,t+.045+Math.random()*.04)}
 g.gain.linearRampToValueAtTime(0,t0+dur);
 src.connect(hp);hp.connect(bp);bp.connect(g);g.connect(rcx.destination);src.start(t0,Math.random()*.5,dur+.05);
}catch{}}
/* открытие конверта: конверт выезжает в центр, клапан открывается, открытка выезжает */
async function openGift(slot){
 if(working)return;
 if(game.current&&game.current.slot===slot){$('feedback').textContent='';renderGift();return}
 working=true;$('feedback').textContent='';sync();
 const btn=$('letters').children[slot],e=ENV[slot],th=$('theater'),pick=$('letters');
 const reqP=request('open',{slot});reqP.catch(()=>{});
 pick.classList.add('dimall');btn.classList.add('chosen');
 const r0=btn.getBoundingClientRect();
 const ew=Math.min(innerWidth*.84,500),eh=ew*440/620;
 const tx=(innerWidth-ew)/2,ty=(innerHeight-eh)/2+eh*.25;
 const sv=document.createElement('div');sv.className='senv';
 sv.style.cssText=`width:${ew}px;height:${eh}px;--ax:${e.ax*100}%;--ay:${e.ay*100}%`;
 sv.innerHTML=`<div class="inner"></div><div class="cw"><img src="img/card.webp" alt=""></div><img class="body" src="img/env${slot+1}.webp" alt=""><div class="flap"><img src="img/env${slot+1}.webp" alt=""><div class="bk"></div></div>`;
 th.appendChild(sv);th.hidden=false;
 const startT=`translate(${r0.left}px,${r0.top}px) scale(${r0.width/ew})`,endT=`translate(${tx}px,${ty}px)`;
 sv.style.transform=startT;sv.style.setProperty('--t',endT);
 const cleanup=()=>{th.classList.remove('on');setTimeout(()=>{sv.remove();th.hidden=true},400);btn.style.visibility='';btn.classList.remove('chosen');pick.classList.remove('dimall')};
 try{
  await sleep(140);btn.style.visibility='hidden';th.classList.add('on');rustle('lift');
  if(!reduce()&&sv.animate){await sv.animate([{transform:startT},{transform:`translate(${tx}px,${ty-20}px) scale(1.03)`,offset:.75},{transform:endT}],{duration:650,easing:'cubic-bezier(.25,.8,.25,1)'}).finished}
  sv.style.transform=endT;
  sv.classList.add('shake');await sleep(220);sv.classList.remove('shake');
  sv.classList.add('open','lit');rustle('open');sparks(th,tx+ew*e.ax,ty+eh*e.ay);
  await sleep(330);sv.classList.add('back');await sleep(300);
  sv.querySelector('.cw img').style.transform='translateY(-58%)';rustle('card');
  await sleep(620);
  game=await reqP;
  sv.classList.add('gone');
  renderGift();
  cleanup();
 }catch(error){cleanup();failed(error)}
 finally{working=false;sync()}
}
async function boot(){
 if(working)return;
 const transfer=location.hash.match(/^#gift=([a-f0-9-]{36})$/)?.[1];
 working=true;sync();
 try{
  game=await request('view');sync();
  if(transfer){
   await go($('presents'),$('giftTitle'));
   const item=await request('inspect',{transfer});
   if(item.accepted){history.replaceState(null,'',location.pathname+location.search);renderGift();return}
   const g=GIFTS[item.gift-1];
   show(`<div class="trim">Подарок от друга</div><h2 id="giftName">${g.title}</h2><p>${g.desc}</p>
   ${byLine(g.by||(g.pool?'Мари Краснова':'Екатерина Кияткина'))}
   <div class="actions"><button class="primary" id="accept">Принять подарок</button></div>`);
   $('accept').onclick=async ev=>{
    ev.target.disabled=true;
    try{game=await request('accept',{transfer});history.replaceState(null,'',location.pathname+location.search);sync();renderGift()}
    catch(e){failed(e,$('notice'));ev.target.disabled=false}
   }
  }
 }catch(error){failed(error)}
 finally{working=false;sync()}
}
boot();
addEventListener('hashchange',()=>{if(location.hash.startsWith('#gift='))boot()});
document.addEventListener('visibilitychange',async()=>{
 if(!document.hidden&&!working&&game.current){
  try{const before=game.current;game=await request('view');sync();if($('present').open&&$('shareAgain')&&(before.status!==game.current?.status||before.id!==game.current?.id))renderGift()}catch{}
 }
});
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
});
document.addEventListener('click',ev=>{
 const doc=DOCS[ev.target.dataset.doc];
 if(!doc)return;ev.preventDefault();
 $('docTitle').textContent=doc.t;$('termsBody').innerHTML=doc.h;
 $('paperwork').showModal();$('paperwork').scrollTop=0;
});


const note=$('note'),dream=$('dream'),send=$('send'),wish=$('wish'),magic=$('magic');
let pendingId,submitting=false;
$('pen').onclick=()=>dream.focus();
dream.oninput=()=>{pendingId=null;$('error').textContent=''};
note.onsubmit=async ev=>{
 ev.preventDefault();
 if(submitting)return;
 const text=dream.value.trim();
 if(!text){$('error').textContent='Сначала напиши желание.';dream.focus();return}
 submitting=true;send.disabled=true;dream.readOnly=true;
 $('error').textContent='';
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),12000);
 try{
  await wait(260);
  if(CFG.wishUrl)fetch(CFG.wishUrl,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({id:crypto.randomUUID().slice(0,8),text:text.slice(0,1000)}),keepalive:true,signal:ctrl.signal}).catch(()=>{});
 }catch{}finally{clearTimeout(timeout)}
 send.textContent='Загадать желание';dream.blur();note.inert=true;$('pen').hidden=true;
 if(!reduce()&&(Math.abs(wish.getBoundingClientRect().top)>8||wish.style.opacity!=='1'||wish.style.getPropertyValue('--caption')!=='1')){await go(wish);await wait(460)}
 wish.classList.add('ritual');
 try{if(!reduce())await showWish()}finally{
  const previousTop=$('table').getBoundingClientRect().top;
  dream.value='';pendingId=null;note.hidden=true;magic.hidden=true;
  $('final').hidden=false;$('cheers').focus({preventScroll:true});
  const delta=previousTop-$('table').getBoundingClientRect().top;
  if(!reduce()&&Math.abs(delta)>1)$('table').animate([{translate:'0 '+delta+'px'},{translate:'0 0'}],{duration:890,easing:'cubic-bezier(.22,.62,.35,1)'});
 }
};
const film=$('wishFilm');
const idle=$('wishIdle');
if(idle){
 const sync=()=>{
  if(reduce()){idle.pause();return}
  if(wish.classList.contains('on'))idle.play().catch(()=>{});else idle.pause();
 };
 new MutationObserver(sync).observe(wish,{attributes:true,attributeFilter:['class']});sync();
}
dream.addEventListener('focus',()=>{
 if(!reduce()&&film.readyState===0){film.preload='auto';film.load()}
},{once:true});
async function showWish(){
 // 1. листок сворачивается и целиком уходит наверх (видео ещё не идёт)
 wish.classList.add('filming');
 await new Promise(r=>setTimeout(r,1150));
 // 2. только после этого включается видео: листок падает в бокал
 const started=await new Promise(resolve=>{
  const timeout=setTimeout(()=>resolve(false),1500);
  film.muted=true;
  try{film.currentTime=.45}catch{}
  film.play().then(()=>{clearTimeout(timeout);resolve(true)},()=>{clearTimeout(timeout);resolve(false)});
 });
 if(!started){film.pause();wish.classList.remove('filming');return celebrate()}
 film.classList.add('playing');
 await new Promise(resolve=>{
  function finish(){
   clearTimeout(deadline);
   film.removeEventListener('timeupdate',progress);
   film.removeEventListener('ended',finish);
   film.removeEventListener('error',finish);
   film.classList.remove('playing');
   if(!film.ended&&film.currentTime<6.7)film.pause();
   resolve();
  }
  function progress(){if(film.currentTime>=6.7)finish()}
  const deadline=setTimeout(finish,9400);
  film.addEventListener('timeupdate',progress);
  film.addEventListener('ended',finish);
  film.addEventListener('error',finish);
 });
}
function celebrate(){
 const sheet=note.querySelector('.stationery'),paper=sheet.getBoundingClientRect(),r=wish.getBoundingClientRect(),d=Math.min(2,devicePixelRatio);
 const w=r.width,h=r.height,c=magic.getContext('2d');magic.width=w*d;magic.height=h*d;c.scale(d,d);
 const sx=paper.left-r.left+paper.width/2,sy=paper.top-r.top+paper.height/2;
 const seeds=Array.from({length:110},()=>Array.from({length:5},()=>Math.random()));
 const leaf=new Image();leaf.src='img/paper.webp';
 const flares=Array.from({length:32},()=>Math.random());
 function glow(x,y,r,alpha){
   c.save();c.globalAlpha=clamp(alpha);c.globalCompositeOperation='lighter';
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff8c7');g.addColorStop(.21,'#ffb239c9');g.addColorStop(.6,'#ff5e003d');g.addColorStop(1,'#ff520000');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
 }
 return new Promise(resolve=>{
 const start=performance.now();
 function frame(now){
  const t=(now-start)/1000;
  c.clearRect(0,0,w,h);
  if(t>3.9){resolve();return}
  const rect=film.getBoundingClientRect();
  const x=rect.left-r.left+.499*rect.width,y=rect.top-r.top+.273*rect.height;
  const radius=rect.width*.175;
  const fold=sine(seg(t,0,.54)),f2=sine(seg(t,.46,.98)),fly=sine(seg(t,.4,1.66)),burn=seg(t,1.52,2.52);
  const ax=lerp(sx,x,fly),ay=lerp(sy,y-Math.min(143,y*.59),fly)-Math.sin(fly*Math.PI)*h*.16;
  const pw=lerp(sheet.offsetWidth,Math.min(96,radius*.79),sine(seg(t,.13,1.39))),ph=lerp(sheet.offsetHeight,Math.min(86,radius*.72),sine(seg(t,.13,1.39)));
  note.style.opacity=String(1-seg(t,.06,.36));
  if(t<2.53){
   c.save();c.translate(ax,ay);c.rotate(-.05+fly*.32+.12*Math.sin(fly*6));c.globalAlpha=seg(t,.07,.29);
   const v=ph*(1-fold*.5),u=pw*(1-f2*.5);
   c.translate(-u/2,-v/2);
   const border=(1-burn)*u;
   if(burn>0){
    c.beginPath();c.moveTo(0,0);
    for(let i=0;i<32;i++)c.lineTo(border+(flares[i]-.5)*8,i*v/31);
    c.lineTo(0,v);c.closePath();c.clip();
   }
   function piece(px,py,bw,bh,brightness){
    c.save();c.translate(px,py);c.scale(Math.sign(bw),Math.sign(bh));bw=Math.abs(bw);bh=Math.abs(bh);
    c.fillStyle='#ffedcd';c.fillRect(0,0,bw,bh);
    if(leaf.naturalWidth)c.drawImage(leaf,0,0,bw,bh);
    const shade=c.createLinearGradient(0,0,bw,bh);shade.addColorStop(0,'rgba(118,54,10,'+brightness+')');shade.addColorStop(1,'rgba(208,138,63,.04)');c.fillStyle=shade;c.fillRect(0,0,bw,bh);c.strokeStyle='#c89153';c.strokeRect(0,0,bw,bh);c.restore()
   }
   if(fold<1){piece(0,0,pw,ph*.5,.16);piece(0,ph*.5,pw,ph*.5*Math.cos(Math.PI*fold),.4*Math.sin(fold*Math.PI))}
   else{piece(0,0,pw*.5,ph*.5,.2);piece(pw*.5,0,pw*.5*Math.cos(f2*Math.PI),ph*.5,.34*Math.sin(f2*Math.PI))}
   c.restore();
   if(burn>0){
    const fireX=ax+(.5-burn)*u;
    glow(fireX,ay,90,Math.sin(burn*Math.PI)*.7);
    for(let i=0;i<14;i++){
     const a=(t*3+flares[i])%1;
     glow(fireX+8*Math.sin(i*24+t*12),ay+v*.45-a*v*1.72,7+11*(1-a),Math.sin(burn*Math.PI)*(.95-a*.7));
    }
   }
  }
  for(const [a,b,j,l,k] of seeds){
   const f=seg(t,1.52+a*.94,2.45+a*.94);
   if(f>0&&f<1){
    const px=x+(b-.5)*radius*1.4*f+Math.cos(j*11+f*6)*16*Math.sin(f*Math.PI)+(.5-a)*36*(1-f);
    const py=lerp(ay,y+(l-.5)*radius*.23,f*f)-Math.sin(f*Math.PI)*j*37;
    glow(px,py,3+k*6,(1-f*f)*.9);
   }
   const bub=seg(t,2.46+b*.98,2.96+b*.98);
   if(bub>0&&bub<1){
    const bx=x+(a-.5)*radius*1.42+Math.sin(bub*4+l*11)*4;
    const by=y+radius*.31-bub*radius*(.37+k*.49);
    c.save();c.globalAlpha=Math.sin(Math.PI*bub)*.87;c.strokeStyle='#fff5c3';c.lineWidth=.9;c.beginPath();c.arc(bx,by,1+j*2.7,0,Math.PI*2);c.stroke();c.restore();
   }
  }
  if(t>2.42)glow(x,y,radius*.85,.48*Math.sin(Math.PI*seg(t,2.42,3.8)));
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame)
 })
}


const people=[
 {name:'Дарья Шугай',label:'Дарья',role:'Женский коуч ICF',bio:'Помогаю женщинам выйти из тупика, понять, чего они хотят от следующего этапа жизни, и решиться на перемены. В Сочи веду телесную практику «Свободный танец».',instagram:'daria_shugay',x:30.8,order:1},
 {name:'Ольга Злаказова',label:'Ольга',role:'ПредприниМатерь',bio:'Маркетолог, предприниматель и наставник. Больше 18 лет в продажах. Помогаю экспертам собрать продукт, привлечение клиентов и продажи в понятную систему, чтобы доход меньше зависел от разовых запусков.',instagram:'zlakolya',x:41,order:2},
 {name:'Анна Солнечная',label:'Анна',role:'Коуч и тренер по продажам',bio:'Автор метода выстраивания уровня бытия. Больше 20 лет в продажах. Помогаю разобраться, что мешает принять решение, и перевести это решение в действия, которые можно делать регулярно.',instagram:'annasolnechnaya_new',x:59.8,order:3},
 {name:'Екатерина',label:'Екатерина',role:'Веб-дизайнер и автор «Ёлки желаний»',bio:'Создаю сайты для экспертов и предпринимателей. Помогаю показать, чем человек занимается, понятно рассказать о его предложении и провести посетителя до заявки.',instagram:'katya.kiyatkina',x:50.8,order:4},
 {name:'Мари Краснова',label:'Мари',role:'Юрист экспертов',bio:'Помогаю экспертам и предпринимателям разобраться с офертами, договорами, оплатой, возвратами и персональными данными. Объясняю, какие документы нужны именно вашему бизнесу и что стоит привести в порядок в первую очередь.',instagram:'krasnova_yurist',x:69.7,order:5}
];

for(const person of people){
 const b=document.createElement('button');b.textContent=person.label;b.setAttribute('aria-label',person.name);b.setAttribute('aria-haspopup','dialog');
 b.style.setProperty('--x',person.x+'%');b.style.setProperty('--order',person.order);
 b.onclick=()=>{
  $('name').textContent=person.name;$('role').textContent=person.role;$('bio').textContent=person.bio;
  $('social').hidden=false;$('social').href='https://www.instagram.com/'+person.instagram+'/';
  $('social').textContent='Instagram · @'+person.instagram;
  $('person').showModal();$('person').scrollTop=0;
 };
 $('people').append(b);
}


/* ===== цельная история: тексты второй сцены, звук, наезд сцен, сторис ===== */
const hello=$('hello'),roomFilm=$('roomFilm');
let soundOn=false,userOff=false,story=0,roomCaption=1,roomMix=1;
function journeyP(){return PP}
function sceneTick(){
 story=0;
 const vh=innerHeight,p=journeyP(),jb=journey.getBoundingClientRect().bottom;
 const a=sine(seg(p,.74,.93))*clamp(jb/(vh*.9));
 hello.style.opacity=String(a*roomCaption);hello.style.translate='0 '+((1-a)*14).toFixed(1)+'px';hello.classList.toggle('on',a>.6);
 // мягкий микс: музыка тише в комнате, где слышен камин
 const room=sine(seg(p,.55,.9))*clamp(jb/(vh*.8))*roomMix;
 if(soundOn){
  music.volume=clamp(matchMedia('(pointer:coarse)').matches?lerp(.45,.12,room):lerp(.2,.05,room),0,1);
  if(fbA.gain)fbA.gain.gain.value=music.volume;
  if(fbA.src){roomFilm.muted=true;if(fbA.fgain)fbA.fgain.gain.value=clamp(room*.9)}else{roomFilm.muted=false;roomFilm.volume=clamp(room*.9)}
 }
}
const tick=()=>{if(!story)story=requestAnimationFrame(sceneTick)};window.sceneHook=sceneTick;
addEventListener('scroll',tick,{passive:true});addEventListener('resize',tick);tick();

const fbA={ctx:null,src:null,gain:null,buf:null,fsrc:null,fgain:null,fbuf:null};
const coarse=matchMedia('(pointer:coarse)').matches;
async function fbPlay(){
 if(!fbA.ctx)throw new Error('no AudioContext');
 await fbA.ctx.resume();
 if(!fbA.buf){const r=await fetch('audio/ambient.mp3');if(!r.ok)throw new Error('http '+r.status);const ab=await r.arrayBuffer();fbA.buf=await new Promise((res,rej)=>fbA.ctx.decodeAudioData(ab,res,rej))}
 if(!fbA.fbuf){try{const r=await fetch('audio/fire.mp3');const ab=await r.arrayBuffer();fbA.fbuf=await new Promise((res,rej)=>fbA.ctx.decodeAudioData(ab,res,rej))}catch(e){fbA.fbuf=null}}
 fbStop();
 const src=fbA.ctx.createBufferSource();src.buffer=fbA.buf;src.loop=true;
 const g=fbA.ctx.createGain();g.gain.value=.45;src.connect(g);g.connect(fbA.ctx.destination);src.start(0);
 fbA.src=src;fbA.gain=g;
 if(fbA.fbuf){const f=fbA.ctx.createBufferSource();f.buffer=fbA.fbuf;f.loop=true;const fg=fbA.ctx.createGain();fg.gain.value=0;f.connect(fg);fg.connect(fbA.ctx.destination);f.start(0);fbA.fsrc=f;fbA.fgain=fg}
}
function fbStop(){try{fbA.src&&fbA.src.stop()}catch(e){}try{fbA.fsrc&&fbA.fsrc.stop()}catch(e){}fbA.src=null;fbA.gain=null;fbA.fsrc=null;fbA.fgain=null}
let soundBusy=false;
async function setSound(on,byUser){if(soundBusy)return;soundBusy=true;try{await setSound0(on,byUser)}finally{soundBusy=false}}
async function setSound0(on,byUser){if(on){$('sound').classList.remove('pulse');$('sndh').classList.remove('on')}
 if(on){
  // как на основной странице: звук создаётся новым объектом прямо в момент нажатия
  if(!music.__fresh){const m=new Audio('audio/ambient.mp3');m.loop=true;m.preload='auto';m.volume=music.volume;m.__fresh=true;try{music.pause()}catch(e){}music=m}
  // сначала обычный <audio>; если телефон его не запустил за 1,5 с, играем через Web Audio (не зависит от потоковой отдачи файла)
  let ok=false,err='';
  const AC=window.AudioContext||window.webkitAudioContext;
  if(AC&&!fbA.ctx){try{fbA.ctx=new AC();fbA.ctx.resume()}catch(e){}}
  if(coarse&&AC){try{await fbPlay();ok=true}catch(e){err=String(e&&e.message||e)}}
  if(!ok)try{
   await Promise.race([music.play(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),1500))]);
   ok=!music.paused;
  }catch(e){err=String(e&&e.message||e)}
  if(!ok){
   music.pause();
   try{await fbPlay()}catch(e){err+=' / '+String(e&&e.message||e);$('sndh').textContent='Не удалось включить звук ('+err.slice(0,70)+')';$('sndh').classList.add('on');return}
  }
  soundOn=true;if(!fbA.src){roomFilm.muted=false;roomFilm.volume=0}roomFilm.play().catch(()=>{});
 }else{music.pause();fbStop();soundOn=false;roomFilm.muted=true;if(byUser)userOff=true}
 $('sound').setAttribute('aria-pressed',String(soundOn));
 $('sound').title=soundOn?'Выключить музыку':'Включить музыку';$('sound').setAttribute('aria-label',$('sound').title);
 sceneTick();
}
$('sound').onclick=()=>{$('sound').classList.remove('pulse');$('sndh').classList.remove('on');setSound(!soundOn,true)};
$('sound').classList.add('pulse');
addEventListener('scroll',()=>{if(scrollY>innerHeight*.5)$('sndh').classList.remove('on')},{passive:true});
setTimeout(()=>{if(!soundOn&&$('sound').classList.contains('pulse'))$('sndh').classList.add('on');setTimeout(()=>$('sndh').classList.remove('on'),16000)},3200);
// первое нажатие «Заглянуть внутрь» запускает музыку, если её не выключали
for(const id of ['enter','hole'])$(id).addEventListener('click',()=>{if(!soundOn&&!userOff)setSound(true,false)});

/* открытка для сторис 1080 × 1920 */
const storyCard=$('storyCard');
const loadImg=src=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src});
function wrapText(c,text,x,y,maxW,lh){
 const words=text.split(' ');let line='';
 for(const w of words){const t=line?line+' '+w:w;if(c.measureText(t).width>maxW&&line){c.fillText(line,x,y);line=w;y+=lh}else line=t}
 c.fillText(line,x,y);return y+lh;
}
async function drawStory(){
 try{await Promise.all([document.fonts.load('400 60px "Playfair Display"'),document.fonts.load('italic 400 60px "Playfair Display"'),document.fonts.load('400 30px Manrope'),document.fonts.load('italic 500 60px "Playfair Display"')])}catch{}
 const c=storyCard.getContext('2d'),W=1080,H=1920,t=game.current;
 c.fillStyle='#2b050e';c.fillRect(0,0,W,H);
 const bg=await loadImg('img/story-bg.webp');
 if(bg)c.drawImage(bg,0,0,W,H);
 c.textAlign='center';c.fillStyle='#fff0d9';c.shadowColor='#12000a';c.shadowBlur=16;
 c.font='italic 500 70px "Playfair Display"';
 ['Я загадала желание','на 2027 год и получила','подарок от\u00a0Снегурочек!'].forEach((l,k)=>c.fillText(l,W/2,330+k*80));
 c.shadowBlur=0;
 if(t){
  const G=GIFTS[t.gift-1],au=G.by||(G.pool?'Мари Краснова':'Екатерина Кияткина');
  const cx=540,pw=600,top=735,areaTop=795,areaBot=1030;
  c.fillStyle='#8a5a2b';c.font='500 28px "Manrope"';c.fillText('МОЙ ПОДАРОК',cx,top);
  let fs=58,lines;
  const fit=()=>{c.font='italic 500 '+fs+'px "Playfair Display"';const words=G.title.split(' ');lines=[];let l='';for(const w of words){const x=l?l+' '+w:w;if(c.measureText(x).width>pw&&l){lines.push(l);l=w}else l=x}lines.push(l)};
  fit();while(fs>30&&lines.length*fs*1.18>areaBot-areaTop){fs-=2;fit()}
  c.fillStyle='#59152a';let y=areaTop-10+fs;
  for(const l of lines){c.fillText(l,cx,y);y+=fs*1.18}
  /* кружки авторов и подпись */
  const keys=au==='Ольга и Анна'?['olga','anna']:[AVA[au]].filter(Boolean);
  const imgs=await Promise.all(keys.map(k=>loadImg('img/av-'+k+'.webp')));
  const D=70,gap=10,avW=imgs.length?imgs.length*D+(imgs.length-1)*gap:0;
  c.font='400 30px "Manrope"';
  const l1=au.includes(' и ')?'Подарок от Снегурочек —':'Подарок от Снегурочки —';
  const tw=Math.max(c.measureText(l1).width,c.measureText(au).width);
  const total=avW+(avW?20:0)+tw,x0=cx-total/2,cy=1085;
  imgs.forEach((im,k)=>{if(!im)return;const ax=x0+k*(D+gap)+D/2;c.save();c.beginPath();c.arc(ax,cy,D/2,0,Math.PI*2);c.clip();c.drawImage(im,ax-D/2,cy-D/2,D,D);c.restore();c.beginPath();c.arc(ax,cy,D/2,0,Math.PI*2);c.strokeStyle='#aa7645';c.lineWidth=3;c.stroke()});
  c.fillStyle='#8a5a2b';c.textAlign='left';
  const tx=x0+avW+(avW?20:0);c.fillText(l1,tx,cy-4);c.fillText(au,tx,cy+34);
  c.textAlign='center';
 }
 c.shadowColor='#12000a';c.shadowBlur=14;c.fillStyle='#fff0d9';c.font='400 52px "Manrope"';wrapText(c,'Ты тоже можешь загадать желание и открыть свой конверт с подарком',W/2,1640,900,70);
 c.shadowBlur=0;c.fillStyle='#e5c48f';c.font='500 40px "Manrope"';c.fillText(treeURL.replace('https://',''),W/2,1860);
}
$('storyBtn').onclick=async()=>{$('storyNote').textContent='';await drawStory();$('story').showModal()};
$('saveStory').onclick=()=>storyCard.toBlob(async blob=>{
 const file=new File([blob],'elka-zhelaniy-2027.png',{type:'image/png'});
 try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
 $('storyNote').textContent='Открытка сохранена';
},'image/png');
$('copyLink').onclick=async()=>{try{await navigator.clipboard.writeText(treeURL);$('storyNote').textContent='Ссылка скопирована'}catch{$('storyNote').textContent=treeURL}};

/* Сначала прокручивается вся высота кадра, затем пауза и смена фона.
   Одна шкала в обе стороны, без перехвата колеса и жестов. */
(function(){
 const panels=Array.from(main.children,el=>({el}));
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let span=0,frame=0;
 const zoomMQ=matchMedia('(min-width:821px) and (min-aspect-ratio:1/1)');
 function zoomOn(){return zoomMQ.matches&&!reduce()}
 const mobMQ=matchMedia('(max-aspect-ratio:11/10)');
 function mobOn(){return mobMQ.matches&&!reduce()}
 function setup(){
  main.classList.toggle('film',!reduce());
  if(reduce()){
   main.style.height='';roomCaption=roomMix=1;
   for(const {el} of panels)el.classList.add('on');
   for(const {el} of panels){
    el.inert=false;delete el.dataset.stop;
    for(const prop of ['--pin','--caption','--defocus','--dim','transform','opacity','visibility','--z','--names','--zz','--copy'])el.style.removeProperty(prop);
   }
   drawSoon();return;
  }
  const vh=stage.clientHeight;
  span=.4*vh;
  let start=0;
  for(const panel of panels){
   const el=panel.el;
   panel.start=start;
   panel.extra=Math.max(0,el.offsetHeight-vh);
   panel.zoom=(el.id==='welcome'&&zoomOn())?1.95*vh:(el.id==='welcome'&&mobOn())?1.1*vh:0;
   panel.end=start+panel.extra+(el===journey?doorTravel():0)+panel.zoom+(el===journey?.4:el.id==='welcome'?.28:.75)*vh;
   el.dataset.stop=Math.ceil(start);
   start=panel.end+span;
  }
  main.style.height=Math.ceil(start-span+vh)+'px';
  update();
 }
 function update(){
  frame=0;if(!main.classList.contains('film'))return;
  const y=-main.getBoundingClientRect().top;
  for(const [i,{el,start,end,extra,zoom}] of panels.entries()){
   const enter=i?seg(y,start-span,start):1;
   const exit=i<panels.length-1?seg(y,end,end+span):0;
   const visible=enter>0&&exit<1;
   const caption=sine(seg(enter,.3,.85))*(1-sine(seg(exit,.55,1)));
   if(el===journey){roomCaption=caption;roomMix=1-sine(exit)}
   if(caption>.4)el.classList.add('on');else if(!visible)el.classList.remove('on');
   const inactive=!visible||caption<.01;
   if(el.inert!==inactive)el.inert=inactive;
   if(!visible&&el.style.visibility==='hidden')continue;
   el.style.visibility=visible?'visible':'hidden';
   el.style.opacity=visible?'1':'0';
   // экран не проявляется из прозрачности: новый выезжает снизу вместе со скроллом, прежний слегка уходит вверх и темнеет
   el.style.transform=!visible?'':enter<1?'translate3d(0,'+((1-sine(enter))*100).toFixed(2)+'%,0)':exit>0?'translate3d(0,'+(-18*sine(exit)).toFixed(2)+'%,0)':'';
   el.style.setProperty('--dim',exit>0?(.6*sine(exit)).toFixed(3):'0');
   if(!visible)continue;
   el.style.setProperty('--pin',-clamp(y-start,0,extra)+'px');
   el.style.setProperty('--sp',clamp((y-start)/Math.max(1,end-start)).toFixed(4));
   if(el.id==='welcome'){const mob=mobOn();const z=zoom?seg(clamp((y-start-extra)/zoom),mob?.2:.45,1):1;if(mob){const pic=el.querySelector('.cast picture');if(pic){const y0=pic.offsetTop,B=y0+pic.offsetHeight,k=clamp((B-30)/Math.max(1,B-y0),1,2)-1;el.style.setProperty('--zs',k.toFixed(4))}}el.style.setProperty('--z',z.toFixed(4));el.style.setProperty('--names',mob?'1':sine(seg(z,.02,.32)).toFixed(3));{const u=seg(z,0,.96);el.style.setProperty('--zz',(u*u*u*(u*(6*u-15)+10)).toFixed(4))};el.style.setProperty('--copy',(1-sine(seg(z,0,.35))).toFixed(3))}
   el.style.setProperty('--caption',caption);
   el.style.setProperty('--defocus','none');
  }
  sceneTick();
 }
 addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(update)},{passive:true});
 // когда на телефоне открыта клавиатура, высота окна меняется — сцену в этот момент не пересобираем, иначе экран «обновляется» и поле ввода теряет фокус
 const typing=()=>{const a=document.activeElement;return !!a&&/^(TEXTAREA|INPUT)$/.test(a.tagName)};
 let lastW=innerWidth;
 const safeSetup=()=>{if(typing()&&innerWidth===lastW)return;lastW=innerWidth;setup()};
 addEventListener('focusout',()=>setTimeout(()=>{if(!typing())setup()},350));
 addEventListener('resize',safeSetup);
 motion.addEventListener('change',setup);
 if('ResizeObserver' in window){
  const observer=new ResizeObserver(safeSetup);
  panels.forEach(({el})=>observer.observe(el));
 }
 document.fonts.ready.then(setup);addEventListener('load',setup);setup();
})();

/* ===== появление текстов и элементов: подъём + проявление, ступенями; запускается, когда сцена становится активной ===== */
(function(){
 const groups=[
  ['.cast picture',0,'fade'],['.cast-copy h2',.15],['.cast-copy .lead',.55],['.cast > .hint',.2],['#people button',.2,'step'],
  ['#note h2',.1],['#note label',.55],['#note .stationery',.8],['#send',1.1],['#private',1.35],
  ['#final h2',.1],['#final p',.7],['#final .btn',1.1],
  ['#presents h2',.1],['#guide',.5],['#guide2',.7],['#letters .env',.9,'step'],
  ['#finale .fin-copy h2',.2],['#finale .fin-copy p:not(.sign)',.9],['#finale .fin-copy .sign',1.6],
  ['#share .fin-copy h2',.2],['#share .share-lead',.8],['#share .fin-actions .btn',1.3,'step']
 ];
 const late=[];
 for(const [sel,d,mode] of groups)document.querySelectorAll(sel).forEach((el,i)=>{
  el.classList.add('rv');if(mode==='fade')el.classList.add('rv-fade');
  el.style.setProperty('--d',(d+(mode==='step'?i*(sel==='#letters .env'?.11:.12):0)).toFixed(2)+'s');
  if(el.closest('#final'))late.push(el);
 });
 if(reduce()||!('IntersectionObserver' in window)){late.forEach(e=>e.classList.add('in','done'));return}
 const io=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;
  e.target.classList.add('in');io.unobserve(e.target);
  setTimeout(()=>e.target.classList.add('done'),3600);
 }),{threshold:.3,rootMargin:'0px 0px -6% 0px'});
 late.forEach(e=>io.observe(e));
})();

/* видео бокала совмещается с фоном-картинкой: бокал в видео и на фоне — в одном месте и размере */
(function(){
 const t=$('table');if(!t)return;
 function fit(){
  const tw=t.clientWidth,th=t.clientHeight;if(!tw||!th)return;
  const s=Math.max(tw/1774,th/887),bw=1774*s,bh=887*s,x0=(tw-bw)/2,y0=(th-bh)/2;
  const vw=.6364*bw;
  t.style.setProperty('--ww',vw+'px');t.style.setProperty('--wl',(x0+.4047*bw)+'px');t.style.setProperty('--wt',(y0+.0688*bh)+'px');
 }
 addEventListener('resize',fit);addEventListener('load',fit);fit();
 if('ResizeObserver' in window)new ResizeObserver(fit).observe(t);
})();

/* снежинки на финальной сцене */
(function(){
 const fin=$('finale');if(!fin)return;
 const snow=document.createElement('div');snow.className='snowfall';snow.setAttribute('aria-hidden','true');
 for(let i=0;i<26;i++){const s=document.createElement('i');s.style.left=(Math.random()*100).toFixed(1)+'%';s.style.setProperty('--sz',(2+Math.random()*3.2).toFixed(1)+'px');s.style.animationDuration=(9+Math.random()*9).toFixed(1)+'s';s.style.animationDelay=(-Math.random()*14).toFixed(1)+'s';s.style.setProperty('--dx',((Math.random()-.5)*60).toFixed(0)+'px');snow.appendChild(s)}
 fin.appendChild(snow);
})();
// Ограничение скорости прокрутки: экраны нельзя пролистать одним резким движением колеса
(()=>{
 const fine=matchMedia('(hover:hover) and (pointer:fine)');
 if(!fine.matches||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const doc=document.scrollingElement||document.documentElement;
 let target=null,raf=0,last=0;
 const max=()=>doc.scrollHeight-innerHeight;
 const clamp=v=>Math.max(0,Math.min(max(),v));
 const speed=()=>innerHeight*1.15; // px в секунду
 const blocked=e=>document.querySelector('dialog[open]')||(e.target.closest&&e.target.closest('textarea,input,dialog'));
 function step(t){
  const dt=Math.min(.05,(t-last)/1000||.016);last=t;
  const cur=doc.scrollTop,diff=target-cur,lim=speed()*dt;
  if(Math.abs(diff)<=lim){window.scrollTo(0,target);target=null;raf=0;return}
  window.scrollTo(0,cur+Math.sign(diff)*lim);
  raf=requestAnimationFrame(step);
 }
 function go(to){
  target=clamp(to);
  if(!raf){last=performance.now();raf=requestAnimationFrame(step)}
 }
 addEventListener('wheel',e=>{
  if(e.ctrlKey||blocked(e))return;
  e.preventDefault();
  let d=e.deltaY;if(e.deltaMode===1)d*=34;else if(e.deltaMode===2)d*=innerHeight;
  d=Math.max(-innerHeight*.5,Math.min(innerHeight*.5,d));
  const base=target==null?doc.scrollTop:target;
  go(Math.max(doc.scrollTop-innerHeight*1.2,Math.min(doc.scrollTop+innerHeight*1.2,base+d)));
 },{passive:false});
 addEventListener('keydown',e=>{
  if(blocked(e)||e.altKey||e.ctrlKey||e.metaKey)return;
  const k=e.key,h=innerHeight;let d=0;
  if(k==='ArrowDown')d=60;else if(k==='ArrowUp')d=-60;
  else if(k==='PageDown'||(k===' '&&!e.shiftKey))d=h*.85;
  else if(k==='PageUp'||(k===' '&&e.shiftKey))d=-h*.85;
  else return;
  e.preventDefault();go((target==null?doc.scrollTop:target)+d);
 });
 // перетаскивание полосы прокрутки и якоря — отменяют текущую анимацию
 addEventListener('pointerdown',()=>{target=null});
})();

/* Подпись «Нажми на имя…» стоит сразу под нижним рядом имён (компьютер) */
(function(){
 const hint=document.querySelector('.cast > .hint'),people=document.getElementById('people'),cast=document.querySelector('.cast');
 if(!hint||!people||!cast)return;
 const wide=matchMedia('(min-width:821px) and (min-aspect-ratio:1/1)');
 let q=0;
 function place(){
  q=0;
  if(!wide.matches){hint.style.top='';hint.style.removeProperty('bottom');return}
  let low=0;
  for(const b of people.querySelectorAll('button')){const r=b.getBoundingClientRect();if(r.bottom>low)low=r.bottom}
  const c=cast.getBoundingClientRect();
  const hh=hint.getBoundingClientRect().height;
  hint.style.setProperty('bottom','auto','important');
  hint.style.top=(Math.min(innerHeight-hh-8,low+34)-c.top)+'px';
 }
 let tm=0;const go=()=>{if(!q)q=requestAnimationFrame(place);clearTimeout(tm);tm=setTimeout(place,300)};
 addEventListener('scroll',go,{passive:true});addEventListener('resize',go);
 go();
})();
