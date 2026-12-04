
'use strict';
const eAudit=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const auditGrades={pass:'合格',issue:'有结果，需修正',block:'无法按要求交付',unknown:'证据不足'};
const auditQ=['湖南政策','工时结算','经营汇报','论文检索','售前选择'];
const auditG={A:'全栈官',B:'小李'};
const auditRoot=document.getElementById('quality');
if(auditRoot){
 const review=window.MAIYA_AUDIT.reviews;
 const rows=window.MAIYA.items.flatMap(r=>r.turns.map(t=>({id:r.id,agent:r.agent,q:r.q,run:r.run,n:t.n,time:t.time,...review[r.id][t.n]})));
 const count=(x,k,v)=>x.filter(y=>y[k]===v).length;
 const rate=(n,d)=>d>0?(n/d*100).toFixed(1)+'%':'—';
 const group=x=>({n:x.length,pass:count(x,'grade','pass'),issue:count(x,'grade','issue'),block:count(x,'grade','block'),unknown:count(x,'grade','unknown'),right:count(x,'fact','right'),wrong:count(x,'fact','wrong')});
 const totals=group(rows),finals=group(rows.filter(x=>x.n===3));
 const whole=Object.values(review).filter(x=>Object.values(x).every(y=>y.grade==='pass')).length;
 const blockChats=new Set(rows.filter(x=>x.grade==='block').map(x=>x.id)).size;
 const verified=totals.right+totals.wrong;
 const numeric=(k,x)=>'<div class="metric '+(x.risk?'risk':'')+'"><span>'+k+'</span><b>'+x.value+'</b><small>'+x.note+'</small></div>';
 const statsHTML=[
  numeric('明确事实错误',{value:totals.wrong+' 轮',note:'占全部 '+rate(totals.wrong,totals.n)+'，同轮多错只计一次',risk:true}),
  numeric('该轮主交付无法使用',{value:totals.block+' 轮',note:'分布在 '+blockChats+' 个会话，含两轮无业务答复',risk:true}),
  numeric('终稿确认合格率',{value:rate(finals.pass,finals.n),note:finals.pass+' / '+finals.n+' 个会话的最终交付'}),
  numeric('确认合格率',{value:rate(totals.pass,totals.n),note:totals.pass+' / '+totals.n+' 轮达到当轮门槛'}),
  numeric('已核关键事实正确率',{value:rate(totals.right,verified),note:totals.right+' / '+verified+' 个已判对错的轮次'}),
 ].join('');
 const outcomeLabels={pass:'合格',issue:'需修正',block:'无法使用',unknown:'待核'};
 const outcomeKeys=Object.keys(outcomeLabels);
 const outcome='<div class="outcome-line" aria-hidden="true">'+outcomeKeys.map(k=>'<span class="'+k+'" style="width:'+rate(totals[k],totals.n)+'"></span>').join('')+'</div><div class="outcome-key">'+outcomeKeys.map(k=>'<span><i class="'+k+'"></i>'+outcomeLabels[k]+' '+totals[k]+' 轮</span>').join('')+'</div>';
 const scoped=(title,x)=>{
  const a=group(x),f=group(x.filter(y=>y.n===3));
  return '<tr><td>'+title+'</td><td>'+a.pass+' / '+a.n+'（'+rate(a.pass,a.n)+'）</td><td>'+a.wrong+'</td><td>'+a.issue+'</td><td>'+a.block+'</td><td>'+a.unknown+'</td><td>'+a.right+' / '+(a.right+a.wrong)+'（'+rate(a.right,a.right+a.wrong)+'）</td><td>'+f.pass+' / '+f.n+'</td></tr>';
 };
 const summary='<div class="scroll scope-table"><table><thead><tr><th>范围</th><th>确认合格</th><th>事实错</th><th>有结果需修正</th><th>主交付无法使用</th><th>证据不足</th><th>已核关键事实正确</th><th>终稿合格</th></tr></thead><tbody>'+
 scoped('全栈官',rows.filter(r=>r.agent==='A'))+scoped('小李',rows.filter(r=>r.agent==='B'))+
 auditQ.map((n,i)=>scoped(n,rows.filter(r=>r.q===i+1))).join('')+'</tbody></table></div>';
 auditRoot.insertAdjacentHTML('beforeend','<div class="metrics">'+statsHTML+'</div>'+outcome+
 '<p><b>三轮全部确认合格的会话只有 '+whole+' / 50。</b> 150 轮中，'+totals.issue+' 轮有可读成果但仍需修正，'+totals.unknown+' 轮因首件未留档无法确认。'+(totals.n-verified)+' 轮未判关键事实正确与否，包含缺项、开放判断与证据不足。</p>'+
 '<h3 class="findings-title">影响交付的主要问题</h3><div class="finding-grid">'+[
 ['发放主表与附注金额不一致','全栈官工时第 4 次在复核时已指出规则冲突，终版主表仍少发 204.20 元。小李该题五次终版总额一致。','A-Q02-R04','3'],
 ['资料和日期口径不一致','同一批算力券有人找到 11 月 16 日，有人写成 11 月 4 日。售前首答六项财务数全对，小李 4/5、全栈官 0/5，差在营业收入与营业总收入的统一。','A-Q01-R03','3'],
 ['缩稿遗漏口径，引用定位出错','经营汇报五页终稿有三份没同时交代新签 358 万和确认收入 330 万。论文首轮 120 个主入口只有 6 个直接到全文，另有图表定位写错。','A-Q04-R02','3'],
 ['等待时间也会随重复运行波动','同一道经营汇报，全栈官首答耗时 CV 79.2%，小李 75.9%。150 轮中 146 轮有可用耗时，46 个会话可计算三轮合计。']
 ].map(([h,p,id,n])=>'<article class="finding"><h3>'+h+'</h3><p>'+p+(id?' <a href="#results" data-audit-id="'+id+'" data-turn="'+n+'">看原始答复</a>':' <a href="#timing">看耗时表</a>')+'</p></article>').join('')+'</div>'+
 summary+'<details class="issue-list" open><summary>逐条核对问题</summary><div class="toolbar issue-actions" id="audit-filters" aria-label="问题范围">'+
 [['block','主交付无法使用'],['wrong','明确事实错误'],['issue','有结果需修正'],['unknown','证据不足'],['all','全部 150 轮']].map(([key,caption])=>'<button type="button" data-filter="'+key+'" aria-pressed="'+(key==='block')+'">'+caption+'</button>').join('')+'</div><div class="scroll issue-table" id="audit-rows"></div></details>'+
 '<p class="audit-method">24 轮事实错误和交付状态可重叠。合格率含全部 150 轮，3 轮待核计入分母；正确率只用已判定有可对照关键事实的轮次。各题门槛和样本证据见下方。</p>');
 function showAudit(filter){
  const selected=rows.filter(r=>filter==='all'||(filter==='wrong'?r.fact==='wrong':r.grade===filter));
  document.getElementById('audit-rows').innerHTML='<table><thead><tr><th>样本 / 轮次</th><th>复核结果</th><th>依据</th><th>原始记录</th></tr></thead><tbody>'+
   selected.map(r=>'<tr><td>'+r.id+' / 第 '+r.n+' 轮</td><td>'+auditGrades[r.grade]+(r.fact==='wrong'?'<br><small>有事实错误</small>':'')+'</td><td>'+eAudit(r.note)+'</td><td><a href="#results" data-audit-id="'+r.id+'" data-turn="'+r.n+'">打开这轮</a></td></tr>').join('')+'</tbody></table>';
 }
 showAudit('block');
 document.getElementById('audit-filters').addEventListener('click',event=>{
  const b=event.target.closest('[data-filter]');if(!b)return;
  for(const x of event.currentTarget.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));
  showAudit(b.dataset.filter);
 });
 auditRoot.addEventListener('click',event=>{
  const a=event.target.closest('[data-audit-id]');if(!a)return;
  const r=rows.find(x=>x.id===a.dataset.auditId);
  document.getElementById('tab-'+r.q).click();
  const run=document.getElementById('sample-'+r.id);
  const turn=run.querySelector('[data-turn-number="'+a.dataset.turn+'"]');
  run.open=true;turn.open=true;
  event.preventDefault();
  turn.scrollIntoView({block:'start'});
  turn.querySelector('summary').focus({preventScroll:true});
 });
}
