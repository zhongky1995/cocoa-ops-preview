'use strict';
const AREAS=[
 {name:'私域运营',icon:'user',tabs:['users','campaigns','content','labels']},
 {name:'运营日历',icon:'cal',tabs:['calendar']},
 {name:'经营数据',icon:'chart',tabs:['data','sync']},
 {name:'运营报告',icon:'file',tabs:['daily','weekly','monthly']},
 {name:'资产中心',icon:'file',tabs:['assets','userAssets','systems']}
];
const ACTIONS=['新加待接待','等顾客回复','咨询未成交','履约待跟','签收待回访','复购机会','售后待处理','待核款'];
const STORE_STAGE={friend:0,reply:1,order:2,payment:7,prepare:3,dispatch:3,receive:3,followup:4,repeat:5};
const ANY='全部';
const freshFilter=()=>({event:ANY,store:ANY,source:ANY,stage:ANY,action:ANY,period:'今日待跟进',month:ANY,search:'',cohort:'全部关联',ids:[],excludedIds:[]});
let peopleFilter=freshFilter(), editingUser='', catalogFilter=ANY,contentFilter=ANY;
function indexPeople(data){
 data.people??={};
 for(const c of data.contacts){
  const key=c.personId||c.id;
  if(!data.people[key])data.people[key]={id:key,name:'顾客 '+c.id,store:c.store,source:contactChannel(c),joined:c.date,origin:c.event,
   stage:'新加',events:[],todos:[{id:'welcome',kind:ACTIONS[0],due:c.date+'T18:00',note:'确认需求并完成首次接待'}],logs:[]};
 }
 for(const s of data.services){
  const prior=data.services.find(r=>r.id===s.previous);
  s.person??=prior?.person||'SUSER-'+s.id;
  data.people[s.person]??={id:s.person,name:s.customer,store:s.store,source:s.source,joined:s.created,origin:s.event,stage:'咨询',events:[],todos:[],logs:[]};
 }
}
function seedReviewDay(data){
 const date='2026-12-18';
 if(data.reviewLedgerDay===date)return;
 // Stable IDs let returning reviewers keep their edits, tags and previously imported batches.
 const customers=[
  ['NJ01','可可豆','南京','门店扫码','双旦',true,'比较两款礼盒后，选了城市分享礼。'],
  ['NJ02','栗子','南京','公域内容入口','双旦',true,'咨询周末到店可选的礼盒。'],
  ['NJ03','小南','南京','门店扫码','双旦',true,'现场选购巧克力，已核销自提。'],
  ['NJ04','阿棠','南京','企微日常接待','日常',true,'想了解黑巧的可可含量。'],
  ['HF01','榛果','合肥','门店扫码','双旦',true,'买了两盒分享装，约下午取货。'],
  ['HF02','小满','合肥','企微日常接待','日常',true,'线上下单后调整规格，已退差价。'],
  ['HF03','小禾','合肥','公域内容入口','双旦',true,'看过活动礼单，希望收到到店提醒。'],
  ['HF04','松露','合肥','门店扫码','日常',false,'已记录入口，等待好友验证。']
 ];
 const sales={
  NJ01:{amount:12800,online:true,stage:'prepare',next:'核对礼盒包装后安排寄送。'},
  NJ03:{amount:6800,online:false,stage:'followup',next:'回访自提体验和口味。'},
  HF01:{amount:19800,online:true,stage:'receive',next:'下午核对提货凭证。'},
  HF02:{amount:8800,online:true,stage:'prepare',next:'按调整后的规格备货。'}
 };
 for(const [key,name,store,source,event,valid,note] of customers){
  const id='DEMO-'+key, sale=sales[key],order='SALE-'+key, participates=event==='双旦';
  data.contacts.push({id,store,date,source,event,valid});
  if(participates)data.participants.push({id:'JOIN-'+key,personId:id,store,date,event});
  const person={id,name,store,source,origin:event,joined:date,stage:valid?'咨询':'新加',
   events:participates?[{date,name:event}]:[],orders:sale?[order]:[],
   todos:sale?[]:[{id:'next',kind:valid?'等顾客回复':'新加待接待',due:date+'T15:00',note}],
   logs:[{date:date+' 10:00',note,event}]};
  data.people[id]=person;
  if(!sale)continue;
  data.orders.push({id:order,date,store,event,online:sale.online,amount:sale.amount});
  const pickup=['HF01','NJ03'].includes(key);
  data.services.push({id:'DEMO-S-'+key,person:id,customer:name,store,source,event,created:date,
   stage:sale.stage,owner:SERVICE_STAGES.find(step=>step.id===sale.stage).owner,next:sale.next,due:date+'T15:00',
   orderRef:order,goods:'城市分享礼',fulfillment:pickup?'门店自提':'快递寄送',tracking:pickup?'演示自提凭证 '+key:'',
   issue:null,history:[{at:date+'T10:00',label:'收款已核对',note,actor:'门店运营'}]});
  if(key==='NJ03')person.reviews=[{at:date+' 11:30',note:'自提很方便，礼盒适合分给朋友。',order,source:'门店回访（模拟）'}];
 }
 data.refunds.push({id:'REFUND-HF02',order:'SALE-HF02',amount:1800,date});
 data.reviewLedgerDay=date;
}
function upgradeWorkspace(data){
 seedReportHistory(data);
 initializeAssets(data);
 indexPeople(data);
 if(!data.editorial){
  data.editorial=[
   {id:'schedule-gift',doc:'gift',events:['双旦'],channel:'企微私聊',date:'2026-12-18',audience:'咨询未成交',posts:[]},
   {id:'schedule-talk',doc:'talk',events:['双旦','春节'],channel:'企微私聊',date:'2026-12-18',audience:'签收待回访',posts:[]}
  ];
  data.docs.push({id:'talk',title:'签收回访话术',owner:'私域运营',store:'全部',draft:null,versions:[{v:1,month:'2026-12',date:'2026-12-17',receipt:'待反馈',body:'先确认礼盒是否完好、是否按时收到，再询问口味体验。遇到破损，先记录问题与顾客期待的处理方式，约定回复时间。顾客主动表达补买意愿时再发送礼单。'}]});
  for(const row of data.participants){
   const p=data.people[row.id.replace(/^P/,'C')];
   if(p){p.events.push({name:row.event,date:row.date});row.personId=p.id;}
  }
  const sampleItem=data.delivery['2026-12'].find(item=>item.suggested==='sop');
  const sop=data.docs.find(doc=>doc.id==='sop')?.versions.find(v=>v.v===1);
  if(sampleItem&&!sampleItem.submissions.length&&sop?.receipt==='已确认（模拟回执）'){
   sampleItem.submissions.push({doc:'sop',version:1,reviewer:'品牌方样例负责人',date:sop.date,status:'已验收',receipt:'演示回执 · 已核对门店扫码与企微承接说明 V1。',receiptDate:'2026-12-17'});
  }
  const example=data.people.C7;
  if(example){
   example.name='顾客 C7';example.stage='咨询';example.orders=['D1007','D1011'];
   example.todos=[{id:'case',kind:'售后待处理',due:'2026-12-18T10:30',note:'上一单礼盒外包装破损，约定上午回复处理进展。'},
    {id:'parcel',kind:'履约待跟',due:'2026-12-18T16:30',note:'补货单在途，下午核对派送进展。'}];
  }
  for(const [id,kind,time,note] of [['C2',4,'11:00','已签收，回访口味和包装体验。'],['C5',2,'14:00','顾客咨询礼盒寄送范围，等品牌方确认。'],['C10',1,'16:00','已发礼单，顾客约下午再选。']]){
   const p=data.people[id];if(!p)continue;
   p.stage='咨询';p.todos=[{id:'initial',kind:ACTIONS[kind],due:'2026-12-18T'+time,note}];
  }
  data.people.C2 && (data.people.C2.orders=['D1006']);
 }
 initializeCustomerTools(data);initializeTagGroups(data);initializeProjectLinks(data);initializeCalendar(data);initializeStudio(data);
 seedReviewDay(data);
 indexOrderClaims(data);
 return data;
}
function casesOf(p){return state.services.filter(s=>s.person===p.id)}
function personTodos(p){
 const cases=casesOf(p).filter(s=>s.issue||s.stage!=='finished').map(s=>({id:s.id,kind:s.issue?'售后待处理':ACTIONS[STORE_STAGE[s.stage]],due:s.due,note:s.next,service:true}));
 return [...p.todos,...cases].sort((a,b)=>Number(b.kind==='售后待处理')-Number(a.kind==='售后待处理')||(a.due||'z').localeCompare(b.due||'z'));
}
let orderClaims=new Map();
function indexOrderClaims(data){
 orderClaims=new Map();
 function add(ref,person){
  if(!ref||!person)return;
  if(!orderClaims.has(ref))orderClaims.set(ref,new Set());
  orderClaims.get(ref).add(person);
 }
 for(const p of Object.values(data.people))for(const ref of p.orders||[])add(ref,p.id);
 for(const service of data.services)add(service.orderRef,service.person);
}
function reliableRef(ref,person){
 const owners=orderClaims.get(ref);
 return owners?.size===1&&owners.has(person);
}
function personOrders(p){
 return state.orders.filter(o=>reliableRef(o.id,p.id));
}
function personStage(p){
 const count=personOrders(p).filter(o=>o.amount>state.refunds.filter(r=>r.order===o.id).reduce((n,r)=>n+r.amount,0)).length;
 return count>=2?'复购':count===1?'已购':p.stage;
}
function inCampaign(p,name){return p.origin===name||p.events.some(x=>x.name===name)||p.logs.some(l=>l.event===name)||casesOf(p).some(s=>s.event===name)}
function matchingPeople(f){
 const matchesSegment=segmentMatcher(f);
 return Object.values(state.people).filter(p=>{
  const todos=personTodos(p);
  const match=todo=>(f.action===ANY||todo.kind===f.action)&&todoInPeriod(todo,f.period);
  return matchesSegment(p)&&
   (f.store===ANY||p.store===f.store)&&(f.source===ANY||p.source===f.source)&&(f.stage===ANY||personStage(p)===f.stage)&&
   (!f.joinRange||inDashboardRange(p.joined,f.joinRange))&&(f.month===ANY||p.joined.startsWith(f.month))&&(f.event===ANY||(f.cohort==='参与登记'?p.events.some(x=>x.name===f.event):f.cohort==='首次来源'?p.origin===f.event:inCampaign(p,f.event)))&&
   ((f.action===ANY&&f.period===ANY)||todos.some(match))&&
   (!f.search||[p.name,p.id,...personOrders(p).map(o=>o.id)].join(' ').toLowerCase().includes(f.search.toLowerCase()));
 }).sort((a,b)=>(personTodos(a)[0]?.due||'z').localeCompare(personTodos(b)[0]?.due||'z'));
}
function usersPage(){
 const f=peopleFilter,rows=matchingPeople(f);
 return head('用户列表','私域运营 · 顾客跟进')+cohortSummary(f)+calendarTodayStrip()+focusStrip()+
 '<div class="sectiontitle"><h2>筛选用户</h2>'+button('登记用户','personNew','','btn')+'</div>'+
 segmentBar('users')+'<div class="filters">'+
 '<form id="personSearch"><input aria-label="查找用户" name="query" placeholder="顾客或订单编号" value="'+e(f.search)+'"> <button class="btn light">查找</button></form></div>'+
 panel('筛选结果 · '+rows.length+' 位',rows.map(customerRow).join('')||empty('当前筛选没有用户'),button('清除筛选','allPeople','','textbtn'));
}
function focusStrip(){
 const name='双旦';
 const scheduled=state.editorial.filter(i=>i.events.includes(name)&&scheduleStatus(i)!=='已发布').sort((a,b)=>a.date.localeCompare(b.date))[0];
 const pending=Object.values(state.people).filter(p=>inCampaign(p,name)&&personTodos(p).some(t=>t.kind==='签收待回访')).length;
 return '<div class="focus-strip"><div><small>重点活动 · '+e(state.events[name].stage)+'</small><strong>'+e(state.events[name].title)+'</strong><small>'+e(scheduled?'下一项内容 · '+scheduled.date+' '+docFor(scheduled).title:'当前排期均已登记发布')+'</small></div>'+
 '<div class="actions">'+button('活动执行','opsEvent',name,'btn light')+button('待回访 '+pending+' 位','audience',name+'|签收待回访','btn light')+'</div></div>';
}
function audience(event,action=ANY,opts={}){
 peopleFilter={...freshFilter(),period:ANY,event,action,...opts};go('users');
}
function personDetail(id){
 id=state.personAliases?.[id]||id;
 const p=state.people[id];if(!team()||!p)return;
 editingUser=id;
 const list=personTodos(p),docs=state.editorial.filter(item=>item.events.some(ev=>inCampaign(p,ev)));
 dialog(p.name,'<div class="inline">'+tag(personStage(p))+'<span class="meta">'+e(p.store+'样例店 · '+p.source+' · 初始来源 '+p.origin)+'</span></div>'+
 profileFacts(p)+identityPanel(p)+benefitPanel(p)+assetTasks('user:'+p.id)+'<h3>当前待办</h3>'+(list.map(t=>entry(t.kind,easyDue(t)+' · '+t.note,tag(t.service?'服务记录':'跟进'),'personAction',p.id+'|'+t.id)).join('')||empty('暂无未结待办'))+
 button('登记本次跟进','personEdit',id,'btn')+button('登记活动参与','joinCampaign',id)+
 '<h3>活动与执行资料</h3><div class="actions">'+EVENT_NAMES.filter(name=>inCampaign(p,name)).map(name=>button(e(state.events[name].title),'opsEvent',name)).join('')+
 button('查看接待 SOP','readMaterial','sop')+docs.map(i=>button(e(docFor(i).title),'readMaterial',i.doc)).join('')+'</div>'+
 '<h3>沟通与订单记录</h3>'+p.logs.slice().reverse().map(l=>'<div class="note">'+e(l.date)+' · '+e(l.note)+(l.event?' · '+e(l.event):'')+
  (l.doc?button('查看 '+e(l.version),'version',l.doc+'|'+l.v,'textbtn'):(l.version?' · 使用 '+e(l.version):''))+'</div>').join('')+
 (personOrders(p).map(o=>entry('订单 '+o.id,o.date+' · '+o.event,money(o.amount),'order',o.id)).join('')||'<p class="sub">暂无可靠关联的收款记录</p>')+
 casesOf(p).map(c=>entry(c.id,c.next,serviceTag(c),'serviceDetail',c.id)).join(''),true);
}
function easyDue(t){return t.due?serviceDate(t.due):'未约时间'}
function followForm(id,todoId=''){
 const p=state.people[id];if(!team()||!p)return;
 const todoOptions=[['','保留现有待办'],...p.todos.map(t=>[t.id,t.kind+' · '+t.note])];
 dialog('登记本次跟进 · '+p.name,formMarkup('personFollow',id,
 field('本次已处理待办','done',todoId,{choices:todoOptions})+
 field('顾客回复或处理结果','note','',{required:true,multiline:true})+
 field('本次关联活动','event',peopleFilter.event!==ANY?peopleFilter.event:'日常',{choices:['日常',...EVENT_NAMES]})+
 field('本次使用资料','used','',{choices:[['','未使用'],...state.docs.filter(d=>d.versions.length&&(d.id==='sop'||state.editorial.some(i=>i.doc===d.id))).map(d=>[d.id,d.title+' · V'+d.versions.at(-1).v])]})+
 field('下一项待办','nextKind','',{choices:[['','本次无需另约'],...ACTIONS]})+
 '<label class="formlabel">下次联系时间<input type="datetime-local" name="due"></label>'+
 field('下一步安排','next','') ,'保存跟进'));
}
function personNew(){
 dialog('登记用户',formMarkup('personCreate','',field('用户备注名','name','',{required:true})+field('门店','store','南京',{choices:stores})+
 field('来源','source','门店扫码',{choices:['门店扫码','公域内容入口','顾客转介绍','企微日常接待']})+
 field('首次来源活动','event','日常',{choices:['日常',...EVENT_NAMES]})+field('首次需求','note','',{required:true}),'登记用户'));
}
function docFor(item){return state.docs.find(d=>d.id===item.doc)}
function readMaterial(id){
 const doc=visibleDocs().find(d=>d.id===id);
 if(!doc)return;
 documentDetail(id);
 if(editingUser&&team())$('#sheetBody').insertAdjacentHTML('beforeend','<div class="divider"></div>'+button('返回顾客跟进','person',editingUser));
}
function campaignPage(){
 return head('活动执行','私域运营 · 专项活动')+panel('活动目录',EVENT_NAMES.map(name=>{
  const count=state.editorial.filter(i=>i.events.includes(name)&&scheduleStatus(i)!=='已发布').length;
  return entry(state.events[name].title,activityDates(state.events[name])+' · '+count+' 项内容待发布',tag(state.events[name].stage),'opsEvent',name);
 }).join(''));
}
function opsEvent(name){
 if(!team()||!state.events[name])return;
 const a=state.events[name],items=state.editorial.filter(i=>i.events.includes(name));
 const people=Object.values(state.people).filter(p=>inCampaign(p,name));
 const follow=people.filter(p=>personTodos(p).some(t=>t.kind==='签收待回访'));
 dialog(a.title+' · 运营执行','<div class="meta">'+e(activityDates(a))+' '+tag(a.stage)+'</div><dl class="details">'+info('当期货盘',a.goods)+info('当前规则',a.rule)+info('执行记录',a.review||'待记录当场执行结果')+'</dl>'+
 '<h3>用户跟进</h3><div class="actions">'+button('关联用户 '+people.length+' 位','audience',name)+button('待回访 '+follow.length+' 位','audience',name+'|签收待回访')+
 button('已登记参与用户','participants',name)+'</div><h3>活动内容排期</h3>'+
 (items.map(scheduleRow).join('')||empty('尚无排期内容'))+'<div class="actions">'+button('新建活动内容','studioNew',name)+button('查看活动物料','studioAssets',name)+button('引用已有内容排期','newSchedule',name)+button('执行 SOP','doc','sop')+
 button('查看经营结果','eventStats',name)+button('活动复盘文档','doc',name==='双旦'?'dec-review':'spring-review')+button('查看活动上线条件','event',name)+button('查看活动日历','calEventOpen',name)+'</div>',true);
}
function scheduleStatus(i){
 const v=plannedVersion(i);
 if(!v)return '编制中';
 if(i.posts.some(post=>recordedByNow(post.date,post.time)&&(post.plannedVersion||post.v)===v.v&&samePlan(i,post)))return '已发布';
 if(!scheduleReady(i))return '前置待确认';
 if(i.studio)return i.dispatch?'待成员执行':'已排期';
 return i.posts.length?'本次待发布':'可发布';
}
function scheduleRow(i){
 return entry(plannedVersion(i)?.contentTitle||docFor(i).title,(i.date||'待排期')+' · '+i.channel+' · '+i.audience,tag(scheduleStatus(i)),'schedule',i.id);
}
function scheduleDetail(id){
 const i=state.editorial.find(item=>item.id===id);if(!i||!calendarItemVisible(i))return;
 const d=docFor(i),v=plannedVersion(i),dep=visibleTasks().find(t=>t.id===i.requires);
 const sop=visibleDocs().find(doc=>doc.id===i.sop&&doc.versions.length);
 const facts='<dl class="details">'+info('计划日期',[i.date||'待排期',i.time].filter(Boolean).join(' '))+info('负责人与门店',i.owner+' · '+i.store)+
 info('渠道与人群',i.channel+' · '+i.audience)+info('计划使用版本',v?'V'+v.v:'待发布')+'</dl>';
 const links=(dep?entry(dep.title,'发布前置条件',tag(taskDisplayStatus(dep)),'task',dep.id):'')+
 (sop?button('执行 SOP · '+e(sop.title),'doc',sop.id):'')+i.events.filter(ev=>role!==STORE||state.events[ev].stores.includes('南京')).map(ev=>button(e(ev)+'活动',team()?'opsEvent':'event',ev)).join('');
 const actions=team()?'<div class="actions">'+(i.dispatch?button('查看任务名单 · '+i.dispatch.targets.length+' 位','studioRecipients',id):button('查看适用用户 · '+matchingPeople(schedulePeople(i)).length+' 位','calAudience',id))+
 (i.studio?studioScheduleActions(i):button('打开内容编排','studioOpen',d.id)+button('维护原资料版本','editdoc',d.id)+button('调整排期','editSchedule',id)+(v&&scheduleReady(i)?button('登记渠道发布','postContent',id,'btn'):''))+'</div>':'';
 const history=(i.moves||[]).map(move=>'<p class="sub">'+e(move.at+' 调整 · '+(move.from||'待排期')+' → '+(move.to||'待排期'))+'</p>').join('');
 const posts=i.posts.flatMap((post,index)=>{
  if(!recordedByNow(post.date,post.time))return team()?[entry('V'+post.v+' · '+post.date,'实发时间待核实',tag('更正时间'),'fixPostTime',id+'|'+index)]:[];
  return visiblePost(i,post)?[entry('V'+post.v+' · '+[post.date,post.time].filter(Boolean).join(' '),post.channel+(team()?' · '+post.proof:''),'','calPost',id+'|'+index)]:[];
 }).reverse();
 dialog((v?.contentTitle||d.title)+' · 内容执行',tag(scheduleStatus(i))+facts+(i.dispatch&&team()?'<p class="meta">任务创建时锁定 '+i.dispatch.targets.length+' 位模拟用户</p>':'')+links+(v?.blocks?studioPreview(v.blocks,v.channel,i.owner):v||team()?'<article class="docbody">'+e(v?.body||d.draft)+'</article>':'')+actions+(team()&&history?'<details><summary>排期调整记录</summary>'+history+'</details>':'')+
 '<h3>实际发布记录</h3>'+(posts.join('')||empty('尚未登记渠道发布')),true);
}
function scheduleForm(id,event,date=calendarToday){
 const i=state.editorial.find(row=>row.id===id);
 if(i?.studio){scheduleDetail(id);return}
 const versions=i?docFor(i).versions.filter(v=>!v.blocks):[];
 const sops=state.docs.filter(d=>d.versions.length&&categoryOf(d)==='SOP 与口径');
 dialog(i?'调整内容排期':'新建内容排期',formMarkup('scheduleForm',id||'',
 (i?'':field('内容来源','sourceDoc','',{choices:[['','新建内容'],...state.docs.filter(d=>!d.reportKey&&!d.variants).map(d=>[d.id,d.title])]})+
 '<div data-new-content>'+field('内容名称','title','',{required:true})+field('草稿正文','body','',{required:true,multiline:true})+'</div>')+
 field('负责人','owner',i?.owner||'私域运营',{required:true})+field('适用门店','store',i?.store||(page==='calendar'?calendarState.store:ANY),{choices:[ANY,...stores]})+
 field('渠道','channel',i?.channel||'企微私聊',{choices:['企微私聊','朋友圈','门店','短视频']})+
 calendarInput('计划日期','date','date',i?i.date:date)+calendarInput('计划时间','time','time',i?.time)+
 field('适用人群','audience',i?.audience||ACTIONS[2],{choices:[ANY,...ACTIONS]})+'<details><summary>按标签限定人群</summary>'+filterChoices(i||{})+'</details>'+
 field('计划使用版本','version',String(i?.version||''),{choices:[['','跟随当前采用版'],...versions.map(v=>[String(v.v),'V'+v.v])]})+
 field('发布前置事项','requires',i?.requires||'',{choices:[['','无'],...state.tasks.map(t=>[t.id,t.title])]})+
 field('执行 SOP','sop',i?.sop||'',{choices:[['','未指定'],...sops.map(d=>[d.id,d.title])]})+
 '<fieldset><legend>关联活动</legend>'+EVENT_NAMES.map(ev=>'<label class="check"><input type="checkbox" name="events" value="'+ev+'" '+((i?i.events.includes(ev):ev===event)?'checked':'')+'>'+ev+'</label>').join('')+'</fieldset>'+
 '<label class="check"><input type="checkbox" name="shared" '+(i?.shared?'checked':'')+'>向品牌和适用门店展示排期（正文仅显示已发布版本）</label>','保存排期'));
}
function postForm(id){
 if(state.editorial.find(row=>row.id===id)?.studio){scheduleDetail(id);return}
 const i=state.editorial.find(r=>r.id===id),d=docFor(i);
 dialog('登记实际发布',formMarkup('postForm',id,field('实际使用版本','v',String(plannedVersion(i).v),{choices:d.versions.filter(v=>!v.blocks).map(v=>[String(v.v),'V'+v.v])})+
 calendarInput('发布日期','date','date',calendarToday)+calendarInput('实发时间','time','time',SERVICE_CLOCK.slice(11,16))+field('发布凭证或记录摘要','proof','',{required:true}),'保存发布记录'));
}
function categoryOf(d){
 if(d.category)return d.category;
 if(state.editorial.some(i=>i.doc===d.id))return '运营内容';
 return d.category||(['sop','store','metrics'].includes(d.id)?'SOP 与口径':'结果与交付');
}
function libraryPanel(){
 const rows=visibleDocs().filter(d=>catalogFilter===ANY||categoryOf(d)===catalogFilter);
 return panel('项目资料目录','<div class="filters">'+select('资料类别','catalog',[ANY,'SOP 与口径','运营内容','结果与交付'],catalogFilter)+'</div>'+
 rows.map(d=>entry(d.title,categoryOf(d)+' · '+d.owner,tag(d.versions.length?'V'+d.versions.at(-1).v:'内部草稿'),'doc',d.id)).join(''),
 team()?button('新建文档成果','newDocument','','btn'):'');
}
function customerAnalytics(settings){
 const f={...freshFilter(),period:ANY,joinRange:settings,event:settings.event,cohort:'首次来源',store:role===STORE?'南京':settings.store};
 const all=matchingPeople(f);
 return panel('新增用户的当前阶段','<p class="sub">按首次建档日期统计，含手工和服务建档。上方“有效新增”仅统计企微已核实的有效联系。</p><div class="summary">'+
 ['新加','咨询','已购','复购'].map(stage=>{
 const count=all.filter(p=>personStage(p)===stage).length;
 return '<div><small>'+stage+'</small><b>'+count+' 位</b>'+(team()?button('查看用户','dataPeople',stage,'textbtn'):'')+'</div>';
 }).join('')+'</div>'+button('查看指标口径','doc','metrics','textbtn'));
}
function primaryNav(){
 if(!team())return navbuttons();
 return AREAS.map(area=>button(ic(area.icon)+area.name,'page',area.tabs[0],'navitem '+(area.tabs.includes(page)?'active':''))).join('');
}
function sectionNav(){
 if(!team())return '';
 const area=AREAS.find(a=>a.tabs.includes(page));
 if(!area||area.tabs.length===1)return '';
 return '<nav class="area-tabs" aria-label="'+area.name+'">'+area.tabs.map(key=>button(e(pages[key][0]),'page',key,'area-tab '+(key===page?'selected':''))).join('')+'</nav>';
}
function workspaceAction(action,value){
 if(!team())return false;
 const [id,kind]=value.split('|');
 switch(action){
 case 'period':peopleFilter.period=value;render();break;
 case 'allPeople':peopleFilter={...freshFilter(),period:ANY};render();break;
 case 'person':personDetail(value);break;
 case 'personAction':{
  const todo=personTodos(state.people[id]).find(t=>t.id===kind);
  if(todo?.service)serviceDetail(todo.id);else followForm(id,kind);
  break;
 }
 case 'joinCampaign':{
  const p=state.people[value];
  const options=EVENT_NAMES.filter(name=>!p.events.some(x=>x.name===name));
  dialog('登记活动参与 · '+p.name,options.length?formMarkup('joinForm',p.id,
   field('实际参加活动','event',options[0],{choices:options})+field('登记日期','date','2026-12-18',{required:true})+
   field('参与凭证或核对依据','proof','',{required:true}),'保存参与记录'):empty('已登记参加全部现有活动。'));
  break;
 }
 case 'personEdit':followForm(value);break;
 case 'personNew':personNew();break;
 case 'readMaterial':readMaterial(value);break;
 case 'opsEvent':opsEvent(value);break;
 case 'audience':audience(id,kind||ANY);break;
 case 'participants':audience(value,ANY,{cohort:'参与登记'});break;
 case 'newSchedule':scheduleForm('',value);break;
 case 'editSchedule':scheduleForm(value);break;
 case 'schedule':scheduleDetail(value);break;
 case 'fixPostTime':{
  const [key,index]=value.split('|'),post=state.editorial.find(i=>i.id===key)?.posts[index];
  if(post&&!recordedByNow(post.date,post.time))dialog('核实历史实发时间',formMarkup('fixPostTime',value,calendarInput('实际日期','date','date',calendarToday)+calendarInput('实发时间','time','time','')+field('更正依据','proof','',{required:true}),'保存更正'));
  break;
 }
 case 'postContent':postForm(value);break;
 case 'monthDelivery':docMonth=value;go('delivery');break;
 case 'dataPeople':audience(eventFilter,ANY,{store:storeFilter,joinRange:{...dashboardRange},stage:value,cohort:'首次来源'});break;
 default:return false;
 }
 return true;
}
function workspaceSubmit(form,fields,val){
 const id=form.dataset.id;
 if(form.id==='personSearch'){peopleFilter.search=val('query');render();return true}
 if(form.id==='joinForm'){
  const p=state.people[id],event=val('event'),date=val('date'),proof=val('proof');
  if(!p||!EVENT_NAMES.includes(event)||!validDemoDate(date)||!proof||p.events.some(x=>x.name===event))return formError(form,'请核对活动、日期及凭证，已参加的活动只登记一次。');
  p.events.push({name:event,date,proof});
  state.participants.push({id:'P-'+crypto.randomUUID(),personId:id,store:p.store,event,date});
  p.logs.push({date,event,note:'参加活动 · '+proof});
  save();render();personDetail(id);toast('已更新活动参与人群及经营数据');return true;
 }
 if(form.id==='personCreate'){
  if(!val('name')||!val('note'))return formError(form,'请填写用户备注名和首次需求。');
  const id=crypto.randomUUID();
  state.people[id]={id,name:val('name'),stage:'新加',store:val('store'),source:val('source'),origin:val('event'),joined:SERVICE_CLOCK.slice(0,10),
   events:[],logs:[],todos:[{id:'first',kind:ACTIONS[0],note:val('note'),due:SERVICE_CLOCK}]};
  save();render();personDetail(id);return true;
 }
 if(form.id==='personFollow'){
  const p=state.people[id],next=val('nextKind');
  if(!val('note')||(next&&(!val('due')||!val('next'))))return formError(form,'请记录沟通结果。如需再跟进，请填写时间和安排。');
  const d=state.docs.find(d=>d.id===val('used'));
  p.logs.push({date:serviceDate(SERVICE_CLOCK),note:val('note'),event:val('event'),doc:d?.id,v:d?.versions.at(-1)?.v,version:d?d.title+' V'+d.versions.at(-1).v:''});
  if(p.stage==='新加')p.stage='咨询';
  p.todos=p.todos.filter(t=>t.id!==val('done'));
  if(next)p.todos.push({id:crypto.randomUUID(),kind:next,due:val('due'),note:val('next')});
  save();render();personDetail(id);toast('已保存本次跟进');return true;
 }
 if(form.id==='scheduleForm'){
  const events=fields.getAll('events');
  if(!val('owner')||(val('date')&&!validDemoDate(val('date')))||(!val('date')&&val('time')))return formError(form,'请填写负责人；指定时间须先选择计划日期。');
  let i=state.editorial.find(row=>row.id===id);
  if(!i){
   let doc=state.docs.find(d=>d.id===val('sourceDoc')&&!d.reportKey);
   if(!doc){
    if(!val('title')||!val('body'))return formError(form,'请选择现有资料或填写内容名称和正文。');
    doc={id:crypto.randomUUID(),title:val('title'),store:val('store'),owner:val('owner'),category:'运营内容',draft:val('body'),versions:[]};
    state.docs.push(doc);
   }else doc.category??=categoryOf(doc);
   i={id:crypto.randomUUID(),doc:doc.id,posts:[]};state.editorial.push(i);
  }
  if(i.date!==undefined&&(i.date!==val('date')||(i.time||'')!==val('time'))){
   const from=[i.date,i.time].filter(Boolean).join(' '),to=[val('date'),val('time')].filter(Boolean).join(' ');
   (i.moves??=[]).push({from,to,at:calendarToday});
  }
  i.originalDate||=i.date||val('date');
  Object.assign(i,{events,ids:fields.getAll('include'),excludedIds:fields.getAll('exclude'),owner:val('owner'),store:val('store'),time:val('time'),requires:val('requires'),sop:val('sop'),version:Number(val('version'))||null,shared:fields.has('shared'),date:val('date'),channel:val('channel'),audience:val('audience')});
  save();render();scheduleDetail(i.id);toast('内容排期已保存');return true;
 }
 if(form.id==='fixPostTime'){
  const [key,index]=id.split('|'),post=state.editorial.find(i=>i.id===key)?.posts[index];
  const version=post&&docFor(state.editorial.find(i=>i.id===key)).versions.find(v=>v.v===post.v);
  if(!post||recordedByNow(post.date,post.time)||!version||val('date')<version.date||!recordedByNow(val('date'),val('time'))||!val('proof'))return formError(form,'请核实版本、实际时间和依据。');
  post.timeCorrection={date:post.date,time:post.time,proof:val('proof')};
  Object.assign(post,{date:val('date'),time:val('time')});save();render();scheduleDetail(key);return true;
 }
 if(form.id==='postForm'){
  if(state.editorial.find(row=>row.id===id)?.studio)return true;
  const i=state.editorial.find(r=>r.id===id),v=docFor(i).versions.find(v=>v.v===Number(val('v')));
  if(!scheduleReady(i))return formError(form,'请先取得前置事项的确认。');
  if(validDemoDate(val('date'))&&!recordedByNow(val('date'),val('time')))return formError(form,'实发时间不能晚于当前演示时间，未来发布请调整计划日期。');
  if(!v||!val('proof')||!validDemoDate(val('date'))||val('date')<v.date)return formError(form,'请核对版本、实际发布日期及凭证。');
  if(i.posts.some(post=>post.date===val('date')&&post.channel===i.channel&&post.proof===val('proof')))return formError(form,'这条发布凭证已登记。');
  i.posts.push({v:v.v,plannedVersion:plannedVersion(i)?.v,owner:i.owner,title:docFor(i).title,shared:i.shared,channel:i.channel,store:i.store,events:[...i.events],originalDate:i.originalDate||i.date,planned:i.date,date:val('date'),time:val('time'),proof:val('proof')});
  save();render();scheduleDetail(id);toast('已登记渠道发布');return true;
 }
 return false;
}
