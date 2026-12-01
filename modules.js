const SERVICE_MONTHS = ['2026-12','2027-01','2027-02'];
const EVENT_NAMES = ['双旦','春节'];
const DELIVERY_PLAN = {
 '2026-12': ['启动及双旦',[
  ['授权及门店配合清单','列出双方负责人、可用账号和试点门店配合事项。'],
  ['首批货盘和礼单','核对商品、价格与寄送范围。','gift'],
  ['扫码引导与企微承接','核对来源标识、门店话术及接待交班。','sop'],
  ['首笔订单链路验证','记录扫码、咨询、下单、收款、履约及退款各环节的验证方式。','order-proof'],
  ['双旦策划及执行记录','保留当月策划、上线条件和实际执行记录。','report']
 ]],
 '2027-01': ['复购及春节准备',[
  ['双旦复盘','汇总活动执行、真实参与与可归因成交。','dec-review'],
  ['顾客分层与回访','提供分层规则、回访记录和待跟进清单。'],
  ['二单复购','提供二单跟进流程及试行结果。'],
  ['春节礼单与活动方案','核对已确认的备货、排班、发货和截单规则。','spring-plan']
 ]],
 '2027-02': ['春节运营与移交',[
  ['春节运营与复盘','核对履约、三单权益、回店和后续联系。','spring-review'],
  ['未结售后','列明状态、责任人、解决期限及接手人。'],
  ['期末移交','核对资料、数据、账号权限、可维护配置和接手人员。','handover']
 ]]
};
const CONNECTIONS = [
 ['个人微信登录','使用品牌和门店身份进入','账号主体、服务号网页授权与域名'],
 ['企微客户联系','去重、来源归因和客户新增模拟导入','授权应用、成员可见范围和来源字段'],
 ['收银或商城','收款、退款和待归因订单模拟核对','收款主体、供应商、业务单号和账单样本'],
 ['履约与售后','按模拟运单、自提凭证和售后回执手工登记','确认仓配岗位、物流或门店系统、核销凭证与售后回执来源'],
 ['顾客与订单关联','首单至三单、回店核销和公开分享按样例展示','稳定顾客标识、核销记录和可追踪带新入口'],
 ['正式环境与移交','工作、版本和回执保存在浏览器，可导出样例','PostgreSQL、服务端权限、私有文件存储、备份和部署账号'],
 ['项目读取接口','从活动、事项、经营与月度交付跳转同一记录','正式环境的只读 API 和调用授权']
];

function completeSeed(data) {
 if (!data.events) {
  data.events = {
   双旦:{title:'双旦城市分享礼',stage:'筹备中',owner:'活动运营',dates:'12 月筹备 · 元旦后复盘',stores:['南京','合肥'],goods:'城市分享礼、旅行伴手礼',rule:'首批寄送范围以品牌方确认结果为准。',review:'',required:['shipping','shift','cash','entry']},
   春节:{title:'春节礼赠与回店',stage:'待筹备',owner:'活动运营',dates:'1 月备货 · 2 月执行',stores:['南京','合肥'],goods:'待确认年礼及可寄送商品',rule:'春节截单时间、门店班次和权益核销规则待确认。',review:'',required:['spring','entry','cash']}
  };
  const extras = [
   ['crm','核对新客与存量顾客分层',0,'项目运营','按来源、已购或未购、异地或同城核对顾客档案。'],
   ['member','验证会员权益与取消流程',0,'会员运营','核对领取、回店查验和取消后的记录。'],
   ['first-order','完成首笔订单与售后演练',0,'运营与仓配','记录收款、寄送或自提、退款及跟进岗位。'],
   ['reorder','试行二单复购跟进',1,'企微顾问','签收后回访并核对同款补买需求。'],
   ['return','试行三单权益与回店核销',1,'门店运营','确认权益后记录邀请、预约及实际核销。'],
   ['handover','准备期末资料与权限移交',3,'项目负责人','核对导出、账号接管、维护资料和未结事项。']
  ];
  for (const [id,title,group,owner,note] of extras) {
   data.tasks.push({id,title,group:groups[group],owner,note,event:id==='handover'?'项目共用':'双旦 / 春节',store:'全部',due:'待排期',status:'未开始',pub:true,evidence:'',confirmedBy:''});
  }
  Object.assign(data.tasks.find(t=>t.id==='shipping'),{decision:'业务确认', impact:'双旦礼单发布、门店咨询和寄送安排'});
  data.tasks.push({id:'spring-window',title:'确认春节物流截单与变更安排',owner:'品牌仓配负责人',group:groups[3],event:'春节',store:'全部',status:'待确认',note:'核定可正常寄送的最后日期、恢复日期和门店自提替代方式。',due:'01.20',pub:true,evidence:'',confirmedBy:'',decision:'变更',impact:'春节档期、商品承诺及门店接待话术'});
  data.events.春节.required.push('spring-window');
 }
 if (!data.delivery) {
  data.delivery = {};
  for (const [month,[,items]] of Object.entries(DELIVERY_PLAN)) {
   data.delivery[month] = items.map(([title,requirement,suggested],index)=>({id:month+'-'+index,title,requirement,suggested,submissions:[]}));
  }
  const drafts = [
   ['order-proof','首笔订单链路验证记录','扫码和咨询已演练，待补充核款、履约和退款凭据。'],
   ['dec-review','双旦执行复盘','待汇总有效新增、归因成交、退款与履约。'],
   ['spring-plan','春节礼单与活动方案','待纳入商品、门店、物流截单与自提安排。'],
   ['spring-review','春节运营复盘','待记录回店、权益核销和订单履约。'],
   ['handover','期末资料与权限移交清单','待确认资料接收人、账号权限、未结任务及交接日期。']
  ];
  for(const [id,title,draft] of drafts) data.docs.push({id,title,draft,store:'全部',owner:'项目运营',versions:[]});
 }
 if (!data.signals) {
  data.signals = [
   {kind:'首单',id:'L01',store:'南京',event:'双旦',date:'2026-12-13',proof:'样例订单 D1002，门店自提。'},
   {kind:'二单复购',id:'L02',store:'南京',event:'双旦',date:'2026-12-17',proof:'同一演示顾客签收回访后补买。'},
   {kind:'回店核销',id:'L03',store:'合肥',event:'双旦',date:'2026-12-17',proof:'企微邀请后到店，体验凭证已核销。'},
   {kind:'公开分享带新',id:'L04',store:'南京',event:'双旦',date:'2026-12-17',proof:'带来源的分享入口关联一条有效新增样例。'}
  ];
 }
 if (!data.services) data.services=seedServices();
 if(!data.docs.some(d=>d.id==='metrics'))data.docs.push({id:'metrics',title:'经营指标与来源核对口径',owner:'项目运营',store:'全部',draft:null,versions:[{v:1,date:'2026-12-12',month:'2026-12',receipt:'待反馈',body:'有效新增按有效接待标记与顾客标识去重。活动参与以实际登记为准。线上净成交按所选订单实收扣除已关联退款。活动归因以订单与活动对应凭证为依据。来源不清的订单保留待核。'}]});
 return upgradeWorkspace(data);
}

function field(label,name,value='',options={}) {
 let control;
 if (options.choices) control='<select name="'+name+'">'+options.choices.map(choice=>{
  const [key,title]=Array.isArray(choice)?choice:[choice,choice];
  return '<option value="'+e(key)+'" '+(key===value?'selected':'')+'>'+e(title)+'</option>';
 }).join('')+'</select>';
 else if (options.multiline) control='<textarea name="'+name+'" '+(options.required?'required':'')+'>'+e(value)+'</textarea>';
 else control='<input name="'+name+'" value="'+e(value)+'" '+(options.required?'required':'')+'>';
 return '<label class="formlabel">'+e(label)+control+'</label>';
}
function formMarkup(id,key,fields,label){
 return '<form id="'+id+'" data-id="'+e(key)+'">'+fields+'<p class="notice" role="alert"></p><button class="btn">'+label+'</button></form>';
}
function eventConditions(event){
 return event.required.map(id=>state.tasks.find(t=>t.id===id)).filter(Boolean);
}
function eventStatus(event){
 const conditions=eventConditions(event).filter(t=>allowed(t.store));
 if(!conditions.length)return role===STORE?'本店暂无已核定条件':'待核定上线条件';
 const open=conditions.filter(t=>t.status!=='已完成').length;
 if(role===STORE)return !event.stores.includes('南京')?'本店未参与':open?'本店 '+open+' 项待落实':'本店准备就绪';
 return open ? open+' 项待落实' : '上线条件已齐备';
}
function activityDirectory(){
 return panel('活动记录',EVENT_NAMES.map(name=>{const a=state.events[name];
 return entry(a.title,activityDates(a)+' · '+a.owner,tag(eventStatus(a)),'event',name);
 }).join(''));
}
function activityDetail(name){
 const a=state.events[name];
 if(!a)return;
 const conditions=eventConditions(a).filter(t=>visibleTasks().includes(t));
 const related=visibleTasks().filter(t=>t.event.includes(name)&&!a.required.includes(t.id));
 const matchingIds=name==='双旦'?['gift','sop','store','report','order-proof','dec-review']:['spring-plan','spring-review'];
 const planDocs=state.editorial.filter(i=>i.events.includes(name)).map(i=>i.doc);
 const files=visibleDocs().filter(d=>(team()||d.versions.length)&&(d.event===name||matchingIds.includes(d.id)||planDocs.includes(d.id)));
 dialog(a.title,'<div class="inline">'+tag('整体活动 · '+a.stage)+tag(eventStatus(a))+'</div><dl class="details">'+
 info('计划起止',a.start?a.start+' 至 '+a.end:'待排期')+info('档期说明',a.dates)+info('负责人',a.owner)+info('参与门店',a.stores.filter(allowed).join('、')||'当前门店未参与')+
 info('活动货盘',a.goods)+info('规则与履约',a.rule)+info('执行及复盘',a.review||'待记录')+'</dl>'+
 '<h3>上线条件</h3>'+(conditions.map(taskRow).join('')||empty('暂无可见条件'))+
 '<h3>其他关联工作</h3>'+(related.map(taskRow).join('')||empty('暂无关联工作'))+
 '<h3>活动资料</h3>'+(files.map(d=>entry(d.title,d.versions.length?'V'+d.versions.at(-1).v:'内部草稿','','doc',d.id)).join('')||empty('暂无已发布活动资料'))+
 '<div class="actions">'+(team()?button('维护活动','editEvent',name,'btn'):'')+button('查看活动经营数据','eventStats',name)+button('查看活动日历','calEventOpen',name)+(team()?button('打开运营执行','opsEvent',name):'')+'</div>');
}
function editEvent(name){
 const a=state.events[name];if(!team()||!a)return;
 const links=state.tasks.filter(t=>t.event.includes(name));
 dialog('维护 · '+a.title,formMarkup('eventForm',name,
 field('活动名称','title',a.title,{required:true})+field('负责人','owner',a.owner,{required:true})+
 field('档期说明','dates',a.dates,{required:true})+calendarInput('开始日期','start','date',a.start)+calendarInput('结束日期','end','date',a.end)+
 field('活动阶段','stage',a.stage,{choices:['待筹备','筹备中','执行中','待复盘','已复盘']})+
 '<fieldset><legend>参与门店</legend>'+stores.map(s=>'<label class="check"><input name="stores" type="checkbox" value="'+s+'" '+(a.stores.includes(s)?'checked':'')+'>'+s+'样例店</label>').join('')+'</fieldset>'+
 field('货盘','goods',a.goods,{multiline:true})+field('规则与履约','rule',a.rule,{multiline:true})+
 '<fieldset><legend>上线条件</legend>'+links.map(t=>'<label class="check"><input name="required" type="checkbox" value="'+e(t.id)+'" '+(a.required.includes(t.id)?'checked':'')+'>'+e(t.title)+'</label>').join('')+'</fieldset>'+
 field('执行及复盘','review',a.review,{multiline:true}),'保存活动'));
}
function decisionsPage(){
 const items=visibleTasks().filter(t=>t.decision);
 return head('决策与变更','团队后台 · 确认依据与工作影响')+
 panel('决策记录',items.map(t=>entry(t.title,t.decision+' · '+t.owner+' · '+t.due,tag(taskDisplayStatus(t)),'task',t.id)).join(''),button('新建决策或变更','newTask','decision','btn'));
}
function newTask(mode){
 if(!team())return;
 const decision=mode==='decision';
 dialog(decision?'新建决策或变更':'新建工作事项',formMarkup('newTaskForm',mode,
 field('事项名称','title','',{required:true})+field('负责岗位','owner','',{required:true})+
 (decision?field('记录类型','decision','业务确认',{choices:['业务确认','变更']}):field('工作归属','group',mode==='calendar'?(calendarState.event===ANY?groups[1]:groups[2]):groups.includes(workFilter)?workFilter:groups[0],{choices:groups}))+
 field('关联活动','event',mode==='calendar'?(calendarState.event===ANY?'项目共用':calendarState.event):'双旦',{choices:['项目共用','双旦','春节','双旦 / 春节']})+
 field('适用门店','store',mode==='calendar'?calendarState.store:'全部',{choices:['全部',...stores]})+calendarInput('计划截止日','due','date',mode==='calendar'?calendarState.date:'')+calendarInput('截止时间','time','time','')+
 field('待处理内容','note','',{required:true,multiline:true})+
 (decision?field('影响的工作','impact','',{required:true}):'')+
 '<label class="check"><input type="checkbox" name="pub">同步到客户进展</label>','建立事项'));
}
function lastSubmission(item){return item?.submissions.at(-1)}
function submissionDoc(sub){return sub&&visibleDocs().find(d=>d.id===sub.doc)}
function deliveryStatus(item){
 const last=item?.submissions.findLast(sub=>submissionDoc(sub));
 return last?.status||'待提交';
}
function deliveryPage(){
 const items=state.delivery[docMonth];
 const accepted=items.filter(item=>deliveryStatus(item)==='已验收').length;
 return head('月度验收',team()?'团队后台 · 交付清单与回执':'正式交付 · 服务月')+
 '<div class="filters">'+select('服务月','docMonth',SERVICE_MONTHS,docMonth)+'</div>'+
 panel(DELIVERY_PLAN[docMonth][0],items.map(item=>entry(item.title,item.requirement,tag(deliveryStatus(item)),'deliveryItem',item.id)).join(''),tag(accepted+' / '+items.length+' 项已验收'));
}
function findDelivery(id){return state.delivery[id.slice(0,7)]?.find(item=>item.id===id)}
function deliveryDetail(id,index){
 const item=findDelivery(id);if(!item)return;
 const selected=index===undefined?null:item.submissions[index];
 if(index!==undefined&&!submissionDoc(selected))return;
 const history=selected?[selected]:item.submissions.filter(sub=>submissionDoc(sub));
 const last=history.at(-1),current=!selected||selected===lastSubmission(item);
 const review=team()&&current&&last?.status==='待验收';
 const submit=team()&&current&&(!last||last.status==='需补正');
 dialog(item.title,'<p class="sheettext">'+e(item.requirement)+'</p>'+tag(selected?selected.status:deliveryStatus(item))+
 '<h3>提交记录</h3>'+(history.length?history.slice().reverse().map(sub=>{
  const doc=submissionDoc(sub);
  return '<div class="submission">'+entry(doc.title,'V'+sub.version+' · '+sub.date,tag(sub.status),'version',sub.doc+'|'+sub.version)+
  '<dl class="details">'+info('验收人',sub.reviewer)+info('验收日期',sub.receiptDate||'待反馈')+info('验收回执',sub.receipt||'待反馈')+'</dl></div>';
 }).join(''):empty('暂无可查的提交件'))+
 '<div class="actions">'+(submit?button(last?'补正重提':'提交验收','submitDelivery',id,'btn'):'')+
 (current?confirmSubmissionPanel(item):'')+(selected?button('查看该项完整提交记录','deliveryItem',id):'')+(review?button('登记验收结果','reviewDelivery',id,'btn'):'')+button(team()?'打开成果维护':'打开资料与交付','page','docs')+'</div>');
}
function submitDelivery(id){
 const item=findDelivery(id),last=lastSubmission(item);
 if(!team()||!item||(last&&last.status!=='需补正'))return;
 const choices=visibleDocs().flatMap(d=>d.versions.filter(v=>!item.submissions.some(sub=>sub.doc===d.id&&sub.version===v.v)).map(v=>[d.id+'|'+v.v,d.title+' · V'+v.v]));
 const suggested=choices.filter(c=>c[0].startsWith(item.suggested+'|')).at(-1)?.[0]||'';
 dialog('提交验收 · '+item.title,formMarkup('deliveryForm',id,
 field('正式成果版本','version',suggested,{choices:[['','请选择已发布版本'],...choices]})+
 field('验收人','reviewer',last?.reviewer||'',{required:true})+field('可在微信确认的身份','confirmRole',last?.confirmRole||'品牌负责人',{choices:['品牌负责人','门店负责人','团队登记线下回执']})+
 field('提交日期（演示）','date',id.startsWith('2026-12')?'2026-12-18':id.slice(0,7)+'-28',{required:true}),'提交验收'));
}
function reviewDelivery(id){
 const item=findDelivery(id),last=lastSubmission(item);
 if(!team()||last?.status!=='待验收')return;
 dialog('登记验收 · '+item.title,formMarkup('deliveryReviewForm',id,
 field('验收结论','status','已验收',{choices:['已验收','需补正']})+
 field('确认人及回执依据','receipt','',{required:true,multiline:true})+
 field('验收日期（演示）','date',last.date,{required:true}),'保存验收结果'));
}
function editAttribution(id){
 const order=state.orders.find(item=>item.id===id);
 if(!team()||!order)return;
 dialog('核对活动归因 · '+id,formMarkup('attributionForm',id,
 '<p class="sub">按业务订单、活动来源或核销记录核对。保存后重算活动归因成交。</p>'+
 field('归因结果','event',order.event,{choices:['待归因','日常',...EVENT_NAMES]})+
 field('核对依据','proof',order.attributionProof||'',{required:true,multiline:true}),'保存归因'));
}
function newDocument(){
 if(!team())return;
 dialog('新建文档成果',formMarkup('newDocumentForm','',
 field('成果名称','title','',{required:true})+field('资料类别','category','结果与交付',{choices:['SOP 与口径','结果与交付']})+field('维护岗位','owner','',{required:true})+
 field('可见门店','store','全部',{choices:['全部',...stores]})+
 field('关联活动','event','项目共用',{choices:['项目共用',...EVENT_NAMES]})+
 field('归属服务月','month',docMonth,{choices:SERVICE_MONTHS})+
 field('草稿正文','draft','',{required:true,multiline:true}),'建立草稿'));
}
function contactChannel(row){
 return row.source||(row.event==='日常'?'企微日常接待':Number(row.id.slice(1))%3===0?'公域内容入口':'门店扫码');
}
function sourcePanel(settings){
 const contacts=scopeRows(state.contacts,settings).filter(c=>c.valid);
 const coverage=sourceCoverage('wecom',settings.store,settings.from,settings.to);
 const channels=['门店扫码','公域内容入口','企微日常接待'];
 const groups=channels.map(channel=>{
  const count=new Set(contacts.filter(c=>contactChannel(c)===channel).map(c=>c.id)).size;
  return '<div><small>'+channel+'</small><b>'+coveredValue(count,coverage)+'</b></div>';
 }).join('');
 return panel('公域与门店引流','<div class="summary">'+groups+'</div><p class="sub">以模拟企微来源标识查看有效新增，公开分享回流在下方按证据单独核对。</p>');
}
function linksPanel(settings){
 const rows=scopeRows(state.signals,settings);
 const kinds=['首单','二单复购','三单权益','回店核销','公开分享带新'];
 const counts=kinds.map(kind=>{
  const count=rows.filter(row=>row.kind===kind).length;
  return '<div><small>'+kind+'</small><b>'+(count||'待验证')+'</b></div>';
 }).join('');
 return panel('复购、回店与分享带新','<p class="sub">按已登记的模拟链路证据展示。每条记录对应一次已核对的动作。</p><div class="summary">'+counts+'</div>'+
 (rows.map(row=>entry(row.kind,row.store+' · '+row.date+' · '+row.event,'','signal',row.id)).join('')||empty('当前筛选暂无链路证据')),
 team()?button('登记样例证据','newSignal','','btn light'):'');
}
function signalDetail(id){
 const row=state.signals.find(s=>s.id===id&&allowed(s.store));if(!row)return;
 dialog(row.kind,'<dl class="details">'+info('记录编号',row.id)+info('门店与活动',row.store+' · '+row.event)+info('业务日期',row.date)+info('核对依据',row.proof)+'</dl>');
}
function newSignal(){
 if(!team())return;
 dialog('登记样例证据',formMarkup('signalForm','',
 field('动作','kind','首单',{choices:['首单','二单复购','三单权益','回店核销','公开分享带新']})+
 field('门店','store',storeFilter==='全部'?'南京':storeFilter,{choices:stores})+
 field('活动','event',eventFilter==='全部'?'双旦':eventFilter,{choices:[...EVENT_NAMES,'日常']})+
 field('业务日期','date',dashboardRange.to,{required:true})+
 field('来源凭证编号','proofId','',{required:true})+field('核对依据','proof','',{required:true,multiline:true}),'登记证据'));
}
function scopePage(){
 const rows=[
  ['运营日历','按周或月对照活动档期、内容排期和工作事项，打开原记录执行或确认。','打开运营日历','calendar',TEAM],
  ['私域运营 · 用户、活动与内容','查看待办、筛选活动人群，按资料版本跟进并登记发布。','进入用户列表','users',TEAM],
  ['运营报告','按日、周、月核对客户预览，导出运营长图。','进入日报','daily',TEAM],
  ['资产中心','按用户、系统和知识资产查找档案、配置与项目文档。','打开资产中心','assets',TEAM],
  ['微信进入与门店范围','品牌负责人看项目，店长看本店与共用记录。','进入项目进展','home',CLIENT],
  ['工作目录','按私域能力建设、私域日常运营、专项活动运营、项目协同与验收维护事项。','打开工作事项','work',TEAM],
  ['顾客服务流程 · 私域日常运营','从企微添加、咨询和下单到履约、回访与异常处理，按一条服务记录交接。','查看服务台账','work/operations/service',TEAM],
  ['专项活动运营 · 工作目录','双旦、春节各有一条活动记录，引用同一工作目录里的任务及决策。','查看分类','work/campaigns',TEAM],
  ['决策与变更','登记责任、影响范围、结论和依据，发布后影响活动条件。','打开决策与变更','decisions',TEAM],
  ['企微、收银与经营链路','预览和导入模拟数据，核对去重、退款和活动归因。','打开数据核对','sync',TEAM],
  ['经营结果','按门店、月份与活动查看经营数据，查已登记的复购、回店和带新证据。','打开经营数据','data',CLIENT],
  ['文档成果','保存草稿、按服务月发布版本、查看原提交版。','打开成果维护','docs',TEAM],
  ['月度验收与期末移交','按三个月查交付项，绑定发布版本、登记回执、补正重提。','打开月度验收','delivery',TEAM]
 ];
 return head('原型功能与接入清单','评审入口 · 首期范围')+
 panel('可操作模块',rows.map(([title,detail,action,p,r])=>entry(title,detail,'<span class="tag done">'+action+'</span>','jump',r+'|'+p)).join(''))+
 panel('正式接入条件',CONNECTIONS.map(([title,demo,required])=>'<div class="scope-row"><strong>'+title+'</strong><div><small>原型可体验</small><p>'+demo+'</p><small>正式接入需要</small><p>'+required+'</p></div></div>').join(''),button('导出演示记录','exportDemo','','btn light'));
}
function exportDemo(){
 if(!team())return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download='可可主角-模拟运营记录.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function formError(form,message){form.querySelector('.notice').textContent=message;return true}
function updateModule(form,fields,val){
 const id=form.dataset.id;
 if(form.id==='eventForm'){
  const a=state.events[id],required=fields.getAll('required'),selectedStores=fields.getAll('stores');
  if(!['title','owner','dates'].every(k=>val(k))||!selectedStores.length)
   return formError(form,'请填写名称、负责人、档期，并至少选择一家门店。');
  if((val('start')||val('end'))&&(!validDemoDate(val('start'))||!validDemoDate(val('end'))||val('start')>val('end')))return formError(form,'请填写完整且顺序正确的活动起止日期，或将两项留空待排期。');
  if(val('stage')==='执行中'&&(!required.length||required.some(link=>state.tasks.find(t=>t.id===link)?.status!=='已完成')))
   return formError(form,'切换为执行中前，请先完成所选上线条件。');
  if(val('stage')==='已复盘'&&!val('review'))
   return formError(form,'请填写执行结果和复盘结论。');
  Object.assign(a,{title:val('title'),owner:val('owner'),dates:val('dates'),start:val('start'),end:val('end'),stage:val('stage'),stores:selectedStores,goods:val('goods'),rule:val('rule'),review:val('review'),required});
  save();render();activityDetail(id);toast('活动已更新');return true;
 }
 if(form.id==='newTaskForm'){
  const isDecision=id==='decision';
  if(!['title','owner','note',...(isDecision?['impact']:[])].every(k=>val(k)))return formError(form,'请补齐事项信息。');
  const taskId='W-'+crypto.randomUUID();
  state.tasks.push({id:taskId,title:val('title'),owner:val('owner'),group:isDecision?groups[3]:val('group'),event:val('event'),store:val('store'),due:val('due')||'待排期',time:val('due')?val('time'):'',note:val('note'),pub:fields.has('pub'),status:isDecision?'待确认':'未开始',confirmedBy:'',evidence:'',decision:val('decision'),impact:val('impact')});
  save();render();taskDetail(taskId);toast('事项已建立');return true;
 }
 if(form.id==='deliveryForm'||form.id==='deliveryReviewForm'){
  const item=findDelivery(id),last=lastSubmission(item),date=val('date');
  if(!validDemoDate(date))return formError(form,'请输入有效日期，例如 2026-12-18。');
  if(form.id==='deliveryForm'){
   const [doc,version]=val('version').split('|');
   const source=visibleDocs().find(d=>d.id===doc)?.versions.find(v=>v.v===Number(version));
   if(val('confirmRole')==='门店负责人'&&visibleDocs().find(d=>d.id===doc)?.store==='全部')return formError(form,'门店确认须选择归属具体门店的成果版本。');
   if(!source||!val('reviewer'))return formError(form,'请选择已发布版本，并填写验收人。');
   if(date<source.date||date<(last?.receiptDate||''))return formError(form,'提交日期须在成果发布和上次验收反馈当日或之后。');
   if(last&&last.status!=='需补正')return formError(form,'当前提交已有验收记录。');
   if(item.submissions.some(sub=>sub.doc===doc&&sub.version===Number(version)))return formError(form,'请选择新的补正版本。');
   item.submissions.push({doc,version:Number(version),confirmRole:val('confirmRole'),reviewer:val('reviewer'),date,status:'待验收',receipt:'',receiptDate:''});
  }else{
   if(last?.status!=='待验收'||!val('receipt'))return formError(form,'请填写实际确认人及回执依据。');
   if(date<last.date)return formError(form,'验收日期须为提交当日或之后。');
   Object.assign(last,{status:val('status'),receipt:val('receipt'),receiptDate:date});
  }
  save();render();deliveryDetail(id);toast(form.id==='deliveryForm'?'已提交验收':'验收结果已登记');return true;
 }
 if(form.id==='newDocumentForm'){
  if(!['title','owner','draft'].every(k=>val(k)))return formError(form,'请填写成果名称、维护岗位和草稿正文。');
  const docId='F-'+crypto.randomUUID();
  state.docs.push({id:docId,title:val('title'),category:val('category'),owner:val('owner'),store:val('store'),event:val('event'),draftMonth:val('month'),draft:val('draft'),versions:[]});
  save();render();editDoc(docId);toast('成果草稿已建立');return true;
 }
 if(form.id==='attributionForm'){
  const order=state.orders.find(item=>item.id===id);
  if(!order||!val('proof'))return formError(form,'请补充核对依据。');
  order.event=val('event');order.attributionProof=val('proof');
  save();render();orderDetail(id);toast('活动归因已更新');return true;
 }
 if(form.id==='signalForm'){
  if(!validDemoDate(val('date'))||!SERVICE_MONTHS.includes(val('date').slice(0,7))||!val('proofId')||!val('proof'))return formError(form,'请填写首期内的业务日期、凭证编号及核对依据。');
  if(state.signals.some(row=>row.id===val('proofId')))return formError(form,'该凭证编号已登记，请核对原记录。');
  state.signals.push({id:val('proofId'),kind:val('kind'),store:val('store'),event:val('event'),date:val('date'),proof:val('proof')});
  save();close();render();toast('样例链路证据已登记');return true;
 }
 return false;
}
function validDemoDate(date){
 const timestamp=Date.parse(date);
 return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(timestamp)&&new Date(timestamp).toISOString().slice(0,10)===date;
}
