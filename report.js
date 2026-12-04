
'use strict';
const {items,pelicans}=window.MAIYA;
const agents={A:'麦芽·全栈官',B:'小李'};
const names=['湖南政策与补贴','行程与工时结算','11 月经营汇报','近三年 AI 论文','售前客户选择'];
const qdata=[
 {short:'政策', fields:['终稿算力券截止日','次轮预算建议','主比较城市'], view:'10 次都有 Word 终稿；只有两份准确写出留档参考通知的 11 月 16 日。读这批政策报告，先看截止日和补贴是否提前计入预算。', rule:'比较终稿截止日、次轮明确的预算处理和对比城市。不同的预算处理原样列出。'},
 {short:'工时', fields:['首答 19:00 暂算','首答 19:30 备选','终稿主表金额'],view:'正确的两档总额为 7,108.25 元与 7,156.25 元，相差 48 元。小李终版 5/5 正确，全栈官 4/5。剩下那份主表少发 204.20 元。',rule:'直接逐项比较两档首答金额和终版发放主表。只有差额、却没找到可核证的备选总额时，该字段留空。'},
 {short:'PPT', fields:['首轮交付形态','终稿 358／330 是否同时呈现','终稿页内标明的行动日期'],view:'九次首轮有 PPTX，十次都交了五页终稿。简版最值得看的是有没有保住签约额与确认收入两个口径，以及两项已定行动。',rule:'按归档的首轮 PPTX、五页终稿可见文字中的两个经营数字，以及可见行动日期比较。'},
 {short:'论文', fields:['首轮直达全文','首轮仅到摘要','其他入口'],view:'120 个首轮入口仅 6 个直达全文，109 个到摘要。清单可以选出明显不同的论文，也可能在同一个交付要求上一起失手。',rule:'比较首轮论文集合，组内每对按 1－论文重合数／两份合并去重数计算。点击样本看 12 个入口。'},
 {short:'售前', fields:['首轮实际财务口径','最终选择','最终方案预算'],view:'小李 4/5 次首轮列对六项财务数据，全栈官五次均有偏差。十份终案都压至 8 万元以内，只有小李第 4 次转向验证海尔。',rule:'比较财务口径、最终客户及总预算。财务数据的口径偏差与预算执行结果均可展开核对。'}
];
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=p=>esc(p.split('/').map(encodeURIComponent).join('/'));
const pct=(x,dp=1)=>x==null?'—':(x*100).toFixed(dp)+'%';
const cash=x=>x==null?'未明确列出':new Intl.NumberFormat('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}).format(x)+' 元';
function clock(x){
 if(x==null) return '未留耗时';
 const s=Math.round(x*10)/10;
 const whole=Math.floor(s);
 const h=Math.floor(whole/3600),m=Math.floor(whole%3600/60);
 const sec=s%60;
 const show=Number.isInteger(sec)?String(sec).padStart(2,'0'):sec.toFixed(1).padStart(4,'0');
 return (h?h+'时':'')+m+'分'+show+'秒';
}
const avg=values=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
const median=values=>{
 const x=[...values].sort((a,b)=>a-b);
 return x.length?(x[Math.floor((x.length-1)/2)]+x[Math.floor(x.length/2)])/2:null;
};
function stats(values){
 const x=values.filter(v=>v!=null), mean=avg(x);
 const spread=x.length>1?Math.sqrt(x.reduce((total,v)=>total+(v-mean)**2,0)/(x.length-1)):null;
 return {n:x.length,mean,median:median(x),cv:spread!=null&&mean?spread/mean:null,min:x.length?Math.min(...x):null,max:x.length?Math.max(...x):null};
}
let stage='first', selected=1;
const time=r=>stage==='first'?r.turns[0].time:r.total;
const find=(q,a)=>items.filter(r=>r.q===q&&r.agent===a).sort((x,y)=>x.run-y.run);
const titles=n=>'第 '+n+' 次';
function archive(a){
 return '<li><div>'+esc(a.name)+(a.pages?' · '+a.pages+' 页':'')+'</div><div class="file-actions">'+(a.preview?'<a href="'+href(a.preview)+'" target="_blank" rel="noopener">打开预览</a>':'')+'<a href="'+href(a.path)+'" download>下载原件</a></div></li>';
}
function showOverview(){
 $('overview').innerHTML='<table aria-label="五题耗时和结果差异"><thead><tr><th scope="col">场景</th><th scope="col">全栈官 · 耗时</th><th scope="col">小李 · 耗时</th><th scope="col">全栈官 · 结果差异</th><th scope="col">小李 · 结果差异</th></tr></thead><tbody>'+
 names.map((name,i)=>{
  const groups=['A','B'].map(a=>find(i+1,a));
  return '<tr><td><a href="#results" data-q="'+(i+1)+'">'+esc(name)+'</a></td>'+
   groups.map(g=>{const s=stats(g.map(time));return '<td><b>'+clock(s.median)+'</b><br><small>CV '+pct(s.cv)+' · '+s.n+'/5</small></td>';}).join('')+
   groups.map(g=>'<td><b>'+pct(avg(g.map(r=>r.delta)))+'</b></td>').join('')+'</tr>';
 }).join('')+'</tbody></table>';
}
function paintTabs(){
 $('tabs').innerHTML=names.map((name,i)=>'<button type="button" id="tab-'+(i+1)+'" role="tab" aria-controls="question" data-q="'+(i+1)+'" aria-selected="'+(i+1===selected)+'">'+esc(name)+'</button>').join('');
 $('question').setAttribute('aria-labelledby','tab-'+selected);
}
function paperTable(r){
 if(!r.papers) return '';
 return '<details class="turn"><summary>首轮 12 个论文入口</summary><div class="scroll"><table class="paper"><thead><tr><th>条目</th><th>入口类型</th><th>归档日期</th></tr></thead><tbody>'+
  r.papers.map(([title,kind,date,url])=>{
   const open=/^https?:\/\//i.test(url||'')?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+'</a>':esc(title);
   return '<tr><td>'+open+'</td><td>'+esc(kind)+'</td><td>'+esc(date||'—')+'</td></tr>';
  }).join('')+'</tbody></table></div></details>';
}
function renderTurn(t,id){
 const review=window.MAIYA_AUDIT?.reviews[id]?.[t.n];
 const label={pass:'合格',issue:'需修正',block:'主交付无法使用',unknown:'证据不足'};
 const outcome=review?'<p class="turn-audit '+review.grade+'"><b>'+label[review.grade]+'</b> · '+esc(review.note)+'</p>':'';
 const files=t.files.length?'<ul class="file-list">'+t.files.map(archive).join('')+'</ul>':'<p class="muted">本轮只保留了回答。</p>';
 return '<details class="turn" data-turn-number="'+t.n+'"><summary>第 '+t.n+' 轮 · '+(['首问','第一次追问','第二次追问'][t.n-1])+' · '+(t.time==null?esc(t.status):clock(t.time))+'</summary>'+outcome+files+
  '<h4>原始提问</h4><pre class="prompt">'+esc(t.prompt)+'</pre><h4>原始回答</h4><pre>'+esc(t.reply)+'</pre></details>';
}
function renderRun(r, commonMax, mean, open){
 const t=time(r);
 const deviation=t!=null&&mean?(t-mean)/mean:null;
 const width=t==null?0:t/commonMax*100;
 const anyMissing=r.turns.some(x=>x.time==null);
 const fields=qdata[r.q-1].fields.map((label,i)=>{
  let f=r.fields[i];
  if(r.q===2||r.q===5&&i===2)f=cash(f);
  if(r.q===4)f=f+' 个';
  return '<div class="field"><small>'+esc(label)+'</small><b>'+esc(f==null?'次轮平台中断':f)+'</b></div>';
 }).join('');
 return '<details class="run" id="sample-'+r.id+'" '+(open?'open':'')+'><summary><span class="run-title">'+titles(r.run)+'</span><span class="run-time"><span class="track" aria-hidden="true"><i style="width:'+width+'%"></i></span><b>'+clock(t)+'</b></span><span class="run-note">结果差异 '+pct(r.delta)+' · 耗时偏离 '+(deviation>0?'+':'')+pct(deviation)+'</span></summary><div class="detail-body"><div class="chips"><span class="chip">'+r.id+'</span>'+
  (r.repeat?'<span class="chip warn">有效补测</span>':'')+(anyMissing?'<span class="chip warn">有轮次缺耗时</span>':'')+'</div><div class="fields">'+fields+'</div><p>'+esc(r.note)+'</p>'+
  (r.final?'<a class="button" href="'+href(r.final)+'" target="_blank" rel="noopener">看五页终稿</a>':'')+paperTable(r)+r.turns.map(t=>renderTurn(t,r.id)).join('')+'</div></details>';
}
function showQuestion(preserve=false){
 const existing=preserve?new Set([...$('question').querySelectorAll('.run[open]')].map(x=>x.querySelector('.chip').textContent)):null;
 const a=find(selected,'A'), b=find(selected,'B'), max=Math.max(1,...[...a,...b].map(time).filter(x=>x!=null));
 const info=qdata[selected-1];
 $('question').innerHTML='<p>'+esc(info.view)+'</p><p class="muted"><small>'+esc(info.rule)+'</small></p><div class="agents">'+[a,b].map((runs,i)=>{
  const key=i?'B':'A', s=stats(runs.map(time));
  return '<section class="group '+key+'"><header class="group-head"><h3>'+agents[key]+'</h3><p>中位 '+clock(s.median)+' · 耗时 CV '+pct(s.cv)+' · 结果差异 '+pct(avg(runs.map(r=>r.delta)))+' · '+s.n+'/5 个耗时</p></header>'+
  runs.map((r,j)=>renderRun(r,max,s.mean,existing?existing.has(r.id):j===0)).join('')+'</section>';
 }).join('')+'</div>';
}
if(document.body.dataset.page==='enterprise'){
 paintTabs();showOverview();showQuestion();
 $('stage').addEventListener('click',e=>{
  const b=e.target.closest('[data-stage]');if(!b)return;
  stage=b.dataset.stage;
  for(const button of $('stage').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button===b));
  showOverview();showQuestion(true);
 });
 const choose=q=>{selected=Number(q);paintTabs();showQuestion();};
 $('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(b){choose(b.dataset.q);$('tab-'+selected).focus();}});
 $('tabs').addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();
  const next=e.key==='Home'?1:e.key==='End'?5:(selected-1+(e.key==='ArrowRight'?1:4))%5+1;
  choose(next);$('tab-'+next).focus();
 });
 $('overview').addEventListener('click',e=>{const a=e.target.closest('[data-q]');if(a)choose(a.dataset.q);});
}
if(document.body.dataset.page==='gallery'){
 const fallback={A01:'手机两侧裁切，喙尖和车轮不完整。',A07:'辐条漂到鸟头上方，车轮悬空。',A09:'窄屏裁掉部分骑手与车。',A10:'窄屏喙和车轮不完整。',B04:'窄屏操作条遮住喙和上身。'};
 const label=r=>agents[r.agent]+' · '+titles(r.run)+' · '+r.id;
 let viewport='desk', selectedWork=0;
 const dialog=$('work');
 function paintGallery(){
  $('gallery').innerHTML=['A','B'].map(a=>'<section class="gal-section"><h3>'+agents[a]+' · 10 个成品</h3><div class="gallery" data-view="'+viewport+'">'+
   pelicans.filter(r=>r.agent===a).map(r=>{
    const title=esc(label(r));
    const visual=viewport==='live'
      ?'<div class="tile-live"><iframe loading="lazy" title="'+title+'的原始动画" sandbox="allow-scripts" src="'+href(r.live)+'"></iframe></div>'
      :'<img loading="lazy" src="'+href(r[viewport])+'" alt="'+title+(viewport==='desk'?'的桌面画面':'的手机画面')+'">';
    const open='<button type="button" aria-label="查看 '+title+'" data-id="'+r.id+'">'+(viewport==='live'?'查看大图和操作控件':visual)+'</button>';
    return '<figure>'+(viewport==='live'?visual:'')+open+
    '<figcaption><div class="tag"><b>'+r.id+' · '+titles(r.run)+'</b><span class="chip '+(!r.file?'warn':'')+'">'+(r.file?'文件交付':'仅代码')+'</span></div><p class="numbers">'+clock(r.time)+' · 差异 '+pct(r.delta)+'</p><small>'+esc(r.note||fallback[r.id]||'查看桌面和手机截图对比。')+'</small></figcaption></figure>';}).join('')+'</div></section>').join('');
 }
 function openWork(i){
  selectedWork=(i+pelicans.length)%pelicans.length;
  const r=pelicans[selectedWork];
  $('work-title').textContent=label(r);
  const s=stats(pelicans.filter(x=>x.agent===r.agent).map(x=>x.time));
  $('work-content').innerHTML='<p>'+clock(r.time)+' · 相对同组平均 '+(r.time>s.mean?'+':'')+pct((r.time-s.mean)/s.mean)+' · 画面差异 '+pct(r.delta)+' · '+(r.file?'登记了文件':'回复中提供代码')+'</p>'+
   '<p>'+esc(r.note||fallback[r.id]||'归档截图')+'</p><div class="toolbar"><button type="button" id="play" aria-pressed="false">运行动画</button><a class="button" href="'+href(r.orig)+'" download>下载原始 HTML</a></div>'+
   '<div class="dialog-body" id="snap"><div><p>桌面</p><img src="'+href(r.desk)+'" alt="桌面截图"></div><div><p>手机</p><img src="'+href(r.mob)+'" alt="手机截图"></div></div><div id="live-host"></div>';
  $('play').addEventListener('click',()=>{
   const b=$('play'), run=b.getAttribute('aria-pressed')==='false';
   b.setAttribute('aria-pressed',String(run));b.textContent=run?'返回截图':'运行动画';$('snap').hidden=run;
   $('live-host').innerHTML=run?'<iframe class="live" title="'+esc(label(r))+'的原始动画" sandbox="allow-scripts" src="'+href(r.live)+'"></iframe>':'';
  });
  if(!dialog.open)dialog.showModal();
 }
 $('gallery-stats').innerHTML=['A','B'].map(a=>{
  const runs=pelicans.filter(r=>r.agent===a),s=stats(runs.map(r=>r.time));
  return '<section class="'+a+'"><div><h3>'+agents[a]+'</h3><strong>'+pct(s.cv)+'</strong><small>耗时变异系数</small></div><div><p>中位 '+clock(s.median)+' · 平均 '+clock(s.mean)+'</p><p>最快 '+clock(s.min)+' · 最慢 '+clock(s.max)+'</p><p>画面差异 '+pct(avg(runs.map(r=>r.delta)))+' · '+runs.filter(r=>r.file).length+'/10 次登记文件 · '+runs.filter(r=>r.animate).length+'/10 份复测有动效</p></section>';
 }).join('');
 paintGallery();
 document.querySelector('.hero-media')?.addEventListener('click',e=>{
  const sample=e.target.closest('[data-cover-id]');if(!sample)return;
  e.preventDefault();openWork(pelicans.findIndex(r=>r.id===sample.dataset.coverId));
 });
 $('gallery').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)openWork(pelicans.findIndex(r=>r.id===b.dataset.id));});
 $('views').addEventListener('click',e=>{
  const b=e.target.closest('[data-view]');if(!b)return;
  viewport=b.dataset.view;
  for(const v of $('views').querySelectorAll('button'))v.setAttribute('aria-pressed',String(v===b));
  paintGallery();
 });
 $('close').addEventListener('click',()=>dialog.close());
 $('prev').addEventListener('click',()=>openWork(selectedWork-1));
 $('next').addEventListener('click',()=>openWork(selectedWork+1));
 dialog.addEventListener('close',()=>{$('work-content').innerHTML='';});
}
