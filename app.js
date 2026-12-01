'use strict';
const $ = selector => document.querySelector(selector);
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e = escapeText;
const iconPaths = {
 home:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 chart:'<path d="M4 3v17h17M8 15v-4m5 4V6m5 9v-6"/>',file:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
 work:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12q9 4 18 0"/>',
 sync:'<path d="M3 10a9 9 0 0 1 15-5l3 3m0-5v5h-5M21 14a9 9 0 0 1-15 5l-3-3m0 5v-5h5"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',right:'<path d="m9 5 7 7-7 7"/>',down:'<path d="m6 9 6 6 6-6"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 user:'<circle cx="10" cy="8" r="3.5"/><path d="M3 20v-2a7 7 0 0 1 14 0v2m2-14v6m-3-3h6"/>',coin:'<circle cx="12" cy="12" r="9"/><path d="m8 7 4 5 4-5m-8 6h8m-8 3h8m-4-4v7"/>',
 ticket:'<path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 7v2m0 3v1m0 3v1"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01"/>',map:'<rect x="2" y="4" width="7" height="5" rx="1"/><rect x="15" y="15" width="7" height="5" rx="1"/><path d="M6 9v8h9"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'
};
function ic(name){return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+iconPaths[name]+'</svg>'}
const CLIENT = '品牌负责人', STORE = '南京店长', TEAM = '项目团队';
const stores = ['南京','合肥'], groups = ['私域能力建设','私域日常运营','专项活动运营','项目协同与验收'];
const workSections = ['', 'capabilities', 'operations', 'campaigns', 'coordination'];
const tasks = [
 ['shipping','确认首批礼盒寄送范围','品牌商品负责人',groups[3],'双旦','全部','待确认','明确可寄城市与偏远地区规则，门店据此发布礼单。','12.19',true],
 ['shift','补齐周末接待排班','南京店长',groups[2],'双旦','南京','进行中','落实晚班接待人和未完咨询的交班安排。','12.20',true],
 ['cash','核对收银与退款样本','运营与财务',groups[0],'双旦 / 春节','合肥','待确认','核对首笔样例订单、原单号及部分退款。','12.19',true],
 ['entry','验证门店扫码入口','项目运营',groups[0],'双旦 / 春节','全部','已完成','两个样例入口均可区分来源，店员已完成测试扫码。','12.16',true],
 ['follow','签收后选礼回访','企微顾问',groups[1],'双旦','全部','进行中','按已签收记录跟进补买需求，交接未完成咨询。','12.21',true],
 ['spring','梳理春节备货条件','商品与仓配',groups[2],'春节','全部','未开始','整理候选货盘、物流截单和门店自提条件。','01.12',true],
 ['draft','核对内部礼单成本','项目运营',groups[2],'双旦','全部','进行中','内部测算工作底稿，仅供团队维护。','12.18',false]
].map(([id,title,owner,group,event,store,status,note,due,pub])=>({id,title,owner,group,event,store,status,note,due,pub,evidence:'',confirmedBy:''}));
function seed(){
 const contacts=[], orders=[], participants=[];
 for(let i=0;i<64;i++){
  const store=stores[i%2], day=String(11+i%7).padStart(2,'0'), date='2026-12-'+day;
  contacts.push({id:'C'+i,store,date,valid:i%8!==0,event:i%4?'双旦':'日常'});
  if(i%3!==0)participants.push({id:'P'+i,store,date,event:'双旦'});
  if(i<42)orders.push({id:'D'+(1000+i),store,date,amount:[6800,8800,12800,16800,9800][i%5],online:i%4!==0,event:i%3?'双旦':'待归因'});
 }
 return {tasks:structuredClone(tasks),contacts,orders,participants,refunds:[{id:'R002',order:'D1002',amount:2800,date:'2026-12-16'}],
 batches:{},docs:[
 {id:'gift',title:'双旦门店选礼清单',store:'全部',owner:'商品运营',versions:[{v:1,date:'2026-12-16',month:'2026-12',body:'城市分享礼 · 门店执行版\n\n按随手分享、旅行伴手礼两类需求介绍样例礼盒。优先确认顾客的送礼对象、预算和取货方式。\n\n寄送范围待品牌方确认。规则明确前，仅引导顾客咨询门店自提。',receipt:'待反馈'}],draft:null},
 {id:'sop',title:'门店扫码与企微接待说明',store:'全部',owner:'项目运营',versions:[{v:1,date:'2026-12-15',month:'2026-12',body:'门店接待流程\n\n① 顾客自愿扫码后核对来源。\n② 记录咨询用途和需要的服务。\n③ 当班结束前将待跟进事项交给下一班。',receipt:'已确认（模拟回执）'}],draft:null},
 {id:'store',title:'合肥样例店核款说明',store:'合肥',owner:'门店运营',versions:[{v:1,date:'2026-12-14',month:'2026-12',body:'以门店流水号核对到账，退款需关联原订单，未核平的记录交财务复核。',receipt:'待反馈'}],draft:null},
 {id:'report',title:'双旦筹备阶段简报',store:'全部',owner:'项目负责人',versions:[],draft:'本周完成扫码入口演练和首批礼单准备。下周重点核实寄送范围、周末排班及订单退款样本。'}]};
}
const KEY='coco-ops-prototype-v1';
let memory=false, state;
try{state=completeSeed(JSON.parse(localStorage.getItem(KEY))||seed())}catch{state=completeSeed(seed());memory=true}
function save(){indexPeople(state);indexOrderClaims(state);try{localStorage.setItem(KEY,JSON.stringify(state))}catch{memory=true}}
let workView='';
let role=CLIENT,page='home',storeFilter='全部',eventFilter='全部',workFilter='全部',docMonth='2026-12',loginChoice=CLIENT;
const pages={
 calendar:['运营日历','cal','按日期查看活动档期、内容安排和执行动作。'],
 daily:['日报','file','按日检查运营、服务与成交并导出对客长图。'],weekly:['周报','file','按相同完整统计日对比上周同期，查看活动表现和来源。'],monthly:['月报','file','查看日度走势、活动归因成交、当期提交及验收回执。'],
 labels:['标签管理','user','选择分组查看标签，在本页维护分组、移动标签和查找命中顾客。'],
 assets:['知识资产 · 项目资料','file','查找方案、SOP、内容和结果文档，查看指定版本及提交依据。'],
 userAssets:['用户资产','user','按来源门店、用户阶段查看同一份顾客档案。'],
 systems:['系统资产','work','盘点系统用途、维护责任、运行条件及交接说明。'],
 users:['用户列表','user','查看筛选人群及待办人数；按标签、下单和阶段查人，核对消费、物流和评价。'],
 campaigns:['活动执行','cal','从本场活动查看需跟进的用户、执行排期、已定规则和采用内容。'],
 content:['内容','file','编排多段文案、图片和视频，预览各渠道，配置人群与发布安排。'],
 decisions:['决策与变更','target','查看客户确认及变更事项，登记结论、影响和依据。'],
 delivery:['月度验收','ticket','按服务月查询交付要求、当次提交版本、验收和补正。'],
 scope:['功能与接入','map','逐项查看当前可操作原型和正式环境所需条件。'],
 home:['项目进展','home','查看待协调事项、双旦上线条件和近期交付。'],data:['经营数据','chart','查看今天、本周、本月或自定义日期内的经营数据，可叠加门店与活动条件。'],docs:['资料与交付','file','查看当月正式提交件、版本及回执。团队可编辑草稿并发布新版本。'],work:['工作事项','work','选择一个原事项，更新责任、依据和执行状态。'],sync:['数据核对','sync','预览模拟来源的增量记录，核对后入账；重复导入按源记录标识去重。']};
const team=()=>role===TEAM;
const allowed=store=>role!==STORE||store==='全部'||store==='南京';
const visibleTasks=()=>state.tasks.filter(t=>(team()||t.pub)&&allowed(t.store));
function visibleDocs(){
 const docs=state.docs.filter(d=>allowed(d.store)&&!(role===STORE&&d.reportKey&&d.store==='全部'));
 if(team())return docs;
 const submitted=Object.values(state.delivery).flat().flatMap(item=>item.submissions);
 return docs.map(d=>{
  const versions=d.versions.filter(v=>!v.blocks||state.editorial.some(i=>i.doc===d.id&&i.version===v.v&&i.shared&&allowed(i.store))||submitted.some(sub=>sub.doc===d.id&&sub.version===v.v));
  return {...d,versions,title:versions.at(-1)?.contentTitle||d.title};
 }).map(d=>d.reportKey?{...d,versions:d.versions.filter(v=>submitted.some(sub=>sub.doc===d.id&&sub.version===v.v))}:d).filter(d=>d.versions.length);
}
const rolePages=()=>team()?[...AREAS.flatMap(a=>a.tabs),'work','decisions','docs','delivery','scope']:['home','calendar','data','docs','delivery'];
function money(cents){return '¥'+(cents/100).toLocaleString('zh-CN',{maximumFractionDigits:2})}
function tag(s){return '<span class="tag '+(s.includes('待')?'wait':s.includes('完成')||s.includes('已')?'done':s==='进行中'?'live':'')+'">'+e(s)+'</span>'}
function button(text,act,value='',cls='btn light'){return '<button type="button" class="'+cls+'" data-act="'+act+'" data-val="'+e(value)+'">'+text+'</button>'}
function select(label,field,values,current){return '<label>'+e(label)+' <select aria-label="'+e(label)+'" data-filter="'+field+'">'+values.map(v=>'<option '+(v===current?'selected':'')+'>'+e(v)+'</option>').join('')+'</select></label>'}
function toast(msg){const n=$('#notice');n.textContent=msg;n.className='on';clearTimeout(toast.timer);toast.timer=setTimeout(()=>n.className='',2600)}
function dialog(title,body,wide=false){const d=$('#sheet');d.classList.toggle('wide',wide);$('#sheetBody').innerHTML='<div class="sheethead"><h2>'+e(title)+'</h2>'+button(ic('close')+'<span hidden>关闭</span>','close','','close')+'</div>'+body;$('#sheetBody .close').ariaLabel='关闭';if(!d.open)d.showModal();d.scrollTop=0}
function close(){if($('#sheet').open)$('#sheet').close()}
const info=(label,value)=>'<dt>'+e(label)+'</dt><dd>'+e(value)+'</dd>';
function dashboardPreset(mode){
 const to=SERVICE_CLOCK.slice(0,10);
 let from=to;
 if(mode==='week')from=offsetDay(to,-((new Date(to+'T00:00:00Z').getUTCDay()+6)%7));
 if(mode==='month')from=to.slice(0,7)+'-01';
 return {mode,from,to};
}
let dashboardRange=dashboardPreset('today');
function inDashboardRange(date,range){
 const day=date?.slice(0,10);
 return day>=range.from&&day<=range.to;
}
function dashboardDateControls(){
 const {mode,from,to}=dashboardRange;
 const presets=[['today','今天'],['week','本周'],['month','本月'],['custom','自定义']];
 return '<div class="dashboard-dates"><span class="filter-caption">统计周期</span><div class="actions" role="group" aria-label="统计周期">'+presets.map(([key,label])=>
 '<button type="button" class="btn light" data-act="dashboardPeriod" data-val="'+key+'" aria-pressed="'+(mode===key)+'">'+label+'</button>').join('')+
 '</div><span class="meta">统计日期　'+e(from)+(to===from?'':' 至 '+e(to))+(dashboardRange.reportTo?' · 报告周期至 '+e(dashboardRange.reportTo):'')+'</span></div>';
}
function scopeRows(rows,settings){return rows.filter(r=>allowed(r.store)&&(settings.store==='全部'||r.store===settings.store)&&inDashboardRange(r.date,settings)&&(settings.event==='全部'||r.event===settings.event))}
function stats(settings){
 const orders=scopeRows(state.orders,settings), contacts=scopeRows(state.contacts,settings), people=scopeRows(state.participants,settings);
 const refunded=id=>state.refunds.filter(r=>r.order===id&&r.date<=settings.to).reduce((sum,r)=>sum+r.amount,0);
 const sum=xs=>xs.reduce((v,r)=>v+r.amount-refunded(r.id),0);
 return {orders,contacts,people,newCount:new Set(contacts.filter(c=>c.valid).map(c=>c.id)).size,online:sum(orders.filter(o=>o.online)),participants:new Set(people.map(c=>c.personId||c.id)).size,attributed:sum(orders.filter(o=>o.event==='双旦'||o.event==='春节')),net:sum(orders),refund:orders.reduce((a,o)=>a+refunded(o.id),0)};
}
function metricCards(s,settings){
 const scope=role===STORE?'南京':settings.store;
 const source=key=>sourceCoverage(key,scope,settings.from,settings.to);
 const rows=[
  ['user','有效新增',s.newCount,'名 · 企微去重',source('wecom')],
  ['coin','线上净成交',money(s.online),'线上实收扣除退款',source('pos')],
  ['ticket','活动参与',s.participants,'人 · 运营已登记'],
  ['target','活动归因成交',money(s.attributed),'已关联活动的净成交',source('pos')]
 ];
 return '<div class="metrics">'+rows.map(([icon,label,value,hint,coverage])=>'<div class="metric"><div class="metrichead"><span class="iconchip">'+ic(icon)+'</span>'+label+'</div><div class="number">'+(coverage&&!coverage.available?'待同步':value)+'</div><small>'+hint+(coverage?' · '+e(coverage.status):'')+'</small></div>').join('')+'</div>';
}
function entry(title,sub,tail,act,id,lead=''){return '<button class="entry" data-act="'+act+'" data-val="'+e(id)+'"><span class="lead">'+lead+'<span class="rowtext"><strong>'+e(title)+'</strong><small>'+e(sub)+'</small></span></span><span class="tail">'+tail+ic('right')+'</span></button>'}
function taskRow(t){return entry(t.title,t.owner+' · '+t.store.replace('全部','项目共用')+' · '+t.due,tag(taskDisplayStatus(t)),'task',t.id)}
function datebox(date){return '<span class="datebox">'+e(date.slice(-2))+'<small>'+e(date.slice(5,7))+' 月</small></span>'}
function head(title,eyebrow){return '<div class="heading"><div><div class="eyebrow">'+eyebrow+'</div><h1>'+title+'</h1></div><div class="headmeta">'+ic('cal')+'演示日 · 2026.12.18</div></div>'}
function panel(title,body,link=''){return '<section class="panel"><div class="panelhead"><h2>'+title+'</h2>'+link+'</div>'+body+'</section>'}
function empty(s){return '<div class="empty">'+s+'</div>'}
function home(){
 const pending=visibleTasks().filter(t=>t.status==='待确认'&&!activeTaskReceipt(t)), published=submissionRows('2026-12');
 const month={...dashboardPreset('month'),store:'全部',event:'全部'};
 return head('项目进展',role===STORE?'南京样例店 · 首期运营':'可可主角巧克力博物馆 · 首期运营')+
 '<section class="hero"><div><div class="label">12 月重点活动</div><h2>'+e(state.events.双旦.title)+'</h2><p>门店选礼、企微承接与首单履约</p>'+button('查看活动进展 '+ic('arrow'),'event','双旦','btn')+'</div><span class="credit">项目概念图</span></section>'+
 '<div class="sectiontitle"><h2>本月经营概览</h2>'+button('本月明细 '+ic('right'),'dashboardMonthDetail','','textbtn')+'</div>'+metricCards(stats(month),month)+
 '<div class="columns">'+panel('待协调事项',pending.map(taskRow).join('')||empty('当前待确认事项已处理'),tag(pending.length+' 项待确认'))+
 panel('近期交付',published.slice(0,2).map(submissionRow).join('')||empty('本月暂无正式提交件'),button('查看全部','page','docs','textbtn'))+'</div>'+
 '<div class="sectiontitle"><h2>首期活动</h2></div>'+panel('活动目录',EVENT_NAMES.map(ev=>entry(state.events[ev].title,activityDates(state.events[ev])+' · 整体活动 '+state.events[ev].stage,tag(eventStatus(state.events[ev])),'event',ev)).join(''));
}
function eventDetail(ev){activityDetail(ev)}
function work(){
 if(team()&&workView==='service')return serviceQueue();
 const labels=['全部',...groups];
 const tabs=labels.map((label,index)=>{
  const section=workSections[index];
  return button(e(label),'page',section?'work/'+section:'work','btn light work-tab'+(label===workFilter?' selected':''));
 }).join('');
 const rows=visibleTasks().filter(t=>workFilter==='全部'||t.group===workFilter).map(t=>
  entry(t.title,t.group+' · '+t.owner+' · '+(t.pub?'对客可见':'内部草稿'),tag(taskDisplayStatus(t)),'task',t.id)
 ).join('');
 return head('工作事项','团队后台 · 执行维护')+
  '<nav class="filters" aria-label="工作归属">'+tabs+'</nav>'+
  (workFilter===groups[2]?activityDirectory():'')+
  (workFilter===groups[1]?serviceWorkPanel():'')+
  panel(workFilter==='全部'?'项目工作目录':workFilter+'事项',rows||empty('当前分类暂无事项'),button('新建工作事项','newTask','work','btn'));
}
function taskDetail(id){
 const t=visibleTasks().find(x=>x.id===id);if(!t)return;
 const options=['未开始','进行中','待确认','已完成'];
 const body='<div class="between"><span class="meta">'+e(t.group)+'</span>'+tag(taskDisplayStatus(t))+'</div><dl class="details">'+info('关联活动',t.event)+info('适用门店',t.store)+info('推进岗位',t.owner)+info('计划节点',[t.due,t.time].filter(Boolean).join(' '))+(t.decision?info('记录类型',t.decision)+info('影响范围',t.impact):'')+'</dl>';
 if(!team())return dialog(t.title,body+'<div class="note sheettext">'+e(t.note)+'</div>'+taskAckPanel(t)+customerTaskDocs(t)+(t.evidence?'<dl class="details">'+info('记录依据',t.evidence)+info('确认或核实人',t.confirmedBy)+'</dl>':'')+EVENT_NAMES.filter(name=>t.event.includes(name)).map(name=>button('查看'+name+'活动','event',name)).join(' '));
 dialog(t.title,body+taskAckPanel(t)+taskAssets(t)+'<form id="taskForm" data-id="'+id+'"><label class="formlabel">执行状态<select name="status">'+options.map(v=>'<option '+(v===t.status?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label class="formlabel">责任岗位<input required name="owner" value="'+e(t.owner)+'"></label><label class="formlabel">结论或下一步<textarea required name="note">'+e(t.note)+'</textarea></label><label class="formlabel">确认或核实人<input name="by" value="'+e(t.confirmedBy)+'" placeholder="完成时填写"></label><label class="formlabel">依据摘要<input name="evidence" value="'+e(t.evidence)+'" placeholder="如：演示群中品牌方已确认寄送城市"></label>'+calendarInput('计划截止日','due','date',calendarDate(t.due))+calendarInput('截止时间','time','time',t.time)+field('可确认的身份','confirmRole',confirmationTarget(t),{choices:t.store==='全部'?['品牌负责人']:['品牌负责人','门店负责人']})+(t.decision?field('影响范围','impact',t.impact,{required:true,multiline:true}):'')+'<label class="check"><input type="checkbox" name="pub" '+(t.pub?'checked':'')+'>在客户项目进展中可见</label><p class="notice" role="alert"></p><button class="btn">保存事项</button></form>');
}
function dailyReceipts(orders){
 const gross=orders.reduce((sum,o)=>sum+o.amount,0);
 const rows=[['线上收款',true],['门店收款',false]].map(([title,online])=>{
  const group=orders.filter(o=>o.online===online),amount=group.reduce((sum,o)=>sum+o.amount,0);
  return '<div class="receipt-channel"><div><span>'+title+' <small>'+group.length+' 笔</small></span><b>'+money(amount)+'</b></div><div class="receipt-track"><i style="width:'+(gross?100*amount/gross:0)+'%"></i></div></div>';
 }).join('');
 return '<div class="receipt-total"><span>退款前实收</span><strong>'+money(gross)+'</strong></div>'+rows;
}
function dataPage(){
 const settings={...dashboardRange,store:role===STORE?'南京':storeFilter,event:eventFilter},s=stats(settings);
 const filters=
 (role===STORE?'<span class="tag">南京样例店</span>':select('门店','store',['全部',...stores],storeFilter))+select('活动','event',['全部','双旦','春节'],eventFilter);
 const days=[...new Set(s.orders.map(o=>o.date))].sort();
 const amounts=days.map(d=>s.orders.filter(o=>o.date===d).reduce((v,o)=>v+o.amount,0));const max=Math.max(1,...amounts);
 const bars=days.map((d,i)=>{const ratio=amounts[i]/max*76;return '<div class="barcol"><b style="bottom:'+ratio+'%">'+money(amounts[i])+'</b><div class="bar" style="height:'+ratio+'%"></div><span>'+d.slice(5).replace('-','/')+'</span></div>'}).join('');
 const scopeDates=[...s.orders,...s.contacts,...s.people].map(o=>o.date).sort();
 return head('经营数据','业务核对 · 模拟经营记录')+'<section class="dashboard-toolbar" aria-label="经营数据筛选">'+dashboardDateControls()+'<div class="filters dashboard-scope">'+filters+'</div></section>'+
 (scopeDates.length?'':'<div class="note">本周期暂无匹配的企微新增、活动参与或收款记录。可切换周期或调整筛选条件。</div>')+
 metricCards(s,settings)+
 '<div class="columns">'+panel(settings.from===settings.to?'当日收款构成':'每日收款',s.orders.length&&settings.from===settings.to?dailyReceipts(s.orders):bars?'<div class="meta">周期内有收款记录的日期 · 含线上与门店收款</div><div class="dashboard-chart"><div class="barwrap">'+bars+'</div></div>':empty('暂无收款记录'))+
 panel('口径与覆盖','<dl class="details">'+info('数据来源','模拟企微、活动登记与收银账单')+info('覆盖门店',role===STORE?'南京样例店':storeFilter==='全部'?'南京、合肥样例店':storeFilter+'样例店')+info('业务记录最新日期',scopeDates.at(-1)||'暂无记录')+info('有效新增','按稳定顾客标识去重，保留有效接待记录。')+info('归因成交','周期内活动订单的实收，扣除截至所选结束日的关联退款。')+'</dl>')+'</div><div class="sectiontitle"><h2>收款核对</h2><span class="sub">金额单位 · 元</span></div>'+
 panel('订单与退款',sourceCoverage('pos',settings.store,settings.from,settings.to).available?'<div class="summary"><div><small>业务订单</small><b>'+s.orders.length+' 笔</b></div><div><small>已核退款</small><b>'+money(s.refund)+'</b></div><div><small>净收款</small><b>'+money(s.net)+'</b></div><div><small>待归因</small><b>'+s.orders.filter(o=>o.event==='待归因').length+' 笔</b></div></div>'+'<details><summary>查看 '+s.orders.length+' 笔订单</summary>'+s.orders.slice().reverse().map(o=>entry('订单 '+o.id,o.store+' · '+o.date+' · '+(o.online?'线上':'门店')+' · '+o.event,money(o.amount),'order',o.id)).join('')+'</details>':empty('本期收银待同步'))+customerAnalytics(settings)+serviceOverview(settings)+sourcePanel(settings)+linksPanel(settings);
}
function orderDetail(id){
 const o=state.orders.find(x=>x.id===id&&allowed(x.store));if(!o)return;
 const refunds=state.refunds.filter(r=>r.order===id&&(page!=='data'||r.date<=dashboardRange.to));
 const service=team()?state.services.find(item=>item.orderRef===id):null;
 const owners=team()?orderClaims.get(id):null;
 const person=owners?.size===1?state.people[[...owners][0]]:null;
 dialog('订单 '+id,'<dl class="details">'+info('收款来源','模拟收银')+info('门店与日期',o.store+' · '+o.date)+info('归因结果',o.event)+info('订单实收',money(o.amount))+info('退款明细',refunds.map(r=>r.id+' · '+money(r.amount)).join('、')||'无')+info('净收款',money(o.amount-refunds.reduce((s,r)=>s+r.amount,0)))+
 (o.attributionProof?info('归因依据',o.attributionProof):'')+'</dl>'+
 (team()?'<div class="actions">'+button('核对活动归因','attribute',id,'btn')+
 (person?button('顾客档案 · '+e(person.name),'person',person.id):'')+(service?button('查看服务 '+e(service.id),'serviceDetail',service.id):'')+'</div>':''));
}
function submissionRows(month){
 return (state.delivery[month]||[]).flatMap(item=>item.submissions.map(sub=>({item,sub,doc:submissionDoc(sub)})).filter(row=>row.doc)).sort((a,b)=>b.sub.date.localeCompare(a.sub.date));
}
function submissionRow({item,sub,doc}){
 return entry(doc.title,item.title+' · V'+sub.version+' · '+sub.reviewer,tag(sub.status),'submissionDetail',item.id+'|'+item.submissions.indexOf(sub),datebox(sub.date));
}
function docsPage(){
 const rows=submissionRows(docMonth);
 return head('资料与交付',team()?'团队后台 · 版本与回执':'项目文档 · 正式提交件')+
 '<div class="filters">'+select('服务月','docMonth',SERVICE_MONTHS,docMonth)+'</div>'+
 (team()?'<div class="library-shortcut">'+button('搜索项目资料 '+ic('arrow'),'page','assets','btn light')+'</div>':'')+
 panel('当月提交',rows.map(submissionRow).join('')||empty('本月暂无已提交版本'),button('查看月度验收','page','delivery','textbtn'))+
 libraryPanel();
}
function documentDetail(id,version){
 const d=visibleDocs().find(x=>x.id===id);if(!d)return;
 const v=version?d.versions.find(x=>x.v===Number(version)):d.versions.at(-1);
 const body=(v?'<div class="meta">资料版本 V'+v.v+' · '+e(v.date)+' · '+e(d.owner)+'</div><article class="docbody">'+(v.blocks?studioPreview(v.blocks,v.channel,d.owner):v.snapshot?previewReport(v.snapshot):e(v.body))+'</article><dl class="details">'+info('资料类别',categoryOf(d))+info('适用范围',d.store==='全部'?(d.reportKey?'品牌负责人及运营团队':'项目共用'):d.store+'样例店')+info('当前采用版本','V'+d.versions.at(-1).v)+info('资料反馈',v.receipt==='待反馈'?'暂无资料意见':v.receipt)+'</dl>':empty('此成果尚未发布，草稿仅团队可见'))+
 (d.versions.length>1?'<div class="filters">版本历史 '+d.versions.map(x=>button('V'+x.v,'version',d.id+'|'+x.v,'btn light')).join('')+'</div>':'');
 const receipts=v?Object.values(state.delivery).flat().flatMap(item=>item.submissions.flatMap((sub,index)=>
  sub.doc===d.id&&sub.version===v.v?[{item,sub,index}]:[])):[];
 const receiptLinks=receipts.map(({item,sub,index})=>entry(item.title,sub.date+' · '+sub.reviewer,tag(sub.status),'submissionDetail',item.id+'|'+index)).join('');
 dialog(v?.contentTitle||d.title,body+receiptLinks+(v?.snapshot?'<div class="actions">'+button('导出此版长图','archivedImage',id+'|'+v.v)+(team()?button('前往本月验收','archiveDelivery',v.month):'')+'</div>':'')+assetTasks('doc:'+id)+(team()&&!d.reportKey?'<div class="actions">'+button(d.draft===null?'修订成果':'编辑内部草稿','editdoc',id,'btn')+(v?button('登记资料反馈','receipt',id+'|'+v.v):'')+'</div>':''));
}
function editDoc(id){
 const d=state.docs.find(x=>x.id===id);if(!team()||!d)return;
 if(d.variants&&!studioPlans(id).some(i=>!i.studio)){go('content/edit/'+id);return}
 const serviceMonth=d.draftMonth||docMonth;
 dialog('编辑 · '+d.title,'<p class="sub">草稿仅团队可见。发布后可查阅此版正文；正式提交请到月度验收。</p><form id="docForm" data-id="'+id+'"><label class="formlabel">正文<textarea name="body" required style="min-height:155px">'+e(d.draft??d.versions.at(-1)?.body??'')+'</textarea></label>'+field('归属服务月','month',serviceMonth,{choices:SERVICE_MONTHS})+field('发布日期（演示）','date',d.draftDate||(serviceMonth==='2026-12'?'2026-12-18':serviceMonth+'-28'))+'<div class="actions"><button name="save" class="btn light">保存草稿</button><button name="publish" class="btn">发布到客户看板</button></div><p class="notice"></p></form>');
}
function receipt(id,v){
 const d=state.docs.find(x=>x.id===id),version=d?.versions.find(x=>x.v===Number(v));if(!team()||!version)return;
 dialog('登记 V'+v+' 资料反馈','<div class="note">以收到的模拟书面反馈为依据，登记到当前资料版本。正式验收意见在对应交付项登记。</div><form id="receiptForm" data-id="'+id+'" data-version="'+v+'"><label class="formlabel">结论<select name="result"><option>已确认</option><option>需补正</option></select></label><label class="formlabel">确认人及回执摘要<textarea name="proof" required></textarea></label><button class="btn">保存反馈</button></form>');
}
const batchData={
 wecom:[{id:'C0',store:'南京',date:'2026-12-11',valid:false,event:'日常'},{id:'C65',store:'南京',date:'2026-12-18',valid:true,event:'双旦'},{id:'C66',store:'合肥',date:'2026-12-18',valid:true,event:'双旦'}],
 pos:[{id:'D1042',store:'南京',date:'2026-12-18',amount:12800,online:true,event:'双旦'},{id:'D1043',store:'合肥',date:'2026-12-18',amount:8800,online:false,event:'待归因'},{id:'R018',order:'D1002',amount:1000,date:'2026-12-18'}]
};
function importPlan(src){
 return batchData[src].map(row=>{const target=src==='wecom'?'contacts':row.order?'refunds':'orders';const duplicated=state[target].some(x=>x.id===row.id);return {target,row,duplicated}});
}
function orderConflictPanel(){
 const conflicts=[...orderClaims].filter(([,owners])=>owners.size>1);
 return conflicts.length?panel('顾客订单归属待核实',conflicts.map(([ref,owners])=>entry(ref,owners.size+' 份顾客档案 · 已暂停计入个人消费',tag('待核实'),'orderConflict',ref)).join('')):'';
}
function orderConflict(ref){
 const owners=orderClaims.get(ref);
 if(!team()||!owners||owners.size<2)return;
 dialog('核实归属 · '+ref,formMarkup('orderConflictForm',ref,field('核实后的顾客','owner','',{choices:[['','请选择'],...[...owners].map(id=>[id,state.people[id].name+' · '+id])]})+
 field('归属依据','proof','',{required:true})+'<p class="sub">其他档案移除这笔订单。受影响的服务退回订单核对，保留原操作记录。</p>','保存核实结果'));
}
function resolveOrderConflict(form,val){
 const ref=form.dataset.id,owners=orderClaims.get(ref),owner=val('owner');
 if(!owners||owners.size<2||!owners.has(owner)||!val('proof'))return formError(form,'请重新核对顾客和依据。');
 for(const id of owners){
  const p=state.people[id];
  p.orders=(p.orders||[]).filter(n=>n!==ref);
  if(id===owner)p.orders.push(ref);
  p.logs.push({date:serviceDate(SERVICE_CLOCK),note:'核实订单 '+ref+' · '+(id===owner?'保留关联':'解除误关联')+' · '+val('proof')});
 }
 for(const item of state.services.filter(s=>s.orderRef===ref&&s.person!==owner)){
  addServiceHistory(item,'订单归属更正',ref+' · '+val('proof'),'项目运营');
  Object.assign(item,{orderRef:'',tracking:'',stage:'order',next:'重新核对本顾客的业务单号',due:SERVICE_CLOCK});
 }
 save();close();render();toast('归属已更新');
}
function syncPage(){return head('数据核对','团队后台 · 模拟数据源')+
 '<div class="note">本次使用 12 月 18 日固定样本。先预览增量、重复记录与退款，再更新客户看板。</div>'+
 orderConflictPanel()+'<div class="columns">'+['wecom','pos'].map(src=>panel(src==='wecom'?'企业微信 · 客户联系':'收银系统 · 交易账单','<dl class="details">'+info('来源方式','模拟批次 · 本地样本')+info('覆盖门店','南京、合肥样例店')+info('最新批次',state.batches[src]||'12 月 18 日上午 · 演示底账')+info('核对内容',src==='wecom'?'来源标识、门店、有效新增去重':'收款单、原单关联、退款与活动归因')+'</dl>'+button('预览模拟批次 '+ic('arrow'),'batch',src,'btn'))).join('')+'</div>'}
function batchDetail(src){
 if(!team())return;const plan=importPlan(src),add=plan.filter(p=>!p.duplicated).length;
 dialog('模拟批次 · '+(src==='pos'?'收款与退款':'企微新增'),'<div class="note">'+add+' 条可写入，'+(plan.length-add)+' 条重复。日期为 2026.12.18。</div>'+plan.map(p=>'<div class="entry"><div class="rowtext"><strong>'+e(p.row.id)+'</strong><small>'+e(p.row.order?'退款 → '+p.row.order+' · '+money(p.row.amount):p.row.store+' · '+p.row.event+(src==='wecom'?' · '+contactChannel(p.row):' · '+money(p.row.amount)))+'</small></div>'+tag(p.duplicated?'已存在':p.target==='refunds'?'退款核减':'新增')+'</div>').join('')+'<div class="actions">'+(add?button('确认写入模拟数据','applybatch',src,'btn'):'<button class="btn" disabled>无新增记录</button>')+button('查看经营数据','page','data')+'</div>');
}
function roleDialog(){
 loginChoice=role;
 dialog('体验身份','<div class="note">模拟微信进入项目。所有角色共用此浏览器的演示记录。</div><form id="roleForm"><label class="formlabel">选择身份<select name="role">'+[CLIENT,STORE,TEAM].map(v=>'<option '+(v===role?'selected':'')+'>'+v+'</option>').join('')+'</select></label><div id="roleHint" class="helper">'+roleHint(role)+'</div><div class="divider"></div><button class="btn" id="enterRole">'+(team()?'进入团队后台':'模拟微信登录')+' '+ic('arrow')+'</button></form>');
}
function roleHint(r){return r===TEAM?'团队可编辑事项、登记回执、发布版本及核对模拟批次。':r===STORE?'已绑定南京样例店，查看本店与项目共用信息，可确认发给本店的事项。':'已绑定品牌方项目，查看两家样例店进度、经营及交付，可确认发给品牌方的事项。'}
function setRole(r,p){Object.assign(calendarState,{event:ANY,owner:ANY,store:ANY,date:calendarToday,mode:'week'});role=r;storeFilter='全部';dashboardRange=dashboardPreset('today');docMonth='2026-12';workFilter=eventFilter='全部';go(p||(team()?'users':'home'))}
function navigate(){
 const [identity,section,subsection,view]=location.hash.slice(1).split('/');
 const nextRole=({brand:CLIENT,store:STORE,team:TEAM})[identity];
 if(nextRole&&nextRole!==role)Object.assign(calendarState,{event:ANY,owner:ANY,store:ANY,date:calendarToday,mode:'week'});
 if(nextRole)role=nextRole;else if(!identity)role=TEAM;
 editingUser='';
 if(team()&&section==='labelGroups'){location.replace('#team/labels');return}
 if(team()&&section==='project'){location.replace('#team/daily');return}
 if(team()&&section==='events'){
  location.replace('#team/work/campaigns');
  return;
 }
 page=rolePages().includes(section)?section:rolePages()[0];
 if(team()&&page==='data'&&subsection==='report'){
  const [from,to,end,storeKey]=(view||'').split('~'),store=['全部',...stores].find(name=>encodeURIComponent(name)===storeKey);
  if(validDemoDate(from)&&validDemoDate(to)&&validDemoDate(end)&&from<=end&&end<=to&&['全部',...stores].includes(store)){
   dashboardRange={mode:'custom',from,to:end,reportTo:to};storeFilter=store;eventFilter='全部';
  }
 }else if(dashboardRange.reportTo){dashboardRange=dashboardPreset('today');storeFilter=eventFilter='全部'}

 workView=page==='work'&&subsection==='operations'?view||'':'';
 if(page==='work')workFilter=groups[workSections.indexOf(subsection)-1]||'全部';
 close();render();window.scrollTo(0,0);
 if(team()&&page==='users'&&subsection==='profile'&&view)personDetail(view);
}
function go(p){close();const hash=({[TEAM]:'team',[STORE]:'store',[CLIENT]:'brand'})[role]+'/'+p;if(location.hash==='#'+hash)navigate();else location.hash=hash}
window.addEventListener('hashchange',navigate);
const renderers={calendar:calendarPage,labels:tagsPage,daily:reportPage,weekly:reportPage,monthly:reportPage,assets:knowledgePage,userAssets:peopleAssetsPage,systems:systemAssetsPage,users:usersPage,campaigns:campaignPage,content:studioLibrary,home,work,data:dataPage,docs:docsPage,sync:syncPage,decisions:decisionsPage,delivery:deliveryPage,scope:scopePage};
function navbuttons(){return rolePages().map(p=>button(ic(pages[p][1])+'<span>'+e(p==='docs'&&team()?'成果维护':pages[p][0])+'</span>','page',p,'navitem '+(page===p?'active':''))).join('')}
function render(){
 const phone=new URLSearchParams(location.search).has('phone');
 const flowLink='<a class="toolbtn" href="flow.html">流程白板 ↗</a>';
 const review=(phone?'':flowLink)+(team()?button(ic('map')+'功能与接入','page','scope','toolbtn'):'')+'<a class="toolbtn" style="text-decoration:none" href="wechat.html">'+ic('user')+'微信客户体验</a>'+button(ic('map')+'角色走查','board','','toolbtn')+button(ic('help')+'本页说明','help','','toolbtn');
 $('#app').innerHTML='<div class="shell"><aside class="side"><div class="brand"><img src="品牌标志.jpg" alt="可可主角标志"><div><strong>运营工作台</strong><small>COCOA STAR</small></div></div><div class="navcap tiny">'+(team()?'团队后台':'客户看板')+'</div><nav>'+primaryNav()+'</nav><div class="sidefoot">'+review+'<span class="tiny">首期服务　2026.12–2027.02</span></div></aside><div><header class="top"><div class="crumb"><span class="full-brand">可可主角巧克力博物馆</span><span class="short-brand">可可主角</span> '+ic('right')+' <b>'+e(team()?'团队后台':'微信客户看板')+'</b></div><div class="tools"><span class="demo">模拟数据</span>'+(phone?'<span class="sub">'+e(role)+'</span>':button('<span class="avatar">'+(team()?'团':role===STORE?'店':'品')+'</span>'+e(role)+' '+ic('down'),'roles','','rolebtn'))+'</div></header><main id="main" class="content">'+sectionNav()+renderers[page]()+'<div class="mobileReview">'+(phone?'':flowLink+'<a class="textbtn" href="wechat.html">微信客户体验</a>'+button('角色走查','board','','textbtn'))+button('本页说明','help','','textbtn')+'</div></main></div><nav class="mobileNav">'+primaryNav()+'</nav></div>';
 if(team()&&page==='content'&&$('#studioForm'))studioUpdateCount(studioReadConfig($('#studioForm')));
}
function help(){
 const explanation=team()&&workView==='service'?'按服务单完成从接待到履约和回访的交接，异常处理后可恢复原环节。':pages[page][2];
 dialog((team()&&workView==='service'?'顾客服务台账':pages[page][0])+' · 本页说明','<dl class="details">'+info('当前身份',role)+info('当前任务',explanation)+info('可见范围',roleHint(role))+info('数据边界','微信身份、门店、经营和回执为模拟样例。操作保存在当前浏览器，真实企微与收银接口待确认。')+'</dl>'+(new URLSearchParams(location.search).has('phone')?'':button('选择其他体验身份','roles')+ (team()?' '+button('还原演示数据','resetAsk','','btn light'):'')));
}
const boards=[
 [CLIENT,['home','calendar','data','docs','delivery']],
 [STORE,['home','calendar','data','docs','delivery']],
 [TEAM,['users','campaigns','calendar','content','data','daily','work','docs','delivery']]
];
let zoom=.84,boardX=0,boardY=0;
function board(){
 const previous=role,previousWorkView=workView;
 workView='';
 const rows=boards.map(([r,ids])=>{role=r;const cards=ids.map(p=>'<button class="boardcard" data-act="jump" data-val="'+r+'|'+p+'"><span class="thumb" aria-hidden="true"><span class="thumbInner">'+renderers[p]().replace(/<button\b[^>]*>/g,'<span>').replace(/<\/button>/g,'</span>').replace(/<select[\s\S]*?<\/select>/g,'')+'</span></span><b>'+e(pages[p][0])+'</b><small>'+e(r===TEAM?'电脑后台':'微信客户侧')+'</small></button>').join('');return '<b>'+r+'</b><div class="boardrow">'+cards+'</div>'}).join('');role=previous;workView=previousWorkView;
 dialog('角色走查','<p class="sub">后台维护事项 → 活动核对 → 发布资料及登记验收。客户侧跟进进展、经营与交付。</p><div class="actions">'+button('缩小','zoom','-.12')+button('放大','zoom','.12')+button('适合宽度','fit')+'</div><div class="boardview"><div class="board">'+rows+'</div></div>',true);
 applyZoom();const vp=$('.boardview');vp.scrollTo(boardX,boardY);
 let drag=null;vp.onpointerdown=ev=>{if(ev.pointerType==='mouse'&&!ev.target.closest('button'))drag=[ev.clientX,ev.clientY,vp.scrollLeft,vp.scrollTop]};vp.onpointermove=ev=>{if(drag&&ev.buttons)vp.scrollTo(drag[2]+drag[0]-ev.clientX,drag[3]+drag[1]-ev.clientY)};vp.onpointerup=()=>drag=null;vp.onscroll=()=>{boardX=vp.scrollLeft;boardY=vp.scrollTop};
}
function applyZoom(){if($('.board'))$('.board').style.zoom=zoom}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;const v=b.dataset.val||'';
 if(b.dataset.act==='taskAssetEdit'&&team()){changeAssetLinks(v);return}
 if(studioActions(b.dataset.act,v)||calendarAction(b.dataset.act,v)||segmentAction(b.dataset.act,v)||customerAction(b.dataset.act,v)||assetAction(b.dataset.act,v)||workspaceAction(b.dataset.act,v))return;
 switch(b.dataset.act){
 case 'close':close();break;case 'page':if(v==='data'){dashboardRange=dashboardPreset('today');storeFilter=eventFilter='全部'}go(v);break;case 'roles':roleDialog();break;
 case 'task':taskDetail(v);break;case 'event':eventDetail(v);break;case 'doc':documentDetail(v);break;case 'version':documentDetail(...v.split('|'));break;case 'order':orderDetail(v);break;
 case 'editdoc':editDoc(v);break;case 'receipt':receipt(...v.split('|'));break;case 'help':help();break;case 'board':board();break;case 'jump':setRole(...v.split('|'));break;
 case 'zoom':zoom=Math.max(.36,Math.min(1.4,zoom+Number(v)));applyZoom();break;case 'fit':zoom=Math.max(.36,Math.min(1.3,$('.boardview').clientWidth/1740));applyZoom();break;
 case 'editEvent':editEvent(v);break;case 'newTask':newTask(v);break;
 case 'submissionDetail':{const [id,index]=v.split('|');deliveryDetail(id,Number(index));break}
 case 'archivedImage':{
  const [id,num]=v.split('|'),snapshot=visibleDocs().find(d=>d.id===id)?.versions.find(x=>x.v===Number(num))?.snapshot;
  if(snapshot)exportReportImage(snapshot).catch(()=>toast('长图生成失败，请重试'));
  break;
 }
 case 'archiveDelivery':if(team()&&SERVICE_MONTHS.includes(v)){docMonth=v;go('delivery')}break;
 case 'orderConflict':orderConflict(v);break;
 case 'reportDetail':if(team()){const r=reportContent(page);go('data/report/'+[r.from,r.to,r.end,reportView.store].map(encodeURIComponent).join('~'))}break;
 case 'dashboardMonthDetail':dashboardRange=dashboardPreset('month');storeFilter=eventFilter='全部';go('data');break;
 case 'dashboardPeriod':
  if(v==='custom'){
   dialog('自定义统计周期',formMarkup('dashboardRangeForm','','<label class="formlabel">开始日期<input type="date" required name="from" value="'+e(dashboardRange.from)+'"></label><label class="formlabel">结束日期<input type="date" required name="to" value="'+e(dashboardRange.to)+'"></label>','应用日期'));
  }else{dashboardRange=dashboardPreset(v);render()}
  break;
 case 'eventStats':eventFilter=v;go('data');break;
 case 'deliveryItem':deliveryDetail(v);break;case 'submitDelivery':submitDelivery(v);break;case 'reviewDelivery':reviewDelivery(v);break;
 case 'newService':newService(v);break;case 'serviceDetail':serviceDetail(v);break;case 'serviceAdvance':advanceService(v);break;
 case 'serviceIssue':serviceIssue(v);break;case 'serviceResolve':serviceResolve(v);break;case 'serviceHandoff':serviceHandoff(v);break;case 'serviceOrder':linkedServiceOrder(v);break;
 case 'attribute':editAttribution(v);break;case 'newDocument':newDocument();break;case 'signal':signalDetail(v);break;case 'newSignal':newSignal();break;case 'exportDemo':exportDemo();break;
 case 'batch':batchDetail(v);break;
 case 'applybatch':if(team()){const additions=importPlan(v).filter(p=>!p.duplicated);for(const p of additions)state[p.target].push({...p.row});state.batches[v]='12 月 18 日 · 已核对';save();render();batchDetail(v);toast('已写入 '+additions.length+' 条模拟记录')}break;
 case 'resetAsk':if(!team())break;dialog('还原本机演示？','<p>将清除本原型中编辑的事项、服务记录、草稿、发布版本和导入批次，恢复最初样例。</p><div class="actions">'+button('保留当前记录','close')+button('确认还原','reset','','btn')+'</div>');break;
 case 'reset':if(!team())break;state=completeSeed(seed());save();setRole(CLIENT);toast('已还原演示样例');break;
 }
});
document.addEventListener('change',ev=>{
 if(ev.target.name==='sourceDoc'&&ev.target.form?.id==='scheduleForm'){
  const box=ev.target.form.querySelector('[data-new-content]');box.hidden=!!ev.target.value;
  for(const input of box.querySelectorAll('input,textarea'))input.disabled=box.hidden;
  return;
 }
 if(team()&&ev.target.name==='labelGroupFilter'){tagView.group=ev.target.value;tagView.query='';render();return}
 if(team()&&ev.target.id==='reportDate'){if(ev.target.value&&ev.target.validity.valid)reportView.date=ev.target.value;render();return}
 if(ev.target.name==='role'){loginChoice=ev.target.value;$('#roleHint').textContent=roleHint(loginChoice);$('#enterRole').innerHTML=(loginChoice===TEAM?'进入团队后台':'模拟微信登录')+' '+ic('arrow');return}
 if(ev.target.name==='outcome'&&['serviceAdvance','serviceResolve'].includes(ev.target.form?.id)){serviceOutcomeChanged();return}
 const key=ev.target.dataset.filter;if(!key)return;const v=ev.target.value;
 const calendarFilters={calStore:'store',calEvent:'event',calOwner:'owner'};
 if(calendarFilters[key]){calendarState[calendarFilters[key]]=v;render();return}
 if(key==='reportStore'&&team()){reportView.store=v;render();return}
 const assetKey={assetCategory:'category',assetStatus:'status'}[key];
 if(assetKey&&assetFilters[page]){assetFilters[page][assetKey]=v;render();return}
 if(key.startsWith('p-')){peopleFilter[key.slice(2)]=v;render();return}
 if(key==='catalog'){catalogFilter=v;render();return}
 if(key==='contentEvent'){contentFilter=v;render();return}
 if(updateServiceFilters(key,v)){render();return}
 if(key==='store')storeFilter=v;if(key==='event')eventFilter=v;if(key==='docMonth')docMonth=v;render();
});
document.addEventListener('submit',ev=>{
 const form=ev.target;ev.preventDefault();const fields=new FormData(form),val=k=>String(fields.get(k)||'').trim();
 if(form.id==='roleForm'){setRole(val('role'));return}
 if(form.id==='dashboardRangeForm'){
  const from=val('from'),to=val('to');
  if(!validDemoDate(from)||!validDemoDate(to)||from>to)return formError(form,'请选择有效日期，结束日期须等于或晚于开始日期。');
  dashboardRange={mode:'custom',from,to};close();render();return;
 }
 if(!team()){clientConfirmation(form,val);return}
 if(form.id==='orderConflictForm'){resolveOrderConflict(form,val);return}
 if(form.id==='taskAssetsForm'){
  const t=state.tasks.find(t=>t.id===form.dataset.id);if(!t)return;
  t.assets=fields.getAll('assets').filter(key=>projectAssets().some(a=>a[0]===key));save();render();taskDetail(t.id);return;
 }
 if(form.id==='studioEventMedia'){
  const a=studioMedia(val('asset')),event=form.dataset.event;if(a&&EVENT_NAMES.includes(event)){a.events=[...new Set([...(a.events||[]),event])];save();studioAssetList(event)}return;
 }
 if(form.id==='studioMove'){studioMoveSubmit(form,val);return}
 if(form.id==='studioForm'){studioSubmit(form,ev.submitter);return}
 if(form.id==='reportForm'){reportSubmit(form,ev.submitter);return}
 if(segmentSubmit(form,fields,val)||customerSubmit(form,fields,val)||assetSubmit(form,val)||workspaceSubmit(form,fields,val)||updateServiceForm(form,val)||updateModule(form,fields,val))return;
 if(form.id==='taskForm'){
 const t=state.tasks.find(x=>x.id===form.dataset.id);
 if(!val('note')||!val('owner')||(val('status')==='已完成'&&(!val('by')||!val('evidence')))){form.querySelector('.notice').textContent='请填写责任岗位和结论。完成事项还需填写核实人和依据。';return}
 if((t.status!=='待确认'&&val('status')==='待确认')||t.note!==val('note')||confirmationTarget(t)!==val('confirmRole')||t.impact&&t.impact!==val('impact')||t.pub!==fields.has('pub'))t.confirmRevision=(t.confirmRevision||0)+1;
 if(t.status!==val('status'))t.completedOn=val('status')==='已完成'?calendarToday:'';
 Object.assign(t,{due:val('due')||(calendarDate(t.due)?'待排期':t.due||'待排期'),time:val('due')?val('time'):'',status:val('status'),owner:val('owner'),note:val('note'),confirmedBy:val('by'),evidence:val('evidence'),pub:fields.has('pub')});t.confirmRole=val('confirmRole');if(t.decision)t.impact=val('impact');save();close();render();toast('事项已保存');
 }else if(form.id==='docForm'){
 const d=state.docs.find(x=>x.id===form.dataset.id),body=val('body');if(!body){form.querySelector('.notice').textContent='请填写成果正文。';return}
 if(ev.submitter?.name==='publish'){
  if(!validDemoDate(val('date'))||val('date')<(d.versions.at(-1)?.date||'')){form.querySelector('.notice').textContent='请填写有效日期，且为上一版发布当日或之后。';return}
  d.versions.push({v:(d.versions.at(-1)?.v||0)+1,body,date:val('date'),month:val('month'),receipt:'待反馈'});
  d.draft=null;d.draftMonth=null;d.draftDate=null;toast('新版本已发布到客户看板');
 }else{
  d.draft=body;d.draftMonth=val('month');d.draftDate=val('date');toast('草稿已保存，仅团队可见');
 }
 save();render();documentDetail(d.id);
 }else if(form.id==='receiptForm'){
 if(!val('proof'))return;const d=state.docs.find(x=>x.id===form.dataset.id),v=d.versions.find(x=>x.v===Number(form.dataset.version));v.receipt=val('result')+' · '+val('proof');save();render();documentDetail(d.id,v.v);toast('反馈已登记到 V'+v.v);
 }
});
window.addEventListener('storage',ev=>{if(ev.key===KEY&&ev.newValue){try{state=completeSeed(JSON.parse(ev.newValue));close();render()}catch{}}});
navigate();
if(memory)toast('当前浏览器仅在本次打开期间保留操作');
