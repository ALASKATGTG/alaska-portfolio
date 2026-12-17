const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const menu=$('#menu');
const hero=$('.hero');
const stage=$('#stage');
const links=$$('#navigation a');
const sections=links.map(link=>$(link.hash));
const background=new Audio();
background.preload='none';
background.loop=true;
background.volume=.46;
const sound=$('#sound');
let toastTimer;
function notify(msg){
  const toast=$('#message');
  clearTimeout(toastTimer);
  toast.textContent=msg;
  toast.classList.add('visible');
  toastTimer=setTimeout(()=>toast.classList.remove('visible'),2800);
}
function displaySound(){
  sound.setAttribute('aria-pressed',String(!background.paused));
  $('#sound-label').textContent=background.paused?'Звук выкл.':'Звук вкл.';
}
background.addEventListener('play',displaySound);
background.addEventListener('pause',displaySound);
sound.addEventListener('click',async()=>{
  if(!background.paused)return background.pause();
  if(!background.getAttribute('src'))background.src='assets/aurora.mp3';
  try{await background.play()}catch{displaySound();notify('Не удалось включить музыку')}
});
$('#copy-name').addEventListener('click',async()=>{
  try{
    await navigator.clipboard.writeText('@alaskacom');
    notify('Скопировано @alaskacom');
  }catch{
    const t=document.createElement('textarea');
    t.value='@alaskacom';t.style.cssText='position:fixed;left:0;top:0;opacity:0';
    document.body.append(t);t.select();
    const ok=document.execCommand('copy');t.remove();
    notify(ok?'Скопировано @alaskacom':'Мой Telegram — @alaskacom');
  }
});
function navState(open){
  document.body.classList.toggle('menu-on',open);
  menu.setAttribute('aria-expanded',String(open));
}
menu.addEventListener('click',()=>navState(!document.body.classList.contains('menu-on')));
document.addEventListener('click',e=>{if(!menu.contains(e.target))navState(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('menu-on')){navState(false);menu.focus()}});
document.addEventListener('focusin',e=>{if(!$('#header').contains(e.target))navState(false)});
let previousSection=-1;
function followScroll(){
  document.body.classList.toggle('scrolled',scrollY>35);
  let current=0;
  sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=Math.min(innerHeight*.39,330))current=i});
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)current=sections.length-1;
  if(current!==previousSection){
    links.forEach((link,i)=>i===current?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
    previousSection=current;
  }
}
window.addEventListener('scroll',followScroll,{passive:true});
followScroll();

// Deterministic field keeps the stars in place on resize.
const stars=$('#stars');
function drawStars(){
  const w=stars.clientWidth,h=stars.clientHeight,ratio=Math.min(devicePixelRatio||1,2);
  stars.width=w*ratio;stars.height=h*ratio;
  const c=stars.getContext('2d');c.scale(ratio,ratio);
  let seed=64;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<w*h/2850;i++){
    let x=rand()*w,y=rand()*h;
    const right=w<=790?y/h>.5:x/w>.45;
    const size=.28+Math.pow(rand(),3)*(right?1.38:.93);
    c.globalAlpha=(.23+rand()*.65)*(right?.95:.53);
    c.fillStyle=rand()>.42?'#789bff':'#b0c9fd';
    c.shadowColor='#386aff';c.shadowBlur=size>1.17?8:0;
    c.beginPath();c.arc(x,y,size,0,Math.PI*2);c.fill();
    if(size>1.56){
      c.fillRect(x-.35,y-size*2.7,.7,size*5.4);c.fillRect(x-size*2.7,y-.35,size*5.4,.7);
    }
  }
}
let scene,heroVisible=true,animationFrame=0,lastPaint=-100;
const cursor={x:0,y:0,dx:0,dy:0};
function setPointer(e){
  if(motion.matches)return;
  cursor.dx=(e.clientX/innerWidth-.5)*2;
  cursor.dy=(e.clientY/innerHeight-.5)*2;
}
hero.addEventListener('pointermove',setPointer,{passive:true});
hero.addEventListener('pointerleave',()=>{cursor.dx=cursor.dy=0});
function paint(t){
  const still=motion.matches;
  cursor.x=still?0:cursor.x+(cursor.dx-cursor.x)*.13;
  cursor.y=still?0:cursor.y+(cursor.dy-cursor.y)*.13;
  stage.style.setProperty('--px',cursor.x.toFixed(3));stage.style.setProperty('--py',cursor.y.toFixed(3));
  scene?.render(t,cursor.x,cursor.y,still);
}
function tick(t){
  animationFrame=0;
  if(document.hidden||!heroVisible||motion.matches||$('#demo').open)return;
  if(t-lastPaint>29){paint(t);lastPaint=t}
  animationFrame=requestAnimationFrame(tick);
}
function resume(){
  if(motion.matches){paint(performance.now());return}
  if(!animationFrame)animationFrame=requestAnimationFrame(tick);
}
new IntersectionObserver(entries=>{heroVisible=entries[0].isIntersecting;resume()}).observe(hero);
document.addEventListener('visibilitychange',resume);
motion.addEventListener('change',resume);
new ResizeObserver(()=>{drawStars();scene?.resize();paint(performance.now());followScroll()}).observe(hero);
window.addEventListener('resize',()=>{if(innerWidth>790)navState(false)});
const canvas=$('#models');
async function load3D(){
  const fallback=$('#fallback');
  try {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
    if(!gl)return;
    const {makeModels}=await import('./models.js');
    scene=makeModels(canvas,fallback,gl);
    paint(performance.now());
    canvas.addEventListener('pointermove',e=>{if(!motion.matches)scene.hit(e)});
    canvas.addEventListener('click',e=>{if(!motion.matches)scene.hit(e,true)});
    resume();
  } catch(error) {
    scene=null;fallback.hidden=false;
    console.warn('3D preview unavailable',error);
  }
}
load3D();
for(const card of $$('.project')){
  card.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||motion.matches)return;
    const r=card.getBoundingClientRect();
    card.style.setProperty('--tilt-x',((.5-(e.clientY-r.top)/r.height)*8)+'deg');
    card.style.setProperty('--tilt-y',(((e.clientX-r.left)/r.width-.5)*10)+'deg');
  });
  card.addEventListener('pointerleave',()=>{card.style.removeProperty('--tilt-x');card.style.removeProperty('--tilt-y')});
}
if('IntersectionObserver' in window){
  const reveals=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      reveals.unobserve(entry.target);
      if(motion.matches)continue;
      const an=entry.target.animate([{transform:'perspective(1000px) translateY(36px) rotateX(-8deg)',opacity:0},{transform:'none',opacity:1}],{duration:790,easing:'cubic-bezier(.15,1,.25,1)',fill:'backwards',delay:innerWidth>790?Math.max(0,$$('.project').indexOf(entry.target))*85:0});
      an.onfinish=()=>an.cancel();
    }
  },{threshold:.08});
  $$('.content>h2,.project,.about-text,.services,#contact .wrap').forEach(el=>reveals.observe(el));
}
for(const model of $$('#fallback span')){
  model.addEventListener('click',()=>{
    if(motion.matches)return;
    model.animate([{rotate:'0 1 0 0deg'},{rotate:'0 1 0 360deg'}],{duration:1050,easing:'cubic-bezier(.15,.55,.18,1)'});
  });
}
