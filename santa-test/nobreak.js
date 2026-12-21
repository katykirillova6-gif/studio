/* Предлоги, союзы и частицы не остаются в конце строки: склеиваем их со следующим словом неразрывным пробелом */
(function(){
const W='а|б|бы|в|во|во|да|для|до|за|и|из|или|к|ко|ли|на|над|не|ни|но|о|об|от|по|под|при|про|с|со|у|же|что|как|то|ей|их|ему|её|ее|мы|ты|вы|он|она|они|я|нам|нас|вам|вас|тебе|тебя|мне|меня|уже|ещё|еще|там|тут|вот|так|все|всё|нет|для|без|над|между|через|чтобы|если|когда|где|тоже|даже';
const re=new RegExp('(^|[\\s(«„"—–-])('+W+')[ \\t\\n]+(?=[^\\s])','giu');
const skip={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,NOSCRIPT:1,CODE:1,PRE:1,SVG:1};
function fix(root){
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){
  const p=n.parentNode;if(!p||skip[p.nodeName.toUpperCase()]||p.isContentEditable)return NodeFilter.FILTER_REJECT;
  return /[а-яё]/i.test(n.nodeValue)&&/ /.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});
 const list=[];while(w.nextNode())list.push(w.currentNode);
 for(const n of list){const v=n.nodeValue.replace(re,(m,a,b)=>a+b+'\u00a0');if(v!==n.nodeValue)n.nodeValue=v}
}
function run(){fix(document.body)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
let t=0;
const cfg={childList:true,subtree:true,characterData:true};
const obs=new MutationObserver(()=>{if(t)return;t=setTimeout(()=>{t=0;obs.disconnect();run();obs.observe(document.body,cfg)},120)});
obs.observe(document.body||document.documentElement,cfg);
})();

/* видео — только фон: без плеера, на весь экран, играют сами (в том числе в режиме экономии заряда — после первого касания) */
(function(){
const vs=()=>document.querySelectorAll('video');
function prep(){vs().forEach(v=>{v.controls=false;v.removeAttribute('controls');v.muted=true;v.defaultMuted=true;v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.setAttribute('x5-playsinline','');v.setAttribute('x-webkit-airplay','deny');v.setAttribute('controlslist','nodownload nofullscreen noremoteplayback');v.disablePictureInPicture=true;v.disableRemotePlayback=true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prep);else prep();
function kick(){vs().forEach(v=>{const sc=v.closest('main > section, main > div, #journey');if(!sc||sc.style.visibility==='hidden')return;if(v.id==='wishIdle'&&!sc.classList.contains('on'))return;if(v.paused&&v.loop)v.play().catch(()=>{})})}
['touchstart','pointerdown','scroll'].forEach(e=>addEventListener(e,kick,{passive:true,once:false}));
})();

/* Клавиатура на телефоне не должна сдвигать страницу: запоминаем положение и возвращаем его, пока открывается клавиатура */
(function(){
 var d=document.getElementById('dream');if(!d)return;
 var y=null,t=0;
 var hold=function(){var end=Date.now()+900;(function f(){if(y!==null&&Math.abs(scrollY-y)>1)scrollTo(0,y);if(Date.now()<end&&y!==null)requestAnimationFrame(f);else y=null})()};
 var mark=function(){y=scrollY};
 d.addEventListener('touchstart',mark,{passive:true});d.addEventListener('pointerdown',mark);
 d.addEventListener('focus',function(){if(y===null)y=scrollY;hold()});
 if(window.visualViewport)visualViewport.addEventListener('resize',function(){if(document.activeElement===d){if(y===null)y=scrollY;hold()}});
})();

/* Высота экрана для фона сцены с бокалом: запоминаем, пока клавиатура не открыта, чтобы видео не поднималось вместе с ней */
(function(){
 var set=function(){var a=document.activeElement;if(a&&/^(TEXTAREA|INPUT)$/.test(a.tagName)&&document.documentElement.style.getPropertyValue('--wh'))return;document.documentElement.style.setProperty('--wh',Math.max(innerHeight,document.documentElement.clientHeight)+'px')};
 set();addEventListener('resize',set);addEventListener('orientationchange',function(){setTimeout(set,300)});
})();
