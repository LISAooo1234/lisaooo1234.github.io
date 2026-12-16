// The cover morphs the same 18 buttons between a spiral, a circle and a contact sheet.
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const num = i => String(i).padStart(2, '0');
const caption=$('.orbit-caption');
const clamp = x => Math.min(1, Math.max(0, x));
const mix = (a,b,t) => a+(b-a)*t;
const circle = Math.PI*2;
const cover = $('.cover'), orbit = $('.orbit'), greeting = $('.hello');
const layouts = $$('.layouts button');
const ink=$('h1 .ink'), coverTools=$('.cover-tools');
const count = covers.length;
// The shared image contains six columns in the same order as orbitItems.
const columns = 6;
const frames = Array.from({length:count}, (_,i) => {
  const el = document.createElement('button');
  el.className = 'frame';
  el.dataset.key=covers[i];
  el.setAttribute('aria-label', '打开'+coverTitle(covers[i]));
  el.innerHTML = '<span class="mat"><img class="tile" alt="" draggable="false"><span class="cover-label">'+coverLabels[covers[i]]+'</span></span>';
  const img = $('img',el);
  img.style.left = -(i%columns)*100+'%';
  img.style.top = -Math.floor(i/columns)*100+'%';
  img.onerror = () => {
    img.onerror = null;
    img.classList.remove('tile');
    img.src = coverURL(covers[i]);
  };
  orbit.append(el);
  return {el, img, lift:0};
});

let previewStarted=false, hdStarted=false;
function loadCovers(){
  if(previewStarted) return;
  previewStarted=true;
  const src=assetPath('assets/previews/orbit.webp');
  for(const {img} of frames) img.src=src;
}
async function loadHighResCovers(){
  if(hdStarted) return;
  hdStarted=true;
  const sheet=new Image();
  sheet.src=assetPath('assets/previews/orbit-hd.webp');
  try {
    await sheet.decode();
    for(const {img} of frames){
      img.classList.add('tile');
      img.src=sheet.src;
    }
  } catch { hdStarted=false; } // Keep the small covers visible on a slow or failed request.
}
// A direct article link should not compete with the ring for bandwidth.
let entryReady=!location.hash || location.hash==='#home';
if(!entryReady) window.addEventListener('load',()=>{
  entryReady=true;
  requestAnimationFrame(onScroll);
},{once:true});

let diameter, height, width, travel;
let progress = 0, turn = 0, velocity = 0, cursorX = 0, cursorY = 0, parallaxX = 0, parallaxY = 0;
let grid = 0, layout = 0, current = -1, angleAtSwitch = 0, drag = null, blockClick = false;
let last = 0, start = 0, running = false, active = true, introDone = false;
const spin = () => { if (!running && active) { running = true; requestAnimationFrame(draw); } };
function measure(){
  diameter = orbit.offsetWidth;
  height = cover.offsetHeight;
  width = cover.offsetWidth;
  travel = height * .93;
  onScroll();
}
function onScroll(){
  progress = clamp(scrollY / Math.max(1,travel));
  active = scrollY < height && !document.hidden && !document.querySelector('dialog[open]');
  if(active && entryReady){
    loadCovers();
    spin();
  }
}
function choose(i) {
  if (current === i) return;
  if (current !== -1) frames[current].el.classList.remove('pointed');
  if (i !== -1) frames[i].el.classList.add('pointed');
  current = i;
  if (i>=0) {
    caption.textContent=coverTitle(covers[i]);
    if(diameter*.1355*1.6*devicePixelRatio>184 && matchMedia('(hover:hover)').matches) loadHighResCovers();
  }
  caption.classList.toggle('visible', i>=0);
  spin();
}
function changeLayout(n){
  if(layout === n) return;
  layout = n;
  if(n) loadHighResCovers();
  choose(-1);
  velocity = 0;
  angleAtSwitch = turn;
  for (let [index, b] of layouts.entries()) b.setAttribute('aria-pressed',index===layout);
  orbit.style.cursor = n ? 'default':'grab';
  orbit.classList.toggle('grid', Boolean(n));
  orbit.setAttribute('aria-label', n ? '封面网格，点击阅读':'封面环，拖动旋转，点击阅读');
  if (n) greeting.inert = true;
  if (scrollY>0 && scrollY<height) window.scrollTo(0,0);
  spin();
}
layouts.forEach((b,i)=>b.addEventListener('click',()=>changeLayout(i)));

$$('a[href="#home"]').forEach(a=>a.addEventListener('click',()=>changeLayout(0)));

function draw(now){
  running = false;
  if(!active) return;
  if (!start) start = now;
  const elapsed = now-start;
  const dt = Math.min(40,now-(last || now));
  last = now;
  const still = motion.matches;
  const damp = still ? 1 : 1-Math.exp(-dt/82);
  const curtain = still ? 0 : progress*progress*(3-2*progress);
  const intro = still || introDone ? 1 : clamp(elapsed/1610);
  const fan = 1-Math.pow(1-clamp(intro/.35),3);
  introDone = intro >= 1 || progress > .03;
  grid = mix(grid,layout,still?1:1-Math.exp(-dt/144));
  if(Math.abs(grid-layout)<.001) grid = layout;
  if(!drag && !layout && current===-1 && introDone && !still){
    turn += dt * (velocity + .000046);
    velocity *= Math.exp(-dt/390);
    turn %= circle;
  }
  parallaxX = mix(parallaxX,cursorX,damp*.5);
  parallaxY = mix(parallaxY,cursorY,damp*.5);
  const cols = width > height*.96 ? 6 : 3;
  const rows = count/cols;
  const pitch = Math.min(width*(cols===6 ? .8 : .88)/cols, (height-Math.min(height*.32,218))/(rows*.72),205);
  const size = diameter*.1355;
  const words = clamp((intro-.22)*1.65)*(1-clamp(grid*3))*(1-clamp(curtain*1.8));
  ink.style.strokeDashoffset = 1-clamp((intro-.64)/.33)*words;
  greeting.style.opacity = words;
  greeting.style.transform = 'translateY('+(12*(1-words))+'px) scale('+(.95+.05*words)+')';
  greeting.style.filter = words===1||words===0 ? 'none' : 'blur('+((1-words)*7)+'px)';
  greeting.inert = words < .5;
  coverTools.style.opacity=1-clamp(curtain*3);
  coverTools.style.visibility=curtain>.33?'hidden':'visible';
  orbit.style.visibility = 'visible';
  orbit.style.opacity = 1-clamp((curtain-.38)/.62);
  orbit.inert = curtain>.9;
  let animating = grid !== layout;
  for(let i=0;i<count;i++){
    const f = frames[i];
    const picked = current===i && !drag;
    f.lift = mix(f.lift,Number(picked),damp);
    if(Math.abs(f.lift-Number(picked))<.001) f.lift = Number(picked);
    else animating = true;
    // Let the outer pictures settle before the inner coil catches up.
    const fraction = i/(count-1);
    const t = 1-Math.pow(1-clamp((intro-.22-.19*(1-fraction))/.59),3);
    const phi = i*circle/count-Math.PI/2;
    const theta = phi+turn+(1-t)*(1.52-2.36*(1-fraction))-(1-fan)*2.25+curtain*(.97+i*.025);
    const radius = diameter*(.423*mix(.055+1.04*fraction,1,t)*fan+curtain*(.24+.1*Math.sin(i*11)));
    const g = grid*grid*(3-2*grid);
    const gx = (i%cols-(cols-1)/2) * pitch;
    const gy = (Math.floor(i/cols)-(rows-1)/2)*pitch*.72;
    const hover = f.lift;
    let x = mix(Math.cos(theta)*radius+parallaxX,gx,g);
    let y = mix(Math.sin(theta)*radius+parallaxY,gy,g);
    const scale = mix(.61+.19*fan+.20*t, pitch*.91/size,g)*(1+hover*mix(.6,.055,g));
    // Lift the frame toward the viewer, taking the shortest route to upright.
    const rot = theta - circle*Math.round((phi+(grid?angleAtSwitch:turn))/circle);
    const a = mix(rot*(1-g),0,hover);
    y -= 5*hover;
    const bound = Math.max(0,(width-size*scale)/2-7);
    if (hover) x = mix(x,Math.max(-bound,Math.min(bound,x)),hover);
    f.el.style.zIndex = hover>.01 ? String(80+Math.round(hover*60)):String(i+1);
    f.el.style.transform = 'translate3d('+x+'px,'+y+'px,0) rotate('+a+'rad) scale('+(scale/2)+')';
  }
  if (!still && (!introDone || !layout && current===-1 || animating || Math.abs(cursorX-parallaxX)>.02 || Math.abs(cursorY-parallaxY)>.02)) spin();
}
const targetIndex = e => frames.findIndex(f=>f.el===e.target.closest('.frame'));
function pointerAngle(e){
  const bounds = orbit.getBoundingClientRect();
  return Math.atan2(e.clientY-bounds.top-bounds.height/2,e.clientX-bounds.left-bounds.width/2);
}
orbit.addEventListener('pointerdown',e=>{
  blockClick=false;
  if(layout || e.button!==0 || !e.isPrimary) return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:pointerAngle(e),time:performance.now()};
  velocity = 0;
});
cover.addEventListener('pointermove',e=>{
  if(drag && drag.id===e.pointerId){
    if(!blockClick && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5) return;
    if(!blockClick){
      orbit.setPointerCapture(e.pointerId);
      orbit.classList.add('grabbing');
      choose(-1);blockClick=true;
    }
    const a = pointerAngle(e), now = performance.now();
    const delta = Math.atan2(Math.sin(a-drag.a),Math.cos(a-drag.a));
    velocity = mix(velocity,Math.min(.006,Math.max(-.006,delta/Math.max(5,now-drag.time))),.4);
    turn += delta;
    drag.a=a;drag.time=now;spin();
  }else if(e.pointerType!=='touch'){
    if(!motion.matches){
      cursorX = (e.clientX/width-.5)*diameter*.017;
      cursorY = (e.clientY/height-.5)*diameter*.017;
    }
    if(introDone && !drag && !blockClick) choose(targetIndex(e));
    spin();
  }
});
function endDrag(e){
  if(!drag || e.pointerId!==drag.id) return;
  if(performance.now()-drag.time>80) velocity=0;
  orbit.classList.remove('grabbing');drag=null;
  setTimeout(()=>{blockClick=false},50);
  spin();
}
window.addEventListener('pointerup',endDrag);
window.addEventListener('pointercancel',endDrag);
cover.addEventListener('pointerleave',()=>{choose(-1);cursorX=cursorY=0;spin()});
orbit.addEventListener('click',e=>{
  const i=targetIndex(e);
  if(i===-1 || blockClick) return;
  choose(-1);
  if(typeof rememberPage==='function') openPanel(covers[i]);
  else document.addEventListener('DOMContentLoaded',()=>openPanel(covers[i]),{once:true});
});
orbit.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')) choose(targetIndex(e))});
orbit.addEventListener('focusout',()=>choose(-1));
window.addEventListener('resize',measure);
window.addEventListener('scroll',onScroll,{passive:true});
document.addEventListener('visibilitychange',onScroll);
motion.addEventListener('change',spin);
measure();
