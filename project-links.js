'use strict';

function initializeProjectLinks(data){
 if(!data.tasks.some(t=>t.id==='pickup-window')){
  data.tasks.push({id:'pickup-window',title:'确认南京店双旦自提时段',group:'专项活动运营',owner:'南京店长',store:'南京',event:'双旦',due:'12.20',status:'待确认',pub:true,note:'请核对样例礼单的到店自提安排，确认当班可接待的时段。',assets:['doc:gift']});
 }
 const defaults={shipping:['doc:gift','ref:first-term'],cash:['doc:metrics','sys:sys-2'],entry:['doc:sop','sys:sys-1'],follow:['doc:talk','user:C2'],shift:['doc:sop'],spring:['doc:spring-plan']};
 for(const task of data.tasks)task.assets??=defaults[task.id]?.slice()||[];
}
function projectAssets(){
 return [...state.docs.map(d=>['doc:'+d.id,d.title,'知识资产','doc',d.id]),
 ...state.referenceDocs.map(r=>['ref:'+r.id,r.title,'原址资料','assetReference',r.id]),
 ...state.systemInventory.map(s=>['sys:'+s.id,s.title,'系统资产','assetSystem',s.id]),
 ...Object.values(state.people).map(p=>['user:'+p.id,p.name,'用户资产','person',p.id])];
}
function assetTasks(key){
 if(!team())return '';
 const rows=state.tasks.filter(t=>t.assets?.includes(key));
 return rows.length?'<h3>关联工作进度</h3>'+rows.map(t=>entry(t.title,t.owner+' · '+t.due,tag(taskDisplayStatus(t)),'task',t.id)).join(''):'';
}
function currentAssetStatus(action,id){
 switch(action){
 case 'doc':{
  const version=state.docs.find(d=>d.id===id)?.versions.at(-1);
  return version?'采用 V'+version.v:'内部草稿';
 }
 case 'assetSystem':return state.systemInventory.find(s=>s.id===id)?.status||'待盘点';
 case 'person':return personStage(state.people[id]);
 default:return '原文索引';
 }
}
function taskAssets(t){
 const rows=projectAssets().filter(([key])=>t.assets?.includes(key));
 return '<h3>关联资产</h3>'+rows.map(([,label,type,act,id])=>entry(label,type,tag(currentAssetStatus(act,id)),act,id)).join('')+
 button('设置关联资产','taskAssetEdit',t.id,'textbtn');
}
function customerTaskDocs(t){
 const docs=visibleDocs().filter(d=>t.assets?.includes('doc:'+d.id));
 return docs.length?'<h3>相关发布资料</h3>'+docs.map(d=>entry(d.title,d.owner,tag('V'+d.versions.at(-1).v),'doc',d.id)).join(''):'';
}
function changeAssetLinks(id){
 const t=state.tasks.find(t=>t.id===id);if(!team()||!t)return;
 const all=projectAssets();
 const groups=['知识资产','原址资料','系统资产','用户资产'].map(group=>'<details '+(group==='知识资产'?'open':'')+'><summary>'+group+'</summary>'+
 all.filter(row=>row[2]===group).map(([key,label])=>'<label class="check"><input name="assets" type="checkbox" value="'+e(key)+'" '+(t.assets?.includes(key)?'checked':'')+'>'+e(label)+'</label>').join('')+'</details>').join('');
 dialog('关联资产 · '+t.title,formMarkup('taskAssetsForm',id,groups,'保存关联'));
}
function confirmationTarget(t){return t.confirmRole||(t.store==='全部'?'品牌负责人':'门店负责人')}
function confirmRoleMatches(target,store){
 return role===CLIENT?target==='品牌负责人':role===STORE&&target==='门店负责人'&&store==='南京';
}
function activeTaskReceipt(t){return t.acknowledgments?.findLast(r=>r.revision===(t.confirmRevision||0))}
function taskDisplayStatus(t){
 return t.status==='待确认'&&activeTaskReceipt(t)?'客户已确认，待运营落实':t.status;
}
function taskAckPanel(t){
 const receipt=activeTaskReceipt(t),prior=t.acknowledgments||[];
 const target=confirmationTarget(t);
 const action=canAcknowledge(t)?formMarkup('customerAckTask',t.id,field('确认说明','note','',{required:true}),'确认此事项'):'';
 const history=prior.map(r=>'<div class="note">'+e(r.role+' · '+r.at+' · '+r.note)+'</div>').join('');
 return (t.pub&&(t.status==='待确认'||prior.length))?'<h3>客户确认</h3><p class="sub">'+e(target+' · '+(receipt?'已确认':t.status==='待确认'?'待确认':'查看记录'))+'</p>'+history+action:'';
}
function canAcknowledge(t){
 return t&&visibleTasks().includes(t)&&t.status==='待确认'&&!activeTaskReceipt(t)&&confirmRoleMatches(confirmationTarget(t),t.store);
}
function canAccept(sub){
 const doc=submissionDoc(sub);
 return sub?.status==='待验收'&&doc&&confirmRoleMatches(sub.confirmRole,doc.store);
}
function confirmSubmissionPanel(item){
 const sub=lastSubmission(item);
 if(!canAccept(sub))return '';
 return '<h3>确认本次提交</h3>'+formMarkup('customerAckDelivery',item.id,
 '<input type="hidden" name="version" value="'+e(sub.doc+'|'+sub.version)+'">'+field('结论','result','已验收',{choices:['已验收','需补正']})+
 field('确认意见','note','',{required:true,multiline:true}),'提交确认');
}
function clientConfirmation(form,val){
 const id=form.dataset.id;
 if(!['customerAckTask','customerAckDelivery'].includes(form.id))return false;
 if(!val('note'))return formError(form,'请填写确认意见。');
 if(form.id==='customerAckTask'){
  const t=state.tasks.find(t=>t.id===id);
  if(!canAcknowledge(t))return formError(form,'当前身份或事项状态不允许确认。');
  (t.acknowledgments??=[]).push({role,at:serviceDate(SERVICE_CLOCK),note:val('note'),revision:t.confirmRevision||0});
  save();render();taskDetail(id);
 }else{
  const item=findDelivery(id),sub=lastSubmission(item);
  if(!canAccept(sub)||val('version')!==sub.doc+'|'+sub.version||!['已验收','需补正'].includes(val('result')))return formError(form,'当前身份或提交版本不允许确认。');
  Object.assign(sub,{status:val('result'),receipt:role+' · '+val('note'),receiptDate:[sub.date,SERVICE_CLOCK.slice(0,10)].sort().at(-1)});
  save();render();deliveryDetail(id);
 }
 toast('已保存本次确认');return true;
}
