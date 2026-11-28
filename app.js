const {day,dateAt,shift,occurs,score,pct,overlaps,drills,balance}=Core;
const key='lifeos-v1';
const blank=()=>({rows:[],quickDraft:{notes:'',category:'General'},dismissedHabits:[],theme:'light',weighted:false,showScore:true,anchor:{amount:0,ids:[]},quoteOffset:0,favorites:[],quoteEdits:{},quoteHidden:[],quoteAdded:[],dashboard:['Calendar','Checklist','Quick Note','Journal'],hidden:[]});
let db;
try{db=Object.assign(blank(),JSON.parse(localStorage.getItem(key)))}catch{db=blank()}
let focusUntil=0,focusInterval;
let today=day(),selected=today, cursor=today, page='Home', section='', view='Month', category='All', query='', period=30;
const nav=document.querySelector('#nav'), main=document.querySelector('#main'), dialog=document.querySelector('#dialog');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now();
const format=(s,opts={month:'long',day:'numeric'})=>dateAt(s).toLocaleDateString(undefined,opts);
const toast=(message)=>{const el=document.querySelector('#toast');el.textContent=message;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.textContent='',3000)};
function save(state=db){
 try{localStorage.setItem(key,JSON.stringify(state));return true}
 catch{toast('Could not save on this device. Export a backup before closing.');return false}
}
const colors={Basketball:'#4285db',College:'#9362db',Music:'#d88134',Business:'#3b9861',Health:'#22a69e',Personal:'#d86898',Important:'#dc5656',General:'#81938a'};
const tabs=[
 ['Home','Home','M3 10l9-7 9 7v10h-6v-6H9v6H3z'],
 ['Calendar','Calendar','M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5'],
 ['Basketball & Training','Hoops','M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M6 6l12 12 M18 6L6 18 M12 3a9 9 0 0 0 9 9 M3 12a9 9 0 0 1 9 9'],
 ['Health','Health','M12 20C7 17 3 13 3 8a4 4 0 0 1 9-1 4 4 0 0 1 9 1c0 5-4 9-9 12z'],
 ['Productivity','Plan','M4 5h16v15H4z M7 10l2 2 3-4 M14 10h3 M8 16h9'],
 ['Progress','Progress','M4 20h16 M6 16v-3 M12 16V9 M18 16V4']
];
const groups={
'Basketball & Training':{'Team Schedule':['Team event'],'Personal Workouts':['Workout','Workout template'],'Basketball Notes':['Note'],'Weight Room':['Lift','Lift template'],'Shooting Tracker':['Shooting'],'Game Stats':['Game'],'Basketball Goals':['Goal']},
Health:{Habits:['Habit'],Nutrition:['Nutrition'],Hydration:['Water'],Sleep:['Sleep'],'Body Weight':['Weight'],Recovery:['Recovery','Recovery template','Recovery routine']},
Productivity:{College:['Assignment','Exam'],'College Schedule':['Class','Assignment','Exam'],Semesters:[],'My Courses':['Course'],'Study Planner':['Study'],'College Notes':['Note'],Music:['Song'],'Music Notes':['Note'],'Business & Work':['Project','Project task','Work shift'],'Business Notes':['Note'],Finances:['Transaction'],'General Notes':['Note']},
Progress:{Overview:[],Goals:['Goal'],'Private Journal':['Journal'],Quotes:[]}
};
const def={
Task:['Personal','date time end priority eligible canceled notes'],
Event:['Personal','date time end repeat until priority eligible canceled notes'],
Assignment:['College','course date time priority eligible grade possible notes'],
Exam:['College','course date time priority eligible grade possible notes'],
Class:['College','course date time end repeat until notes canceled'],
'Team event':['Basketball','type date time end repeat until notes canceled'],
Workout:['Basketball','date time end duration mode priority eligible canceled drillText notes'],
'Workout template':['Basketball','mode drillText notes'],
Lift:['Basketball','date time end priority eligible canceled drillText notes'],
'Lift template':['Basketball','drillText notes'],
Shooting:['Basketball','date shot makes attempts notes'],
Game:['Basketball','date minutes points rebounds assists steals blocks turnovers fgM fgA threeM threeA ftM ftA notes'],
Habit:['Health','disabled date until repeat weekdays priority eligible home target units notes'],
Nutrition:['Health','date calories protein carbs fats'],
Water:['Health','date amount'],
Sleep:['Health','date bedtime wake quality notes'],
Weight:['Health','date amount notes'],
Recovery:['Health','date soreness energy fatigue areas notes'],
'Recovery template':['Health','drillText notes'],
'Recovery routine':['Health','date time end eligible canceled drillText notes'],
Course:['College','semester professor room credits scale notes'],
Semester:['College','date until'],
Study:['College','course date time end eligible notes'],
Song:['Music','date status streams'],
Project:['Business','status notes'],
'Project task':['Business','project date priority eligible notes'],
'Work shift':['Business','date time end repeat until canceled notes'],
Transaction:['Personal','direction date amount tag notes'],
Goal:['Personal','date target value units milestones notes'],
Journal:['Personal','date mood gratitude notes eligible'],
Note:['General','notes']
};
const calendarKinds=new Set(['Task','Event','Assignment','Exam','Class','Team event','Workout','Lift','Study','Song','Project task','Work shift','Goal','Recovery routine']);
const blockers=new Set(['Task','Event','Class','Team event','Workout','Lift','Study','Work shift','Recovery routine']);
const checkable=new Set(['Task','Event','Assignment','Exam','Workout','Lift','Study','Project task','Habit','Journal','Recovery routine']);
const option={category:Object.keys(colors),priority:['Normal','High','Low'],repeat:['','Daily','Weekly','Monthly','Yearly'],mode:['Solo','Partner'],type:['Practice','Game','Team lift','Meeting','Travel'],direction:['Expense','Income']};
const names={room:'Classroom',semester:'Semester',professor:'Professor',scheduleCategory:'Category',scheduleType:'Event type',type:'Team event type',disabled:'Pause habit',soreness:'Soreness (1–10)',energy:'Energy (1–10)',fatigue:'Fatigue (1–10)',repeat:'Frequency',target:'Target (optional)',date:'Date',end:'End time',time:'Start time / due time',until:'End date',eligible:'Counts toward score',home:'Show on Home',drillText:'Drills or sets (one per line)',fgM:'FG makes',fgA:'FG attempts',threeM:'3PT makes',threeA:'3PT attempts',ftM:'FT makes',ftA:'FT attempts',possible:'Points possible',grade:'Points earned',value:'Current value',weekdays:'Days (e.g. Mon Wed Fri)',shot:'Shot category (e.g. Threes)',notes:'Notes / entry',scale:'GPA points (optional)',amount:'Amount'};
const num=new Set('duration hours target value credits scale grade possible amount minutes points rebounds assists steals blocks turnovers fgM fgA threeM threeA ftM ftA makes attempts calories protein carbs fats quality soreness energy fatigue streams'.split(' '));
const scheduleTypes=[
 ['Personal','Event','Event'],['Personal','Task','Task'],['Personal','Goal','Goal'],
 ...option.type.map(type=>['Basketball','Team event',type,type]),
 ['Basketball','Workout','Personal workout'],['Basketball','Lift','Personal lift'],['Basketball','Goal','Basketball goal'],
 ['College','Class','Class'],['College','Assignment','Assignment'],['College','Exam','Exam or quiz'],['College','Study','Study session'],
 ['Business','Work shift','Work shift'],['Business','Project task','Project task'],
 ['Health','Recovery routine','Recovery routine'],['Music','Song','Song release']
];
function typesForCategory(category){
 return scheduleTypes.map(([group,kind,label,type],index)=>({group,kind,label,type,index}))
  .filter(item=>item.group===category||item.group==='Personal');
}
function scheduleOptions(category){
 return typesForCategory(category).map(({index,label})=>'<option value="'+index+'">'+esc(label)+'</option>').join('');
}
function schedulePicker(existing=null,scope=''){
 const scopedType=scheduleTypes.find(([,kind])=>kind===scope);
 const defaultCategory=(option.category.includes(existing?.category)?existing.category:'')||(scope==='college'?'College':scopedType?.[0]||(page==='Calendar'&&category!=='All'?category:'Personal'));
 const categoryField=scope==='college'?'<input type="hidden" name="scheduleCategory" value="College">':field('scheduleCategory',defaultCategory,option.category);
 const options=scope==='college'?typesForCategory('College').filter(x=>x.group==='College').map(({index,label})=>'<option value="'+index+'">'+label+'</option>').join(''):scheduleOptions(defaultCategory);
 if(!existing){
  const initial={date:selected};
  const extras='<details class="calendar-extras"><summary>Event type and details</summary><div class="fields">'+
   categoryField+label('scheduleType','<select name="scheduleType">'+options+'</select>')+
   '<div data-kind-fields></div>'+field('notes','')+'</div></details>';
  open('Add to Calendar','<div class="calendar-name"><label>Task or class name<input name="title" placeholder="Enter name" required></label></div>'+
   scheduleEditor('event',initial)+extras,values=>{
    const timing=readSchedule('event',values,initial);
    if(!timing)return false;
    const [group,kind,,type]=scheduleTypes[Number(values.scheduleType)];
    const title=values.title.trim();
    if(!title)return semesterError('Enter a name for this event.');
    if(kind==='Recovery routine'&&!drills(values.drillText||'').length)return semesterError('Add a routine step under Event type and details.');
    const event={id:uid(),kind,category:group==='Personal'?values.scheduleCategory:group,title,type,notes:values.notes,
     priority:values.priority||'Normal',eligible:values.eligible==='on',explicitScheduleType:true,
     ...Object.fromEntries(['course','project','drillText','mode','duration','streams','status','target','value','units','milestones','grade','possible'].filter(k=>k in values).map(k=>[k,values[k]])),
     ...timing};
    if(duplicateSchedule(event))return semesterError('This event is already on your schedule.');
    if(blockers.has(kind)&&rows().some(b=>blockers.has(b.kind)&&scheduleMatch(event,b,overlaps))&&!confirm('This overlaps with another event. Save anyway?'))return false;
    reconcile([event],today);
    const next={...db,rows:[...rows(),event]};
    if(!save(next))return false;
    db=next;toast('Saved');
   },'',null,'Add to Calendar');
  const typeSelect=dialog.querySelector('[name=scheduleType]');
  const defaultKind=scope==='college'?'Class':scopedType?.[1]||(defaultCategory==='Personal'?'Task':null);
  const preferred=[...typeSelect.options].find(o=>defaultKind?scheduleTypes[o.value][1]===defaultKind:scheduleTypes[o.value][0]===defaultCategory);
  if(preferred)typeSelect.value=preferred.value;
  calendarTypeFields();
  return;
 }
 open(existing?'Change event type':'Add to calendar','<div class="fields">'+categoryField+label('scheduleType','<select name="scheduleType">'+options+'</select>')+'</div>',
  values=>{
   const [,kind,,type]=scheduleTypes[Number(values.scheduleType)];
   entry(kind,existing,{category:values.scheduleCategory,requireScheduleDate:true,...(type?{type}:{})});
   return false;
  },'',null,'Continue');
}
function calendarTypeFields(){
 const target=dialog.querySelector('[data-kind-fields]');
 if(!target)return;
 const [,kind]=scheduleTypes[Number(dialog.querySelector('[name=scheduleType]').value)];
 const defaults={eligible:['Task','Assignment','Workout','Lift'].includes(kind),priority:'Normal',status:'Unreleased',mode:'Solo'};
 target.innerHTML=def[kind][1].split(' ').filter(k=>!scheduleFields.has(k)&&!['notes','canceled','type'].includes(k)).map(k=>{
  const options=k==='course'||k==='project'?[['','None'],...rows().filter(r=>r.kind===(k==='course'?'Course':'Project')).map(r=>[r.id,r.title])]:
   k==='status'?['Unreleased','Released']:option[k];
  return field(k,defaults[k],options);
 }).join('');
}
const scheduleTitle=r=>r.title.trim().replace(/\s+/g,' ').toLowerCase();
function scheduleKey(r){
 return JSON.stringify([r.kind,r.kind==='Team event'?r.type||'Practice':'',r.category,scheduleTitle(r),r.time||'',r.end||'',r.modeOfTime==='AllDay'?'AllDay':'',r.course||'',r.project||'']);
}
function duplicateSchedule(r,others=rows()){
 const same=(a,b)=>scheduleKey(a)===scheduleKey(b)||a.kind==='Class'&&b.kind==='Class'&&
  scheduleTitle(a)===scheduleTitle(b)&&(!a.course||!b.course||a.course===b.course)&&a.time===b.time&&a.end===b.end&&a.modeOfTime===b.modeOfTime;
 if(r.kind==='Class'){
  for(const term of semesters()){
   const first=r.date>term.date?r.date:term.date;
   const last=[term.until,scheduleEnd(r)].filter(Boolean).sort()[0];
   for(let d=first;d<=last;d=shift(d,1)){
    const a=occurrenceAt(r,d);
    if(a&&semesterClasses(d,true).some(c=>sameClassSlot(a,c)))return true;
   }
  }
 }
 return others.some(other=>other.id!==r.id&&calendarKinds.has(other.kind)&&!other.canceled&&
  scheduleTitle(other)===scheduleTitle(r)&&other.kind===r.kind&&other.category===r.category&&scheduleMatch(r,other,same));
}
function uniqueDailySchedule(items,d){
 const unique=new Map();
 for(const r of items){
  if(r.canceled)continue;
  const key=scheduleKey(r);
  const prior=unique.get(key);
  if(!prior||Number(Boolean(r.eligible))*2+Number(Boolean(r.done?.[d]))>
    Number(Boolean(prior.eligible))*2+Number(Boolean(prior.done?.[d])))unique.set(key,r);
 }
 return [...unique.values()];
}
function classifyLegacySchedule(items){
 let changed=false;
 for(const r of items){
  if(r.kind!=='Event'||r.explicitScheduleType||r.schedule)continue;
  const title=scheduleTitle(r);
  let kind,type;
  const uncategorized=r.category==='Personal'||r.category==='General'||!r.category;
  if(r.category==='Basketball'||(uncategorized&&/^(?:(?:basketball|team) (?:practice|game|lift|workout)\b|practice$)/.test(title))){
   r.category='Basketball';
   if(/\b(?:team|basketball) lift\b/.test(title)){kind='Team event';type='Team lift'}
   else if(/\b(?:practice|scrimmage|game)\b/.test(title)){kind='Team event';type=/\bpractice\b/.test(title)?'Practice':'Game'}
   else if(/\b(?:personal )?workout\b/.test(title))kind='Workout';
  }
  if(r.category==='College'||(uncategorized&&/^college (?:class|lecture|lab|exam|quiz|assignment|homework)\b/.test(title))){
   r.category='College';
   if(/\b(?:exam|quiz|midterm|final exam)\b/.test(title))kind='Exam';
   else if(/\b(?:assignment|homework)\b/.test(title))kind='Assignment';
   else if(/\b(?:class|lecture|lab)\b/.test(title))kind='Class';
  }
  if((r.category==='Business'&&/\bshift\b/.test(title))||(uncategorized&&/^work shift\b/.test(title))){kind='Work shift';r.category='Business'}
  if((r.category==='Health'&&/\brecovery routine\b/.test(title))||(uncategorized&&/^recovery routine\b/.test(title))){kind='Recovery routine';r.category='Health'}
  if(!kind)continue;
  r.kind=kind;
  if(type)r.type=type;
  changed=true;
 }
 return changed;
}

const autoTitle=new Set(['Nutrition','Water','Sleep','Weight','Recovery','Journal','Shooting']);
const rows=()=>db.rows;
function isHabitAt(r,d){
 if((r.disabled&&(!r.pausedSince||d>=r.pausedSince))||(r.pauses||[]).some(([from,to])=>d>=from&&d<to)||d<r.date||(r.until&&d>r.until))return false;
 if(r.weekdays)return r.weekdays.toLowerCase().split(/[\s,]+/).some(w=>format(d,{weekday:'short'}).toLowerCase()===w.slice(0,3));
 return r.repeat==='Weekly'?dateAt(d).getDay()===dateAt(r.date).getDay():r.repeat==='Monthly'?dateAt(d).getDate()===dateAt(r.date).getDate():r.repeat==='Yearly'?d.slice(5)===r.date.slice(5):true;
}
const timeOrder=r=>r.modeOfTime==='AllDay'?'00':r.time||'99';
const calendarAt=(d,filter=()=>true)=>scheduledRows(d).filter(filter).sort((a,b)=>timeOrder(a).localeCompare(timeOrder(b)));
const dailyAt=d=>[...calendarAt(d).filter(r=>!r.canceled),...rows().filter(r=>r.kind==='Habit'?isHabitAt(r,d):r.kind==='Journal'&&r.date===d)];
const scoreAt=d=>score(dailyAt(d),d,db.weighted);
const doneOn=(r,d)=>r.done?.[d]||(r.kind==='Journal'&&r.eligible&&r.notes?.trim());
const badge=(c)=>'<i class="dot" style="--color:'+colors[c]+'" aria-hidden="true"></i>';
const button=(label,act,value='',klass='')=>'<button type="button" class="'+klass+'" data-act="'+act+'" data-value="'+esc(value)+'">'+label+'</button>';
const card=(title,body)=>'<section class="card"><h2>'+title+'</h2>'+body+'</section>';
function details(r,d){
 const x=[];
 if(['Assignment','Exam'].includes(r.kind)&&r.grade!==''&&r.grade!=null)x.push('Grade '+r.grade+(r.possible?' / '+r.possible:''));
 if(r.kind==='Class')x.push(r.professor,r.room,r.breakDay?'Semester break':'',r.moved?'Rescheduled':'');
 if(r.kind==='Workout')x.push(r.mode,r.duration?r.duration+' min':'');
 if(r.kind==='Recovery')x.push(r.soreness?'Soreness '+r.soreness+'/10':'',r.energy?'Energy '+r.energy+'/10':'',r.fatigue?'Fatigue '+r.fatigue+'/10':'',...(r.areas||[]),(r.notes||'').slice(0,140));
 if(r.kind==='Recovery routine')x.push((r.recoveryChecks?.[d||r.date]?.length||0)+' / '+drills(r.drillText||'').length+' steps');
 if(r.kind==='Song')x.push(r.status,r.status==='Released'?Number(r.streams||0).toLocaleString()+' streams':'');
 if(r.kind==='Transaction')x.push(r.direction,'$'+Number(r.amount).toFixed(2));
 if(r.kind==='Game')x.push((r.points||0)+' PTS',(r.rebounds||0)+' REB',(r.assists||0)+' AST');
 if(r.kind==='Shooting')x.push(r.shot,r.makes+'/'+r.attempts,pct(r.makes,r.attempts)===null?'':pct(r.makes,r.attempts)+'%');
 if(r.kind==='Nutrition')x.push((r.calories||0)+' kcal',(r.protein||0)+'g protein',(r.carbs||0)+'g carbs',(r.fats||0)+'g fat');
 if(r.kind==='Water'||r.kind==='Weight')x.push(r.amount+(r.kind==='Water'?' oz':' lb'));
 if(r.kind==='Sleep'&&r.bedtime&&r.wake){const m=t=>Number(t.slice(0,2))*60+Number(t.slice(3));x.push([displayTime(r.bedtime),displayTime(r.wake)].filter(Boolean).join(' – '),((m(r.wake)-m(r.bedtime)+1440)%1440/60).toFixed(1)+' hours')}
 if(r.kind==='Goal'&&r.target)x.push((r.value||0)+' / '+r.target+' '+(r.units||''));
 if(r.kind==='Habit'){if(r.target)x.push((r.logs?.[d]||0)+' / '+r.target+' '+(r.units||''));let streak=0;for(let n=0;n<366;n++){const at=shift(d,-n);if(at<r.date)break;if(!isHabitAt(r,at))continue;if(!r.done?.[at]){if(n===0)continue;break}streak++}x.push(streak+' day streak')}
 if(r.kind==='Project'){const tasks=rows().filter(t=>t.kind==='Project task'&&t.project===r.id);x.push(r.status,tasks.filter(t=>Object.values(t.done||{}).some(Boolean)).length+'/'+tasks.length+' tasks')}
 if(r.kind==='Note'||r.kind==='Journal')x.push((r.notes||'').slice(0,130));
 return [r.kind==='Team event'?r.type||'Practice':r.kind,r.modeOfTime==='AllDay'?'All day':[displayTime(r.time),displayTime(r.end)].filter(Boolean).join(' – '),r.date&&r.date!==d?format(r.date):'',r.priority==='High'?'High priority':'',r.canceled?'Canceled':'',...x].filter(Boolean).join(' · ');
}
function list(items,d,empty='Nothing here yet.'){
 return items.length?items.map(r=>{const on=d||r.date||today;const token=r.id+'|'+on;const checked=doneOn(r,on);return '<div class="row"><div>'+badge(r.category)+' <strong class="'+(checked?'done':'')+'">'+esc(r.title)+'</strong><br><small>'+esc(details(r,d))+'</small></div><div class="actions">'+(checkable.has(r.kind)&&!r.canceled&&r.kind!=='Recovery routine'?'<button type="button" class="entry-check" aria-label="'+(checked?'Mark incomplete':'Complete')+' '+esc(r.title)+'" aria-pressed="'+!!checked+'" data-act="toggle" data-value="'+esc(token)+'">'+(checked?'✓':'○')+'</button>':'')+
 (r.kind==='Note'&&r.category==='Basketball'?button('Convert','convert',r.id):'')+
 (r.kind==='Recovery routine'&&!r.canceled?button(checked?'Review':'Check off','recoveryRun',token):'')+
 (r.kind==='Recovery template'?button('Schedule','recoverySchedule',r.id):'')+
 (r.kind.includes('template')&&r.kind!=='Recovery template'?button('Use','template',r.id):'')+
 ((r.kind==='Workout'||r.kind==='Lift')&&!r.canceled?button('Log','run',token):'')+
 (r.kind==='Song'&&!r.canceled?button(r.status==='Released'?'Reverse':'Release','release',r.id):'')+
 (r.meeting?button('Edit meeting','classException',token):button('Edit','edit',token))+'</div></div>'}).join(''):'<p class="empty">'+empty+'</p>';
}
function calendar(filter=()=>true,mode=view,kind=''){
 const c=dateAt(cursor), year=c.getFullYear(), month=c.getMonth();
 const first=day(new Date(year,month,1)), length=new Date(year,month+1,0).getDate();
 const weekday=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 const cell=d=>{const a=calendarAt(d,filter), dots=[...new Set(a.map(r=>r.category))].slice(0,6);return '<button data-act="date" data-value="'+d+'" class="'+(selected===d?'selected ':'')+(today===d?'today':'')+'" aria-label="'+format(d,{month:'long',day:'numeric',year:'numeric'})+', '+a.length+' items">'+Number(d.slice(-2))+'<span class="dots">'+dots.map(badge).join('')+'</span></button>'};
 let body='';
 if(mode==='Month') body='<div class="calendar">'+weekday.map(w=>'<small>'+w+'</small>').join('')+'<span></span>'.repeat(dateAt(first).getDay())+Array.from({length},(_,i)=>cell(shift(first,i))).join('')+'</div>';
 if(mode==='Week'){const start=shift(cursor,-c.getDay());body='<div class="calendar">'+weekday.map(w=>'<small>'+w+'</small>').join('')+Array.from({length:7},(_,i)=>cell(shift(start,i))).join('')+'</div>'}
 if(mode==='Year')body='<div class="sections">'+Array.from({length:12},(_,m)=>button(format(day(new Date(year,m,1)),{month:'short'}),'month',day(new Date(year,m,1)))).join('')+'</div>';
 return '<div class="toolbar"><h3>'+esc(mode==='Year'?year:format(cursor,mode==='Day'?{month:'long',day:'numeric',year:'numeric'}:{month:'long',year:'numeric'}))+'</h3><div class="actions">'+button('‹','move','-1')+button('Today','date',today)+button('›','move','1')+'</div></div>'+body+'<div class="row calendar-day-actions"><strong>'+esc(format(selected,{weekday:'long',month:'short',day:'numeric'}))+'</strong><div class="actions">'+button('+ Add','schedulePicker',kind)+button('Import events','importEvents',kind)+'</div></div>'+list(calendarAt(selected,filter),selected,'Nothing scheduled for this date.');
}
const epoch='2026-01-01';
const initialQuotes=QUOTES.map((text,i)=>({id:'q'+i,text}));
const collection=()=>[...initialQuotes,...db.quoteAdded].filter(q=>!db.quoteHidden.includes(q.id)).map(q=>({...q,text:db.quoteEdits[q.id]??q.text}));
function currentQuote(){const q=collection();const n=Math.round((dateAt(today)-dateAt(epoch))/86400000)+db.quoteOffset;return q.length?q[((n%q.length)+q.length)%q.length]:null}
function quoteCard(){const q=currentQuote();return '<div class="quote"><div><small >DAILY QUOTE</small><p>'+esc(q?.text||'Add a quote to your collection.')+'</p></div><div class="actions">'+(q?button(db.favorites.includes(q.id)?'♥':'♡','favorite',q.id)+button('Skip','skip'):'')+'</div></div>'}
function home(){
 const checklist=dailyAt(today).filter(r=>checkable.has(r.kind)&&!r.canceled&&(r.kind!=='Habit'||r.home));
 const v=scoreAt(today), filled=checklist.length?Math.round(100*checklist.filter(r=>doneOn(r,today)).length/checklist.length):0;
 const cards={
 Calendar:card('Calendar',calendar(()=>true,'Month')),
 Checklist:card('Today’s checklist','<div class="row"><div><strong>'+checklist.filter(r=>doneOn(r,today)).length+' of '+checklist.length+' complete</strong><p class="muted">'+(v===null?'No scored items today':db.showScore?'Score '+v+' / 100':'')+'</p></div><div class="ring" style="--progress:'+filled+'%"><span>'+(checklist.length?Math.round(100*checklist.filter(r=>doneOn(r,today)).length/checklist.length)+'%':'—')+'</span></div></div>'+list(checklist,today,'Add a task or choose which habits appear here.')),
 'Quick Note':card('Quick note','<form id="quickNote"><textarea name="notes" required aria-label="Write a note" placeholder="What’s on your mind?">'+esc(db.quickDraft.notes)+'</textarea><div class="row"><select name="category" aria-label="Note destination">'+['General','Basketball','Music','Business','College'].map(c=>'<option '+(c===db.quickDraft.category?'selected':'')+'>'+c+'</option>').join('')+'</select><button class="primary">Save</button></div></form>'),
 Journal:card('Evening journal','<p class="muted">'+esc(promptFor(today))+'</p><div class="sections">'+button('Open today’s entry','journal')+'</div>')
 };
 const visible=db.dashboard.filter(c=>!db.hidden.includes(c));
 const reminders=dailyAt(today).filter(r=>!doneOn(r,today)&&!r.canceled&&(r.priority==='High'||r.time));
 const journalDue=db.journalTime&&new Date().toTimeString().slice(0,5)>=db.journalTime&&!rows().some(r=>r.kind==='Journal'&&r.date===today&&r.notes);
 return quoteCard()+((reminders.length||journalDue)?card('Today’s reminders',list(reminders,today,'')+(journalDue?button('Write your evening entry','journal'):'')):'')+
 '<div class="grid"><div class="stack">'+(visible[0]?cards[visible[0]]:'')+'</div><div class="stack">'+visible.slice(1).map(c=>cards[c]||'').join('')+'</div></div>';
}
const descriptions={'Team Schedule':'Practices, games, travel and team lifts','Personal Workouts':'Plan drills, log reps and reuse sessions','Basketball Notes':'Save drills and turn them into workouts','Weight Room':'Track lifts and training history','Shooting Tracker':'Log makes and attempts','Game Stats':'Track your season and personal bests','Basketball Goals':'Build toward your season and transfer goals',College:'Assignments, quizzes and exams','College Schedule':'Class times and due dates','My Courses':'Grades and course details','Study Planner':'Schedule study blocks',Music:'Unreleased songs and stream totals','Business & Work':'Projects, tasks and shifts',Finances:'Balances, income and expenses','Private Journal':'Reflect and revisit past entries'};
const prompts=['What was the best part of your day?','What are you proud of yourself for today?','What could you have done better?','What are you grateful for?','What’s on your mind?','What do you want to accomplish tomorrow?'];
const promptFor=d=>prompts[Math.abs(Math.round((dateAt(d)-dateAt(epoch))/86400000))%prompts.length];
function filtered(){
 const kinds=groups[page]?.[section]||[];
 return rows().filter(r=>kinds.includes(r.kind)&&(r.kind!=='Note'||r.category===(section==='Basketball Notes'?'Basketball':section.split(' ')[0]))&&(section!=='Basketball Goals'||r.category==='Basketball')&&[r.title,r.notes,r.date,details(r)].join(' ').toLowerCase().includes(query.toLowerCase())).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
}
const metric=(label,value)=>'<div class="row"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
function chart(data,label){
 if(!data.length)return '<p class="empty">Log an entry to start seeing trends.</p>';
 const max=Math.max(...data.map(x=>Math.abs(x.value)),1);
 return data.map(x=>'<div class="row"><div style="width:100%"><small>'+esc(x.label)+'</small><progress max="'+max+'" value="'+Math.abs(x.value)+'" aria-label="'+esc(label)+'"></progress></div><strong>'+esc(x.value)+'</strong></div>').join('');
}
function focusTimer(){
 const left=Math.max(0,Math.ceil((focusUntil-Date.now())/1000));
 return Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
}
function metrics(items){
 if(section==='Study Planner')return card('Focus timer','<div class="row"><strong id="focusClock" role="timer">'+focusTimer()+'</strong><div class="actions">'+button('Start 25 min','focus')+button('Reset','resetFocus')+'</div></div>');
 if(section==='Game Stats'&&items.length){
  const sums=(k)=>items.reduce((s,r)=>s+Number(r[k]||0),0);
  const stats=['minutes','points','rebounds','assists','steals','blocks','turnovers'];
  return card('Season stats',stats.map(k=>metric(k[0].toUpperCase()+k.slice(1), (sums(k)/items.length).toFixed(1)+' avg · '+sums(k)+' total · '+Math.max(...items.map(r=>Number(r[k]||0)))+' best')).join('')+[['FG','fg'],['3PT','three'],['FT','ft']].map(([label,k])=>metric(label,pct(sums(k+'M'),sums(k+'A'))===null?'—':pct(sums(k+'M'),sums(k+'A'))+'%')).join('')+chart(items.slice(0,10).reverse().map(r=>({label:r.title,value:Number(r.points||0)})),'Points'));
 }
 if(section==='Shooting Tracker'&&items.length){
  const shots=[...new Set(items.map(r=>r.shot))];
  return card('Shooting totals',shots.map(s=>{const withShot=items.filter(r=>r.shot===s),m=withShot.reduce((v,r)=>v+Number(r.makes),0),a=withShot.reduce((v,r)=>v+Number(r.attempts),0);return metric(s,m+' / '+a+' · '+(pct(m,a)??'—')+'%')}).join('')+chart(items.slice(0,10).reverse().map(r=>({label:r.date+' · '+r.shot,value:pct(r.makes,r.attempts)??0})),'Shooting percentage'));
 }
 if(['Nutrition','Hydration','Body Weight','Sleep'].includes(section)){
  const range=items.filter(r=>r.date>=shift(today,1-period)&&r.date<=today);
  const fields=section==='Nutrition'?['calories','protein','carbs','fats']:section==='Sleep'?['hours']:['amount'];
  const measure=(r,k)=>{if(k!=='hours')return Number(r[k]||0);const m=t=>Number(t.slice(0,2))*60+Number(t.slice(3));return ((m(r.wake)-m(r.bedtime)+1440)%1440)/60};
  const byDay=[...new Set(range.map(r=>r.date))].sort().map(d=>({date:d,values:fields.map(k=>range.filter(r=>r.date===d).reduce((v,r)=>v+measure(r,k),0))}));
  const targets=db.targets||{};
  return card('Trends','<div class="actions">'+button('7 days','period',7)+button('30 days','period',30)+button('Set targets','targets')+'</div>'+fields.map((k,i)=>metric(k==='amount'?section==='Hydration'?'Water (oz)':'Weight (lb)':k,(byDay.length?(byDay.reduce((s,r)=>s+r.values[i],0)/byDay.length).toFixed(1)+' avg':'—')+(targets[section]?.[k]?' · '+targets[section][k]+' target':''))).join('')+chart(byDay.slice(-14).map(r=>({label:r.date,value:Number(r.values[0].toFixed(1))})),fields[0]));
 }
 if(section==='Finances'){
  const month=today.slice(0,7), tx=rows().filter(r=>r.kind==='Transaction'&&r.date?.startsWith(month));
  const sum=direction=>tx.filter(r=>r.direction===direction).reduce((s,r)=>s+Number(r.amount),0).toFixed(2);
  return card('Account balance',metric('Current balance','$'+balance(rows(),db.anchor).toFixed(2))+metric('Income this month','$'+sum('Income'))+metric('Spending this month','$'+sum('Expense'))+button('Reconcile balance','reconcile'));
 }
 return '';
}
function progress(){
 const cols=[7,30].map(n=>{
 const days=Array.from({length:n},(_,i)=>shift(today,i-n+1));
 const scored=days.map(scoreAt).filter(x=>x!==null);
 const avg=scored.length?Math.round(scored.reduce((a,b)=>a+b,0)/scored.length):null;
 const items=days.flatMap(d=>dailyAt(d).filter(r=>checkable.has(r.kind)&&!r.canceled).map(r=>({r,d})));
 const categories=[...new Set(items.map(({r})=>r.category))];
 return card(n===7?'Last 7 days':'Last 30 days',metric('Average daily score',db.showScore&&avg!==null?avg+' / 100':'—')+
 (db.showScore&&avg!==null?'<progress max="100" value="'+avg+'" aria-label="Average daily score"></progress>':'')+
 categories.map(c=>{const a=items.filter(({r})=>r.category===c);return metric(c,a.filter(({r,d})=>doneOn(r,d)).length+' / '+a.length+' complete')}).join('')+
 metric('Health entries',rows().filter(r=>['Nutrition','Water','Sleep','Weight','Recovery'].includes(r.kind)&&days.includes(r.date)).length)+
 metric('Days with scored items',scored.length)+(scored.length?'<p class="muted">Your score uses days that had eligible activities.</p>':'<p class="empty">Completed activities will appear in your summary.</p>'));
 });
 return '<div class="grid">'+cols.join('')+'</div>';
}
function setHabitPaused(habit,paused){
 if(Boolean(habit.disabled)===paused)return;
 if(paused)habit.pausedSince=today;
 else if(habit.pausedSince){
  if(habit.pausedSince<today)habit.pauses=[...(habit.pauses||[]),[habit.pausedSince,today]];
  delete habit.pausedSince;
 }
 habit.disabled=paused;
}
function habitPage(items,controls){
 const due=items.filter(r=>isHabitAt(r,selected));
 const managed=items.map(r=>'<div class="row"><div><strong>'+esc(r.title)+'</strong><br><small>'+ (r.disabled?'Paused':'Enabled')+' · '+(r.home?'On Home':'Hidden from Home')+'</small></div><div class="actions">'+button(r.disabled?'Enable':'Pause','habitToggle',r.id)+button('Edit','edit',r.id)+'</div></div>').join('');
 const suggestions=Wellness.habits.filter(h=>!get(h.id)&&!db.dismissedHabits.includes(h.id));
 return controls+'<div class="grid">'+card('Habit check-in','<div class="sections"><input id="habitDate" type="date" value="'+selected+'" aria-label="Habit date"></div>'+list(due,selected,'Enable a suggestion or add your own habit to start.'))+
 '<div class="stack">'+card('Manage habits',managed||'<p class="empty">Your enabled and paused habits will appear here.</p>')+(suggestions.length?card('Suggested habits','<p class="muted">Choose the habits you want to track.</p>'+suggestions.map(h=>'<div class="row"><strong>'+esc(h.title)+'</strong><div class="actions">'+button('Enable','habitSuggest',h.id)+button('Customize','habitCustomize',h.id)+button('Delete','dismissHabit',h.id)+'</div></div>').join('')):'')+'</div></div>';
}
const recoveryTabs=['Check-in','Routines','Schedule','History'];
let recoveryTab='Check-in';
function recoveryPage(items){
 const check=items.find(r=>r.kind==='Recovery'&&r.date===today);
 const controls='<div class="sections recovery-tabs">'+recoveryTabs.map(x=>'<button class="chip" aria-pressed="'+(x===recoveryTab)+'" data-act="recoveryTab" data-value="'+x+'">'+x+'</button>').join('')+'</div>';
 let content;
 if(recoveryTab==='Check-in')content=card('Today’s recovery check-in','<p class="muted">Log how you feel before practice or after your session.</p><div class="sections">'+button(check?'Edit today’s check-in':'Log today’s check-in','recoveryCheck',today,'primary')+'</div>'+list(check?[check]:[],today,'No check-in yet today.'));
 if(recoveryTab==='Routines')content='<div class="stack">'+card('My routines',button('+ Create routine','add','Recovery template','primary')+list(items.filter(r=>r.kind==='Recovery template'),undefined,'Save a suggested routine or build one from scratch.'))+
 card('Suggested routines','<div class="overview routine-overview">'+Wellness.routines.map(([title,steps],i)=>button('<strong>'+esc(title)+'</strong><small>'+steps.length+' steps</small>','routineSuggestion',i)).join('')+'</div>')+'</div>';
 if(recoveryTab==='Schedule')content=card('Scheduled recovery','<div class="sections">'+button('+ Schedule routine','add','Recovery routine','primary')+button('Browse routines','recoveryTab','Routines')+'</div>'+list(items.filter(r=>r.kind==='Recovery routine'&&r.date>=today&&!doneOn(r,r.date)).sort((a,b)=>a.date.localeCompare(b.date)),undefined,'Scheduled routines appear here and on your main calendar.'));
 if(recoveryTab==='History')content=card('Recovery history',list(items.filter(r=>r.kind==='Recovery'||(r.kind==='Recovery routine'&&(r.date<today||doneOn(r,r.date)))),undefined,'Your check-ins and past routines will appear here.'));
 return controls+content;
}
function bodyMap(selectedAreas=[]){
 return '<fieldset class="wide body-picker"><legend>Sore areas</legend><p class="muted">Tap one or more markers, or choose from the labeled list.</p><div class="body-map" aria-label="Body map"><svg viewBox="0 0 180 300" aria-hidden="true"><circle cx="90" cy="23" r="16"/><path d="M75 44h30l25 15 18 70-15 5-20-54-3 51 10 43 12 113-20 1-22-109-22 109-20-1 12-113 10-43-3-51-20 54-15-5 18-70z"/></svg>'+
 Wellness.regions.map(([name,x,y],i)=>'<button type="button" aria-label="'+name+'" aria-pressed="'+selectedAreas.includes(name)+'" data-act="bodySpot" data-value="'+i+'" style="--x:'+x+'%;--y:'+y+'%">'+(i+1)+'</button>').join('')+'</div><div class="area-options">'+Wellness.regions.map(([name],i)=>'<label><input type="checkbox" name="area'+i+'" '+(selectedAreas.includes(name)?'checked':'')+'><span>'+ (i+1)+'. '+name+'</span></label>').join('')+'</div></fieldset>';
}
const recoverySafety='<p class="recovery-safety">Use gentle movement for ordinary training soreness. Stop any movement that causes pain. For sharp or worsening pain, swelling, instability, or a suspected injury, check in with your athletic trainer before doing a routine. <a href="https://www.niams.nih.gov/health-topics/sports-injuries/diagnosis-treatment-and-steps-to-take" target="_blank" rel="noopener">NIH sports injury guidance</a></p>';
function recoveryRun(r,d){
 const steps=drills(r.drillText||'');
 const previous=r.recoveryChecks?.[d]||[];
 const remaining=[...previous];
 const completed=steps.map(line=>{const i=remaining.indexOf(line);if(i<0)return false;remaining.splice(i,1);return true});
 open(r.title,recoverySafety+'<div class="recovery-steps">'+steps.map((line,i)=>'<label class="recovery-step"><input type="checkbox" name="step'+i+'" '+(completed[i]?'checked':'')+'><span>'+esc(line)+'</span></label>').join('')+'</div>'+
 (steps.length?'':'<p>Add at least one step to this routine before logging it.</p>'),
 values=>{
  if(!steps.length)return false;
  const checked=steps.filter((_,i)=>values['step'+i]);
  r.recoveryChecks={...r.recoveryChecks,[d]:checked};
  r.done={...r.done,[d]:checked.length===steps.length};save();toast(r.done[d]?'Routine complete ✓':'Routine progress saved');
 });
}

function subpage(){
 const group=groups[page];
 const chips=Object.keys(group).map(k=>'<button class="chip" aria-pressed="'+(section===k)+'" data-act="section" data-value="'+esc(k)+'">'+esc(k)+'</button>').join('');
 const top='<div class="sections">'+chips+'</div>';
 if(!section)return top+'<div class="overview">'+Object.keys(group).map(k=>button('<strong>'+esc(k)+'</strong>'+(descriptions[k]?'<small>'+esc(descriptions[k])+'</small>':''),'section',k)).join('')+'</div>'+(page==='Progress'?progress():'');
 if(section==='Overview')return top+progress();
 if(section==='Semesters')return top+semesterPage();
 if(section==='Quotes')return top+card('Quote collection',button('+ Add quote','quote')+'<form id="search"><div class="row"><input name="query" value="'+esc(query)+'" aria-label="Search quotes" placeholder="Search quotes"><button>Search</button></div></form>'+collection().filter(q=>q.text.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>Number(db.favorites.includes(b.id))-Number(db.favorites.includes(a.id))).map(q=>'<div class="row"><span>'+esc(q.text)+'</span><div class="actions">'+button(db.favorites.includes(q.id)?'♥':'♡','favorite',q.id)+button('Edit','quote',q.id)+'</div></div>').join(''));
 const items=filtered(), kinds=group[section];
 const controls='<div class="toolbar"><div class="actions">'+kinds.map(k=>button('+ '+k,'add',k,'primary')).join('')+'</div><form id="search"><div class="actions"><input name="query" value="'+esc(query)+'" aria-label="Search entries" placeholder="Search"><button>Search</button></div></form></div>';
 if(section==='Team Schedule'||section==='College Schedule')return top+card(section,'<div class="sections">'+button('Month','view','Month')+button('Week','view','Week')+'</div>'+calendar(r=>kinds.includes(r.kind)||(['Event','Task'].includes(r.kind)&&r.category===(section==='College Schedule'?'College':'Basketball')||section==='College Schedule'&&r.kind==='Study'),view==='Week'?'Week':'Month',section==='College Schedule'?'college':kinds[0]));
 const scheduleKind={'Personal Workouts':'Workout','Weight Room':'Lift','Study Planner':'Study','Business & Work':'Work shift',Recovery:'Recovery routine'}[section];
 const scheduleKinds=section==='Business & Work'?['Work shift','Project task']:[scheduleKind];
 const categorySchedule=scheduleKind?card(section==='Business & Work'?'Work schedule':'Schedule',
  '<div class="sections">'+button('Month','view','Month')+button('Week','view','Week')+'</div>'+
  calendar(r=>(scheduleKinds.includes(r.kind)||section==='Business & Work'&&r.category==='Business'&&['Task','Event'].includes(r.kind))&&(!query||r.title.toLowerCase().includes(query.toLowerCase())),view==='Week'?'Week':'Month',scheduleKind)):'';
 if(section==='Music'){
  const released=items.filter(r=>r.status==='Released').sort((a,b)=>Number(b.streams||0)-Number(a.streams||0));
  return top+controls+'<div class="grid">'+card('Finished and unreleased',list(items.filter(r=>r.status==='Unreleased')))+card('Released',metric('Combined streams',released.reduce((n,r)=>n+Number(r.streams||0),0).toLocaleString())+list(released))+'</div><div class="sections">'+button('Music Notes','section','Music Notes')+'</div>';
 }
 if(section==='College'){
  const buckets={'Overdue':[],'Today':[],'Tomorrow':[],'Next 7 days':[],'Upcoming':[],'Completed':[],'Canceled':[]};
  for(const r of [...items].reverse()){const label=r.canceled?'Canceled':doneOn(r,r.date)?'Completed':r.date<today?'Overdue':r.date===today?'Today':r.date===shift(today,1)?'Tomorrow':r.date<=shift(today,7)?'Next 7 days':'Upcoming';buckets[label].push(r)}
  return '<div class="stack">'+semesterSettings()+semesterOverview(preferredSemester())+'</div>'+top+'<div class="sections">'+button('College Schedule','section','College Schedule')+button('Semesters','section','Semesters')+button('My Courses','section','My Courses')+button('Study Planner','section','Study Planner')+button('College Notes','section','College Notes')+'</div>'+controls+'<div class="grid">'+Object.entries(buckets).map(([label,entries])=>card(label,list(entries))).join('')+'</div>';
 }
 if(section==='My Courses'){
  let gpa=0,credits=0;
  const cards=items.map(r=>{const graded=rows().filter(x=>x.course===r.id&&x.possible>0&&x.grade!==''&&x.grade!=null),earned=graded.reduce((n,x)=>n+Number(x.grade),0),possible=graded.reduce((n,x)=>n+Number(x.possible),0);if(r.credits&&r.scale!==''&&r.scale!=null){credits+=Number(r.credits);gpa+=Number(r.credits)*Number(r.scale)}return card(esc(r.title),metric('Points-based grade estimate',possible?pct(earned,possible)+'%':'—')+list([r])+list(graded,undefined,'No graded assignments yet.'))});
  return top+controls+'<div class="stack" style="margin-top:14px">'+card('Courses',metric('Credit-weighted GPA estimate',credits?(gpa/credits).toFixed(2):'—'))+cards.join('')+'</div>';
 }
 if(section==='Habits')return top+habitPage(items,controls);
 if(section==='Recovery')return top+categorySchedule+recoveryPage(items);
 return top+controls+'<div class="stack" style="margin-top:14px">'+categorySchedule+metrics(items)+(section==='Private Journal'?card('Today’s reflection','<p>'+esc(promptFor(today))+'</p><div class="sections">'+button('Write today','journal')+'</div>'):'')+card(esc(section),list(items))+'</div>';
}
function applyTheme(){
 const palette={light:'#f5f7f4',dark:'#202322',ocean:'#8cacc7'};
 const theme=Object.hasOwn(palette,db.theme)?db.theme:'light';
 document.documentElement.dataset.theme=theme;
 document.querySelector('meta[name=theme-color]').content=palette[theme];
}
function render(){
 applyTheme();
 nav.innerHTML=tabs.map(([name,short,icon])=>'<button '+(page===name?'aria-current="page"':'')+' aria-label="'+esc(name)+'" data-act="page" data-value="'+esc(name)+'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+icon+'"/></svg><span class="nav-long">'+esc(name)+'</span><span class="nav-short" aria-hidden="true">'+esc(short)+'</span></button>').join('');
 main.innerHTML='<header><div><p class="hero-label">'+esc(format(today,{weekday:'long',month:'long',day:'numeric'}))+'</p><h1>'+esc(page==='Home'?'Your day':page)+'</h1></div>'+button('+ Quick Add','add','','primary header-add')+'</header>'+
 (page==='Home'?home():page==='Calendar'?'<div class="sections">'+['Day','Week','Month','Year'].map(k=>'<button class="chip" aria-pressed="'+(k===view)+'" data-act="view" data-value="'+k+'">'+k+'</button>').join('')+'<select id="calendarFilter" aria-label="Calendar category" style="width:auto">'+['All',...Object.keys(colors)].map(c=>'<option '+(category===c?'selected':'')+'>'+c+'</option>').join('')+'</select></div>'+card('Schedule',calendar(r=>category==='All'||r.category===category)):subpage());
}
const clockFields=new Set(['time','end','bedtime','wake','journalTime']);
const clockHours=Array.from({length:12},(_,i)=>String(i+1));
const clockMinutes=Array.from({length:60},(_,i)=>String(i).padStart(2,'0'));
const clockPeriods=['AM','PM'];
function clockParts(value){
 const match=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
 if(!match)return null;
 const hour=Number(match[1]);
 return {hour:String(hour%12||12),minute:match[2],period:hour<12?'AM':'PM'};
}
function displayTime(value){
 const parts=clockParts(value);
 return parts?parts.hour+':'+parts.minute+' '+parts.period:'';
}
function storedTime(hour,minute,period){
 return String(Number(hour)%12+(period==='PM'?12:0)).padStart(2,'0')+':'+minute;
}
function clockField(name,value,required,heading=''){
 const title=heading||names[name]||{bedtime:'Bedtime',wake:'Wake time',journalTime:'Journal reminder time'}[name];
 return timeControl(name,title,value,{required,wide:true});
}
function timeControl(name,title,value,{required=false,wide=false,schedule=false}={}){
 const display=displayTime(value);
 return '<div class="time-control'+(wide?' wide':'')+'" data-time-control><span>'+esc(title)+'</span>'+
  '<input type="hidden" name="'+esc(name)+'" value="'+esc(display?value:'')+'" '+(required?'data-time-required ':'')+(schedule?'data-schedule-time':'')+'>'+
  '<button type="button" data-time-open data-time-title="'+esc(title)+'" aria-haspopup="dialog" aria-label="'+esc(title+': '+(display||'Choose time'))+'">'+
  (display||'Choose time')+'</button></div>';
}
function setTimeControl(control,value,notify=false){
 const input=control.querySelector('input'), btn=control.querySelector('[data-time-open]');
 input.value=value;
 const text=displayTime(value)||'Choose time';
 btn.textContent=text;
 btn.setAttribute('aria-label',btn.dataset.timeTitle+': '+text);
 if(notify)input.dispatchEvent(new Event('change',{bubbles:true}));
}
function openTimeWheel(trigger){
 const control=trigger.closest('[data-time-control]');
 const input=control.querySelector('input');
 const parts=clockParts(input.value)||{hour:'9',minute:'00',period:'AM'};
 const columns=[['Hours',clockHours,parts.hour],['Minutes',clockMinutes,parts.minute],['AM or PM',clockPeriods,parts.period]];
 const picker=document.createElement('dialog');
 picker.className='time-wheel-dialog';
 picker.setAttribute('aria-label',trigger.dataset.timeTitle);
 picker.innerHTML='<div class="time-wheel-header"><button type="button" data-wheel-cancel>Cancel</button><h2>'+esc(trigger.dataset.timeTitle)+
  '</h2><button type="button" class="primary" data-wheel-done>Done</button></div>'+
  '<div class="time-wheels">'+columns.map(([heading,options])=>
   '<div class="time-wheel-column" role="listbox" aria-label="'+heading+'" tabindex="0">'+
   options.map((value,i)=>'<button type="button" role="option" tabindex="-1" aria-selected="false" data-wheel-index="'+i+'">'+value+'</button>').join('')+
   '</div>').join('')+'</div>'+
  (!input.hasAttribute('data-time-required')?'<button type="button" class="time-wheel-clear" data-wheel-clear>Clear time</button>':'');
 document.body.append(picker);
 picker.addEventListener('close',()=>{picker.remove();if(trigger.isConnected)trigger.focus({preventScroll:true})},{once:true});
 picker.showModal();
 const wheels=[...picker.querySelectorAll('.time-wheel-column')];
 function rowHeight(wheel){return wheel.firstElementChild.getBoundingClientRect().height}
 function wheelIndex(wheel){
  return Math.min(wheel.children.length-1,Math.max(0,Math.round(wheel.scrollTop/rowHeight(wheel))));
 }
 function mark(wheel){
  const index=wheelIndex(wheel);
  if(Number(wheel.dataset.index)===index)return;
  if(wheel.dataset.index!==undefined)wheel.children[Number(wheel.dataset.index)].setAttribute('aria-selected','false');
  wheel.children[index].setAttribute('aria-selected','true');
  wheel.dataset.index=index;
 }
 function move(wheel,index){
  const clamped=Math.min(wheel.children.length-1,Math.max(0,index));
  wheel.scrollTop=clamped*rowHeight(wheel);
  mark(wheel);
 }
 wheels.forEach((wheel,i)=>{
  move(wheel,columns[i][1].indexOf(columns[i][2]));
  wheel.addEventListener('scroll',()=>mark(wheel),{passive:true});
  wheel.addEventListener('click',e=>{
   const option=e.target.closest('[data-wheel-index]');
   if(option)move(wheel,Number(option.dataset.wheelIndex));
  });
  wheel.addEventListener('keydown',e=>{
   const delta={ArrowUp:-1,ArrowDown:1,PageUp:-5,PageDown:5}[e.key];
   if(delta===undefined)return;
   e.preventDefault();move(wheel,wheelIndex(wheel)+delta);
  });
 });
 picker.querySelector('[data-wheel-cancel]').onclick=()=>picker.close();
 picker.querySelector('[data-wheel-done]').onclick=()=>{
  const [hour,minute,period]=wheels.map((wheel,i)=>columns[i][1][wheelIndex(wheel)]);
  setTimeControl(control,storedTime(hour,minute,period),true);
  picker.close();
 };
 const clear=picker.querySelector('[data-wheel-clear]');
 if(clear)clear.onclick=()=>{setTimeControl(control,'',true);picker.close()};
}
function formValues(form,submitter){
 for(const input of form.querySelectorAll('[data-time-required]')){
  if(input.disabled||input.value)continue;
  const button=input.parentElement.querySelector('[data-time-open]');
  semesterError('Choose '+button.dataset.timeTitle.toLowerCase()+'.');
  button.focus();
  return null;
 }
 return Object.fromEntries(new FormData(form,submitter));
}
function label(name,input){return '<label class="'+(['notes','drillText','milestones','title'].includes(name)?'wide':'')+'">'+esc(names[name]||name[0].toUpperCase()+name.slice(1))+input+'</label>'}
function field(k,v,opts=null,extra=''){
 if(clockFields.has(k))return clockField(k,v,extra.includes('required'));
 if(opts)return label(k,'<select name="'+k+'" '+extra+'>'+opts.map(opt=>{const [value,title]=Array.isArray(opt)?opt:[opt,opt||'None'];return '<option value="'+esc(value)+'" '+(String(v??'')===String(value)?'selected':'')+'>'+esc(title)+'</option>'}).join('')+'</select>');
 if(['eligible','home','canceled','disabled'].includes(k))return label(k,'<input type="checkbox" name="'+k+'" '+(v?'checked':'')+'>');
 if(['notes','drillText','milestones'].includes(k))return label(k,'<textarea name="'+k+'" '+extra+'>'+esc(v)+'</textarea>');
 const type=['date','until'].includes(k)?'date':num.has(k)?'number':'text';
 return label(k,'<input type="'+type+'" name="'+k+'" value="'+esc(v)+'" '+(type==='number'?'step="any" ':'')+extra+'>');
}
function open(title,body,onSubmit,footer='',autosave=null,submitLabel='Save'){
 dialog.innerHTML='<form><div class="toolbar"><h2>'+esc(title)+'</h2>'+button('Close','close')+'</div>'+body+'<div data-dialog-status role="status"></div><div class="toolbar">'+footer+'<button class="primary">'+submitLabel+'</button></div></form>';
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 const form=dialog.querySelector('form');
 form.querySelectorAll('[data-schedule]').forEach(syncScheduleEditor);
 form.addEventListener('click',e=>{
  const time=e.target.closest('[data-time-open]');
  if(time){openTimeWheel(time);return}
  const create=e.target.closest('[data-save-inline-semester]');
  if(create){saveInlineSemester(create.closest('[data-schedule]'),form);return}
  const toggle=e.target.closest('[data-weekday]');
  if(!toggle)return;
  toggle.setAttribute('aria-pressed',toggle.getAttribute('aria-pressed')!=='true');
  const box=toggle.closest('[data-schedule]');box.dataset.customDays='true';
  syncScheduleEditor(box);
 });
 form.addEventListener('change',e=>{
  const box=e.target.closest('[data-schedule]');
  if(!box)return;
  const prefix=box.dataset.schedule;
  if(e.target.matches('[data-schedule-time]')){
   const row=e.target.closest('[data-slot]');
   row.querySelector('select').value=[...row.querySelectorAll('[data-schedule-time]')].some(input=>input.value.trim())?'Timed':'Untimed';
  }
  if(e.target.name?.startsWith(prefix+'Mode')&&e.target.value==='Untimed'){
   for(const control of e.target.closest('[data-slot]').querySelectorAll('[data-time-control]'))setTimeControl(control,'');
  }
  if(e.target.name===prefix+'Date'&&e.target.value){
   const active=[...box.querySelectorAll('[data-weekday][aria-pressed="true"]')];
   if(!box.dataset.customDays&&active.length===1&&Number(active[0].dataset.weekday)===weekdayNumber(box.dataset.lastDate||e.target.defaultValue||e.target.value)){
    active[0].setAttribute('aria-pressed','false');
    box.querySelector('[data-weekday="'+weekdayNumber(e.target.value)+'"]').setAttribute('aria-pressed','true');
   }
   box.dataset.lastDate=e.target.value;
  }
  if(e.target.name===prefix+'Different'&&e.target.checked&&!box.dataset.customTimes){
   const shared=box.querySelector('[data-slot="Shared"]');
   for(const row of box.querySelectorAll('[data-slot]:not([data-slot="Shared"])')){
    row.querySelector('select').value=shared.querySelector('select').value;
    row.querySelectorAll('[data-time-control]').forEach((control,i)=>setTimeControl(control,shared.querySelectorAll('[data-schedule-time]')[i].value));
   }
  }
  if(e.target.name===prefix+'Different'&&e.target.checked)box.dataset.customTimes='true';
  syncScheduleEditor(box);
 });
 if(autosave)form.addEventListener('input',()=>autosave(Object.fromEntries(new FormData(form))));
 form.onsubmit=e=>{
  e.preventDefault();
  const values=formValues(form,e.submitter);
  if(!values||onSubmit(values)===false)return;
  dialog.close();render();
 };
}
function entry(kind,existing=null,prefill={},edit=null){
 if(!def[kind])return;
 const [defaultCategory,fieldString]=def[kind], fields=fieldString.split(' ');
 if(kind==='Note'&&(existing?.category==='College'||section==='College Notes'))fields.push('course');
 if(calendarKinds.has(kind)&&!fields.includes('canceled'))fields.push('canceled');
 if(existing?.repeat&&!fields.includes('repeat'))fields.push('repeat','until');
 if(existing?.time&&!fields.includes('time')&&calendarKinds.has(kind))fields.push('time');
 if(existing?.end&&!fields.includes('end')&&calendarKinds.has(kind))fields.push('end');
 const c=section==='Basketball Notes'||section==='Basketball Goals'?'Basketball':section.endsWith(' Notes')?section.split(' ')[0]:defaultCategory;
 const r={date:selected,category:c,priority:'Normal',eligible:['Task','Assignment','Workout','Lift','Habit'].includes(kind),home:true,status:kind==='Song'?'Unreleased':'Active',mode:'Solo',...existing,...prefill};
 const isScheduled=calendarKinds.has(kind);
 const editorRow=edit?.scope==='one'?{...r,...occurrenceAt(existing,edit.date),date:edit.date,schedule:null,repeat:'',until:''}:
  edit?.scope==='future'?{...r,date:edit.date,schedule:futureRule(r,edit.date)}:r;
 const titleField=autoTitle.has(kind)?'':isScheduled?'<div class="calendar-name"><label>Name<input name="title" placeholder="Enter name" value="'+esc(r.title)+'" required></label></div>':field('title',r.title,null,'required');
 const fixedCategory=!['Task','Event','Goal','Note'].includes(kind);
 const requiredDate=fields.includes('date')&&(prefill.requireScheduleDate||!['Song','Goal','Project task'].includes(kind));
 let entryId=existing?.id||prefill.id||uid();
 const priorRoutineWithoutSteps=()=>existing?.kind==='Recovery routine'&&!drills(existing.drillText||'').length;
 function record(values,quiet=false){
  if(isScheduled){
   const dates=readSchedule('event',values,editorRow,edit?.scope==='one');
   if(!dates)return false;
   for(const k of Object.keys(values))if(k.startsWith('event'))delete values[k];
   Object.assign(values,dates);
  }
  for(const k of ['eligible','home','canceled','disabled'])if(fields.includes(k))values[k]=values[k]==='on';
  if(kind==='Recovery'){
   values.areas=Wellness.regions.filter((_,i)=>values['area'+i]).map(([name])=>name);
   Wellness.regions.forEach((_,i)=>delete values['area'+i]);
  }
  if(!quiet){
   if(kind.startsWith('Recovery ')&&!drills(values.drillText||'').length&&!priorRoutineWithoutSteps()){toast('Add at least one routine step.');return false}
   if(kind==='Recovery'&&[values.soreness,values.energy,values.fatigue].some(v=>!Number.isInteger(Number(v))||Number(v)<1||Number(v)>10)){toast('Choose a whole-number rating from 1 to 10.');return false}
   if(values.time&&values.end&&values.end<=values.time){toast('End time must be after start time.');return false}
   if(!isScheduled&&values.repeat&&kind!=='Habit'&&(!values.until||values.until<values.date)){toast('Choose an end date for the recurring series.');return false}
   if(!isScheduled&&values.repeat&&kind!=='Habit'&&values.until>shift(values.date,3660)){toast('Choose an end date within 10 years.');return false}
   if(values.until&&values.until<values.date){toast('End date must be on or after the start date.');return false}
   for(const [m,a] of [['makes','attempts'],['fgM','fgA'],['threeM','threeA'],['ftM','ftA']])if(Number(values[m])>Number(values[a]||0)){toast('Makes cannot exceed attempts.');return false}
  }
  let prior=rows().find(x=>x.id===entryId);
  if((!prior||kind==='Recovery')&&['Nutrition','Weight','Sleep','Journal','Recovery'].includes(kind)){const duplicate=rows().find(x=>x.kind===kind&&x.date===values.date&&x.id!==entryId);if(kind==='Recovery'&&prior&&duplicate){toast('This date already has a recovery check-in. Edit that entry separately.');return false}prior=duplicate||prior;if(duplicate&&!quiet&&!confirm('Replace the existing entry for this date?'))return false;if(prior)entryId=prior.id}
  const a={...prior,...values,id:entryId,kind,category:values.category||(fixedCategory&&existing?.kind!==kind?defaultCategory:r.category),title:values.title||(kind==='Shooting'?values.shot:kind)};
  if(kind==='Course'&&existing?.meetings?.length)a.semester=existing.semester;
  if(kind==='Course'&&prefill.semester)a.semester=prefill.semester;
  if(prefill.requireScheduleDate)a.explicitScheduleType=true;
  let retained=null;
  if(edit?.scope==='future'&&a.date<edit.date)return semesterError('Choose a start date on or after this occurrence.');
  if(edit&&edit.scope!=='all'){
   retained=remainingSeries(prior,edit.date,edit.scope);
   const history=historyRange(prior,at=>edit.scope==='one'?at===edit.date:at>=edit.date);
   for(const key of historyFields){delete a[key];if(history[key])a[key]=history[key]}
   if(retained)a.id=uid();
   if(edit.scope==='one'){a.parentSeries=prior.id;a.originalOccurrence=edit.date}
   if(edit.scope==='future'&&retained){
    delete a.parentSeries;delete a.originalOccurrence;
   }
  }
  const comparison=edit&&edit.scope!=='all'?[...rows().filter(x=>x.id!==prior.id),...(retained?[retained]:[])]:rows();
  const scheduleChanged=!prior||prior.canceled||a.date!==prior.date||a.repeat!==prior.repeat||a.until!==prior.until||
   scheduleKey(a)!==scheduleKey(prior)||JSON.stringify(a.schedule)!==JSON.stringify(prior.schedule);
  if(!quiet&&a.date&&calendarKinds.has(kind)&&!a.canceled&&scheduleChanged&&duplicateSchedule(a,comparison)){
   return semesterError('This event is already on your schedule. Edit the existing entry instead.');
  }
  const originalDate=edit?.scope==='one'?edit.date:prior?.date;
  if(originalDate&&a.date&&originalDate!==a.date&&(edit?.scope==='one'||(!repeats(prior)&&!repeats(a)))){
   for(const key of ['done','sessions','recoveryChecks']){
    if(!Object.hasOwn(a[key]||{},originalDate))continue;
    a[key]={...a[key],[a.date]:a[key][originalDate]};
    delete a[key][originalDate];
   }
  }
  if(kind==='Recovery routine'&&prior?.drillText!==a.drillText&&a.recoveryChecks){
   const steps=drills(a.drillText);
   a.done=Object.fromEntries(Object.entries(a.recoveryChecks).map(([d,checked])=>[d,steps.every((step,i)=>checked.filter(x=>x===step).length>=steps.slice(0,i+1).filter(x=>x===step).length)]));
  }
  if(kind==='Habit'){const paused=a.disabled;a.disabled=!!prior?.disabled;setHabitPaused(a,paused)}
  if(kind==='Journal')a.done={[a.date]:!!a.notes?.trim()};
  if(kind==='Song'&&prior?.status==='Released'&&a.status==='Unreleased'&&a.date<=today){a.date='';a.schedule=null;}
  if(!quiet&&blockers.has(kind)&&a.date&&!a.canceled&&(a.time&&a.end||Object.values(a.schedule?.days||{}).some(s=>s.time&&s.end))){
   let collision=comparison.find(b=>blockers.has(b.kind)&&b.id!==a.id&&scheduleMatch(a,b,overlaps));
   if(!collision){
    for(const term of semesters()){
     const limit=[term.until,scheduleEnd(a)].filter(Boolean).sort()[0];
     for(let d=a.date>term.date?a.date:term.date;d<=limit&&!collision;d=shift(d,1)){
      const occurrence=occurrenceAt(a,d);
      if(occurrence)collision=semesterClasses(d).find(b=>overlaps(occurrence,b));
     }
     if(collision)break;
    }
   }
   if(collision&&!confirm('Overlaps with '+collision.title+'. Save anyway?'))return false;
  }
  if(!quiet&&kind==='Shooting'&&!prior&&rows().some(x=>x.kind===kind&&x.date===a.date&&x.shot===a.shot&&Number(x.makes)===Number(a.makes)&&Number(x.attempts)===Number(a.attempts))&&!confirm('An identical shooting log exists. Save another?'))return false;
  const next={...db,rows:prior?rows().flatMap(x=>{
   if(x.id===entryId)return retained?[retained,a]:[a];
   if(x.parentSeries!==entryId)return [x];
   if(edit?.scope==='future'&&x.originalOccurrence>=edit.date)return [{...x,parentSeries:a.id}];
   if(edit?.scope==='all'){
    const updates=Object.fromEntries(['title','category','type','notes','priority','eligible','canceled'].filter(k=>
     prior[k]!==a[k]&&prior[k]===x[k]).map(k=>[k,a[k]]));
    return [{...x,...updates}];
   }
   return [x];
  }):[...rows(),a]};
  reconcile(next.rows.filter(r=>!r.canceled),today);
  if(!save(next))return false;
  db=next;if(!quiet)toast('Saved');return true;
 }
 const body=(kind.startsWith('Recovery ')?recoverySafety:'')+(kind==='Journal'?'<p class="muted">'+esc(promptFor(r.date||today))+'</p>':'')+'<div class="fields">'+titleField+
 (fixedCategory?'':field('category',r.category,kind==='Note'?['General','Basketball','Music','Business','College']:option.category))+
 (isScheduled?scheduleEditor('event',editorRow,{single:edit?.scope==='one',optional:!requiredDate}):'')+
 fields.map(k=>{
   if(isScheduled&&scheduleFields.has(k))return '';
   if(k==='semester'&&(existing?.meetings?.length||prefill.semester))return '';
   if(k==='semester')return field(k,r[k],[['','No semester'],...semesters().map(t=>[t.id,t.title])]);
   if(k==='areas')return bodyMap(r.areas);
   if(['soreness','energy','fatigue'].includes(k))return field(k,r[k],['',...Array.from({length:10},(_,i)=>i+1)],'required');
   if(k==='repeat'&&kind==='Habit')return field(k,r[k]||'Daily',['Daily','Weekly','Monthly','Yearly']);
   const opts=k==='course'||k==='project'?[['','None'],...rows().filter(x=>x.kind===(k==='course'?'Course':'Project')).map(x=>[x.id,x.title])]:k==='status'?(kind==='Song'?['Unreleased','Released']:['Active','Completed']):option[k];
   return (kind.startsWith('Recovery ')&&k==='drillText'?field(k,r[k],null,'placeholder="Exercise — duration — instructions" aria-label="Routine steps"'+(priorRoutineWithoutSteps()?'':' required')+''):field(k,r[k],opts,(k==='date'&&kind==='Journal'&&existing?'readonly ':'')+(k==='date'&&requiredDate||['amount','shot','makes','attempts','bedtime','wake'].includes(k)?'required ':'')+(num.has(k)&&k!=='value'?'min="0" ':'')));
 }).join('')+'</div>';
 open((existing?'Edit ':'Add ')+kind.toLowerCase(),body,record,existing?button('Delete','delete',existing.id+'|'+(edit?.date||selected))+(kind==='Event'&&(!edit||edit.scope==='all')?button('Change event type','scheduleReclassify',existing.id):''):'',['Journal','Note'].includes(kind)?values=>{if(values.notes?.trim()&&(kind==='Journal'||values.title?.trim()))record(values,true)}:null);
}
function settings(){
 open('Settings','<div class="fields">'+field('theme',db.theme,[['light','Light Mode'],['dark','Dark Mode'],['ocean','Blue Mode']])+field('journalTime',db.journalTime)+
 '<label>Show score<input type="checkbox" name="showScore" '+(db.showScore?'checked':'')+'></label><label>Weight scores by priority<input type="checkbox" name="weighted" '+(db.weighted?'checked':'')+'></label></div>'+
 '<h3>Home layout</h3>'+db.dashboard.map((c,i)=>'<div class="row"><label>'+c+'<input type="checkbox" name="show'+i+'" '+(!db.hidden.includes(c)?'checked':'')+'></label><div class="actions">'+(i?button('Pin first','order',i):'')+(i<db.dashboard.length-1?button('Move down','down',i):'')+'</div></div>').join('')+
 '<div class="row">'+button('Export backup','export')+'<label>Restore backup<input type="file" id="importFile" accept="application/json,.json"></label></div>',
 values=>{db.theme=values.theme;db.journalTime=values.journalTime;db.showScore=!!values.showScore;db.weighted=!!values.weighted;db.hidden=db.dashboard.filter((_,i)=>!values['show'+i]);save()});
}
function workout(r,d){
 const lines=drills(r.drillText||''), data=r.sessions?.[d]||[];
 open(r.title,(lines.length?lines.map((name,i)=>'<div class="card" style="margin-bottom:8px"><h3>'+esc(name)+'</h3><div class="fields"><label>Complete<input type="checkbox" name="done'+i+'" '+(data[i]?.done?'checked':'')+'></label>'+['makes','attempts','reps','seconds','streak','weight','rest'].map(k=>field(k+i,data[i]?.[k],null,'inputmode="decimal"').replace(k[0].toUpperCase()+k.slice(1)+i,k[0].toUpperCase()+k.slice(1))).join('')+'</div><small>'+((data[i]?.attempts)?pct(Number(data[i].makes||0),Number(data[i].attempts))+'% made':'')+'</small></div>').join(''):'<p class="empty">Add drills or sets from Edit to log details.</p>')+
 '<label>Complete entire session<input type="checkbox" name="whole" '+(r.done?.[d]?'checked':'')+'></label>',
 values=>{
 const session=lines.map((_,i)=>Object.fromEntries(['done','makes','attempts','reps','seconds','streak','weight','rest'].map(k=>[k,k==='done'?!!values[k+i]:values[k+i]])));
 if(session.some(log=>['makes','attempts','reps','seconds','streak','weight','rest'].some(k=>log[k]!==''&&(!Number.isFinite(Number(log[k]))||Number(log[k])<0))||Number(log.makes||0)>Number(log.attempts||0))){toast('Enter valid nonnegative numbers and makes no greater than attempts.');return false}
 r.sessions={...r.sessions,[d]:session};r.done={...r.done,[d]:!!values.whole||(session.length>0&&session.every(x=>x.done))};save();toast('Session saved');
 },button('Save as template','makeTemplate',r.id));
}
function get(id){return rows().find(r=>r.id===id)}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el)return;
 const {act,value=''}=el.dataset;const [id,d]=value.split('|');const r=get(id);
 if(act==='page'){page=value;section='';query='';view='Month';window.scrollTo(0,0)}
 else if(act==='section'){section=value;query='';view='Month';window.scrollTo(0,0)}
 else if(act==='view')view=value;
 else if(act==='focus'||act==='resetFocus'){
  clearInterval(focusInterval);focusUntil=act==='focus'?Date.now()+1500000:0;
  if(focusUntil)focusInterval=setInterval(()=>{
   const clock=document.querySelector('#focusClock');if(clock)clock.textContent=focusTimer();
   if(Date.now()>=focusUntil){focusUntil=0;clearInterval(focusInterval);toast('Focus session complete')}
  },1000);
 }
 else if(act==='period')period=Number(value);
 else if(act==='date'||act==='month'){selected=cursor=value;if(act==='month')view='Month'}
 else if(act==='move'){
  const n=Number(value), mode=page==='Home'?'Month':view;
  if(mode==='Day'||mode==='Week')cursor=selected=shift(cursor,n*(mode==='Week'?7:1));
  else {const dt=dateAt(cursor);cursor=selected=day(new Date(dt.getFullYear()+(mode==='Year'?n:0),dt.getMonth()+(mode==='Month'?n:0),1))}
 }
 else if(act==='semesterSelect'){activeSemester=value;timetableDate='';page='Productivity';section='Semesters';window.scrollTo(0,0)}
 else if(act==='termWeek')timetableDate=value;
 else if(act==='termCalendar'){selected=cursor=value;page='Calendar';section='';view='Month';category='All';window.scrollTo(0,0)}
 else if(act==='classAdd'&&r){classScheduleForm(r);return}
 else if(act==='classPatternAdd'&&r){addMeetingPattern(r);return}
 else if(act==='classEdit'&&r){
  if(r.meetings.some(m=>m.schedule)){classDetails(r);return}
  classForm(get(r.semester),r);return;
 }
 else if(act==='classImport'&&r){importClasses(r);return}
 else if(act==='classTimeAdd'){
  const times=dialog.querySelector('[data-class-times]');
  const index=Number(times.dataset.next);
  times.insertAdjacentHTML('beforeend',classTimeRow(index));times.dataset.next=index+1;return;
 }
 else if(act==='classTimeRemove'){
  const times=dialog.querySelector('[data-class-times]');
  if(times.children.length===1){semesterError('Keep at least one meeting time.');return}
  times.querySelector('[data-class-time="'+value+'"]').remove();return;
 }
 else if(act==='classDelete'&&r){
  if(!confirm('Remove this class from future calendars? Earlier meetings, grades and notes will stay saved.'))return;
  r.meetings=(r.meetings||[]).flatMap(m=>{
   const rule=meetingRule(m);
   if(scheduleEnd(rule)&&scheduleEnd(rule)<today)return [m];
   const keep=remainingSeries(rule,today,'future');
   const old=Object.fromEntries(Object.entries(m.exceptions||{}).filter(([date,x])=>date<today&&(x.date||date)<today));
   return keep?[classMeetingFrom(keep,m,old)]:[];
  });
  r.scheduleHidden=true;save();
 }
 else if(act==='semesterEdit'){semesterEdit(r,['First Semester','Second Semester'].includes(value)?value:'');return}
 else if(act==='semesterCourse'&&r){entry('Course',null,{semester:r.id});return}
 else if(act==='classException'||act==='deleteClassOccurrence'){classOccurrenceAction(id,d,act==='deleteClassOccurrence');return}
 else if(act==='importEvents'){importEvents('',value);return}
 else if(act==='classReset'){
  const occurrence=semesterClasses(d).find(x=>x.id===id);
  if(!occurrence)return;
  const course=get(occurrence.course);
  delete course.meetings.find(x=>x.id===occurrence.meeting).exceptions[occurrence.originalDate];
  selected=cursor=occurrence.originalDate;save();dialog.close();
 }
 else if(act==='breakEdit'&&r){breakEdit(r,d);return}
 else if(act==='breakRemove'&&r){r.breaks=r.breaks.filter(x=>x.id!==d);save();dialog.close()}
 else if(act==='settings'){settings();return}
 else if(act==='recoveryTab')recoveryTab=value;
 else if(act==='recoveryCheck'){entry('Recovery',rows().find(x=>x.kind==='Recovery'&&x.date===value),{date:value});return}
 else if(act==='recoveryRun'&&r){recoveryRun(r,d);return}
 else if(act==='recoverySchedule'&&r){entry('Recovery routine',null,{date:today,title:r.title,drillText:r.drillText,notes:r.notes});return}
 else if(act==='routineSuggestion'){
  const [title,steps]=Wellness.routines[Number(value)];
  open(title,recoverySafety+'<ol class="suggested-steps">'+steps.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol>',()=>{entry('Recovery template',null,{title,drillText:steps.join('\n')});return false},button('Schedule this routine','scheduleSuggestion',value),null,'Customize & save');return;
 }
 else if(act==='scheduleSuggestion'){
  const [title,steps]=Wellness.routines[Number(value)];
  entry('Recovery routine',null,{date:today,title,drillText:steps.join('\n')});return;
 }
 else if(act==='bodySpot'){
  const checkbox=dialog.querySelector('[name="area'+value+'"]');
  checkbox.checked=!checkbox.checked;el.setAttribute('aria-pressed',checkbox.checked);return;
 }
 else if(act==='habitSuggest'){
  const habit=Wellness.habits.find(x=>x.id===id);
  if(habit){db.rows.push({...habit,kind:'Habit',category:'Health',date:today,repeat:'Daily',home:true,eligible:false});save();toast('Habit enabled')}
 }
 else if(act==='habitCustomize'){
  const habit=Wellness.habits.find(x=>x.id===id);
  if(habit)entry('Habit',null,{...habit,date:today,repeat:'Daily',disabled:true,eligible:false});
  return;
 }
 else if(act==='habitToggle'&&r){setHabitPaused(r,!r.disabled);save()}
 else if(act==='dismissHabit'){db.dismissedHabits.push(id);save()}
 else if(act==='quickNote'){
  open('Quick Note','<div class="fields">'+field('category',db.quickDraft.category,['General','Basketball','Music','Business','College'])+field('notes',db.quickDraft.notes,null,'required')+'</div>',
   values=>{if(!values.notes.trim()){toast('Write a note first.');return false}addQuickNote(values)},'',saveQuickDraft);
  dialog.querySelector('textarea').focus();return;
 }
 else if(act==='close'){dialog.close();render();return}
 else if(act==='schedulePicker'){schedulePicker(null,value);return}
 else if(act==='scheduleReclassify'&&r){schedulePicker(r);return}
 else if(act==='add'){
  if(value==='Semester')semesterEdit();else if(value)entry(value);else{
   dialog.innerHTML='<div class="toolbar"><h2>Quick Add</h2>'+button('Close','close')+'</div><div class="sections">'+Object.keys(def).map(k=>button(esc(k),'add',k)).join('')+'</div>';if(!dialog.open)dialog.showModal();
  }return;
 }
 else if(act==='edit'&&r){
  if(calendarKinds.has(r.kind)&&repeats(r)){
   const at=occurrenceAt(r,d)?d:nextOccurrence(r,r.date)||r.date;
   scopeDialog('Edit recurring event',at,scope=>{entry(r.kind,r,{}, {scope,date:at});return false},'Continue',button('Delete…','delete',id+'|'+at));
  }else entry(r.kind,r);
  return;
 }
 else if(act==='delete'&&r){
  if(calendarKinds.has(r.kind)&&repeats(r)){
   const at=occurrenceAt(r,d)?d:nextOccurrence(r,r.date)||r.date;
   scopeDialog('Delete recurring event',at,scope=>{
    const retained=remainingSeries(r,at,scope);
    const next={...db,rows:rows().flatMap(x=>{
     if(x.id===id)return retained?[retained]:[];
     if(x.parentSeries===id&&(scope==='all'||scope==='future'&&x.originalOccurrence>=at))return [];
     return [x];
    })};
    if(!save(next))return false;
    db=next;toast('Deleted');
   },'Delete');return;
  }
  if(r.kind==='Course'&&r.meetings?.length){semesterError('Keep this course to preserve its class history. You can end future meetings from Semesters.');return}if(!confirm('Delete this entry and any occurrences?'))return;db.rows=rows().filter(x=>x.id!==id);if(Wellness.habits.some(h=>h.id===id))db.dismissedHabits.push(id);save();dialog.close();toast('Deleted')}
 else if(act==='toggle'&&r){
  if(r.kind==='Journal'){entry('Journal',r);return}
  if(r.kind==='Habit'&&Number(r.target)>0){
   open(r.title,'<div class="fields">'+field('amount',r.logs?.[d]??'',null,'required min="0"')+'</div>',v=>{r.logs={...r.logs,[d]:Number(v.amount)};r.done={...r.done,[d]:Number(v.amount)>=Number(r.target)};save()});return;
  }
  r.done={...r.done,[d]:!r.done?.[d]};save();if(r.done[d])toast('Complete ✓');
 }
 else if(act==='convert'&&r){entry('Workout',null,{title:r.title,drillText:drills(r.notes||'').filter((line,i,all)=>i!==0||all.length===1||line!==r.title).join('\n')});return}
 else if(act==='template'&&r){entry(r.kind==='Lift template'?'Lift':'Workout',null,{title:r.title,mode:r.mode,drillText:r.drillText,notes:r.notes});return}
 else if(act==='run'&&r){workout(r,d);return}
 else if(act==='makeTemplate'&&r){entry(r.kind==='Lift'?'Lift template':'Workout template',null,{title:r.title,mode:r.mode,drillText:r.drillText,notes:r.notes});return}
 else if(act==='release'&&r){if(r.status==='Released'){r.status='Unreleased';if(r.date<=today){r.date='';r.schedule=null}}else{r.status='Released';r.date=today;r.schedule=null;r.repeat='';r.until=''}save()}
 else if(act==='journal'){entry('Journal',rows().find(x=>x.kind==='Journal'&&x.date===today),{date:today});return}
 else if(act==='favorite'){db.favorites=db.favorites.includes(value)?db.favorites.filter(x=>x!==value):[...db.favorites,value];save()}
 else if(act==='skip'){db.quoteOffset++;save()}
 else if(act==='quote'){
  const q=collection().find(x=>x.id===value);
  open(q?'Edit quote':'Add quote','<div class="fields">'+field('notes',q?.text,null,'required maxlength="400"')+'</div>',v=>{const t=v.notes.trim();if(!t||collection().some(x=>x.id!==value&&x.text===t)){toast('Enter a distinct quote.');return false}if(q)db.quoteEdits[value]=t;else db.quoteAdded.push({id:uid(),text:t});save()},q?button('Delete','deleteQuote',value):'');return;
 }
 else if(act==='deleteQuote'){if(!confirm('Delete this quote?'))return;db.quoteHidden.push(value);save();dialog.close()}
 else if(act==='reconcile'){
  open('Reconcile account balance','<p class="muted">Enter your actual balance after the transactions currently logged. Future entries will adjust it.</p><div class="fields">'+field('amount',balance(rows(),db.anchor),null,'required')+'</div>',v=>{db.anchor={amount:Number(v.amount),ids:rows().filter(r=>r.kind==='Transaction').map(r=>r.id)};save()});return;
 }
 else if(act==='targets'){
  const fields=section==='Nutrition'?['calories','protein','carbs','fats']:section==='Sleep'?['hours']:['amount'];
  open('Set targets','<div class="fields">'+fields.map(k=>field(k,db.targets?.[section]?.[k],null,'inputmode="decimal"')).join('')+'</div>',v=>{if(Object.values(v).some(x=>x&&(!Number.isFinite(Number(x))||Number(x)<0)))return false;db.targets={...db.targets,[section]:v};save()});return;
 }
 else if(act==='order'||act==='down'){const i=Number(value),[item]=db.dashboard.splice(i,1);db.dashboard.splice(act==='order'?0:i+1,0,item);save();settings();return}
 else if(act==='export'){
  const url=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='LifeOS-backup-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
 }
 else return;
 render();
});
function saveQuickDraft(values){
 db.quickDraft={notes:values.notes,category:values.category};
 save();
}
document.addEventListener('input',e=>{
 const form=e.target.closest('#quickNote');
 if(form)saveQuickDraft(Object.fromEntries(new FormData(form)));
});
function addQuickNote(v){
 const notes=v.notes.trim();
 db.rows.push({kind:'Note',id:uid(),category:v.category,title:notes.split('\n')[0].slice(0,70),notes});
 db.quickDraft={notes:'',category:v.category};save();toast('Note saved to '+v.category);
}
document.addEventListener('submit',e=>{
 if(!['quickNote','search'].includes(e.target.id))return;
 e.preventDefault();const v=Object.fromEntries(new FormData(e.target));
 if(e.target.id==='search')query=v.query;
 else if(v.notes.trim())addQuickNote(v);
 render();
});
document.addEventListener('change',async e=>{
 if(e.target.name==='scheduleCategory'){
  const select=dialog.querySelector('[name=scheduleType]');
  const previous=select.value;
  select.innerHTML=scheduleOptions(e.target.value);
  if([...select.options].some(o=>o.value===previous))select.value=previous;
  calendarTypeFields();
 }
 if(e.target.name==='scheduleType')calendarTypeFields();
 if(e.target.name==='theme'&&dialog.contains(e.target)){db.theme=e.target.value;applyTheme();save()}
 if(e.target.name?.match(/^area\d+$/))dialog.querySelector('[data-act=bodySpot][data-value="'+e.target.name.slice(4)+'"]').setAttribute('aria-pressed',e.target.checked);
 if(e.target.id==='activeSemester'){
  const next={...db,activeSemesterId:e.target.value};
  if(save(next)){db=next;activeSemester=null;timetableDate=''}
  render();
 }
 if(e.target.id==='calendarFilter'){category=e.target.value;render()}
 if(e.target.id==='habitDate'&&e.target.value){selected=e.target.value;render()}
 if(e.target.id==='importFile'&&e.target.files[0]){
  try{
   const file=e.target.files[0];e.target.value='';
   const incoming=JSON.parse(await file.text());
   if(!incoming||!Array.isArray(incoming.rows)||incoming.rows.some(r=>!r||typeof r.id!=='string'||!Object.hasOwn(def,r.kind)||typeof r.title!=='string')||!['light','dark','ocean'].includes(incoming.theme)||!Array.isArray(incoming.anchor?.ids)||!Array.isArray(incoming.dashboard)||!Array.isArray(incoming.hidden)||!Array.isArray(incoming.quoteAdded)||!Array.isArray(incoming.quoteHidden)||!Array.isArray(incoming.favorites)||new Set(incoming.rows.map(r=>r.id)).size!==incoming.rows.length)throw Error();
   if(!confirm('Replace local data with this backup?'))return;
   const restored={...blank(),...incoming};
   delete restored.cloudConflict;delete restored.cloudDirty;delete restored.cloudRevision;
   classifyLegacySchedule(restored.rows);
   reconcile(restored.rows.filter(r=>!r.canceled),today);
   if(!save(restored))return;
   db=restored;dialog.close();render();toast('Backup restored');
  }catch{toast('Could not read this LifeOS backup.')}
 }
});
const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
let activeSemester=null;
const semesters=()=>rows().filter(r=>r.kind==='Semester');
const coursesFor=s=>rows().filter(r=>r.kind==='Course'&&r.semester===s.id);
const termState=s=>today>s.until?'Archived':today<s.date?'Upcoming':'Current';
const withinTerm=(s,d)=>d>=s.date&&d<=s.until;
const onBreak=(s,d)=>(s.breaks||[]).some(b=>d>=b.date&&d<=b.until);
function semesterClasses(d,includeSuppressed=false){
 const events=[];
 for(const s of semesters()){
  if(!withinTerm(s,d))continue;
  for(const c of coursesFor(s)){
   for(const m of c.meetings||[]){
    const exceptions=m.exceptions||{};
    const rule=meetingRule(m);
    const sources=Object.keys(exceptions).filter(from=>from!==d&&!exceptions[from].deleted&&exceptions[from].date===d&&(!m.schedule||occurrenceAt(rule,from)));
    const regular=occurrenceAt(rule,d);
    if(regular&&!exceptions[d]?.deleted&&(includeSuppressed||!exceptions[d]?.date||exceptions[d].date===d))sources.push(d);
    for(const from of sources){
     const replaced=from===d&&exceptions[d]?.date&&exceptions[d].date!==d;
     const exception=replaced?{}:exceptions[from]||{};
     const slot=occurrenceAt(rule,from)||rule;
     const event={id:'class:'+c.id+':'+m.id+':'+from,kind:'Class',category:'College',course:c.id,title:c.title,
      date:d,time:exception.time??slot.time,end:exception.end??slot.end,modeOfTime:exception.modeOfTime??slot.modeOfTime,room:exception.room||m.room||c.room,
      professor:c.professor,canceled:!!exception.canceled||onBreak(s,d),meeting:m.id,originalDate:from,
      moved:from!==d,breakDay:onBreak(s,d),replaced,regularTime:slot.time,regularEnd:slot.end};
     events.push(event);
    }
   }
  }
 }
 return events;
}
function sameClassSlot(a,b){
 return a.kind==='Class'&&b.kind==='Class'&&(a.course? a.course===b.course:scheduleTitle(a)===scheduleTitle(b))&&(((a.time||'')===(b.time||'')&&(a.end||'')===(b.end||'')&&a.modeOfTime===b.modeOfTime)||((a.time||'')===(b.regularTime||'')&&(a.end||'')===(b.regularEnd||'')&&!b.moved));
}
function scheduledRows(d){
 const classes=semesterClasses(d,true);
 const editable=rows().filter(r=>calendarKinds.has(r.kind)).map(r=>occurrenceAt(r,d))
  .filter(r=>r&&!classes.some(c=>sameClassSlot(r,c)));
 const candidates=[...editable,...classes.filter(c=>!c.replaced)];
 const live=uniqueDailySchedule(candidates,d);
 const seen=new Set(live.map(scheduleKey));
 for(const r of candidates){
  const key=scheduleKey(r);
  if(r.canceled&&!seen.has(key)){seen.add(key);live.push(r)}
 }
 return live;

}
function semesterPage(){
 const terms=semesters().sort((a,b)=>b.date.localeCompare(a.date));
 const s=activeSemester===null?preferredSemester():get(activeSemester);
 const index=['Current','Upcoming','Archived'].map(state=>card(state,terms.filter(x=>termState(x)===state).map(x=>
  '<div class="row"><div><strong>'+esc(x.title)+'</strong><br><small>'+esc(format(x.date,{month:'short',day:'numeric',year:'numeric'})+' – '+format(x.until,{month:'short',day:'numeric',year:'numeric'}))+'</small></div>'+button('Open','semesterSelect',x.id)+'</div>').join('')||'<p class="empty">No '+state.toLowerCase()+' semesters.</p>')).join('');
 if(!s)return '<div class="sections">'+button('+ Semester','semesterEdit','','primary')+'</div><div class="stack">'+index+'</div>';
 const courses=coursesFor(s);
 const cards=courses.map(c=>{
  const linked=rows().filter(r=>r.course===c.id&&['Assignment','Exam','Note'].includes(r.kind));
  const meetings=(c.meetings||[]).map(m=>{
   const rule=meetingRule(m);
   const days=dayOrder.filter(i=>rule.schedule.days[i]).map(i=>{
    const slot=rule.schedule.days[i];
    return weekdays[i].slice(0,3)+' '+(slot.modeOfTime==='AllDay'?'All day':[displayTime(slot.time),displayTime(slot.end)].filter(Boolean).join(' – ')||'Untimed');
   }).join(' · ');
   const at=nextOccurrence(rule,today>m.from?today:m.from);
   const ev=at&&withinTerm(s,at)&&semesterClasses(at).find(x=>x.meeting===m.id&&x.course===c.id);
   return '<div class="row"><div><strong>'+esc(days)+'</strong><br><small>'+esc([m.room,({Once:'Selected week',Weekly:'Weekly',Biweekly:'Every other week'})[rule.schedule.cadence],
    scheduleEnd(rule)?'Through '+format(scheduleEnd(rule)):null].filter(Boolean).join(' · '))+'</small></div>'+
    (!c.scheduleHidden&&ev?button('Edit meeting','classException',ev.id+'|'+at):'')+'</div>';
  }).join('');
  return card(esc(c.title),'<p class="muted">'+esc([c.professor,c.room,c.scheduleHidden?'Removed from future timetable':''].filter(Boolean).join(' · '))+'</p><div class="sections">'+button('Details & grades','edit',c.id)+(!c.scheduleHidden&&termState(s)!=='Archived'?button('Edit Class','classEdit',c.id)+button('Delete Class','classDelete',c.id):'')+'</div>'+
   (meetings||'<p class="empty">Add meeting days and times to schedule this class.</p>')+'<details><summary>Assignments, grades & notes</summary>'+list(linked,undefined,'Nothing linked to this course yet.')+'</details>');
 }).join('');
 const breaks=(s.breaks||[]).map(b=>'<div class="row"><div><strong>'+esc(b.title)+'</strong><br><small>'+esc(format(b.date)+' – '+format(b.until))+'</small></div>'+button('Edit','breakEdit',s.id+'|'+b.id)+'</div>').join('');
 return '<div class="sections">'+button('All semesters','semesterSelect')+button('Edit semester','semesterEdit',s.id)+(termState(s)!=='Archived'?button('+ Add Class','classAdd',s.id,'primary')+button('Import Schedule','classImport',s.id):'')+'</div><div class="stack">'+
  card(esc(s.title),'<p>'+esc(termState(s)+' · '+format(s.date)+' – '+format(s.until))+'</p>')+
  weeklyTimetable(s)+cards+card('Holidays & breaks',button('+ Break','breakEdit',s.id)+breaks)+'</div>';
}
function semesterError(message){
 dialog.querySelector('[data-dialog-status]').textContent=message;
 return false;
}
function semesterRange(s){
 const opts={month:'short',day:'numeric',year:'numeric'};
 return format(s.date,opts)+' – '+format(s.until,opts);
}
function semesterOptions(){
 return [['','Select a semester'],...semesters().sort((a,b)=>a.date.localeCompare(b.date)).map(s=>[s.id,s.title+' · '+semesterRange(s)])];
}
function semesterSettings(){
 const current=preferredSemester();
 return card('Semester Settings','<div class="sections">'+button('+ First Semester','semesterEdit','First Semester','primary')+
  button('+ Second Semester','semesterEdit','Second Semester','primary')+button('+ Add semester','semesterEdit')+'</div>'+
  (semesters().length?'<label>Active semester<select id="activeSemester">'+editorOptions(semesterOptions(),current?.id||'')+'</select></label>':
   '<p class="muted">Create a semester with your academic dates.</p>')+
  semesters().sort((a,b)=>b.date.localeCompare(a.date)).map(s=>'<div class="row"><div><strong>'+esc(s.title)+'</strong><br><small>'+
   esc(semesterRange(s))+'</small></div>'+button('Edit','semesterEdit',s.id)+'</div>').join(''));
}
function storeSemester(values,existing){
 const title=values.title.trim();
 if(!title||!validDate(values.date)||!validDate(values.until)||values.until<values.date){
  semesterError('Enter a semester name and a valid start and end date.');return null;
 }
 if(semesters().some(r=>r.id!==existing?.id&&scheduleTitle(r)===scheduleTitle({title})&&r.date===values.date)){
  semesterError('A semester with this name and start date already exists.');return null;
 }
 const term={...(existing||{id:uid(),kind:'Semester',category:'College'}),title,date:values.date,until:values.until};
 const next={...db,rows:existing?rows().map(r=>r.id===term.id?term:r):[...rows(),term]};
 if(!save(next))return null;
 db=next;
 return term;
}
function semesterEdit(s,preset=''){
 open(s?'Edit semester':'New semester','<div class="fields">'+field('title',s?.title||preset,null,'required')+
  field('date',s?.date||today,null,'required')+field('until',s?.until,null,'required')+'</div>',v=>{
   if(!storeSemester(v,s))return false;
   if(page!=='Productivity'||!['College','Semesters'].includes(section)){page='Productivity';section='College'}
 });
}
function breakEdit(s,id){
 const existing=(s.breaks||[]).find(b=>b.id===id);
 open(existing?'Edit break':'Add holiday or break','<div class="fields">'+field('title',existing?.title,null,'required')+
  field('date',existing?.date||s.date,null,'required')+field('until',existing?.until||s.date,null,'required')+'</div>',v=>{
   if(!v.title.trim()||!withinTerm(s,v.date)||!withinTerm(s,v.until)||v.until<v.date)return semesterError('Choose a name and a date range within this semester.');
   s.breaks=[...(s.breaks||[]).filter(b=>b.id!==id),{...v,id:existing?.id||uid()}];save();
 },existing?button('Remove break','breakRemove',s.id+'|'+id):'');
}
function preferredSemester(){
 const chosen=semesters().find(s=>s.id===db.activeSemesterId);
 if(chosen)return chosen;
 return semesters().sort((a,b)=>a.date.localeCompare(b.date)).find(s=>termState(s)==='Current')||
  semesters().sort((a,b)=>a.date.localeCompare(b.date)).find(s=>termState(s)==='Upcoming');
}
function semesterOverview(s){
 if(!s)return card('Semester Schedule','<p class="muted">Set your semester dates to start adding classes.</p><div class="sections">'+button('+ Set up semester','semesterEdit','','primary')+'</div>');
 return card('Semester Schedule','<strong>'+esc(s.title)+'</strong><p class="muted">'+esc(format(s.date,{month:'short',day:'numeric',year:'numeric'})+' – '+format(s.until,{month:'short',day:'numeric',year:'numeric'}))+'</p>'+
  '<div class="sections">'+(termState(s)!=='Archived'?button('+ Add Class','classAdd',s.id,'primary')+button('Import Schedule','classImport',s.id):'')+button('Open Schedule','semesterSelect',s.id)+'</div>');
}
let timetableDate='';
function weeklyTimetable(s){
 const anchor=timetableDate&&withinTerm(s,timetableDate)?timetableDate:withinTerm(s,today)?today:s.date;
 const start=shift(anchor,-((dateAt(anchor).getDay()+6)%7)), end=shift(start,6);
 const dates=Array.from({length:7},(_,i)=>shift(start,i)).filter(d=>withinTerm(s,d));
 const classes=dates.map(d=>{
  const meetings=calendarAt(d,r=>r.kind==='Class'&&(get(r.course)?.semester===s.id||r.schedule?.semester===s.id));
  return '<section><div class="toolbar"><h3>'+esc(format(d,{weekday:'long',month:'short',day:'numeric'}))+'</h3>'+(meetings.length?button('Calendar','termCalendar',d):'')+'</div>'+list(meetings,d,onBreak(s,d)?'Semester break.':'No classes.')+'</section>';
 }).join('');
 return card('Weekly Timetable','<div class="toolbar"><strong>'+esc(format(start)+' – '+format(end))+'</strong><div class="actions">'+
  (start>s.date?button('‹ Previous','termWeek',shift(anchor,-7)<s.date?s.date:shift(anchor,-7)):'')+
  (end<s.until?button('Next ›','termWeek',shift(anchor,7)>s.until?s.until:shift(anchor,7)):'')+'</div></div><div class="stack" style="margin-top:14px">'+classes+'</div>');
}
function classTimeRow(index,m={}){
 const days=weekdays.map((name,i)=>'<label style="display:flex;align-items:center;gap:6px;min-height:44px"><input type="checkbox" name="day'+index+'_'+i+'" '+(m.days?.includes(i)?'checked':'')+'>'+name.slice(0,3)+'</label>').join('');
 return '<fieldset data-class-time="'+index+'" style="min-width:0;margin:0;padding:10px;border:1px solid var(--line);border-radius:12px"><legend>Meeting days & times</legend>'+
  '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px">'+days+'</div>'+
  clockField('start'+index,m.time,true,'Start time')+clockField('end'+index,m.end,true,'End time')+
  '<div class="sections">'+button('Remove time','classTimeRemove',index)+'</div></fieldset>';
}
function classForm(term,c){
 const live=(c?.meetings||[]).filter(m=>!m.schedule&&(!m.until||m.until>=today));
 const groups=new Map();
 for(const m of live){
  const key=m.time+'|'+m.end;
  if(!groups.has(key))groups.set(key,{days:[],time:m.time,end:m.end});
  groups.get(key).days.push(m.weekday);
 }
 const times=[...groups.values()];
 if(!times.length)times.push({});
 open(c?'Edit Class':'Add Class','<p class="muted">'+esc(term.title)+'</p><div class="fields">'+field('title',c?.title,null,'required')+
  field('professor',c?.professor)+field('room',c?.room)+'</div><p class="muted">Select the days that share a time. Add another time for days with a different schedule.</p>'+
  '<div class="stack" data-class-times data-next="'+times.length+'">'+times.map((m,i)=>classTimeRow(i,m)).join('')+'</div>'+
  '<div class="sections">'+button('+ Add different time','classTimeAdd')+'</div>',v=>{
   const meetings=[];
   for(const row of dialog.querySelectorAll('[data-class-time]')){
    const i=row.dataset.classTime;
    const days=weekdays.map((_,n)=>n).filter(n=>v['day'+i+'_'+n]);
    if(!days.length||!v['start'+i]||v['end'+i]<=v['start'+i])return semesterError('Each meeting needs a day and an end time after the start time.');
    for(const weekday of days)meetings.push({weekday,time:v['start'+i],end:v['end'+i]});
   }
   if(!v.title.trim()||!meetings.length)return semesterError('Enter a class name and at least one meeting time.');
   if(meetings.some((m,i)=>meetings.slice(0,i).some(n=>m.weekday===n.weekday&&m.time<n.end&&n.time<m.end)))return semesterError('Meeting times overlap on the same day.');
   if(coursesFor(term).some(x=>x.id!==c?.id&&!x.scheduleHidden&&scheduleTitle(x)===scheduleTitle(v)))return semesterError('A class with this name already exists in this semester.');
   const savedClass=c||{id:uid(),kind:'Course',category:'College',semester:term.id};
   Object.assign(savedClass,{title:v.title.trim(),professor:v.professor.trim(),room:v.room.trim()});
   setClassMeetings(savedClass,term,meetings,live);
   if(!c)db.rows.push(savedClass);
   save();
   if(v.addAnother){render();classForm(term);return false}
  },c?'':'<button type="submit" name="addAnother" value="1">Save &amp; Add Another Class</button>');
}
function setClassMeetings(c,term,meetings,live){
 const effective=c.meetings?.length&&today>term.date?today:term.date;
 const retained=(c.meetings||[]).filter(m=>!live.includes(m));
 const used=new Set();
 for(const m of meetings){
  const old=live.find(n=>!used.has(n)&&n.weekday===m.weekday&&n.time===m.time&&n.end===m.end);
  if(old){used.add(old);retained.push(old);continue}
  const related=live.find(n=>n.weekday===m.weekday);
  const exceptions=Object.fromEntries(Object.entries(related?.exceptions||{}).filter(([d])=>d>=effective));
  retained.push({...m,id:uid(),from:effective,exceptions});
 }
 for(const old of live){
  if(used.has(old)||old.from>=effective)continue;
  retained.push({...old,until:shift(effective,-1),exceptions:Object.fromEntries(Object.entries(old.exceptions||{}).filter(([d])=>d<effective))});
 }
 c.meetings=retained;
}
function importClock(value){
 const m=/^(1[0-2]|0?[1-9]):([0-5]\d)\s*([AP]M)$/i.exec(value.trim());
 return m?storedTime(m[1],m[2],m[3].toUpperCase()):'';
}
function parseSchedule(text){
 const classes=new Map(),errors=[];
 for(const [i,line] of text.split(/\r?\n/).entries()){
  if(!line.trim())continue;
  const [title='',days='',start='',end='',professor='',room='',...extra]=line.split(/[|\t]/).map(x=>x.trim());
  if(i===0&&/^(class|class name|course)$/i.test(title)&&/^days?$/i.test(days))continue;
  const indices=days.split(/[\s,/]+/).filter(Boolean).map(x=>weekdays.findIndex(d=>[d.toLowerCase(),d.slice(0,3).toLowerCase()].includes(x.toLowerCase())));
  const time=importClock(start),finish=importClock(end);
  if(!title||!indices.length||indices.includes(-1)||!time||!finish||finish<=time||extra.length){errors.push('Check line '+(i+1)+'.');continue}
  const key=scheduleTitle({title});
  if(!classes.has(key))classes.set(key,{title,professor,room,meetings:[]});
  const c=classes.get(key);
  if((professor&&c.professor&&professor!==c.professor)||(room&&c.room&&room!==c.room)){errors.push('Professor or classroom differs on line '+(i+1)+'.');continue}
  c.professor||=professor;c.room||=room;
  for(const weekday of new Set(indices)){
   if(c.meetings.some(m=>m.weekday===weekday&&m.time===time&&m.end===finish))continue;
   if(c.meetings.some(m=>m.weekday===weekday&&time<m.end&&m.time<finish)){errors.push('Times overlap on line '+(i+1)+'.');continue}
   c.meetings.push({weekday,time,end:finish});
  }
 }
 return {classes:[...classes.values()],errors};
}
function importClasses(term,source=''){
 open('Import class schedule','<p class="muted">Paste one row per meeting time using pipes or tabs. Repeat the class name for different times. Professor and classroom are optional.</p>'+
  '<p><small>Class | Days | Start | End | Professor | Classroom</small><br><small>Economics | Mon Wed | 9:00 AM | 10:15 AM | Dr. Lee | A-12</small></p>'+
  '<label>Schedule<textarea name="scheduleText" rows="7" required>'+esc(source)+'</textarea></label>',v=>{
   const {classes,errors}=parseSchedule(v.scheduleText);
   if(errors.length||!classes.length)return semesterError(errors.join(' ')||'Paste at least one class.');
   if(classes.some(c=>coursesFor(term).some(x=>!x.scheduleHidden&&scheduleTitle(x)===scheduleTitle(c))))return semesterError('A class in the pasted schedule already exists. Remove that row or edit the existing class.');
   const items=classes.map(c=>{
    const groups=[];
    for(const m of c.meetings){
     let days=groups.find(days=>!Object.hasOwn(days,m.weekday));
     if(!days){days={};groups.push(days)}
     days[m.weekday]={time:m.time,end:m.end,modeOfTime:'Timed'};
    }
    return {...c,groups:groups.map(days=>({date:term.date,schedule:{cadence:'Weekly',anchor:term.date,
     endType:'Semester',semester:term.id,until:term.until,days}}))};
   });
   open('Review '+items.length+' '+(items.length===1?'class':'classes'),'<div class="stack">'+items.map((c,i)=>card(esc(c.title),
    '<p class="muted">'+esc([c.professor,c.room].filter(Boolean).join(' · '))+'</p>'+
    c.groups.map((group,j)=>scheduleEditor('classImport'+i+'Group'+j,group,{term})).join(''))).join('')+'</div>',values=>{
     const added=[];
     for(const [i,c] of items.entries()){
      const meetings=[];
      for(const [j,group] of c.groups.entries()){
       const timing=readSchedule('classImport'+i+'Group'+j,values,group);
       if(!timing)return false;
       if(!withinTerm(term,timing.date))return semesterError('Choose a start date within the semester for '+c.title+'.');
       if(meetings.some(m=>classRulesOverlap(timing,meetingRule(m)))){
        return semesterError('Review overlapping meeting times for '+c.title+'.');
       }
       meetings.push(classMeetingFrom(timing));
      }
      added.push({id:uid(),kind:'Course',category:'College',semester:term.id,title:c.title,professor:c.professor,room:c.room,meetings});
     }
     const next={...db,rows:[...rows(),...added]};
     if(!save(next))return false;
     db=next;
    },button('Edit pasted schedule','classImportBack'),null,'Confirm import');
   dialog.querySelector('[data-act=classImportBack]').onclick=()=>importClasses(term,v.scheduleText);
   return false;
  },'',null,'Review classes');
}

const scheduleFields=new Set(['date','time','end','repeat','until']);
const dayOrder=[1,2,3,4,5,6,0];
const weekdayNumber=d=>dateAt(d).getDay();
const monday=d=>shift(d,-((weekdayNumber(d)+6)%7));
const dateSpan=(a,b)=>Math.round((dateAt(b)-dateAt(a))/86400000);
const repeats=r=>r.schedule?r.schedule.cadence!=='Once':!!(r.repeat&&r.until);
function scheduleEnd(r){
 const s=r.schedule;
 if(!s)return r.repeat&&r.until?r.until:r.date;
 const last=s.cadence==='Once'?shift(monday(s.anchor),6):
  s.endType==='Semester'?(get(s.semester)?.until||s.until):s.endType==='Date'?s.until:'';
 return [last,s.through].filter(Boolean).sort()[0]||'';
}
function occurrenceAt(r,d){
 if(!r.schedule)return occurs(r,d)?{...r,date:d}:null;
 const s=r.schedule, slot=s.days[weekdayNumber(d)], last=scheduleEnd(r);
 if(!r.date||d<r.date||last&&d>last||s.skip?.includes(d))return null;
 if(s.cadence==='Legacy')return occurs({...r,date:s.anchor,until:last},d)?{...r,date:d}:null;
 if(!slot||s.cadence==='Biweekly'&&dateSpan(monday(s.anchor),monday(d))%14!==0)return null;
 return {...r,...slot,date:d};
}
function reconcile(items,d){
 let changed=false;
 for(const r of items){
  if(r.kind!=='Song'||r.status!=='Unreleased'||!r.date||r.date>d)continue;
  const first=r.schedule?nextOccurrence(r,r.date):r.date;
  if(first&&first<=d){r.status='Released';changed=true}
 }
 return changed;
}
function scheduleMatch(a,b,match){
 if(!a.date||!b.date)return false;
 const first=a.date>b.date?a.date:b.date;
 const bounds=[scheduleEnd(a),scheduleEnd(b)].filter(Boolean).sort();
 // Two unbounded rules repeat within a fortnight. Include the dates of any exclusions.
 const last=bounds[0]||shift([first,...(a.schedule?.skip||[]),...(b.schedule?.skip||[])].sort().pop(),14);
 for(let d=first;d<=last;d=shift(d,1)){
  const x=occurrenceAt(a,d),y=occurrenceAt(b,d);
  if(x&&y&&match(x,y))return true;
 }
 return false;
}
function nextOccurrence(r,from){
 if(!from||!r.date)return '';
 if(from<r.date)from=r.date;
 const end=scheduleEnd(r)||shift([from,...(r.schedule?.skip||[])].sort().pop(),14);
 for(let d=from;d<=end;d=shift(d,1))if(occurrenceAt(r,d))return d;
 return '';
}
function derivedSchedule(r,d,term){
 if(r.schedule)return r.schedule;
 const cadence=r.repeat&&r.until?(r.repeat==='Weekly'?'Weekly':'Legacy'):term?'Weekly':'Once';
 const anchor=r.schedule?.anchor||r.date||d;
 return {cadence,anchor,days:{[weekdayNumber(anchor)]:{time:r.time,end:r.end,modeOfTime:r.modeOfTime}},
  endType:r.until?'Date':term?'Semester':'Never',until:r.until||term?.until,semester:term?.id};
}
function scheduleEditor(prefix,r,{single=false,term=null,optional=false}={}){
 const d=r.date||term?.date||selected;
 const s=derivedSchedule(r,d,term);
 const cadenceOptions=[['Once','Selected days this week only'],['Weekly','Repeat every week'],['Biweekly','Repeat every other week']];
 if(s.cadence==='Legacy')cadenceOptions.push(['Legacy','Keep existing '+r.repeat.toLowerCase()+' recurrence']);
 const terms=semesterOptions();
 const endOptions=[['Semester','End of semester'],['Date','Custom end date'],['Never','Never']];
 const dayButtons=dayOrder.map(i=>'<button type="button" class="chip" data-weekday="'+i+'" aria-label="'+weekdays[i]+'" aria-pressed="'+Object.hasOwn(s.days,i)+'">'+weekdays[i].slice(0,3)+'</button>').join('');
 function timeRow(key,title,slot){
  const mode=slot?.modeOfTime||(slot?.time?'Timed':'Untimed');
  return '<div class="event-time" data-slot="'+key+'">'+(title?'<strong>'+title+'</strong>':'')+
   '<div data-timed>'+timeControl(prefix+'Start'+key,'Start time',slot?.time,{schedule:true})+
   timeControl(prefix+'End'+key,'End time',slot?.end,{schedule:true})+'</div>'+
   '<label class="time-setting">Time setting<select name="'+prefix+'Mode'+key+'">'+editorOptions([['Timed','Timed'],['Untimed','Untimed'],['AllDay','All day']],mode)+'</select></label></div>';
 }
 const firstSlot=Object.values(s.days)[0]||{};
 const different=Object.values(s.days).some(slot=>JSON.stringify(slot)!==JSON.stringify(firstSlot));
 const controls=timeRow('Shared','',firstSlot)+(single?'':dayOrder.map(i=>timeRow(i,weekdays[i],s.days[i]||firstSlot)).join(''));
 return '<fieldset class="event-schedule" aria-label="Schedule" data-schedule="'+prefix+'" data-single="'+single+'" '+(r.schedule?'data-custom-days="true" ':'')+(different?'data-custom-times="true"':'')+'>'+
  (single?'':'<div data-weekdays><strong>Days of the week</strong><div class="weekday-buttons">'+dayButtons+'</div></div>')+
  controls+
  (single?'':'<label class="event-toggle"><input type="checkbox" name="'+prefix+'Different" '+(different?'checked':'')+'> Different times for each day</label>')+
  '<label>'+(single?'Occurrence date':'Start date')+'<input type="date" name="'+prefix+'Date" value="'+esc(optional&&!r.date?'':d)+'" '+(optional?'':'required')+'></label>'+
  (single?'':scheduleRadios(prefix+'Cadence','Repeat',cadenceOptions,s.cadence)+
  '<div data-cutoff>'+scheduleRadios(prefix+'EndType','Stop repeating',endOptions,s.endType)+
  '<label data-end-date>End date<input type="date" name="'+prefix+'Until" value="'+esc(s.until||'')+'"></label>'+
  '<div data-end-semester><label>Semester<select data-semester-choice name="'+prefix+'Semester">'+editorOptions(terms,s.semester||preferredSemester()?.id)+'</select></label><p data-semester-end class="muted" role="status"></p>'+
  '<details data-semester-create><summary>Create a semester</summary><label>Semester name<input data-term-name placeholder="First Semester"></label>'+
  '<label>Start date<input type="date" data-term-start></label><label>End date<input type="date" data-term-end></label>'+
  '<button type="button" data-save-inline-semester>Save semester</button><p data-inline-semester-status role="status"></p></details></div></div>')+'</fieldset>';
}
function scheduleRadios(name,heading,options,selected){
 return '<fieldset class="schedule-radio"><legend>'+heading+'</legend>'+options.map(([value,text])=>
  '<label><input type="radio" name="'+name+'" value="'+value+'" '+(value===selected?'checked':'')+'>'+text+'</label>').join('')+'</fieldset>';
}
function editorOptions(options,selected){
 return options.map(([v,title])=>'<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(title)+'</option>').join('');
}
function syncScheduleEditor(box){
 const p=box.dataset.schedule, control=name=>box.querySelector('[name="'+p+name+'"]');
 const checked=name=>box.querySelector('[name="'+p+name+'"]:checked')?.value;
 const single=box.dataset.single==='true', cadence=checked('Cadence')||'Once';
 const different=control('Different')?.checked&&cadence!=='Legacy';
 const cutoff=box.querySelector('[data-cutoff]');
 if(cutoff){
  cutoff.hidden=cadence==='Once'||cadence==='Legacy';
  box.querySelector('[data-end-date]').hidden=checked('EndType')!=='Date';
  const semester=box.querySelector('[data-end-semester]');
  semester.hidden=checked('EndType')!=='Semester';
  const choice=semester.querySelector('select');
  choice.closest('label').hidden=!semesters().length;
  const chosen=get(choice.value);
  semester.querySelector('[data-semester-end]').textContent=chosen?'Repeats through '+format(chosen.until,{month:'long',day:'numeric',year:'numeric'}):'';
  if(!semesters().length&&!semester.hidden&&!cutoff.hidden)semester.querySelector('details').open=true;
  box.querySelector('[data-weekdays]').hidden=cadence==='Legacy';
  control('Different').closest('label').hidden=cadence==='Legacy';
 }
 for(const row of box.querySelectorAll('[data-slot]')){
  const slot=row.dataset.slot;
  row.hidden=slot==='Shared'?different:single||!different||!box.querySelector('[data-weekday="'+slot+'"][aria-pressed="true"]');
  const timed=row.querySelector('[data-timed]');
  const mode=control('Mode'+slot).value;
  for(const input of timed.querySelectorAll('input')){
   input.disabled=row.hidden||mode==='AllDay';
   input.parentElement.querySelector('[data-time-open]').disabled=input.disabled;
  }

 }
}
function saveInlineSemester(box,form){
 const term=storeSemester({title:box.querySelector('[data-term-name]').value,date:box.querySelector('[data-term-start]').value,until:box.querySelector('[data-term-end]').value});
 const message=box.querySelector('[data-inline-semester-status]');
 const status=dialog.querySelector('[data-dialog-status]');
 if(!term){message.textContent=status.textContent;status.textContent='';return}
 status.textContent='';
 for(const editor of form.querySelectorAll('[data-schedule]')){
  const choice=editor.querySelector('[data-semester-choice]');
  if(!choice)continue;
  choice.innerHTML=editorOptions(semesterOptions(),editor===box?term.id:choice.value);
  syncScheduleEditor(editor);
 }
 for(const input of box.querySelectorAll('[data-term-name],[data-term-start],[data-term-end]'))input.value='';
 message.textContent='';
 box.querySelector('[data-semester-create]').open=false;
 box.querySelector('[data-semester-choice]').focus();
}
function readSchedule(prefix,v,prior={},single=false){
 const box=dialog.querySelector('[data-schedule="'+prefix+'"]'), date=v[prefix+'Date'];
 const days=single?[weekdayNumber(date)]:[...box.querySelectorAll('[data-weekday][aria-pressed="true"]')].map(b=>Number(b.dataset.weekday));
 const cadence=single?'Once':v[prefix+'Cadence'];
 if(!date)return {date:'',schedule:null,time:'',end:'',repeat:'',until:''};
 if(!days.length&&cadence!=='Legacy'){semesterError('Select at least one weekday.');return null}
 const slots={};
 for(const i of days.length?days:[weekdayNumber(date)]){
  const k=prefix+(v[prefix+'Different']&&cadence!=='Legacy'?i:'Shared');
  const suffix=k.slice(prefix.length);
  const start=v[prefix+'Start'+suffix]?.trim(), finish=v[prefix+'End'+suffix]?.trim();
  const mode=v[prefix+'Mode'+suffix]==='AllDay'?'AllDay':start||finish||v[prefix+'Mode'+suffix]==='Timed'?'Timed':'Untimed';
  const parse=value=>clockParts(value)?value:importClock(value||'');
  const time=mode==='Timed'?parse(start):'', end=mode==='Timed'?parse(finish):'';
  if(mode==='Timed'&&(!time||finish&&!end||end&&end<=time)){
   semesterError('Enter a start time and, if needed, an end time after it.');return null;
  }
  slots[i]={time,end,modeOfTime:mode};
 }
 const term=get(v[prefix+'Semester']);
 const endType=cadence==='Once'?'Never':v[prefix+'EndType'];
 const until=endType==='Semester'?term?.until:v[prefix+'Until'];
 if(cadence!=='Legacy'&&endType!=='Never'&&(!until||until<date||endType==='Semester'&&term?.kind!=='Semester')){
  semesterError('Choose a recurrence end on or after the start date.');return null;
 }
 const previous=prior.schedule;
 const schedule={cadence,days:slots,anchor:previous?.anchor&&previous.cadence===cadence&&prior.date===date?previous.anchor:date,
  endType,until:until||'',semester:term?.id||'',...(previous?.skip?{skip:previous.skip}:{}),...(previous?.through?{through:previous.through}:{})};
 if(cadence==='Legacy'){
  schedule.anchor=previous?.anchor||date;
  schedule.endType='Date';schedule.until=prior.until||previous?.until;
 }
 const first=slots[weekdayNumber(date)]||Object.values(slots)[0];
 const result={...first,date,schedule,repeat:cadence==='Legacy'?prior.repeat:'',until:cadence==='Legacy'?schedule.until:''};
 const last=scheduleEnd(result);
 if(cadence!=='Legacy'&&!Array.from({length:14},(_,i)=>shift(date,i)).some(d=>(!last||d<=last)&&slots[weekdayNumber(d)]&&
   (cadence!=='Biweekly'||dateSpan(monday(schedule.anchor),monday(d))%14===0))){
  semesterError('Select a day on or after the start date within the schedule.');return null;
 }
 return result;
}
const historyFields=['done','sessions','recoveryChecks'];
function historyRange(r,predicate){
 return Object.fromEntries(historyFields.filter(k=>r[k]).map(k=>[k,Object.fromEntries(Object.entries(r[k]).filter(([d])=>predicate(d)))]));
}
function futureRule(r,d){
 const s=r.schedule||derivedSchedule(r,r.date);
 return {...s,skip:s.skip?.filter(at=>at>=d)};
}
function remainingSeries(r,d,scope){
 const schedule=r.schedule||derivedSchedule(r,r.date);
 if(scope==='one')return {...r,...historyRange(r,at=>at!==d),schedule:{...schedule,skip:[...new Set([...(schedule.skip||[]),d])]}};
 if(scope==='future'&&r.date<d)return {...r,...historyRange(r,at=>at<d),schedule:{...schedule,through:shift(d,-1)}};
 return null;
}
const scopeOptions=[['one','This occurrence only'],['future','This and future occurrences'],['all','All occurrences']];
function scopeDialog(title,d,callback,action='Continue',footer=''){
 open(title,'<p>'+esc(format(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'}))+'</p>'+
  '<fieldset class="scope-options"><legend>Apply to</legend>'+scopeOptions.map(([id,label],i)=>
  '<label><input type="radio" name="scope" value="'+id+'" '+(i===0?'checked':'')+'>'+label+'</label>').join('')+'</fieldset>',
  v=>callback(v.scope),footer,null,action);
}

function importedDays(value){
 return [...new Set(value.split(/[\s,/]+/).filter(Boolean).map(x=>
  weekdays.findIndex(w=>[w.toLowerCase(),w.slice(0,3).toLowerCase()].includes(x.toLowerCase()))))];
}
function validDate(value){
 return /^\d{4}-\d{2}-\d{2}$/.test(value)&&day(dateAt(value))===value;
}
function importEvents(source='',context=''){
 const fallback=scheduleTypes.findIndex(([,kind])=>kind===context);
 const types=scheduleTypes.map(([group,,label],i)=>[String(i),group+' · '+label]);
 open('Import events','<p>Paste one event per line. Use pipes or tabs. Title is required. You can fill in or change the other fields during review.</p>'+
  '<p class="muted">Title | Type | Start date | Weekdays | Start time | End time<br>Team practice | Practice | 2027-01-11 | Mon Wed | 3:30 PM | 5:00 PM</p>'+
  '<label>Events<textarea name="eventText" rows="7" required>'+esc(source)+'</textarea></label>',v=>{
   const items=[];
   for(const [i,line] of v.eventText.split(/\r?\n/).entries()){
    if(!line.trim())continue;
    const [title='',label='',date='',days='',start='',end='',...rest]=line.split(/[|\t]/).map(x=>x.trim());
    if(/^title$/i.test(title)&&/^type$/i.test(label))continue;
    const index=label?scheduleTypes.findIndex(([group,kind,name])=>[name,kind,group+' · '+name].some(x=>x.toLowerCase()===label.toLowerCase())):
     fallback>=0?fallback:context==='college'?scheduleTypes.findIndex(([,k])=>k==='Class'):0;
    const time=importClock(start),finish=importClock(end),selectedDate=date||selected;
    const weekdays=days?importedDays(days):[weekdayNumber(selectedDate)];
    if(!title||index===-1||date&&!validDate(date)||weekdays.includes(-1)||start&&!time||end&&(!finish||!time||finish<=time)||rest.length){
     return semesterError('Check the type, date, weekdays or AM/PM times on line '+(i+1)+'.');
    }
    const modeOfTime=time?'Timed':'Untimed';
    items.push({title,index,date:selectedDate,schedule:{cadence:'Once',anchor:selectedDate,endType:'Never',
     days:Object.fromEntries(weekdays.map(d=>[d,{time,end:finish,modeOfTime}]))}});
   }
   if(!items.length)return semesterError('Paste at least one event.');
   reviewEvents(items,types,v.eventText,context);
   return false;
  },'',null,'Review events');
}
function reviewEvents(items,types,source,context){
 open('Review '+items.length+(items.length===1?' event':' events'),'<div class="stack">'+items.map((r,i)=>{
  const p='import'+i;
  return '<section class="card import-entry"><h3>'+esc(r.title)+'</h3><label>Title<input name="'+p+'Title" value="'+esc(r.title)+'" required></label>'+
   '<label>Event type<select name="'+p+'Type">'+editorOptions(types,String(r.index))+'</select></label>'+scheduleEditor(p,r)+'</section>';
 }).join('')+'</div>',v=>{
  const added=[],skipped=[];
  for(const [i,r] of items.entries()){
   const p='import'+i,title=v[p+'Title'].trim();
   if(!title)return semesterError('Enter a title for event '+(i+1)+'.');
   const timing=readSchedule(p,v,r);
   if(!timing)return false;
   const [category,kind,,type]=scheduleTypes[Number(v[p+'Type'])];
   const event={id:uid(),kind,category,title,type,priority:'Normal',eligible:['Task','Assignment','Workout','Lift'].includes(kind),
    mode:'Solo',...(kind==='Song'?{status:'Unreleased'}:{}),explicitScheduleType:true,...timing};
   if(duplicateSchedule(event,[...rows(),...added]))skipped.push(title);
   else added.push(event);
  }
  if(!added.length)return semesterError('These events are already on your schedule. No entries were added.');
  const next={...db,rows:[...rows(),...added]};
  reconcile(added,today);
  if(!save(next))return false;
  db=next;
  toast(added.length+' imported'+(skipped.length?' · '+skipped.length+' duplicate'+(skipped.length===1?'':'s')+' skipped':''));
 },button('Edit pasted events','importBack'),null,'Confirm import');
 dialog.querySelector('[data-act=importBack]').onclick=()=>importEvents(source,context);
}
function meetingRule(m){
 return {date:m.from,time:m.time,end:m.end,modeOfTime:m.modeOfTime,repeat:m.schedule?m.repeat:'Weekly',
  until:m.until,schedule:m.schedule||{cadence:'Weekly',anchor:m.from,days:{[m.weekday]:{time:m.time,end:m.end}},endType:m.until?'Date':'Never',until:m.until}};
}
function classMeetingFrom(timing,m={},exceptions={}){
 return {...m,...timing,id:m.id||uid(),from:timing.date,schedule:timing.schedule,exceptions};
}
function addMeetingPattern(c){
 const term=get(c.semester), date=today>term.date?today:term.date;
 open('Add meeting pattern','<p class="muted">Meetings stay within '+esc(term.title)+'.</p>'+
  scheduleEditor('newMeeting',{date},{term}),v=>{
   const timing=readSchedule('newMeeting',v);
   if(!timing)return false;
   if(!withinTerm(term,timing.date))return semesterError('Choose a start date within this semester.');
   if(c.meetings.some(m=>classRulesOverlap(timing,meetingRule(m))))return semesterError('This course already has a meeting at that time.');
   return saveClassMeetings(c,[...c.meetings,classMeetingFrom(timing)]);
  });
}
function classRulesOverlap(a,b){
 return scheduleMatch(a,b,(x,y)=>(x.time||'')===(y.time||'')&&(x.end||'')===(y.end||'')||overlaps(x,y));
}
function classDetails(c){
 open('Edit Class','<div class="fields">'+field('title',c.title,null,'required')+field('professor',c.professor)+field('room',c.room)+'</div>',v=>{
  const title=v.title.trim();
  if(!title||coursesFor(get(c.semester)).some(x=>x.id!==c.id&&!x.scheduleHidden&&scheduleTitle(x)===scheduleTitle({title})))return semesterError('Enter a class name that is unique in this semester.');
  const next={...db,rows:rows().map(x=>x.id===c.id?{...c,...v,title}:x)};
  if(!save(next))return false;
  db=next;
 },button('+ Add meeting pattern','classPatternAdd',c.id));
}
function classScheduleForm(term){
 open('Add Class','<p class="muted">'+esc(term.title)+' · Meetings stay within this semester.</p><div class="fields">'+field('title','',null,'required')+
  field('professor','')+field('room','')+'</div>'+
  scheduleEditor('classSchedule',{date:term.date},{term}),v=>{
   const timing=readSchedule('classSchedule',v);
   if(!timing)return false;
   if(!withinTerm(term,timing.date))return semesterError('Choose a start date within this semester.');
   const title=v.title.trim();
   if(!title||coursesFor(term).some(x=>!x.scheduleHidden&&scheduleTitle(x)===scheduleTitle({title})))return semesterError('Enter a class name that is unique in this semester.');
   const savedClass={id:uid(),kind:'Course',category:'College',semester:term.id,title,professor:v.professor.trim(),room:v.room.trim(),
    meetings:[classMeetingFrom(timing)]};
   const next={...db,rows:[...rows(),savedClass]};
   if(!save(next))return false;
   db=next;
   if(v.addAnother){render();classScheduleForm(term);return false}
  },'<button type="submit" name="addAnother" value="1">Save &amp; Add Another Class</button>');
}
function saveClassMeetings(c,meetings){
 const next={...db,rows:rows().map(r=>r.id===c.id?{...r,meetings}:r)};
 if(!save(next))return false;
 db=next;
 return true;
}
function meetingsInScope(c,m,original,scope,updated){
 const others=c.meetings.filter(x=>x.id!==m.id), rule=meetingRule(m);
 const except=m.exceptions||{};
 if(scope==='one'){
  return [...others,{...m,exceptions:{...except,[original]:updated||{deleted:true}}}];
 }
 const keep=remainingSeries(rule,original,scope);
 if(keep){
  const earlier=Object.fromEntries(Object.entries(except).filter(([d])=>d<original));
  others.push(classMeetingFrom(keep,m,earlier));
 }
 if(updated){
  const exceptions=scope==='all'?except:Object.fromEntries(Object.entries(except).filter(([d])=>d>=original));
  others.push(classMeetingFrom(updated,{...m,id:keep?uid():m.id},exceptions));
 }
 return others;
}
function classOccurrenceEdit(occurrence,c,m,scope){
 const term=get(c.semester), original=occurrence.originalDate, d=occurrence.date, token=occurrence.id+'|'+d;
 const rule=meetingRule(m);
 const one=scope==='one';
 const initial=one?{...occurrence,schedule:null}:scope==='future'?{...rule,date:original,schedule:futureRule(rule,original)}:rule;
 open(one?'Edit this class meeting':'Edit class meetings','<div class="fields">'+field('room',one?occurrence.room:m.room)+
  (one?field('canceled',m.exceptions?.[original]?.canceled):'')+'</div>'+scheduleEditor('classEdit',initial,{single:one,term}),v=>{
   const timing=readSchedule('classEdit',v,initial,one);
   if(!timing)return false;
   if(!withinTerm(term,timing.date))return semesterError('Choose a date within this semester.');
   if(scope==='future'&&timing.date<original)return semesterError('Choose a start date on or after this occurrence.');
   const conflict=(a,b)=>scheduleKey(a)===scheduleKey(b)||overlaps(a,b);
   const update=one?{date:timing.date,time:timing.time,end:timing.end,modeOfTime:timing.modeOfTime,
    room:v.room,canceled:!!v.canceled}:{...timing,room:v.room};
   if(one&&!update.canceled&&semesterClasses(update.date).some(r=>r.id!==occurrence.id&&r.course===c.id&&
     conflict({...occurrence,...update},r)))return semesterError('This course already meets at that time.');
   if(!one&&c.meetings.some(other=>other.id!==m.id&&classRulesOverlap(timing,meetingRule(other))))return semesterError('This course already has a meeting at that time.');
   const next=meetingsInScope(c,m,original,scope,update);
   if(!saveClassMeetings(c,next))return false;
   selected=cursor=timing.date;
  },button('Delete','deleteClassOccurrence',token)+
  (one&&m.exceptions?.[original]&&!m.exceptions[original].deleted?button('Restore regular meeting','classReset',token):''));
}
function classOccurrenceAction(token,d,remove=false){
 const occurrence=semesterClasses(d).find(r=>r.id===token);
 if(!occurrence)return;
 const c=get(occurrence.course), m=c.meetings.find(x=>x.id===occurrence.meeting);
 const apply=scope=>{
  if(remove)return saveClassMeetings(c,meetingsInScope(c,m,occurrence.originalDate,scope));
  classOccurrenceEdit(occurrence,c,m,scope);return false;
 };
 if(repeats(meetingRule(m)))scopeDialog(remove?'Delete class meeting':'Edit class meeting',d,apply,remove?'Delete':'Continue',remove?'':button('Delete…','deleteClassOccurrence',token+'|'+d));
 else if(remove){if(apply('one')){dialog.close();render()}}
 else apply('one');
}

const classified=classifyLegacySchedule(rows());
if(reconcile(rows().filter(r=>!r.canceled),today)||classified)save();
render();
setInterval(()=>{const date=day();if(date!==today){if(selected===today)selected=cursor=date;today=date;reconcile(rows().filter(r=>!r.canceled),today);save();if(!dialog.open&&!document.querySelector('#quickNote textarea')?.value)render()}},30000);
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});
