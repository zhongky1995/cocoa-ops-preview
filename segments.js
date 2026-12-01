'use strict';

const tagView={group:'',query:''};
function initializeTagGroups(data){
 data.labelGroups??=[{id:'general',name:'未分组'},{id:'interest',name:'消费偏好'},{id:'shipping',name:'履约偏好'}];
 for(const t of data.customerTags)t.group??=({'label-0':'interest','label-1':'shipping','label-2':'shipping','label-3':'interest'})[t.id]||'general';
}
function ruleGroups(){
 return [
  ['stage','经营阶段',['新加','咨询','已购','复购'],p=>[personStage(p)]],
  ['order','订单情况',['已下单','暂无关联订单'],p=>[orderFacts(p).count?'已下单':'暂无关联订单']],
  ['action','跟进待办',ACTIONS,p=>personTodos(p).map(t=>t.kind)],
  ['store','来源门店',stores,p=>[p.store]],
  ['source','获客渠道',['门店扫码','公域内容入口','企微日常接待','顾客转介绍'],p=>[p.source]],
  ['campaign','关联活动',EVENT_NAMES,p=>EVENT_NAMES.filter(n=>inCampaign(p,n))],
  ['origin','首次来源活动',['日常',...EVENT_NAMES],p=>[p.origin]],
  ['joinedEvent','实际参与活动',EVENT_NAMES,p=>p.events.map(x=>x.name)],
  ['month','新增月份',[...new Set([...SERVICE_MONTHS,...Object.values(state.people).map(p=>p.joined.slice(0,7))])],p=>[p.joined.slice(0,7)]]
 ];
}
function labelCatalog(){
 const auto=ruleGroups();
 return {groups:[...state.labelGroups,...auto.map(([id,name])=>({id,name,auto:true}))],
 tags:[...state.customerTags,...auto.flatMap(([group,,values,get])=>values.map(name=>({id:group+':'+name,group,name,matches:p=>get(p).includes(name)})))]};
}
function segmentMatcher(f){
 if(!f.ids?.length&&!f.excludedIds?.length)return ()=>true;
 const catalog=labelCatalog().tags;
 const required=catalog.filter(t=>f.ids?.includes(t.id));
 const excluded=catalog.filter(t=>f.excludedIds?.includes(t.id));
 const has=(p,t)=>t.matches?t.matches(p):p.tags?.includes(t.id);
 const groups=[...new Set(required.map(t=>t.group))].map(id=>required.filter(t=>t.group===id));
 return p=>groups.every(group=>group.some(t=>has(p,t)))&&!excluded.some(t=>has(p,t));
}
function currentSegment(target){return target==='userAssets'?assetFilters.userAssets:peopleFilter}
function segmentBar(target){
 const f=currentSegment(target),catalog=labelCatalog();
 const context=['month','store','event','action','stage','source','cohort'].filter(k=>f[k]&&![ANY,'全部关联'].includes(f[k])).map(k=>f[k]);
 if(f.joinRange)context.unshift('新增于 '+f.joinRange.from+' 至 '+f.joinRange.to);
 const conditions=[['包含',f.ids],['不包含',f.excludedIds]].map(([prefix,ids])=>{
  return catalog.groups.map(g=>{
   const names=catalog.tags.filter(t=>t.group===g.id&&ids?.includes(t.id)).map(t=>t.name);
   return names.length?'<span class="condition-chip">'+e(prefix+' · '+g.name+'：'+names.join(' 或 '))+'</span>':'';
  }).join('');
 }).join('');
 return '<div class="segment-bar"><div class="actions">'+button('选择筛选标签','segmentPick',target,'btn')+conditions+context.map(x=>tag(x)).join('')+
 ((context.length||conditions)?button('清除条件','segmentReset',target,'textbtn'):'')+'</div></div>';
}
function filterChoices(f){
 const catalog=labelCatalog();
 const groups=catalog.groups.map(g=>{
  const rows=catalog.tags.filter(t=>t.group===g.id).map(t=>{
   const boxes=[['include','包含',f.ids],['exclude','不包含',f.excludedIds]].map(([name,label,ids])=>
    '<label><input type="checkbox" name="'+name+'" aria-label="'+e(label+' '+g.name+' '+t.name)+'" value="'+e(t.id)+'" '+(ids?.includes(t.id)?'checked':'')+'> '+label+'</label>').join('');
   return '<div class="filter-choice" data-label-key="'+e(g.name+' '+t.name)+'"><span>'+e(t.name)+'</span>'+boxes+'</div>';
  }).join('');
  return rows?'<fieldset data-choice-group><legend>'+e(g.name)+'</legend>'+rows+'</fieldset>':'';
 }).join('');
 return '<p class="sub">包含：同组标签满足任一，所选各组都要满足。不包含：命中任一排除标签即剔除。</p>'+
 '<label class="formlabel">查找标签或标签组<input data-label-search placeholder="输入名称"></label><div class="choice-groups">'+groups+'</div>';
}
document.addEventListener('change',ev=>{
 const box=ev.target;
 if(!['segmentForm','scheduleForm','studioForm'].includes(box.form?.id)||!box.closest('.filter-choice')||!box.checked||box.type!=='checkbox')return;
 const other=box.closest('.filter-choice').querySelector('input[name="'+(box.name==='include'?'exclude':'include')+'"]');
 other.checked=false;
});
function groupedChoices(catalog,selected){
 return '<label class="formlabel">查找标签或标签组<input data-label-search placeholder="输入名称"></label><div class="choice-groups">'+catalog.groups.map(g=>{
  const labels=catalog.tags.filter(t=>t.group===g.id);
  return labels.length?'<fieldset data-choice-group><legend>'+e(g.name)+'</legend>'+labels.map(t=>'<label class="check" data-label-key="'+e(g.name+' '+t.name)+'"><input type="checkbox" name="labels" value="'+e(t.id)+'" '+(selected.includes(t.id)?'checked':'')+'>'+e(t.name)+'</label>').join('')+'</fieldset>':'';
 }).join('')+'</div>';
}
document.addEventListener('input',ev=>{
 if(!ev.target.matches('[data-label-search]'))return;
 const needle=ev.target.value.trim().toLowerCase();
 for(const group of ev.target.form.querySelectorAll('[data-choice-group]')){
  for(const label of group.querySelectorAll('[data-label-key]'))label.hidden=!label.dataset.labelKey.toLowerCase().includes(needle);
  group.hidden=!group.querySelector('[data-label-key]:not([hidden])');
 }
});
function tagsPage(){
 const catalog=labelCatalog(),groups=catalog.groups,query=tagView.query.trim().toLowerCase();
 const list=catalog.tags.filter(t=>(!tagView.group||tagView.group===t.group)&&t.name.toLowerCase().includes(query));
 const current=groups.find(g=>g.id===tagView.group);
 const groupButton=(id,name,count)=>'<button type="button" data-act="viewGroup" data-val="'+e(id)+'" aria-pressed="'+(id===tagView.group)+'"><span>'+e(name)+'</span><small>'+count+'</small></button>';
 const groupButtons=groups.map(g=>groupButton(g.id,g.name,catalog.tags.filter(t=>t.group===g.id).length));
 const picker='<div class="tag-group-select">'+field('标签组','labelGroupFilter',tagView.group,{choices:[['','全部标签'],...groups.map(g=>[g.id,g.name])]})+'</div>';
 const deleteButton=current&&!current.auto&&current.id!=='general'?button('删除分组','removeGroup',current.id,'textbtn'):'';
 const directory='<aside class="panel tag-directory"><div class="panelhead"><h2>标签组</h2><div class="actions">'+button('新建分组','editGroup','','btn light')+deleteButton+'</div></div>'+picker+
  '<nav aria-label="按组查看标签">'+groupButton('','全部标签',catalog.tags.length)+groupButtons.join('')+'</nav></aside>';
 const actions='<div class="actions">'+(current&&!current.auto&&current.id!=='general'?button('编辑分组','editGroup',current.id):'')+(!current?.auto?button('新建标签','editLabel','','btn'):'')+'</div>';
 const search='<form id="tagSearch" class="filters"><input name="query" aria-label="查找标签" placeholder="搜索'+(current?'组内':'全部')+'标签" value="'+e(tagView.query)+'"><button class="btn light">搜索</button></form>';
 const rows=list.map(t=>{
  const count=Object.values(state.people).filter(p=>t.matches?t.matches(p):p.tags?.includes(t.id)).length;
  const group=groups.find(g=>g.id===t.group);
  return entry(t.name,group.name+' · '+(t.matches?'业务记录自动计算':'运营维护'),tag(count+' 人'),t.matches?'tagAudience':'editLabel',t.id);
 }).join('');
 return head('标签管理','私域运营 · 人群分类')+'<div class="tag-library">'+directory+
  panel(e(current?.name||'全部标签')+' · '+list.length+' 个',search+(rows||empty(query?'没有匹配的标签':'组内还没有标签')),actions)+'</div>';
}
function segmentAction(act,id){
 if(!team())return false;
 switch(act){
 case 'segmentPick':{
  const f=currentSegment(id);
  dialog('选择人群标签',formMarkup('segmentForm',id,filterChoices(f),'应用到名单'),true);break;}
 case 'segmentReset':
  if(id==='userAssets')Object.assign(assetFilters.userAssets,{query:'',ids:[],excludedIds:[]});else peopleFilter={...freshFilter(),period:peopleFilter.period};
  render();break;
 case 'viewGroup':tagView.group=id;tagView.query='';render();break;
 case 'tagAudience':peopleFilter={...freshFilter(),ids:[id],period:ANY};go('users');break;
 case 'editGroup':{
  const group=state.labelGroups.find(g=>g.id===id);
  const controls=group&&id!=='general'?button('移除分组…','removeGroup',id):'';
  dialog(group?'维护标签组':'新建标签组',(id==='general'?'<p>未分组用于收纳尚未分类的标签。</p>':formMarkup('groupForm',id,field('组名称','name',group?.name,{required:true}),'保存分组'))+controls);break;}
 case 'removeGroup':{
  const group=state.labelGroups.find(g=>g.id===id&&g.id!=='general');
  if(!group)break;
  const labels=state.customerTags.filter(t=>t.group===id);
  const impact=labels.length?'组内 '+labels.length+' 个标签将移到「未分组」，顾客已有标签会保留。':'这是一个空分组。';
  const mergesConditions=f=>labels.some(t=>f.ids?.includes(t.id))&&state.customerTags.some(t=>t.group==='general'&&f.ids?.includes(t.id));
  const affected=[peopleFilter,assetFilters.userAssets,...state.editorial].some(mergesConditions);
  const note=affected?'<p>已有筛选同时包含本组和「未分组」的标签。合并后，这些包含条件按同组任一匹配，命中人数可能增加。</p>':'';
  dialog('删除分组「'+group.name+'」',formMarkup('removeGroupForm',id,'<p>'+impact+'</p>'+note,'移除并保留标签')+button('取消','close'));break;}
 default:return false;
 }
 return true;
}
function segmentSubmit(form,fields,val){
 const id=form.dataset.id;
 if(form.id==='segmentForm'){
  const f=currentSegment(id);
  Object.assign(f,{ids:fields.getAll('include'),excludedIds:fields.getAll('exclude')});close();render();return true;
 }
 if(form.id==='tagSearch'){tagView.query=val('query');render();return true}
 if(!['groupForm','removeGroupForm'].includes(form.id))return false;
 if(id==='general')return true;
 const group=state.labelGroups.find(g=>g.id===id);
 if(form.id==='removeGroupForm'){
  if(!group)return formError(form,'该分组已移除，请返回标签管理。');
  for(const t of state.customerTags)if(t.group===id)t.group='general';
  state.labelGroups=state.labelGroups.filter(g=>g.id!==id);
  if(tagView.group===id){tagView.group='general';tagView.query=''}
 }else{
  const name=val('name');
  if(!name||labelCatalog().groups.some(g=>g.id!==id&&g.name===name))return formError(form,'请填写尚未使用的组名称。');
  if(group)group.name=name;
  else{tagView.group=crypto.randomUUID();tagView.query='';state.labelGroups.push({id:tagView.group,name})}
 }
 save();close();render();return true;
}
