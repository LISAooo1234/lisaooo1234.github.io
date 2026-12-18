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
  choose(-1);onScroll();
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
      ['记忆设计','给模型的上下文可以压缩，给人看的证据得留下','模型窗口有限，我分段压缩工具输出和历史对话，保留完整会话供回查，并让用户指定记忆范围，避免把另一个项目的结论带进来。比起记住更多，我更在意一条结论是在哪个项目、基于什么假设得出的。'],
      ['执行循环','推理和工具执行是一条可观察的事件流','我把一次任务写成生成器式的循环：模型的每次输出、每次工具调用和结果都作为事件发出，界面和日志订阅同一条流。工具统一经过 ToolRunner 校验参数、权限和路径，所以任务可以中途停下，也能看清停在哪一步。'],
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
  talk:{
    section:'Q & A / LUYUE',title:'实习问答',lead:'面试里常被问到的几个问题。每个回答下面都能点进对应的项目专题，看完整的过程和记录。',
    questions:[
      ['两个项目分别做什么？',
        ['两个项目都在百度反作弊团队的昆仑系统里。第一个是风控策略生成 Agent：收到异常流量报警后，帮值班同学找出异常请求的共性，生成一份带命中数据和误伤说明的规则草稿。我负责策略迭代框架、工具与上下文设计，以及异常任务的诊断和续跑。',
         '第二个是这套 Agent 的评测体系。评分下降时，要分清是规则带来了误伤、取数漏了样本，还是评测模型改了判断。我负责故障归因和评估器分析，并设计了判定校准、反例回归和 RSI 流程。'],
        ['harness','策略生成 · 项目总览']],
      ['为什么不让模型自己判断规则好坏？',
        ['模型容易对自己的方案过于乐观，而一条规则会误伤多少人，只能由真实数据决定。我把流程拆成两层：内层让模型自由查数、试算、提出候选；外层由程序在真实数据上重新测量，决定这一轮是否达标。',
         '模型不能因为试算数字好看就跳过正式测量。这样拆开还有一个好处，以后换一个更强的模型来提候选，验收规则不用跟着改。'],
        ['runtime','执行框架专题']],
      ['模型反复试算、迟迟不交怎么办？',
        ['有一段记录里，模型为了排除最后一条误伤，围着同一个特征连续试了 14 个阈值。参数每次都不同，去重没用；两组用户的取值本来就交错，也不存在一个干净的分界。',
         '我在每次发起模型请求前检查预算：用到一定次数还没提交，先提醒它整理已有证据；快到上限时，只给它提交工具。另一个原因出在工具上，早期的搜索只返回文件名，模型拿不到命中数，只能一遍遍重查。我改成试算工具直接返回异常组和正常组的命中数与占比。'],
        ['runtime','执行框架专题']],
      ['任务半夜中断，第二天怎么接着做？',
        ['难点在于目录里可能已经有了新策略，评估却还没跑完。按文件时间各取最新的一份，就会把新策略和旧分数配在一起。我用完整轮次记录确定恢复起点，未完成的产物单独归档；历史里已有最终结论、只是状态没写完时，只补状态，不重新测量。',
         '为防止两个进程同时接手，我加了运行锁，并在共享文件系统上测过：持锁期间，另一个进程的 3 次接管都被拒绝；持锁进程退出后，新进程可以接手。'],
        ['recovery','中断恢复专题']],
      ['评分下降，是策略的问题还是评测的问题？',
        ['我把任务结果、执行过程和单次调用关联起来，沿着任务、轮次、候选一路找到具体那次调用。有一次，抽样清单是 100 个编号，请求也发了 100 个，明细接口报告成功，却只返回 32 行。这时规则的分数没有意义，问题出在取数。',
         '我在评分前加了行数校验，缺行时单独记为取数故障，不再把残缺样本算出的分数反馈给策略生成。'],
        ['diagnosis','失败归因专题']],
      ['评测模型本身不稳定怎么办？',
        ['我对照了 307 条重评记录，有 4 条前后结论不同。这个数说明的是一致性，不是正确性：评委如果两次都判错同一条，记录反而很稳定。',
         '所以我把两件事分开查。一致性靠重复判定；正确性要靠人工复核过的错例。我设计的校准方案是从人审错例里提炼可以被反驳的判断规则，再用没参与提炼的样本检查它有没有减少误报和漏判。'],
        ['observability','判定校准专题']],
      ['抽 100 条、精度 99% 就算达标，有什么问题？',
        ['我按二项分布算过：在样本独立、标签正确的假设下，一条真实精度只有 98% 的策略，抽 100 条时仍有约 40% 的概率达到 99%。',
         '所以方案里加了 Wilson 区间：区间跨过门槛时进入待确认状态，在预算内补抽，仍然分不清就交给人。这里是数学推演，不是线上统计。'],
        ['sample','抽样验收专题']],
      ['你说的 RSI 是什么？做到哪一步了？',
        ['RSI 是递归自我改进。在这套设计里，模型权重不变，被改进的是复盘助手自己的查错方法：它根据失败记录修改提示词、工具说明或复盘步骤；新版本要在没见过的案例上，和旧版、原样重跑三方对照，通过后接手下一轮复盘，继续提出修改，退步可以回滚。',
         '它目前是设计方案。网站上的值班案例是推演，没有上线数据。'],
        ['rsi','RSI 设计专题']],
      ['哪些已经落地，哪些还是方案？',
        ['做过并有记录的：策略迭代的双层框架、试算工具、预算与提交约束、按轮次的上下文组装、中断恢复和运行锁、118 项单元测试，以及评测侧的缺行校验、307 条重评的对照分析。',
         '属于方案设计的：多分支搜索、知识页的入库规则、Auto Rubrics 校准、Wilson 区间补抽和 RSI。专题里会在对应位置注明哪些是推演。'],
        ['evaluation','策略评测 · 项目总览']],
      ['怎么联系你？',['可以给我写邮件，点一下邮箱就能打开邮件应用。']]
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
    for (const [question,answer,topic] of p.questions){
      const b=document.createElement('button');
      b.textContent=question;
      b.onclick=()=>{
        $$('.questions button').forEach(item=>item.setAttribute('aria-pressed',item===b));
        const response=$('.response');
        response.innerHTML='<svg aria-hidden="true"><use href="#logo"/></svg><div class="answer"></div>';
        const box=$('.answer',response);
        for(const text of answer){const para=document.createElement('p');para.textContent=text;box.append(para)}
        if(topic){
          const more=document.createElement('button');
          more.type='button';more.className='text-button answer-topic';
          more.innerHTML='读'+topic[1]+' <svg><use href="#external"/></svg>';
          more.onclick=()=>openPanel(topic[0]);
          box.append(more);
        }else{
          const link=$('.email').cloneNode(true);
          link.className='text-button';
          box.append(link);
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

