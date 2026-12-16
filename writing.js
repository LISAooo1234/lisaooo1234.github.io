// Every orbit entry uses a detail from its own article, project or report.
const projectNames={bunny:'Bunny Byte · 终端编程助手',scroll:'Scroll2Learn · 碎片成课',study:'教育背景'};
const orbitItems={
  'agentmemory':['四层记忆','memory-architecture.svg'],
  'harness':['策略生成','harness.png'],
  'longmem':['LongMemEval','longmem-4.webp'],
  'engineering':['Harness 工程','engineering-4.webp'],
  'bunny':['Bunny Byte','bunny.svg'],
  'search':['AlphaEvolve','f-search6.webp'],
  'team':['研究助手','team.webp'],
  'scroll':['碎片成课','scroll.png'],
  'pace':['AI 研究','rsi-2.webp'],
  'evaluation':['评测归因','judge-design.svg'],
  'dreaming':['Claude Dreaming','dreaming.svg'],
  'memory':['MemoryOS','f-memory1.webp'],
  'prune':['游戏编辑器','prune.webp'],
  'rsi':['RSI 自改进','rsi-process.svg'],
  'improver':['模型与 Harness','rsi-harness.svg'],
  'study':['电子科技大学','study.jpg'],
  'budget':['资源与评测','budget-2.webp'],
  'recursive':['改进器对照','rsi-scatter.webp']
};
const covers=Object.keys(orbitItems);
const coverLabels=Object.fromEntries(covers.map(id=>[id,orbitItems[id][0]]));
const coverTitles={...coverLabels,...projectNames};
const coverTitle=id=>coverTitles[id];
const revisedAssets=new Set([
  'assets/previews/orbit.webp','assets/previews/orbit-hd.webp',
  'assets/figures/recursive-loop.svg','assets/figures/memory-layers.svg','assets/figures/rsi-process.svg','assets/figures/rsi-stacked.svg'
]);
const assetPath=path=>window.packedFiles?.[path] || (revisedAssets.has(path)&&location.protocol!=='file:'?path+'?v=8':path);
const coverFiles=new Set(['bunny.svg','harness.png','study.jpg','team.webp','prune.webp','scroll.png']);
const figureURL=file=>assetPath((coverFiles.has(file)?'assets/covers/':'assets/figures/')+file);
const coverURL=id=>figureURL(orbitItems[id][1]);
