'use strict';

function initializeCustomerTools(data){
 if(data.customerTags)return;
 data.customerTags=['礼赠需求','偏好自提','异地寄送','关注包装'].map((name,i)=>({id:'label-'+i,name}));
 for(const [id,labels] of Object.entries({C2:[0,2],C5:[0],C7:[0,3],'SUSER-S-103':[2,3],'SUSER-S-105':[1]})){
  if(data.people[id])data.people[id].tags=labels.map(n=>'label-'+n);
 }
 const example=data.people['SUSER-S-103'];
 if(example)example.reviews=[{at:'2026-12-17 16:30',note:'礼盒适合送人，想尽快知道到货时间。',order:'D1002',source:'企微回访（样例）'}];
}
function customerTagNames(p){return state.customerTags.filter(t=>p.tags?.includes(t.id)).map(t=>t.name)}
function orderFacts(p){
 const paid=personOrders(p);
 const ids=new Set([...paid.map(o=>o.id),...casesOf(p).map(c=>c.orderRef).filter(ref=>reliableRef(ref,p.id))]);
 const net=paid.reduce((sum,o)=>sum+o.amount-state.refunds.filter(r=>r.order===o.id).reduce((n,r)=>n+r.amount,0),0);
 return {count:ids.size,net,paid:paid.length};
}
function shippingSummary(p){
 return casesOf(p).filter(c=>c.orderRef||c.tracking).map(c=>{
  if(c.orderRef&&!reliableRef(c.orderRef,p.id))return c.orderRef+' · 顾客归属待核实';
  const labels={payment:'待核款',prepare:'待备货',dispatch:'待发货／通知自提',receive:c.fulfillment==='门店自提'?'待自提':'运输中',followup:'已签收／核销',repeat:'已签收／核销'};
  return [c.orderRef||c.id,c.issue?.type||labels[c.stage]||serviceStageLabel(c),c.tracking].filter(Boolean).join(' · ');
 });
}
function reviewHistory(p){
 const service=casesOf(p).flatMap(c=>c.history.filter(h=>h.label.startsWith('签收回访与客户反馈')&&!h.label.includes('尚未获得反馈')).map(h=>({at:serviceDate(h.at),order:c.orderRef,source:'服务回访',note:h.note.split('\n')[0]})));
 return [...(p.reviews||[]),...service].sort((a,b)=>b.at.localeCompare(a.at));
}
function cohortSummary(f){
 const base=matchingPeople({...f,period:ANY});
 const counts=[[ANY,'用户总数'],['待跟进','待跟进用户'],['今日待跟进','今日待跟进'],['已超时','已超时']];
 return '<div class="cohort-metrics">'+counts.map(([period,label])=>{
  const n=period===ANY?base.length:base.filter(p=>personTodos(p).some(t=>(f.action===ANY||t.kind===f.action)&&todoInPeriod(t,period))).length;
  return button('<span>'+label+'</span><strong>'+n+'<small> 位</small></strong>','period',period,'cohort-metric '+(period===f.period?'selected':''));
 }).join('')+'</div>';
}
function todoInPeriod(t,period){
 if(period===ANY||period==='待跟进')return true;
 return period==='今日待跟进'?t.due?.startsWith(SERVICE_CLOCK.slice(0,10)):t.due&&t.due<SERVICE_CLOCK;
}
function customerRow(p){
 const t=personTodos(p),names=customerTagNames(p),facts=orderFacts(p),ship=shippingSummary(p),review=reviewHistory(p)[0];
 const summary=[p.store,p.source,names.join(' / ')].filter(Boolean).join(' · ');
 const order=facts.count?'已下单 '+facts.count+' 笔':'暂无关联订单';
 return '<button class="customer-row" data-act="person" data-val="'+e(p.id)+'"><span class="customer-identity"><strong>'+e(p.name)+'</strong>'+tag(personStage(p))+'</span><small>'+e(summary)+'</small><span class="customer-facts">'+e(order+' ｜ 累计净消费 '+money(facts.net))+'</span><small>'+e(ship.join('；')||t.find(q=>q.kind==='履约待跟')?.note||'暂无物流记录')+'</small>'+(review?'<small>最近评价 · '+e(review.note)+'</small>':'')+'<span class="customer-next">'+tag(t[0]?.kind||'暂无待办')+' '+e(serviceDate(t[0]?.due))+(t.length>1?' · 共 '+t.length+' 项':'')+'</span></button>';
}
function profileFacts(p){
 const f=orderFacts(p),shipping=shippingSummary(p),reviews=reviewHistory(p),names=customerTagNames(p);
 return '<div class="actions">'+(names.map(tag).join('')||'<small>暂无标签</small>')+button('维护用户标签','profileTags',p.id,'textbtn')+'</div>'+
 '<h3>交易与履约</h3><dl class="details">'+info('下单情况',f.count?'已关联 '+f.count+' 笔订单':'暂无关联订单')+info('累计净消费',money(f.net)+' · '+f.paid+' 笔关联收款扣除退款')+
 info('物流进度',shipping.join('；')||personTodos(p).find(q=>q.kind==='履约待跟')?.note||'暂无物流记录')+'</dl>'+
 '<h3>历史评价</h3>'+(reviews.map(r=>'<div class="note"><small>'+e([r.at,r.order,r.source].filter(Boolean).join(' · '))+'</small><div>'+e(r.note)+'</div></div>').join('')||'<p class="sub">暂无顾客评价</p>')+button('记录顾客评价','newReview',p.id,'textbtn');
}
function contactForPerson(id){
 return state.contacts.find(c=>(c.personId||c.id)===id);
}
function identityPanel(p){
 const c=contactForPerson(p.id);
 return '<h3>企微身份</h3><p class="sub">'+(c?e(c.id+' · '+c.store+' · '+(c.valid?'有效联系':'待核实联系')):'手工或服务建档 · 尚未关联企微')+'</p>'+
 (c?'':button('认领已同步企微身份','claimContact',p.id,'textbtn'));
}
function claimContactForm(p){
 const options=state.contacts.filter(c=>c.store===p.store&&!c.personId&&state.people[c.id]);
 dialog('关联企微身份 · '+p.name,formMarkup('claimContactForm',p.id,
 field('已同步联系','contact','',{choices:[['','请选择已核实的企微标识'],...options.map(c=>[c.id,c.id+' · '+state.people[c.id].name+' · '+c.date])]})+
 field('同一顾客的核实依据','proof','',{required:true})+
 '<p class="sub">确认后将所选企微档案的服务、订单、标签和跟进归入当前档案，保留两方记录。</p>','确认关联'));
}
function claimContact(p,val,form){
 const c=state.contacts.find(row=>row.id===val('contact')&&row.store===p.store&&!row.personId);
 const other=c&&state.people[c.id];
 if(!other||contactForPerson(p.id)||!val('proof'))return formError(form,'请核对可认领身份和同一顾客的依据。');
 const ids=new Set(p.todos.map(t=>t.id));
 for(const t of other.todos)p.todos.push(ids.has(t.id)?{...t,id:crypto.randomUUID()}:t);
 for(const key of ['orders','tags'])p[key]=[...new Set([...(p[key]||[]),...(other[key]||[])])];
 for(const key of ['events','logs','reviews','benefits'])p[key]=[...(p[key]||[]),...(other[key]||[])];
 if(p.stage==='新加')p.stage=other.stage;
 p.logs.push({date:serviceDate(SERVICE_CLOCK),note:'关联企微 '+c.id+' · '+val('proof')});
 for(const row of state.services)if(row.person===other.id)row.person=p.id;
 for(const row of state.participants)if(row.personId===other.id)row.personId=p.id;
 for(const t of state.tasks)if(t.assets)t.assets=[...new Set(t.assets.map(a=>a==='user:'+other.id?'user:'+p.id:a))];
 (state.personAliases??={})[other.id]=p.id;
 c.personId=p.id;delete state.people[other.id];
 save();render();personDetail(p.id);toast('企微身份已关联');return true;
}
function benefitPanel(p){
 const rows=(p.benefits||[]).map(b=>'<div class="note"><strong>'+e(b.title)+'</strong> · '+e(b.ref)+' · '+e(b.source)+' · '+e(b.store)+'<br>'+
 b.history.map(h=>e(h.status+' · '+h.date+' · '+h.proof)).join('<br>')+
 (b.history.at(-1).status==='已取消'?'':button('登记后续回执','benefitReceipt',p.id+'|'+b.id,'textbtn'))+'</div>').join('');
 return '<h3>会员权益回执</h3>'+rows+button('登记权益发放回执','benefitReceipt',p.id,'textbtn');
}
function benefitForm(value){
 const [id,key]=value.split('|'),p=state.people[id],b=p?.benefits?.find(row=>row.id===key);
 if(!p||(key&&!b))return;
 const status=b?.history.at(-1).status;
 const choices=status==='已发放'?['已查验','已取消']:status==='已查验'?['已核销','已取消']:status==='已核销'?['已取消']:[];
 if(b&&!choices.length)return;
 dialog('登记权益回执 · '+p.name,formMarkup('benefitForm',value,
 (b?field('回执状态','status',choices[0],{choices}):field('权益名称','title','',{required:true})+field('权益编号','ref','',{required:true})+
 field('来源系统','source','模拟会员系统',{required:true})+field('办理门店','store',p.store,{choices:stores}))+
 field('来源回执或凭证','proof','',{required:true})+'<p class="sub">记录来源系统办理结果。本原型使用模拟凭证。</p>','保存权益回执'));
}
function saveBenefit(value,val,form){
 const [id,key]=value.split('|'),p=state.people[id];
 if(!p||!val('proof'))return formError(form,'请核对顾客和回执依据。');
 let b=p.benefits?.find(row=>row.id===key);
 let status=val('status');
 if(!key){
  if(!val('ref')||!val('source')||!val('title')||!stores.includes(val('store')))return formError(form,'请补齐权益编号、来源、门店和名称。');
  if(Object.values(state.people).some(person=>person.benefits?.some(r=>r.ref===val('ref')&&r.source===val('source'))))return formError(form,'该来源的权益编号已有登记。');
  b={id:crypto.randomUUID(),title:val('title'),ref:val('ref'),source:val('source'),store:val('store'),history:[]};
  (p.benefits??=[]).push(b);status='已发放';
 }else{
  const transitions={'已发放':['已查验','已取消'],'已查验':['已核销','已取消'],'已核销':['已取消']};
  if(!b||!transitions[b.history.at(-1).status]?.includes(status))return formError(form,'请核对上一条回执状态。');
 }
 b.history.push({status,date:serviceDate(SERVICE_CLOCK),proof:val('proof')});
 save();render();personDetail(id);toast('权益回执已保存');return true;
}
function customerAction(action,id){
 if(!team())return false;
 const p=state.people[id];
 switch(action){
 case 'claimContact':if(p&&!contactForPerson(p.id))claimContactForm(p);break;
 case 'benefitReceipt':benefitForm(id);break;
 case 'labelManager':go('labels');break;
 case 'editLabel':{
  const t=state.customerTags.find(l=>l.id===id);
  dialog(t?'编辑标签':'新建标签',formMarkup('labelForm',id,field('标签名称','name',t?.name,{required:true})+field('所属标签组','group',t?.group||tagView.group||'general',{choices:state.labelGroups.map(g=>[g.id,g.name])}),'保存标签')+(t?button('查看命中用户','tagAudience',t.id)+button('移除标签…','removeLabel',id,'textbtn'):''));
  break;}
 case 'removeLabel':{
  const t=state.customerTags.find(l=>l.id===id);if(!t)break;
  dialog('移除「'+t.name+'」',formMarkup('removeLabelForm',id,'<p>此标签将从所有顾客档案和筛选条件中移除。</p>','确认移除')+button('返回标签管理','labelManager'));break;}
 case 'profileTags':
  if(p)dialog('用户标签 · '+p.name,formMarkup('profileTagsForm',id,groupedChoices({groups:state.labelGroups,tags:state.customerTags},p.tags||[]),'保存用户标签'));break;
 case 'newReview':
  if(p)dialog('记录顾客评价 · '+p.name,formMarkup('customerReviewForm',id,field('反馈来源','source','企微回访',{choices:['企微回访','门店反馈','订单评价']})+field('关联订单','order','',{choices:[['','未指定'],...personOrders(p).map(o=>o.id)]})+field('顾客评价原文','note','',{required:true,multiline:true}),'保存评价'));break;
 default:return false;
 }
 return true;
}
function customerSubmit(form,fields,val){
 const id=form.dataset.id,p=state.people[id];
 if(form.id==='claimContactForm'&&p)return claimContact(p,val,form);
 if(form.id==='benefitForm')return saveBenefit(id,val,form);
 if(form.id==='profileTagsForm'||form.id==='customerReviewForm'){
  if(!p)return true;
  if(form.id==='profileTagsForm')p.tags=fields.getAll('labels').filter(key=>state.customerTags.some(t=>t.id===key));
  else{
   if(!val('note'))return formError(form,'请填写顾客的反馈。');
   (p.reviews??=[]).push({at:serviceDate(SERVICE_CLOCK),source:val('source'),order:val('order'),note:val('note')});
  }
  save();render();personDetail(id);return true;
 }
 if(form.id!=='labelForm'&&form.id!=='removeLabelForm')return false;
 const t=state.customerTags.find(l=>l.id===id),name=val('name');
 if(form.id==='removeLabelForm'){
  state.customerTags=state.customerTags.filter(l=>l.id!==id);
  for(const person of Object.values(state.people))if(person.tags)person.tags=person.tags.filter(key=>key!==id);
 }else{
  if(!name||name===ANY||state.customerTags.some(l=>l.id!==id&&l.name===name))return formError(form,'请输入未使用的标签名称。');
  const group=val('group');if(!state.labelGroups.some(g=>g.id===group))return formError(form,'请选择标签组。');
  if(t)Object.assign(t,{name,group});else state.customerTags.push({id:crypto.randomUUID(),name,group});
  if(tagView.group)tagView.group=group;
  if(!name.toLowerCase().includes(tagView.query.trim().toLowerCase()))tagView.query='';
 }
 if(form.id==='removeLabelForm')for(const f of [peopleFilter,assetFilters.userAssets]){
  f.ids=f.ids.filter(key=>key!==id);f.excludedIds=f.excludedIds.filter(key=>key!==id);
 }
 save();close();render();return true;
}
