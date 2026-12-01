'use strict';

const reportKinds={daily:'日报',weekly:'周报',monthly:'月报'};
const reportView={date:SERVICE_CLOCK.slice(0,10),store:'全部'};
const iso=d=>d.toISOString().slice(0,10);
function reportPeriod(kind){
 const d=new Date(reportView.date+'T00:00:00Z'),a=new Date(d),b=new Date(d);
 if(kind==='weekly'){a.setUTCDate(a.getUTCDate()-(a.getUTCDay()+6)%7);b.setTime(a.getTime());b.setUTCDate(a.getUTCDate()+6)}
 if(kind==='monthly'){a.setUTCDate(1);b.setUTCMonth(b.getUTCMonth()+1,0)}
 return {from:iso(a),to:iso(b),end:[iso(b),SERVICE_CLOCK.slice(0,10)].sort()[0]};
}
function reportContent(kind){
 const range=reportPeriod(kind),{from,to,end}=range,store=reportView.store;
 const within=date=>date&&date.slice(0,10)>=from&&date.slice(0,10)<=end;
 const scoped=row=>store===ANY||row.store===store;
 const windowData=ledgerWindow(from,end,store);
 const sources={wecom:sourceCoverage('wecom',store,from,end),pos:sourceCoverage('pos',store,from,end)};
 const {orders,contacts,joined,net}=windowData,online=orders.filter(o=>o.online);
 const periodRefunds=state.refunds.filter(r=>within(r.date)&&state.orders.some(o=>o.id===r.order&&scoped(o)));
 const posts=state.editorial.flatMap(i=>i.posts.filter(post=>recordedByNow(post.date,post.time)&&within(post.date)&&scoped(post)));
 const people=Object.values(state.people).filter(scoped);
 const services=state.services.filter(scoped),touched=new Set();
 for(const p of people)if(p.logs.some(l=>within(l.date)))touched.add(p.id);
 for(const s of services)if(s.history.some(h=>within(h.at)))touched.add(s.person);
 const unique=rows=>new Set(rows).size;
 const publicDocs=state.docs.filter(d=>store===ANY||d.store===store||(d.store===ANY&&!d.reportKey));
 const submissions=Object.values(state.delivery).flat().flatMap(i=>i.submissions.filter(s=>publicDocs.some(d=>d.id===s.doc)).map(s=>({item:i.title,...s})));
 const submit=submissions.filter(s=>within(s.date)),accepted=submissions.filter(s=>within(s.receiptDate)&&s.status==='已验收');
 const blocks=[
  ['顾客与成交',['有效新增　'+coveredValue(unique(contacts.filter(c=>c.valid).map(c=>c.id))+' 人',sources.wecom),'有跟进记录　'+touched.size+' 人','活动参与　'+unique(joined.map(x=>x.personId||x.id))+' 人','线上净成交　'+coveredValue(money(net(online))+'　／　'+online.length+' 笔线上收款',sources.pos),'本期发生退款　'+coveredValue(money(periodRefunds.reduce((n,r)=>n+r.amount,0))+'　／　'+periodRefunds.length+' 笔（按退款日）',sources.pos)]],
  ['服务与履约',['渠道发布　'+posts.length+' 次','服务处理记录　'+services.reduce((n,s)=>n+s.history.filter(h=>within(h.at)).length,0)+' 条','顾客评价　'+people.reduce((n,p)=>n+reviewHistory(p).filter(r=>within(r.at)).length,0)+' 条']]
 ];
 if(kind==='weekly'){
  const work=state.tasks.filter(t=>t.pub&&t.status==='已完成'&&within(t.completedOn)&&(scoped(t)||t.store===ANY));
  const records=[...posts.filter(p=>p.title&&p.shared!==false).map(p=>p.title+' · '+((p.originalDate||p.planned)?'原计划 '+(p.originalDate||p.planned)+'，':'')+(p.originalDate&&p.planned&&p.originalDate!==p.planned?'调整至 '+p.planned+'，':'')+p.date+' 实发 V'+p.v),...work.map(t=>t.title+' · '+t.completedOn+' 完成')];
  if(records.length)blocks.push(['内容与执行记录',records]);
 }
 if(kind!=='daily')blocks.push(['来源与跟进',Object.entries(contacts.filter(c=>c.valid).reduce((a,c)=>{const k=contactChannel(c);(a[k]??=new Set()).add(c.id);return a},{})).map(([k,v])=>k+'　'+v.size+' 位有效新增')]);
 if(kind==='monthly')blocks.push(['当月交付',['已提交 '+submit.length+' 次，取得验收回执 '+accepted.length+' 次',...submit.map(s=>s.item+' · V'+s.version+' · '+s.date),...accepted.map(s=>s.item+' · V'+s.version+' · '+s.receiptDate+' 已验收')]]);
 if(end===SERVICE_CLOCK.slice(0,10)){
  const pending=state.tasks.filter(t=>t.pub&&(store===ANY||t.store===store||t.store===ANY)&&t.status==='待确认'&&!activeTaskReceipt(t));
  blocks.push(['当前需客户协调',pending.map(t=>t.title+' · '+(t.store===ANY?'项目共用':t.store+'店'))]);
  if(!pending.length)blocks.at(-1)[1].push('当前没有待确认事项。');
 }
 const analysis=[];
 if(kind==='weekly')analysis.push(['h','周环比 · 上周同期'],...weeklyAnalysis(range,store));
 if(kind==='monthly')analysis.push(['h','月内走势 · 按日'],...monthTrend(range,store));
 const campaign=campaignAnalysis(windowData,within,scoped,sources);
 analysis.push(['h','重点活动表现'],...(campaign.length?campaign:[['p','本期暂无关联活动记录。']]));
 const coverage=campaign.length||posts.length||periodRefunds.length||orders.length||contacts.length||joined.length||touched.size||submit.length||accepted.length||people.some(p=>reviewHistory(p).some(r=>within(r.at)));
 const key=JSON.stringify([kind,from,store]),record=state.reportDrafts?.[key]||{};
 return {key,title:'私域运营'+reportKinds[kind],scope:store===ANY?'品牌全项目':store+'样例店',from,to,end,sources,coverage:!!coverage||sources.wecom.available||sources.pos.available,blocks,analysis,note:record.note||'',basis:'模拟企微、收银及运营登记。人数按顾客去重；净成交按期内收款订单扣除截至统计日已关联退款。'};
}
function reportLines(r){
 const lines=[['brand','可可主角巧克力博物馆'],['title',r.title],['meta',r.from+(r.to!==r.from?' 至 '+r.to:'')+'　·　'+r.scope],['meta','模拟数据　统计截至 '+r.end]];
 if(r.sources)lines.push(['meta','企微 · '+r.sources.wecom.status+'　／　收银 · '+r.sources.pos.status]);
 if(!r.coverage)lines.push(['h','数据覆盖'],['p','本期暂无可核对的业务记录。']);
 for(const [index,[heading,rows]] of r.blocks.entries()){
  if(r.coverage){lines.push(['h',heading]);for(const row of rows.length?rows:['本期暂无登记'])lines.push(['p',row])}
  if(index===0)lines.push(...r.analysis);
 }
 if(r.note)lines.push(['h','运营说明与后续安排'],['p',r.note]);
 lines.push(['h','统计口径'],['meta',r.basis]);return lines;
}
function previewReport(r){
 return reportLines(r).map(([kind,value])=>{
  if(kind==='table')return '<table class="analysis-table"><thead><tr>'+value.headers.map(h=>'<th>'+e(h)+'</th>').join('')+'</tr></thead><tbody>'+value.rows.map(row=>'<tr>'+row.map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  if(kind==='trend'){
   const table='<table class="analysis-table"><tr><th>日期</th>'+value.series.map(s=>'<th>'+e(s.name)+'</th>').join('')+'</tr>'+value.dates.map((d,i)=>'<tr><td>'+e(d.slice(5))+'</td>'+value.series.map(s=>'<td>'+e(s.values[i]??'缺数')+'</td>').join('')+'</tr>').join('')+'</table>';
   return '<img class="analysis-chart" src="'+analysisFigure(kind,value).toDataURL()+'" alt="月内有效新增与线上净成交逐日柱状图"><details><summary>查看逐日数值</summary>'+table+'</details>';
  }
  return '<div class="report-'+kind+'">'+e(value)+'</div>';
 }).join('');
}
function reportPage(){
 const kind=reportKinds[page]?page:'daily',r=reportContent(kind),record=state.reportDrafts?.[r.key];
 const reviewed=record?.checked===JSON.stringify(reportLines(r));
 const preview=previewReport(r);
 return head('运营'+reportKinds[kind],'运营报告 · 审阅与导出')+
 '<div class="filters"><label>选择日期 <input type="date" id="reportDate" value="'+e(reportView.date)+'" min="2026-12-01" max="'+SERVICE_CLOCK.slice(0,10)+'"></label>'+select('报告范围','reportStore',[ANY,...stores],reportView.store)+'</div>'+
 '<div class="report-layout"><article class="report-paper">'+preview+'</article><section class="panel report-controls"><h2>运营核对</h2><p class="sub">'+(reviewed?'当前内容已核对，可再次导出。':record?.checked?'报告内容已更新，请重新核对。':'核对左侧客户预览，必要时补充本期说明。')+'</p>'+
 '<form id="reportForm"><label class="formlabel">对客说明与后续安排<textarea name="note" maxlength="1200" placeholder="可填写本期重点、需客户协调的事项">'+e(r.note)+'</textarea></label><div class="actions"><button class="btn light" name="draft">保存说明</button><button class="btn" name="export">'+(reviewed?'导出长图 PNG':'核对并导出长图')+'</button><button class="btn light" name="archive">核对并归档版本</button></div></form>'+
 '<div class="divider"></div><div class="actions">'+button('核对经营明细','reportDetail')+button('查看本期实发记录','studioReportPosts')+button('查看活动执行','page','campaigns')+button('工作与确认事项','page','work')+button('成果与月度验收','page','delivery')+'</div></section></div>';
}
async function exportReportImage(r){
 const lines=reportLines(r),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const styles={brand:[28,600,52,'#4a6253'],title:[64,700,100,'#23392d'],meta:[26,400,44,'#576256'],h:[38,650,70,'#365542'],p:[34,400,58,'#2b332d']};
 const draws=[];let y=80;
 for(const [kind,line] of lines){
  if(kind==='table'||kind==='trend'){const figure=analysisFigure(kind,line);draws.push({figure,y});y+=figure.height+28;continue}
  const [px,weight,leading,color]=styles[kind];const font=weight+' '+px+'px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.font=font;if(kind==='h')y+=34;
  for(const para of line.split('\n')){
   let row='';
   for(const char of para){
    if(row&&ctx.measureText(row+char).width>928){draws.push({row,y,font,color});y+=leading;row=''}
    row+=char;
   }
   draws.push({row,y,font,color});y+=leading;
  }
 }
 canvas.width=1080;canvas.height=Math.max(1500,y+65);
 ctx.fillStyle='#fbfaf2';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#40664d';ctx.fillRect(0,0,canvas.width,18);ctx.textBaseline='top';
 for(const d of draws){if(d.figure){ctx.drawImage(d.figure,76,d.y);continue}ctx.font=d.font;ctx.fillStyle=d.color;ctx.fillText(d.row,76,d.y)}
 const blob=await new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error('图片生成失败')),'image/png'));
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.download='可可主角-'+r.scope+'-'+r.title+'-'+r.from+'.png';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
}
function archiveReport(r){
 const lines=reportLines(r);
 let doc=state.docs.find(d=>d.reportKey===r.key);
 if(!doc){
  doc={id:'report-'+crypto.randomUUID(),reportKey:r.key,title:r.scope+' · '+r.title+' · '+r.from,store:reportView.store,owner:'项目运营',category:'结果与交付',draft:null,versions:[]};
  state.docs.push(doc);
 }
 const previous=doc.versions.at(-1);
 if(previous?.snapshot&&JSON.stringify(reportLines(previous.snapshot))===JSON.stringify(lines))return {doc,version:previous};
 const body=lines.flatMap(([type,value])=>{
  if(type==='table')return [value.headers.join('　'),...value.rows.map(row=>row.join('　'))];
  if(type==='trend')return value.dates.map((day,i)=>day+'　'+value.series.map(s=>s.name+' '+(s.values[i]??'缺数')).join('　'));
  return [value];
 }).join('\n');
 const version={v:(previous?.v||0)+1,date:SERVICE_CLOCK.slice(0,10),month:r.from.slice(0,7),receipt:'待反馈',body,snapshot:structuredClone(r)};
 doc.versions.push(version);
 return {doc,version};
}
async function reportSubmit(form,submitter){
 const kind=page,first=reportContent(kind),key=first.key;
 state.reportDrafts??={};const record=state.reportDrafts[key]??={};
 record.note=form.elements.note.value.trim();save();
 if(submitter?.name==='archive'){
  const r=reportContent(kind),{doc,version}=archiveReport(r);
  record.checked=JSON.stringify(reportLines(r));save();render();documentDetail(doc.id,version.v);
  toast('已归档 V'+version.v+'，可在月度验收选择此版本');return;
 }
 if(submitter?.name!=='export'){render();toast('报告说明已保存');return}
 const r=reportContent(kind);
 try{await exportReportImage(r);record.checked=JSON.stringify(reportLines(r));save();render();toast('已核对，客户长图已生成')}
 catch{render();toast('图片生成失败，说明已保存，可重新导出')}
}

document.addEventListener('input',ev=>{
 if(ev.target.form?.id!=='reportForm'||ev.target.name!=='note'||!team())return;
 const r=reportContent(page);
 state.reportDrafts??={};const draft=state.reportDrafts[r.key]??={};
 draft.note=ev.target.value.trim();save();r.note=draft.note;
 const paper=document.querySelector('.report-paper');
 paper.innerHTML=previewReport(r);
 const checked=draft.checked===JSON.stringify(reportLines(r));
 ev.target.form.elements.export.textContent=checked?'导出长图 PNG':'核对并导出长图';
 document.querySelector('.report-controls .sub').textContent=checked?'当前内容已核对，可再次导出。':'说明已保存在本机，请核对当前预览。';
});
