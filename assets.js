'use strict';

const assetFilters={
 assets:{query:'',category:'全部'},
 userAssets:{query:'',ids:[],excludedIds:[]},
 systems:{query:'',status:'全部'}
};
const inventoryStates=['待盘点','已登记','待移交','已记录交接'];
function initializeAssets(data){
 data.referenceDocs??=[
  {id:'first-term',title:'首期私域运营落地方案',note:'13 周执行计划、运营日历、首单至三单流程与交付安排。',url:''},
  {id:'annual',title:'年度私域运营方案',note:'年度建设蓝图、经营策略、营销日历及交付清单。',url:''}
 ];
 data.systemInventory??=CONNECTIONS.map(([title,usage,dependency],i)=>({
  id:'sys-'+i,title,usage,dependency,owner:'待核对',status:'待盘点',handover:'待补充'
 }));
}
function assetSearch(route,placeholder,filters=''){
 const f=assetFilters[route];
 return '<div class="asset-search"><form id="assetSearch" data-id="'+route+'"><label>搜索<input name="query" value="'+e(f.query)+'" placeholder="'+e(placeholder)+'"></label><button class="btn">查询</button></form>'+
 filters+button('清除筛选','assetClear',route,'textbtn')+'</div>';
}
function assetMatch(query,parts){
 const text=parts.filter(Boolean).join(' ').toLowerCase();
 return query.trim().toLowerCase().split(/\s+/).every(word=>text.includes(word));
}
function knowledgePage(){
 const f=assetFilters.assets,rows=[];
 if(f.category==='全部'||f.category==='原址资料'){
  for(const r of state.referenceDocs){
   if(assetMatch(f.query,[r.title,r.note,'原址资料 飞书 方案']))
    rows.push(entry(r.title,'原址资料 · '+r.note,tag(r.url?'原文链接':'评审示例'),'assetReference',r.id));
  }
 }
 for(const d of visibleDocs()){
  const category=categoryOf(d);
  if(f.category!=='全部'&&f.category!==category)continue;
  const common=[d.title,d.owner,category,d.event,d.store,...state.editorial.filter(i=>i.doc===d.id).flatMap(i=>i.events)];
  const versions=d.versions.slice().reverse();
  const matched=versions.find(v=>assetMatch(f.query,[...common,v.body,v.date,'V'+v.v,v.month,v.receipt]));
  const draftMatch=team()&&d.draft!=null&&assetMatch(f.query,[...common,d.draft,'内部草稿']);
  if(!matched&&!draftMatch)continue;
  const subtitle=[category,d.owner,matched?matched.date:'内部草稿'].join(' · ');
  if(matched)rows.push(entry(d.title,subtitle,tag('V'+matched.v),'version',d.id+'|'+matched.v));
  else rows.push(entry(d.title,subtitle,tag('草稿'),'doc',d.id));
 }
 return head('项目资料','资产中心 · 知识资产')+button('查看内容物料库','studioAssets')+
 assetSearch('assets','标题、正文、负责人或版本',select('资料类别','assetCategory',['全部','原址资料','SOP 与口径','运营内容','结果与交付'],f.category))+
 panel('资料目录 · '+rows.length+' 份',rows.join('')||empty('没有找到对应资料。可缩短关键词或清除筛选。'),
 '<div class="actions">'+button('登记原文链接','assetEditRef','','btn light')+button('新建文档','newDocument','','btn')+'</div>');
}
function referenceDetail(id){
 const r=state.referenceDocs.find(item=>item.id===id);if(!r)return;
 dialog(r.title,'<dl class="details">'+info('资料说明',r.note)+info('访问方式',r.url?'按原文平台已有权限访问':'公开评审版仅展示资料索引和关联工作。')+'</dl>'+assetTasks('ref:'+id)+
 '<div class="actions">'+(r.url?'<a class="btn" href="'+e(r.url)+'" target="_blank" rel="noopener noreferrer">打开原文 ↗</a>':'')+
 button('维护索引','assetEditRef',r.id)+'</div>');
}
function editReference(id){
 const r=state.referenceDocs.find(item=>item.id===id);
 dialog(r?'维护原文索引':'登记原文链接',formMarkup('assetReferenceForm',id,
 field('资料名称','title',r?.title,{required:true})+field('原文地址（HTTPS）','url',r?.url,{required:true})+
 field('资料说明','note',r?.note,{multiline:true}),'保存索引'));
}
function assetPersonFilter(){
 const f=assetFilters.userAssets;
 return {...freshFilter(),period:ANY,search:f.query,ids:f.ids,excludedIds:f.excludedIds};
}
function peopleAssetsPage(){
 const f=assetFilters.userAssets,rows=matchingPeople(assetPersonFilter());
 return head('用户资产','资产中心 · 顾客档案')+
 segmentBar('userAssets')+assetSearch('userAssets','姓名、用户标识或订单号')+
 '<div class="summary">'+['新加','咨询','已购','复购'].map(stage=>'<div><small>'+stage+'</small><b>'+rows.filter(p=>personStage(p)===stage).length+' 位</b></div>').join('')+'</div>'+
 panel('用户档案 · '+rows.length+' 位',rows.map(customerRow).join('')||empty('当前条件没有匹配用户。'),
 button('在私域运营中跟进','assetFollow','','btn light'));
}
function systemAssetsPage(){
 const f=assetFilters.systems;
 const rows=state.systemInventory.filter(s=>(f.status==='全部'||s.status===f.status)&&assetMatch(f.query,[s.title,s.owner,s.usage,s.dependency,s.handover]));
 return head('系统资产','资产中心 · 系统与配置')+
 assetSearch('systems','系统、用途、维护人或交接说明',select('盘点状态','assetStatus',['全部',...inventoryStates],f.status))+
 panel('系统登记册 · '+rows.length+' 项',rows.map(s=>entry(s.title,s.owner+' · '+s.usage,tag(s.status),'assetSystem',s.id)).join('')||empty('当前条件没有匹配的系统。'),
 button('登记系统','assetEditSystem','','btn'));
}
function systemDetail(id){
 const s=state.systemInventory.find(item=>item.id===id);if(!s)return;
 dialog(s.title,tag(s.status)+'<dl class="details">'+info('用途或配置',s.usage)+info('维护责任',s.owner)+info('接入与运行条件',s.dependency)+info('交接说明',s.handover)+'</dl>'+assetTasks('sys:'+id)+
 '<div class="actions">'+button('维护系统记录','assetEditSystem',id,'btn')+
 (['sys-1','sys-2'].includes(id)?button('查看模拟数据核对','page','sync'):'')+button('查看接入清单','page','scope')+'</div>');
}
function editSystemAsset(id){
 const s=state.systemInventory.find(item=>item.id===id);
 dialog(s?'维护系统记录':'登记系统资产',formMarkup('assetSystemForm',id,
 field('系统或配置名称','title',s?.title,{required:true})+field('用途或配置','usage',s?.usage,{required:true})+
 field('维护责任','owner',s?.owner||'待核对',{required:true})+field('盘点状态','status',s?.status||inventoryStates[0],{choices:inventoryStates})+
 field('接入与运行条件','dependency',s?.dependency,{multiline:true})+field('交接说明','handover',s?.handover,{multiline:true}),'保存记录'));
}
function assetAction(action,id){
 if(!team())return false;
 switch(action){
 case 'assetClear':
  if(id==='userAssets'){Object.assign(assetFilters[id],{ids:[],excludedIds:[],query:''});render();return true}
  for(const key of Object.keys(assetFilters[id]))assetFilters[id][key]=key==='query'?'':'全部';
  render();return true;
 case 'assetReference':referenceDetail(id);return true;
 case 'assetEditRef':editReference(id);return true;
 case 'assetSystem':systemDetail(id);return true;
 case 'assetEditSystem':editSystemAsset(id);return true;
 case 'assetFollow':peopleFilter=assetPersonFilter();go('users');return true;
 default:return false;
 }
}
function assetSubmit(form,val){
 const id=form.dataset.id;
 if(form.id==='assetSearch'){assetFilters[id].query=val('query');render();return true}
 if(form.id==='assetReferenceForm'){
  let url;
  try{url=new URL(val('url'))}catch{}
  if(!val('title')||url?.protocol!=='https:'||url.username||url.password)return formError(form,'请填写资料名称和有效的 HTTPS 原文地址。');
  const duplicate=state.referenceDocs.find(r=>r.id!==id&&r.url===url.href);
  if(duplicate)return formError(form,'该原址已登记为「'+duplicate.title+'」。');
  const r=state.referenceDocs.find(item=>item.id===id)||{id:crypto.randomUUID()};
  Object.assign(r,{title:val('title'),url:url.href,note:val('note')});
  if(!id)state.referenceDocs.push(r);
  save();render();referenceDetail(r.id);toast('原文索引已保存');return true;
 }
 if(form.id==='assetSystemForm'){
  if(!['title','usage','owner'].every(k=>val(k)))return formError(form,'请填写名称、用途和维护责任。');
  const s=state.systemInventory.find(item=>item.id===id)||{id:crypto.randomUUID()};
  for(const key of ['title','usage','owner','status','dependency','handover'])s[key]=val(key);
  if(!id)state.systemInventory.push(s);
  save();render();systemDetail(s.id);toast('系统记录已保存');return true;
 }
 return false;
}
