/* Lumi (微光) student learning tracker. No real accounts or remote database; all records are fictional. */
(() => {
  'use strict';
  const C=StudyCore, KEY='studylog-demo-v1', IMPORT_BACKUP_KEY='studylog-import-backup-v1';
  let data, storageOK=true;
  try { data=JSON.parse(localStorage.getItem(KEY))||C.seed(); if(data.version!==1)throw Error('version'); }
  catch { data=C.seed(); }
  data.imports??=[];
  data.classes.forEach((c,i)=>c.code??=`C${c.year||2027}-${String(i+1).padStart(3,'0')}`);
  data.activities.forEach((a,i)=>a.recordCode??=`REC-${String(i+1).padStart(4,'0')}`);
  data.goals.forEach((g,i)=>g.goalCode??=`GOAL-${String(i+1).padStart(3,'0')}`);
  C.normalizeLevels(data);
  if(!data.settings.passV){if(data.settings.pass===50)data.settings.pass=40;data.settings.passV=1;} // 2026-12 老师定及格线 40%，只改一次
  const state={month:'',focusStudentId:'',page:'overview',year:2027,classId:'c1',studentId:'s1',activityId:'',kind:'homework',lang:'zh',tab:'progress',filter:'all',examFilter:'all',search:'',importPlan:null,importFile:''};
  const VIEW_KEY='studylog-view-v1';
  let undoAction=null,restoredView=false;
  try{
    const view=JSON.parse(localStorage.getItem(VIEW_KEY)||'null');
    if(view&&['overview','records','imports','students','student','classes','groups','goals','settings','trash'].includes(view.page)){
      for(const key of ['classId','studentId','activityId','focusStudentId','level'])if(typeof view[key]==='string')state[key]=view[key];
      state.page=view.page;state.year=Number.isInteger(view.year)?view.year:2027;
      state.kind=view.kind==='exam'?'exam':'homework';state.lang=view.lang==='en'?'en':'zh';
      state.month=/^(0[1-9]|1[0-2])$/.test(view.month)?view.month:'';
      state.scrollY=Number.isFinite(view.scrollY)?Math.max(0,view.scrollY):0;restoredView=true;
    }
  }catch{}
  const app=document.querySelector('#app'),modal=document.querySelector('#modal');
  const t=(zh,en)=>state.lang==='zh'?zh:en;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const label=o=>!o?'—':state.lang==='en'?(o.en||o.name||o.title):(o.name||o.title);
  const num=n=>n===null||n===undefined?'—':Math.round(n);
  const percent=n=>n===null||n===undefined?'—':`${Math.round(n)}%`;
  const statuses={submitted:['已交','Submitted'],missing:['未交','Missing'],late:['迟交','Late'],makeup:['补交','Made up'],incomplete:['没完成','Incomplete'],unrecorded:['未记录','Not recorded'],absent:['缺席','Absent'],recorded:['已记录','Recorded']};
  const statusText=s=>t(...(statuses[s]||statuses.unrecorded));
  const goalText=s=>s==='achieved'?t('已达成','Achieved'):s==='paused'?t('暂停','Paused'):t('进行中','In progress');
  const typeName=k=>({homework:t('功课','Homework'),tuition:t('补习考试','Tuition exam'),school:t('学校考试','School exam'),quiz:t('小考','Quiz')})[k]||k;
  const icons={
    book:'<path d="M3 5c4-2 7-1 9 1 2-2 5-3 9-1v14c-4-2-7-1-9 1-2-2-5-3-9-1z"/><path d="M12 6v14"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    check:'<rect x="4" y="4" width="16" height="17" rx="3"/><path d="M9 3h6M8 12l3 3 5-6"/>',
    play:'<rect x="2" y="6" width="20" height="12" rx="6"/><path d="M7 10v4M5 12h4"/><circle cx="16" cy="11" r=".8"/><circle cx="18" cy="13" r=".8"/>',
    users:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6M18 15a5 5 0 0 1 3 5"/>',
    chart:'<path d="M4 3v17h17M8 15l4-5 4 2 5-7"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    settings:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="currentColor"/><circle cx="15" cy="17" r="3" fill="currentColor"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
    down:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    leaf:'<path d="M19 3C6 3 2 10 6 16c5 6 14 1 13-13ZM5 21l10-12"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 10v7M12 6v1"/>',
    back:'<path d="M19 12H5m5-5-5 5 5 5"/>',
    edit:'<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14z"/>',
    restore:'<path d="M3 10a9 9 0 1 1 1 8M3 3v7h7"/>'
    ,upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 15v6h16v-6"/>'
    ,group:'<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20v-1a5 5 0 0 1 10 0v1M12 20v-1a5 5 0 0 1 10 0v1"/>'
    ,moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>'
    ,sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'
  };
  const icon=n=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]||icons.book}</svg>`;
  const button=(text,action,classes='',attrs='',ico='')=>`<button class="btn ${classes}" data-action="${action}" ${attrs}>${ico?icon(ico):''}${text}</button>`;
  const badge=(text,color='')=>`<span class="badge ${color}">${esc(text)}</span>`;
  const avatar=(s,i=0)=>`<span class="avatar tint${i%4}">${esc(state.lang==='en'?(s.en||s.name).slice(0,1):s.name.slice(-2))}</span>`;
  const cls=()=>data.classes.find(c=>c.id===state.classId&&!c.archived);
  const classes=()=>data.classes.filter(c=>!c.archived&&c.year===state.year);
  const roster=()=>data.students.filter(s=>!s.archived&&cls()?.students.includes(s.id));
  const student=id=>data.students.find(s=>s.id===id);
  const acts=(kind)=>data.activities.filter(a=>!a.archived&&a.classId===state.classId&&a.date.startsWith(String(state.year))&&(!kind||a.kind===kind)).sort((a,b)=>a.date.localeCompare(b.date));
  const latest=()=>acts().filter(a=>a.kind!=='homework'&&a.kind!=='quiz').at(-1);
  const stat=sid=>C.homeworkStats(data,state.classId,state.year,sid,state.month||undefined,C.periodEnd(state.year,state.month));
  const empty=(msg,act='')=>`<div class="empty">${icon('leaf')}<p>${msg}</p>${act}</div>`;
  function saveView(){
    try{localStorage.setItem(VIEW_KEY,JSON.stringify({page:state.page,year:state.year,level:state.level,classId:state.classId,studentId:state.studentId,activityId:state.activityId,kind:state.kind,lang:state.lang,month:state.month,focusStudentId:state.focusStudentId,scrollY:window.scrollY||0}));}catch{}
  }
  const saveText=()=>window.StudyCloud?StudyCloud.label(state.lang):storageOK?t('已保存 · 此浏览器','Saved · this browser'):t('保存失败','Not saved');
  function savedIndicator(){
    const message=document.querySelector('#save-message');if(message){message.textContent=saveText();if(message.parentElement)message.parentElement.dataset.state=window.StudyCloud?.state||'';}
    const undo=document.querySelector('#undo-last');if(undo)undo.hidden=!undoAction;
  }
  function applyResults(a,patches,key=''){
    const copy={...data,activities:[{...a,results:structuredClone(a.results)}],history:[]};
    patches.forEach(p=>C.updateResult(copy,a.id,p.sid,p.patch));
    const updated=copy.activities.find(x=>x.id===a.id);
    const changed=patches.filter(p=>JSON.stringify(a.results[p.sid])!==JSON.stringify(updated.results[p.sid]));
    if(!changed.length)return;
    const before=Object.fromEntries(changed.map(p=>[p.sid,structuredClone(a.results[p.sid]||{status:'unrecorded',score:null,note:''})]));
    if(!(key&&undoAction?.key===key&&undoAction.activityId===a.id))undoAction={activityId:a.id,before,key};
    changed.forEach(p=>{a.results[p.sid]=updated.results[p.sid];});data.history.unshift(...copy.history);persist();
  }
  function undoLast(){
    const action=undoAction;if(!action)return;
    if(action.kind==='snapshot'){data=JSON.parse(action.json);undoAction=null;persist();render();toast(t('已撤销','Undone'));return;}
    if(action.kind==='points'){C.removePoints(data,action.classId,action.groupId,action.entryId);undoAction=null;persist();render();toast(t('已撤销','Undone'));return;}
    const a=data.activities.find(a=>a.id===action.activityId&&!a.archived);if(!a){undoAction=null;savedIndicator();return;}
    if(action.metadata)C.editActivity(data,a.id,action.metadata);
    else for(const [sid,before] of Object.entries(action.before)){C.updateResult(data,a.id,sid,before);a.results[sid]=structuredClone(before);}
    undoAction=null;persist();render();toast(t('已撤销','Undone'));
  }
  function persist() {
    const json=JSON.stringify(data);
    try{localStorage.setItem(KEY,json);storageOK=true;}catch{storageOK=false;if(!window.StudyCloud)toast(t('浏览器存储失败，请导出 JSON 备份。','Storage failed. Export a JSON backup.'));}
    window.StudyCloud?.changed(json);publishRoster();
    saveView();savedIndicator();
  }
  function toast(msg){const el=document.querySelector('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),3300);}
  function go(page){state.page=page;state.search='';state.filter='all';state.focusStudentId='';render();window.scrollTo({top:0,behavior:'instant'});}
  function selectClass(id){state.classId=id;state.activityId='';state.search='';state.filter='all';state.focusStudentId='';const first=roster()[0];if(first&&!cls().students.includes(state.studentId))state.studentId=first.id;render();}
  function normalize(){
    if(!classes().some(c=>c.id===state.classId))state.classId=classes()[0]?.id||'';
    if(state.page==='student'&&(!cls()||!cls().students.includes(state.studentId)||student(state.studentId)?.archived)) {
      if(roster().length)state.studentId=roster()[0].id;else state.page='students';
    }
  }
  function nav(page,name,en,ico){return `<a href="#${page}" class="nav-item ${state.page===page?'active':''}" data-page="${page}">${icon(ico)}<span>${t(name,en)}</span>${page==='classes'?`<span class="nav-count">${classes().length}</span>`:page==='marking'?`<span class="nav-count" id="marking-count" ${hwToRead()?'':'hidden'}>${hwToRead()}</span>`:''}</a>`;}
  function shell(){
    const names={groups:t('分组','Groups'),overview:t('学习概览','Overview'),records:t('快速录入','Quick entry'),marking:t('批改功课','Marking'),imports:t('Excel 导入','Excel import'),students:t('学生档案','Students'),classes:t('我的班级','Classes'),goals:t('学习目标','Goals'),settings:t('设置','Settings'),games:t('课堂游戏','Class games'),report:t('班级报告','Class report'),trash:t('回收站','Recycle bin')};
    const years=[...new Set([2026,2027,2028,2029,state.year,...data.classes.map(c=>c.year)])].sort();
    return `<div class="mobile-overlay" data-action="menu"></div><aside class="sidebar">
      <a class="brand row" href="#overview" data-page="overview"><span class="brand-mark starloop-brand"><img src="./assets/studylog-starloop-3d.png" width="62" height="62" alt=""></span><div><strong>微光</strong><small>Lumi</small></div></a>
      <nav>${nav('overview','班级工作台','Workspace','grid')}${nav('records','功课与成绩','Records','check')}${nav('marking','批改功课','Marking','edit')}${nav('students','学生','Students','users')}${nav('report','班级报告','Class report','chart')}${nav('classes','班级','Classes','book')}${nav('games','课堂游戏','Class games','play')}
      <details class="more-nav" ${['imports','goals','settings','trash'].includes(state.page)?'open':''}><summary>${t('更多','More')}</summary>${nav('imports','批量导入','Import','upload')}${nav('goals','目标','Goals','target')}${nav('settings','设置','Settings','settings')}${nav('trash','回收站','Recycle bin','trash')}</details></nav>
      <div class="sidebar-bottom"><p class="help" style="margin-bottom:16px">${window.StudyCloud?t('资料同步到云端','Synced to the cloud'):t('资料保存在此浏览器','Saved in this browser')}</p>
      <div class="profile row"><span class="avatar">J</span><div><h3>${t('我的工作台','My workspace')}</h3><p class="tiny muted">${t('老师 / 管理员','Teacher / Admin')}</p></div></div></div>
      </aside><main class="main"><header class="topbar"><button class="icon-btn mobile-menu" data-action="menu" aria-label="${t('打开菜单','Open menu')}">${icon('menu')}</button><div class="breadcrumb">Workspace <span>/　${names[state.page]||names.students}</span></div>
      <div class="top-actions"><span class="saved" data-state="${window.StudyCloud?.state||''}"><i class="dot"></i><span id="save-message">${saveText()}</span></span><button id="undo-last" class="btn sm" data-action="undo-last" ${undoAction?'':'hidden'}>${t('撤销','Undo')}</button><select id="year-select" aria-label="${t('年份','Year')}">${years.map(y=>`<option ${y===state.year?'selected':''}>${y}</option>`).join('')}</select>${window.LumiTheme?`<button class="icon-btn theme-toggle" data-action="theme" aria-label="${LumiTheme.theme==='dark'?t('切换到浅色','Switch to light'):t('切换到深色','Switch to dark')}" title="${LumiTheme.theme==='dark'?t('浅色','Light'):t('深色','Dark')}">${icon(LumiTheme.theme==='dark'?'sun':'moon')}</button>`:''}<button class="language" data-action="language">${state.lang==='zh'?'EN / 中':'中 / EN'}</button><span class="avatar" style="width:30px;height:30px;font-size:11px">J</span></div></header>
      <div class="content" id="content"></div></main>`;
  }
  function heading(title,sub,actions=''){return `<div class="page-heading"><div><h1>${title}</h1><p>${sub}</p></div><div class="row">${actions}</div></div>`;}
  /* ---------- Tuition classes: level tabs (F1…F5) then the subjects at that level ---------- */
  const levelList=()=>[...new Set(classes().map(c=>c.grade||''))].sort(C.levelOrder);
  /* "今天" tab: classes taught today, in time order; everywhere else today's classes come first. */
  const startMin=c=>{const m=/^(\d\d):(\d\d)$/.exec(c.time||'');return m?Number(m[1])*60+Number(m[2]):24*60;};
  const isToday=c=>(c.days||[]).includes(new Date().getDay());
  const todayClasses=()=>classes().filter(isToday).sort((a,b)=>startMin(a)-startMin(b));
  const todayFirst=list=>[...list.filter(isToday).sort((a,b)=>startMin(a)-startMin(b)),...list.filter(c=>!isToday(c))];
  function activeLevel(){const levels=levelList();if(state.level==='today'&&todayClasses().length)return 'today';if(state.level==='all')return 'all';if(state.level&&levels.includes(state.level))return state.level;return cls()?.grade??'all';}
  const shortName=c=>c.name===`${c.grade} ${c.subject}`&&state.lang==='zh'?c.subject:label(c);
  const weekdayName=d=>state.lang==='zh'?`周${'日一二三四五六'[d]}`:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d];
  const scheduleText=c=>[(c.days||[]).map(weekdayName).join(state.lang==='zh'?'、':', '),c.time||''].filter(Boolean).join(' · ');
  function classStrip(){
    const levels=levelList(),today=todayClasses(),lv=activeLevel();
    const shown=lv==='today'?today:todayFirst(classes().filter(c=>lv==='all'||(c.grade||'')===lv));
    const tabList=[...(today.length?[['today',t('今天','Today')]]:[]),['all',t('全部','All')],...levels.map(l=>[l,l||t('其他','Other')])];
    const tabs=levels.length>1||today.length?`<div class="tab-group level-tabs">${tabList.map(([v,l])=>`<button type="button" class="${v===lv?'active':''}" data-action="level" data-level="${esc(v)}" aria-pressed="${v===lv}">${esc(l)}</button>`).join('')}</div>`:'';
    const pillName=c=>lv==='today'||lv==='all'?label(c):shortName(c);
    return `${tabs}<div class="class-strip">${shown.map(c=>`<button class="class-pill ${c.id===state.classId?'active':''}" data-action="class" data-id="${c.id}">${icon('book')}${esc(pillName(c))}${lv==='today'&&c.time?`<span class="pill-time">${esc(c.time)}</span>`:''}<span class="pill-number">${t(`${c.students.filter(id=>!student(id)?.archived).length} 人`,`${c.students.filter(id=>!student(id)?.archived).length}`)}</span></button>`).join('')}${button(t('新增班级','New class'),'add-class','sm','','plus')}</div>`;
  }
  function chooseLevel(v){
    state.level=v;
    if(v==='today'){const now=C.classForNow(classes());if(now&&now.id!==state.classId){selectClass(now.id);return;}}
    else if(v!=='all'&&cls()?.grade!==v){const first=todayFirst(classes().filter(c=>(c.grade||'')===v))[0];if(first){selectClass(first.id);return;}}
    render();
  }
  /* On opening the app, jump to the class being taught now. A manual switch afterwards sticks until the next class's time slot. */
  function openTodaysClass(){
    const pick=C.classForNow(data.classes.filter(c=>!c.archived));if(!pick)return;
    const key=`${new Date().toDateString()}|${pick.id}`;
    let last='';try{last=localStorage.getItem('lumi-autopick')||'';}catch{}
    if(last===key)return;
    try{localStorage.setItem('lumi-autopick',key);}catch{}
    if(state.classId!==pick.id){state.activityId='';state.focusStudentId='';state.search='';state.filter='all';if(!['overview','records','groups'].includes(state.page))state.page='overview';}
    state.classId=pick.id;state.year=pick.year;state.level='today';
  }
  /* Class start time: hour, minute (00/15/30/45) and AM/PM, stored as "HH:MM". An older odd minute stays selectable. */
  function timePicker(value){
    const m=/^(\d\d):(\d\d)$/.exec(value),h24=m?Number(m[1]):null,min=m?m[2]:'00',pm=h24===null||h24>=12,h12=h24===null?'':String(h24%12||12);
    const mins=['00','15','30','45'].concat(['00','15','30','45'].includes(min)?[]:[min]).sort();
    const opt=(v,text,on)=>`<option value="${v}" ${on?'selected':''}>${text}</option>`;
    return `<span class="time-pick"><select name="timeH" aria-label="${t('时','Hour')}">${opt('','—',!h12)}${Array.from({length:12},(_,i)=>String(i+1)).map(h=>opt(h,h,h===h12)).join('')}</select><b>:</b><select name="timeM" aria-label="${t('分','Minute')}">${mins.map(x=>opt(x,x,x===min)).join('')}</select><select name="timeP" aria-label="${t('上午／下午','AM/PM')}">${opt('AM',t('上午','AM'),!pm)}${opt('PM',t('下午','PM'),pm)}</select></span>`;
  }
  function readTime(f){
    const h=Number(f.get('timeH'));if(!h)return '';
    const h24=h%12+(f.get('timeP')==='PM'?12:0);
    return `${String(h24).padStart(2,'0')}:${f.get('timeM')||'00'}`;
  }
  function classForm(id){
    const c=id?data.classes.find(x=>x.id===id):null,lv=activeLevel();
    const levelHints=[...new Set(['F1','F2','F3','F4','F5','Std 1','Std 2','Std 3','Std 4','Std 5','Std 6',...data.classes.map(x=>x.grade).filter(Boolean)])];
    const subjectHints=[...new Set([...data.classes.map(x=>x.subject).filter(Boolean),'数学','科学','英文','华文','国文','历史','附加数学','物理','化学','生物','会计','经济'])];
    const auto=c?`${c.grade} ${c.subject}`:'';
    showModal(c?t('编辑班级','Edit class'):t('新增班级','New class'),`
      <label class="form-field">${t('年级','Level')}<input name="grade" list="level-hints" required maxlength="30" placeholder="F3" value="${esc(c?.grade??(lv!=='all'?lv:''))}"><datalist id="level-hints">${levelHints.map(v=>`<option value="${esc(v)}">`).join('')}</datalist></label>
      <label class="form-field">${t('科目','Subject')}<input name="subject" list="subject-hints" required maxlength="40" placeholder="${t('数学','Mathematics')}" value="${esc(c?.subject||'')}"><datalist id="subject-hints">${subjectHints.map(v=>`<option value="${esc(v)}">`).join('')}</datalist></label>
      <label class="form-field full">${t('名称（可不填）','Name (optional)')}<input name="name" maxlength="60" placeholder="${t('不填就叫「年级 科目」，例如 F3 数学','Leave blank to use "Level Subject", e.g. F3 Maths')}" value="${esc(c&&c.name!==auto?c.name:'')}"><small>${t('同一科开两班时才需要，例如「F3 数学（星期六）」。','Only needed for two classes of the same subject, e.g. "F3 Maths (Sat)".')}</small></label>
      <div class="form-field full">${t('上课日（可多选）','Class days (pick any)')}<div class="day-chips">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" name="days" value="${d}" ${(c?.days||[]).includes(d)?'checked':''}><span>${state.lang==='zh'?'一二三四五六日'[(d+6)%7]:weekdayName(d)}</span></label>`).join('')}</div></div>
      <label class="form-field">${t('上课时间（可不填）','Start time (optional)')}${timePicker(c?.time||'')}<small>${t('同一天教几班时，用来判断现在该打开哪一班。','Used to pick the right class when you teach several in one day.')}</small></label>
      <label class="form-field">${t('年份','Year')}<input name="year" type="number" min="2000" max="2100" required value="${c?.year??state.year}"></label>`,f=>{
      const saved=C.saveClass(data,{id:c?.id,grade:f.get('grade'),subject:f.get('subject'),name:f.get('name'),year:f.get('year'),days:f.getAll('days'),time:readTime(f)});
      state.year=saved.year;state.level=saved.grade;
      if(!c){state.classId=saved.id;state.page='overview';}
    });
  }
  function periodPicker(){return `<select id="period-month" aria-label="${t('功课统计月份','Homework statistics month')}"><option value="">${t('功课统计：全年','Homework: full year')}</option>${Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(m=>`<option value="${m}" ${state.month===m?'selected':''}>${t('功课统计：','Homework: ')}${m}${t(' 月','')}</option>`).join('')}</select>`;}
  function footer(){return `<footer class="footer"><span>微光 Lumi</span><span>${state.year} · ${state.month||t('全年','Full year')}</span></footer>`;}
  function metric(title,value,unit,foot,ico,color=''){return `<div class="metric"><div class="row between"><span class="metric-label">${title}</span><span class="metric-icon ${color}">${icon(ico)}</span></div><div class="metric-num">${value}<span>${unit}</span></div><p class="metric-foot">${foot}</p></div>`;}
  function chartLine(series,labels,id='trend',target=null) {
    const w=590,h=200,left=35,right=15,top=15,bottom=32,n=labels.length;
    if(!n)return empty(t('尚无考试记录','No exam records yet'));
    const x=i=>left+(n===1?(w-left-right)/2:i*(w-left-right)/(n-1)), y=v=>top+(100-v)*(h-top-bottom)/100;
    return `<svg id="${id}" class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t('考试百分比趋势图','Exam percentage trend')}">
      ${[0,25,50,75,100].map(v=>`<line x1="${left}" y1="${y(v)}" x2="${w-right}" y2="${y(v)}" class="grid" stroke="#edf1ed"/><text x="${left-9}" y="${y(v)+3}" text-anchor="end">${v}</text>`).join('')}
      ${target!==null?`<line x1="${left}" y1="${y(target)}" x2="${w-right}" y2="${y(target)}" stroke="#e0a53a" stroke-dasharray="5 5"/><text x="${w-right}" y="${y(target)-5}" text-anchor="end">${t('目标','Goal')} ${target}%</text>`:''}
      ${series.map(s=>{const points=s.values.map((v,i)=>v===null?null:[x(i),y(v),v]).filter(Boolean);return `${points.length>1?`<polyline points="${points.map(p=>p.slice(0,2).join(',')).join(' ')}" stroke="${s.color}" fill="none" stroke-width="2.5" ${s.dash?'stroke-dasharray="6 5"':''} stroke-linejoin="round" stroke-linecap="round"/>`:''}${s.values.map((v,i)=>v===null?'':`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="white" stroke="${s.color}" stroke-width="2"><title>${esc(s.name)} · ${esc(labels[i])}: ${percent(v)}</title></circle>`).join('')}`;}).join('')}
      ${labels.map((l,i)=>`<text x="${x(i)}" y="${h-8}" text-anchor="middle">${esc(l)}</text>`).join('')}</svg>`;
  }
  function missingStudents(){
    return roster().map(s=>({s,stats:stat(s.id)})).filter(o=>o.stats.missing>0).sort((a,b)=>b.stats.missing-a.stats.missing);
  }
  function consecutiveMissing(sid){
    let n=0;
    for(const a of [...acts('homework')].filter(a=>a.students.includes(sid)&&a.date<=C.periodEnd(state.year,state.month)).reverse()){if(C.owed(a.results[sid]?.status))n++;else break;}
    return n;
  }
  function scoreAlerts(){
    const alerts=C.examAlerts(data,state.classId,state.year);
    return alerts.length?`<div class="divider"></div><p class="overview-label">${t('成绩提醒','EXAM CHECK-INS')}</p>${alerts.slice(0,4).map(a=>`<div class="attention-item"><div class="attention-text"><button class="student-name" data-action="student" data-id="${a.studentId}">${esc(label(student(a.studentId)))}</button><p>${typeName(a.kind)} · ${percent(a.score)}</p></div>${badge(a.low?t('低于提醒线','Low score'):t(`连续 ${a.declines} 次下降`,`${a.declines} declines`),'gold')}</div>`).join('')}`:'';
  }
  function recentTable(){
    const list=[...acts()].reverse().slice(0,4);
    return list.length?`<div class="table-wrap"><table><thead><tr><th>${t('记录名称','Record')}</th><th>${t('日期','Date')}</th><th>${t('完成 / 成绩','Completion / score')}</th><th></th></tr></thead><tbody>${list.map(a=>{const stats=C.examStats(a),done=a.students.filter(id=>C.complete(a.results[id]?.status)).length;return `<tr><td><strong style="font-weight:500">${esc(label(a))}</strong><div class="tiny muted" style="margin-top:5px">${typeName(a.kind)}</div></td><td class="muted">${a.date.slice(5).replace('-',' / ')}</td><td>${a.kind==='homework'?`${done} / ${a.students.length}`:percent(stats.average)}</td><td>${button(t('录入','Open'),'open-activity','sm',`data-id="${a.id}"`)}</td></tr>`;}).join('')}</tbody></table></div>`:empty(t('添加你的第一份记录','Add your first record'));
  }
  function heroArt(){return `<svg class="hero-art" viewBox="0 0 240 180" fill="none" aria-hidden="true"><ellipse cx="132" cy="162" rx="95" ry="12" fill="#d9e5c9"/><path d="m48 111 104-23 49 28-105 25z" fill="#92ac73"/><path d="m48 111 1 15 47 28 1-13" fill="#c3d6a6"/><path d="m97 141 104-25-1 14-104 24" fill="#fafcf4"/><path d="m68 86 93-22 42 26-94 23z" fill="#537c50"/><path d="m68 86 1 14 40 26v-13" fill="#87a568"/><path d="m109 113 94-23-1 13-93 23" fill="#f9fcf0"/><rect x="92" y="25" width="67" height="79" rx="6" transform="rotate(12 92 25)" fill="#fffef4"/><path d="m103 45 32 7m-35 8 24 5m-27 8 32 7" stroke="#d2dfbd" stroke-width="4" stroke-linecap="round"/><circle cx="175" cy="44" r="22" fill="#b4ce91"/><path d="m167 43 6 7 12-12" stroke="#faffee" stroke-width="3" stroke-linecap="round"/><path d="M38 119c-3-24-20-24-17-42 22 3 16 21 17 42Z" fill="#94af72"/><path d="M39 120c3-24 23-24 24-40-22-1-22 21-24 40Z" fill="#b1c98e"/><path d="M39 144v-33" stroke="#839f66" stroke-width="2"/></svg>`;}
  function overview(){
    const c=cls();
    if(!c)return heading(t('我的班级','My classes'),'')+classStrip()+empty(t('这个年份还没有班级','No classes in this year'));
    return heading(`${esc(label(c))}<button class="icon-btn title-edit" data-action="edit-class" data-id="${c.id}" aria-label="${t('编辑班级','Edit class')}" title="${t('编辑班级','Edit class')}">${icon('edit')}</button>`,'',button(t('新增记录','New record'),'new-record','primary','','plus')+button(t('加学生','Add students'),'add-student','','','users')+button(t('分组','Groups'),'groups','','','group'))+classStrip()+resumeRecord()+workspaceRoster();
  }
  /* ---------- Groups ---------- */
  function groupsPage(){
    const c=cls();
    if(!c)return heading(t('分组','Groups'),'')+classStrip()+empty(t('这个年份还没有班级','No classes in this year'));
    const list=roster(),groups=C.groupsOf(data,c.id),grouped=new Set(groups.flatMap(g=>g.members));
    const free=list.filter(s=>!grouped.has(s.id));
    const actions=list.length?(groups.length?button(t('全部归零','Reset scores'),'points-reset','','','restore'):'')+button(t('自动分组','Auto split'),'group-auto','','','group')+button(t('新建组','New group'),'group-new','primary','','plus'):'';
    const ranks=new Map(groups.map(g=>[g.id,1+groups.filter(o=>o.score>g.score).length]));
    let body;
    if(!list.length)body=empty(t('这个班还没有学生。先在首页加学生。','This class has no students yet. Add students on the home page first.'));
    else if(!groups.length)body=empty(t('还没有分组。用「自动分组」一次分好，或「新建组」自己挑人。','No groups yet. Use Auto split, or New group to pick members yourself.'),`<div class="row" style="justify-content:center">${actions}</div>`);
    else body=`<div class="group-grid">${groups.map(g=>{
      const members=[...(g.leaderId?[g.leaderId]:[]),...g.members.filter(id=>id!==g.leaderId)].map(student).filter(Boolean);
      return `<section class="card group-card" style="--team:${g.color}"><div class="group-head"><div class="group-title"><h2><i class="team-dot" aria-hidden="true"></i>${esc(label(g))}</h2><span class="small muted">${t(`${g.members.length} 人 · 第 ${ranks.get(g.id)} 名`,`${g.members.length} people · #${ranks.get(g.id)}`)}</span></div>
        <div class="score-row"><button class="score-btn" data-action="points" data-id="${g.id}" data-delta="-1" aria-label="${t(`${esc(label(g))} 扣 1 分`,`${esc(label(g))} minus 1`)}">−</button><button class="score-num" data-action="points-custom" data-id="${g.id}" title="${t('点这里自填分数','Tap to enter an amount')}">${g.score}</button><button class="score-btn plus" data-action="points" data-id="${g.id}" data-delta="1" aria-label="${t(`${esc(label(g))} 加 1 分`,`${esc(label(g))} plus 1`)}">+</button></div></div>

        <ul class="group-members">${members.map(m=>`<li class="${m.id===g.leaderId?'is-leader':''}">${m.id===g.leaderId?`<span class="leader-tag">★ ${t('队长','Leader')}</span>`:''}<span>${esc(label(m))}</span></li>`).join('')||`<li class="muted">${t('还没有组员','No members yet')}</li>`}</ul>
        ${g.leaderId?'':`<p class="small muted">${t('还没选队长','No leader yet')}</p>`}
        <div class="row group-actions">${button(t('编辑','Edit'),'group-edit','sm',`data-id="${g.id}"`,'edit')}${button(t('删除','Delete'),'group-delete','sm danger',`data-id="${g.id}"`,'trash')}</div></section>`;}).join('')}</div>
      ${free.length?`<section class="card group-free"><div class="card-head"><h2>${t('未分组','Not in a group')} <span class="small muted">${free.length}</span></h2></div><p class="help">${t('点名字，选要加入哪一组。','Tap a name to choose a group.')}</p><div class="row wrap">${free.map(s=>`<button class="chip" data-action="group-join" data-sid="${s.id}">${esc(label(s))}</button>`).join('')}</div></section>`:''}`;
    return heading(`${t('分组','Groups')} · ${esc(label(c))}`,'',actions)+classStrip()+body;
  }
  function groupForm(id){
    const c=cls(),groups=C.groupsOf(data,c.id),g=groups.find(x=>x.id===id),where=new Map();
    groups.forEach(x=>x.members.forEach(m=>where.set(m,x)));
    const name=g?g.name:(()=>{let i=groups.length+1;while(groups.some(x=>x.name===`第${i}组`))i++;return `第${i}组`;})();
    const rows=roster().map(s=>{const inThis=g?.members.includes(s.id),other=where.get(s.id);
      return `<div class="gp-row"><label class="gp-member"><input type="checkbox" name="m" value="${s.id}" ${inThis?'checked':''}><span>${esc(label(s))}${other&&other.id!==g?.id?`<small>${t(`在${esc(other.name)}`,`in ${esc(label(other))}`)}</small>`:''}</span></label><label class="gp-leader"><input type="radio" name="leader" value="${s.id}" ${g?.leaderId===s.id?'checked':''}>${t('队长','Leader')}</label></div>`;}).join('');
    const used=new Set(groups.filter(x=>x.id!==g?.id).map(x=>x.color)),pick=g?.color||C.TEAM_COLORS.find(col=>!used.has(col))||C.TEAM_COLORS[0];
    const swatches=C.TEAM_COLORS.map((col,i)=>`<label class="swatch" style="--team:${col}" title="${teamColorName(i)}"><input type="radio" name="color" value="${col}" ${col===pick?'checked':''}><span aria-hidden="true"></span><span class="sr">${teamColorName(i)}</span></label>`).join('');
    showModal(g?t('编辑组','Edit group'):t('新建组','New group'),`<label class="form-field full">${t('组名','Group name')}<input name="name" required maxlength="30" value="${esc(name)}"></label><div class="form-field full">${t('颜色','Colour')}<div class="swatches">${swatches}</div></div>
      <div class="full"><p class="help">${t('勾选组员，再点一位当队长。已在别组的学生会移到这一组。','Tick members, then pick a leader. Students from another group move here.')}</p><div class="gp-list">${rows}</div></div>`,fd=>{
      const members=fd.getAll('m'),leader=fd.get('leader')||null;
      if(leader&&!members.includes(leader))members.push(leader);
      C.saveGroup(data,c.id,{id:g?.id,name:fd.get('name'),members,leaderId:leader,color:fd.get('color')||undefined});
    });
    const form=modal.querySelector('form');
    form.addEventListener('change',e=>{
      const el=e.target;
      if(el.name==='leader'&&el.checked)form.querySelector(`input[name=m][value="${el.value}"]`).checked=true;
      if(el.name==='m'&&!el.checked){const r=form.querySelector(`input[name=leader][value="${el.value}"]`);if(r)r.checked=false;}
    });
  }
  function autoGroupForm(){
    const c=cls(),n=roster().length,existing=C.groupsOf(data,c.id).length;
    showModal(t('自动分组','Auto split'),`<label class="form-field">${t('分成几组','Number of groups')}<input name="count" type="number" min="1" max="${n}" step="1" required value="${Math.min(n,Math.max(1,Math.round(n/5)))}"></label>
      <label class="form-field gp-check"><span><input type="checkbox" name="leaders" checked> ${t('每组随机挑一位队长','Pick a random leader for each group')}</span></label>
      <p class="help full">${t(`全班 ${n} 人会随机平均分配，之后可以再调整。`,`All ${n} students are split evenly at random. You can adjust afterwards.`)}${existing?`<br><strong>${t(`会取代现在的 ${existing} 个组。`,`This replaces the current ${existing} groups.`)}</strong>`:''}</p>`,fd=>{
      C.autoGroups(data,c.id,fd.get('count'),{leaders:fd.get('leaders')==='on'});
    });
    modal.querySelector('button[type=submit]').textContent=t('分组','Split');
  }
  const teamColorName=i=>[t('红','Red'),t('橙','Orange'),t('黄','Yellow'),t('绿','Green'),t('青','Teal'),t('蓝','Blue'),t('紫','Purple'),t('粉','Pink')][i]||'';
  function givePoints(groupId,delta,note=''){
    const entry=C.addPoints(data,state.classId,groupId,delta,note);
    undoAction={kind:'points',classId:state.classId,groupId,entryId:entry.id};
    persist();render();
  }
  function customPointsForm(groupId){
    const g=C.groupsOf(data,state.classId).find(x=>x.id===groupId);if(!g)return;
    showModal(t(`${esc(label(g))} 加分／扣分`,`Points for ${esc(label(g))}`),`<label class="form-field">${t('分数（扣分请写负数，例如 -3）','Points (use a minus for deductions, e.g. -3)')}<input name="delta" type="number" step="1" min="-1000" max="1000" required inputmode="numeric" value="3"></label>
      <label class="form-field">${t('原因（可不填）','Reason (optional)')}<input name="note" maxlength="60" placeholder="${t('例如：抢答第一','e.g. First to answer')}"></label>`,fd=>{
      const entry=C.addPoints(data,state.classId,groupId,fd.get('delta'),fd.get('note'));
      undoAction={kind:'points',classId:state.classId,groupId,entryId:entry.id};
    });
    modal.querySelector('input[name=delta]').select();
  }
  function joinGroupForm(sid){
    const c=cls(),s=student(sid),groups=C.groupsOf(data,c.id);
    showModal(t(`${esc(label(s))} 加入哪一组？`,`Add ${esc(label(s))} to which group?`),`<div class="full gp-join">${groups.map(g=>`<button type="button" class="btn" data-action="group-pick" data-id="${g.id}" data-sid="${sid}">${esc(label(g))}<span class="small muted">${t(`${g.members.length} 人`,`${g.members.length}`)}</span></button>`).join('')}</div>`,()=>{});
    modal.querySelector('button[type=submit]').hidden=true;
  }
  /* Home roster: collapsed until opened; stays open while you work. Codes show only when two names clash. */
  function workspaceRoster(){
    const list=roster(),stats=new Map(list.map(s=>[s.id,stat(s.id)])),owing=list.filter(s=>stats.get(s.id).missing).length;
    const seen=new Map();list.forEach(s=>{const k=label(s).trim().toLowerCase();seen.set(k,(seen.get(k)||0)+1);});
    const clash=s=>seen.get(label(s).trim().toLowerCase())>1;
    const open=!list.length||state.rosterOpen;
    return `<details class="card workspace-roster" ${open?'open':''}><summary><h2>${t('学生名单','Class roster')} <span class="small muted">${t(`${list.length} 人`,`${list.length}`)}</span></h2>${owing?`<span class="roster-owing">${t(`${owing} 人欠交`,`${owing} owing`)}</span>`:''}<span class="roster-chevron" aria-hidden="true">${icon('down')}</span></summary>
      <div class="roster-body"><div class="roster-tools">${periodPicker()}</div>${!list.length?`<div class="empty"><p>${t('还没有学生。用「大量导入」一次加入全班。','No students yet. Use Bulk import to add the whole class.')}</p>${button(t('大量导入','Bulk import'),'bulk-students','primary')}</div>`:`<div class="table-wrap"><table><thead><tr><th>${t('学生','Student')}</th><th>${t('欠交功课','Missing homework')}</th><th>${t('未记录','Not recorded')}</th></tr></thead><tbody>${list.map(s=>{const h=stats.get(s.id);return `<tr><td><button class="student-name" data-action="student" data-id="${s.id}">${studentNameLines(s)}${clash(s)?`<small>${esc(s.code)}</small>`:''}</button></td><td>${h.missing?`<button class="missing-link" data-action="student-missing" data-id="${s.id}">${badge(t(`${h.missing} 份`,`${h.missing} items`),'red')}</button>`:'—'}</td><td class="muted">${h.unrecorded||'—'}</td></tr>`;}).join('')}</tbody></table></div>`}</div></details>`;
  }
  function selectedActivity(){
    const list=acts().filter(a=>state.kind==='homework'?a.kind==='homework':a.kind!=='homework');
    return list.find(a=>a.id===state.activityId)||list.at(-1);
  }
  function records(){
    const a=selectedActivity();if(a)state.activityId=a.id;
    const list=acts().filter(a=>state.kind==='homework'?a.kind==='homework':a.kind!=='homework').reverse();
    return heading(t('功课与成绩','Homework & scores'),t('全班一起录入，修改后自动保存到当前浏览器。','Enter a whole class at once. Changes save in this browser.'),button(t('新增记录','New record'),'new-record','primary','','plus'))+classStrip()+
      `<div class="filters"><div class="tab-group"><button class="${state.kind==='homework'?'active':''}" data-action="record-kind" data-kind="homework">${t('功课记录','Homework')}</button><button class="${state.kind!=='homework'?'active':''}" data-action="record-kind" data-kind="exam">${t('考试成绩','Exams')}</button></div><select id="activity-select" aria-label="${t('选择记录','Select record')}">${list.map(r=>`<option value="${r.id}" ${a?.id===r.id?'selected':''}>${esc(label(r))} · ${r.date}</option>`).join('')}</select><select id="record-filter" aria-label="${t('筛选状态','Filter status')}">${[['all',t('全部学生','All students')],['missing',t('只看欠交','Owed only')],['unrecorded',t('只看未记录','Unrecorded only')]].map(([v,l])=>`<option value="${v}" ${state.filter===v?'selected':''}>${l}</option>`).join('')}</select></div>`+
      (!a?empty(t('这个班级还没有记录，新增一份试试看。','No records in this class. Add one to get started.')):`
      <section class="card"><div class="activity-header"><div class="row between"><div><h2>${esc(label(a))}</h2><p class="help">${typeName(a.kind)} · ${t(a.kind==='homework'?'日期':'考试日期',a.kind==='homework'?'Date':'Exam date')} ${a.date}${a.kind==='homework'&&a.due?` · <b>${t('截止','Due')} ${a.due}</b>`:''}${a.kind==='homework'?'':` · ${t('满分','Out of')} ${a.max}`}${a.topic?` · ${esc(topicShort(a.topic))}`:''}</p>${a.note?`<p class="help">${esc(a.note)}</p>`:''}</div><div class="row">${button(t('编辑','Edit'),'edit-activity','sm',`data-id="${a.id}"`,'edit')}${a.kind==='homework'?button(t('线上练习','Online practice'),'quiz-upload','sm','','upload')+(window.StudyCloud?.hwPublish?button(a.hw?t('收功课设定','Hand-in settings'):t('收功课','Collect homework'),'hw-setup','sm','','upload'):'')+button(t('剩余未记录 → 已交','Mark remaining submitted'),'bulk-submit','soft sm'):button(t('贴成绩','Paste scores'),'paste-scores','sm','','upload')}${button(t('导出 CSV','Export CSV'),'export-csv','sm','','down')}${button(t('回收','Archive'),'archive-activity','sm danger',`data-id="${a.id}"`,'trash')}</div></div></div>
      ${a.kind==='homework'?hwSummary(a)+quizBar(a)+hwBar(a):`<div class="info-banner">${icon('info')}${t(a.kind==='homework'?'选择提交状态，需要时填写备注。':'空白不是零分；缺席单独记录。不同满分自动换算为百分比。',a.kind==='homework'?'Select a submission status and optionally add a note.':'Blank is not zero. Absences are separate. Scores are converted to percentages.')}</div>`}
      <div class="table-wrap record-table-wrap"><table class="record-table"><thead><tr><th>#</th><th>${t('学生','Student')}</th><th>${t('状态','Status')}</th>${a.kind==='homework'?'':`<th>${t('得分','Score')} / ${a.max}</th><th>%</th>`}<th>${t('备注','Notes')}</th><th></th></tr></thead><tbody>${a.students.filter(id=>student(id)).filter(id=>state.filter==='all'||(state.filter==='missing'?C.owed(a.results[id]?.status):(a.results[id]?.status||'unrecorded')===state.filter)).map((id,i)=>recordRow(a,id,i)).join('')}</tbody></table></div>
      <p class="chart-caption">${t('修改自动保存。可复制「姓名＋分数」两列，系统按姓名配对。','Changes save automatically. Paste name and score columns to match students.')}</p></section>`)+footer();
  }
  /* One line above the homework list: how many handed in, how many still owe it. */
  function hwSummary(a){
    const n={submitted:0,late:0,makeup:0,missing:0,incomplete:0,unrecorded:0};
    a.students.filter(id=>student(id)).forEach(id=>{const s=a.results[id]?.status||'unrecorded';n[s in n?s:'unrecorded']++;});
    const done=n.submitted+n.late+n.makeup,owe=n.missing+n.incomplete;
    const copy=(group,cls,inner)=>`<button type="button" class="hw-sum ${cls}" data-action="copy-names" data-group="${group}" title="${t('复制名单','Copy names')}">${inner}</button>`;
    const detail=[n.missing&&copy('missing','part',t(`未交 ${n.missing}`,`${n.missing} missing`)),n.incomplete&&copy('incomplete','part',t(`没完成 ${n.incomplete}`,`${n.incomplete} incomplete`))].filter(Boolean).join('');
    return `<div class="hw-summary" id="hw-summary">${copy('done','ok',`<b>${done}</b>${t('人交了','handed in')}${n.late?`<small>${t(`含迟交 ${n.late}`,`incl. ${n.late} late`)}</small>`:''}`)}<span class="owe-wrap">${copy('owe','owe',`<b>${owe}</b>${t('人欠','owe')}`)}${detail}</span>${n.unrecorded?copy('unrecorded','none',`<b>${n.unrecorded}</b>${t('未记录','not recorded')}`):''}${owe?`<button type="button" class="btn sm hw-parent" data-action="parent-note">${t('给家长的提醒','Note to parents')}</button>`:''}<small class="hw-sum-hint">${t('点一下复制名单','Tap to copy names')}</small></div>`;
  }
  /* A gentle reminder for the parents' group: which subject's homework, and who still owes it. Teacher edits, then copies. */
  const SUBJECT_NAMES={MM:['数学','Mathematics'],AM:['附加数学','Additional Mathematics'],SC:['科学','Science']};
  function parentMessage(a){
    const c=data.classes.find(x=>x.id===a.classId),code=window.LumiTopics?.subjectCode(`${c?.subject||''} ${c?.name||''}`),subj=SUBJECT_NAMES[code]?t(...SUBJECT_NAMES[code]):(c?.subject||'');
    const who=st=>a.students.map(student).filter(Boolean).filter(x=>a.results[x.id]?.status===st).map((x,i)=>`${i+1}. ${[x.en,x.name].filter(Boolean).join(' ')}`);
    const missing=who('missing'),unfinished=who('incomplete'),[,m,d]=(a.due||'').split('-').map(Number);
    const what=`${c?.grade||''} ${subj}「${label(a)}」`.trim();
    return state.lang==='en'
      ?[`Dear parents,`,``,`A gentle reminder: could you please remind your child about the ${what} homework${a.due?` (due ${d}/${m})`:''}?`,`Please hand it in at the next lesson. Thank you so much for your support! 🙏`,
        ...(missing.length?[``,`Not handed in yet:`,...missing]:[]),...(unfinished.length?[``,`Not finished yet, please complete it before handing in:`,...unfinished]:[])].join('\n')
      :[`各位家长好 🌷`,``,`想麻烦家长帮忙提醒孩子：${what} 的练习${a.due?`（${m} 月 ${d} 日要交）`:''}还没有交齐。`,`请孩子下一堂课带来交给老师就可以了，谢谢家长的配合与支持！🙏`,
        ...(missing.length?[``,`还没交的同学：`,...missing]:[]),...(unfinished.length?[``,`还没写完的同学（请完成后再交）：`,...unfinished]:[])].join('\n');
  }
  function parentNote(){
    const a=selectedActivity();if(!a)return;
    showModal(t('给家长的提醒','Note to parents'),`<label class="form-field full">${t('可以先改一改，再复制。','Edit if you like, then copy.')}<textarea name="msg" rows="14">${esc(parentMessage(a))}</textarea></label>`,()=>{});
    const form=modal.querySelector('form');modal.querySelector('button[type=submit]').textContent=t('复制','Copy');
    form.onsubmit=e=>{e.preventDefault();const text=form.msg.value,ok=()=>{modal.close();toast(t('已复制，可以贴到家长群了','Copied. Paste it into the parents chat.'));};
      if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(ok,()=>{form.msg.focus();form.msg.select();});else{form.msg.focus();form.msg.select();}};
  }
  /* Online practice, step 1: upload the quiz Excel and check every question before it goes to students. */
  const imgSrc=img=>!img?'':img.url||(img.base64?`data:${img.type};base64,${img.base64}`:'');
  /* Pictures are shrunk to at most 800px so a quiz stays small on phones. */
  async function shrinkImage(img){
    if(!img?.base64||typeof document==='undefined'||!window.createImageBitmap)return img;
    try{
      const blob=await (await fetch(imgSrc(img))).blob(),bmp=await createImageBitmap(blob),k=Math.min(1,800/Math.max(bmp.width,bmp.height));
      const canvas=document.createElement('canvas');canvas.width=Math.round(bmp.width*k);canvas.height=Math.round(bmp.height*k);
      const g=canvas.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(bmp,0,0,canvas.width,canvas.height);
      const url=canvas.toDataURL('image/jpeg',0.82);return {type:'image/jpeg',base64:url.split(',')[1]};
    }catch{return img;}
  }
  /* A picture that will not load (a link to a web page, a private Drive file…) is marked in red instead of a broken icon. */
  function quizBrokenPics(box){
    box.querySelectorAll('.quiz-preview img').forEach(img=>{
      const bad=()=>{const p=document.createElement('p');p.className='quiz-bad-pic';
        p.textContent=t('这张图打不开，学生也看不到。Image Link 要放图片本身的网址（右键图片 →「复制图片地址」），或直接把图贴在这一行。','This picture does not load, so students will not see it. Use the address of the picture itself, or paste the picture on this row.');img.replaceWith(p);};
      img.addEventListener('error',bad);if(img.complete&&!img.naturalWidth&&img.src)bad();
    });
  }
  function quizPreview(r){
    const list=items=>items.map(x=>`<p>${esc(x)}</p>`).join('');
    return `${r.errors.length?`<div class="import-message error-list"><strong>${t(`有 ${r.errors.length} 个问题要改`,`${r.errors.length} problems to fix`)}</strong>${list(r.errors)}</div>`:''}${r.warnings.length?`<div class="import-message ok-list">${list(r.warnings)}</div>`:''}
      ${r.questions.length?`<p class="help">${(n=>t(`共 ${r.questions.length} 题${n?`，${n} 题有图片`:''}。绿色是正确答案。`,`${r.questions.length} questions${n?`, ${n} with a picture`:''}. Green marks the correct answer.`))(r.questions.filter(q=>q.image).length)}</p>`:''}
      <ol class="quiz-preview">${r.questions.map(q=>`<li><div class="quiz-q">${esc(q.text)}<small>${({mc:t('选择题','Multiple choice'),multi:t('多选（全选对才算对）','Multi-select'),fill:t('填空','Fill in')})[q.type]}</small></div>${q.image?`<img src="${esc(imgSrc(q.image))}" alt="">`:''}${q.type==='fill'?`<p class="quiz-opt right">${t('答案','Answer')}：${esc(q.accept.join(' / '))}</p>`:q.options.map((o,i)=>`<p class="quiz-opt ${q.answer.includes(i+1)?'right':''}">${q.answer.includes(i+1)?'✓ ':''}${esc(o)}</p>`).join('')}</li>`).join('')}</ol>`;
  }
  function quizUpload(){
    const a=selectedActivity();if(!a||a.kind!=='homework')return;
    showModal(t('线上练习','Online practice'),`<div class="full"><p class="help">${t('用微光的 Excel 模板出题（格式和 Quizizz 一样，别的 AI 做的 Quizizz 文件也可以直接用）。图片直接贴在那一题的那一行就好。','Write questions in the Lumi Excel template (same layout as Quizizz). Paste a picture on the question\'s row.')}</p>
      <div class="row wrap" style="margin:12px 0"><a class="btn sm" href="./assets/lumi-quiz-template.xlsx" download="微光-线上练习模板.xlsx">${icon('down')}${t('下载模板','Download template')}</a><label class="btn sm primary">${icon('upload')}${t('上传 Excel','Upload Excel')}<input id="quiz-file" type="file" accept=".xlsx" hidden></label></div>
      <div id="quiz-result"></div></div>`,()=>{});
    modal.querySelector('button[type=submit]').hidden=true;
    const input=modal.querySelector('#quiz-file'),out=modal.querySelector('#quiz-result');
    input.onchange=async()=>{
      const file=input.files?.[0];if(!file)return;
      out.innerHTML=`<p class="help">${t('读取中…','Reading…')}</p>`;
      try{
        const r=LumiQuiz.parse(await ExcelWorkbook.read(file));
        for(const q of r.questions)if(q.image)q.image=await shrinkImage(q.image);
        const can=!r.errors.length&&r.questions.length;
        out.innerHTML=quizPreview(r)+(!can?'':window.StudyCloud?`<div class="quiz-next">${button(a.quiz?t('重新发布（换成这份题目）','Publish again with these questions'):t('发布给学生','Publish to students'),'quiz-publish','primary','type="button"','upload')}<label class="quiz-run-check"><input type="checkbox" id="quiz-run" ${a.quiz?.run===false?'':'checked'}> ${t('学生也可以用游戏来做（霓虹冲刺、节拍打蟑螂、末班电梯）','Students may also do it as a game (Neon Dash, Roach Beat, Last Lift)')}</label><p class="help">${t('学生选年级、点自己的名字就能做。全部答对才算交，会自动帮你记「已交」。','Students pick their level and name. Finishing with all answers right marks the homework submitted.')}</p></div>`:`<p class="help quiz-next">${t('要登录云端才能发布给学生。','Sign in to the cloud to publish to students.')}</p>`);quizBrokenPics(out);
        modal.querySelector('[data-action=quiz-publish]')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();publishQuiz(a,r.questions,e.currentTarget,modal.querySelector('#quiz-run')?.checked!==false);});
      }catch(e){out.innerHTML=`<div class="import-message error-list"><strong>${t('读不到这个文件','Could not read this file')}</strong><p>${esc(e.message)}</p></div>`;}
      input.value='';
    };
  }
  /* Online practice, step 2: questions go to the cloud; the answer key stays there, students only get the questions. */
  const quizKey=q=>q.type==='fill'?{type:'fill',accept:q.accept.map(v=>String(v).replace(/\s+/g,' ').trim().toLowerCase())}:{type:q.type,answer:q.answer};
  const studentLink=()=>new URL('quiz',location.href).href.split('?')[0];
  async function publishQuiz(a,questions,btn,run=true){
    const c=data.classes.find(x=>x.id===a.classId);if(!c)return;
    btn.disabled=true;btn.textContent=t('发布中…','Publishing…');
    try{
      const roster=quizRoster(a);
      const res=await StudyCloud.quizPublish({p_activity:a.id,p_class:c.id,p_level:c.grade,p_title:label(a),p_due:a.due||null,
        p_questions:questions.map(q=>({text:q.text,type:q.type,options:q.options,image:imgSrc(q.image)||null})),p_answers:questions.map(quizKey),p_roster:roster});
      a.quiz={id:res.id,count:questions.length,open:true,publishedAt:new Date().toISOString(),rosterSig:JSON.stringify(roster)};
      try{await StudyCloud.quizSetRun(res.id,run);if(!run)a.quiz.run=false;}catch{}   // needs the 2026-12-06 setup.sql; without it the game stays on
      persist();
      if(modal.open)modal.close();render();quizShare(a);
    }catch(e){btn.disabled=false;btn.textContent=t('再试一次','Try again');toast(/LUMI|function|relation|schema/i.test(e.message)?t('云端还没设置好：请先在 Supabase 运行最新的 setup.sql。','The cloud is not set up yet: run the latest setup.sql in Supabase.'):t('发布失败，请检查网络。','Publish failed. Check the connection.'));}
  }
  function quizShare(a){
    const link=studentLink();
    showModal(t('已发布','Published'),`<div class="full"><p class="help">${t('把这个网址发给学生（班级群就好）。学生选年级、点名字，就能开始做。','Send this link to the students. They pick their level and name to start.')}</p><div class="quiz-qr"><img src="./assets/lumi-student-qr.png" alt="${t('学生网址 QR code','Student link QR code')}" width="220" height="220"><a class="btn sm" href="./assets/lumi-student-qr.png" download="微光-学生练习-QR.png">${icon('down')}${t('下载 QR','Download QR')}</a></div><input class="quiz-link" value="${esc(link)}" readonly></div>`,()=>{});
    const submit=modal.querySelector('button[type=submit]');submit.textContent=t('复制网址','Copy link');
    modal.querySelector('form').onsubmit=e=>{e.preventDefault();const box=modal.querySelector('.quiz-link');
      const done=()=>{modal.close();toast(t('已复制网址','Link copied'));};
      if(navigator.clipboard?.writeText)navigator.clipboard.writeText(link).then(done,()=>{box.focus();box.select();});else{box.focus();box.select();}};
  }
  /* Every practice in the cloud, including ones whose homework or class is gone, so the teacher can always close them. */
  async function quizManage(){
    if(modal.open)modal.close();
    showModal(t('线上练习','Online practice'),`<div class="full" id="quiz-manage"><p class="help">${t('读取中…','Loading…')}</p></div>`,()=>{});
    modal.querySelector('button[type=submit]').hidden=true;
    let list;try{list=await StudyCloud.quizList();}catch{modal.querySelector('#quiz-manage').innerHTML=`<p class="help">${t('连不上云端，请检查网络。','Cannot reach the cloud.')}</p>`;return;}
    const where=q=>{const a=data.activities.find(x=>x.quiz?.id===q.id),c=a&&data.classes.find(x=>x.id===a.classId);
      if(!a)return t('这份功课已不在 app 里','This homework is no longer in the app');if(a.archived)return t('功课在回收站','Homework is in the recycle bin');
      if(!c||c.archived)return t('班级已删除','Class deleted');return `${label(c)} · ${c.year}`;};
    const box=modal.querySelector('#quiz-manage');if(!box)return;
    box.innerHTML=list.length?list.map(q=>{const a=data.activities.find(x=>x.quiz?.id===q.id),canOpen=a&&quizWanted(a);
      return `<div class="version-row"><div><strong>${esc(q.title)}</strong><small>${esc(q.level)} · ${esc(where(q))} · ${q.open?t('学生看得到','Visible to students'):t('已关闭','Closed')}</small></div>${q.open?button(t('关闭','Close'),'quiz-manage-toggle','sm',`type="button" data-id="${esc(q.id)}" data-open="0"`):canOpen?button(t('打开','Open'),'quiz-manage-toggle','sm',`type="button" data-id="${esc(q.id)}" data-open="1"`):''}</div>`;}).join(''):`<p class="help">${t('还没有发布过练习。','No practice published yet.')}</p>`;
  }
  async function quizManageToggle(id,open){
    try{await StudyCloud.quizSetOpen(id,open);const a=data.activities.find(x=>x.quiz?.id===id);if(a){a.quiz.open=open;delete a.quiz.autoClosed;persist();}
      toast(open?t('学生又可以做了','Open to students again'):t('已关闭，学生看不到了','Closed to students'));quizManage();}
    catch{toast(t('连不上云端，请检查网络。','Cannot reach the cloud. Check the connection.'));}
  }
  async function setQuizOpen(a,open){
    try{await StudyCloud.quizSetOpen(a.quiz.id,open);a.quiz.open=open;delete a.quiz.autoClosed;persist();render();toast(open?t('学生又可以做了','Open to students again'):t('已关闭，学生看不到了','Closed to students'));}
    catch{toast(t('连不上云端，请检查网络。','Cannot reach the cloud. Check the connection.'));}
  }
  /* Student page name list: each level's students (latest year), uploaded whenever it changes so students can always find their name. */
  function rosterLevels(){
    const live=data.classes.filter(c=>!c.archived),year=Math.max(0,...live.map(c=>c.year)),by=new Map();
    for(const c of live.filter(c=>c.year===year)){
      const list=by.get(c.grade)||new Map();by.set(c.grade,list);
      c.students.map(student).filter(s=>s&&!s.archived).forEach(s=>list.set(s.id,{id:s.id,name:[s.en,s.name].filter(Boolean).join(' ')}));
    }
    // 每个学生还欠的功课（未交／没完成），学生在「我的功课」看得到
    const owed=new Map();
    for(const a of data.activities.filter(a=>!a.archived&&a.kind==='homework')){
      const c=live.find(c=>c.id===a.classId&&c.year===year);if(!c)continue;
      for(const sid of a.students)if(by.get(c.grade)?.has(sid)&&C.owed(a.results[sid]?.status)){const m=owed.get(c.grade)||{};owed.set(c.grade,m);(m[sid]||=[]).push({t:a.title,c:c.name,d:a.date,u:a.due||'',s:a.results[sid].status,...(a.hw?.open?{h:a.hw.id}:{}),...(a.quiz?.open?{q:a.quiz.id}:{})});}
    }
    return [...by].sort(([a],[b])=>C.levelOrder(a,b)).map(([level,list])=>({level,students:[...list.values()],owed:owed.get(level)||{}}));
  }
  let rosterSent='',rosterTimer=0;
  function publishRoster(){
    if(!window.StudyCloud?.rosterPublish)return;
    clearTimeout(rosterTimer);
    rosterTimer=setTimeout(async()=>{
      tidyQuizzes();
      const levels=rosterLevels(),json=JSON.stringify(levels);if(json===rosterSent)return;
      try{await StudyCloud.rosterPublish(levels);rosterSent=json;}catch{}},3000);
  }
  /* Who may do a published practice: students still in that class and not archived. */
  function quizRoster(a){
    const c=data.classes.find(x=>x.id===a.classId);
    return a.students.filter(id=>c?.students.includes(id)).map(student).filter(s=>s&&!s.archived).map(s=>({id:s.id,name:[s.en,s.name].filter(Boolean).join(' ')}));
  }
  /* Keep the cloud in step with the teacher's changes: a deleted class or record closes its practice (and reopens it when
     restored); students who left or were archived drop off its name list. */
  const quizWanted=a=>{const c=data.classes.find(x=>x.id===a.classId);return !a.archived&&c&&!c.archived;};
  async function tidyQuizzes(){
    if(!window.StudyCloud?.quizSetRoster)return;
    let changed=false;
    // Practices in the cloud that no live homework here points to (record or class deleted, or published elsewhere): close them.
    try{
      for(const q of await StudyCloud.quizList()){
        const a=data.activities.find(x=>x.quiz?.id===q.id);
        if(q.open&&(!a||!quizWanted(a))){await StudyCloud.quizSetOpen(q.id,false);if(a){a.quiz.open=false;a.quiz.autoClosed=true;changed=true;}}
      }
    }catch{}
    for(const a of data.activities.filter(a=>a.quiz?.id)){
      const q=a.quiz,ok=quizWanted(a);
      try{
        if(q.open&&!ok){await StudyCloud.quizSetOpen(q.id,false);q.open=false;q.autoClosed=true;changed=true;continue;}
        if(!q.open&&q.autoClosed&&ok){await StudyCloud.quizSetOpen(q.id,true);q.open=true;delete q.autoClosed;changed=true;}
        if(!q.open)continue;
        const roster=quizRoster(a),sig=JSON.stringify(roster);
        if(q.rosterSig!==sig){await StudyCloud.quizSetRoster(q.id,roster);q.rosterSig=sig;changed=true;}
      }catch{}
    }
    if(await tidyHomework())changed=true;
    if(changed){persist();if(state.page==='records'&&!modal.open&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName))render();}
  }
  /* Who finished online: fills in 已交 (or 迟交 after the due date) for students not yet marked, and keeps wrong-answer counts. */
  const quizLive={};let quizSyncAt=0;
  const klDate=iso=>new Date(iso).toLocaleDateString('en-CA',{timeZone:'Asia/Kuala_Lumpur'});
  function applyQuizProgress(rows){
    let changed=false;
    for(const p of rows){
      const a=data.activities.find(x=>x.quiz?.id===p.quiz_id&&!x.archived);if(!a||!a.students.includes(p.student_id))continue;
      const wrong=(p.wrong||[]).reduce((s,n)=>s+Number(n||0),0);
      const via=Array.isArray(p.via)?p.via:[];
      (quizLive[a.id]??={})[p.student_id]={step:p.step,done:!!p.done_at,wrong,per:p.wrong||[],via};
      if(!p.done_at)continue;
      const r=a.results[p.student_id]||{status:'unrecorded',score:null,note:''};
      if(['unrecorded','missing'].includes(r.status)){
        C.updateResult(data,a.id,p.student_id,{status:a.due&&klDate(p.done_at)>a.due?'late':'submitted'});changed=true;
      }
      const res=a.results[p.student_id],info={wrong,doneAt:p.done_at,perQuestion:p.wrong||[],...(via.length?{via}:{})};
      if(JSON.stringify(res.quiz)!==JSON.stringify(info)){res.quiz=info;changed=true;}
    }
    return changed;
  }
  async function syncQuizzes(force=false){
    if(!window.StudyCloud||(!force&&Date.now()-quizSyncAt<20000))return;
    quizSyncAt=Date.now();syncHomework();
    const ids=data.activities.filter(a=>a.quiz?.id&&!a.archived).map(a=>a.quiz.id);if(!ids.length)return;
    try{const changed=applyQuizProgress(await StudyCloud.quizProgress(ids));if(changed)persist();if(changed||state.page==='records')render();}catch{}
  }
  function quizBar(a){
    if(!a.quiz)return '';
    const live=Object.values(quizLive[a.id]||{}),done=live.filter(x=>x.done).length,doing=live.filter(x=>!x.done&&x.step>0).length;
    return `<div class="quiz-bar"><span>${t('线上练习','Online practice')} · ${a.quiz.count} ${t('题','questions')} · ${a.quiz.open?t(`${done} 人完成`,`${done} finished`)+(doing?t(` · ${doing} 人在做`,` · ${doing} in progress`):''):t('已关闭','Closed')}${a.quiz.run===false?t(' · 只开普通作答',' · Normal only'):''}</span>${button(t('每题统计','Per question'),'quiz-detail','sm primary')}${button(t('学生网址','Student link'),'quiz-share','sm')}${button(a.quiz.open?t('关闭','Close'):t('重新打开','Reopen'),'quiz-toggle','sm')}${button(t('刷新','Refresh'),'quiz-refresh','sm')}</div>`;
  }
  function quizTag(a,sid){
    if(!a.quiz)return '';
    const live=quizLive[a.id]?.[sid],saved=a.results[sid]?.quiz;
    const via=live?.via?.length?live.via:saved?.via||[],how=(via.includes('run')?' · 🏃':'')+(via.includes('floor')?' · 🧸':'')+(via.includes('roach')?' · 🪳':'')+(via.includes('lift')?' · 🛗':'')+(via.includes('quiz')?' · 📝':'');
    if(saved||live?.done)return `<small class="quiz-tag done">✓ ${t('线上完成','Done online')}${(saved?.wrong??live?.wrong)?t(` · 错 ${saved?.wrong??live.wrong} 次`,` · ${saved?.wrong??live.wrong} wrong`):''}${how}</small>`;
    if(live?.step)return `<small class="quiz-tag">${t(`线上做到 ${live.step}/${a.quiz.count}`,`Online ${live.step}/${a.quiz.count}`)}${how}</small>`;
    return '';
  }
  /* 收功课 (2026-12-25): students upload photos / PDF on the student page; Claude marks them when the teacher says 「改功课」;
     the teacher reads (and may edit) Claude's notes, then 过关 or 退回订正. Students only see the notes after that. */
  const hwLive={};let hwSyncAt=0,hwFailed=false;
  const HW_STATE={new:['等 Claude 改','Waiting for Claude'],checked:['等你看','Ready for you'],redo:['退回订正','Sent back'],pass:['过关','Passed']};
  const hwState=k=>t(...(HW_STATE[k]||['','']));
  /* a.hw.auto: opened by the app itself. 'new' = everyone who has not handed in yet; 'old' = only students who owe it.
     Students who already handed in online (hw.subs) always stay, so they can read the notes. Opened by hand = whole class. */
  function hwRoster(a){
    const h=a.hw,all=quizRoster(a);if(!h?.auto)return all;
    return all.filter(s=>{const st=a.results[s.id]?.status;return h.subs?.includes(s.id)||(h.auto==='old'?C.owed(st):!C.complete(st));});
  }
  const hwSig=a=>JSON.stringify([hwRoster(a),label(a),a.due||null]);
  const fullName=id=>{const s=student(id);return s?[s.en,s.name].filter(Boolean).join(' '):id;};
  async function shrinkFile(f){
    if(f.type==='application/pdf')return {blob:f,ext:'pdf'};
    try{const bmp=await createImageBitmap(f),k=Math.min(1,1600/Math.max(bmp.width,bmp.height)),cv=document.createElement('canvas');
      cv.width=Math.round(bmp.width*k);cv.height=Math.round(bmp.height*k);cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);
      return {blob:await new Promise(r=>cv.toBlob(r,'image/jpeg',0.8)),ext:'jpg'};}
    catch{return {blob:f,ext:(f.name.split('.').pop()||'jpg').toLowerCase()};}
  }
  function hwSetup(a){
    if(modal.open)modal.close();
    const first=!a.hw;
    showModal(first?t('收功课','Collect homework'):t('收功课设定','Hand-in settings'),`<div class="full"><p class="help">${t('学生打开学生网址，选年级、点名字，就能拍照或上传 PDF 交这份功课，会自动帮你记「已交」（过了截止日期记「迟交」）。你叫 Claude「改功课」，它会一题一题改好；你看过按「过关」或「退回订正」，学生才看得到评语。','Students open the student link, pick their level and name, and hand in photos or a PDF; Lumi marks them submitted (late after the due date). Say “mark homework” to Claude; it marks each question. Students see the notes only after you pass it or send it back.')}</p></div>
      <label class="form-field full">${t('答案 / skema（可不填）','Answers / skema (optional)')}<textarea name="skema" rows="5" placeholder="${t('例如：1. 24 cm²　2. B　3. …　不填的话 Claude 会自己算答案。','e.g. 1. 24 cm²  2. B …  Leave empty and Claude works out the answers.')}">${esc(a.hw?.skema||'')}</textarea></label>
      <label class="form-field full">${t('答案的照片或 PDF（可不填）','Answer photos or PDF (optional)')}<input name="skemaFiles" type="file" accept="image/*,application/pdf" multiple>${a.hw?.skemaFiles?.length?`<small>${t(`已经有 ${a.hw.skemaFiles.length} 个文件；再选会换掉。`,`${a.hw.skemaFiles.length} file(s) saved; choosing new ones replaces them.`)}</small>`:''}</label>`,()=>{});
    const submit=modal.querySelector('button[type=submit]');submit.textContent=first?t('开始收功课','Start collecting'):t('保存','Save');
    modal.querySelector('form').onsubmit=async e=>{
      e.preventDefault();const f=new FormData(e.target);submit.disabled=true;submit.textContent=t('上传中…','Uploading…');
      try{if(a.hw?.auto==='old')a.hw.auto='new';await publishHw(a,String(f.get('skema')||'').trim(),[...modal.querySelector('[name=skemaFiles]').files]);
        modal.close();render();if(first)quizShare(a);else toast(t('已保存','Saved'));}
      catch(err){submit.disabled=false;submit.textContent=first?t('开始收功课','Start collecting'):t('保存','Save');
        modal.querySelector('#form-error').textContent=/function|schema|404|bucket/i.test(err.message)?t('要先在 Supabase 运行最新的 setup.sql','Run the latest setup.sql in Supabase first'):t('连不上云端，请再试一次。','Cannot reach the cloud. Try again.');}
    };
  }
  async function publishHw(a,skema,files){
    const c=data.classes.find(x=>x.id===a.classId),roster=hwRoster(a);
    const res=await StudyCloud.hwPublish({p_activity:a.id,p_class:c.id,p_level:c.grade,p_subject:c.subject||'',p_title:label(a),p_due:a.due||null,p_roster:roster,p_skema:skema});
    const hw=a.hw={...(a.hw||{}),id:res.id,open:true,skema,rosterSig:hwSig(a),publishedAt:a.hw?.publishedAt||new Date().toISOString()};delete hw.autoClosed;
    if(files.length){
      const names=[];
      for(const [i,f] of files.entries()){const b=await shrinkFile(f),n=`k/${res.id}/${Date.now()}-${i}.${b.ext}`;await StudyCloud.hwUpload(n,b.blob);names.push(n);}
      await StudyCloud.hwSet(res.id,{skema_files:names});hw.skemaFiles=names;
    }
    persist();
  }
  async function hwSetOpen(a,open){
    try{await StudyCloud.hwSet(a.hw.id,{open});a.hw.open=open;delete a.hw.autoClosed;persist();render();toast(open?t('学生又可以交了','Open for hand-in again'):t('已关闭，学生看不到这份了','Closed to students'));}
    catch{toast(t('连不上云端，请再试一次。','Cannot reach the cloud. Try again.'));}
  }
  /* Same rules as the practices: a deleted record or class closes it (restoring reopens), name list / title / due date follow the app. */
  async function tidyHomework(){
    if(!window.StudyCloud?.hwSet)return false;
    let changed=false;
    // Homework opens for hand-in by itself: new records unless unticked (a.online), older ones once somebody owes them.
    const year=Math.max(0,...data.classes.filter(c=>!c.archived).map(c=>c.year));
    if(StudyCloud.hwPublish)for(const a of data.activities.filter(a=>a.kind==='homework'&&!a.hw&&!a.quiz&&a.online!==false&&quizWanted(a)&&data.classes.find(c=>c.id===a.classId).year===year).sort((a,b)=>!!b.online-!!a.online)){
      const auto=a.online?'new':'old',roster=hwRoster({...a,hw:{auto}});if(!roster.length)continue;
      const c=data.classes.find(x=>x.id===a.classId);
      try{
        const res=await StudyCloud.hwPublish({p_activity:a.id,p_class:c.id,p_level:c.grade,p_subject:c.subject||'',p_title:label(a),p_due:a.due||null,p_roster:roster,p_skema:''});
        if(a.hw)continue;   // the teacher opened it by hand meanwhile
        a.hw={id:res.id,open:true,skema:'',auto,publishedAt:new Date().toISOString()};a.hw.rosterSig=JSON.stringify([roster,label(a),a.due||null]);changed=true;
      }catch{break;}
    }
    for(const a of data.activities.filter(a=>a.hw?.id)){
      const h=a.hw,ok=quizWanted(a)&&!(h.auto&&a.quiz);   // doing the online practice already counts as handing in
      try{
        if(h.open&&!ok){await StudyCloud.hwSet(h.id,{open:false});h.open=false;h.autoClosed=true;changed=true;continue;}
        if(!h.open&&h.autoClosed&&ok){await StudyCloud.hwSet(h.id,{open:true});h.open=true;delete h.autoClosed;changed=true;}
        if(!h.open)continue;
        const sig=hwSig(a);
        if(h.rosterSig!==sig){await StudyCloud.hwSet(h.id,{roster:hwRoster(a),title:label(a),due:a.due||null});h.rosterSig=sig;changed=true;}
      }catch{}
    }
    return changed;
  }
  /* Who handed in: fills 已交 (迟交 if the first hand-in came after the due date) for students not yet marked. */
  async function syncHomework(force=false){
    if(!window.StudyCloud?.hwSubs||(!force&&(modal.open||Date.now()-hwSyncAt<15000)))return;   // not while a window is open: the review keeps unsaved notes
    const list=data.activities.filter(a=>a.hw?.id&&!a.archived);if(!list.length)return;
    hwSyncAt=Date.now();
    let rows;try{rows=await StudyCloud.hwSubs(list.map(a=>a.hw.id));hwFailed=false;}catch{hwFailed=true;if(state.page==='marking'&&!modal.open)render();return;}
    let changed=false;
    for(const a of list)hwLive[a.id]={};
    for(const r of rows){
      const a=list.find(x=>x.hw.id===r.hw);if(!a||!a.students.includes(r.student_id))continue;
      hwLive[a.id][r.student_id]=r;
      if(!a.hw.subs?.includes(r.student_id)){(a.hw.subs||=[]).push(r.student_id);changed=true;}
      const res=a.results[r.student_id]||{status:'unrecorded'};
      if(['unrecorded','missing'].includes(res.status)){
        const first=r.history?.[0]?.submitted_at||r.submitted_at;
        C.updateResult(data,a.id,r.student_id,{status:a.due&&klDate(first)>a.due?'late':'submitted'});changed=true;
      }
    }
    if(changed)persist();
    if(['records','marking'].includes(state.page)&&!modal.open)render();else hwCount();
  }
  /* 批改功课 page: every class's hand-ins in one list. mk = what the page shows; ticks = rows chosen for passing together. */
  const mk={status:null,cls:'',act:'',ticks:new Set()};
  const hwEntries=()=>data.activities.filter(a=>a.hw?.id&&!a.archived&&data.classes.some(c=>c.id===a.classId&&!c.archived)).flatMap(a=>Object.values(hwLive[a.id]||{}).filter(r=>!student(r.student_id)?.archived).map(r=>({a,r})));
  const hwToRead=()=>hwEntries().filter(x=>x.r.status==='checked').length;
  function hwCount(){const el=document.querySelector('#marking-count'),n=hwToRead();if(el){el.textContent=n;el.hidden=!n;}}
  const hwSort=(p,q)=>HW_ORDER[p.r.status]-HW_ORDER[q.r.status]||(p.r.status==='pass'?-1:1)*p.r.submitted_at.localeCompare(q.r.submitted_at);
  const allRight=r=>r.status==='checked'&&!!r.feedback?.items?.length&&r.feedback.items.every(x=>x.ok);
  const classOf=a=>data.classes.find(c=>c.id===a.classId);
  const mkScope=()=>hwEntries().filter(x=>(!mk.cls||x.a.classId===mk.cls)&&(!mk.act||x.a.id===mk.act)).sort(hwSort);
  function markingPage(){
    const every=hwEntries();
    if(mk.cls&&!every.some(x=>x.a.classId===mk.cls))mk.cls='';
    if(mk.act&&!every.some(x=>x.a.id===mk.act&&(!mk.cls||x.a.classId===mk.cls)))mk.act='';
    const all=mkScope(),n=k=>all.filter(x=>x.r.status===k).length;
    const list=all.filter(x=>mk.status?x.r.status===mk.status:x.r.status!=='pass');
    const perfect=list.filter(x=>allRight(x.r)).map(x=>x.r.id);
    for(const id of mk.ticks)if(!perfect.includes(id))mk.ticks.delete(id);
    const uniq=(rows,f)=>[...new Map(rows.map(f)).entries()];
    const options=(items,cur,none)=>`<option value="">${none}</option>${items.map(([v,l])=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(l)}</option>`).join('')}`;
    const box=(k,foot)=>`<button type="button" class="sum-box mk-box ${k} ${mk.status===k?'on':''}" data-action="mk-status" data-k="${k}" aria-pressed="${mk.status===k}"><span>${hwState(k)}</span><b>${n(k)}</b><small>${foot}</small></button>`;
    const score=r=>{const it=r.feedback?.items||[],ok=it.filter(x=>x.ok).length;return it.length?`<span class="mk-score"><b class="ok">✓ ${ok}</b>${ok<it.length?` <b class="no">✗ ${it.length-ok}</b>`:''}</span>`:'';};
    const late=({a,r})=>a.due&&klDate(r.history?.[0]?.submitted_at||r.submitted_at)>a.due;
    const row=x=>{const {a,r}=x;return `<div class="mk-row">${perfect.includes(r.id)?`<label class="mk-tick"><input type="checkbox" data-mk="${esc(r.id)}" ${mk.ticks.has(r.id)?'checked':''} aria-label="${t('选','Select')} ${esc(fullName(r.student_id))}"></label>`:'<span class="mk-tick"></span>'}
      <button type="button" class="mk-open" data-action="mk-open" data-id="${esc(r.id)}"><span class="mk-name"><strong>${esc(fullName(r.student_id))}</strong><small>${esc(label(classOf(a)))} · ${esc(label(a))}</small></span>
      <span class="mk-when">${hwWhen(r.submitted_at)}${r.round>1?` · ${t(`第 ${r.round} 次`,`Try ${r.round}`)}`:''}${late(x)?` · <b class="hw-late">${t('迟交','Late')}</b>`:''}</span>${score(r)}<span class="hw-pill ${r.status}">${hwState(r.status)}</span></button></div>`;};
    const waiting=!hwSyncAt&&!!window.StudyCloud?.hwSubs&&data.activities.some(a=>a.hw?.id&&!a.archived);
    const SHOW=200;   // shortcut: only the first 200 rows are drawn; add paging if a filter is not enough
    const none=waiting?t('读取中…','Loading…'):!every.length?t('还没有学生网上交功课','No online hand-ins yet'):mk.status==='checked'?t('都看完了','All reviewed'):t('这里没有功课','Nothing here');
    return heading(t('批改功课','Marking'),t('全部班的功课都在这里。点一个学生就可以看，看完自动去下一个。','Every class in one place. Tap a student to review; the next one opens by itself.'),button(t('刷新','Refresh'),'hw-refresh'))
      +(hwFailed?`<p class="mk-note bad">${t('连不上云端，这里可能不是最新的。请按「刷新」。','Cannot reach the cloud, this may be out of date. Tap Refresh.')}</p>`:'')
      +`<div class="sum-row">${box('checked',t('Claude 改好了','Marked by Claude'))}${box('new',t('去 Claude 说「改功课」','Tell Claude: mark homework'))}${box('redo',t('等学生再交','Waiting for students'))}${box('pass',t('学生看得到评语','Students see the notes'))}</div>
      <div class="report-bar"><label>${t('班级','Class')}<select id="mk-class">${options(uniq(every,x=>[x.a.classId,label(classOf(x.a))]).sort((p,q)=>p[1].localeCompare(q[1])),mk.cls,t('全部班','All classes'))}</select></label>
      <label>${t('功课','Homework')}<select id="mk-act">${options(uniq(every.filter(x=>!mk.cls||x.a.classId===mk.cls).sort((p,q)=>q.a.date.localeCompare(p.a.date)),x=>[x.a.id,`${mk.cls?'':label(classOf(x.a))+' · '}${label(x.a)}`]),mk.act,t('全部功课','All homework'))}</select></label></div>
      ${perfect.length?`<div class="mk-bulk"><span>${t(`${perfect.length} 份全部答对`,`${perfect.length} all correct`)}</span>${button(mk.ticks.size===perfect.length?t('取消勾选','Clear'):t('全部勾选','Select all'),'mk-all','sm')}${button(t(`✓ 一次过关（${mk.ticks.size}）`,`✓ Pass together (${mk.ticks.size})`),'mk-pass','sm primary',mk.ticks.size?'':'disabled')}</div>`:''}
      <section class="card mk-list">${list.length?list.slice(0,SHOW).map(row).join('')+(list.length>SHOW?`<p class="help">${t(`还有 ${list.length-SHOW} 份没显示，请在上面选班级或功课。`,`${list.length-SHOW} more: pick a class or homework above.`)}</p>`:''):empty(none)}</section>`+footer();
  }
  async function passTicked(){
    const rows=hwEntries().map(x=>x.r).filter(r=>mk.ticks.has(r.id)&&allRight(r));if(!rows.length)return;
    app.querySelectorAll('[data-action=mk-pass],[data-action=mk-all],[data-mk]').forEach(b=>{b.disabled=true;});
    let done=0,again=0,failed=0;
    for(const r of rows)try{
      const out=await StudyCloud.hwReview(r.id,r.round,{status:'pass',reviewed_at:new Date().toISOString()});
      if(Array.isArray(out)&&!out.length)again++;else{r.status='pass';done++;}
    }catch{failed++;}
    mk.ticks.clear();render();
    toast([t(`${done} 份过关`,`${done} passed`),again&&t(`${again} 份学生刚重新交，请再看`,`${again} just handed in again`),failed&&t(`${failed} 份没成功，请再试一次`,`${failed} failed, try again`)].filter(Boolean).join(' · '));
    if(again||failed)syncHomework(true);
  }
  function hwBar(a){
    if(!a.hw)return '';
    const subs=Object.values(hwLive[a.id]||{}),n=k=>subs.filter(x=>x.status===k).length;
    const parts=[t(`${subs.length} 人交了`,`${subs.length} handed in`),n('checked')&&`<b>${n('checked')} ${hwState('checked')}</b>`,n('new')&&`${n('new')} ${hwState('new')}`,n('redo')&&`${n('redo')} ${hwState('redo')}`,n('pass')&&`${n('pass')} ${hwState('pass')}`].filter(Boolean).join(' · ');
    return `<div class="quiz-bar hw-bar"><span>📷 ${t('收功课','Hand-in')} · ${a.hw.open?parts:t('已关闭','Closed')}</span>${subs.length?button(t('看功课','Review'),'hw-review','sm primary'):''}${button(t('学生网址','Student link'),'hw-share','sm')}${button(a.hw.open?t('关闭','Close'):t('重新打开','Reopen'),'hw-toggle','sm')}${button(t('刷新','Refresh'),'hw-refresh','sm')}</div>`;
  }
  function hwTag(a,sid){
    const r=hwLive[a.id]?.[sid];if(!r)return '';
    return `<button type="button" class="hw-tag ${r.status}" data-action="hw-review" data-sid="${esc(sid)}">📷 ${hwState(r.status)}${r.round>1?t(` · 第 ${r.round} 次`,` · try ${r.round}`):''}</button>`;
  }
  const hwWhen=iso=>new Date(iso).toLocaleString(state.lang==='en'?'en-GB':'zh-CN',{timeZone:'Asia/Kuala_Lumpur',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  function hwFiles(files,ink){
    return `<div class="hw-files">${(files||[]).map((n,i)=>/\.pdf$/i.test(n)?`<a class="hw-pdf" href="${esc(StudyCloud.hwFile(n,true))}" target="_blank" rel="noopener">📄 PDF ${i+1}</a>`:`<a href="${esc(StudyCloud.hwFile(n,true))}" target="_blank" rel="noopener" data-page-no="${i}">${LumiInk.photo(StudyCloud.hwFile(n),ink,i,t(`第 ${i+1} 页`,`Page ${i+1}`))}</a>`).join('')}</div>`;
  }
  const HW_ORDER={checked:0,new:1,redo:2,pass:3};
  /* entries(): the {a,r} rows to go through (one homework, or the 批改功课 list); curId: the hand-in to open first. */
  async function hwReview(title,entries,curId,filter=null){
    if(modal.open)modal.close();
    showModal(esc(title),`<div class="full" id="hw-review"><p class="help">${t('读取中…','Loading…')}</p></div>`,()=>{});
    modal.classList.add('wide');modal.addEventListener('close',()=>{modal.classList.remove('wide');render();},{once:true});
    modal.querySelector('.modal-actions').hidden=true;
    modal.querySelector('form').onsubmit=e=>e.preventDefault();
    let cur=curId||null;
    const subs=()=>entries().sort(hwSort);
    const shown=()=>subs().filter(x=>!filter||x.r.status===filter);
    const at=(l,r)=>l.findIndex(x=>x.r.id===r.id);
    const draw=()=>{
      const box=modal.querySelector('#hw-review');if(!box)return;
      const all=subs(),list=shown();
      const {a,r}=list.find(x=>x.r.id===cur)||list[0]||{};cur=r?.id||null;
      const chip=(k,txt,n)=>`<button type="button" class="hw-chip ${filter===k?'on':''}" data-filter="${k||''}">${txt} <b>${n}</b></button>`;
      let html=`<div class="hw-chips">${chip(null,t('全部','All'),all.length)}${['checked','new','redo','pass'].map(k=>chip(k,hwState(k),all.filter(x=>x.r.status===k).length)).join('')}</div>`;
      if(!r){box.innerHTML=html+`<p class="help">${t('这里没有功课。','Nothing here.')}</p>`;bind(box,null);return;}
      if(!r.full&&StudyCloud.hwSub){   // the list only has the scores; the notes, writing and earlier hand-ins come when a student is opened
        box.innerHTML=html+`<p class="help">${t('读取中…','Loading…')}</p>`;bind(box,null);
        StudyCloud.hwSub(r.id).then(x=>{if(!x)throw Error('gone');Object.assign(r,x,{full:true});if(cur===r.id)draw();}).catch(()=>{const p=box.querySelector('p.help');if(cur===r.id&&p)p.textContent=t('连不上云端，请关掉再打开一次。','Cannot reach the cloud. Close and open again.');});
        return;
      }
      const fb=r.feedback||{},items=fb.items||[],i=at(list,r);
      const first=r.history?.[0]?.submitted_at||r.submitted_at,late=a.due&&klDate(first)>a.due;
      html+=`<div class="hw-who"><div><strong>${esc(fullName(r.student_id))}</strong><small>${esc(label(classOf(a)))} · ${esc(label(a))}</small><small>${r.round>1?t(`第 ${r.round} 次（订正）`,`Try ${r.round} (correction)`)+' · ':''}${hwWhen(r.submitted_at)} ${t('交','handed in')}${late?` · <b class="hw-late">${t('迟交','Late')}</b>`:''}</small></div><span class="hw-pill ${r.status}">${hwState(r.status)}</span></div>
        <div class="hw-body">${hwFiles(r.files,fb.ink)}
        <div class="hw-side"><div class="hw-fb">${r.status==='new'&&!items.length?`<p class="help">${t('Claude 还没改。可以叫 Claude「改功课」，或者自己写评语直接过关／退回。','Claude has not marked this yet. Ask Claude to mark homework, or write your own note and pass / send back.')}</p>`:''}
          ${items.length?`<div class="hw-items">${items.map((it,k)=>`<div class="hw-item"><button type="button" class="hw-ok ${it.ok?'yes':'no'}" data-ok="${k}" aria-label="${it.ok?t('对','Right'):t('错','Wrong')}">${it.ok?'✓':'✗'}</button><b>${esc(it.q||k+1)}</b><input data-note="${k}" value="${esc(it.note||'')}" placeholder="${t('评语','Note')}"></div>`).join('')}</div>`:''}
          <label class="form-field">${t('总评（学生会看到）','Overall note (students see this)')}<textarea data-summary rows="3">${esc(fb.summary||'')}</textarea></label>
          ${fb.skema==='claude'?`<small class="help">${t('答案是 Claude 自己算的，请看一下对不对。','Claude worked out these answers itself; please check them.')}</small>`:''}</div><div class="hw-actions"><button type="button" class="btn" data-decide="redo">↺ ${t('退回订正','Send back')}</button><button type="button" class="btn primary" data-decide="pass">✓ ${t('过关','Pass')}</button></div></div></div>
        ${(r.history||[]).length?`<details class="hw-old"><summary>${t('之前交的','Earlier hand-ins')}</summary>${r.history.map(h=>`<p class="help">${t(`第 ${h.round} 次`,`Try ${h.round}`)} · ${hwWhen(h.submitted_at)}${h.feedback?.summary?` · ${esc(h.feedback.summary)}`:''}</p>${hwFiles(h.files,h.feedback?.ink)}`).join('')}</details>`:''}
        <div class="hw-nav"><button type="button" class="btn sm" data-step="-1" ${i<=0?'disabled':''}>← ${t('上一份','Previous')}</button><span>${i+1} / ${list.length}</span><button type="button" class="btn sm" data-step="1" ${i>=list.length-1?'disabled':''}>${t('下一份','Next')} →</button></div>`;
      box.innerHTML=html;bind(box,r);
    };
    const collect=(box,r)=>{
      const fb={...(r.feedback||{})},items=(fb.items||[]).map((it,k)=>({...it,note:box.querySelector(`[data-note="${k}"]`)?.value.trim()??it.note}));
      return {...fb,items,summary:box.querySelector('[data-summary]').value.trim()};
    };
    const bind=(box,r)=>{
      box.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter||null;cur=null;draw();});
      if(!r)return;
      box.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{r.feedback={...collect(box,r)};const it=r.feedback.items[b.dataset.ok];it.ok=!it.ok;draw();});
      box.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{const l=shown();r.feedback&&(r.feedback=collect(box,r));cur=l[at(l,r)+Number(b.dataset.step)]?.r.id;draw();});
      box.querySelectorAll('.hw-body [data-page-no]').forEach(el=>el.onclick=e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();write(Number(el.dataset.pageNo));});
      const write=start=>{let live=r,wrote=false;
        LumiInk.open({files:r.files.map((n,i)=>({src:StudyCloud.hwFile(n),i,pdf:/\.pdf$/i.test(n)})).filter(f=>!f.pdf),start,ink:r.feedback?.ink,title:fullName(r.student_id),en:state.lang==='en',
          save:async ink=>{
            const put=()=>StudyCloud.hwReview(live.id,live.round,{feedback:live.feedback},live.status);
            live.feedback={...collect(box,live),ink};wrote=true;
            if((await put()).length)return;
            // it changed in the cloud meanwhile: Claude marked it (keep those notes, add the writing), or the student handed in again
            const now=await StudyCloud.hwSub(r.id);
            if(!now||now.round!==r.round){toast(t('学生刚刚重新交了，请看新的那一份','The student just handed in again; please open the new one'));await syncHomework(true);throw Object.assign(Error('gone'),{gone:true});}
            live=r;Object.assign(r,now,{full:true,feedback:{...(now.feedback||{}),ink}});draw();
            if(!(await put()).length)throw Error('changed');
          },
          closed:()=>{if(wrote)draw();}});
      };
      box.querySelectorAll('[data-decide]').forEach(b=>b.onclick=async()=>{
        const status=b.dataset.decide,feedback=collect(box,r);
        if(status==='redo'&&!feedback.summary&&!feedback.items.some(x=>!x.ok||x.note)&&!LumiInk.has(feedback.ink)){box.querySelector('[data-summary]').focus();toast(t('退回时写一句要订正什么','Say what to correct'));return;}
        const l=shown(),next=l[at(l,r)+1]?.r.id;
        box.querySelectorAll('[data-decide]').forEach(x=>x.disabled=true);
        try{const out=await StudyCloud.hwReview(r.id,r.round,{status,feedback,reviewed_at:new Date().toISOString()});
          if(Array.isArray(out)&&!out.length){toast(t('学生刚刚重新交了，请再看一次','The student just handed in again; please look again'));await syncHomework(true);draw();return;}
          Object.assign(r,{status,feedback});hwCount();toast(status==='pass'?t(`${fullName(r.student_id)} 过关`,`${fullName(r.student_id)} passed`):t('已退回，学生会看到要订正','Sent back for correction'));
          cur=next||r.id;draw();box.closest('dialog').scrollTop=0;}
        catch{box.querySelectorAll('[data-decide]').forEach(x=>x.disabled=false);toast(t('连不上云端，请再试一次。','Cannot reach the cloud. Try again.'));}
      });
    };
    await syncHomework(true);draw();
  }
  async function hwKey(){
    if(modal.open)modal.close();
    showModal(t('Claude 改功课钥匙','Claude marking key'),`<div class="full" id="hw-key"><p class="help">${t('产生一把新钥匙给 Claude 改功课用。旧钥匙会马上失效。钥匙只显示这一次，不要给别人。','Make a new key for Claude to mark homework. The old key stops working. The key is shown only once; keep it private.')}</p></div>`,()=>{});
    const submit=modal.querySelector('button[type=submit]');submit.textContent=t('产生钥匙','Make key');
    modal.querySelector('form').onsubmit=async e=>{
      e.preventDefault();
      if(submit.dataset.key){const box=modal.querySelector('.quiz-link');if(navigator.clipboard?.writeText)navigator.clipboard.writeText(submit.dataset.key).then(()=>{modal.close();toast(t('已复制钥匙','Key copied'));},()=>{box.focus();box.select();});else{box.focus();box.select();}return;}
      submit.disabled=true;
      try{const key=await StudyCloud.hwNewKey();submit.dataset.key=key;submit.disabled=false;submit.textContent=t('复制钥匙','Copy key');
        modal.querySelector('#hw-key').innerHTML=`<p class="help">${t('复制下面这串，贴给 Claude，说「这是改功课钥匙」。只需要给一次。','Copy this and paste it to Claude: “this is the marking key”. Only needed once.')}</p><input class="quiz-link" value="${esc(key)}" readonly>`;}
      catch{submit.disabled=false;modal.querySelector('#form-error').textContent=t('要先在 Supabase 运行最新的 setup.sql','Run the latest setup.sql in Supabase first');}
    };
  }
  /* 每题统计 (online practice step 3, 2026-12-06): for each question, who got it wrong and how often; the Neon Dash switch;
     the Neon Dash challenge leaderboard. The wrong counts come from lumi_quiz_progress.wrong (both ways of answering count). */
  async function quizDetail(a){
    if(modal.open)modal.close();
    showModal(esc(label(a)),`<div class="full" id="quiz-detail"><p class="help">${t('读取中…','Loading…')}</p></div>`,()=>{});
    const submit=modal.querySelector('button[type=submit]');submit.textContent=t('关闭','Close');
    modal.querySelector('.modal-actions [data-action=close-modal]').hidden=true;
    modal.querySelector('form').onsubmit=e=>{e.preventDefault();modal.close();};
    let detail=null,best=null;
    await syncQuizzes(true);
    try{detail=await StudyCloud.quizDetail(a.quiz.id);}catch{}
    try{best=await StudyCloud.runBest([a.quiz.id]);}catch{best=null;}
    const box=modal.querySelector('#quiz-detail');if(!box)return;
    const draw=()=>{box.innerHTML=quizDetailHtml(a,detail,best);
      box.querySelector('[data-run]').onclick=async e=>{
        const want=a.quiz.run===false;e.currentTarget.disabled=true;
        try{await StudyCloud.quizSetRun(a.quiz.id,want);if(want)delete a.quiz.run;else a.quiz.run=false;persist();render();draw();
          toast(want?t('学生可以用游戏来做了','Games are on'):t('已关掉游戏，学生只能普通作答','Games are off: normal answering only'));}
        catch{e.currentTarget.disabled=false;toast(t('要先在 Supabase 运行最新的 setup.sql','Run the latest setup.sql in Supabase first'));}
      };};
    draw();
  }
  function quizDetailHtml(a,detail,best){
    const live=quizLive[a.id]||{},ids=a.students.filter(id=>student(id));
    const name=id=>{const s=student(id);return s?[s.en,s.name].filter(Boolean).join(' '):'?';};
    const rows=ids.map(id=>({id,p:live[id]})).filter(x=>x.p);
    const done=rows.filter(x=>x.p.done).length,ran=rows.filter(x=>x.p.via?.includes('run')).length,lift=rows.filter(x=>x.p.via?.includes('floor')).length,beat=rows.filter(x=>x.p.via?.includes('roach')).length,last=rows.filter(x=>x.p.via?.includes('lift')).length,plain=rows.filter(x=>x.p.via?.includes('quiz')).length;
    const runOn=a.quiz.run!==false;
    let html=`<div class="quiz-run-row"><div><strong>🏃🪳🛗 ${t('用游戏来做（霓虹冲刺、节拍打蟑螂、末班电梯）','Do it as a game (Neon Dash, Roach Beat, Last Lift)')}</strong><small>${runOn?t('开着：学生可以选游戏或普通作答','On: students choose a game or normal answering'):t('关着：学生只能普通作答','Off: normal answering only')}</small></div><button type="button" class="btn sm ${runOn?'':'primary'}" data-run>${runOn?t('关掉','Turn off'):t('打开','Turn on')}</button></div>`;
    html+=`<p class="help">${t(`全班 ${ids.length} 人 · ${done} 人完成`,`${ids.length} students · ${done} finished`)}${ran||plain||lift||beat||last?t(` · 🏃 霓虹冲刺 ${ran} 人 · ${lift?`🧸 第 13 楼 ${lift} 人 · `:''}${beat?`🪳 节拍打蟑螂 ${beat} 人 · `:''}${last?`🛗 末班电梯 ${last} 人 · `:''}📝 普通作答 ${plain} 人`,` · 🏃 Neon Dash ${ran} · ${lift?`🧸 Floor 13 ${lift} · `:''}${beat?`🪳 Roach Beat ${beat} · `:''}${last?`🛗 Last Lift ${last} · `:''}📝 normal ${plain}`):''}</p>`;
    const qs=detail?.questions||[],keys=detail?.answers||[],n=a.quiz.count||qs.length;
    if(!rows.length)html+=`<p class="help">${t('还没有学生开始做。','No one has started yet.')}</p>`;
    else{
      const stat=[...Array(n)].map((_,i)=>{
        const wrongs=rows.map(x=>({id:x.id,n:Number(x.p.per?.[i]||0)})).filter(x=>x.n>0).sort((p,q)=>q.n-p.n);
        const passed=rows.filter(x=>x.p.done||x.p.step>i).length,stuck=rows.filter(x=>!x.p.done&&x.p.step===i).length;
        const tries=wrongs.reduce((s,x)=>s+x.n,0),reached=passed+stuck;
        return {i,wrongs,passed,stuck,tries,reached,share:reached?wrongs.length/reached:0};
      });
      const hard=new Set(stat.filter(x=>x.share>=0.25).sort((p,q)=>q.share-p.share||q.tries-p.tries).slice(0,Math.min(3,Math.max(1,Math.floor(n/3)))).map(x=>x.i));   // at most a third of the questions, and only if a quarter got it wrong
      const answer=i=>{const k=keys[i],q=qs[i];if(!k)return '';if(k.type==='fill')return (k.accept||[]).join(' / ');return (k.answer||[]).map(n=>q?.options?.[n-1]??n).join('、');};
      html+=`<h3 class="quiz-stat-head">${t('每一题','Each question')}<small>${t('红条＝答错过的人占多少','Red bar = share who got it wrong at least once')}</small></h3><ol class="quiz-stats">${stat.map(x=>{
        const q=qs[x.i],pct=Math.round(x.share*100);
        return `<li class="${hard.has(x.i)?'hard':''}"><div class="quiz-stat-q"><span>${q?esc(q.text):t(`第 ${x.i+1} 题`,`Question ${x.i+1}`)}</span>${hard.has(x.i)?`<b class="quiz-hard">${t('较难','Hard')}</b>`:''}</div>${answer(x.i)?`<small class="quiz-stat-a">${t('答案','Answer')}：${esc(answer(x.i))}</small>`:''}
          <div class="quiz-stat-bar"><i style="width:${pct}%"></i></div>
          <small class="quiz-stat-n">${x.reached?t(`${x.wrongs.length}/${x.reached} 人答错过（共错 ${x.tries} 次）`,`${x.wrongs.length}/${x.reached} got it wrong (${x.tries} wrong tries)`):t('还没有人做到这题','No one has reached this yet')}${x.stuck?t(` · ${x.stuck} 人卡在这题`,` · ${x.stuck} stuck here`):''}</small>
          ${x.wrongs.length?`<details><summary>${t('谁答错','Who got it wrong')}</summary><p class="quiz-stat-names">${x.wrongs.map(w=>`${esc(name(w.id))}${w.n>1?` <b>×${w.n}</b>`:''}`).join('<br>')}</p></details>`:''}</li>`;}).join('')}</ol>`;
    }
    html+=`<h3 class="quiz-stat-head">🏆 ${t('霓虹冲刺排行榜','Neon Dash leaderboard')}<small>${t('挑战模式（做完功课后再跑）的最高金币','Best coins in challenge runs (after the homework is done)')}</small></h3>`;
    if(best===null)html+=`<p class="help">${t('要先在 Supabase 运行最新的 setup.sql 才看得到。','Run the latest setup.sql in Supabase to see this.')}</p>`;
    else{
      const list=best.filter(b=>ids.includes(b.student_id)),top=list.filter(b=>b.best>0).sort((p,q)=>q.best-p.best);
      html+=top.length?`<ol class="quiz-board">${top.map(b=>`<li><span>${esc(name(b.student_id))}</span><b>${b.best}</b><small>${t(`跑了 ${b.runs} 次`,`${b.runs} runs`)}</small></li>`).join('')}</ol>`:`<p class="help">${t('还没有人玩挑战模式。','No challenge runs yet.')}</p>`;
      const runs=list.reduce((s,b)=>s+b.runs,0);if(runs)html+=`<p class="help">${t(`全班一共跑了 ${runs} 次`,`${runs} runs in total`)}</p>`;
    }
    return html;
  }
  /* Names only, one per line, ready to paste into WhatsApp or Excel. */
  const HW_GROUPS={done:['submitted','late','makeup'],owe:['missing','incomplete'],missing:['missing'],incomplete:['incomplete'],unrecorded:['unrecorded']};
  function copyNames(group){
    const a=selectedActivity(),want=HW_GROUPS[group];if(!a||!want)return;
    const names=a.students.map(student).filter(Boolean).filter(s=>want.includes(a.results[s.id]?.status||'unrecorded')).map(s=>[s.en,s.name].filter(Boolean).join(' '));
    if(!names.length){toast(t('没有名字','No names'));return;}
    copyText(names.join('\n'),t(`已复制 ${names.length} 个名字`,`Copied ${names.length} names`),t('名单','Names'));
  }
  /* Clipboard, or (blocked/old browser) a box the teacher copies by hand. */
  function copyText(text,done,title){
    const fallback=()=>{showModal(title,`<textarea class="full" rows="${Math.min(12,text.split('\n').length+1)}" readonly>${esc(text)}</textarea>`,()=>{});modal.querySelector('button[type=submit]').hidden=true;const box=modal.querySelector('textarea');box?.focus();box?.select();};
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>toast(done),fallback);else fallback();
  }
  /* 班级报告 → tab-separated text that pastes straight into Excel / WPS columns. */
  function reportTsv(rows){
    const n=v=>v===null||v===undefined?'':Math.round(v);
    return [[t('学生','Student'),t('编号','Code'),t('交了','Handed in'),t('功课总数','Homework'),t('交功课率 %','Hand-in %'),t('欠','Owed'),t('考试平均 %','Exam avg %'),t('最近考试 %','Latest %'),t('进步','Change')].join('\t'),
      ...rows.map(r=>[[r.s.en,r.s.name].filter(Boolean).join(' '),r.s.code,r.done,r.total,n(r.rate),r.owed,n(r.avg),n(r.last),r.trend===null?'':Math.round(r.trend)].join('\t'))].join('\n');
  }
  function homeworkButtons(id,status,name){
    return `<div class="homework-buttons" role="group" aria-label="${esc(name)} ${t('功课状态','Homework status')}">${['submitted','missing','late','incomplete',...(status==='makeup'?['makeup']:[])].map(v=>`<button type="button" class="hw-state ${v}" data-action="homework-status" data-id="${id}" data-status="${v}" aria-pressed="${status===v}">${statusText(v)}</button>`).join('')}<button type="button" class="hw-reset" data-action="homework-status" data-id="${id}" data-status="unrecorded" aria-label="${esc(name)} ${t('清除状态，恢复未记录','Reset to unrecorded')}" title="${t('恢复未记录','Reset to unrecorded')}">↺</button></div>`;
  }
  function examButtons(id,status,name,score){
    return `<div class="exam-buttons" role="group" aria-label="${esc(name)} ${t('考试状态','Exam status')}"><span class="exam-indicator ${status==='recorded'?'recorded':''}" role="status">${status==='recorded'?'✓ ':''}${statusText(status)}</span><button type="button" class="hw-state absent" data-action="exam-status" data-id="${id}" data-status="${status==='absent'?'unrecorded':'absent'}" aria-pressed="${status==='absent'}">${t('缺席','Absent')}</button></div>`;
  }
  function studentNameLines(s){
    const raw=String(s.name||'').trim(),match=raw.match(/[\u3400-\u9fff]/);
    const chinese=match?raw.slice(match.index).trim():'';
    const english=String(match?(raw.slice(0,match.index).trim()||s.en||''):raw).trim();
    return `${english?`<span class="name-english">${esc(english)}</span>`:''}${chinese?`<span class="name-chinese">${esc(chinese)}</span>`:''}${!english&&!chinese?esc(raw):''}`;
  }
  function recordDate(){
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const month=Number(parts.find(p=>p.type==='month').value),day=Number(parts.find(p=>p.type==='day').value),year=cls()?.year||state.year;
    const capped=Math.min(day,new Date(year,month,0).getDate());
    return `${year}-${String(month).padStart(2,'0')}-${String(capped).padStart(2,'0')}`;
  }
  function recordRow(a,id,i){
    const s=student(id),r=a.results[id]||{status:'unrecorded',score:null,note:''},opts=a.kind==='homework'?['unrecorded','submitted','missing','late','incomplete','makeup']:['unrecorded','recorded','absent'];
    return `<tr data-student-row="${id}"><td class="tiny muted" data-label="#">${String(i+1).padStart(2,'0')}</td><td data-label="${t('学生','Student')}"><div class="row">${avatar(s,i)}<button class="student-name" data-action="student" data-id="${id}">${studentNameLines(s)}<small>${esc(s.code)}${s.archived?` · ${t('已归档','Archived')}`:''}</small></button></div></td>
      <td data-label="${t('状态','Status')}">${a.kind==='homework'?homeworkButtons(id,r.status,label(s))+quizTag(a,id)+hwTag(a,id):examButtons(id,r.status,label(s),r.score)}</td>${a.kind==='homework'?'':`<td data-label="${t('得分','Score')} / ${a.max}"><input class="score" inputmode="decimal" type="number" min="0" max="${a.max}" step="any" value="${r.score??''}" data-result="score" data-sid="${id}" aria-label="${esc(label(s))} ${t('分数','score')}"></td><td class="small muted" data-label="%" data-pct="${id}">${percent(C.pct(r,a))}</td>`}<td data-label="${t('备注','Note')}"><details class="row-note"><summary>${r.note?t('查看备注','View note'):t('+备注','+Note')}</summary><input class="note-input" value="${esc(r.note)}" placeholder="${t('添加备注…','Add a note…')}" data-result="note" data-sid="${id}" aria-label="${esc(label(s))} ${t('备注','notes')}"></details></td><td><button class="icon-btn" data-action="history" data-id="${id}" aria-label="${t('查看修改历史','View history')}">${icon('clock')}</button></td></tr>`;
  }
  function studentList(){
    const list=roster().filter(s=>`${s.name} ${s.en} ${s.code}`.toLowerCase().includes(state.search.toLowerCase()));
    const e=latest(),es=C.examStats(e),dups=C.findDuplicates(data).length,lost=classless().length;
    return heading(t('学生','Students'),t('点名字看他的功课和成绩。','Tap a name to see homework and exams.'),(lost?button(t(`${lost} 位没有班级`,`${lost} without a class`),'classless','','',''):'')+(dups?button(t(`${dups} 组可能重复`,`${dups} possible duplicates`),'find-dups','','',''):'')+button(t('添加学生','Add student'),'add-student','primary','','plus'))+classStrip()+
      `<div class="filters"><input class="search" id="student-search" placeholder="${t('搜索姓名或学生编号…','Search name or student code…')}" value="${esc(state.search)}" aria-label="${t('搜索学生','Search students')}"></div><section class="card"><div class="table-wrap"><table><thead><tr><th>${t('学生','Student')}</th><th>${t('标签','Tag')}</th><th>${t('功课完成率','Completion')}</th><th>${t('未交','Missing')}</th><th>${t('最近考试','Latest exam')}</th><th>${t('本场排名','Exam rank')}</th><th></th></tr></thead><tbody>${list.map((s,i)=>{const stats=stat(s.id),p=e?C.pct(e.results[s.id],e):null;return `<tr><td><div class="row">${avatar(s,i)}<button class="student-name" data-action="student" data-id="${s.id}">${studentNameLines(s)}<small>${esc(s.code)}</small></button></div></td><td>${s.tag?badge(s.tag==='focus'?t('需要关注','Needs attention'):s.tag==='new'?t('新生','New student'):s.tag,s.tag==='focus'?'red':''): '—'}</td><td>${percent(stats.rate)}</td><td>${stats.missing?badge(stats.missing,'red'):'—'}</td><td>${percent(p)}</td><td>${es.rank[s.id]?`${es.rank[s.id]} / ${es.count}`:'—'}</td><td>${button(t('查看档案','View profile'),'student','sm',`data-id="${s.id}"`)}</td></tr>`;}).join('')}</tbody></table></div>${!list.length?empty(t('没有匹配的学生','No matching students')):''}</section>`+footer();
  }
  /* ---------- Student report & class report (one period filter: full year or one month, state.month) ---------- */
  const inPeriod=a=>!state.month||a.date.slice(5,7)===state.month;
  const MONTHS_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function monthSelect(){return `<select id="period-month" aria-label="${t('时间','Period')}"><option value="">${t(`${state.year} 全年`,`Full year ${state.year}`)}</option>${MONTHS_EN.map((en,i)=>{const m=String(i+1).padStart(2,'0');return `<option value="${m}" ${state.month===m?'selected':''}>${t(`${i+1} 月`,en)}</option>`;}).join('')}</select>`;}
  const hwOf=sid=>acts('homework').filter(a=>inPeriod(a)&&a.students.includes(sid));
  const examsOf=(sid,kind='all')=>acts().filter(a=>a.kind!=='homework'&&inPeriod(a)&&(kind==='all'||a.kind===kind)&&a.students.includes(sid));
  const scoresOf=sid=>examsOf(sid).map(a=>C.pct(a.results[sid],a)).filter(v=>v!==null);
  /* One square per homework, coloured by status; tap one to open that homework. */
  const hwDots=(sid,list)=>`<div class="hw-dots">${list.map(a=>{const st=a.results[sid]?.status||'unrecorded';return `<button class="hw-dot ${st}" data-action="open-activity" data-id="${a.id}" title="${esc(label(a))} · ${a.date.slice(5).replace('-','/')} · ${statusText(st)}" aria-label="${esc(label(a))}: ${statusText(st)}"></button>`;}).join('')}</div>`;
  const hwLegend=()=>`<div class="legend st-legend">${['submitted','late','missing','incomplete','unrecorded'].map(k=>`<span><i class="${k}"></i>${statusText(k)}</span>`).join('')}</div>`;
  const trendTag=d=>d===null?'<span class="muted">—</span>':`<span class="trend ${d>0?'up':d<0?'down':''}">${d>0?'↑':d<0?'↓':'→'} ${Math.abs(Math.round(d))}</span>`;
  const isFail=p=>p!=null&&p<data.settings.pass,pctF=p=>isFail(p)?`<span class="fail">${percent(p)}</span>`:percent(p);
  const sumBox=(title,value,foot='',tone='')=>`<div class="sum-box ${tone}"><span>${title}</span><b>${value}</b><small>${foot}</small></div>`;
  const section=(key,title,count,body)=>`<details class="card report-sec" data-sec="${key}" ${(state.secs||{hw:true})[key]?'open':''}><summary><h2>${title}</h2>${count!==''?`<span class="sec-count">${count}</span>`:''}</summary><div class="sec-body">${body}</div></details>`;
  function studentPage(){
    const s=student(state.studentId);if(!s)return studentList();
    const mine=classes().filter(c=>c.students.includes(s.id)),stats=stat(s.id),hw=hwOf(s.id);
    const kind=state.examFilter||'all',ex=examsOf(s.id,kind),scored=ex.map(a=>[a,C.pct(a.results[s.id],a)]).filter(x=>x[1]!==null),last=scored.at(-1);
    const owedList=hw.filter(a=>C.owed(a.results[s.id]?.status)),quizzes=hw.filter(a=>a.quiz);
    const goals=data.goals.filter(g=>!g.archived&&g.classId===state.classId&&g.studentId===s.id);
    const hwBody=hw.length?`${hwDots(s.id,hw)}${hwLegend()}${owedList.length?`<p class="sec-sub">${t('欠的功课','Owed homework')}</p><ul class="owed-list">${owedList.map(a=>`<li><button class="text-link" data-action="open-activity" data-id="${a.id}">${esc(label(a))}</button><span class="muted">${a.date.slice(5).replace('-','/')}${a.due?t(` · 截止 ${a.due.slice(5).replace('-','/')}`,` · due ${a.due.slice(5).replace('-','/')}`):''}</span>${badge(statusText(a.results[s.id]?.status),'red')}<button class="btn sm soft" data-action="student-hw-done" data-aid="${a.id}" data-id="${s.id}">✓ ${t('已交','Handed in')}</button></li>`).join('')}</ul>`:`<p class="help ok-line">✓ ${t('没有欠功课','Nothing owed')}</p>`}`:empty(t('这段时间没有功课','No homework in this period'));
    const exBody=`<div class="row between sec-tools"><span class="help">${t('紫色是这位学生，青色虚线是班级平均','Purple: this student · teal dashes: class average')}</span><select id="exam-filter" aria-label="${t('考试类型','Exam type')}">${['all','tuition','school','quiz'].map(k=>`<option value="${k}" ${kind===k?'selected':''}>${k==='all'?t('全部考试','All exams'):typeName(k)}</option>`).join('')}</select></div>
      ${ex.length?`${studentExamChart(s.id,ex.slice(-12),kind)}<div class="table-wrap"><table class="report-table"><thead><tr><th>${t('日期','Date')}</th><th>${t('考试','Exam')}</th><th>${t('分数','Score')}</th><th>%</th><th>${t('班平均','Class avg')}</th><th>${t('排名','Rank')}</th></tr></thead><tbody>${[...ex].reverse().map(a=>{const r=a.results[s.id],p=C.pct(r,a),es=C.examStats(a);
        return `<tr><td class="muted">${a.date.slice(5).replace('-','/')}</td><td>${esc(label(a))}<div class="tiny muted">${typeName(a.kind)}</div></td><td>${r?.status==='absent'?badge(statusText('absent'),'red'):r?.score??'—'}${r?.score!=null&&r?.status!=='absent'?`<span class="muted"> / ${a.max}</span>`:''}</td><td><strong>${pctF(p)}</strong></td><td class="muted">${percent(es.average)}</td><td class="muted">${es.rank[s.id]?`${es.rank[s.id]} / ${es.count}`:'—'}</td></tr>`;}).join('')}</tbody></table></div>`:empty(t('这段时间没有考试','No exams in this period'))}`;
    const qBody=quizzes.length?`<ul class="owed-list">${quizzes.map(a=>`<li><button class="text-link" data-action="open-activity" data-id="${a.id}">${esc(label(a))}</button><span class="muted">${a.quiz.count} ${t('题','Q')}</span>${quizTag(a,s.id)||`<small class="quiz-tag">${t('还没开始','Not started')}</small>`}</li>`).join('')}</ul>`:empty(t('这段时间没有线上练习','No online practice in this period'));
    return `<button class="text-link back" data-page="students">${icon('back')}${t('全部学生','All students')}</button><div class="page-heading"><div class="student-header">${avatar(s)}<div><h1>${studentNameLines(s)}</h1><p>${esc(s.code)} · ${state.year}</p></div></div><div class="row">${button(t('编辑资料','Edit profile'),'edit-student','','','edit')}${button(t('新增目标','New goal'),'add-goal','primary','','plus')}</div></div>
      <div class="report-bar"><label>${t('科目','Subject')}<select id="student-class">${mine.map(c=>`<option value="${c.id}" ${c.id===state.classId?'selected':''}>${esc(label(c))}</option>`).join('')}</select></label><label>${t('时间','Period')}${monthSelect()}</label></div>
      <div class="sum-row">${sumBox(t('功课交了','Handed in'),stats.total?`${stats.done}<small> / ${stats.total}</small>`:'—',stats.rate===null?'':t(`交功课率 ${percent(stats.rate)}`,`${percent(stats.rate)} handed in`))}${sumBox(t('欠功课','Owed'),`${stats.missing}<small> ${t('份','')}</small>`,stats.missing?t('点下面的方格看是哪份','See the squares below'):'',stats.missing?'bad':'good')}${sumBox(t('最近考试','Latest exam'),last?percent(last[1]):'—',last?esc(label(last[0])):'',last&&isFail(last[1])?'bad':'')}${sumBox(t('考试平均','Exam average'),percent(C.average(scored.map(x=>x[1]))),scored.length?t(`共 ${scored.length} 次`,`${scored.length} exams`):'',isFail(C.average(scored.map(x=>x[1])))?'bad':'')}</div>
      ${section('hw',t('功课','Homework'),hw.length?`${stats.done} / ${stats.total}`:'',hwBody)}${section('exam',t('考试成绩','Exams'),ex.length||'',exBody)}${section('quiz',t('线上练习','Online practice'),quizzes.length||'',qBody)}${section('goals',t('目标和老师的话','Goals & teacher\u2019s note'),goals.length||'',`${goals.map(g=>goalCard(g)).join('')||`<p class="help">${t('还没有目标。按右上角「新增目标」。','No goals yet. Use New goal at the top.')}</p>`}${commentCard(s)}`)}`+footer();
  }
  function studentExamChart(sid,list,kind){
    const g=data.goals.find(g=>!g.archived&&g.studentId===sid&&g.classId===state.classId&&g.status==='progress'&&(kind==='all'||kind===g.kind));
    const series=[{name:t('这位学生','This student'),color:'#9840b6',values:list.map(a=>C.pct(a.results[sid],a))},{name:t('班级平均','Class average'),color:'#18ACA6',dash:true,values:list.map(a=>C.examStats(a).average)}];
    return chartLine(series,list.map(a=>a.date.slice(5).replace('-','/')),'exam-trend',g?.target??null)+`<div class="legend"><span><i style="background:#9840b6"></i>${t('这位学生','This student')}</span><span><i class="dash"></i>${t('班级平均','Class average')}</span>${g?`<span><i class="goal"></i>${t(`目标 ${g.target}%`,`Goal ${g.target}%`)}</span>`:''}</div>`;
  }
  /* 班级报告: one table, a row per student; tap a heading to sort (default: most owed first). */
  let lastReport=[];
  function reportPage(){
    const c=cls();
    if(!c)return heading(t('班级报告','Class report'),'')+classStrip()+empty(t('这个年份还没有班级','No classes in this year'));
    const sort=state.rsort||{k:'owed',d:-1};
    const rows=roster().map(s=>{const st=stat(s.id),sc=scoresOf(s.id);return {s,hw:hwOf(s.id),done:st.done,total:st.total,rate:st.rate,owed:st.missing,avg:C.average(sc),last:sc.at(-1)??null,trend:sc.length>1?sc.at(-1)-sc.at(-2):null,name:label(s)};});
    rows.sort((a,b)=>{const x=a[sort.k],y=b[sort.k];if(sort.k==='name')return sort.d*String(x).localeCompare(String(y));if(x===null&&y===null)return 0;if(x===null)return 1;if(y===null)return -1;return sort.d*(x-y)||a.name.localeCompare(b.name);});
    const all=stat(),owing=rows.filter(r=>r.owed>0).length,classAvg=C.average(rows.map(r=>r.avg).filter(v=>v!==null));
    const th=(k,text)=>`<th><button class="sort-btn ${sort.k===k?'on':''}" data-action="report-sort" data-k="${k}">${text}${sort.k===k?(sort.d>0?' ↑':' ↓'):''}</button></th>`;
    lastReport=rows;
    return heading(`${esc(label(c))} · ${t('班级报告','Class report')}`,'',rows.length?button(t('复制到 Excel','Copy for Excel'),'report-copy','','','down'):'')+classStrip()+`<div class="report-bar"><label>${t('时间','Period')}${monthSelect()}</label></div>
      <div class="sum-row">${sumBox(t('全班交功课率','Class hand-in rate'),percent(all.rate),all.total?t(`${all.done} / ${all.total} 份`,`${all.done} / ${all.total}`):'')}${sumBox(t('有欠功课','Owing homework'),`${owing}<small> ${t('人','')}</small>`,t(`共欠 ${all.missing} 份`,`${all.missing} owed`),owing?'bad':'good')}${sumBox(t('考试平均','Exam average'),percent(classAvg),'')}${sumBox(t('学生','Students'),rows.length,'')}</div>
      <section class="card">${rows.length?`<div class="table-wrap"><table class="report-table class-report"><thead><tr>${th('name',t('学生','Student'))}<th>${t('功课','Homework')}</th>${th('rate',t('交功课率','Hand-in'))}${th('owed',t('欠','Owed'))}${th('avg',t('考试平均','Exam avg'))}${th('last',t('最近考试','Latest'))}${th('trend',t('进步','Change'))}</tr></thead><tbody>${rows.map(r=>`<tr><td><button class="student-name" data-action="student" data-id="${r.s.id}">${studentNameLines(r.s)}</button></td><td>${r.hw.length?hwDots(r.s.id,r.hw.slice(-12)):'<span class="muted">—</span>'}</td><td>${percent(r.rate)}</td><td>${r.owed?badge(r.owed,'red'):'<span class="muted">0</span>'}</td><td>${pctF(r.avg)}</td><td>${pctF(r.last)}</td><td>${trendTag(r.trend)}</td></tr>`).join('')}</tbody></table></div>${hwLegend()}<p class="help">${t('功课方格是这段时间最近 12 份；「进步」是最近一次考试比上一次多或少几分（百分比）。','Squares: the latest 12 homework in this period. Change: latest exam vs the one before (percentage points).')}</p>`:empty(t('这个班还没有学生','No students in this class'))}</section>`+footer();
  }
  function commentCard(s){const key=`${state.classId}:${s.id}:${state.year}`;return `<section class="card"><div class="card-head"><h2>${t('老师的话','A note from the teacher')}</h2>${icon('edit')}</div><textarea class="comment" id="teacher-comment" data-key="${key}" placeholder="${t('写下你的观察、鼓励或下一步行动…','Your observations, encouragement or next steps…')}">${esc(data.comments[key]||'')}</textarea><p class="reading-note">${t('手动撰写 · 离开输入框后保存','Written by you · saved on blur')}</p></section>`;}
  function goalCard(g){
    const s=student(g.studentId),a=acts(g.kind).filter(a=>a.students.includes(g.studentId)&&C.pct(a.results[g.studentId],a)!==null).at(-1),p=a?C.pct(a.results[g.studentId],a):null;
    return `<div class="goal-item"><div class="row between"><div><h3>${esc(label(g))}</h3><p>${esc(label(s))} · ${typeName(g.kind)}</p></div><span class="goal-target">${g.target}<small>%</small></span></div><p>${p===null?t('尚无相关成绩，等待考试','No matching score yet'):t(`最近 ${percent(p)} · ${g.target>p?`距目标 ${num(g.target-p)} 个百分点`:'已达到参考分数'}`,`Latest ${percent(p)} · ${g.target>p?`${num(g.target-p)} points to target`:'Reference score reached'}`)}</p><p>${esc(g.note||'')}</p><div class="row between" style="margin-top:12px"><select class="status-select" data-goal="${g.id}" aria-label="${esc(label(g))} ${t('状态','status')}">${['progress','achieved','paused'].map(v=>`<option value="${v}" ${v===g.status?'selected':''}>${goalText(v)}</option>`).join('')}</select><button class="icon-btn" data-action="archive-goal" data-id="${g.id}" aria-label="${t('归档目标','Archive goal')}">${icon('trash')}</button></div></div>`;
  }
  function goalsPage(){
    const goals=data.goals.filter(g=>!g.archived&&g.classId===state.classId);
    return heading(t('每一个目标，都有下一步。','Every goal has a next step.'),t('和学生一起设定，由你手动更新进度。','Set it together. Update progress in your own time.'),button(t('新增目标','New goal'),'add-goal','primary','','plus'))+classStrip()+`<div class="cards-grid">${goals.map(g=>`<section class="card">${goalCard(g)}</section>`).join('')}</div>${!goals.length?empty(t('从一个小目标开始','Start with a small goal')):''}`+footer();
  }
  function classesPage(){
    const levels=levelList();
    const card=c=>`<section class="card class-card"><h2>${esc(label(c))}</h2><p>${esc(c.subject)} · ${c.students.filter(id=>!student(id)?.archived).length} ${t('位学生','students')}${scheduleText(c)?`<br>${esc(scheduleText(c))}`:''}</p><div class="row wrap">${button(t('进入','Open'),'open-class','sm primary',`data-id="${c.id}"`,'arrow')}${button(t('编辑','Edit'),'edit-class','sm',`data-id="${c.id}"`,'edit')}${button(t('删除','Delete'),'archive-class','sm danger',`data-id="${c.id}"`)}</div></section>`;
    return heading(t('我的班级','My classes'),t('按年级和科目整理。','Organised by level and subject.'),button(t('新增班级','New class'),'add-class','primary','','plus'))+
      (levels.length?levels.map(lv=>`<section class="level-section"><h2 class="level-title">${esc(lv||t('其他','Other'))}</h2><div class="cards-grid">${classes().filter(c=>(c.grade||'')===lv).map(card).join('')}</div></section>`).join(''):empty(t('这个年份还没有班级','No classes for this year')))+footer();
  }
  function settingsPage(){return heading(t('按你的习惯来。','Make it work your way.'),t('以下是示范规则，调整后立即用于统计。','These are demo rules. Changes apply immediately.'))+
    `${window.StudyCloud?'':`<div class="info-banner">${icon('info')}${t('示范版仅保存到此浏览器。尚未连接 Supabase、学生登录或自动备份，请只使用测试资料。','This demo saves in your browser only. Supabase, student sign-in and automatic backups are not connected. Use test data only.')}</div>`}
    <div class="dashboard-grid"><section class="card"><div class="card-head"><h2>${t('统计与提醒','Statistics & reminders')}</h2></div><div class="setting-grid">
    <p class="help full">${t('功课统计跟随当前年份和月份，不需要调整参考日期。','Homework statistics follow the selected year and month.')}</p>
    ${[['pass','及格线 (%)','Passing score (%)',0,100],['low','低分提醒 (%)','Low-score alert (%)',0,100],['missing','连续未交次数','Consecutive missing assignments',1,20],['declines','连续下降次数','Consecutive score declines',1,10],['termEnd','第一学期结束月份','Last month of term 1',1,11]].map(([key,zh,en,min,max])=>`<label>${t(zh,en)}<input type="number" min="${min}" max="${max}" step="1" value="${data.settings[key]}" data-setting="${key}"></label>`).join('')}</div><div class="divider"></div><p class="help">${t('功课：补交计入完成率，不计入准时率。分母按截止日期和当次应交名单计算。考试：百分比等权平均，学校与补习分开；缺席和空白不计作 0 分；小考不计入学期平均。排名并列时采用 1、2、2、4。等级 A/B/C 的界线尚未确定。','Homework: made-up work counts as completed, not on-time. Denominator uses due dates and assigned students. Exams: equal-weight percentages, school and tuition separate. Absence and blanks are not zero. Quizzes are excluded from term averages. Ties use competition ranking: 1, 2, 2, 4. Grade boundaries are not configured.')}</p></section>
    <div class="stack">${window.StudyCloud?.quizList?`<section class="card"><div class="card-head"><h2>${t('线上练习','Online practice')}</h2>${button(t('管理','Manage'),'quiz-manage','sm','','edit')}</div><p class="help">${t('看全部发布过的练习，可以关闭，学生就看不到。','See every practice you published and close any of them.')}</p></section>`:''}${window.StudyCloud?.hwNewKey?`<section class="card"><div class="card-head"><h2>${t('Claude 改功课钥匙','Claude marking key')}</h2>${button(t('产生钥匙','Make key'),'hw-key','sm','','edit')}</div><p class="help">${t('第一次叫 Claude「改功课」时把钥匙给它。重新产生后，旧钥匙就不能用了。','Give this key to Claude the first time you say “mark homework”. Making a new key stops the old one.')}</p></section>`:''}<section class="card"><div class="card-head"><h2>${t('重复的学生','Duplicate students')}</h2>${button(t('检查','Check'),'find-dups','sm','','users')}</div><p class="help">${t('同一个学生在不同科目被建立了两次时，可以合并成一个编号，记录都保留。','If a student was added twice for different subjects, merge them into one code. All records stay.')}</p></section>${window.LumiTopics?`<section class="card"><div class="card-head"><h2>${t('章节库','Topic library')}</h2>${button(t('编辑','Edit'),'topic-library','sm','','edit')}</div><p class="help">${t('记功课时可直接选的章节。已放入 KSSM 数学、附加数学、科学 F1–F5，可自己修改。','Chapters you can pick when recording homework. KSSM Maths, Add Maths and Science F1–F5 are included, and you can edit them.')}</p></section>`:''}<section class="card"><div class="card-head"><h2>${t('记录种类','Record types')}</h2>${button(t('新增','Add'),'add-type','sm','','plus')}</div>${data.types.map(type=>`<div class="row between" style="margin:12px 0"><span class="small">${esc(type)}</span>${button(t('移除','Remove'),'remove-type','sm',`data-type="${esc(type)}"`)}</div>`).join('')}<p class="help">${t('种类名称可自定义，每次记录仍需选择功课或考试的计算方式。移除种类不会删除旧记录。','Types are labels; each record also selects a homework or exam calculation. Removing a type keeps historical records.')}</p></section>
    ${window.LumiTheme?`<section class="card"><div class="card-head"><h2>${t('显示','Display')}</h2></div><div class="tab-group theme-modes">${[['light',t('浅色','Light')],['dark',t('深色','Dark')],['auto',t('跟随系统','Match device')]].map(([m,l])=>`<button type="button" class="${LumiTheme.mode===m?'active':''}" data-action="theme-mode" data-mode="${m}" aria-pressed="${LumiTheme.mode===m}">${l}</button>`).join('')}</div><p class="help" style="margin-top:10px">${t('只影响这台设备。跟随系统：手机或电脑开了深色模式，就自动变深色。','Applies to this device only. Match device follows your phone or computer setting.')}</p></section>`:''}${window.StudyCloud?`<section class="card"><div class="card-head"><h2>${t('云端同步','Cloud sync')}</h2></div><p class="help">${t('登录账号','Signed in as')}：<strong>${esc(StudyCloud.email)}</strong></p><p class="help">${t('每次修改会自动上传。云端每天自动保留一份旧版本，误删时可以恢复。','Every change uploads automatically. The cloud keeps one older version per day, so mistakes can be undone.')}</p><div class="row wrap" style="margin-top:12px">${button(t('恢复旧版本','Restore an older version'),'cloud-versions','','','restore')}${button(t('退出登录','Sign out'),'cloud-logout','','','back')}</div></section>`:''}<section class="card"><div class="card-head"><h2>${t('备份','Backup')}</h2></div><div class="row wrap">${button(t('下载 JSON 备份','Download JSON'),'backup','','','down')}${button(t('恢复 JSON 备份','Restore JSON'),'restore-backup','','','restore')}</div><input id="backup-file" type="file" accept=".json,application/json" hidden><p class="help" style="margin-top:12px">${t('JSON 保存全部记录；单次功课或考试可在录入页导出 CSV。恢复 JSON 后会同步到云端。','JSON contains all records. Export a record as CSV from Quick entry. A restored JSON syncs to the cloud.')}</p></section></div></div>`+footer();}
  function importsPage(){
    const p=state.importPlan,hasBackup=!!localStorage.getItem(IMPORT_BACKUP_KEY),c=p?.counts||{};
    const countCards=p?`<div class="import-counts">${[['students',t('学生','Students')],['classes',t('班级','Classes')],['enrollments',t('入班关系','Enrollments')],['records',t('功课 / 考试','Records')],['results',t('学生结果','Results')],['goals',t('目标','Goals')],['updates',t('更新','Updates')]].map(([k,l])=>`<div><strong>${c[k]||0}</strong><span>${l}</span></div>`).join('')}</div>`:'';
    return heading(t('批量加入资料','Add data in bulk'),t('先选班级，再把 Excel 名单直接复制进来。','Select a class, then paste names straight from Excel.'),hasBackup?button(t('撤销上一次导入','Undo last import'),'undo-import','','','restore'):'')+classStrip()+
      `<section class="card" style="margin-bottom:20px"><h2>${t('一次加入全班学生','Add a whole class at once')}</h2><p class="help" style="margin:12px 0">${t('复制 Excel 的姓名那一列，一次加入全班。不用填编号，系统自动产生。','Copy the name column from Excel to add the whole class. Codes are generated automatically.')}</p>${button(t('大量导入','Bulk import'),'bulk-students','primary','','plus')}<div class="divider"></div><h3>${t('录成绩？','Entering scores?')}</h3><p class="help" style="margin:10px 0">${t('去快速录入，建立一次考试并填写满分，再从 Excel 复制整列分数，贴进第一个分数格。','In Quick entry, create an exam and set its maximum score. Copy the score column from Excel into the first score field.')}</p><a class="btn" href="#records" data-page="records">${t('去快速录入','Open Quick entry')}</a></section><details><summary style="cursor:pointer;margin:20px 0;color:var(--muted)">${t('进阶：导入旧记录 / 完整 Excel 模板','Advanced: historical records / full Excel template')}</summary>`+
      `<div class="import-steps"><section class="card import-step"><span class="step-number">1</span><div><h2>${t('下载 Excel Template','Download the Excel template')}</h2><p>${t('日常成绩和完整旧资料都在同一个文件里，选择一种方式填写。','Quick scores and full history are in one workbook. Fill one method only.')}</p><a class="btn primary" href="./assets/studylog-excel-import-template.xlsx" download="微光-Excel导入模板.xlsx">${icon('down')}${t('下载 Template (.xlsx)','Download template (.xlsx)')}</a></div></section>
      <section class="card import-step"><span class="step-number">2</span><div><h2>${t('上传填写好的 Excel','Upload the completed Excel')}</h2><p>${t('支持本系统 Template 的 .xlsx 文件。上传不会立即写入。','Supports .xlsx files based on this template. Uploading does not write data.')}</p><label class="upload-zone">${icon('upload')}<strong>${state.importFile?esc(state.importFile):t('选择 Excel 文件','Choose an Excel file')}</strong><span>${t('最大建议 5 MB · 请勿加入电话或家庭资料','Recommended max 5 MB · exclude phone and family data')}</span><input id="excel-file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></label></div></section>
      <section class="card import-step"><span class="step-number">3</span><div style="width:100%"><h2>${t('检查并确认','Review and confirm')}</h2>${!p?`<p>${t('上传后，这里会显示新增、更新和错误数量。','Your additions, updates and errors will appear here.')}</p>`:`<p>${t('导入方式','Import mode')}：${p.mode==='quick'?t('日常快速成绩','Quick scores'):t('完整资料搬迁','Full migration')} · ${t('文件','File')}：${esc(state.importFile)}</p>${countCards}${p.errors.length?`<div class="import-message error-list"><strong>${t(`发现 ${p.errors.length} 个错误`,`${p.errors.length} errors found`)}</strong>${p.errors.slice(0,20).map(x=>`<p>${esc(x)}</p>`).join('')}${p.errors.length>20?`<p>… +${p.errors.length-20}</p>`:''}</div>`:`<div class="import-message ok-list"><strong>${t('检查完成，可以导入。','Review complete. Ready to import.')}</strong>${p.warnings.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`}<div class="row wrap">${button(t('清除预览','Clear preview'),'clear-import')}${button(t('确认导入','Confirm import'),'confirm-import',p.errors.length||!p.total?'primary':'primary',p.errors.length||!p.total?'disabled':'','upload')}</div>`}</div></section></div>
      <div class="info-banner">${icon('info')}${t('现有学生用 student_code 配对；现有班级用 class_code 配对。相同编号可能更新资料，预览会列入“更新”。导入前系统会保存一份本地撤销备份。','Students match by student_code; classes match by class_code. Existing codes may update data and appear under Updates. A local undo snapshot is saved before import.')}</div></details>`+footer();
  }
  /* 课堂游戏: one place to open every game's teacher page; students all use one QR (/lumi/games). Each game stays its own folder. */
  const GAMES=[
    ['hook','勾题大作战','Hook Rush','分队钓鱼抢题，钓到宝箱拿道具卡捣乱别队。','Teams fish for questions; hooked boxes give trick cards.','分队','Teams'],
    ['rescue','星环防线','Star Ring','全班当炮台打陨石，答对装子弹，最后一起打 Boss。','The class defends the base together, answers reload, then a boss.','全班合作','Co-op'],
    ['heist','午夜怪盗','Night Heist','开保险箱拿宝石，冲刺抢别人的，存进安全屋才算分。','Crack vaults for gems, dash to steal, bank them in a safe house.','个人赛','Solo'],
    ['paint','喷漆大作战','Spray Wars','分队涂地盘，颜料用完答题装满，占最多地的队赢。','Teams paint the floor; answer to refill; most ground wins.','分队','Teams'],
    ['pirate','海盗金库','Pirate Vault','答对开宝箱，可以偷别人的金币，小游戏挡偷。','Answer to open chests, steal gold, block thieves with mini-games.','个人赛','Solo'],
    ['lava','地板是岩浆','Floor is Lava','音乐停了快站上发亮的格子；闯关模式全班合作。','When the music stops, stand on a glowing tile; level mode is co-op.','个人／合作','Solo / co-op'],
    ['run','霓虹冲刺','Neon Dash','学生自己玩的跑酷，跑进对的门。发布线上练习时勾选就有。','Solo runner through answer doors; turn it on when publishing a practice.','自己玩','Self-paced'],
    ['roach','节拍打蟑螂','Roach Beat','跟着音乐拍蟑螂，9 首歌。答完线上练习就算交。','Swat bugs on the beat, 9 songs. Uses a practice.','自己玩','Self-paced'],
    ['lift','末班电梯','Last Lift','废弃酒店的电梯一层一层往下开门：是人就救，是妖怪就快关门。答完线上练习就算交。','An old hotel lift opens on every floor: save the people, shut out the monsters. Uses a practice.','自己玩','Self-paced']];
  function gamesPage(){
    const card=([k,zh,en,dz,de,tz,te])=>{const solo=k==='run'||k==='roach'||k==='lift',live=!solo;
      return `<a class="game-card" data-game="${k}" href="${live?`./${k}/host.html`:'#records'}" ${live?'target="_blank" rel="noopener"':'data-page="records"'}>
        <span class="game-cover"><img src="./${k}/img/cover.webp" alt="" loading="lazy" onerror="this.remove()"><b>${zh}</b></span>
        <span class="game-body"><strong>${t(zh,en)}</strong><small class="game-tag">${t(tz,te)}</small><span class="help">${t(dz,de)}</span>
        <span class="game-go">${live?t('打开老师页','Open teacher page'):t('去功课与成绩发布','Publish from Records')} ${icon('arrow')}</span></span></a>`;};
    return heading(t('课堂游戏','Class games'),t('点一个游戏，就打开它的老师页。学生扫「我的功课」那个 QR 就能进游戏。','Tap a game to open its teacher page. Students join from the homework QR.'))+
      `<div class="games-wrap"><div class="game-grid">${GAMES.map(card).join('')}</div>
      <aside class="card games-qr"><h2>${t('学生扫这个','Students scan this')}</h2><div class="quiz-qr"><img src="./assets/lumi-student-qr.png" alt="${t('学生网址 QR code','Student link QR code')}" width="220" height="220"><a class="btn sm" href="./assets/lumi-student-qr.png" download="微光-学生练习-QR.png">${icon('down')}${t('下载 QR','Download QR')}</a></div>
      <p class="help">${t('就是「我的功课」那个 QR。学生打开后点「游戏」，就看到你开的房间。以前每个游戏的 QR 照样能用。','The same homework QR: students tap Games to see your rooms. The old per-game QRs still work.')}</p><input class="quiz-link" value="https://wsxworkstation.github.io/lumi/quiz" readonly></aside></div>`;
  }
  function trashPage(){
    const groups=[['class',data.classes],['student',data.students],['activity',data.activities],['goal',data.goals]];
    const entries=groups.flatMap(([kind,items])=>items.filter(o=>o.archived).map(o=>({kind,o})));
    return heading(t('留一个找回的机会。','A little room to undo.'),t('归档不抹去历史，可以随时恢复。','Archived records keep their history and can be restored.'))+`<section class="card">${entries.length?entries.map(({kind,o})=>`<div class="row between" style="padding:15px 0;border-bottom:1px solid var(--line)"><div><h3>${esc(label(o))}</h3><p class="help">${({class:t('班级','Class'),student:t('学生','Student'),activity:t('记录','Record'),goal:t('目标','Goal')})[kind]}</p></div>${button(t('恢复','Restore'),'restore','sm',`data-kind="${kind}" data-id="${o.id}"`,'restore')}</div>`).join(''):empty(t('回收站是空的','The recycle bin is empty'))}</section>`+footer();
  }
  function render(){
    normalize();document.documentElement.lang=state.lang==='zh'?'zh-Hans':'en';
    app.innerHTML=shell();
    const pages={groups:groupsPage,overview,records,marking:markingPage,imports:importsPage,students:studentList,student:studentPage,classes:classesPage,goals:goalsPage,settings:settingsPage,games:gamesPage,report:reportPage,trash:trashPage};
    document.querySelector('#content').innerHTML=(pages[state.page]||overview)();
    if(restoredView){restoredView=false;if(state.page==='records'&&state.focusStudentId)app.querySelector(`[data-result=score][data-sid="${esc(state.focusStudentId)}"]`)?.focus?.({preventScroll:true});window.scrollTo({top:state.scrollY||0});}
    saveView();
    if(state.page==='records'||state.page==='marking')syncQuizzes();
  }
  function field(name,title,type='text',value='',attrs=''){return `<label class="form-field">${title}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;}
  function selectField(name,title,options,value=''){return `<label class="form-field">${title}<select name="${name}">${options.map(([v,l])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`;}
  function showModal(title,html,onSubmit){
    modal.innerHTML=`<div class="modal-title"><h2>${title}</h2><button class="icon-btn" data-action="close-modal" aria-label="${t('关闭','Close')}">${icon('close')}</button></div><form id="modal-form"><div class="form-grid">${html}</div><p class="error" id="form-error" role="alert"></p><div class="modal-actions">${button(t('取消','Cancel'),'close-modal','','type="button"')}<button class="btn primary" type="submit">${t('保存','Save')}</button></div></form>`;
    modal.querySelector('form').onsubmit=event=>{event.preventDefault();try{onSubmit(new FormData(event.target));persist();modal.close();render();toast(t('已保存','Saved'));}catch(e){modal.querySelector('#form-error').textContent=e.message;}};
    modal.showModal();
  }
  function ensureClass(){if(!cls()){toast(t('请先建立班级','Create a class first'));return false;}return true;}
  function bulkStudents(){
    if(!ensureClass())return;if(modal.open)modal.close();
    showModal(t('大量导入学生','Bulk import students'),`<label class="form-field full">${t('从 Excel 复制全部名字，贴在下面就好，一行一个。','Copy all the names from Excel and paste them below, one per line.')}<textarea name="names" rows="9" placeholder="陈小明&#10;林悦晴&#10;黄子轩" required></textarea><small>${t('系统会自动加入这个班。已经在别科的学生会直接加进来，不会重复建立。','Students are added to this class. Anyone already taking another subject is linked, not duplicated.')}</small></label>`,f=>{
      const r=C.enrollNames(data,state.classId,String(f.get('names')||'').split(/\r?\n/));
      const parts=[r.created.length&&t(`新增 ${r.created.length} 人`,`${r.created.length} new`),r.linked.length&&t(`${r.linked.length} 人已在别科，直接加入`,`${r.linked.length} from other subjects`),r.already.length&&t(`${r.already.length} 人本来就在这班`,`${r.already.length} already here`),r.ambiguous.length&&t(`同名的人请用「加学生」挑选：${r.ambiguous.join('、')}`,`Same name as several students, add individually: ${r.ambiguous.join(', ')}`)].filter(Boolean);
      setTimeout(()=>toast(parts.join(' · ')),0);
    });
  }
  /* Students left without any class (e.g. their class was deleted): they are invisible elsewhere, so list them here. */
  const classless=()=>data.students.filter(s=>!s.archived&&!data.classes.some(c=>!c.archived&&c.students.includes(s.id)));
  function classlessForm(){
    if(modal.open)modal.close();
    const list=classless();
    showModal(t('没有班级的学生','Students without a class'),`<div class="full"><p class="help">${t('他们原本的班级被删除了，所以在别的地方看不到。移到回收站后，学生版也不会再出现他们；以后恢复那个班级，他们会一起回来。','Their class was deleted, so they do not show anywhere else. Moving them to the recycle bin also removes them from the student page; restoring the class brings them back.')}</p><div class="classless-list">${list.map(s=>`<p>${studentNameLines(s)}</p>`).join('')||`<p class="help">${t('没有','None')}</p>`}</div></div>`,()=>{
      for(const s of classless()){s.archived=true;s.orphaned=true;}
    });
    modal.querySelector('button[type=submit]').textContent=t(`全部移到回收站（${list.length}）`,`Move all to recycle bin (${list.length})`);
  }
  /* Students entered twice (e.g. once per subject) before names were matched. */
  function duplicatesForm(){
    if(modal.open)modal.close();
    const dups=C.findDuplicates(data),classNames=s=>data.classes.filter(c=>!c.archived&&c.students.includes(s.id)).map(c=>label(c)).join('、');
    const rows=dups.map((d,i)=>`<div class="dup-item"><div class="dup-names">${d.students.map(s=>`<div><strong>${studentNameLines(s)}</strong><small>${esc(s.code)} · ${esc(classNames(s)||'—')}</small></div>`).join('')}</div>${d.sure?'':`<p class="help">${t('名字只有部分相同，或在同一班，请确认是同一个人。','Names only partly match, or they share a class. Make sure this is one person.')}</p>`}${button(t(`合并成 ${d.students[0].code}`,`Merge into ${d.students[0].code}`),'merge-dup',d.sure?'sm primary':'sm',`type="button" data-i="${i}"`)}</div>`).join('');
    showModal(t('重复的学生','Duplicate students'),`<div class="full">${rows?`<p class="help">${t('同年级里名字对得上的学生。合并后只剩一个编号，各科的功课、成绩、目标都会保留。','Students at the same level whose names match. Merging keeps one code; all homework, scores and goals stay.')}</p>${rows}`:`<p class="help">${t('没有找到重复的学生。','No duplicate students found.')}</p>`}</div>`,()=>{});
    modal.querySelector('button[type=submit]').hidden=true;
  }
  function mergeDuplicate(i){
    const d=C.findDuplicates(data)[i];if(!d)return;
    const json=JSON.stringify(data),[keep,...rest]=d.students;
    C.mergeStudents(data,keep.id,rest.map(s=>s.id));
    undoAction={kind:'snapshot',json};persist();render();duplicatesForm();
    toast(t(`已合并成 ${keep.code}，可以按右上角撤销`,`Merged into ${keep.code}. Undo is at the top right.`));
  }
  function addStudent(edit=false){
    if(!ensureClass())return;
    if(modal.open)modal.close();
    const s=edit?student(state.studentId):null;
    const candidates=data.students.filter(s=>!s.archived&&!cls().students.includes(s.id));
    const extras=!edit&&candidates.length?`<label class="form-field full">${t('或加入已有学生（无需重填姓名）','Or enroll an existing student (no name required)')}<select name="existing"><option value="">${t('建立新学生','Create new student')}</option>${candidates.map(s=>`<option value="${s.id}">${esc(label(s))} · ${esc(s.code)}</option>`).join('')}</select></label>`:'';
    showModal(edit?t('编辑学生','Edit student'):t('添加学生','Add student'),
      (!edit?`<div class="full">${button(t('大量导入','Bulk import'),'bulk-students','soft sm','type="button"')}</div>`:'')+extras+field('name',t('姓名','Name'),'text',s?.name||'','maxlength="60"')+field('en',t('英文姓名（选填）','English name (optional)'),'text',s?.en||'','maxlength="60"')+field('code',t('学生编号','Student code'),'text',s?.code||`S${String(data.students.length+1).padStart(3,'0')}`,'maxlength="30"')+
      selectField('tag',t('标签','Tag'),[['',t('无','None')],['focus',t('需要关注','Needs attention')],['new',t('新生','New student')]],s?.tag||'')+
      (edit?`<div class="full row">${button(t('从当前班退班','Leave this class'),'leave-class','danger sm','type="button"')}${button(t('归档学生','Archive student'),'archive-student','danger sm',`type="button" data-id="${s.id}"`)}</div>`:''),
      f=>{
        if(f.get('existing')){cls().students.push(f.get('existing'));return;}
        const name=f.get('name').trim(),code=f.get('code').trim();
        if(!name||!code)throw Error(t('请填写姓名和编号','Enter a name and code'));
        if(data.students.some(o=>o.code===code&&o.id!==s?.id))throw Error(t('学生编号已存在','Student code already exists'));
        if(s)Object.assign(s,{name,en:f.get('en').trim(),code,tag:f.get('tag')});
        else {
          const en=f.get('en').trim(),same=C.matchStudent(data,state.classId,`${en} ${name}`);
          if(same.length>1)throw Error(t('这个年级有几位学生同名，请在上面「加入已有学生」里挑选，或加上英文名。','Several students at this level share this name. Pick one under “enroll an existing student”, or add the English name.'));
          if(same.length===1){const o=same[0];if(cls().students.includes(o.id))throw Error(t(`${o.name} 已经在这个班了`,`${o.name} is already in this class`));cls().students.push(o.id);setTimeout(()=>toast(t(`${o.name} 已在别科，直接加入`,`${o.name} already takes another subject — added`)),0);return;}
          const n={id:C.uid(),name,en,code,tag:f.get('tag'),archived:false};data.students.push(n);cls().students.push(n.id);
        }
      });
  }
  /* Topic: a dropdown of this class's KSSM chapters (from its level + subject), with "other" for anything else. */
  /* "3. Indeks / Indices" → number, Malay, English. Teacher-typed lines without the pattern keep their text. */
  function topicParts(text){const m=String(text||'').match(/^\s*(\d+)\.\s*(.*)$/),rest=m?m[2]:String(text||''),[bm,...en]=rest.split(' / ');return {no:m?m[1]:'',bm:bm.trim(),en:en.join(' / ').trim()};}
  const topicShort=text=>{const p=topicParts(text);return `${p.no?`${p.no}. `:''}${state.lang==='en'&&p.en?p.en:p.bm}`;};
  /* Chapter tiles: Malay on top, English below; tap to pick, tap again to clear. Last tile = type your own. */
  function topicField(selected=''){
    const T=window.LumiTopics,key=T?.keyFor(cls())||'',topics=T?T.list(data,key):[];
    const custom=selected&&!topics.includes(selected);
    const other=`<input name="topic" maxlength="120" placeholder="${t('自己填章节','Type a topic')}" aria-label="${t('章节','Topic')}" value="${esc(custom?selected:'')}">`;
    if(!topics.length)return `<label class="form-field full">${t('章节（选填）','Topic (optional)')}${other}<small>${t('在「设置 → 章节库」加入这个科目的章节，以后就能直接选。','Add chapters for this subject in Settings → Topic library to pick them next time.')}</small></label>`;
    const tile=(value,no,top,bottom,on)=>`<label class="topic-tile ${on?'on':''}"><input type="radio" name="topicPick" value="${esc(value)}" ${on?'checked':''}><span class="topic-no">${esc(no)}</span><span class="topic-text"><b>${esc(top)}</b>${bottom?`<small>${esc(bottom)}</small>`:''}</span></label>`;
    return `<div class="form-field full">${t('章节（选填）','Topic (optional)')}<div class="topic-grid" role="radiogroup" aria-label="${t('章节','Topic')}">${topics.map((x,i)=>{const p=topicParts(x);return tile(x,p.no||String(i+1),p.bm,p.en,x===selected);}).join('')}${tile('__other','+',t('其他','Other'),t('自己填','Type your own'),custom)}</div>${other}</div>`;
  }
  /* Wire the tiles inside the open modal; returns a reader for the chosen topic text. */
  function wireTopicPicker(titleInput){
    const radios=[...(modal.querySelectorAll?.('input[name=topicPick]')||[])],other=modal.querySelector('input[name=topic]');
    let current=radios.find(r=>r.checked)?.value||'';
    const sync=(enabled=true)=>{radios.forEach(r=>{r.disabled=!enabled;r.closest('.topic-tile')?.classList.toggle('on',r.checked);});if(radios.length){other.hidden=current!=='__other';other.disabled=!enabled||current!=='__other';}else other.disabled=!enabled;};
    radios.forEach(r=>r.addEventListener('click',()=>{
      if(r.value===current){r.checked=false;current='';}else current=r.value;
      sync();
      if(current==='__other'){other.focus();return;}
      if(current&&titleInput&&(!titleInput.value.trim()||titleInput.dataset.auto==='1')){const p=topicParts(current);titleInput.value=(state.lang==='en'&&p.en)?p.en:p.bm;titleInput.dataset.auto='1';}
    }));
    titleInput?.addEventListener('input',()=>{titleInput.dataset.auto='';});
    sync();
    return {sync,read:f=>current==='__other'||!radios.length?String(f.get('topic')||'').trim():current};
  }
  function topicLibraryForm(){
    const T=window.LumiTopics;if(!T)return;
    const c=cls(),start=T.keyFor(c)||'MM|F1';
    const [s0,l0]=start.split('|');
    showModal(t('章节库','Topic library'),`
      <label class="form-field">${t('科目','Subject')}<select name="subj">${T.SUBJECTS.map(([k,n])=>`<option value="${k}" ${k===s0?'selected':''}>${k} · ${esc(n)}</option>`).join('')}</select></label>
      <label class="form-field">${t('年级','Level')}<select name="lv">${T.LEVELS.map(l=>`<option ${l===l0?'selected':''}>${l}</option>`).join('')}</select></label>
      <label class="form-field full">${t('章节（一行一个）','Chapters (one per line)')}<textarea name="lines" rows="12"></textarea><small id="topic-hint"></small></label>
      <div class="full">${button(t('恢复课本默认','Reset to textbook list'),'topic-reset','sm','type="button"','restore')}</div>`,f=>{
      const key=`${f.get('subj')}|${f.get('lv')}`;T.save(data,key,String(f.get('lines')||'').split(/\r?\n/));
    });
    const form=modal.querySelector('form'),fill=(useDefault=false)=>{
      const key=`${form.subj.value}|${form.lv.value}`;form.lines.value=(useDefault?T.builtIn(key):T.list(data,key)).join('\n');
      form.querySelector('#topic-hint').textContent=T.isUnverified(key)?t('F1 是新课本，请对照课本检查一下。','F1 uses the new textbook. Please check it against the book.'):!T.builtIn(key).length?t('这个科目和年级没有课本章节，可以自己填。','No textbook list for this subject and level. Type your own.'):t('按 KSSM 课本目录整理，可以自己改。','Based on the KSSM textbook contents. Edit as you like.');
    };
    form.subj.onchange=()=>fill();form.lv.onchange=()=>fill();
    form.querySelector('[data-action=topic-reset]').onclick=e=>{e.preventDefault();e.stopPropagation();fill(true);};
    fill();
  }
  function addActivity(kind='homework'){
    if(!ensureClass())return;
    if(!roster().length){toast(t('先给班级添加学生','Add students to this class first'));return;}
    const initial=kind==='homework'?'homework':'tuition';
    showModal(t('新增记录','New record'),
      selectField('category',t('类别','Category'),[['homework',t('功课','Homework')],['tuition',t('补习考试','Tuition exam')],['school',t('学校考试','School exam')],['quiz',t('小考','Quiz')]],initial)+
      field('title',t('名称','Title'),'text','','required maxlength="100"')+
      field('date',t('日期','Date'),'date',recordDate(),`required min="${state.year}-01-01" max="${state.year}-12-31"`)+
      `<div data-due-field>${field('due',t('截止日期（选填）','Due date (optional)'),'date','',`min="${state.year}-01-01"`)}</div>`+
      `<div class="full" data-homework-fields>${topicField()}${window.StudyCloud?.hwPublish?`<label class="form-field gp-check"><span><input type="checkbox" name="online" checked> ${t('学生可以网上交（拍照）','Students can hand in online (photos)')}</span></label>`:''}</div><div data-exam-fields>${field('max',t('满分','Maximum score'),'number',50,'required min="1" max="10000"')}</div>`+
      `<details class="full note-toggle"><summary>${t('+ 备注','+ Note')}</summary><textarea name="note" rows="2" maxlength="500" aria-label="${t('备注','Note')}"></textarea></details>`,
      f=>{
        const category=f.get('category'),isHW=category==='homework';
        f.set('topic',isHW?picker.read(f):'');
        if(!['homework','tuition','school','quiz'].includes(category))throw Error(t('请选择类别','Choose a category'));
        const title=f.get('title').trim(),max=isHW?1:Number(f.get('max'));
        if(!title)throw Error(t('请输入名称','Enter a title'));
        const due=isHW?String(f.get('due')||''):'';
        if(due&&!C.validDue(f.get('date'),due))throw Error(t('截止日期不能早于日期','Due date cannot be before the date'));
        if(!Number.isFinite(max)||max<1||max>10000)throw Error(t('请填写有效满分','Enter a valid maximum score'));
        let n=data.activities.length+1,recordCode;
        do{recordCode=`${isHW?'HW':'EX'}-${state.year}-${String(n++).padStart(4,'0')}`;}while(data.activities.some(a=>(a.recordCode||'').toLowerCase()===recordCode.toLowerCase()));
        const ids=roster().map(s=>s.id),results={};
        ids.forEach(id=>results[id]={status:'unrecorded',score:null,note:''});
        const a={id:C.uid(),recordCode,classId:state.classId,kind:category,type:({homework:'Homework',tuition:'Tuition Exam',school:'School Exam',quiz:'Quiz'})[category],title,date:f.get('date'),...(due?{due}:{}),...(isHW&&window.StudyCloud?.hwPublish?{online:f.get('online')==='on'}:{}),max,topic:isHW?(f.get('topic')||''):'',note:f.get('note'),students:ids,results,archived:false};
        data.activities.push(a);state.activityId=a.id;state.kind=isHW?'homework':'exam';state.page='records';state.filter='all';
      });
    const category=modal.querySelector('[name=category]');
    // Picking a chapter fills in the record name when it is still empty, so most homework needs no typing.
    const picker=wireTopicPicker(modal.querySelector('[name=title]'));
    const updateFields=()=>{
      const isHW=category.value==='homework';
      modal.querySelector('[data-homework-fields]').hidden=!isHW;
      picker.sync(isHW);
      modal.querySelector('[data-exam-fields]').hidden=isHW;
      modal.querySelector('[name=max]').disabled=isHW;
      modal.querySelector('[data-due-field]').hidden=!isHW;modal.querySelector('[name=due]').disabled=!isHW;
    };
    category.onchange=updateFields;
    updateFields();
  }
  function addGoal(){
    if(!ensureClass())return;if(!roster().length){toast(t('先添加学生','Add a student first'));return;}
    showModal(t('一起设定一个目标','Set a goal together'),
      selectField('student',t('学生','Student'),roster().map(s=>[s.id,label(s)]),state.studentId)+field('title',t('目标名称','Goal title'),'text',t('下一场考试','Next exam'),'required maxlength="100"')+
      selectField('kind',t('对应考试','Exam source'),[['tuition',t('补习考试','Tuition exam')],['school',t('学校考试','School exam')]],'tuition')+
      field('target',t('目标百分比','Target percentage'),'number',85,'required min="0" max="100"')+
      `<label class="form-field full">${t('下一步行动（选填）','Next action (optional)')}<textarea name="note" rows="3" maxlength="500"></textarea></label>`,
      f=>{const title=f.get('title').trim();if(!title)throw Error(t('请输入目标名称','Enter a goal title'));data.goals.push({id:C.uid(),goalCode:`GOAL-${state.year}-${String(data.goals.length+1).padStart(4,'0')}`,classId:state.classId,studentId:f.get('student'),kind:f.get('kind'),title,target:Number(f.get('target')),note:f.get('note'),status:'progress',archived:false});});
  }
  function resumeRecord(){
    const a=data.activities.find(a=>a.id===state.activityId&&!a.archived&&a.classId===state.classId);
    return a?`<div class="resume-record">${button(t('继续：','Continue: ')+esc(label(a)),'open-activity','sm',`data-id="${a.id}"`,'arrow')}</div>`:'';
  }
  function editRecord(id){
    const a=data.activities.find(a=>a.id===id&&!a.archived&&a.classId===state.classId);if(!a)return;
    if(modal.open)modal.close();
    showModal(t('编辑记录','Edit record'),
      field('title',t('名称','Title'),'text',a.title,'required maxlength="100"')+
      field('date',t('日期','Date'),'date',a.date,`required min="${state.year}-01-01" max="${state.year}-12-31"`)+
      (a.kind==='homework'?`<div data-due-field>${field('due',t('截止日期（选填）','Due date (optional)'),'date',a.due||'',`min="${state.year}-01-01"`)}</div>`:'')+
      (a.kind==='homework'?topicField(a.topic||''):field('max',t('满分','Maximum score'),'number',a.max,'required min="1" max="10000"'))+
      `<details class="full note-toggle" ${a.note?'open':''}><summary>${t('+ 备注','+ Note')}</summary><textarea name="note" rows="2" maxlength="500" aria-label="${t('备注','Note')}">${esc(a.note||'')}</textarea></details>`,
      f=>{
        const before=C.editActivity(data,a.id,{title:f.get('title'),date:f.get('date'),...(a.kind==='homework'?{due:f.get('due')||''}:{}),max:f.get('max'),topic:a.kind==='homework'?picker.read(f):'',note:f.get('note')});
        undoAction={activityId:a.id,metadata:before};
      });
    const picker=a.kind==='homework'?wireTopicPicker(null):null;
  }
  function showMissing(sid){
    const s=student(sid);if(!s)return;
    const list=acts('homework').filter(a=>a.students.includes(sid)&&C.owed(a.results[sid]?.status)&&(!state.month||a.date.slice(5,7)===state.month));
    if(modal.open)modal.close();
    modal.innerHTML=`<div class="modal-title"><h2>${esc(label(s))} · ${t('欠的功课','Homework owed')}</h2><button class="icon-btn" data-action="close-modal" aria-label="${t('关闭','Close')}">${icon('close')}</button></div>${list.length?list.map(a=>`<div class="missing-row"><div><strong>${esc(label(a))}</strong><p class="help">${a.date} · ${statusText(a.results[sid].status)}</p></div>${button(t('已交','Submitted'),'makeup-one','sm',`data-id="${sid}" data-activity="${a.id}"`)}</div>`).join(''):`<p class="help">${t('没有欠的功课','Nothing owed')}</p>`}${undoAction?button(t('撤销刚才操作','Undo last change'),'undo-last','sm'):''}`;
    modal.showModal();
    // Keep the count behind this dialog current.
    if(state.page==='overview')document.querySelector('#content').innerHTML=overview();
  }
  function previewScores(a,raw,visibleIds=a.students,start=0){
    const plan=C.scorePastePlan(data,a,raw,visibleIds,start);
    if(modal.open)modal.close();
    showModal(t('确认成绩配对','Review score matching'),
      `<p class="help full">${t('请检查姓名与分数，确认后一次保存。空白会清除原分数。','Review names and scores. Blank values clear existing scores.')}</p><div class="table-wrap full"><table><thead><tr><th>${t('学生','Student')}</th><th>${t('原成绩','Previous')}</th><th>${t('新成绩','New')}</th></tr></thead><tbody>${plan.map(p=>`<tr><td>${studentNameLines(student(p.sid))}</td><td>${a.results[p.sid]?.status==='absent'?t('缺席','Absent'):(a.results[p.sid]?.score??'—')}</td><td>${p.patch.status==='absent'?t('缺席','Absent'):(p.patch.score??'—')}</td></tr>`).join('')}</tbody></table></div>`,
      ()=>{
        const current=data.activities.find(x=>x.id===a.id&&!x.archived);if(!current)throw Error(t('考试已不存在','Exam no longer exists'));
        applyResults(current,plan);
      });
    modal.querySelector('button[type=submit]').textContent=t('确认导入','Confirm');
  }
  function pasteScores(){
    const a=selectedActivity();if(!a||a.kind==='homework')return;
    showModal(t('贴成绩','Paste scores'),`<label class="form-field full">${t('从 Excel 复制「姓名＋分数」两列','Copy name and score columns from Excel')}<textarea id="score-paste" rows="8" placeholder="陈小明&#9;42&#10;林悦晴&#9;38"></textarea><small>${t('也可用学生编号。名单顺序不同也能配对；同名请用编号。','Student codes also work. Order may differ; use codes for duplicate names.')}</small></label>`,()=>{});
    const form=modal.querySelector('form');
    form.onsubmit=event=>{event.preventDefault();try{previewScores(a,modal.querySelector('#score-paste').value);}catch(e){modal.querySelector('#form-error').textContent=e.message;}};
    modal.querySelector('button[type=submit]').textContent=t('检查配对','Review matches');
  }
  function showHistory(sid){
    const a=selectedActivity();const items=data.history.filter(h=>h.activityId===a?.id&&(!sid||h.studentId===sid));
    modal.innerHTML=`<div class="modal-title"><h2>${t('修改历史','Change history')}</h2><button class="icon-btn" data-action="close-modal" aria-label="${t('关闭','Close')}">${icon('close')}</button></div><p class="help">${a?esc(label(a)):''}</p>${items.length?items.map(h=>`<div class="history-item"><strong>${esc(label(student(h.studentId)))}</strong><p>${statusText(h.before.status)} → ${statusText(h.after.status)} · ${t('分数','Score')} ${h.before.score??'—'} → ${h.after.score??'—'}</p>${h.before.note!==h.after.note?`<p>${t('备注','Note')}: ${esc(h.before.note||'—')} → ${esc(h.after.note||'—')}</p>`:''}</div>`).join(''):empty(t('这份记录还没有修改历史','No edits to this record yet'))}`;
    modal.showModal();
  }
  function confirmation(title,message,onConfirm){
    if(modal.open)modal.close();
    showModal(title,`<p class="help full">${message}</p>`,()=>onConfirm());
    modal.querySelector('button[type=submit]').textContent=t('确认','Confirm');
  }
  const versionTime=iso=>new Date(iso).toLocaleString(state.lang==='en'?'en-GB':'zh-CN',{timeZone:'Asia/Kuala_Lumpur',month:'short',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit'});
  async function showVersions(){
    let list;
    try{list=await StudyCloud.listBackups();}catch{toast(t('连不上云端，请检查网络。','Cannot reach the cloud. Check the connection.'));return;}
    const rows=list.map(b=>`<div class="version-row"><div><strong>${esc(versionTime(b.created_at))}</strong><small>${b.reason==='before-restore'?t('恢复旧版本前自动另存','Saved before a restore'):t('当天第一次修改之前的资料','Data before the first change that day')}</small></div>${button(t('恢复','Restore'),'cloud-restore','sm',`type="button" data-id="${Number(b.id)}" data-when="${esc(versionTime(b.created_at))}"`)}</div>`).join('');
    showModal(t('恢复旧版本','Restore an older version'),`<div class="full version-list">${rows||`<p class="help">${t('还没有旧版本。从明天起，每天第一次修改前会自动保存一份。','No older versions yet. From tomorrow, one is saved before the first change each day.')}</p>`}</div>`,()=>{});
    modal.querySelector('button[type=submit]').hidden=true;
  }
  async function restoreVersion(id,when){
    if(StudyCloud.state!=='synced'){toast(t('请等右上角显示“已同步”再恢复。','Wait until it shows “Synced” before restoring.'));return;}
    let loaded;
    try{loaded=await StudyCloud.getBackup(id);validateBackup(loaded);}catch{toast(t('这个版本读取失败。','This version could not be loaded.'));return;}
    confirmation(t('恢复旧版本','Restore an older version'),t(`资料会变回 ${esc(when)} 之前的样子。目前的资料会先自动另存一份，恢复错了可以再恢复回来。`,`Data will return to how it was before ${esc(when)}. Current data is saved first, so you can switch back.`),()=>{StudyCloud.snapshot().catch(()=>{});data=loaded;undoAction=null;});
  }
  function download(name,content,type){
    const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  const csvCell=v=>`"${String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')}"`;
  function exportCsv(){
    const a=selectedActivity();if(!a)return;
    const rows=[['student_code','student_name','record','date','status','score','maximum','percentage','note'],...a.students.map(id=>{const s=student(id),r=a.results[id]||{};return[s.code,s.name,a.title,a.date,statusText(r.status),r.score,a.max,C.pct(r,a),r.note];})];
    download(`studylog-${a.date}.csv`,'\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');toast(t('已导出 CSV，可用 Excel 打开','CSV exported for Excel'));
  }
  app.addEventListener('click',onClick);modal.addEventListener('click',onClick);
  function onClick(event){
    const pageEl=event.target.closest('[data-page]');if(pageEl){event.preventDefault();go(pageEl.dataset.page);return;}
    const el=event.target.closest('[data-action]');if(!el)return;event.preventDefault();
    const action=el.dataset.action,id=el.dataset.id;
    if(action==='menu'){document.querySelector('.sidebar').classList.toggle('open');document.querySelector('.mobile-overlay').classList.toggle('open');}
    else if(action==='language'){state.lang=state.lang==='zh'?'en':'zh';render();}
    else if(action==='class')selectClass(id);
    else if(action==='open-class'){state.page='overview';selectClass(id);}
    else if(action==='add-class')classForm();
    else if(action==='edit-class')classForm(el.dataset.id);
    else if(action==='level')chooseLevel(el.dataset.level);
    else if(action==='add-student')addStudent();
    else if(action==='bulk-students')bulkStudents();
    else if(action==='find-dups')duplicatesForm();
    else if(action==='classless')classlessForm();
    else if(action==='copy-names')copyNames(el.dataset.group);
    else if(action==='parent-note')parentNote();
    else if(action==='quiz-upload')quizUpload();
    else if(action==='quiz-share'){const a=selectedActivity();if(a?.quiz)quizShare(a);}
    else if(action==='quiz-detail'){const a=selectedActivity();if(a?.quiz)quizDetail(a);}
    else if(action==='quiz-toggle'){const a=selectedActivity();if(a?.quiz)setQuizOpen(a,!a.quiz.open);}
    else if(action==='quiz-refresh')syncQuizzes(true);
    else if(action==='quiz-manage')quizManage();
    else if(action==='hw-setup'){const a=selectedActivity();if(a)hwSetup(a);}
    else if(action==='hw-review'){const a=selectedActivity();if(a?.hw)hwReview(label(a),()=>Object.values(hwLive[a.id]||{}).map(r=>({a,r})),hwLive[a.id]?.[el.dataset.sid]?.id);}
    else if(action==='mk-status'){mk.status=mk.status===el.dataset.k?null:el.dataset.k;render();}
    else if(action==='mk-open'){const x=hwEntries().find(x=>x.r.id===id);if(x)hwReview(t('批改功课','Marking'),mkScope,id,x.r.status);}
    else if(action==='mk-all'){const ids=mkScope().filter(x=>allRight(x.r)).map(x=>x.r.id),on=mk.ticks.size<ids.length;mk.ticks.clear();if(on)ids.forEach(v=>mk.ticks.add(v));render();}
    else if(action==='mk-pass')passTicked();
    else if(action==='hw-share'){const a=selectedActivity();if(a?.hw)quizShare(a);}
    else if(action==='hw-toggle'){const a=selectedActivity();if(a?.hw)hwSetOpen(a,!a.hw.open);}
    else if(action==='hw-refresh')syncHomework(true);
    else if(action==='hw-key')hwKey();
    else if(action==='quiz-manage-toggle')quizManageToggle(el.dataset.id,el.dataset.open==='1');
    else if(action==='merge-dup')mergeDuplicate(Number(el.dataset.i));
    else if(action==='edit-student')addStudent(true);
    else if(action==='student'){state.studentId=id;state.tab='progress';state.examFilter='all';go('student');}
    else if(action==='student-hw-done'){const a=data.activities.find(x=>x.id===el.dataset.aid&&!x.archived);if(!a||a.kind!=='homework'||!a.students.includes(id))return;
      try{applyResults(a,[{sid:id,patch:{status:'submitted'}}]);toast(t(`「${label(a)}」记为已交`,`${label(a)} marked handed in`));render();}catch(e){toast(e.message);}}
    else if(action==='report-copy'){if(lastReport.length)copyText(reportTsv(lastReport),t(`已复制 ${lastReport.length} 位学生，可以贴到 Excel`,`Copied ${lastReport.length} students — paste into Excel`),t('复制到 Excel','Copy for Excel'));}
    else if(action==='report-sort'){const k=el.dataset.k,o=state.rsort||{k:'owed',d:-1};state.rsort=o.k===k?{k,d:-o.d}:{k,d:k==='name'?1:-1};render();}
    else if(action==='new-homework')addActivity('homework');
    else if(action==='undo-last'){if(modal.open)modal.close();undoLast();}
    else if(action==='edit-activity')editRecord(id);
    else if(action==='paste-scores')pasteScores();
    else if(action==='student-missing')showMissing(id);
    else if(action==='makeup-one'){
      const a=data.activities.find(a=>a.id===el.dataset.activity&&!a.archived&&a.classId===state.classId&&a.kind==='homework');
      if(a?.students.includes(id)&&C.owed(a.results[id]?.status)){applyResults(a,[{sid:id,patch:{status:'submitted'}}]);showMissing(id);}
    }
    else if(action==='new-record')addActivity(state.page==='records'?state.kind:'homework');
    else if(action==='exam-status'){
      const a=selectedActivity(),status=el.dataset.status;
      if(!a||a.kind==='homework'||!a.students.includes(id)||!['unrecorded','recorded','absent'].includes(status))return;
      if(status==='recorded'&&a.results[id]?.score==null){toast(t('输入分数后会自动已记录','Enter a score to mark recorded'));return;}
      try{applyResults(a,[{sid:id,patch:{status}}]);
        if(state.filter!=='all')render();else{
          const row=el.closest('tr'),r=a.results[id];row.querySelector('[data-result=score]').value=r.score??'';
          row.querySelector('[data-pct]').textContent=percent(C.pct(r,a));
          row.querySelector('.exam-buttons').outerHTML=examButtons(id,r.status,label(student(id)),r.score);
        }
      }catch(e){toast(e.message);}
    }
    else if(action==='homework-status'){
      const a=selectedActivity();if(!a||a.kind!=='homework'||!a.students.includes(id))return;
      let status=el.dataset.status;
      if(!['submitted','missing','late','incomplete','makeup','unrecorded'].includes(status))return;
      if(a.results[id]?.status===status)return;
      try{applyResults(a,[{sid:id,patch:{status}}]);
        if(state.filter!=='all')render();
        else {const group=el.closest('.homework-buttons');group.querySelectorAll('.hw-state').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.status===status)));const sum=document.querySelector('#hw-summary');if(sum)sum.outerHTML=hwSummary(a);}
      }catch(e){toast(e.message);}
    }
    else if(action==='new-exam')addActivity('exam');
    else if(action==='add-goal')addGoal();
    else if(action==='record-kind'){state.kind=el.dataset.kind;state.activityId='';state.filter='all';render();}
    else if(action==='open-activity'){const a=data.activities.find(a=>a.id===id);state.kind=a.kind==='homework'?'homework':'exam';state.activityId=id;go('records');}
    else if(action==='missing'){
      state.kind='homework';state.page='records';state.filter='missing';
      state.activityId=[...acts('homework')].reverse().find(a=>a.students.some(id=>C.owed(a.results[id]?.status)))?.id||'';render();
    }
    else if(action==='close-modal')modal.close();
    else if(action==='history')showHistory(id);
    else if(action==='bulk-submit'){
      const a=selectedActivity();
      if(!a||a.kind!=='homework')return;
      const patches=a.students.filter(sid=>!a.results[sid]||a.results[sid].status==='unrecorded').map(sid=>({sid,patch:{status:'submitted'}}));
      applyResults(a,patches);render();

    }
    else if(action==='archive-activity')confirmation(t('移到回收站','Move to recycle bin'),t('该记录将不参与统计，可以在回收站恢复。','This record will be excluded from statistics and can be restored.'),()=>{data.activities.find(a=>a.id===id).archived=true;state.activityId='';});
    else if(action==='archive-class')confirmation(t('删除班级','Delete class'),t('班级将移到回收站，旧功课和成绩记录保留，可从回收站恢复。','The class will move to the recycle bin. Homework and exam history are retained and can be restored.'),()=>{data.classes.find(c=>c.id===id).archived=true;});
    else if(action==='archive-student')confirmation(t('归档学生','Archive student'),t('从活动学生名单隐藏，已有考试和功课记录保留。','Hide from active rosters while retaining existing records.'),()=>{student(id).archived=true;state.page='students';});
    else if(action==='leave-class')confirmation(t('从当前班退班','Leave current class'),t('旧成绩和功课留在原班。以后可以在添加学生时重新加入。','Old records stay in this class. Enroll the existing student again when needed.'),()=>{cls().students=cls().students.filter(id=>id!==state.studentId);state.page='students';});
    else if(action==='archive-goal')confirmation(t('归档目标','Archive goal'),t('目标历史保留，可在回收站恢复。','The goal can be restored from the recycle bin.'),()=>{data.goals.find(g=>g.id===id).archived=true;});
    else if(action==='restore'){
      const group={class:data.classes,student:data.students,activity:data.activities,goal:data.goals}[el.dataset.kind];const item=group.find(o=>o.id===id);item.archived=false;
      if(el.dataset.kind==='class')item.students.map(student).filter(s=>s?.orphaned).forEach(s=>{s.archived=false;delete s.orphaned;});
      if(el.dataset.kind==='student')delete item.orphaned;persist();render();toast(t('已恢复','Restored'));
    }
    else if(action==='export-csv')exportCsv();
    else if(action==='points')givePoints(el.dataset.id,Number(el.dataset.delta));
    else if(action==='points-custom')customPointsForm(el.dataset.id);
    else if(action==='points-reset')confirmation(t('全部归零','Reset scores'),t('所有组的分数会变回 0，开始新一轮。以前的加分记录会保留。','All groups go back to 0 for a new round. Earlier point records are kept.'),()=>{C.resetPoints(data,state.classId);undoAction=null;});
    else if(action==='groups')go('groups');
    else if(action==='group-new')groupForm();
    else if(action==='group-edit')groupForm(el.dataset.id);
    else if(action==='group-auto')autoGroupForm();
    else if(action==='group-join')joinGroupForm(el.dataset.sid);
    else if(action==='group-pick'){const g=C.groupsOf(data,state.classId).find(x=>x.id===el.dataset.id);if(g){C.saveGroup(data,state.classId,{id:g.id,name:g.name,members:[...g.members,el.dataset.sid],leaderId:g.leaderId});persist();modal.close();render();toast(t('已加入','Added'));}}
    else if(action==='group-delete'){const g=C.groupsOf(data,state.classId).find(x=>x.id===el.dataset.id);if(g)confirmation(t(`删除「${esc(label(g))}」`,`Delete “${esc(label(g))}”`),t('组员不会被删除，只是变成未分组。','Members are not deleted; they become ungrouped.'),()=>C.deleteGroup(data,state.classId,g.id));}
    else if(action==='topic-library')topicLibraryForm();
    else if(action==='theme'){LumiTheme.toggle();render();}
    else if(action==='theme-mode'){LumiTheme.set(el.dataset.mode);render();}
    else if(action==='cloud-versions')showVersions();
    else if(action==='cloud-restore')restoreVersion(el.dataset.id,el.dataset.when);
    else if(action==='cloud-logout'){if(StudyCloud.dirty)confirmation(t('退出登录','Sign out'),t('还有修改没上传到云端，退出会丢失这些修改。请先联网等待显示“已同步”，或先下载 JSON 备份。确定仍要退出？','Some changes have not uploaded yet and will be lost. Wait for “Synced” or download a JSON backup first. Sign out anyway?'),()=>StudyCloud.logout());else StudyCloud.logout();}
    else if(action==='backup')download(`studylog-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(data,null,2),'application/json');
    else if(action==='restore-backup')document.querySelector('#backup-file').click();
    else if(action==='clear-import'){state.importPlan=null;state.importFile='';render();}
    else if(action==='confirm-import'){
      const plan=state.importPlan;if(!plan||plan.errors.length||!plan.total)return;
      confirmation(t('确认导入 Excel','Confirm Excel import'),t(`将新增或更新 ${plan.total} 项资料。导入前会保存一份可撤销备份。`,`This will add or update ${plan.total} items. An undo snapshot will be saved first.`),()=>{
        localStorage.setItem(IMPORT_BACKUP_KEY,JSON.stringify(data));
        const next=structuredClone(plan.nextData);next.imports??=[];next.imports.unshift({id:C.uid(),file:state.importFile,at:plan.importedAt,counts:plan.counts});
        data=next;const importedClass=data.classes.find(c=>!c.archived&&c.year===state.year)||data.classes.find(c=>!c.archived);if(importedClass){state.year=importedClass.year;state.classId=importedClass.id;}
        state.importPlan=null;state.importFile='';state.page='overview';
      });
    }
    else if(action==='undo-import'){
      const raw=localStorage.getItem(IMPORT_BACKUP_KEY);if(!raw){toast(t('没有可撤销的导入','No import to undo'));return;}
      confirmation(t('撤销上一次导入','Undo last import'),t('当前资料会恢复到导入前的状态。','Current data will return to the state before the import.'),()=>{const restored=JSON.parse(raw);validateBackup(restored);data=restored;localStorage.removeItem(IMPORT_BACKUP_KEY);state.importPlan=null;state.importFile='';state.page='imports';});
    }
    else if(action==='add-type')showModal(t('新增记录种类','Add record type'),field('name',t('种类名称','Type name'),'text','','required maxlength="50"'),f=>{const name=f.get('name').trim();if(!name||data.types.includes(name))throw Error(t('名称为空或已存在','Name is empty or already exists'));data.types.push(name);});
    else if(action==='remove-type')confirmation(t('移除种类','Remove record type'),t('只从新增选项移除，已有记录不变。','Removes this option from new records; existing records stay unchanged.'),()=>{data.types=data.types.filter(v=>v!==el.dataset.type);});
  }
  app.addEventListener('change',async event=>{
    const el=event.target;
    if(el.id==='excel-file'){
      const file=el.files?.[0];if(!file)return;
      state.importFile=file.name;state.importPlan=null;
      if(!/\.xlsx$/i.test(file.name)){state.importPlan={mode:'empty',counts:{},errors:[t('请选择 .xlsx Excel 文件','Choose an .xlsx Excel file')],warnings:[],total:0};render();return;}
      if(file.size>10*1024*1024){state.importPlan={mode:'empty',counts:{},errors:[t('文件超过 10 MB，请拆分后再导入','File exceeds 10 MB. Split it before importing.')],warnings:[],total:0};render();return;}
      try{toast(t('正在读取 Excel…','Reading Excel…'));const book=await ExcelWorkbook.read(await file.arrayBuffer());state.importPlan=ExcelImport.buildPlan(book,data);}
      catch(e){state.importPlan={mode:'empty',counts:{},errors:[`${t('无法读取 Excel','Could not read Excel')}: ${e.message}`],warnings:[],total:0};}
      render();return;
    }
    if(el.id==='period-month'){state.month=el.value;render();return;}
    if(el.id==='year-select'){state.year=Number(el.value);state.activityId='';render();return;}
    if(el.id==='activity-select'){state.activityId=el.value;render();return;}
    if(el.id==='record-filter'){state.filter=el.value;render();return;}
    if(el.id==='exam-filter'){state.examFilter=el.value;render();return;}
    if(el.id==='mk-class'){mk.cls=el.value;mk.act='';render();return;}
    if(el.id==='mk-act'){mk.act=el.value;render();return;}
    if(el.dataset.mk){if(el.checked)mk.ticks.add(el.dataset.mk);else mk.ticks.delete(el.dataset.mk);render();return;}
    if(el.id==='student-class'){state.classId=el.value;render();return;}
    if(el.dataset.result){
      const a=selectedActivity(),sid=el.dataset.sid;if(!a)return;
      try{
        if(el.dataset.result==='score'&&!el.checkValidity()){el.classList.add('score-error');toast(t('请填写满分范围内的有效分数','Enter a valid score within the maximum'));return;}
        if(el.dataset.result==='status'&&a.kind!=='homework'&&el.value==='recorded'&&a.results[sid]?.score==null)throw Error(t('请先输入分数，或选择缺席','Enter a score or choose absent'));
        let value=el.value;
        applyResults(a,[{sid,patch:{[el.dataset.result]:value}}],el.dataset.result==='score'?`${a.id}:${sid}:score`:'');
        el.classList.remove('score-error');
        if(el.dataset.result==='note'){const summary=el.closest('details')?.querySelector('summary');if(summary)summary.textContent=el.value?t('查看备注','View note'):t('+备注','+Note');}
        if(el.dataset.result==='status'){render();}else{
          const row=el.closest('tr');const pctCell=row.querySelector('[data-pct]');if(pctCell)pctCell.textContent=percent(C.pct(a.results[sid],a));
          if(a.kind!=='homework'){const group=row.querySelector('.exam-buttons');if(group)group.outerHTML=examButtons(sid,a.results[sid].status,label(student(sid)),a.results[sid].score);}
        }
      }catch(e){el.classList.add('score-error');if(el.dataset.result==='status')el.value=a.results[sid]?.status||'unrecorded';toast(e.message);}
    }
    else if(el.dataset.goal){data.goals.find(g=>g.id===el.dataset.goal).status=el.value;persist();toast(t('目标状态已更新','Goal status updated'));}
    else if(el.id==='teacher-comment'){data.comments[el.dataset.key]=el.value;persist();toast(t('评语已保存','Note saved'));}
    else if(el.dataset.setting){
      if(!el.checkValidity()||!el.value){el.reportValidity();return;}
      const key=el.dataset.setting;data.settings[key]=key==='asOf'?el.value:Number(el.value);persist();toast(t('设置已保存','Settings saved'));
    }
    else if(el.id==='backup-file'){
      const file=el.files[0];if(!file)return;
      try{
        const loaded=JSON.parse(await file.text());
        validateBackup(loaded);
        confirmation(t('恢复本地备份','Restore local backup'),t('这会替换当前浏览器的示范数据，请先下载现有备份。','This replaces this browser’s demo data. Download your existing backup first.'),()=>{data=loaded;});
      }catch(e){toast(t('无法读取：请使用本系统导出的完整 JSON。','Invalid backup. Use a complete JSON exported by this app.'));}
      el.value='';
    }
  });
  app.addEventListener('input',event=>{
    if(event.target.dataset.result==='score'&&event.target.checkValidity())event.target.dispatchEvent(new Event('change',{bubbles:true}));
    if(event.target.id==='student-search'){
      const pos=event.target.selectionStart;state.search=event.target.value;
      document.querySelector('#content').innerHTML=studentList();
      const input=document.querySelector('#student-search');input.focus();input.setSelectionRange(pos,pos);
    }
  });
  app.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&event.target.matches?.('[data-result=score]')){
      event.preventDefault();const inputs=[...app.querySelectorAll('[data-result=score]:not(:disabled)')],i=inputs.indexOf(event.target);
      inputs[i+1]?.focus();
    }
  });
  app.addEventListener('paste',event=>{
    if(event.target.dataset.result!=='score')return;
    const raw=event.clipboardData?.getData('text/plain');
    if(!raw||(!raw.includes('\n')&&!raw.includes('\t')))return;
    event.preventDefault();
    const a=selectedActivity(),visible=[...app.querySelectorAll('[data-result=score]')],start=visible.indexOf(event.target);
    try{previewScores(a,raw,visible.map(el=>el.dataset.sid),start);}catch(e){toast(e.message);}
  });
  app.addEventListener('focusin',event=>{
    if(event.target.dataset.result==='score'){state.focusStudentId=event.target.dataset.sid;if(undoAction?.key)undoAction.key='';saveView();}
  });
  window.addEventListener('pagehide',saveView);
  window.addEventListener('scroll',()=>{clearTimeout(saveView.timer);saveView.timer=setTimeout(saveView,250);});
  function validateBackup(v){
    if(v?.version!==1||!['classes','students','activities','goals','history','types'].every(k=>Array.isArray(v[k]))||!v.settings||!v.comments)throw Error('Invalid');
    const safeId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
    for(const group of [v.classes,v.students,v.activities,v.goals,v.history])if(!group.every(o=>safeId(o.id)))throw Error('ID');
    const ids=new Set(v.students.map(s=>s.id)),cids=new Set(v.classes.map(c=>c.id));
    if(ids.size!==v.students.length||cids.size!==v.classes.length)throw Error('Duplicates');
    for(const s of v.students)if(typeof s.id!=='string'||typeof s.name!=='string'||typeof s.code!=='string')throw Error('Student');
    for(const c of v.classes)if(typeof c.name!=='string'||!Number.isInteger(c.year)||!Array.isArray(c.students)||!c.students.every(id=>ids.has(id)))throw Error('Class');
    for(const c of v.classes)if(c.groups!==undefined&&(!Array.isArray(c.groups)||!c.groups.every(g=>g&&typeof g.id==='string'&&typeof g.name==='string'&&Array.isArray(g.members)&&g.members.every(id=>ids.has(id))&&(g.leaderId==null||g.members.includes(g.leaderId))&&(g.log===undefined||Array.isArray(g.log)&&g.log.every(e=>e&&typeof e.id==='string'&&Number.isInteger(e.delta))))))throw Error('Groups');
    for(const a of v.activities)if(!cids.has(a.classId)||!Array.isArray(a.students)||!a.students.every(id=>ids.has(id))||!a.results||!(a.max>0)||typeof a.date!=='string'||typeof a.title!=='string')throw Error('Activity');
    for(const g of v.goals)if(!cids.has(g.classId)||!ids.has(g.studentId)||typeof g.title!=='string')throw Error('Goal');
    for(const h of v.history)if(!ids.has(h.studentId)||!h.before||!h.after)throw Error('History');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(v.settings.asOf)||!v.types.every(t=>typeof t==='string')||typeof v.comments!=='object'||Array.isArray(v.comments))throw Error('Settings');
    for(const key of ['pass','low','missing','declines','termEnd'])if(!Number.isFinite(v.settings[key]))throw Error('Setting value');
    for(const a of v.activities)for(const r of Object.values(a.results)){if(!r||!statuses[r.status])throw Error('Status');C.validScore(r.score===null?'':String(r.score),a.max);}
  }
  window.addEventListener('storage',event=>{if(event.key===KEY)toast(t('另一个页面更改了数据，请刷新后继续。','Another tab changed data. Refresh before continuing.'));});
  if(window.StudyCloud)StudyCloud.onStatus=savedIndicator;
  // <details> toggle does not bubble; capture it so re-renders keep the roster as the teacher left it.
  document.addEventListener?.('toggle',e=>{if(e.target?.classList?.contains('workspace-roster'))state.rosterOpen=e.target.open;const k=e.target?.dataset?.sec;if(k)state.secs={...(state.secs||{hw:true}),[k]:e.target.open};},true);
  openTodaysClass();
  setTimeout(()=>syncQuizzes(true),0);window.addEventListener('focus',()=>syncQuizzes());
  window.addEventListener('lumi-theme',()=>{const b=document.querySelector('.theme-toggle');if(b)render();});
  persist();render();
})();
