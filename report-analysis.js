'use strict';

// Historical demo entries share the same ledgers used by the analytics and user pages.
function seedReportHistory(data){
 if(data.reportCoverage)return;
 data.reportCoverage=Object.fromEntries(['南京','合肥'].map(store=>[store,{from:'2026-12-07',to:'2026-12-17'}]));
 for(let day=7;day<=10;day++){
  const date='2026-12-'+String(day).padStart(2,'0');
  for(const [index,store] of ['南京','合肥'].entries()){
   for(let i=0;i<day-4+index;i++){
    const id='H-'+day+'-'+index+'-'+i,event=i%2===0?'双旦':'日常';
    data.people??={};
    data.people[id]={id,name:'顾客 '+id,store,source:'门店扫码',joined:date,origin:event,stage:'新加',events:i%2===0?[{name:event,date}]:[],orders:i<2?['O-'+id]:[],todos:[],logs:[]};
    data.contacts.push({id,date,store,event,valid:i!==2,source:'门店扫码'});
    if(i%2===0)data.participants.push({id:'P-'+id,personId:id,date,store,event});
    if(i<2)data.orders.push({id:'O-'+id,date,store,event,online:true,amount:6800+1200*(day-7+i+index)});
   }
  }
 }
}
function offsetDay(day,delta){
 const date=new Date(day+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+delta);return iso(date);
}
function coveredDay(day,store){
 const scopes=store===ANY?stores:[store];
 return scopes.every(s=>{const c=state.reportCoverage[s];return c&&day>=c.from&&day<=c.to});
}
// The initial ledgers are reconciled for both stores. Each Dec 18 demo batch
// covers both stores independently, including stores with no matching sale.
function sourceCoverage(source,store,from,to){
 const scopes=store==='全部'?stores:[store];
 const ranges=scopes.map(name=>state.reportCoverage[name]).filter(Boolean);
 if(ranges.length!==scopes.length)return {status:'待同步',available:false,full:false};
 const start=ranges.map(r=>r.from).sort().at(-1);
 const end=state.batches[source]?SERVICE_CLOCK.slice(0,10):state.reviewLedgerDay||ranges.map(r=>r.to).sort()[0];
 const first=from>start?from:start,last=to<end?to:end;
 if(first>last)return {status:'待同步',available:false,full:false};
 const full=first===from&&last===to;
 return {status:full?'已覆盖':'部分覆盖 '+first+' 至 '+last,available:true,full};
}
function coveredValue(value,coverage){
 if(!coverage.available)return '待同步';
 return String(value)+(coverage.full?'':'（部分覆盖）');
}
function ledgerWindow(from,end,store,refundCutoff=end){
 const selectRows=rows=>rows.filter(r=>(store===ANY||r.store===store)&&r.date>=from&&r.date<=end);
 const contacts=selectRows(state.contacts),joined=selectRows(state.participants),orders=selectRows(state.orders);
 const refundFor=id=>state.refunds.filter(r=>r.order===id&&r.date<=refundCutoff).reduce((n,r)=>n+r.amount,0);
 const net=rows=>rows.reduce((n,r)=>n+r.amount-refundFor(r.id),0);
 return {contacts,joined,orders,net};
}
function metricTotals(w){
 return [new Set(w.contacts.filter(c=>c.valid).map(c=>c.id)).size,new Set(w.joined.map(p=>p.personId||p.id)).size,w.orders.filter(o=>o.online).length,w.net(w.orders.filter(o=>o.online))];
}
const dateSpan=(a,b)=>a.slice(5).replace('-','/')+'–'+b.slice(5).replace('-','/');
function weeklyAnalysis(range,store){
 const end=range.end===SERVICE_CLOCK.slice(0,10)?offsetDay(range.end,-1):range.end;
 const priorFrom=offsetDay(range.from,-7),priorEnd=offsetDay(end,-7);
 if(end<range.from)return [['p','本周尚无完整统计日。']];
 const current=metricTotals(ledgerWindow(range.from,end,store)),previous=metricTotals(ledgerWindow(priorFrom,priorEnd,store));
 const full=(a,b)=>{for(let d=a;d<=b;d=offsetDay(d,1))if(!coveredDay(d,store))return false;return true};
 const currentOK=full(range.from,end),previousOK=full(priorFrom,priorEnd);
 const result=[['meta','本期 '+dateSpan(range.from,end)+'　对比上周 '+dateSpan(priorFrom,priorEnd)+'，按相同星期和完整统计日比较。']];
 const rows=['有效新增','活动参与','线上订单','线上净成交'].map((label,i)=>{
  const format=v=>i===3?money(v):String(v)+[' 人',' 人',' 笔'][i],a=current[i],b=previous[i];
  const change=!currentOK||!previousOK?'缺少同期数据':b<=0?(b===0&&a===0?'均为零':'基数≤0'):(a===b?'持平':(a>b?'+':'')+((a-b)/b*100).toFixed(1)+'%');
  return [label,currentOK?format(a):'覆盖不足',previousOK?format(b):'覆盖不足',change];
 });
 result.push(['table',{headers:['指标','本期','上周同期','环比'],rows}]);
 if(currentOK&&previousOK){
  const delta=current[3]-previous[3];
  result.push(['p','线上净成交'+(delta===0?'与上周同期持平。':'较上周同期'+(delta>0?'增加 ':'减少 ')+money(Math.abs(delta))+'。')]);
 }
 return result;
}
function monthTrend(range,store){
 const dates=[],newUsers=[],amounts=[];
 for(let day=range.from;day<=range.end;day=offsetDay(day,1)){
  dates.push(day);
  const w=ledgerWindow(day,day,store,range.end),total=metricTotals(w);
  newUsers.push(sourceCoverage('wecom',store,day,day).available?total[0]:null);
  amounts.push(sourceCoverage('pos',store,day,day).available?total[3]:null);
 }
 const lines=[['meta','按日展示；空缺表示该来源暂无覆盖。月内订单按本报告截止日核减退款。'],
  ['trend',{dates,series:[{name:'有效新增 · 人',values:newUsers},{name:'线上净成交 · 元',values:amounts.map(v=>v===null?null:v/100)}]}]];
 const lastComplete=dates.findLastIndex(day=>coveredDay(day,store));
 if(lastComplete>=5&&dates.slice(lastComplete-5,lastComplete+1).every(day=>coveredDay(day,store))){
  const average=(values,start)=>values.slice(start,start+3).reduce((sum,v)=>sum+v,0)/3;
  const before=lastComplete-5,after=lastComplete-2;
  const movement=(a,b)=>a===b?'持平于 '+a:'从 '+a+' 变为 '+b;
  const users=idx=>average(newUsers,idx).toFixed(1)+' 人';
  const sales=idx=>money(Math.round(average(amounts,idx)));
  lines.push(['p',dateSpan(dates[before],dates[before+2])+' → '+dateSpan(dates[after],dates[lastComplete])+'：日均有效新增'+movement(users(before),users(after))+'，日均线上净成交'+movement(sales(before),sales(after))+'。']);
 }
 const complete=amounts.map((v,i)=>coveredDay(dates[i],store)?v:null).filter(v=>v!==null);
 if(complete.length){
  const peak=Math.max(...complete),days=dates.filter((d,i)=>coveredDay(d,store)&&amounts[i]===peak);
  lines.push(['p','已覆盖完整日中，'+days.slice(0,3).map(d=>d.slice(5).replace('-','/')).join('、')+(days.length>3?'等 '+days.length+' 天':'')+' 的线上净成交最高，为 '+money(peak)+'。']);
 }
 return lines;
}
function campaignAnalysis(w,within,scoped,coverage){
 const rows=[];
 for(const name of EVENT_NAMES){
  const contacts=w.contacts.filter(c=>c.event===name),joined=w.joined.filter(p=>p.event===name),orders=w.orders.filter(o=>o.event===name);
  const signals=state.signals.filter(s=>s.event===name&&within(s.date)&&scoped(s));
  const content=state.editorial.filter(i=>i.events.includes(name)&&scoped(i));
  const scheduled=content.filter(i=>within(i.date)).length;
  const posts=state.editorial.flatMap(i=>i.posts.filter(p=>recordedByNow(p.date,p.time)&&p.events.includes(name)&&scoped(p)&&within(p.date)));
  const service=state.services.some(s=>s.event===name&&scoped(s)&&s.history.some(h=>within(h.at)));
  if(!contacts.length&&!joined.length&&!orders.length&&!signals.length&&!posts.length&&!scheduled&&!service)continue;
  rows.push(['p',state.events[name].title]);
  if(!orders.length&&!contacts.length&&!joined.length&&!signals.length){
   rows.push(['meta','本期排期 '+scheduled+' 项，登记渠道发布 '+posts.length+' 次；暂无新增、参与或交易的关联记录。']);continue;
  }
  rows.push(['table',{headers:['来源有效新增','登记参与','归因订单','归因净成交'],rows:[[coveredValue(new Set(contacts.filter(c=>c.valid).map(c=>c.id)).size+' 人',coverage.wecom),new Set(joined.map(p=>p.personId||p.id)).size+' 人',coveredValue(orders.length+' 笔',coverage.pos),coveredValue(money(w.net(orders)),coverage.pos)]]}]);
  rows.push(['meta','内容排期 '+scheduled+' 项，登记渠道发布 '+posts.length+' 次，回店核销 '+signals.filter(s=>s.kind==='回店核销').length+' 条，分享带新证据 '+signals.filter(s=>s.kind==='公开分享带新').length+' 条。']);
 }
 return rows;
}
function analysisFigure(type,data){
 const c=document.createElement('canvas');c.width=928;c.height=type==='table'?76*(data.rows.length+1):486;
 const g=c.getContext('2d');
 const text=(value,x,y,size=29,color='#34463b')=>{g.font=size+'px "PingFang SC",sans-serif';g.fillStyle=color;g.fillText(value,x,y)};
 g.fillStyle='#f2f3e8';g.fillRect(0,0,c.width,c.height);
 if(type==='table'){
  [data.headers,...data.rows].forEach((r,i)=>{
   if(i%2===1){g.fillStyle='#fffdf4';g.fillRect(0,i*76,c.width,76)}
   r.forEach((s,j)=>text(s,14+232*j,i*76+50,i?33:28));
  });
 }else{
  data.series.forEach((s,n)=>{
   const y=18+n*239,valid=s.values.filter(v=>v!==null),max=Math.max(0,...valid),min=Math.min(0,...valid);
   const pos=v=>y+165-(v-min)/(max-min||1)*110;
   const left=84,step=(c.width-left-14)/s.values.length;
   text(s.name,left,y+32,31);text(String(Math.round(max*100)/100),6,y+65,24);
   g.strokeStyle='#a9b5a6';g.beginPath();g.moveTo(left,pos(0));g.lineTo(c.width-10,pos(0));g.stroke();
   if(min<0)text(String(min),5,y+170,22);
   s.values.forEach((v,i)=>{
    const x=left+step*i,mid=x+step*.5;
    if(v===null){text('·',mid-3,y+154,24,'#7d887a')}
    else{g.fillStyle=n?'#936444':'#50755c';g.fillRect(x+step*.18,Math.min(pos(v),pos(0)),step*.64,Math.max(2,Math.abs(pos(v)-pos(0))))}
    if(i===0||i===s.values.length-1||(i+1)%5===0&&i<s.values.length-2)text(data.dates[i].slice(8)+'日',mid-17,y+202,23);
   });
  });
 }
 return c;
}
