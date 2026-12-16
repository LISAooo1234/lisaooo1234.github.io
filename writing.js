// Every orbit entry uses a detail from its own article, project or report.
const writings=[...cases,...notes];
const projectNames={bunny:'Bunny Byte · 终端编程助手',scroll:'Scroll2Learn · 碎片成课',trace:'Trace · 代码智能体演示',field:'Field · 风场',study:'教育背景'};
const orbitItems={
  'agentmemory':['记忆的纠错','agentmemory-4.webp'],
  'harness':['策略生成','harness.png'],
  'longmem':['LongMemEval','longmem-4.webp'],
  'engineering':['Harness 工程','engineering-4.webp'],
  'bunny':['Bunny Byte','bunny.svg'],
  'search':['AlphaEvolve','f-search6.webp'],
  'team':['研究助手','team.webp'],
  'scroll':['碎片成课','scroll.png'],
  'pace':['AI 研究','rsi-2.webp'],
  'evaluation':['评测归因','judge-design.svg'],
  'trace':['Trace','trace.png'],
  'memory':['MemoryOS','f-memory1.webp'],
  'prune':['游戏编辑器','prune.webp'],
  'rsi':['递归自改进','rsi-process.svg'],
  'field':['风场','field.png'],
  'study':['电子科技大学','study.jpg'],
  'budget':['资源与评测','budget-2.webp'],
  'recursive':['改进器对照','rsi-scatter.webp']
};
const covers=Object.keys(orbitItems);
const coverLabels=Object.fromEntries(covers.map(id=>[id,orbitItems[id][0]]));
const coverTitle=id=>projectNames[id]||writings.find(x=>x.id===id).title;
const assetPath=path=>window.packedFiles?.[path]||path;
const coverFiles=new Set(['bunny.svg','harness.png','field.png','study.jpg','team.webp','prune.webp','scroll.png','trace.png']);
const figureURL=file=>assetPath((coverFiles.has(file)?'assets/covers/':'assets/figures/')+file);
const coverURL=id=>figureURL(orbitItems[id][1]);
