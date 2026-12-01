const SERVICE_CLOCK = '2026-12-18T12:00';
const SERVICE_STAGES = [
 {id:'friend',title:'加好友与来源登记',owner:'企微顾问',action:'登记已添加',
  guide:'核对添加结果、入口和负责接待的成员。等候通过时可更新跟进时间。',next:'reply',
  choices:[['advance','已通过 · 交接接待'],['keep','尚未通过 · 继续等候']],
  fields:[['source','添加入口',['门店扫码','公域内容入口','顾客转介绍','企微日常接待']]]},
 {id:'reply',title:'接待与客户回复',owner:'企微顾问',action:'登记顾客反馈',
  guide:'记录顾客实际回复、需求和承诺。尚未回复时可保存一次跟进，继续等候。',next:'order',
  choices:[['advance','顾客有下单意向'],['keep','继续咨询或等待回复'],['close','顾客明确暂不购买']],
  fields:[['replyChannel','接待方式',['企微文字','企微通话','门店沟通']]]},
 {id:'order',title:'下单登记与进度反馈',owner:'订单客服',action:'登记下单',
  guide:'核对商品、规格、数量和履约方式，向顾客反馈订单号及下一步。',next:'payment',
  fields:[['orderRef','业务订单编号','order'],['goods','商品、规格及数量'],['fulfillment','履约方式',['快递寄送','门店自提']]]},
 {id:'payment',title:'核款与付款确认',owner:'门店收银',action:'登记核款反馈',
  guide:'按业务订单和收银凭证核实付款，并记录给顾客的确认。待付款可更新下一次跟进。',next:'prepare',
  choices:[['advance','核款完成并已反馈'],['keep','待付款或继续核对']],
  fields:[]},
 {id:'prepare',title:'备货、验货与出库准备',owner:'门店仓配',action:'登记备货结果',
  guide:'确认库存、规格、包装及寄送条件。涉及出库前加购，先确认顾客选择，再核对收款和同寄安排。',next:'dispatch',
  fields:[['packing','库存、验货与包装结果'],['addOn','出库前加购确认',['本次无加购','顾客拒绝加购','已核对加购及同寄']]]},
 {id:'dispatch',title:'发货或自提通知',owner:'门店仓配',action:'登记履约通知',
  guide:'寄送记录快递公司和单号。自提记录门店、约定时间及预约凭证。确认已向顾客反馈。',next:'receive',
  fields:[['tracking','运单或自提凭证'],['notice','已反馈给顾客的信息']]},
 {id:'receive',title:'物流跟踪或自提核销',owner:'订单客服',action:'更新履约状态',
  guide:'根据物流或自提凭证确认交付。仍在途中或待自提时安排复查，延误、破损等转异常办理。',next:'followup',
  choices:[['advance','已签收或已核销'],['keep','继续跟踪 · 运输中或待自提']],fields:[]},
 {id:'followup',title:'签收回访与客户反馈',owner:'企微顾问',action:'登记回访反馈',
  guide:'记录反馈、售后诉求及后续意愿。有复购或权益需求时记录约定。',next:'finished',
  choices:[['close','反馈已记录或顾客明确无需跟进'],['keep','尚未获得反馈'],['repeat','顾客同意继续跟进复购或权益'],['issue','反馈有问题 · 转异常处理']],fields:[]},
 {id:'repeat',title:'复购或权益跟进',owner:'企微顾问',action:'登记后续服务',
  guide:'按顾客确认的需求跟进。新订单另开一条服务记录，并沿用相同顾客标识。',next:'finished',
  choices:[['close','已完成承诺或顾客取消跟进'],['keep','待顾客答复或待核销']],fields:[]}
];
const ISSUE_TYPES = ['联系未通','顾客取消','缺货或规格有误','款项未核实','物流延误或丢件','未按时自提','破损或质量反馈','退款或换货','其他'];
const SERVICE_FILTERS = ['全部','待办','超时','异常处理中','已结案'];
let serviceFilters={queue:'全部',store:'全部',stage:'全部',query:''};

function seedServices(){
 const examples=[
  ['S-101','顾客 C101','南京','双旦','门店扫码','friend','确认扫码好友已通过，再发送欢迎语。','2026-12-18T15:00'],
  ['S-102','顾客 C102','合肥','双旦','公域内容入口','payment','核对 D1003 到账凭据，确认后通知顾客。','2026-12-18T11:00','D1003','快递寄送'],
  ['S-103','顾客 C103','南京','日常','顾客转介绍','receive','跟进承运方反馈，向顾客同步补寄或继续派送的结果。','2026-12-18T16:00','D1002','快递寄送'],
  ['S-104','顾客 C104','合肥','日常','门店扫码','followup','回访签收体验，确认顾客是否需要后续服务。','2026-12-18T16:30','D1005','快递寄送'],
  ['S-105','顾客 C105','南京','双旦','门店扫码','receive','预约 18:00 前到店，核对自提凭证，超时再联系。','2026-12-18T18:00','D1004','门店自提']
 ];
 return examples.map(([id,customer,store,event,source,stage,next,due,orderRef='',fulfillment=''])=>{
  const problem=id==='S-103';
  const history=[{at:'2026-12-17T16:00',label:'建立模拟服务记录',note:'登记'+source+'来源，接续本案例当前环节。',actor:'项目运营'}];
  if(problem)history.push({at:'2026-12-18T10:00',label:'登记异常 · 物流延误或丢件',note:'承运方超过约定时点，需联系确认包裹位置。',actor:'订单客服'});
  return {id,customer,store,event,source,stage,next,due,orderRef,fulfillment,
   goods:orderRef?'城市分享礼 · 1 盒':'',
   owner:problem?'售后专员':SERVICE_STAGES.find(s=>s.id===stage).owner,created:'2026-12-17',
   tracking:id==='S-105'?'预约凭证 PICK-105':problem?'模拟运单 EXPRESS-103':'',
   issue:problem?{type:'物流延误或丢件',note:'承运方超过约定时点，需核对包裹。'}:null,history
  };
 });
}
function serviceState(item){
 if(item.issue)return '异常处理中';
 if(item.stage==='finished')return '已结案';
 return item.due<SERVICE_CLOCK?'超时':'待办';
}
function serviceTag(item){
 const status=serviceState(item);
 return status==='超时'||status==='异常处理中'
  ?'<span class="tag service-alert">'+status+'</span>':tag(status);
}
function serviceStageLabel(item){
 return serviceStage(item)?.title||(item.issue?'结案后售后':'已结案');
}
function serviceStage(item){
 return SERVICE_STAGES.find(step=>step.id===item.stage);
}
function serviceDate(value){return value?value.replace('T',' '):'—'}
function queueCounts(items){
 return [
  ['待处理',items.filter(item=>(item.stage!=='finished'||item.issue)).length],
  ['已超时',items.filter(item=>(item.stage!=='finished'||item.issue)&&item.due<SERVICE_CLOCK).length],
  ['异常处理中',items.filter(item=>item.issue).length],
  ['已结案',items.filter(item=>(item.stage==='finished'&&!item.issue)).length]
 ];
}
function serviceCounters(items){
 return '<div class="summary service-summary">'+queueCounts(items).map(([title,n])=>'<div><small>'+title+'</small><b>'+n+' 单</b></div>').join('')+'</div>';
}
function serviceWorkPanel(){
 return panel('顾客服务流程',
  '<p class="sub">按顾客服务记录跟进企微接待、交易、履约和售后。工作事项保留岗位 SOP 和建设任务。</p>'+
  serviceCounters(state.services)+button('打开顾客服务台账 '+ic('arrow'),'page','work/operations/service','btn'));
}
function serviceQueue(){
 const f=serviceFilters;
 const rows=state.services.filter(item=>{
  const status=serviceState(item);
  const matchesQueue=f.queue==='全部'||f.queue===status||(f.queue==='超时'&&(item.stage!=='finished'||item.issue)&&item.due<SERVICE_CLOCK);
  const searchable=[item.customer,item.id,item.orderRef,item.owner].join(' ').toLowerCase();
  return matchesQueue&&(f.store==='全部'||item.store===f.store)&&
   (f.stage==='全部'||serviceStageLabel(item)===f.stage)&&searchable.includes(f.query.toLowerCase());
 }).sort((a,b)=>Number(serviceState(a)==='已结案')-Number(serviceState(b)==='已结案')||a.due.localeCompare(b.due));
 return head('顾客服务台账','工作事项 · 私域日常运营')+
 '<div class="actions service-back">'+button('返回私域日常运营','page','work/operations','textbtn')+'</div>'+
 serviceCounters(state.services)+
 '<div class="filters service-filters">'+select('队列','serviceQueue',SERVICE_FILTERS,f.queue)+
 select('门店','serviceStore',['全部',...stores],f.store)+
 select('当前环节','serviceStage',['全部',...SERVICE_STAGES.map(step=>step.title),'结案后售后','已结案'],f.stage)+
 '<form id="serviceSearch"><label>查找 <input name="query" value="'+e(f.query)+'" placeholder="服务单、顾客、订单或责任人"></label><button class="btn light">查询</button></form></div>'+
 panel('服务记录',rows.length?rows.map(item=>entry(item.customer+' · '+item.id,
  serviceStageLabel(item)+' · '+item.store+'样例店 · '+item.owner+(serviceState(item)==='已结案'?'':' · '+serviceDate(item.due))+
  (item.orderRef?' · '+item.orderRef:''),serviceTag(item),'serviceDetail',item.id)).join(''):empty('当前筛选暂无服务记录'),
 button('登记新服务','newService','','btn'));
}

function serviceDetail(id){
 const item=state.services.find(s=>s.id===id);
 if(!team()||!item)return;
 const step=serviceStage(item);
 const nav=SERVICE_STAGES.map(s=>{
  const cls=s===step?'current':(item.history.some(row=>row.step===s.id)?'passed':'');
  return '<li class="'+cls.trim()+'">'+s.title+'</li>';
 }).join('');
 const timeline=item.history.slice().reverse().map(h=>'<li><strong>'+e(h.label)+'</strong><small>'+e(serviceDate(h.at)+' · '+h.actor)+'</small><p>'+e(h.note)+'</p></li>').join('');
 const handoff=button('交接或调整跟进','serviceHandoff',id);
 const controls=item.issue?button('登记异常处理结果','serviceResolve',id,'btn')+handoff:
  step?button(step.action,'serviceAdvance',id,'btn')+button('登记异常','serviceIssue',id)+handoff:
  button('新增后续售后','serviceIssue',id,'btn')+button('为该顾客登记后续服务','newService',id);
 dialog(item.customer+' · '+item.id,'<div class="inline">'+serviceTag(item)+'<span class="meta">'+e(item.store+'样例店 · '+item.event+' · '+item.source)+'</span></div>'+
 '<ol class="service-steps" aria-label="服务流程">'+nav+'</ol>'+
 '<dl class="details">'+info('当前环节',serviceStageLabel(item))+info('当前负责人',item.owner)+
 info('下次跟进',item.stage==='finished'&&!item.issue?'已结案':serviceDate(item.due))+info('最新结论或待办',item.next)+
 (item.orderRef?(state.orders.some(o=>o.id===item.orderRef&&o.store===item.store)?'<dt>关联订单</dt><dd>'+button(e(item.orderRef),'serviceOrder',id,'textbtn')+'</dd>':info('关联订单',item.orderRef+' · 待同步收款')):'')+
 (item.previous?'<dt>上次服务</dt><dd>'+button(e(item.previous),'serviceDetail',item.previous,'textbtn')+'</dd>':'')+
 (item.goods?info('商品',item.goods):'')+(item.fulfillment?info('履约方式',item.fulfillment):'')+
 (item.tracking?info('履约凭证',item.tracking):'')+'</dl>'+
 (item.issue?'<div class="note sheettext"><strong>'+e(item.issue.type)+'</strong>\n'+e(item.issue.note)+'</div>':'')+
 '<div class="actions">'+controls+'</div><h3>跟进历史</h3><ol class="service-history">'+timeline+'</ol>',true);
}
function linkedServiceOrder(id){
 const item=state.services.find(record=>record.id===id),order=state.orders.find(row=>row.id===item?.orderRef);
 if(!team()||!order)return;
 const refunds=state.refunds.filter(row=>row.order===order.id);
 dialog('收款凭证 · '+order.id,'<dl class="details">'+info('来源','模拟收银账单')+
 info('收款门店及日期',order.store+' · '+order.date)+info('记录实收',money(order.amount))+
 info('已关联退款',refunds.map(row=>row.id+' · '+money(row.amount)).join('、')||'无')+'</dl>'+
 button('返回服务记录','serviceDetail',id));
}
function serviceNextFields(owner='',due=''){
 return field('接手负责人或岗位','owner',owner,{required:true})+
  '<label class="formlabel">下次跟进时间<input name="due" type="datetime-local" required value="'+e(due)+'"></label>';
}
function serviceForm(id,title,fields,action,key=''){
 dialog(title,formMarkup(id,key,fields,action),true);
}
function newService(id){
 if(!team())return;
 const prior=state.services.find(item=>item.id===id&&serviceState(item)==='已结案');
 const store=prior?.store||(serviceFilters.store==='全部'?'南京':serviceFilters.store);
 serviceForm('serviceCreate',prior?'登记后续服务':'登记新服务',(prior?field('顾客标识（模拟）','customer',prior.customer,{required:true}):
 field('关联已有档案','person','',{choices:[['','另建顾客档案'],...Object.values(state.people).map(p=>[p.id,p.name+' · '+p.store+' · '+p.id])]})+field('新顾客备注名','customer',''))+
 field('服务门店','store',store,{choices:stores})+
 field('添加入口','source',prior?'企微日常接待':'门店扫码',{choices:SERVICE_STAGES[0].fields[0][2]})+
 field('关联活动','event','日常',{choices:['日常',...EVENT_NAMES]})+
 field('需求或待跟进事项','note','',{required:true,multiline:true})+
 serviceNextFields('企微顾问','2026-12-18T16:00'),'建立服务记录',prior?.id||'');
}
function advanceService(id){
 const item=state.services.find(record=>record.id===id);
 const step=item&&serviceStage(item);
 if(!team()||!step||item.issue)return;
 const choices=step.choices||[['advance','完成并交接']];
 const defaultNext=choices[0][0]==='repeat'?'repeat':step.next;
 const nextOwner=SERVICE_STAGES.find(s=>s.id===defaultNext)?.owner||item.owner;
 const fields=step.fields.map(([name,label,kind])=>{
  if(kind==='order'){
   const options=state.orders.filter(order=>order.store===item.store).map(order=>'<option value="'+e(order.id)+'">'+e(money(order.amount)+' · '+order.date)+'</option>');
   return '<label class="formlabel">'+e(label)+'<input name="'+name+'" required value="'+e(item.orderRef)+'" list="serviceOrders"></label>'+
    '<datalist id="serviceOrders">'+options.join('')+'</datalist><p class="sub">可先登记未付款的业务单号。收款数据同步后，按同一单号核款。</p>';
  }
  if(Array.isArray(kind))return field(label,name,item[name]||kind[0],{choices:kind});
  return field(label,name,item[name],{required:true});
 }).join('');
 const order=state.orders.find(o=>o.id===item.orderRef&&o.store===item.store);
 const orderLink=step.id==='payment'?'<div class="note">'+(order?'已匹配本店收款 '+e(order.id)+' · '+money(order.amount):'已登记业务单号 '+e(item.orderRef)+' · 暂无匹配收款。可保留待付款或继续核对。')+'</div>':'';
 serviceForm('serviceAdvance',step.title,'<p class="sub">'+step.guide+'</p>'+orderLink+
 field('本次处理结果','outcome',choices[0][0],{choices})+fields+
 field('处理记录与依据','note','',{required:true,multiline:true})+
 field('操作人','actor',item.owner,{required:true})+
 '<div id="serviceNext">'+serviceNextFields(nextOwner,item.due)+
 field('交接给下一岗或待跟进事项','next','',{required:true,multiline:true})+'</div>',step.action,id);
 serviceOutcomeChanged();
}
function serviceIssue(id){
 const item=state.services.find(record=>record.id===id);if(!team()||!item||item.issue)return;
 serviceForm('serviceIssue','登记异常或售后',
 field('异常类型','type',item.stage==='finished'?'破损或质量反馈':'其他',{choices:ISSUE_TYPES})+
 field('异常情况与处理安排','note','',{required:true,multiline:true})+
 field('登记人','actor',item.owner,{required:true})+
 serviceNextFields('售后专员',item.due||'2026-12-18T16:00'),'转交处理',id);
}
function serviceResolve(id){
 const item=state.services.find(record=>record.id===id);if(!team()||!item?.issue)return;
 const canResume=item.stage!=='finished';
 serviceForm('serviceResolve','登记异常处理结果','<p class="sub">'+e(item.issue.type)+' · '+e(item.issue.note)+'</p>'+
 field('处理去向','outcome',canResume?'resume':'close',{choices:[
  ...(canResume?[['resume','恢复原环节']]:[]),['keep','继续办理'],['close','确认已处理并结案']
 ]})+
 field('处理结论及凭据','note','',{required:true,multiline:true})+
 field('已向顾客反馈的结果','customerNotice','',{required:true})+
 field('处理人','actor',item.owner,{required:true})+
 '<div id="serviceNext">'+serviceNextFields(canResume?serviceStage(item).owner:item.owner,item.due)+
 field('下一步','next','',{required:true,multiline:true})+'</div>','保存处理结果',id);
 serviceOutcomeChanged();
}
function serviceHandoff(id){
 const item=state.services.find(record=>record.id===id);if(!team()||!item||(item.stage==='finished'&&!item.issue))return;
 serviceForm('serviceHandoff','交接或调整跟进',field('本次交接情况','note','',{required:true,multiline:true})+
 field('交接人','actor',item.owner,{required:true})+
 serviceNextFields(item.owner,item.due)+field('下一步','next',item.next,{required:true,multiline:true}),'保存交接',id);
}
function serviceOutcomeChanged(){
 const form=$('#serviceAdvance')||$('#serviceResolve');
 if(!form)return;
 const outcome=form.elements.outcome.value;
 const item=state.services.find(row=>row.id===form.dataset.id);
 const next=form.querySelector('#serviceNext');
 next.hidden=outcome==='close';
 next.querySelectorAll('input,textarea').forEach(input=>input.disabled=next.hidden);
 const step=serviceStage(item);
 if(outcome==='keep')form.elements.owner.value=item.owner;
 else if(outcome==='issue')form.elements.owner.value='售后专员';
 else if(outcome==='repeat')form.elements.owner.value='企微顾问';
 else if(outcome==='resume')form.elements.owner.value=step.owner;
 else if(outcome==='advance')form.elements.owner.value=SERVICE_STAGES.find(s=>s.id===step.next)?.owner||item.owner;
}
function updateServiceFilters(key,value){
 const names={serviceStage:'stage',serviceQueue:'queue',serviceStore:'store'};
 if(!names[key])return false;
 serviceFilters[names[key]]=value;
 return true;
}
function addServiceHistory(item,label,note,actor,step){
 item.history.push({at:SERVICE_CLOCK,label,note,actor,step});
}
function finishService(item,note){
 item.stage='finished';item.issue=null;item.next=note;item.due='';
}
function updateServiceForm(form,val){
 if(form.id==='serviceSearch'){
  serviceFilters.query=val('query');
  render();
  return true;
 }
 if(form.id==='serviceCreate'){
  const previous=state.services.find(row=>row.id===form.dataset.id&&serviceState(row)==='已结案');
  const person=state.people[previous?.person||val('person')];
  const name=person?.name||val('customer');
  if(person&&person.store!==val('store'))return formError(form,'请选择该顾客所属门店。');
  if(!name||!val('note')||!val('owner')||!val('due'))return formError(form,'请填写顾客标识、待办、接手人和跟进时间。');
  const existing=state.services.find(item=>(person?item.person===person.id:item.customer===name)&&item.store===val('store')&&(item.stage!=='finished'||item.issue));
  if(existing)return formError(form,'该顾客在本店已有未结服务 '+existing.id+'，请到原记录继续办理。');
  const prior=previous;
  const item={id:nextServiceId(),person:person?.id,customer:name,store:val('store'),source:val('source'),event:val('event'),
   stage:prior?'reply':'friend',created:SERVICE_CLOCK.slice(0,10),next:val('note'),owner:val('owner'),due:val('due'),history:[],issue:null,previous:prior?.id};
  addServiceHistory(item,prior?'接续服务 · 已有企微联系':'创建服务记录',item.next,item.owner);
  state.services.push(item);
  showServiceUpdate(item,'服务记录已建立');
  return true;
 }
 const updates={serviceAdvance:saveServiceAdvance,serviceHandoff:saveServiceHandoff,serviceIssue:saveServiceIssue,serviceResolve:saveServiceResolution};
 if(!updates[form.id])return false;
 const item=state.services.find(row=>row.id===form.dataset.id);
 if(!item)return formError(form,'请返回队列重新打开这条服务记录。');
 if(!val('actor')||!val('note'))return formError(form,'请填写本次处理记录和操作人。');
 if(val('outcome')!=='close'&&(!val('owner')||!val('due')))return formError(form,'请填写接手人和下次跟进时间。');
 return updates[form.id](form,val,item);
}
function nextServiceId(){
 return 'S-'+(1+Math.max(100,...state.services.map(item=>Number(item.id.split('-')[1]))));
}
function showServiceUpdate(item,message){
 save();render();serviceDetail(item.id);toast(message);
}
function saveServiceAdvance(form,val,item){
 const step=serviceStage(item);
 if(!step||item.issue)return formError(form,'当前有异常或该记录已结案，请返回详情。');
 const ref=step.id==='order'?val('orderRef'):item.orderRef;
 if((step.id==='order'||step.id==='payment')&&ref&&[...(orderClaims.get(ref)||[])].some(owner=>owner!==item.person))
  return formError(form,'该订单已关联其他顾客，不能核款。请核对订单号与顾客档案；历史冲突可在数据核对中处理。');
 if(step.id==='order'){
  const orderRef=val('orderRef');
  if(!orderRef)return formError(form,'请登记业务订单编号。');
  if(state.orders.some(row=>row.id===orderRef&&row.store!==item.store))return formError(form,'该单号属于其他门店，请核对服务门店或业务订单编号。');
  if(state.services.some(row=>row.id!==item.id&&row.orderRef===orderRef))return formError(form,'该订单已有服务记录，请回到原记录跟进。');
 }
 if(step.id==='payment'&&val('outcome')==='advance'&&!state.orders.some(o=>o.id===item.orderRef&&o.store===item.store))
  return formError(form,'关联的收款记录尚不可核对，请先检查原订单。');
 const outcome=val('outcome');
 if(outcome!=='close'&&!val('next'))return formError(form,'请填写下一步或待跟进事项。');
 const missing=step.fields.find(([name])=>!val(name));
 if(missing)return formError(form,'请填写'+missing[1]+'。');
 const lines=step.fields.map(([name,label])=>{
  item[name]=val(name);
  return label+' · '+item[name];
 });
 const label=step.choices?.find(choice=>choice[0]===outcome)?.[1]||'完成并交接';
 addServiceHistory(item,step.title+' · '+label,[val('note'),...lines,val('next')].filter(Boolean).join('\n'),val('actor'),outcome==='keep'||outcome==='issue'?null:step.id);
 switch(outcome){
  case 'close':finishService(item,val('note'));break;
  case 'repeat':item.stage='repeat';break;
  case 'issue':item.issue={type:'破损或质量反馈',note:val('note')};break;
  case 'advance':item.stage=step.next;break;
 }
 if(item.stage!=='finished')Object.assign(item,{owner:val('owner'),due:val('due'),next:val('next')});
 showServiceUpdate(item,'已登记本次服务及交接');
 return true;
}
function saveServiceHandoff(form,val,item){
 if(!val('next'))return formError(form,'请填写交接后的下一步。');
 addServiceHistory(item,'交接 → '+val('owner'),val('note')+'\n下一步 · '+val('next'),val('actor'));
 Object.assign(item,{owner:val('owner'),due:val('due'),next:val('next')});
 showServiceUpdate(item,'已更新负责人及跟进时间');
 return true;
}
function saveServiceIssue(form,val,item){
 if(item.issue)return formError(form,'此单已有待处理异常，请登记原异常的处理结果。');
 item.issue={type:val('type'),note:val('note')};
 Object.assign(item,{owner:val('owner'),due:val('due'),next:val('note')});
 addServiceHistory(item,'登记异常 · '+item.issue.type,val('note')+'\n转交给 '+item.owner,val('actor'));
 showServiceUpdate(item,'异常已登记并交接');
 return true;
}
function saveServiceResolution(form,val,item){
 if(!item.issue||!val('customerNotice'))return formError(form,'请填写向顾客反馈的结果。');
 const outcome=val('outcome');
 if(outcome!=='close'&&!val('next'))return formError(form,'请填写异常处理后的下一步。');
 const label={resume:'恢复原环节',keep:'异常继续办理',close:'异常已处理并结案'}[outcome];
 const detail=val('note')+'\n顾客反馈 · '+val('customerNotice')+(val('next')?'\n下一步 · '+val('next'):'');
 addServiceHistory(item,label+' · '+item.issue.type,detail,val('actor'));
 if(outcome==='close'){
  finishService(item,detail);
 }else{
  if(outcome==='resume')item.issue=null;
  else item.issue.note=val('note');
  Object.assign(item,{owner:val('owner'),due:val('due'),next:val('next')});
 }
 showServiceUpdate(item,'异常处理结果已登记');
 return true;
}
function serviceOverview(settings){
 const rows=dashboardServices(settings);
 return panel('接待、履约与售后','<p class="sub">统计周期内新建或有跟进记录的服务单，按当前办理状态汇总。</p>'+
 (rows.length?serviceCounters(rows):empty('当前范围暂无模拟服务记录'))+
 (team()&&rows.length?'<details><summary>查看本期 '+rows.length+' 条服务记录</summary>'+rows.map(item=>entry(item.customer+' · '+item.id,item.store+' · '+serviceStageLabel(item),serviceTag(item),'serviceDetail',item.id)).join('')+'</details>':''),
 team()?button('打开完整服务台账','page','work/operations/service','textbtn'):'');
}

function dashboardServices(settings){
 return state.services.filter(item=>allowed(item.store)&&
  (settings.store==='全部'||item.store===settings.store)&&
  (settings.event==='全部'||item.event===settings.event)&&
  (inDashboardRange(item.created,settings)||item.history.some(entry=>inDashboardRange(entry.at,settings))));
}
