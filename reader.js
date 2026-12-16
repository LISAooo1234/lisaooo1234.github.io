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
detail.addEventListener('cancel',event=>{
  if(detail.classList.contains('with-toc')){event.preventDefault();contentsVisible(false)}
});
let initialHash='', currentPage='';
const arrow='<svg aria-hidden="true"><use href="#arrow"/></svg>';
const external='<svg aria-hidden="true"><use href="#external"/></svg>';
function setAddress(hash){
  try {history.replaceState(null,'',location.pathname+location.search+hash)}catch{}
}
function rememberPage(id) {
  if(detail.open && currentPage!==id)readingTrail.push({id:currentPage,y:detail.scrollTop});
  if(!detail.open)initialHash=location.hash;
  currentPage=id;
  if(byId(id))setAddress((cases.includes(byId(id))?'#internship/':'#notes/')+id);
  else if(detail.open)setAddress(initialHash);
}
function endReading(){
  readingTrail.length=0;currentPage='';
  if(location.hash.includes('/'))setAddress(initialHash);
}
function revealPage(){
  contentsVisible(false);
  back.hidden=!readingTrail.length;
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
  const headings=$$('.reading section h3',detail);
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
  const words=[entry.lead,...entry.sections.flat()].join('').replace(/\s/g,'').length;
  return '约 '+Math.max(2,Math.ceil(words/330))+' 分钟';
}
// Only load index previews close to the viewport. The reader always uses the original figures.
const thumbnails=new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if(!isIntersecting || detail.open) continue;
    target.src=assetPath(target.dataset.src);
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
function noteButton(entry){
  const button=document.createElement('button');
  button.className='entry-note '+entry.id;
  button.dataset.note=entry.id;
  const figure=entry.figures.find(f=>f.file===entry.cover);
  const fill=['team','prune'].includes(entry.id);
  button.innerHTML='<span class="print-plate '+(fill?'bleed':'')+'"><img decoding="async" alt="" data-src="assets/previews/'+entry.id+'.webp"></span>'+
    '<span class="print-meta"><span>'+entry.author+'<i></i>'+entry.year+'</span>'+wordCount(entry)+'</span>'+
    '<strong>'+entry.title+'</strong><span class="standfirst">'+entry.deck+'</span>';
  if(figure) $('.print-plate',button).setAttribute('title',entry.work+' · '+figure.label);
  button.onclick=()=>openPanel(entry.id);
  return button;
}
function selectTopic(key){
  activeTopic=key;
  const selected=key==='全部'?notes:notes.filter(n=>n.tag===key);
  for(const btn of filters.children)btn.setAttribute('aria-pressed',btn.dataset.topic===key);
  library.replaceChildren(...selected.map(noteButton));
  watchThumbnails();
  if(!motion.matches) [...library.children].forEach((el,i)=>el.animate(
    [{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],
    {duration:460,delay:45*(i%3),fill:'backwards'}));
}
for(const topic of ['全部','Harness','Memory','RSI','评测','研究']){
  const btn=document.createElement('button');
  btn.dataset.topic=topic;btn.textContent=topic==='研究'?'其他研究':topic;
  btn.onclick=()=>selectTopic(topic);
  filters.append(btn);
}
selectTopic('全部');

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
  'harness-design.svg':[1110, 696],
  'judge-design.svg':[1110, 658],
  'rsi-process.svg':[1320, 804],
  'rsi-stacked.svg':[705, 1480]
};
function figureImage(file,description){
  const [width,height]=figureSizes[file]||[];
  const size=width?' width="'+width+'" height="'+height+'"':'';
  return '<img loading="lazy" decoding="async"'+size+' alt="'+description+'" src="'+figureURL(file)+'">';
}
function figureElement(item,figure){
  const frame=document.createElement('figure');
  frame.className="source-figure";
  const where=item.author+' · '+figure.label;
  frame.innerHTML='<button aria-label="放大查看'+where+'">'+figureImage(figure.file,where)+'<span>放大 '+external+'</span></button><figcaption><a href="'+(figure.url||item.refs[0][1])+'" target="_blank" rel="noopener noreferrer">'+where+external+'</a>'+figure.caption+'</figcaption>';
  $('button',frame).onclick=()=>openFigure(figure.file,where);
  $('img',frame).onload=refreshProgress;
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
  body.innerHTML='<h2 id="panel-title">图与出处</h2><p>首页转盘取自项目界面、实习复盘图、论文和报告原图的局部。完整图与读图说明在相应正文中。Bunny Byte 保留原有像素封面。教育背景使用电子科技大学的校园照片。</p>';
  renderSources(body,[['电子科技大学成电新闻网 · 逆光摄影《又到一年考试季》','https://news.uestc.edu.cn/info/1013/9477.htm']], '校园');
  renderSources(body, notes.map(n=>n.refs[0]),'文章与图表');
  revealPage();
}
function renderArticle(item){
  const article=$('.panel-body',detail),isCase=cases.includes(item);
  detail.dataset.page='article';
  $('.panel-bar>span',detail).textContent=isCase?'实习复盘 / '+item.tag:'碎碎念 / '+item.tag;
  const source=isCase?(['rsi','sample'].includes(item.id)?'百度实习 · 方案推演':'百度实习 · 工程复盘'):item.author+'　/　'+item.year;
  article.innerHTML='<div class="reader-layout"><aside class="toc" id="article-sections"><small>本篇目录</small></aside><article class="reading"><header class="reader-head"><span class="note-meta">'+
    source+'<i></i>'+wordCount(item)+'</span><h2 id="panel-title">'+item.title+'</h2>'+
    (isCase?'':'<a target="_blank" rel="noopener noreferrer" href="'+item.refs[0][1]+'">'+item.work+external+'</a>')+
    '</header><p class="opening">'+item.lead+'</p></article></div>';
  const body=$('.reading',article),toc=$('.toc',article);
  for(const [idx,[title,...paras]] of item.sections.entries()){
    const section=document.createElement('section');
    const jump=document.createElement('button');
    jump.innerHTML='<span>'+num(idx+1)+'</span>'+title;
    jump.onclick=()=>{contentsVisible(false);section.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'})};
    toc.append(jump);
    const h=document.createElement('h3');h.textContent=title;section.append(h);
    for(const para of paras){const p=document.createElement('p');p.textContent=para;section.append(p)}
    body.append(section);
    if(isCase&&item.figureAfter===idx)body.append(studyGraphic(item.id));
    if(item.id==='harness' && idx===2)body.append(harnessGraphic());
    if(item.id==='evaluation' && idx===4)body.append(studyGraphic('knowledge'));
    if(!isCase) for(const fig of item.figures.filter(f=>f.after===idx))body.append(figureElement(item,fig));
  }
  if(item.refs?.length)renderSources(body,item.refs,isCase?'方法参考':'原文与资料');
  const links=document.createElement('div');links.className='next-entries';
  if(isCase){
    links.append(readMore(item.id==='evaluation'?'评测驱动的自改进 · 方案设计':'同一项目 · 继续阅读',item.related));
    if(item.id==='evaluation')links.append(readMore('验收的统计依据','sample'));
  }
  else{
    const pool=activeTopic!=='全部'&&activeTopic===item.tag?notes.filter(el=>el.tag===item.tag):notes;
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
  rsi:['rsi-process.svg','评测驱动的自改进','沿橙色箭头回到下一轮。可继承的是验证过的复盘步骤，某个园区的临时解释仍有自己的有效期。'],
  harness:['harness-design.svg','上下文与策略迭代','一次提议里可以多次试算。正式候选要经过独立测量，才能把这次改动的实际影响带回下一轮。'],
  evaluation:['judge-design.svg','样本完整性与失败归因','一格代表一个编号，只展示数量。没有完整明细时，候选不评分，任务保留未交付记录。']
};
function studyGraphic(id){
  if(caseDiagrams[id]){
    const [filename,title,caption]=caseDiagrams[id];
    const file=id==='rsi' && innerWidth<=600?'rsi-stacked.svg':filename;
    const figure=document.createElement('figure');figure.className='source-figure';
    figure.innerHTML='<button aria-label="放大查看'+title+'">'+figureImage(file,title)+'<span>放大 '+external+'</span></button><figcaption>'+caption+'</figcaption>';
    $('button',figure).onclick=()=>openFigure(file,title);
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
$('#generation-study').append(studyGraphic('harness'));
$('#evaluation-study').append(studyGraphic('evaluation'));
$$('.expand-loop').forEach(b=>b.onclick=()=>openFigure(innerWidth<=600?'rsi-stacked.svg':'rsi-process.svg',caseDiagrams.rsi[1]));
function openFromHash(){
  if(location.hash==='#gallery') {setAddress('#notes');$('#notes').scrollIntoView();return}
  const target=/^#(notes|internship)\/([a-z]+)$/.exec(location.hash);
  if(!target||!byId(target[2]))return;
  const key=target[2],anchor=cases.includes(byId(key))?'#internship':'#notes';
  $(key==='rsi'?'#rsi':['evaluation','sample'].includes(key)?'#assessment':anchor).scrollIntoView({behavior:'instant'});
  initialHash=anchor;currentPage=key;openPanel(key,true);
}
openFromHash();
window.addEventListener('hashchange',openFromHash);
