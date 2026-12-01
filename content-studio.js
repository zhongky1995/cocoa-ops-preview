'use strict';

const chatChannel='企微私聊', feedChannel='朋友圈';
const studioChannels=[chatChannel,feedChannel];
const studioTab={view:'内容库',channel:chatChannel,id:null};
const studioText=html=>({type:'text',html});
function initializeStudio(data){
 if(data.contentMaterials)return;
 data.contentMaterials=[
  {id:'city-image',title:'城市分享礼 · 礼盒主图',type:'image',url:'城市分享礼.jpg',version:1},
  {id:'city-film',title:'城市分享礼 · 礼盒展示短片',type:'video',url:'城市分享礼展示.mp4',version:1}
 ];
 data.docs.push({id:'city-guide',title:'城市分享礼 · 到店选礼邀请',category:'运营内容',store:'全部',owner:'私域运营',draft:'欢迎来店挑选城市分享礼。',versions:[],studioEvents:['双旦'],variants:{
  [chatChannel]:[studioText('<p>上次您提到想给朋友带份南京伴手礼，我们准备了一份<strong>城市分享礼</strong>，先给您看看。</p>'),{type:'image',asset:'city-image'},studioText('<p>这段短片可以看清礼盒的包装细节。</p>'),{type:'video',asset:'city-film'},studioText('<p>您打算送几位朋友？我可以按人数帮您搭配。</p>')],
  [feedChannel]:[studioText('<p>把旅行里的甜带给朋友。</p><p>这个周末，来店挑一份城市分享礼。想了解口味和自提安排，可以私聊我们。</p>'),{type:'image',asset:'city-image'}]
 }});
}
function studioSafe(html){
 const src=document.createElement('template'),dst=document.createElement('div');
 src.innerHTML=html||'';
 const tags=['P','DIV','BR','STRONG','B','I','EM','U','UL','OL','LI'];
 function copy(node,parent){
  if(node.nodeType===3){parent.append(document.createTextNode(node.data));return}
  if(node.nodeType!==1||['SCRIPT','STYLE'].includes(node.tagName))return;
  let el=parent;
  if(tags.includes(node.tagName)){el=document.createElement(node.tagName.toLowerCase());parent.append(el)}
  for(const child of node.childNodes)copy(child,el);
 }
 for(const node of src.content.childNodes)copy(node,dst);
 return dst.innerHTML;
}
function studioPlain(html){
 const el=document.createElement('div');el.innerHTML=studioSafe(html);
 let out='';
 function read(node){
  if(node.nodeType===3){out+=node.data;return}
  if(node.nodeName==='BR'){out+='\n';return}
  const line=['P','DIV','LI'].includes(node.nodeName);
  if(line&&out&&!out.endsWith('\n'))out+='\n';
  if(node.nodeName==='LI')out+='• ';
  for(const child of node.childNodes)read(child);
  if(line&&!out.endsWith('\n'))out+='\n';
 }
 for(const child of el.childNodes)read(child);
 return out.trim();
}
const studioMedia=id=>state.contentMaterials.find(a=>a.id===id);
const studioDoc=id=>state.docs.find(d=>d.id===id);
const studioDocs=()=>state.docs.filter(d=>d.variants||d.category==='运营内容'||state.editorial.some(i=>i.doc===d.id));
const studioPlans=id=>state.editorial.filter(i=>i.doc===id);
const studioEvents=d=>[...new Set([...(d.studioEvents||[]),...studioPlans(d.id).flatMap(i=>i.events)])];
function studioBlocks(d,ch){
 if(d.variants?.[ch])return d.variants[ch];
 const last=d.versions.filter(v=>v.channel===ch).at(-1);
 if(last)return structuredClone(last.blocks);
 return [studioText('<p>'+e(d.draft??d.versions.at(-1)?.body??'').replace(/\n/g,'<br>')+'</p>')];
}
function studioDescribe(blocks){
 return blocks.map(b=>b.type==='text'?studioPlain(b.html):'【'+(studioMedia(b.asset)?.title||'物料')+'】').filter(Boolean).join('\n\n');
}
function studioEditId(){const [,section,mode,id]=location.hash.slice(1).split('/');return section==='content'&&mode==='edit'?id:null}
function studioAssetMedia(a){
 if(!a)return '<span>物料缺失</span>';
 const src=a.url?' src="'+e(a.url)+'"':' data-local-media="'+e(a.id)+'"';
 return a.type==='video'?'<video controls playsinline preload="metadata" aria-label="'+e(a.title)+'"'+src+'></video>':'<img alt="'+e(a.title)+'"'+src+'>';
}
let studioDB;
const studioURLs=new Map();
function mediaStore(){
 if(!studioDB)studioDB=new Promise((resolve,reject)=>{
  const req=indexedDB.open('coco-content-media',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('files');
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
 return studioDB;
}
async function storeMedia(id,file){
 const db=await mediaStore();
 await new Promise((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error);tx.objectStore('files').put(file,id)});
}
async function loadMedia(id){
 if(!studioURLs.has(id))studioURLs.set(id,(async()=>{
  const db=await mediaStore();return new Promise((resolve,reject)=>{const req=db.transaction('files').objectStore('files').get(id);
   req.onsuccess=()=>resolve(req.result?URL.createObjectURL(req.result):'');req.onerror=()=>reject(req.error)});
 })());
 return studioURLs.get(id);
}
new MutationObserver(()=>{
 for(const el of document.querySelectorAll('[data-local-media]:not([data-loading])')){
  el.dataset.loading='1';loadMedia(el.dataset.localMedia).then(url=>{if(url)el.src=url;else el.replaceWith('此浏览器缺少该物料文件')}).catch(()=>el.replaceWith('物料读取失败'));
 }
}).observe(document.body,{childList:true,subtree:true});
function studioPreview(blocks,ch,owner='可可主角 · 门店顾问'){
 const text=b=>'<div class="cs-copy">'+e(studioPlain(b.html))+'</div>';
 const media=b=>studioAssetMedia(studioMedia(b.asset));
 const feed=ch===feedChannel;
 const body=feed?'<div class="cs-feed"><b>'+e(owner)+'</b>'+blocks.filter(b=>b.type==='text').map(text).join('')+'<div class="cs-gallery">'+blocks.filter(b=>b.type!=='text').map(media).join('')+'</div></div>':
 blocks.map(b=>'<div class="cs-msg"><span aria-hidden="true">可</span><div class="cs-bubble">'+(b.type==='text'?text(b):media(b))+'</div></div>').join('');
 return '<div class="cs-phone"><div class="cs-phonehead">'+(feed?'朋友圈':'与门店顾问的聊天')+'</div>'+body+'</div>';
}
function studioIssue(blocks,ch){
 if(!blocks.length||blocks.some(b=>b.type==='text'?!studioPlain(b.html):!studioMedia(b.asset)))return '请补齐空白内容，或移除空段后再安排发送。';
 if(ch===feedChannel){
  const imgs=blocks.filter(b=>b.type==='image').length,vid=blocks.filter(b=>b.type==='video').length;
  if(vid&&(imgs||vid>1)||imgs>9)return '朋友圈预览按一组图片（最多 9 张）或一个视频排版，请调整本渠道物料。';
 }
 return '';
}
function studioLibrary(){
 const id=studioEditId(),d=studioDoc(id);if(d&&studioDocs().includes(d))return studioEditor(d);
 const list=studioDocs().filter(doc=>contentFilter===ANY||studioEvents(doc).includes(contentFilter));
 const plans=state.editorial.filter(i=>contentFilter===ANY||i.events.includes(contentFilter)).slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 const cards=list.slice().reverse().map(doc=>{
  const blocks=studioBlocks(doc,chatChannel),media=blocks.find(b=>b.type==='image'),count=studioPlans(doc.id).length;
  return '<button class="cs-card" data-act="studioOpen" data-val="'+e(doc.id)+'">'+(media?studioAssetMedia(studioMedia(media.asset)):'')+'<span class="cs-cardcopy"><small>'+e(studioEvents(doc).join(' / ')||'日常运营')+'</small><strong>'+e(doc.title)+'</strong><span>'+e(studioDescribe(blocks).slice(0,70))+'</span><small>'+blocks.length+' 个聊天内容块 · '+count+' 次发布安排</small></span></button>';
 }).join('');
 return head('内容','私域运营')+'<div class="cs-controls"><div class="actions">'+['内容库','发布安排'].map(tab=>button(tab,'studioTab',tab,studioTab.view===tab?'btn':'btn light')).join('')+'</div>'+button('＋ 新建内容','studioNew',contentFilter,'btn')+'</div><div class="filters">'+select('关联活动','contentEvent',[ANY,...EVENT_NAMES],contentFilter)+'</div>'+
 (studioTab.view==='内容库'?'<div class="cs-cards">'+(cards||empty('此活动暂无内容'))+'</div>':panel('发布安排',plans.map(scheduleRow).join('')||empty('暂无发布安排')));
}
function studioConfig(d,ch){
 return d.sendDrafts?.[ch]||{date:calendarToday,time:'10:00',owner:d.owner||'私域运营',store:d.store||ANY,audience:ANY,events:d.studioEvents||studioEvents(d),ids:[],excludedIds:[],sop:'sop',shared:false};
}
function studioEditor(d){
 if(studioTab.id!==d.id){studioTab.id=d.id;studioTab.channel=studioChannels.includes(d.lastChannel)?d.lastChannel:chatChannel}
 const ch=studioTab.channel,blocks=studioBlocks(d,ch),cfg=studioConfig(d,ch);
 const editorBlocks=blocks.map((b,n)=>{
  const tools=button('↑','studioUp',n,'textbtn')+button('↓','studioDown',n,'textbtn')+button('移除','studioRemove',n,'textbtn');
  const media=studioMedia(b.asset);
  return '<section class="cs-block"><div class="cs-blockhead"><b>'+String(n+1).padStart(2,'0')+'　'+({text:'文案',image:'图片',video:'视频'}[b.type])+'</b><div>'+tools+'</div></div>'+
   (b.type==='text'?'<div class="cs-format">'+[['bold','粗体'],['italic','斜体'],['insertUnorderedList','列表']].map(([cmd,label])=>'<button type="button" data-format="'+cmd+'" data-n="'+n+'">'+label+'</button>').join('')+'</div><div class="cs-rich" role="textbox" aria-label="文案 '+(n+1)+'" contenteditable="true" data-edit-block="'+n+'">'+studioSafe(b.html)+'</div>':'<div class="cs-inlineasset">'+studioAssetMedia(media)+'<div><b>'+e(media?.title)+'</b><small>资产中心 · V'+e(media?.version)+'</small></div>'+button('更换','studioReplace',n,'textbtn')+'</div>')+'</section>';
 }).join('');
 return '<div class="actions">'+button('‹ 内容库','page','content','textbtn')+'</div>'+head(e(d.title),'私域运营 · 内容编排')+
 '<div class="cs-layout"><div class="cs-work"><div class="cs-toolbar"><div class="actions">'+studioChannels.map(c=>button(c,'studioChannel',c,c===ch?'btn':'btn light')).join('')+'</div>'+'<div class="actions">'+button('预览','studioPreview')+button('发送设置','studioSettings')+button('保存草稿','studioSave','','btn light')+'</div></div>'+
 '<p class="sub">'+(ch===chatChannel?'每个内容块对应一条消息。文案内可换行，调整块顺序即可调整发送顺序。':'编辑这条动态的文案和配图或视频。客户预览将文案合并在上方，媒体按排列顺序展示。')+'</p>'+
 field('内部内容名称','studioTitle',d.title,{required:true})+editorBlocks+'<div class="actions">'+button('＋ 文案','studioAddText')+button('＋ 图片','studioPick','image')+button('＋ 视频','studioPick','video')+'</div>'+
 '<h2 class="cs-section">发送设置</h2><form id="studioForm" data-id="'+e(d.id)+'"><div class="cs-fields">'+field('执行成员','owner',cfg.owner,{required:true})+field('门店范围','store',cfg.store,{choices:d.store===ANY?[ANY,...stores]:[d.store]})+
 calendarInput('计划日期','date','date',cfg.date)+calendarInput('计划时间','time','time',cfg.time)+field(ch===chatChannel?'接收人群':'可见人群','audience',cfg.audience,{choices:[ANY,...ACTIONS]})+
 field('执行 SOP','sop',cfg.sop,{choices:[['','未指定'],...state.docs.filter(doc=>categoryOf(doc)==='SOP 与口径'&&doc.versions.length).map(doc=>[doc.id,doc.title])]})+field('发布前置事项','requires',cfg.requires||'',{choices:[['','无'],...state.tasks.map(t=>[t.id,t.title])]})+'</div>'+
 '<fieldset><legend>关联活动</legend>'+EVENT_NAMES.map(ev=>'<label class="check"><input type="checkbox" name="events" value="'+e(ev)+'" '+(cfg.events.includes(ev)?'checked':'')+'>'+e(ev)+'</label>').join('')+'</fieldset>'+
 '<details><summary>按用户标签限定范围</summary>'+filterChoices(cfg)+'</details><p class="meta" id="studioCount"></p><label class="check"><input type="checkbox" name="shared" '+(cfg.shared?'checked':'')+'>向品牌和适用门店展示本次安排及版本</label>'+
 '<div class="actions"><button class="btn" name="plan">保存至运营日历</button><button class="btn light" name="send">创建模拟发送任务</button></div><p class="notice" role="alert"></p></form></div>'+
 '<aside class="cs-side"><h3>客户视角预览</h3><div id="studioPreview">'+studioPreview(blocks,ch,cfg.owner)+'</div><p class="sub">模拟渠道排版。文案按客户可见的文本和换行展示。</p></aside></div>'+
 panel('这组内容的发布安排',studioPlans(d.id).map(scheduleRow).join('')||empty('尚未安排发布'));
}
function studioReadConfig(form){
 const fields=new FormData(form);return {owner:String(fields.get('owner')||'').trim(),store:fields.get('store'),date:fields.get('date'),time:fields.get('time'),audience:fields.get('audience'),ids:fields.getAll('include'),excludedIds:fields.getAll('exclude'),events:fields.getAll('events'),sop:fields.get('sop'),requires:fields.get('requires'),shared:fields.has('shared')};
}
function studioCapture(){
 const form=$('#studioForm'),d=studioDoc(studioEditId());if(!team()||!form||!d)return;
 const ch=studioTab.channel,blocks=studioBlocks(d,ch);
 for(const el of document.querySelectorAll('[data-edit-block]'))blocks[Number(el.dataset.editBlock)].html=studioSafe(el.innerHTML);
 (d.variants??={})[ch]=blocks;
 const cfg=studioReadConfig(form);(d.sendDrafts??={})[ch]=cfg;d.lastChannel=ch;
 d.studioEvents=[...new Set(Object.values(d.sendDrafts).flatMap(c=>c.events))];
 d.title=$('[name="studioTitle"]').value.trim()||d.title;d.draft=studioDescribe(blocks);
 return {d,ch,blocks,cfg};
}
function studioRefreshPreview(){
 const result=studioCapture();if(!result)return;
 const {blocks,ch,cfg}=result;
 $('#studioPreview').innerHTML=studioPreview(blocks,ch,cfg.owner);
 studioUpdateCount(cfg);
}
function studioUpdateCount(cfg){
 const label=$('#studioCount');if(label)label.textContent='当前匹配 '+matchingPeople(schedulePeople(cfg)).length+' 位模拟用户';
}
function studioPersist(){save();if(memory)toast('浏览器存储不可用，本次修改仅在当前页面保留')}
function studioCreate(event,date,store=ANY){
 const id=crypto.randomUUID(),events=EVENT_NAMES.includes(event)?[event]:[];
 const d={id,title:'未命名内容',category:'运营内容',store:ANY,owner:'私域运营',draft:'',versions:[],studioEvents:events,variants:{[chatChannel]:[studioText('')]}};
 d.sendDrafts={[chatChannel]:{...studioConfig(d,chatChannel),date:date||calendarToday,store}};
 state.docs.push(d);studioPersist();go('content/edit/'+id);
}
function studioPicker(type,index){
 const assets=state.contentMaterials.filter(a=>a.type===type);
 dialog('选择'+(type==='image'?'图片':'视频')+'物料','<div class="cs-picker">'+assets.map(a=>'<div>'+studioAssetMedia(a)+'<b>'+e(a.title)+'</b>'+button('使用此版 V'+a.version,'studioUse',a.id+'|'+index)+'</div>').join('')+'</div><label class="formlabel">上传并加入资产库<input type="file" id="studioUpload" data-index="'+index+'" accept="'+type+'/*" data-type="'+type+'"></label><p class="notice" role="alert"></p>');
}
function studioUse(asset,index){
 const r=studioCapture();if(!r||!asset)return;
 const block={type:asset.type,asset:asset.id};if(index<0)r.blocks.push(block);else r.blocks[index]=block;
 close();studioPersist();render();
}
async function studioUpload(input){
 const file=input.files[0];if(!file||!team())return;
 const type=input.dataset.type,index=Number(input.dataset.index),docId=studioEditId(),ch=studioTab.channel;
 if(!file.type.startsWith(type+'/')){toast('请选择对应类型的媒体文件');return}
 const id=crypto.randomUUID();input.disabled=true;
 try{await storeMedia(id,file);if(!team()||studioEditId()!==docId||studioTab.channel!==ch)return;
 const asset={id,title:file.name,type,version:1};state.contentMaterials.push(asset);studioUse(asset,index);
 }catch{input.disabled=false;toast('保存物料失败，请检查浏览器存储后重试')}
}
function studioAssetList(event){
 const docs=studioDocs().filter(d=>!event||studioEvents(d).includes(event));
 const refs=(blocks,id)=>blocks?.some(b=>b.asset===id);
 const rows=state.contentMaterials.map(a=>{
  const related=docs.flatMap(d=>{
   const variants=Object.entries(d.variants||{}).filter(([,blocks])=>refs(blocks,a.id)).map(([ch])=>button(e(d.title)+' · '+ch+'草稿','studioOpen',d.id+'|'+ch,'textbtn'));
   const versions=d.versions.filter(v=>refs(v.blocks,a.id)&&(!event||studioPlans(d.id).some(i=>i.events.includes(event)&&i.version===v.v))).map(v=>button(e(d.title)+' · V'+v.v,'version',d.id+'|'+v.v,'textbtn'));
   return [...variants,...versions];
  });
  if(event&&!related.length&&!a.events?.includes(event))return '';
  return '<div class="cs-assetrow">'+studioAssetMedia(a)+'<div><strong>'+e(a.title)+'</strong><small>'+({image:'图片',video:'视频'}[a.type])+' · V'+a.version+'</small><div>'+related.join('')+'</div></div></div>';
 }).join('');
 const attach=event?'<form id="studioEventMedia" data-event="'+e(event)+'">'+field('从资产库添加活动物料','asset','',{choices:[['','选择物料'],...state.contentMaterials.filter(a=>!a.events?.includes(event)).map(a=>[a.id,a.title])]})+'<button class="btn light">关联到活动</button></form>':'';
 dialog((event?event+'活动':'资产中心')+' · 内容物料',(rows||empty('尚无关联物料'))+attach,true);
}
function studioSubmit(form,submitter){
 const r=studioCapture();if(!r)return;
 const {d,ch,blocks,cfg}=r,send=submitter?.name==='send';
 const issue=studioIssue(blocks,ch);
 if(issue)return formError(form,issue);
 if(!$('[name="studioTitle"]').value.trim()||!cfg.owner||!validDemoDate(cfg.date)||!cfg.time)return formError(form,'请填写内容名称、执行成员、计划日期和时间。');
 if(send&&!scheduleReady(cfg))return formError(form,'请先完成前置事项，或先保存至运营日历。');
 const people=matchingPeople(schedulePeople(cfg)).map(p=>p.id);
 if(send&&!people.length)return formError(form,'当前人群为空，请调整发送范围。');
 const version=d.versions.findLast(v=>v.channel===ch&&v.contentTitle===d.title&&JSON.stringify(v.blocks)===JSON.stringify(blocks))||
 {v:(d.versions.at(-1)?.v||0)+1,channel:ch,contentTitle:d.title,blocks:structuredClone(blocks),body:studioDescribe(blocks),month:calendarToday.slice(0,7),date:calendarToday,receipt:'待反馈'};
 if(!d.versions.includes(version))d.versions.push(version);
 const item={...cfg,id:crypto.randomUUID(),doc:d.id,channel:ch,version:version.v,studio:true,originalDate:cfg.date,posts:[]};
 if(send)item.dispatch={targets:people,at:SERVICE_CLOCK};
 state.editorial.push(item);studioPersist();render();scheduleDetail(item.id);
 toast(send?'模拟发送任务已创建，等待成员执行':'已将此版本加入运营日历');
}
function studioDispatch(id){
 const i=state.editorial.find(row=>row.id===id);
 if(!team()||!i?.studio||i.dispatch||i.posts.length)return;
 if(!scheduleReady(i))return toast('请先完成发布前置事项');
 const targets=matchingPeople(schedulePeople(i)).map(p=>p.id);
 if(!targets.length)return toast('当前人群为空，请重新配置安排');
 i.dispatch={targets,at:SERVICE_CLOCK};studioPersist();render();scheduleDetail(id);
}
function studioRecord(id){
 const i=state.editorial.find(row=>row.id===id);
 if(!team()||!i?.dispatch||i.posts.length||!scheduleReady(i))return;
 if(!recordedByNow(i.date,i.time))return toast('该任务尚未到计划执行时间');
 const v=plannedVersion(i);if(!v)return;
 i.posts.push({v:v.v,plannedVersion:v.v,owner:i.owner,title:v.contentTitle,shared:i.shared,channel:i.channel,store:i.store,events:[...i.events],originalDate:i.originalDate,planned:i.date,date:calendarToday,time:SERVICE_CLOCK.slice(11,16),proof:'模拟成员执行确认 · '+i.owner});
 studioPersist();render();scheduleDetail(id);toast('已登记模拟实发，运营日历与报告已同步');
}
function studioMoveSubmit(form,val){
 const i=state.editorial.find(row=>row.id===form.dataset.id);if(!i?.studio||i.dispatch)return;
 if(!validDemoDate(val('date'))||!val('time'))return formError(form,'请选择计划日期和时间。');
 (i.moves??=[]).push({at:calendarToday,from:i.date+' '+i.time,to:val('date')+' '+val('time')});
 Object.assign(i,{date:val('date'),time:val('time')});studioPersist();render();scheduleDetail(i.id);
}
function studioScheduleActions(i){
 return button('打开内容编排','studioOpen',i.doc+'|'+i.channel)+(i.posts.length?'':!i.dispatch?button('调整发布时间','studioMove',i.id)+button('创建模拟发送任务','studioDispatch',i.id,'btn'):
 button('模拟成员确认'+(i.channel===feedChannel?'发表':'发送'),'studioRecord',i.id,'btn'));
}
function studioActions(act,val){
 if(!act.startsWith('studio'))return false;
 if(!team())return true;
 if(act==='studioRecipients'){
  const i=state.editorial.find(row=>row.id===val);
  if(i?.dispatch)dialog('任务创建时的目标名单',i.dispatch.targets.map(id=>{const p=state.people[id];return p?entry(p.name,p.store+' · '+p.id,'','person',p.id):''}).join('')||empty('没有目标用户'),true);return true;
 }
 if(act==='studioReportPosts'){
  const {from,end}=reportPeriod(page);
  const rows=state.editorial.flatMap(i=>i.posts.flatMap((p,n)=>recordedByNow(p.date,p.time)&&p.date>=from&&p.date<=end&&(reportView.store===ANY||p.store===reportView.store)?[entry(p.title||docFor(i).title,p.date+' · '+p.channel,tag('V'+p.v),'calPost',i.id+'|'+n)]:[]));
  dialog('本期实发记录',rows.join('')||empty('本期暂无实发记录'));return true;
 }
 if(act==='studioTab'){studioTab.view=val;render();return true}
 if(act==='studioDayNew'){studioCreate(calendarState.event,calendarState.date,calendarState.store);return true}
 if(act==='studioNew'){studioCreate(val);return true}
 if(act==='studioAssets'){studioAssetList(val);return true}
 if(act==='studioOpen'){
  const [id,ch]=val.split('|');if(!studioDocs().some(d=>d.id===id))return true;
  studioTab.id=id;studioTab.channel=studioChannels.includes(ch)?ch:studioDoc(id).lastChannel||chatChannel;
  go('content/edit/'+id);return true;
 }
 if(act==='studioMove'){
  const i=state.editorial.find(row=>row.id===val);if(!i?.studio||i.dispatch)return true;
  dialog('调整发布时间',formMarkup('studioMove',i.id,calendarInput('计划日期','date','date',i.date)+calendarInput('计划时间','time','time',i.time),'保存新时间'));return true;
 }
 if(act==='studioDispatch'){studioDispatch(val);return true}
 if(act==='studioRecord'){studioRecord(val);return true}
 const r=studioCapture();if(!r)return true;
 const idx=Number(val),blocks=r.blocks;
 switch(act){
  case 'studioPreview':dialog(r.ch+' · 客户预览',studioPreview(blocks,r.ch,r.cfg.owner));return true;
  case 'studioSettings':$('#studioForm').scrollIntoView({block:'start'});$('#studioForm [name="owner"]').focus({preventScroll:true});return true;
  case 'studioChannel':
   if(!r.d.variants[val])r.d.variants[val]=structuredClone(blocks);
   studioTab.channel=val;r.d.lastChannel=val;break;
  case 'studioSave':studioPersist();render();toast(memory?'仅保存在当前页面':'内容草稿和发送设置已保存');return true;
  case 'studioAddText':blocks.push(studioText(''));break;
  case 'studioRemove':blocks.splice(idx,1);break;
  case 'studioUp':if(idx>0)[blocks[idx-1],blocks[idx]]=[blocks[idx],blocks[idx-1]];break;
  case 'studioDown':if(idx<blocks.length-1)[blocks[idx+1],blocks[idx]]=[blocks[idx],blocks[idx+1]];break;
  case 'studioPick':studioPicker(val,-1);return true;
  case 'studioReplace':studioPicker(blocks[idx].type,idx);return true;
  case 'studioUse':{const [asset,index]=val.split('|');studioUse(studioMedia(asset),Number(index));return true}
 }
 studioPersist();render();if(act==='studioAddText')document.querySelector('.cs-block:last-of-type .cs-rich')?.focus();return true;
}
document.addEventListener('mousedown',ev=>{if(ev.target.closest('[data-format]'))ev.preventDefault()});
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-format]');if(!team()||!b)return;
 const editor=document.querySelector('[data-edit-block="'+b.dataset.n+'"]');editor.focus();
 document.execCommand(b.dataset.format);studioRefreshPreview();studioPersist();
});
document.addEventListener('paste',ev=>{
 if(!ev.target.closest('.cs-rich'))return;
 ev.preventDefault();
 const html=ev.clipboardData.getData('text/html');
 document.execCommand('insertHTML',false,html?studioSafe(html):e(ev.clipboardData.getData('text/plain')).replace(/\n/g,'<br>'));
});
document.addEventListener('drop',ev=>{if(ev.target.closest('.cs-rich'))ev.preventDefault()});
document.addEventListener('input',ev=>{
 if(ev.target.closest('.cs-rich')||ev.target.matches('[name="studioTitle"]')||ev.target.form?.id==='studioForm'&&!ev.target.hasAttribute('data-label-search')){
  studioRefreshPreview();studioPersist();
 }
});
document.addEventListener('change',ev=>{
 if(ev.target.id==='studioUpload')studioUpload(ev.target);
 else if(ev.target.form?.id==='studioForm'){studioRefreshPreview();studioPersist()}
});
