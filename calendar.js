'use strict';

const calendarToday=SERVICE_CLOCK.slice(0,10);
const calendarState={date:calendarToday,mode:'week',event:ANY,store:ANY,owner:ANY};
const calendarDays=['一','二','三','四','五','六','日'];

function initializeCalendar(data){
 for(const [name,start,end,description] of [['双旦','2026-12-14','2027-01-03','12 月筹备 · 元旦后复盘'],['春节','2027-01-18','2027-02-21','1 月备货 · 2 月执行']]){
  const event=data.events[name];
  if(event.start===undefined)Object.assign(event,event.dates===description?{start,end}:{start:'',end:''});
 }
 for(const item of data.editorial){
  const doc=data.docs.find(d=>d.id===item.doc);
  const gift=item.id==='schedule-gift',sample=gift||item.id==='schedule-talk';
  item.owner??=doc.owner;
  item.store??=doc.store;
  item.shared??=sample;
  item.time??=sample?(gift?'16:00':'17:00'):'';
  item.requires??=gift?'shipping':'';
  item.sop??=sample?'sop':'';
  for(const post of item.posts){
   post.shared??=false;
   post.store??=item.store;
   post.events??=[...item.events];
  }
 }
}
function calendarDate(value){
 if(validDemoDate(value||''))return value;
 const short=/^(\d{2})\.(\d{2})$/.exec(value||'');
 if(!short)return '';
 const date=(short[1]==='12'?'2026':'2027')+'-'+short[1]+'-'+short[2];
 return validDemoDate(date)?date:'';
}
function calendarInput(label,name,type,value){
 return '<label class="formlabel">'+e(label)+'<input type="'+type+'" name="'+name+'" value="'+e(value||'')+'"></label>';
}
function calendarItemVisible(item){
 const doc=docFor(item);
 return team()||!!(item.shared&&doc&&!doc.reportKey&&allowed(item.store)&&allowed(doc.store));
}
function scheduleReady(item){
 const t=state.tasks.find(t=>t.id===item.requires);
 return !item.requires||!!t&&(t.status==='已完成'||!!activeTaskReceipt(t));
}
function plannedVersion(item){
 const versions=docFor(item).versions.filter(v=>item.studio||!v.blocks);
 return item.version?versions.find(v=>v.v===item.version):versions.at(-1);
}
function schedulePeople(item){
 return {...freshFilter(),period:ANY,action:item.audience,store:item.store||ANY,ids:item.ids||[],excludedIds:item.excludedIds||[]};
}
function activityDates(event){
 return event.start&&event.end?event.start+' 至 '+event.end:'待排期';
}
function samePlan(item,post){
 return post.channel===item.channel&&post.store===item.store&&
  (post.planned===undefined||post.planned===item.date)&&
  post.events.length===item.events.length&&post.events.every(ev=>item.events.includes(ev));
}
function recordedByNow(date,time){
 return validDemoDate(date)&&date+(time?'T'+time:'')<=SERVICE_CLOCK;
}
function visiblePost(item,post){
 return team()||(post.shared===true&&allowed(post.store)&&visibleDocs().some(d=>d.id===item.doc));
}
function postDetail(value){
 const [id,index]=value.split('|'),item=state.editorial.find(i=>i.id===id),post=item?.posts[Number(index)];
 if(!post||!visiblePost(item,post))return;
 dialog((post.title||docFor(item).title)+' · 实发记录','<dl class="details">'+info('实际发布',[post.date,post.time].filter(Boolean).join(' '))+
 info('发布门店',post.store)+info('渠道',post.channel)+info('活动',post.events.join('、')||'日常运营')+
 info('计划日期',post.planned||'未留存')+(team()?info('发布凭证',post.proof):'')+'</dl>'+
 button('查看实发版本 V'+post.v,'version',item.doc+'|'+post.v));
}
function planMarker(date){
 const label=servicePlan.milestones[date];
 return label?'<span class="cal-milestone" title="首期方案节点">'+e(label)+'</span>':'';
}
function planContext(date){
 const week=servicePlan.weeks.find(w=>w.start<=date&&date<=w.end);
 if(!week)return '';
 return '<div class="note"><b>首期方案 · '+e(week.title)+'</b><p>'+e(week.start+' 至 '+week.end+'　'+week.note)+'</p></div>';
}
function calendarRows(){
 const rows=[];
 for(const [id,a] of Object.entries(state.events)){
  if(role===STORE&&!a.stores.includes('南京'))continue;
  rows.push({kind:'活动档期',id,title:a.title,from:a.start,to:a.end,owner:a.owner,stores:a.stores.filter(allowed),events:[id],status:a.stage,action:'event'});
 }
 for(const i of state.editorial){
  if(calendarItemVisible(i))rows.push({kind:'内容安排',id:i.id,title:plannedVersion(i)?.contentTitle||docFor(i).title,from:i.date,to:i.date,time:i.time,owner:i.owner,stores:[i.store],events:i.events,status:scheduleStatus(i),action:'calendarContent'});
  for(const [index,post] of i.posts.entries()){
   if(!recordedByNow(post.date,post.time)||!visiblePost(i,post))continue;
   if(calendarItemVisible(i)&&post.date===i.date&&samePlan(i,post)&&(!post.owner||post.owner===i.owner)&&post.v===plannedVersion(i)?.v)continue;
   rows.push({kind:'内容安排',id:i.id+'|'+index,title:post.title||docFor(i).title,from:post.date,to:post.date,time:post.time,owner:post.owner||i.owner,stores:[post.store],events:post.events,status:'已实发 V'+post.v,actual:true,action:'calPost'});
  }
 }
 for(const t of visibleTasks()){
  const date=calendarDate(t.due);
  rows.push({kind:'执行动作',id:t.id,title:t.title,from:date,to:date,time:t.time,owner:t.owner,stores:[t.store],events:EVENT_NAMES.filter(n=>t.event.includes(n)),status:taskDisplayStatus(t),action:'task'});
 }
 return rows;
}
function onCalendarDay(row,day){return !!row.from&&row.from<=day&&day<=row.to}
function calendarEntry(row){
 return entry(row.title,[row.kind==='活动档期'?row.from+' 至 '+row.to:row.time||'当日',row.owner,row.stores.join('、')].join(' · '),tag(row.status),row.action,row.id);
}
function calendarTodayStrip(){
 const rows=calendarRows().filter(r=>r.kind!=='活动档期'&&!r.actual&&onCalendarDay(r,calendarToday));
 return '<section class="cal-today"><strong>今日运营安排</strong>'+rows.slice(0,2).map(r=>button(e((r.time?r.time+'　':'')+r.title),r.action,r.id,'textbtn')).join('')+button('查看日历 · '+rows.length+' 项','calTodayOpen','','btn light')+'</section>';
}
function calendarDayButton(date,label,cls=''){
 return '<button class="cal-day '+cls+(date===calendarState.date?' chosen':'')+'" data-act="calDay" data-val="'+date+'" aria-label="选择 '+date+'" aria-pressed="'+(date===calendarState.date)+'">'+label+'</button>';
}
function calendarBands(events,days){
 return events.filter(r=>r.from<=days[6]&&r.to>=days[0]&&r.from).map(r=>{
  const start=days.findIndex(d=>onCalendarDay(r,d)),end=days.findLastIndex(d=>onCalendarDay(r,d));
  return '<button class="cal-band" style="grid-column:'+String(start+1)+' / span '+(end-start+1)+'" data-act="event" data-val="'+e(r.id)+'">'+e(r.title+' · '+r.status)+'</button>';
 }).join('');
}
function calendarWeek(days,rows){
 const dates=days.map((d,i)=>calendarDayButton(d,'周'+calendarDays[i]+'<strong>'+d.slice(5).replace('-','/')+'</strong>'+planMarker(d))).join('');
 const lanes=['内容安排','执行动作'].map((kind,index)=>{
  const cells=days.map(day=>'<div class="cal-cell">'+rows.filter(r=>r.kind===kind&&r.from===day).map(r=>
   '<button class="cal-card '+(index?'task':'content')+'" data-act="'+r.action+'" data-val="'+e(r.id)+'"><small>'+e(r.time||'截止当日')+'</small><b>'+e(r.title)+'</b><small>'+e(r.status)+'</small></button>').join('')+'</div>').join('');
  return '<div class="cal-lane-label">'+kind+'</div><div class="cal-grid">'+cells+'</div>';
 }).join('');
 return '<div class="cal-grid cal-dates">'+dates+'</div><div class="cal-week-body"><div class="cal-lane-label">活动档期</div><div class="cal-grid cal-bands">'+(calendarBands(rows.filter(r=>r.kind==='活动档期'),days)||'<small>本周暂无活动</small>')+'</div>'+lanes+'</div>';
}
function calendarMonth(first,rows){
 const month=calendarState.date.slice(0,7),start=weekStart(first);
 let body='<div class="cal-grid cal-names">'+calendarDays.map(n=>'<span>周'+n+'</span>').join('')+'</div>';
 for(let day=start;day<=month+'-31';day=offsetDay(day,7)){
  if(day>first&&!day.startsWith(month))break;
  const days=Array.from({length:7},(_,i)=>offsetDay(day,i));
  body+='<div class="cal-month-week"><div class="cal-grid">'+days.map(d=>{
   const plans=rows.filter(r=>r.kind!=='活动档期'&&r.from===d);
   const preview=plans[0]?'<small>'+e(plans[0].title)+'</small>':'';
   return calendarDayButton(d,'<b>'+Number(d.slice(-2))+'</b>'+planMarker(d)+preview+(plans.length?'<small>'+plans.length+' 项</small>':''),d.startsWith(month)?'':'outside');
  }).join('')+'</div><div class="cal-grid cal-bands">'+calendarBands(rows.filter(r=>r.kind==='活动档期'),days)+'</div></div>';
 }
 return body;
}
function weekStart(day){return offsetDay(day,-((new Date(day+'T00:00:00Z').getUTCDay()+6)%7))}
function calendarPage(){
 const c=calendarState,all=calendarRows();
 const rows=all.filter(r=>(c.event===ANY||r.events.includes(c.event))&&
  (c.store===ANY||role===STORE||r.stores.includes(ANY)||r.stores.includes(c.store))&&(c.owner===ANY||r.owner===c.owner)).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
 const start=weekStart(c.date),days=Array.from({length:7},(_,i)=>offsetDay(start,i)),month=c.mode==='month';
 const period=month?c.date.slice(0,7):days[0]+' 至 '+days[6];
 const daily=rows.filter(r=>onCalendarDay(r,c.date));
 const lists=['活动档期','内容安排','执行动作'].map(kind=>{
  const items=daily.filter(r=>r.kind===kind);
  return items.length?'<h3>'+kind+'</h3>'+items.map(calendarEntry).join(''):'';
 }).join('');
 const backlog=rows.filter(r=>!r.from);
 const late=rows.filter(r=>r.kind!=='活动档期'&&!r.actual&&r.from&&(r.from<calendarToday||r.from===calendarToday&&r.time&&r.time<SERVICE_CLOCK.slice(11,16))&&!['已完成','已发布'].includes(r.status));
 const blocked=rows.filter(r=>r.status==='前置待确认');
 const queue=team()?[['待排期',backlog],['已逾期',late],['发布受阻',blocked]].map(([label,items])=>'<details class="cal-queue"><summary>'+label+' · '+items.length+'</summary>'+(items.map(calendarEntry).join('')||empty('暂无事项'))+'</details>').join(''):'';
 return head('运营日历','私域运营 · 内容与执行')+
 '<div class="cal-tools"><div class="actions">'+button('上'+(month?'月':'周'),'calMove','-1')+button('今天','calDay',calendarToday)+button('下'+(month?'月':'周'),'calMove','1')+'</div><strong>'+period+'</strong><div class="actions">'+['week','month'].map(m=>button(m==='week'?'周历':'月历','calMode',m,c.mode===m?'btn':'btn light')).join('')+'</div></div>'+
 '<div class="filters">'+select('活动','calEvent',[ANY,...EVENT_NAMES],c.event)+(role===STORE?tag('南京样例店'):select('门店','calStore',[ANY,...stores],c.store))+select('负责人','calOwner',[ANY,...new Set(all.map(r=>r.owner))],c.owner)+'</div>'+
 '<div class="cal-board">'+(month?calendarMonth(c.date.slice(0,7)+'-01',rows):calendarWeek(days,rows))+'</div>'+
 panel(c.date+' 安排',planContext(c.date)+(lists||empty('当天暂无执行排期')),team()?'<div class="actions">'+button('编排新内容','studioDayNew','','btn')+button('添加资料排期','calNewContent')+button('添加动作','newTask','calendar')+'</div>':'')+queue;
}
function calendarAction(action,value){
 const c=calendarState;
 switch(action){
 case 'calMode':c.mode=value;break;
 case 'calMove':{
  if(c.mode==='month'){
   const next=new Date(c.date.slice(0,7)+'-01T00:00:00Z');next.setUTCMonth(next.getUTCMonth()+Number(value));
   c.date=iso(next);
  }else c.date=offsetDay(c.date,7*Number(value));
  break;
 }
 case 'calDay':if(validDemoDate(value))c.date=value;break;
 case 'calTodayOpen':Object.assign(c,{mode:'week',date:calendarToday,event:ANY,store:ANY,owner:ANY});go('calendar');return true;
 case 'calEventOpen':{
  const event=state.events[value];
  if(!event||(role===STORE&&!event.stores.includes('南京')))return true;
  const day=event.start&&(calendarToday<event.start||calendarToday>event.end)?event.start:calendarToday;
  Object.assign(c,{mode:'week',event:value,owner:ANY,store:ANY,date:day});go('calendar');return true;
 }
 case 'calNewContent':if(team())scheduleForm('',c.event,c.date);return true;
 case 'calPost':postDetail(value);return true;
 case 'calendarContent':{
  const item=state.editorial.find(i=>i.id===value);
  if(item&&calendarItemVisible(item))scheduleDetail(value);
  return true;
 }
 case 'calAudience':{
  const item=state.editorial.find(i=>i.id===value);
  if(team()&&item){peopleFilter=schedulePeople(item);go('users')}
  return true;
 }
 default:return false;
 }
 render();return true;
}
