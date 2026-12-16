const topbar = $('.topbar'), nav = $('#primary'), menu = $('.menu-toggle');
const jumpLinks = $$('nav a'), sections = $$('.chapter,#rsi');

function setMenu(open) {
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label',open ? '收起导航':'展开导航');
  nav.classList.toggle('open',open);
}
menu.onclick = () => setMenu(!nav.classList.contains('open'));
document.addEventListener('click', e=>{if(!menu.contains(e.target)) setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('open')){setMenu(false);menu.focus()}
});
function updateNav(){
  const y = window.scrollY;
  const reading = y > 55;
  topbar.classList.toggle('scrolled',reading);
  topbar.style.setProperty('--progress',clamp(y/(document.documentElement.scrollHeight-innerHeight)));
  const current = sections.filter(s=>s.getBoundingClientRect().top<=innerHeight*.45).pop();
  for(const a of jumpLinks) a.classList.toggle('active',current?.id === a.hash.slice(1));
}
window.addEventListener('scroll',updateNav,{passive:true});
window.addEventListener('resize',updateNav);
updateNav();
const reveal = new IntersectionObserver(entries=>{
  for (const entry of entries) if(entry.isIntersecting){
    entry.target.classList.remove('wait');
    reveal.unobserve(entry.target);
  }
},{threshold:.06});
$$('.reveal').forEach(el=>{el.classList.add('wait');reveal.observe(el)});

const detail = $('#detail');
function show(d){
  d.showModal();
  d.scrollTop = 0;
  $('.close',d).focus({preventScroll:true});
  onScroll();
}
$('.close',detail).onclick=()=>detail.close();
detail.addEventListener('close',()=>{
  $('.panel-body').replaceChildren();
  endReading();
  choose(-1);onScroll();refreshPoster();
});
detail.addEventListener('click',e=>{
  if(e.target!==detail)return;
  const r=detail.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)detail.close();
});

const pages={
  study:{
    section:'01 / EDUCATION', title:'从计算机到电子信息', lead:'先学会写程序，再追问程序如何理解一段话、一次点击和一个决定。',
    rows:[
      ['电子科技大学','电子信息 · 硕士在读','我把学习的重点放在 AI 智能体上。面对一个需要多步完成的任务，我会拆开来看模型如何获取信息、选择工具，以及这几步之间的上下文如何传递。','2025.09 — 至今'],
      ['安徽财经大学','计算机科学与技术 · 学士','本科时打下了编程和计算机系统的基础。我一直保留着把课上学到的概念写成小工具的习惯。','2021.09 — 2025.07']
    ]
  },
  resume:{
    section:'RÉSUMÉ / 朱鲁悦',title:'朱鲁悦 · 个人简历'
  },
  bunny:{
    section:'01 / CODING AGENT',title:'Bunny Byte · 终端编程助手',lead:'独立研发　/　Python · CLI · TUI',
    repo:'Bunny-Byte',skill:'bunny-byte-skill.zip',skillTitle:'下载配套 Skill',
    rows:[
      ['为什么做','关掉终端，明天还能接着昨天的决定吗？','我经常在读代码、改文件、跑测试之间来回切换。第二天重新打开项目，最难找回来的是上次已经验证过什么、又为什么放弃了某种做法。于是我把模型调用、工具执行和任务记忆放进了同一个终端。'],
      ['工程取舍','读可以并行，写要排队','几次互不依赖的搜索可以同时进行。我让只读工具最多四路并发，有副作用的操作依次执行。写文件前再比对内容，防止模型看完文件后，人已经改过一遍，旧答案又把新内容盖掉。'],
      ['记忆设计','给模型的上下文可以压缩，给人看的证据得留下','模型窗口有限，我分段压缩工具输出和历史对话，保留完整会话供回查，并让用户指定记忆范围。比起记住更多，我更在意一条结论沿用了哪个项目里的假设。'],
      ['配套 Skill','','配套 Skill 帮助使用者安装、配置、启动和恢复会话。实际运行需要安装 GitHub 仓库里的程序，并配置模型服务。']
    ]
  },
  scroll:{
    section:'02 / AGENT SKILL',title:'Scroll2Learn · 碎片成课',lead:'把收藏的视频和图文整理成可追问、能自测的离线小课。',
    repo:'scroll2learn-skill',skill:'scroll2learn-skill.zip',skillTitle:'下载 Skill',
    rows:[
      ['起点','收藏的时候懂了，第二天却讲不清','我收藏了许多知识视频和面经。重新看一遍太慢，只读几行总结又想不起作者怎么推到这个结论。我想留下中间那段推理，以及能检验自己是否理解的一个问题。'],
      ['关键选择','先找原话，再决定哪里值得看图','视频优先读带时间的字幕或口播，图文先读正文。碰到“看这里”、公式或可疑术语，才回到对应画面核对。作者的例子和额外补充的解释分开写，找不到原文时就标明材料范围。'],
      ['为什么做成网页','让下一次复习能直接开始','链接可以批量收集、去重，相关内容按问题串在一起。成品把图解、例子和可展开的自测放在一个 HTML 文件里。换台电脑也能打开，先试着作答，再展开看推理。'],
      ['看一份成品','Docker 镜像与容器','下面是我放在仓库里的教学样例，依据 Docker 官方文档整理。沿着图找出 Linux 内核在哪里，然后试试文末自测。']
    ],
    demo:'docker'
  },
  trace:{
    section:'03 / INTERACTIVE DEMO',title:'Trace · 代码智能体',lead:'这是一次模拟运行。点「下一步」，跟着智能体给收藏按钮加上心跳动效。',demo:'trace',
    rows:[['从哪里开始','','当一个智能体说「改好了」，我想先看看它动过哪些文件。这里把一次修改拆成读取、写入、预览和验证四步，每一步都留下可以回看的证据。'],['试试看','','切到「对比预览」，点一下红心。再回到上一步，看看新增的几行样式怎样改变了这次点击。']]
  },
  field:{
    section:'04 / INTERACTIVE DEMO',title:'Field · 风场',lead:'在画布上划过，给风一个方向。切换模式和颜色，暂停后可以把这一帧保存为图片。',demo:'field',
    rows:[['一个小问题','','只用短线，怎样让人看到风？我把画面拆成许多互相靠近的点，每个点只决定一根线的方向。邻近的线一起偏转，眼睛就会把它们连成一股风。'],['试试看','','把指尖放在同一个地方，再缓缓移动。试试涟漪和漩涡，看看同一个动作怎样画出不同的轨迹。']]
  },
  talk:{
    section:'Q & A / LUYUE',title:'实习问答',lead:'一些面试中被问到的问题，以及我对这些设计的思考。',
    questions:[
      ['只说“帮我看看”怎么办？','先从报警和当前页面找线索。如果只读查询就能缩小范围，我会先给一份事实摘要。要是两条报警都符合“昨晚”，就先问清哪一条。没确认要写策略以前，只开放调查工具。'],
      ['半夜停机了呢？','恢复时先拿运行锁，再查最后一条完整轮次记录。只写了策略、没有评估的结果不能直接用。若历史已记下最终决定，只补齐状态，不重复测量。'],
      ['用户说错了怎么办？','先保留原话。说昨晚有活动，可以去核对时段和参与范围。说所有请求都正常，则需要独立证据。未经验证的意见只能发起调查，不能直接改标签或变成长期规则。'],
      ['RSI 会把错误越记越牢吗？','会有这种风险。所以我把原始证据、经验证的知识和可执行的复盘步骤分开。优化助手只能提修改，不能改评分标准。新方法还要在没见过的案例上和旧版、原样重跑三方对照。'],
      ['怎么联系你？','可以给我写邮件。点一下邮箱就能打开邮件应用。']
    ]
  }
};
function openPanel(id,restoring=false){
  if(!restoring)rememberPage(id);
  if(id==='credits'){renderCredits();return}
  const essay=writings.find(w=>w.id===id);
  if(essay){renderArticle(essay);return}
  detail.dataset.page=id;
  const p=pages[id], body=$('.panel-body');
  $('.panel-bar>span').textContent=p.section;
  body.innerHTML='<h2 id="panel-title">'+p.title+'</h2><p>'+p.lead+'</p>';
  if(id==='resume'){
    const version=$('.pdf-download',detail).search;
    const preview=assetPath('assets/previews/resume.webp')+version;
    const full=assetPath('assets/documents/resume.webp')+version;
    body.innerHTML='<h2 class="sr-only" id="panel-title">'+p.title+'</h2><div class="resume-sheet"><button class="enlarge" aria-label="放大简历" aria-pressed="false"><img decoding="async" src="'+(innerWidth<=700?preview:full)+'" alt="朱鲁悦，电子科技大学电子信息硕士在读，百度 Agent 研发实习生，个人项目 Bunny Byte。"></button></div>';
    const btn=$('.enlarge',body);
    btn.onclick=()=>{
      const expanded=btn.getAttribute('aria-pressed')!=='true';
      btn.setAttribute('aria-pressed',expanded);
      btn.setAttribute('aria-label',expanded?'缩小简历':'放大简历');
      if(expanded) $('img',btn).src=full;
      else $('.resume-sheet').scrollLeft=0;
    };
  }
  if(p.repo){
    const actions=document.createElement('div');
    actions.className='project-actions';
    actions.innerHTML='<a class="pill" href="https://github.com/LISAooo1234/'+p.repo+'" target="_blank" rel="noopener noreferrer">GitHub <svg><use href="#external"/></svg></a><a class="file-link" href="assets/documents/'+p.skill+'" download="'+p.skill+'">'+p.skillTitle+' <svg><use href="#arrow"/></svg></a>';
    body.append(actions);
  }
  if(id==='bunny') mountShots(body);
  if(id==='scroll'){
    const link=document.createElement('button');
    link.className='sample-link';
    link.textContent='看 Docker 学习页 ↓';
    link.onclick=()=>$('.lesson-head',body).scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
    $('.project-actions').append(link);
  }
  if (p.demo && id!=='scroll') {
    const demo=document.createElement('iframe');
    demo.title=p.title+'演示';
    demo.src='demos/'+p.demo+'.html';
    body.append(demo);
  }
  if (p.rows) {
    const rows=p.rows.map(([a,b,c,d])=>'<article><h3>'+a+(d?'<b>'+d+'</b>':'')+'</h3><p>'+(b?'<b>'+b+'</b>':'')+c+'</p></article>');
    body.insertAdjacentHTML('beforeend','<div class="prose">'+rows.join('')+'</div>');
  }
  if(id==='scroll'){
    body.insertAdjacentHTML('beforeend','<div class="lesson-head"><strong>Docker 学习页</strong><a class="file-link" href="demos/docker.html" download="Scroll2Learn-Docker.html">保存离线样例 <svg><use href="#arrow"/></svg></a></div>');
    const demo=document.createElement('iframe');
    demo.title='Scroll2Learn 的 Docker 学习页';
    demo.src='demos/'+p.demo+'.html';
    body.append(demo);
  }
  if(p.questions){
    body.insertAdjacentHTML('beforeend','<div class="questions"></div><div class="response" aria-live="polite"></div>');
    for (const [question,answer] of p.questions){
      const b=document.createElement('button');
      b.textContent=question;
      b.onclick=()=>{
        $$('.questions button').forEach(item=>item.setAttribute('aria-pressed',item===b));
        const response=$('.response');
        response.innerHTML='<svg aria-hidden="true"><use href="#logo"/></svg><p>'+answer+'</p>';
        if(question===p.questions.at(-1)[0]){
          const link=$('.email').cloneNode(true);
          link.className='text-button';
          $('.response p').append(document.createElement('br'),link);
        }
      };
      $('.questions').append(b);
    }
    $('.questions button').click();
  }
  if((location.protocol==='file:' || window.packedFiles) && window.localDownloads){
    for(const a of $$('a[download]',detail)){
      const download=window.localDownloads[a.getAttribute('href')];
      if(download)a.href=download;
    }
  }
  revealPage();
}
for (const b of $$('[data-panel],[data-project]')) b.onclick=()=>openPanel(b.dataset.panel||b.dataset.project);

let noticeTimer;
function notice(message){
  $('.toast').textContent=message;
  $('.toast').classList.add('on');
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$('.toast').classList.remove('on'),2400);
}
$('[data-copy]').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('.email').textContent);
    notice('邮箱已复制');
  }catch{
    const range=document.createRange();
    range.selectNodeContents($('.email'));
    const selection=window.getSelection();
    selection.removeAllRanges();selection.addRange(range);
    if(document.execCommand('copy')){selection.removeAllRanges();notice('邮箱已复制')}
    else notice('已选中邮箱，请手动复制');
  }
};
const formatTime=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
const updateTime=()=>$('time').textContent=formatTime.format(new Date());
updateTime();
setInterval(updateTime,1000);

// A quiet four-chord loop. Audio is created only on explicit opt-in.
const sound = $('.audio');
let synth, master, ticker, beat=0;
function chime(hz,level,length,delay=0) {
  const note=synth.createOscillator(), amp=synth.createGain();
  const time=synth.currentTime+delay;
  note.type='sine';
  note.frequency.value=hz;
  amp.gain.setValueAtTime(.0001,time);
  amp.gain.exponentialRampToValueAtTime(level,time+.08);
  amp.gain.exponentialRampToValueAtTime(.0001,time+length);
  note.connect(amp); amp.connect(master);
  note.start(time);note.stop(time+length+.04);
}
function playBeat(){
  const notes=[[146.83,220,277.18,329.63],[123.47,185,220,293.66],[98,146.83,185,246.94],[110,164.81,220,277.18]][Math.floor(beat/8)%4];
  const step=beat%8;
  if(!step) notes.forEach((hz,i)=>chime(hz,.065,7,i*.08));
  if([0,2,3,5,7].includes(step)) chime(notes[[2,0,1,3,0,2,0,1][step]]*2,.038,2.8);
  beat++;
}
sound.onclick=async()=>{
  if(!synth){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){notice('当前浏览器不支持音频');return}
    synth=new Audio();master=synth.createGain();master.gain.value=0;master.connect(synth.destination);
  }
  const on=sound.getAttribute('aria-pressed')!=='true';
  if(on){
    await synth.resume();
    master.gain.setTargetAtTime(.72,synth.currentTime,.12);
    playBeat();ticker=setInterval(playBeat,570);
  }else{
    master.gain.setTargetAtTime(0,synth.currentTime,.045);
    clearInterval(ticker);
  }
  sound.setAttribute('aria-pressed',on);
  $('.sound-label').textContent=on?'Sound on':'Sound off';
};
orbit.addEventListener('pointerover',e=>{
  const i=targetIndex(e);
  if(i!==-1&&sound.getAttribute('aria-pressed')==='true'&&!drag)chime([587,659,740,880,987][i%5],.032,.8);
});

// Small live preview for the Field project. Only draw when it's on screen.
const poster = $('.field canvas'), pen = poster.getContext('2d');
let fieldActive=false, fieldHover=0, fieldRAF, px=.5,py=.5;
function paint(now){
  const w=poster.clientWidth,h=poster.clientHeight;
  if(!w || !h) return;
  const scale=Math.min(2,window.devicePixelRatio||1);
  if(poster.width!==Math.round(w*scale)||poster.height!==Math.round(h*scale)){
    poster.width=Math.round(w*scale);poster.height=Math.round(h*scale);
    pen.setTransform(scale,0,0,scale,0,0);
  }
  pen.clearRect(0,0,w,h);
  const t=motion.matches?0:now*.0005;
  const space=w/47;
  pen.lineWidth=Math.max(1.3,space*.157);pen.lineCap='round';
  for(let j=0;j<=h/space+1;j++){
    for(let i=0;i<=48;i++){
      const x=i*space,y=j*space;

      let a = Math.sin(i*.123+t)*1.75+Math.cos(j*.175+i*.05-t)*1.14;
      const d=Math.hypot(x/w-px,y/h-py);
      a+=fieldHover*Math.exp(-9*d)*3;
      const dx=space*.395*Math.cos(a),dy=space*.395*Math.sin(a);
      pen.strokeStyle=(i*67+j*37)%113===0?'#fc5a29':'hsl('+(222+Math.cos(a)*12)+' 76% '+(52+Math.sin(a)*14)+'%)';
      pen.beginPath();pen.moveTo(x-dx,y-dy);pen.lineTo(x+dx,y+dy);pen.stroke();
    }
  }
  if(fieldActive&&!motion.matches&&!document.querySelector('dialog[open]'))fieldRAF=requestAnimationFrame(paint);
}
poster.onpointermove=e=>{
  const b=poster.getBoundingClientRect();fieldHover=1;
  px=(e.clientX-b.left)/b.width;py=(e.clientY-b.top)/b.height;
};
poster.onpointerleave=()=>fieldHover=0;
function refreshPoster(){
  cancelAnimationFrame(fieldRAF);
  if(fieldActive) fieldRAF=requestAnimationFrame(paint);
}
new IntersectionObserver(([entry])=>{fieldActive=entry.isIntersecting;refreshPoster()}).observe(poster);
motion.addEventListener('change',refreshPoster);
window.addEventListener('resize',refreshPoster);

// Portfolio illustrations show the mechanism locally and never call a live agent.
function mountShots(body){
  const shots=[
    ['tools','工具执行','按顺序查看读文件、搜索和验证的结果。'],
    ['memory-skills','任务记忆','一次任务结束后，可以查看记住的偏好和项目约束。'],
    ['latest','代码审阅','在终端切换到审阅模式，先看差异再决定怎么改。']
  ];
  const wrap=document.createElement('div');
  wrap.className='shots';
  wrap.innerHTML='<div class="shot-tabs" role="group" aria-label="切换项目截图"></div><div class="shot-frame"><img alt=""></div><p aria-live="polite"></p>';
  body.append(wrap);
  for(const [filename,title,caption] of shots){
    const btn=document.createElement('button');
    btn.textContent=title;
    btn.onclick=()=>{
      $$('.shot-tabs button',wrap).forEach(el=>el.setAttribute('aria-pressed',el===btn));
      const img=$('img',wrap);
      img.src='assets/projects/'+filename+'.png';
      img.alt='Bunny Byte 终端截图，'+title;
      $('p',wrap).textContent=caption;
      if(!motion.matches)img.animate([{opacity:.55},{opacity:1}],{duration:340});
    };
    $('.shot-tabs',wrap).append(btn);
  }
  $('button',wrap).click();
}

