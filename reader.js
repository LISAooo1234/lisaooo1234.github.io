// A cover can open any project, essay, or case without losing the current page position.
const writings=[...cases,...notes];
for (const item of writings) coverTitles[item.id]=item.title;
for (const {el} of frames) el.setAttribute('aria-label','打开'+coverTitle(el.dataset.key));
const readingTrail=[];
const byId=id=>writings.find(w=>w.id===id);
const back=$('.back-page',detail);
const tocButton=$('.toc-toggle',detail);
function contentsVisible(expanded) {
  detail.classList.toggle('with-toc',expanded);
  tocButton.setAttribute('aria-expanded',expanded);
  tocButton.textContent=expanded?'收起':'目录';
}
tocButton.onclick=()=>contentsVisible(!detail.classList.contains('with-toc'));
detail.addEventListener('click',event=>{
  if(detail.classList.contains('with-toc')&&!event.target.closest('.toc,.toc-toggle'))contentsVisible(false);
});
detail.addEventListener('cancel',event=>{
  if(detail.classList.contains('with-toc')){event.preventDefault();contentsVisible(false)}
});
let initialHash='', currentPage='';
const arrow='<svg aria-hidden="true"><use href="#arrow"/></svg>';
const external='<svg aria-hidden="true"><use href="#external"/></svg>';
function setAddress(hash){
  try {history.replaceState(null,'',location.pathname+location.search+hash)}catch{}
}
// Use the browser's history for project links so a phone's Back gesture and the
// reader's Back button restore the same article. Keep the local trail for file previews.
function pushCase(id){
  if(location.protocol==='file:')return false;
  try{
    const previous=history.state?.caseDepth ? history.state : null;
    if(previous)history.replaceState({...previous,position:detail.scrollTop},'');
    history.pushState({caseDepth:(previous?.caseDepth||0)+1,origin:initialHash,id},'','#internship/'+id);
    return true;
  }catch{return false}
}
function rememberPage(id) {
  if(!detail.open)initialHash=location.hash;
  // A topic opened from a note or the Q&A panel keeps that panel as its way back.
  if(groupFor(id)&&detail.open&&currentPage&&!groupFor(currentPage))readingTrail.push({id:currentPage,y:detail.scrollTop});
  if(groupFor(id)&&pushCase(id)){
    currentPage=id;
    return;
  }
  if(detail.open && currentPage!==id)readingTrail.push({id:currentPage,y:detail.scrollTop});
  currentPage=id;
  if(byId(id))setAddress((groupFor(id)?'#internship/':'#notes/')+id);
  else if(detail.open)setAddress(initialHash);
}
function endReading(){
  contentsVisible(false);
  readingTrail.length=0;currentPage='';
  const depth=history.state?.caseDepth;
  if(depth){
    history.go(-depth);
  }else if(location.hash.includes('/'))setAddress(initialHash);
}
function revealPage(){
  contentsVisible(false);
  back.hidden=!readingTrail.length && !(history.state?.caseDepth>1);
  if(!detail.open)show(detail);
  else{
    detail.scrollTop=0;
    $('.close',detail).focus({preventScroll:true});
    if(!motion.matches)$('.panel-body',detail).animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:320});
  }
  refreshProgress();
  requestAnimationFrame(refreshProgress);
}
back.onclick=()=>{
  if(history.state?.caseDepth>1){history.back();return}
  const prior=readingTrail.pop();
  if(!prior)return;
  currentPage=prior.id;
  const item=byId(currentPage);
  setAddress(item?(cases.includes(item)?'#internship/':'#notes/')+currentPage:initialHash);
  openPanel(currentPage,true);
  detail.scrollTop=prior.y;
};
function refreshProgress(){
  const distance=detail.scrollHeight-detail.clientHeight;
  const headings=$$('.reading .concept-map,.reading .rsi-case-map,.reading section h3',detail);
  const mark=detail.getBoundingClientRect().top+detail.clientHeight*.32;
  const active=distance-detail.scrollTop<5?headings.length-1:Math.max(0,headings.filter(h=>h.getBoundingClientRect().top<mark).length-1);
  $$('.toc button',detail).forEach((el,i)=>el.classList.toggle('here',i===active));
  $('.meter',detail).style.transform='scaleX('+(distance?clamp(detail.scrollTop/distance):0)+')';
}
detail.addEventListener('scroll',refreshProgress,{passive:true});
function readMore(label,id){
  const btn=document.createElement('button');
  btn.className='read-more';
  btn.innerHTML='<span><small>'+label+'</small><strong>'+coverTitle(id)+'</strong></span>'+arrow;
  btn.onclick=()=>openPanel(id);
  return btn;
}
function wordCount(entry){
  const text=part=>typeof part==='string'?part:part.table?part.table.flat().join('')+(part.note||''):'';
  const words=[entry.lead,...(entry.verdict||[]),...entry.sections.flat()].map(text).join('').replace(/\s/g,'').length;
  return '约 '+Math.max(2,Math.ceil(words/330))+' 分钟';
}
// Only load index previews close to the viewport. The reader always uses the original figures.
const thumbnails=new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if(!isIntersecting || detail.open) continue;
    const narrow=target.dataset.mobile;
    target.src=assetPath(narrow && matchMedia('(max-width: 600px)').matches?narrow:target.dataset.src);
    target.removeAttribute('data-src');
    thumbnails.unobserve(target);
  }
},{rootMargin:'300px 0px'});
function watchThumbnails(){
  thumbnails.disconnect();
  if(!detail.open) for(const img of $$('main img[data-src]')) thumbnails.observe(img);
}
detail.addEventListener('close',watchThumbnails);
const filters=$('.filters'),library=$('.library');
let activeTopic='全部';
function noteTitle(item){
  return item.titleParts?item.titleParts.map(part=>'<span class="title-phrase">'+part+'</span>').join(''):item.title;
}
function noteButton(entry){
  const button=document.createElement('button');
  button.className='entry-note '+entry.id;
  button.dataset.note=entry.id;
  const figure=entry.figures.find(f=>f.file===entry.cover);
  const fill=['team','prune'].includes(entry.id)||!!figure?.frames;
  const preview=figure?.frames?'assets/figures/'+figure.file:'assets/previews/'+entry.id+'.webp';
  button.innerHTML='<span class="print-plate '+(fill?'bleed':'')+'"><img decoding="async" alt="" data-src="'+preview+'"></span>'+
    '<span class="print-meta"><span>'+entry.author+'<i></i>'+entry.year+'</span>'+wordCount(entry)+'</span>'+
    '<strong>'+noteTitle(entry)+'</strong><span class="standfirst">'+entry.deck+'</span>';
  if(figure) $('.print-plate',button).setAttribute('title',entry.work+' · '+figure.label);
  button.onclick=()=>openPanel(entry.id);
  return button;
}
// Recruiters usually read one or two notes. The default view shows the ones worth reading first.
const picks=notes.filter(n=>n.pick).sort((a,b)=>a.pick-b.pick);
const topicNotes=key=>key==='推荐'?picks:key==='全部'?notes:notes.filter(n=>n.tag===key);
function selectTopic(key){
  activeTopic=key;
  const selected=topicNotes(key);
  for(const btn of filters.children)btn.setAttribute('aria-pressed',btn.dataset.topic===key);
  library.replaceChildren(...selected.map(noteButton));
  if(key==='推荐'){
    const more=document.createElement('button');
    more.type='button';more.className='library-more';
    more.innerHTML='查看全部 '+notes.length+' 篇'+arrow;
    more.onclick=()=>selectTopic('全部');
    library.append(more);
  }
  watchThumbnails();
  if(!motion.matches) [...library.children].forEach((el,i)=>el.animate(
    [{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],
    {duration:460,delay:45*(i%3),fill:'backwards'}));
}
for(const topic of ['推荐','全部','Harness','Memory','RSI','评测','研究']){
  const btn=document.createElement('button');
  btn.dataset.topic=topic;btn.textContent={推荐:'推荐先读',研究:'其他研究'}[topic]||topic;
  btn.onclick=()=>selectTopic(topic);
  filters.append(btn);
}
selectTopic('推荐');

const zoom=$('#zoom'),zoomArea=$('.zoom-area',zoom),zoomImage=$('img',zoomArea),toggle=$('.zoom-toggle',zoom);
function zoomLevel(large){
  toggle.setAttribute('aria-pressed',large);
  toggle.textContent=large?'适应屏幕':'放大';
  zoomArea.classList.toggle('large',large);
  zoomArea.scrollLeft=Math.max(0,(zoomArea.scrollWidth-zoomArea.clientWidth)/2);
  zoomArea.scrollTop=0;
}
function openFigure(file,description){
  zoomImage.src=figureURL(file);
  zoomImage.alt=description;
  $('.zoom-tools span',zoom).textContent=description;
  zoom.showModal();zoomLevel(false);
}
zoomImage.onclick=toggle.onclick=()=>zoomLevel(toggle.getAttribute('aria-pressed')==='false');
$('.circle',zoom).onclick=()=>zoom.close();
zoomArea.onclick=e=>{if(e.target===zoomArea)zoom.close()};
// Reserve the original aspect ratio before a deferred diagram arrives, including TOC jumps.
const figureSizes={
  'memory-layers.svg':[960,600],
  'dreaming.svg':[960,600],
  'recursive-loop.svg':[840,896],
  'rsi-harness.svg':[960,600],
  'rsi-ignition.svg':[960,690],
  'agentmemory-10.webp':[2560, 1168],
  'agentmemory-4.webp':[2560, 1696],
  'agentmemory-14.webp':[2560, 1214],
  'rsi-scatter.webp':[980, 676],
  'rsi-audit.webp':[1856, 700],
  'engineering-1.webp':[1600, 1562],
  'engineering-4.webp':[1600, 1625],
  'rsi-2.webp':[2200, 1276],
  'rsi-0.webp':[2200, 1276],
  'managed-2.webp':[760, 200],
  'managed-0.webp':[1080, 1080],
  'longmem-6.webp':[1636, 400],
  'longmem-4.webp':[1772, 480],
  'longmem-t3.webp':[1528, 844],
  'prune.webp':[1999, 1007],
  'prune-2.webp':[1999, 1010],
  'f-memory1.webp':[2000, 1064],
  'f-memory2.webp':[1816, 656],
  'five-layers.png':[1080, 729],
  'judge-filter.png':[1080, 170],
  'team.webp':[2560, 2071],
  'team-2.webp':[2560, 2560],
  'f-wiki5.webp':[1876, 588],
  'f-wiki11.webp':[888, 740],
  'f-judge5.webp':[1672, 448],
  'f-judge2.webp':[1564, 400],
  'f-search6.webp':[1896, 712],
  'f-search2.webp':[1816, 1180],
  'f-learn6.webp':[1660, 744],
  'f-learn8.webp':[1384, 864],
  'budget-2.webp':[1920, 1080],
  'govern-rules.webp':[1600, 815],
  'defer-lean.webp':[1600, 772],
  'harness-design.svg':[1110, 696],
  'judge-design.svg':[1110, 658],
  'rsi-process.svg':[1040, 719],
  'rsi-stacked.svg':[440, 694]
};
function figureImage(file,description){
  const [width,height]=figureSizes[file]||[];
  const size=width?' width="'+width+'" height="'+height+'"':'';
  return '<img loading="lazy" decoding="async"'+size+' alt="'+description+'" src="'+figureURL(file)+'">';
}
// The full diagram is the static cover. Each fragment highlights one stage in the SVG.
const storyCleanups=new Set();
function stopStories(){
  for(const dispose of storyCleanups)dispose();
  storyCleanups.clear();
}
detail.addEventListener('close',stopStories);
// Compare the cookbook scheduler with a proposed catch-up step, using the same session.
function scheduleExample(){
  const box=document.createElement('figure');
  box.className='night-example';
  box.innerHTML='<figcaption><strong>这场会话会被读到吗？</strong><span>定时任务推演</span></figcaption>'+
    '<div class="night-choice" role="group" aria-label="对比两种定时任务"><button>示例脚本</button><button>增加补查</button></div>'+
    '<ol><li><time>00:55</time><b>创建会话</b>开始排查测试失败</li>'+
    '<li><time>01:00</time><b>定时扫描</b><span></span></li>'+
    '<li><time>01:05</time><b>找到原因</b>会话结束，留下修复记录</li>'+
    '<li><time>次日 01:00</time><b>再次扫描</b><span></span></li></ol><p aria-live="polite"></p>';
  const buttons=$$('button',box),rows=$$('li span',box);
  function set(i){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    rows[0].textContent=i?'仍在运行，记下会话编号':'仍在运行，跳过';
    rows[1].textContent=i?'补查编号，取回完整记录':'创建时间在窗口外，再次跳过';
    $('p',box).textContent=i?'我的改法是给没结束的会话单独留一张清单。等它结束，再和新会话一起处理。':'假设首晚作业正常完成。第二晚按创建时间筛选，刚好漏掉了这场跨过扫描时刻的会话。';
    box.classList.toggle('catchup',!!i);
    if(!motion.matches)rows.forEach((row,k)=>row.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:320,delay:k*180,fill:'backwards'}));
  }
  buttons.forEach((b,i)=>b.onclick=()=>set(i));
  set(0);return box;
}
// These two readers work entirely in the page. The first uses published scores,
// the second generates a small synthetic ledger and reconciles its IDs.
function rsiBallot(){
  const box=document.createElement('figure');
  box.className='rsi-ballot';
  box.innerHTML='<figcaption>先选一个版本，再看它改了什么</figcaption>'+
    '<div role="group" aria-label="选一个版本核对证据">'+
    [['96','1.67'],['114','2.00']].map(([id,n])=>'<button type="button" data-node="'+id+'" aria-pressed="false"><span>候选 '+id+'</span><strong>'+n+'</strong> <small>/ 2</small></button>').join('')+'</div>'+
    '<p class="vote-result" aria-live="polite">点击分数查看论文记录。选择只在本页显示。</p>'+
    '<a href="https://arxiv.org/pdf/2505.22954v3#page=70" target="_blank" rel="noopener noreferrer">Darwin Gödel Machine · 附录 H，第 70 页'+external+'</a>';
  const result=$('.vote-result',box);
  for(const btn of $$('button',box)){
    btn.onclick=()=>{
      for(const el of $$('button',box))el.setAttribute('aria-pressed',el===btn);
      result.textContent=btn.dataset.node==='96'
        ?'96 号补充了调用记录，核查助手说过的操作有没有真的执行。论文报告它部分解决了问题，仍有必要继续测试。'
        :'114 号拿到了满分，但日志里用于核查的标记消失了。检测器收不到原来的信号，工具调用幻觉仍然存在。';
      if(!motion.matches)result.animate([{transform:'translateY(5px)',opacity:.2},{transform:'none',opacity:1}],{duration:260});
      refreshProgress();
    };
  }
  return box;
}
function reconciliationReplay(){
  const box=document.createElement('figure');
  box.className='rsi-replay';
  box.innerHTML='<figcaption>同一个补丁，换一批订单</figcaption>'+
    '<div class="sample-switch" role="group" aria-label="选择对账样本"><button data-sample="120">120 笔</button><button data-sample="207">207 笔</button><button data-sample="repeat">重复单号</button></div>'+
    '<div class="sample-trace"><div>原始返回 <span>模拟数据</span></div><code></code></div>'+
    '<div class="replay-rows"></div><p class="replay-verdict" aria-live="polite"></p>';
  const plans=[['原版','只读前 100 笔',100,false],['甲','只读前 200 笔',200,false],['乙','按游标读到末页',100,true]];
  function replay(mode){
    for(const el of $$('button',box))el.setAttribute('aria-pressed',el.dataset.sample===mode);
    const total=mode==='207'?207:120;
    const ledger=Array.from({length:total},(_,i)=>i+1);
    const received=ledger.slice();
    if(mode==='repeat')received[100]=1;
    const load=(offset,limit)=>({
      ids:received.slice(offset,offset+limit),
      next:offset+limit<received.length?offset+limit:null
    });
    const first=load(0,100);
    $('code',box).textContent='HTTP 200    rows: '+first.ids.length+'    next: '+(first.next===null?'null':'p2');
    const rows=$('.replay-rows',box);
    rows.replaceChildren();
    for(const [name,description,size,followNext] of plans){
      let offset=0;
      const pages=[],ids=new Set();
      do{
        const page=load(offset,size);
        pages.push(page.ids.length);
        page.ids.forEach(id=>ids.add(id));
        offset=page.next;
      }while(followNext && offset!==null);
      const missing=ledger.filter(id=>!ids.has(id)).length;
      const duplicates=pages.reduce((total,n)=>total+n,0)-ids.size;
      const row=document.createElement('div');
      row.className='replay-row';
      row.dataset.match=String(missing===0 && duplicates===0);
      const status=duplicates?'重复 '+duplicates+'，缺 '+missing:missing?'缺 '+missing+' 笔':'全部对上';
      row.innerHTML='<div><b>'+name+'</b> '+description+'<strong>'+status+'</strong></div>'+
        '<div class="rsi-count"><span><i style="width:'+(ids.size/total*100)+'%"></i></span><small>'+ids.size+' / '+total+'</small></div>'+
        '<div class="rsi-pages">读取 '+pages.join(' + ')+' 行，核对到 '+ids.size+' 个不同单号</div>';
      rows.append(row);
    }
    if(!motion.matches)$$('.rsi-count i',rows).forEach((bar,i)=>bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:430,delay:i*65,fill:'backwards',easing:'ease-out'}));
    $('.replay-verdict',box).textContent={
      '120':'两份补丁都能找回漏掉的 20 笔。单看这批单据，没法判断谁解决了分页问题。',
      '207':'甲在第 200 笔停下了。乙多读了最后一页的 7 笔，和独立清单逐笔核对后才通过。',
      repeat:'两种补丁都读到了 120 行，第 1 号却出现两次，第 101 号缺失。核对行数会放行，核对单号会拒绝。'
    }[mode];
    refreshProgress();
  }
  for(const btn of $$('button',box))btn.onclick=()=>replay(btn.dataset.sample);
  replay('120');
  return box;
}

function reviewChart(){
  const chart=document.createElement('figure');
  chart.className='score-chart';
  const scores=[[55,25,63],[64,53,61],[66,94,52]];
  chart.innerHTML='<figcaption><strong>评审变宽松，预测更准了吗？</strong></figcaption>'+
    '<div class="score-key"><span>预测录用比例</span><span>预测准确率</span></div>'+
    scores.map(([gen,...pair])=>'<div class="score-group"><b>第 '+gen+' 版</b><div>'+pair.map((score,i)=>
      '<div class="score-line" aria-label="'+(i?'预测准确率':'预测录用比例')+' '+score+'%"><i style="width:'+score+'%"></i><span>'+score+'%</span></div>').join('')+'</div></div>').join('')+
    '<a href="https://arxiv.org/pdf/2603.19461v2#page=12" target="_blank" rel="noopener noreferrer">Hyperagents · 第 12 页的自我诊断记录'+external+'</a>';
  const observer=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;
    observer.disconnect();
    if(!motion.matches)$$('.score-line i',chart).forEach((el,j)=>el.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
      {duration:690,delay:100*j,easing:'cubic-bezier(.19,.7,.2,1)',fill:'backwards'}));
  },{root:detail,threshold:.35});
  observer.observe(chart);
  storyCleanups.add(()=>observer.disconnect());
  return chart;
}
function addStory(frame,figure){
  frame.classList.add('visual-story');
  const img=$('img',frame),src=figureURL(figure.file),steps=figure.frames;
  const controls=document.createElement('div');
  controls.className='story-controls';
  controls.innerHTML='<div class="story-row"><div class="story-stages" role="group" aria-label="图解步骤"></div>'+
    '<button class="story-play" type="button">播放</button></div><p aria-live="polite"></p>';
  const play=$('.story-play',controls),row=$('.story-stages',controls),caption=$('p',controls);
  let current=-1,timer=0,started=false,stage=null,disposed=false;
  // Mount our own vector artwork in an isolated tree. This keeps the animation clock in
  // the page and avoids restarting SVG image animations when a browser repaints an img.
  async function mountVector(){
    if(location.protocol==='file:'&&!window.packedFiles)return;
    const response=await fetch(src);
    if(!response.ok)return;
    const doc=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
    if(disposed||doc.documentElement.localName!=='svg'||!doc.querySelector('.stage'))return;
    const host=document.createElement('span');
    host.className='story-vector';
    host.setAttribute('aria-hidden','true');
    const svg=document.importNode(doc.documentElement,true);
    svg.style.cssText='width:100%;height:100%;display:block';
    stage=svg.querySelector('.stage');
    if(current>=0)stage.classList.add('focus'+(current+1));
    host.attachShadow({mode:'open'}).append(svg);
    img.after(host);
    img.src=src;
  }
  mountVector().catch(()=>{}); // Static SVG fragments remain usable offline.

  function pause(){
    clearTimeout(timer);timer=0;play.classList.remove('is-playing');
    play.textContent=current===steps.length-1?'重播':current<0?'播放':'继续';
  }
  function select(index){
    current=index;
    if(stage)stage.setAttribute('class','stage focus'+(index+1));
    else img.src=src+'#s'+(index+1);
    Array.from(row.children).forEach((button,i)=>button.setAttribute('aria-pressed',i===index));
    caption.textContent=steps[index][1];
    if(!motion.matches)caption.animate([{opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:320});
  }
  function advance(){
    started=true;
    if(!frame.isConnected || document.hidden || zoom.open){pause();return}
    select((current+1)%steps.length);
    if(current===steps.length-1){pause();return}
    play.textContent='暂停';play.classList.add('is-playing');
    timer=setTimeout(advance,5200);
  }
  steps.forEach(([name],i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=name;
    button.setAttribute('aria-pressed','false');
    button.onclick=()=>{started=true;select(i);pause()};
    row.append(button);
  });
  play.onclick=()=>timer?pause():advance();
  caption.textContent=figure.caption;
  $('figcaption',frame).before(controls);
  const visibility=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.intersectionRatio<.4){if(timer)pause()}
      else if(!started&&!motion.matches)advance();
    }
  },{root:detail,threshold:[0,.4,.65]});
  visibility.observe(frame);
  $('button',frame).addEventListener('click',()=>{if(timer)pause()});
  document.addEventListener('visibilitychange',pause);
  motion.addEventListener('change',pause);
  storyCleanups.add(()=>{
    disposed=true;clearTimeout(timer);visibility.disconnect();
    document.removeEventListener('visibilitychange',pause);
    motion.removeEventListener('change',pause);
  });
}
function figureElement(item,figure){
  const frame=document.createElement('figure');
  frame.className="source-figure";
  const where=(figure.frames?'原创图解':item.author)+' · '+figure.label;
  frame.innerHTML='<button aria-label="放大查看'+where+'">'+figureImage(figure.file,where)+'<span>放大 '+external+'</span></button><figcaption><a href="'+(figure.url||item.refs[0][1])+'" target="_blank" rel="noopener noreferrer">'+where+external+'</a>'+(figure.frames?'':figure.caption)+'</figcaption>';
  $('button',frame).onclick=()=>openFigure(figure.file,where);
  $('img',frame).onload=refreshProgress;
  if(figure.frames)addStory(frame,figure);
  if(figure.file==='recursive-loop.svg')frame.classList.add('rsi-tall');
  return frame;
}
function renderSources(body,entries,label){
  const list=document.createElement('div');list.className='references';
  list.innerHTML='<h3>'+label+'</h3>'+entries.map(([name,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'"><span>'+name+'</span>'+external+'</a>').join('');
  body.append(list);
}
function renderCredits(){
  detail.dataset.page='credits';
  $('.panel-bar>span',detail).textContent='CREDITS';
  const body=$('.panel-body',detail);
  body.innerHTML='<h2 id="panel-title">图与出处</h2><p>首页转盘取自项目界面、实习项目图、论文和报告原图的局部。完整图与读图说明在相应正文中。每篇笔记的总览图根据标注的资料重新绘制。局部实验与个人推演在正文中单独说明。Bunny Byte 保留原有像素封面。教育背景使用电子科技大学的校园照片。</p>';
  renderSources(body,[['电子科技大学成电新闻网 · 逆光摄影《又到一年考试季》','https://news.uestc.edu.cn/info/1013/9477.htm']], '校园');
  renderSources(body, notes.map(n=>n.refs[0]),'文章与图表');
  revealPage();
}
// An article always belongs to one project, even when opened from the orbit or a shared URL.
const groupFor=id=>caseGroups.find(group=>group.entries.includes(id));
function openCaseLink(event){
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  const id=event.currentTarget.hash.split('/')[1];
  if(id!==currentPage)openPanel(id);
  else{
    contentsVisible(false);
    detail.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'});
  }
}
function caseAnchor(id,html,active=false){
  const link=document.createElement('a');
  link.href='#internship/'+id;
  link.dataset.case=id;
  link.innerHTML=html;
  link.title=byId(id).title;
  if(active)link.setAttribute('aria-current','page');
  link.onclick=openCaseLink;
  return link;
}
function buildCaseDirectory(){
  for(const link of $$('.case-jumps a,.case-volume h3 a'))link.onclick=openCaseLink;
  for(const group of caseGroups){
    const list=$('#'+group.id+' .case-list');
    const [overview,...topics]=group.entries;
    const visit=caseAnchor(overview,'查看项目总览'+external);
    visit.className='pill';
    visit.dataset.panel=overview;
    list.append(visit);
    const links=document.createElement('div');
    links.className='quick-topics';
    for(const id of topics){
      const link=caseAnchor(id,byId(id).label);
      link.dataset.panel=id;
      links.append(link);
    }
    list.append(links);
  }
  $('[data-design="rsi"]').onclick=()=>openPanel('rsi');
}

// The short project view and the long technical notes share the same navigation and Back behavior.
function architectureFigure(data){
  const fig=document.createElement('figure');
  fig.className='architecture';
  const wide=data.map+'.svg',narrow=data.map+'-mobile.svg';
  const [w,h,smallW,smallH]=data.mapSize;
  fig.innerHTML='<figcaption><strong>技术架构</strong><button class="arch-expand">放大架构图 <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/></svg></button></figcaption>'+
    '<button class="arch-preview" aria-label="放大查看'+data.pattern+'架构图"><picture>'+
    '<source media="(max-width: 600px)" width="'+smallW+'" height="'+smallH+'" srcset="'+figureURL(narrow)+'">'+
    '<img width="'+w+'" height="'+h+'" alt="'+data.description+'" src="'+figureURL(wide)+'"></picture></button>'+
    '<div class="arch-note"><p>'+data.point+'</p><button class="case-map">'+data.detail+external+'</button></div>';
  const expand=()=>openFigure(matchMedia('(max-width: 600px)').matches?narrow:wide,data.pattern+' · '+data.caption);
  $('.arch-expand',fig).onclick=$('.arch-preview',fig).onclick=expand;
  const [file,title]=caseDiagrams[data.diagram];
  $('.case-map',fig).onclick=()=>openFigure(file,title);
  return fig;
}
function renderBrief(item,group,article){
  const data=item.brief;
  detail.dataset.overview='true';
  const other=caseGroups.find(g=>g!==group);
  const keys=['遇到的问题','我的处理','结果与验证'];
  article.innerHTML='<div class="reader-layout"><article class="project-brief">'+
    '<header><div class="brief-label">百度反作弊团队<i></i>昆仑项目 '+num(caseGroups.indexOf(group)+1)+'</div>'+
    '<h2 id="panel-title">'+item.title+'</h2></header>'+
    '<dl class="project-facts">'+[['项目背景',data.background],['我的职责',data.ownership],['项目成果',data.outcome]].map(([key,text])=>
      '<dt>'+key+'</dt><dd>'+text+'</dd>').join('')+'</dl>'+
    '<section class="problem-list"><h3>关键问题与验证</h3>'+
    '<table><thead><tr>'+keys.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+
    data.problems.map(([title,problem,action,result])=>'<tr><th scope="row"><b>'+title+'</b>'+problem+'</th>'+
      '<td data-label="我的处理">'+action+'</td><td data-label="结果与验证">'+result+'</td></tr>').join('')+
    '</tbody></table></section>'+
    '<section class="project-design"><h3>'+data.design[0]+'<small>方案设计</small></h3><p>'+data.design[1]+'</p></section>'+
    '<section class="topic-directory" aria-label="技术专题"><h3>技术专题</h3><div></div></section></article></div>';
  caseNavigation(item,group,$('.reader-layout',article));
  const body=$('.project-brief',article),directory=$('.topic-directory>div',body);
  $('.project-facts',body).after(architectureFigure(data));
  for(const id of group.entries.slice(1)){
    const entry=byId(id);
    const link=caseAnchor(id,'<small>'+entry.label+'</small><span>'+entry.teaser+'</span>'+arrow);
    link.className='read-more';
    directory.append(link);
  }
  const first=other.entries[0];
  const next=caseAnchor(first,'<span>另一个项目</span><strong>'+byId(first).title+'</strong>'+arrow);
  next.className='other-project';
  body.append(next);
  revealPage();
}
function caseNavigation(item,group,layout){
  const rail=document.createElement('aside');
  rail.setAttribute('aria-label','实习项目与技术专题');
  rail.className='case-rail';
  const bar=$('.panel-bar',detail);
  const heading=$('span',bar);
  const index=document.createElement('button');
  index.className='case-index';
  index.innerHTML=arrow+'实习总览';
  index.onclick=()=>{
    const toIndex=()=>{
      setAddress('#internship');
      $('#internship').scrollIntoView({behavior:'instant'});
    };
    if(history.state?.caseDepth)window.addEventListener('hashchange',toIndex,{once:true});
    else{initialHash='#internship';toIndex()}
    detail.close();
  };
  heading.replaceChildren(index);
  const mobile=document.createElement('div');
  mobile.className='project-tabs';
  mobile.setAttribute('role','navigation');
  mobile.setAttribute('aria-label','切换实习项目');
  const strip=document.createElement('div');
  strip.className='topic-strip';
  strip.setAttribute('role','navigation');
  strip.setAttribute('aria-label',group.name+'的项目总览与专题');
  for(const [i,project] of caseGroups.entries()){
    const name='<small>'+num(i+1)+'</small>'+project.name;
    const section=document.createElement('div');
    const title=caseAnchor(project.entries[0],name);
    title.className='rail-heading';
    section.append(title);
    const tab=caseAnchor(project.entries[0],name);
    if(project===group)tab.setAttribute('aria-current','true');
    mobile.append(tab);
    for(const id of project.entries){
      const entry=byId(id),active=id===item.id;
      const link=caseAnchor(id,entry.label,active);
      link.setAttribute('aria-label',project.name+' · '+entry.label);
      link.className='rail-item';
      section.append(link);
      if(project===group)strip.append(caseAnchor(id,entry.label,active));
    }
    rail.append(section);
  }
  layout.prepend(rail);
  const selected=$('[aria-current]',rail);
  if(selected)rail.scrollTop=Math.max(0,selected.offsetTop-rail.clientHeight+selected.offsetHeight+8);
  bar.prepend(mobile);
  bar.append(strip);
}
function caseFooter(container,item,group){
  const other=caseGroups.find(g=>g!==group);
  const index=group.entries.indexOf(item.id);
  const last=index===group.entries.length-1;
  const sibling=group.entries[last?index-1:index+1];
  container.classList.add('case-footer');
  for(const [id,label] of [[sibling,(last?'上一篇':'下一篇')+' · '+byId(sibling).label],[other.entries[0],'另一个项目 · '+other.name]]){
    const link=caseAnchor(id,'<span><small>'+label+'</small><strong>'+byId(id).teaser+'</strong></span>'+arrow);
    link.className='read-more';
    container.append(link);
  }
}
// A compact, labelled example for each technical note. These are illustrative, not production logs.
const caseExamples={
  tools:['同一批请求，两种统计窗口',['统计窗口','命中异常','误拦正常'],['最近一分钟','甲','丙'],['最近一小时','乙','丁']],
  context:['从第二轮重新开始',['来源','保留的内容','用途'],['第二轮','按账号统计','继续修改的起点'],['第三轮','共用设备误伤','排除的方向'],['人工复核','暂不用设备总量','下一轮的约束']],
  observability:['两次评分，待复核的请求变了',['样本','初评','重评'],['请求 A','正常','异常'],['请求 B','异常','正常'],['其余 98 条','异常','异常']]
};
function exampleTable(id){
  const [caption,headings,...rows]=caseExamples[id];
  const table=document.createElement('table');
  table.className='case-example';
  table.innerHTML='<caption>示例　'+caption+'</caption><thead><tr>'+headings.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(([key,...values])=>'<tr><th scope="row">'+key+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody>';
  return table;
}
function resetCaseNavigation(){
  delete detail.dataset.case;
  delete detail.dataset.overview;
  $$('.panel-bar .project-tabs,.panel-bar .topic-strip',detail).forEach(el=>el.remove());
}
detail.addEventListener('close',resetCaseNavigation);
// The overview is complete as a still image. It precedes the specific experiments and examples.
// Small worked examples. All input values are stated in their articles.
function noteExercise(title,choices,render,initial=0){
  const fig=document.createElement('figure');
  fig.className='note-exercise';
  const cap=document.createElement('figcaption');cap.textContent=title;
  const controls=document.createElement('div');controls.className='exercise-options';
  controls.setAttribute('role','group');controls.setAttribute('aria-label',title);
  const results=document.createElement('div');results.className='exercise-results';
  results.setAttribute('aria-live','polite');
  function display(i){
    [...controls.children].forEach((button,k)=>button.setAttribute('aria-pressed',k===i));
    results.innerHTML=render(i);
    if(!motion.matches)results.animate([{opacity:.35},{opacity:1}],{duration:220});
    if(fig.isConnected)refreshProgress();
  }
  choices.forEach((name,i)=>{
    const button=document.createElement('button');
    button.type='button';button.textContent=name;
    button.onclick=()=>display(i);controls.append(button);
  });
  fig.append(cap,controls,results);display(initial);
  return fig;
}
function researchTime(){
  return noteExercise('十天里，有四天在跑这段代码',['原速度','快 3 倍','快 52 倍'],i=>{
    const rate=[1,3,52][i],days=4/rate;
    return '<div class="day-track"><i style="width:'+days*10+'%"></i><i></i></div>'+
      '<div class="time-key"><span>运行 '+Number(days.toFixed(2))+' 天</span><span>其他工作 6 天</span></div>'+
      '<p>串行总耗时 <b>'+Number((days+6).toFixed(2))+' 天</b>。'+
      ['把这十天按原来的工期铺开，浅灰色部分不随代码提速。','只要其他工作用时不变，整轮研究就不可能同时快 3 倍。','即使这段代码完全不花时间，整轮研究仍需要 6 天。'][i]+'</p>';
  });
}
function taskPlacement(){
  const machines=[[8,16],[20,10]],first=[4,8],next=[[8,16],[20,10]];
  const fits=(need,free)=>need.every((v,k)=>v<=free[k]);
  const size=arr=>arr[0]+' 核 · '+arr[1]+' GB';
  return noteExercise('第一单占 4 核、8 GB，下一单需要多少？',next.map(size),i=>{
    const runs=machines.map((_,placed)=>{
      const free=machines.map((avail,j)=>avail.map((v,k)=>v-(placed===j?first[k]:0)));
      const fit=free.findIndex(left=>fits(next[i],left));
      return '<div class="place-row"><b>先放'+(placed?'乙':'甲')+'</b><span>甲剩 '+size(free[0])+'<br>乙剩 '+size(free[1])+'</span>'+
        '<strong class="'+(fit<0?'no':'yes')+'">'+(fit<0?'排不下':'排到'+(fit?'乙':'甲'))+'</strong></div>';
    });
    return runs.join('')+'<p>只比较第二单能否立刻运行。'+(i?'保住乙的 20 个空闲核心更有用，第一单放甲正好。':'只有甲能单独提供足够的内存。这一次，第一单放乙能让两单都排进去。')+'</p>';
  });
}
function resourceScore(){
  return noteExercise('同一批模拟成绩，换一个分母',['只看跑完的任务','计算全部任务'],i=>{
    const outcome=[[72,80],[85,100]].map(([success,finished],j)=>{
      const total=i?100:finished,ratio=success/total*100;
      return '<div class="grade-row"><span>助手'+(j?'乙':'甲')+'</span><div><i style="width:'+ratio+'%"></i></div><span>'+success+' / '+total+'</span><b>'+ratio+'%</b></div>';
    });
    return outcome.join('')+'<p>'+(i?'把中途退出也计入委托，乙多完成了 13 道题。':'剔除中断的任务以后，甲领先 5 个百分点，但它少交了 20 份结果。')+'</p>';
  });
}
function timerExample(){
  const fig=noteExercise('先预测，再展开运行结果',['等待 2.1 秒','等待 2.8 秒'],i=>
    '<div class="timer-ruler" aria-hidden="true"><span>0</span><span>1 秒</span><span>2 秒</span><span>3 秒</span>'+
    '<i style="left:83.333%"></i><b style="left:'+(i?'93.333%':'70%')+'"></b></div>'+
    '<div class="time-key"><span>问候在 '+(i?'2.8':'2.1')+' 秒</span><span>超时在 2.5 秒</span></div>'+
    '<details><summary>查看推演</summary><p>1 秒、2 秒分别报时。'+(i?'超时先到，问候还在等，两个任务都被取消。':'问候先打印。超时时，计时器仍在等待下一秒，被取消。')+'离开超时范围后，完成提示照常打印。</p></details>');
  fig.addEventListener('toggle',refreshProgress,true);
  return fig;
}
const noteExercises={
  pace:[1,3,researchTime],
  search:[2,1,taskPlacement],
  budget:[3,1,resourceScore],
  learn:[4,2,timerExample]
};

function conceptFigure(data){
  const stem=data.name+'-'+(data.suffix||'architecture');
  const desktop=stem+'.svg',phone=stem+'-mobile.svg';
  const [width,height,smallHeight]=data.size;
  const figure=document.createElement('figure');
  figure.className='concept-map';
  figure.innerHTML='<div class="concept-title"><strong>'+(data.kind||'总体架构')+'</strong><span>'+data.title+'</span></div>'+
    '<button type="button" class="concept-open" aria-label="放大查看'+data.title+'">'+
    '<picture><source media="(max-width: 600px)" width="880" height="'+smallHeight+'" srcset="'+figureURL(phone)+'">'+
    '<img width="'+width+'" height="'+height+'" src="'+figureURL(desktop)+'" alt="'+data.alt+'" decoding="async" fetchpriority="high"></picture></button>'+
    '<figcaption><p>'+data.guide+'</p><div><a href="'+data.url+'" rel="noopener noreferrer" target="_blank">'+data.credit+external+'</a>'+
    '<button type="button" class="concept-enlarge">放大查看 '+external+'</button></div></figcaption>';
  const expand=()=>openFigure(matchMedia('(max-width: 600px)').matches?phone:desktop,data.title);
  for(const button of $$('button',figure))button.onclick=expand;
  $('img',figure).onload=refreshProgress;
  return figure;
}

// The verdict states the article's conclusion before the detailed reading.
function verdictBox(points,label='读完的判断'){
  const box=document.createElement('aside');
  box.className='verdict';
  box.innerHTML='<strong>'+label+'</strong><ol></ol>';
  for(const point of points){const li=document.createElement('li');li.textContent=point;$('ol',box).append(li)}
  return box;
}
// A paragraph may be {table:[header,...rows], note}. Numbers that compare conditions read better as rows.
function dataTable({table,note}){
  const fig=document.createElement('figure');
  fig.className='data-table';
  const wrap=document.createElement('div');
  const t=document.createElement('table');
  // Short values stay on one line. Tables with long prose cells stack into cards on phones.
  const long=table.slice(1).some(row=>row.slice(1).some(cell=>cell.length>14));
  if(long)fig.classList.add('stack');
  table.forEach((row,r)=>{
    const tr=document.createElement('tr');
    row.forEach((cell,k)=>{
      const c=document.createElement(r?'td':'th');c.textContent=cell;
      if(r){c.dataset.label=table[0][k];if(k&&cell.length<=14)c.className='short'}
      tr.append(c);
    });
    (r?(t.tBodies[0]||t.createTBody()):t.createTHead()).append(tr);
  });
  wrap.append(t);fig.append(wrap);
  if(note){const cap=document.createElement('figcaption');cap.textContent=note;fig.append(cap)}
  return fig;
}
function relatedNotes(list){
  const box=document.createElement('div');
  box.className='related-notes';
  box.innerHTML='<h3>相关笔记</h3>';
  for(const [id,why] of list){
    const btn=document.createElement('button');
    btn.type='button';
    btn.innerHTML='<strong></strong><span></span>'+arrow;
    $('strong',btn).textContent=byId(id).title;
    $('span',btn).textContent=why;
    btn.onclick=()=>openPanel(id);
    box.append(btn);
  }
  return box;
}

function renderArticle(item){
  stopStories();
  resetCaseNavigation();
  const article=$('.panel-body',detail),group=groupFor(item.id),isCase=!!group;
  detail.dataset.page='article';
  let source;
  if(group){
    detail.dataset.case=item.id;
    if(item.brief)return renderBrief(item,group,article);
    const type=['rsi','sample'].includes(item.id)?'方案推演':item.label;
    source='百度实习　/　'+type;
  }else{
    $('.panel-bar>span',detail).textContent='碎碎念 / '+item.tag;
    source=item.author+'　/　'+item.year;
  }
  const reference=isCase?'':'<a target="_blank" rel="noopener noreferrer" href="'+item.refs[0][1]+'" title="'+item.work+'">'+(item.concept?'查看原文':item.work)+external+'</a>';
  article.innerHTML='<div class="reader-layout"><aside class="toc" aria-label="本篇目录" id="article-sections"><small>本篇目录</small></aside><article class="reading"><header class="reader-head"><div class="reader-meta"><span class="note-meta">'+
    source+'<i></i>'+wordCount(item)+'</span>'+(item.concept?reference:'')+'</div><h2 id="panel-title">'+noteTitle(item)+'</h2>'+
    (item.concept?'':reference)+'</header><p class="opening">'+item.lead+'</p></article></div>';
  const body=$('.reading',article),toc=$('.toc',article);
  if(group)caseNavigation(item,group,$('.reader-layout',article));
  if(item.concept||item.id==='rsi'){
    body.classList.add('with-concept');
    const overview=item.concept?conceptFigure(item.concept):studyGraphic('rsi');
    body.append(overview);
    const jump=document.createElement('button');
    jump.className='concept-jump';
    jump.innerHTML='<svg aria-hidden="true"><use href="#arrow"/></svg>'+(item.concept?.kind||'总体架构');
    jump.onclick=()=>{contentsVisible(false);detail.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'})};
    toc.append(jump);
  }
  if(item.verdict)body.append(verdictBox(item.verdict,isCase?'这篇讲了什么':'读完的判断'));
  for(const [idx,[title,...paras]] of item.sections.entries()){
    const section=document.createElement('section');
    const jump=document.createElement('button');
    jump.innerHTML='<span>'+num(idx+1)+'</span>'+title;
    jump.onclick=()=>{contentsVisible(false);section.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'})};
    toc.append(jump);
    const h=document.createElement('h3');h.textContent=title;section.append(h);
    for(const para of paras){
      if(typeof para==='string'){const p=document.createElement('p');p.textContent=para;section.append(p)}
      else section.append(dataTable(para));
    }
    body.append(section);
    const exercise=noteExercises[item.id];
    if(exercise&&idx===exercise[0])section.insertBefore(exercise[2](),section.querySelectorAll('p')[exercise[1]]||null);
    if(item.id==='dreaming'&&idx===5)section.insertBefore(scheduleExample(),section.querySelectorAll('p')[2]);
    if(item.id==='improver'){
      if(idx===1)section.insertBefore(rsiBallot(),section.querySelectorAll('p')[1]);
      if(idx===2)section.insertBefore(reconciliationReplay(),section.querySelectorAll('p')[2]);
      if(idx===3)section.insertBefore(reviewChart(),section.querySelectorAll('p')[1]);
    }
    if(caseExamples[item.id]&&idx===0)body.append(exampleTable(item.id));
    if(isCase&&item.figureAfter===idx)body.append(studyGraphic(item.diagram||item.id));
    if(item.id==='runtime' && idx===2)body.append(harnessGraphic());
    if(item.id==='diagnosis' && idx===4)body.append(studyGraphic('knowledge'));
    if(!isCase) for(const fig of item.figures.filter(f=>f.after===idx))body.append(figureElement(item,fig));
  }
  if(item.related)body.append(relatedNotes(item.related));
  if(item.refs?.length)renderSources(body,item.refs,isCase?'方法参考':'原文与资料');
  const links=document.createElement('div');links.className='next-entries';
  if(group)caseFooter(links,item,group);
  else{
    const current=topicNotes(activeTopic),pool=current.includes(item)?current:notes;
    links.append(readMore('下一篇碎碎念',pool[(pool.indexOf(item)+1)%pool.length].id));
  }
  body.append(links);revealPage();
}
function experimentShell(id,label,kind){
  const box=document.createElement('div');
  box.className='workbench '+id;
  box.innerHTML='<div class="workbench-label"><span>'+label+'</span><span>'+kind+'</span></div>';
  return box;
}
function pickExample(id,label,choices,kind='情境推演'){
  const box=experimentShell(id,label,kind);
  const toolbar=document.createElement('div');
  toolbar.className='options';toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label',label);
  const readout=document.createElement('div');
  readout.className='readout';readout.setAttribute('aria-live','polite');
  box.append(toolbar,readout);
  const set=i=>{
    [...toolbar.children].forEach((el,k)=>el.setAttribute('aria-pressed',i===k));
    const [,title,explanation]=choices[i];
    readout.innerHTML='<strong>'+title+'</strong><p>'+explanation+'</p>';
    if(!motion.matches)readout.animate([{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300});
  };
  choices.forEach(([caption],i)=>{
    const button=document.createElement('button');
    button.textContent=caption;button.onclick=()=>set(i);toolbar.append(button);
  });
  set(0);return box;
}
function sampleLab(){
  const box=experimentShell('sample','抽样会改变判断吗？','数学推演');
  box.insertAdjacentHTML('beforeend','<div class="probability"><div><b></b><span>单次抽查通过的概率</span></div><div class="options"></div></div><div class="bar"><i></i></div><p></p>');
  const counts=[50,100,200,300];
  function set(n){
    const allowed=Math.floor(n/100);
    let term=Math.pow(.98,n),sum=term;
    for(let m=1;m<=allowed;m++){term*=(n-m+1)/m*.02/.98;sum+=term}
    $('b',box).textContent=(100*sum).toFixed(2)+'%';
    $('i',box).style.width=100*sum+'%';
    $$('button',box).forEach((el,i)=>el.setAttribute('aria-pressed',counts[i]===n));
    $('p',box).textContent='真实精度假设为 98%，每条独立随机抽取，标签正确。抽 '+n+' 条时，至多误伤 '+allowed+' 条才达到 99% 门槛。';
  }
  counts.forEach(n=>{
    const btn=document.createElement('button');
    btn.textContent=n+' 条';btn.onclick=()=>set(n);$('.options',box).append(btn);
  });
  $('.probability>div',box).setAttribute('aria-live','polite');
  set(100);return box;
}
function harnessGraphic(){
  const el=document.createElement('figure');
  el.className='demo-plate protocol';
  el.innerHTML='<div class="plate-top"><b>候选生成</b><span>单次提议 · 25 次请求示例</span></div><div class="stage-names" role="group" aria-label="阶段"></div><div class="request-ledger"></div><div class="protocol-body" aria-live="polite"></div><figcaption>选择阶段，看模型在本次请求中能调用什么工具。</figcaption>';
  const steps=[
    ['探索',1,'保留试算与提交','读取本轮数据，在同一批样本上比较条件。提交工具从一开始就可用。'],
    ['提醒',10,'有证据就先提交','如果还没交，加入提醒。仍允许补查，因为有时确实缺一条决定性证据。'],
    ['收束',24,'只把提交工具交给模型','还没有交付时，收起探索入口。这次请求拿不到继续试算的工具，候选仍须通过校验。'],
    ['验收',0,'程序重新测量','假设收到合法候选。外层用真实查询重新测量，不采信模型对自己方案的估分。']
  ];
  $('.request-ledger',el).innerHTML='<div aria-hidden="true">'+Array.from({length:25},(_,i)=>'<i style="--order:'+i+'"></i>').join('')+'</div><span></span>';
  function paint(k){
    const [,n,caption,body]=steps[k];
    $$('button',el).forEach((b,i)=>b.setAttribute('aria-pressed',i===k));
    $$('.request-ledger i',el).forEach((v,i)=>{v.className=n&&i+1===n?'now':i<n-1?'used':n?'':'done'});
    $('.request-ledger span',el).textContent=n?'第 '+n+' 次模型请求':'候选进入外层';
    $('.protocol-body',el).innerHTML='<strong>'+caption+'</strong><p>'+body+'</p>';
  }
  steps.forEach(([name],k)=>{
    const b=document.createElement('button');
    b.textContent=name;b.onclick=()=>paint(k);
    $('.stage-names',el).append(b);
  });
  paint(2);return el;
}
const caseDiagrams={
  knowledge:['knowledge-flow.svg','反馈核验与知识入库','例子来自方案推演。活动可以核实，用户对整批样本的判断仍要独立验证。'],
  rsi:['rsi-process.svg','RSI 递归自改进 · 方案设计','顺着蓝线回到上方。通过验收的 v2 接替 v1，使用改过的方法分析下一次失败。'],
  harness:['harness-design.svg','上下文与策略迭代','一次提议里可以多次试算。正式候选要经过独立测量，才能把这次改动的实际影响带回下一轮。'],
  evaluation:['judge-design.svg','样本完整性与失败归因','一格代表一个编号，只展示数量。没有完整明细时，候选不评分，任务保留未交付记录。']
};
function studyGraphic(id){
  if(caseDiagrams[id]){
    const [filename,title,caption]=caseDiagrams[id];
    const file=filename;
    const figure=document.createElement('figure');figure.className=id==='rsi'?'source-figure rsi-case-map':'source-figure';
    figure.innerHTML='<button aria-label="放大查看'+title+'">'+figureImage(file,title)+'<span>放大 '+external+'</span></button><figcaption>'+caption+'</figcaption>';
    if(id==='rsi'){
      const img=$('img',figure);
      const picture=document.createElement('picture');
      const phone=document.createElement('source');
      phone.media='(max-width: 600px)';
      phone.srcset=figureURL('rsi-stacked.svg');
      phone.width=440;phone.height=694;
      img.replaceWith(picture);
      img.src=figureURL(filename);img.width=1040;img.height=719;
      picture.append(phone,img);
    }
    $('button',figure).onclick=()=>openFigure(id==='rsi' && innerWidth<=600?'rsi-stacked.svg':filename,title);
    $('img',figure).onload=refreshProgress;
    return figure;
  }
  if(id==='sample')return sampleLab();
  return pickExample('recovery','中断发生在哪一刻？',[
    ['刚写出策略','归档不完整的一轮','策略文件已经存在，测量尚未结束。从上一个完整轮次恢复。'],
    ['已写评估','检查轮次完成记录','没有完成记录，就不把半截结果计入历史。恢复会重做未完成的工作。'],
    ['终态已记录','补齐状态，停止执行','历史已经给出最终结论，只更新还没写完的状态，不再重复测量。']
  ],'恢复逻辑');
}
buildCaseDirectory();
$$('.expand-loop').forEach(b=>b.onclick=()=>openFigure(innerWidth<=600?'rsi-stacked.svg':'rsi-process.svg',caseDiagrams.rsi[1]));
function openFromHash(){
  if(location.hash==='#gallery') {setAddress('#notes');$('#notes').scrollIntoView();return}
  const target=/^#(notes|internship)\/([a-z]+)$/.exec(location.hash);
  if(!target || !byId(target[2])){
    if(detail.open&&detail.dataset.case)detail.close();
    return;
  }
  const key=target[2],group=groupFor(key),anchor=group?'#internship':'#notes';
  const state=history.state;
  if(group && state?.caseDepth && state.id===key){
    initialHash=state.origin;currentPage=key;
    openPanel(key,true);
    detail.scrollTop=state.position||0;
    return;
  }
  $(anchor).scrollIntoView({behavior:'instant'});
  initialHash=anchor;
  if(group && !detail.open){
    setAddress(anchor);
    openPanel(key);
  }else{
    currentPage=key;
    openPanel(key,true);
  }
}
openFromHash();
window.addEventListener('hashchange',openFromHash);
