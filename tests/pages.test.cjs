/* Template/runtime checks, not a substitute for a real browser visual review. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');

function boot(saved,view,cloud){
  const elements=new Map(),stored=new Map();
  if(saved)stored.set('studylog-demo-v1',JSON.stringify(saved));
  if(view)stored.set('studylog-view-v1',JSON.stringify(view));
  function element(id){
    if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',handlers:{},classList:{add(){},remove(){},toggle(){}},addEventListener(name,fn){this.handlers[name]=fn;},querySelector(){return element('child');},showModal(){this.open=true;},close(){this.open=false;}});
    return elements.get(id);
  }
  const ctx=vm.createContext({console,structuredClone,crypto:crypto.webcrypto,document:{querySelector:element,documentElement:{}},window:{scrollTo(){},addEventListener(){}},localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)},setTimeout(){},clearTimeout(){}});
  if(cloud){ctx.window.StudyCloud=cloud;ctx.StudyCloud=cloud;}
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/core.js'),'utf8'),ctx);
  const source=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8').replace(
    '  persist();render();\n})();',
    '  globalThis.testApp={reportTsv,state,render,selectClass,onClick,validateBackup,recordDate,studentNameLines,applyResults,undoLast,stat,parentMessage,applyQuizProgress,quizBar,quizTag,rosterLevels,tidyQuizzes,classless,quizDetailHtml,syncHomework,hwEntries,hwBar,hwTag,tidyHomework,getData:()=>data};persist();render();\n})();'
  );
  vm.runInContext(source,ctx);
  return {ctx,elements,stored,api:ctx.testApp};
}
test('all primary pages render in both languages for both sample classes',()=>{
  const {api,elements}=boot();
  for(const lang of ['zh','en'])for(const classId of ['c1','c2'])for(const page of ['overview','records','marking','imports','students','student','report','games','classes','goals','settings','trash']){
    Object.assign(api.state,{lang,classId,page,studentId:classId==='c1'?'s1':'s9'});
    api.render();
    const html=elements.get('#content').innerHTML;
    assert.ok(html.length>200,`${page} ${lang}`);
    assert.ok(!html.includes('NaN'),page);
    assert.ok(!html.includes('undefined'),page);
  }
});
test('student report: subject and month filters, homework squares, folding sections; class report sorts',()=>{
  const {api,elements}=boot();
  const event=dataset=>({preventDefault(){},target:{closest(selector){return selector==='[data-action]'?{dataset}:null;}}});
  for(const month of ['','03','08'])for(const examFilter of ['all','tuition','school','quiz']){
    Object.assign(api.state,{page:'student',month,examFilter});api.render();
    const html=elements.get('#content').innerHTML;
    assert.ok(html.includes('S001')&&html.includes('id="student-class"')&&html.includes('id="period-month"'));
    assert.ok(!html.includes('NaN')&&!html.includes('undefined'));
  }
  Object.assign(api.state,{month:''});api.render();
  const html=elements.get('#content').innerHTML;
  assert.ok(html.includes('class="hw-dot'),'one square per homework');
  assert.ok(html.includes('data-sec="hw" open')&&!html.includes('data-sec="exam" open'),'only homework opens by default');
  assert.ok(!html.includes('STUDENT PROFILE')&&!html.includes('示例学期'),'no decorative or demo text');
  // class report: default most owed first; tapping a heading sorts, again reverses
  Object.assign(api.state,{page:'report'});api.render();
  assert.ok(elements.get('#content').innerHTML.includes('report-sort'));
  api.onClick(event({action:'report-sort',k:'name'}));assert.deepEqual({...api.state.rsort},{k:'name',d:1});
  api.onClick(event({action:'report-sort',k:'name'}));assert.deepEqual({...api.state.rsort},{k:'name',d:-1});
  api.onClick(event({action:'report-sort',k:'avg'}));assert.deepEqual({...api.state.rsort},{k:'avg',d:-1});
  const names=[...elements.get('#content').innerHTML.matchAll(/data-action="student" data-id="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(names.length>3);
  assert.ok(elements.get('#content').innerHTML.includes('data-action="report-copy"'));
  const tsv=api.reportTsv([{s:{en:'Ming Chen',name:'陈小明',code:'S001'},done:9,total:14,rate:64.3,owed:5,avg:61.7,last:80,trend:8.2},{s:{name:'无',code:'S002'},done:0,total:0,rate:null,owed:0,avg:null,last:null,trend:null}]).split('\n');
  assert.equal(tsv.length,3);assert.equal(tsv[1],'Ming Chen 陈小明\tS001\t9\t14\t64\t5\t62\t80\t8');assert.equal(tsv[2],'无\tS002\t0\t0\t\t0\t\t\t','no data stays blank, never 0');
  // the home page has no charts any more; owed homework can be marked 已交 from the student page (and undone)
  Object.assign(api.state,{page:'overview'});api.render();assert.ok(!elements.get('#content').innerHTML.includes('secondary-panel'));
  Object.assign(api.state,{page:'student',studentId:'s1',month:''});api.render();
  const m=/data-action="student-hw-done" data-aid="([^"]+)" data-id="s1"/.exec(elements.get('#content').innerHTML);assert.ok(m,'owed homework has a 已交 button');
  api.onClick(event({action:'student-hw-done',aid:m[1],id:'s1'}));
  assert.equal(api.getData().activities.find(a=>a.id===m[1]).results.s1.status,'submitted');
  api.undoLast();assert.notEqual(api.getData().activities.find(a=>a.id===m[1]).results.s1.status,'submitted');
  api.getData().activities.forEach(a=>a.archived=true);Object.assign(api.state,{page:'student'});api.render();
  assert.ok(elements.get('#content').innerHTML.length>100);
});
test('year switch shows empty state without changing original record dates',()=>{
  const {api,elements}=boot(),before=api.getData().activities.map(a=>a.date).join();
  api.state.year=2028;api.render();
  assert.ok(elements.get('#content').innerHTML.includes('这个年份还没有班级'));
  assert.equal(api.getData().activities.map(a=>a.date).join(),before);
  api.state.page='student';api.render();assert.equal(api.state.page,'students');
});
test('escaping protects names and notes in page templates',()=>{
  const {api,elements}=boot();api.getData().students[0].name='<img src=x onerror=alert(1)>';
  api.state.page='students';api.render();
  const html=elements.get('#content').innerHTML;
  assert.ok(!html.includes('<img src=x'));assert.ok(html.includes('&lt;img'));
});
test('click navigation opens the correct record and student',()=>{
  const {api}=boot();
  const event=dataset=>({preventDefault(){},target:{closest(selector){return selector==='[data-action]'?{dataset}:null;}}});
  api.onClick(event({action:'open-activity',id:'c1-e7'}));
  assert.equal(api.state.page,'records');assert.equal(api.state.kind,'exam');assert.equal(api.state.activityId,'c1-e7');
  api.onClick(event({action:'student',id:'s4'}));assert.equal(api.state.page,'student');assert.equal(api.state.studentId,'s4');
});
test('saved data reloads and backup rejects unsafe identifiers',()=>{
  const first=boot(),saved=first.api.getData();saved.students[0].name='测试保存';
  const second=boot(saved);assert.equal(second.api.getData().students[0].name,'测试保存');
  second.api.validateBackup(saved);
  saved.students[0].id='"><img>';assert.throws(()=>second.api.validateBackup(saved));
});
test('remaining homework action never overwrites missing, late or made-up statuses',()=>{
  const {api}=boot(),a=api.getData().activities.find(a=>a.kind==='homework'&&a.classId==='c1');
  Object.assign(api.state,{page:'records',kind:'homework',activityId:a.id});
  const states=['missing','late','makeup','submitted','unrecorded'];
  a.students.forEach((id,i)=>a.results[id]={status:states[i%states.length],score:null,note:'keep'});
  const before=structuredClone(a.results);
  api.onClick({preventDefault(){},target:{closest:s=>s==='[data-action]'?{dataset:{action:'bulk-submit'}}:null}});
  for(const id of a.students){assert.equal(a.results[id].status,before[id].status==='unrecorded'?'submitted':before[id].status);assert.equal(a.results[id].note,'keep');}
});
test('record date uses selected class year and names split without losing Chinese text',()=>{
  const {api}=boot();
  api.getData().classes.find(c=>c.id===api.state.classId).year=2028;
  const date=api.recordDate();assert.match(date,/^2028-\d{2}-\d{2}$/);
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  assert.equal(date.slice(5,7),today.find(p=>p.type==='month').value);
  const html=api.studentNameLines({name:'ABIGAIL LEE 李宛悦',en:''});
  assert.ok(html.includes('name-english">ABIGAIL LEE</span>'));assert.ok(html.includes('name-chinese">李宛悦</span>'));
  assert.ok(!api.studentNameLines({name:'<img>',en:''}).includes('<img>'));
});
test('last class, record and focused student restore without changing original data',()=>{
  const first=boot();Object.assign(first.api.state,{page:'records',classId:'c2',kind:'exam',activityId:'c2-e7',focusStudentId:'s9',month:'07'});first.api.render();
  const view=JSON.parse(first.stored.get('studylog-view-v1'));
  const second=boot(first.api.getData(),view);
  assert.equal(second.api.state.page,'records');assert.equal(second.api.state.classId,'c2');assert.equal(second.api.state.activityId,'c2-e7');assert.equal(second.api.state.focusStudentId,'s9');
});
test('homework correction is literal and undo restores the previous status',()=>{
  const {api}=boot(),a=api.getData().activities.find(a=>a.kind==='homework');
  Object.assign(api.state,{page:'records',activityId:a.id,kind:'homework',filter:'unrecorded'});a.results.s1.status='missing';
  api.onClick({preventDefault(){},target:{closest:s=>s==='[data-action]'?{dataset:{action:'homework-status',id:'s1',status:'submitted'}}:null}});
  assert.equal(a.results.s1.status,'submitted');api.undoLast();assert.equal(a.results.s1.status,'missing');
});
test('undo groups typed score edits and rolls back batch results without touching other students',()=>{
  const {api}=boot(),a=api.getData().activities.find(a=>a.kind==='tuition'),before=structuredClone(a.results);
  api.applyResults(a,[{sid:'s1',patch:{score:4}}],'typing');api.applyResults(a,[{sid:'s1',patch:{score:42}}],'typing');api.undoLast();
  assert.deepEqual(a.results.s1,before.s1);
  api.applyResults(a,[{sid:'s1',patch:{score:0}},{sid:'s2',patch:{status:'absent'}}]);api.undoLast();assert.equal(JSON.stringify(a.results),JSON.stringify(before));
  assert.throws(()=>api.applyResults(a,[{sid:'s1',patch:{score:10}},{sid:'s2',patch:{score:1000}}]));assert.equal(JSON.stringify(a.results),JSON.stringify(before));
});
test('overview has one add-student entry and selected month includes new homework',()=>{
  const {api,elements}=boot();api.getData().activities.push({id:'new-oct',classId:'c1',kind:'homework',date:'2027-10-25',max:1,students:['s1'],results:{s1:{status:'missing',score:null}}});
  api.state.month='10';api.render();assert.equal(api.stat('s1').missing,1);
  const html=elements.get('#content').innerHTML;assert.equal((html.match(/data-action="add-student"/g)||[]).length,1);assert.ok(html.includes('data-action="student-missing"'));
});

test('with cloud sync the settings page shows account, restore and sign-out, and status label',()=>{
  const pushed=[];
  const cloud={state:'synced',dirty:false,email:'teacher@example.com',label:l=>l==='en'?'Synced · cloud':'已同步 · 云端',changed:j=>pushed.push(j),onStatus:null};
  const {api,elements}=boot(undefined,undefined,cloud);
  for(const lang of ['zh','en']){
    Object.assign(api.state,{lang,page:'settings'});api.render();
    const html=elements.get('#content').innerHTML;
    assert.ok(html.includes('teacher@example.com'));
    assert.ok(html.includes('cloud-versions')&&html.includes('cloud-logout'));
    assert.ok(!html.includes('Supabase, student sign-in')&&!html.includes('尚未连接 Supabase'));
  }
  assert.ok(pushed.length>=1,'persist hands the JSON to the cloud');
  assert.equal(typeof cloud.onStatus,'function');
});

test('groups page renders empty state, groups with leaders, and ungrouped students in both languages',()=>{
  const {api,elements,ctx}=boot();
  const d=api.getData(),cid=d.classes[0].id;
  for(const lang of ['zh','en']){
    Object.assign(api.state,{lang,classId:cid,page:'groups'});d.classes[0].groups=[];api.render();
    let html=elements.get('#content').innerHTML;
    assert.ok(html.includes('group-auto')&&html.includes('group-new'),'empty state offers both ways to start');
    const ids=d.classes[0].students;
    ctx.StudyCore.saveGroup(d,cid,{name:'第1组',members:ids.slice(0,3),leaderId:ids[1]});
    api.render();html=elements.get('#content').innerHTML;
    assert.ok(html.includes('is-leader')&&html.includes('group-edit')&&html.includes('group-delete'));
    assert.ok(html.includes('group-join'),'students outside groups are listed');
    assert.ok(html.includes('data-action="points"')&&html.includes('data-delta="1"')&&html.includes('data-delta="-1"'),'score buttons');
    assert.ok(html.includes('--team:#')&&html.includes('points-reset'),'team colour and reset');
    assert.ok(!html.includes('undefined')&&!html.includes('NaN'));
  }
});

test('classes are filtered by level tabs, grouped by level, and editable',()=>{
  const {api,elements,ctx}=boot();
  const d=api.getData();
  const m=ctx.StudyCore.saveClass(d,{grade:'F3',subject:'数学',year:2027}),s=ctx.StudyCore.saveClass(d,{grade:'F3',subject:'科学',year:2027}),e=ctx.StudyCore.saveClass(d,{grade:'F1',subject:'英文',year:2027});
  for(const lang of ['zh','en']){
    Object.assign(api.state,{lang,page:'overview',classId:m.id,level:'F3'});api.render();
    const html=elements.get('#content').innerHTML;
    assert.ok(html.includes('data-action="level"')&&html.includes('data-level="F1"')&&html.includes('data-level="F3"'),'level tabs');
    assert.ok(html.includes(`data-id="${s.id}"`)&&!html.includes(`data-action="class" data-id="${e.id}"`),'only F3 subjects shown');
    assert.ok(html.includes('data-action="edit-class"'),'pencil beside class name');
    api.state.page='classes';api.render();
    const page=elements.get('#content').innerHTML;
    assert.ok(page.includes('level-title')&&page.includes('edit-class'));
    assert.ok(!page.includes(m.code),'internal class code is not shown');
    assert.ok(!page.includes('undefined')&&!page.includes('NaN'));
  }
});

test('new homework offers the class chapters; note starts hidden; home roster starts collapsed',()=>{
  const {api,elements,ctx}=boot();
  ctx.LumiTopics=require('../dist/topics.js');ctx.window.LumiTopics=ctx.LumiTopics;
  const d=api.getData(),c=ctx.StudyCore.saveClass(d,{grade:'F3',subject:'MM',year:2027});
  c.students.push(d.students[0].id);
  Object.assign(api.state,{lang:'zh',page:'overview',classId:c.id});api.render();
  const home=elements.get('#content').innerHTML;
  assert.ok(home.includes('<details class="card workspace-roster" >')||home.includes('<details class="card workspace-roster">'),'collapsed');
  assert.ok(!home.includes(d.students[0].code),'student code hidden when no name clash');
  api.onClick({preventDefault(){},target:{closest:s=>s==='[data-action]'?{dataset:{action:'new-record'}}:null}});
  const form=elements.get('#modal').innerHTML;
  assert.ok(form.includes('class="topic-grid"')&&form.includes('type="radio" name="topicPick"'),'chapter tiles');
  assert.ok(form.includes('<b>Indeks</b><small>Indices</small>'),'Malay on top, English below, no slash');
  assert.ok(!form.includes('<b>Indeks / Indices'),'no slash in the tile');
  assert.ok(form.includes('class="full note-toggle"')&&!form.includes('note-toggle" open'),'note hidden');
});
test('homework page shows a summary and a 没完成 button; 补交 appears only on old records that have it',()=>{
  const {api,elements}=boot(),a=api.getData().activities.find(a=>a.kind==='homework');
  a.students.forEach(id=>{a.results[id]={status:'unrecorded',score:null,note:''};});
  a.results[a.students[0]].status='submitted';a.results[a.students[1]].status='incomplete';a.results[a.students[2]].status='missing';a.results[a.students[3]].status='makeup';
  Object.assign(api.state,{page:'records',classId:a.classId,activityId:a.id,kind:'homework',filter:'all',lang:'zh'});api.render();
  const html=elements.get('#content').innerHTML,sum=html.slice(html.indexOf('hw-summary'),html.indexOf('table-wrap record-table-wrap'));
  assert.match(sum,/<b>2<\/b>人交了/);assert.match(sum,/<b>2<\/b>人欠/);assert.ok(sum.includes('未交 1</button>')&&sum.includes('没完成 1</button>'));
  assert.ok(sum.includes(`<b>${a.students.length-4}</b>未记录`));
  assert.equal((html.match(/data-status="incomplete"/g)||[]).length,a.students.length);
  assert.equal((html.match(/data-status="makeup"/g)||[]).length,1,'补交 only where already recorded');
});
test('summary numbers copy names only, one per line',async()=>{
  const {api,ctx}=boot(),a=api.getData().activities.find(a=>a.kind==='homework');let copied=null;
  ctx.navigator={clipboard:{writeText:v=>{copied=v;return Promise.resolve();}}};
  a.students.forEach(id=>{a.results[id]={status:'submitted',score:null,note:''};});
  const [x,y]=a.students;a.results[x].status='missing';a.results[y].status='incomplete';
  Object.assign(api.state,{page:'records',classId:a.classId,activityId:a.id,kind:'homework',filter:'all'});api.render();
  const s=api.getData().students,full=id=>{const st=s.find(v=>v.id===id);return [st.en,st.name].filter(Boolean).join(' ');};
  const click=group=>api.onClick({preventDefault(){},target:{closest:q=>q==='[data-action]'?{dataset:{action:'copy-names',group}}:null}});
  click('owe');await new Promise(r=>setTimeout(r,0));assert.equal(copied,[full(x),full(y)].join(String.fromCharCode(10)));
  click('incomplete');await new Promise(r=>setTimeout(r,0));assert.equal(copied,full(y));
});
test('parent reminder names the level, subject and homework, and lists who owes it',()=>{
  const {api,elements}=boot(),a=api.getData().activities.find(a=>a.kind==='homework');
  a.students.forEach(id=>{a.results[id]={status:'submitted',score:null,note:''};});
  const [x,y]=a.students;a.results[x].status='missing';a.results[y].status='incomplete';
  Object.assign(api.state,{page:'records',classId:a.classId,activityId:a.id,kind:'homework',filter:'all',lang:'zh'});api.render();
  assert.ok(elements.get('#content').innerHTML.includes('data-action="parent-note"'));
  const msg=api.parentMessage(a),s=api.getData().students,nm=id=>{const st=s.find(v=>v.id===id);return [st.en,st.name].filter(Boolean).join(' ');};
  assert.ok(msg.startsWith('各位家长好'));assert.ok(msg.includes(a.title));
  assert.ok(msg.includes('还没交的同学：'+String.fromCharCode(10)+'1. '+nm(x)));
  assert.ok(msg.includes('还没写完的同学（请完成后再交）：'+String.fromCharCode(10)+'1. '+nm(y)));
  api.state.lang='en';assert.ok(api.parentMessage(a).startsWith('Dear parents'));
});
test('homework header and parent note show the due date only when it is set',()=>{
  const {api,elements}=boot(),a=api.getData().activities.find(a=>a.kind==='homework');
  Object.assign(api.state,{page:'records',classId:a.classId,activityId:a.id,kind:'homework',filter:'all',lang:'zh'});
  a.results[a.students[0]].status='missing';api.render();
  assert.ok(!elements.get('#content').innerHTML.includes('截止'));assert.ok(!api.parentMessage(a).includes('要交）'));
  a.due=a.date.slice(0,8)+'25';api.render();
  assert.ok(elements.get('#content').innerHTML.includes(`截止 ${a.due}`));assert.ok(api.parentMessage(a).includes('（'+Number(a.due.slice(5,7))+' 月 25 日要交）'));
});
test('finished online practice marks homework 已交, or 迟交 after the due date, and never overrides a teacher choice',()=>{
  const {api,elements}=boot(),a=api.getData().activities.find(a=>a.kind==='homework');
  const [s1,s2,s3,s4,s5]=a.students;
  a.students.forEach(id=>{a.results[id]={status:'unrecorded',score:null,note:''};});
  a.results[s3].status='late';a.results[s4].status='missing';a.due='2027-03-10';a.quiz={id:'q1',count:3,open:true};
  const changed=api.applyQuizProgress([
    {quiz_id:'q1',student_id:s1,step:3,wrong:[1,0,2],done_at:'2027-03-10T15:00:00Z'},
    {quiz_id:'q1',student_id:s2,step:3,wrong:[],done_at:'2027-03-10T17:00:00Z'},
    {quiz_id:'q1',student_id:s3,step:3,wrong:[],done_at:'2027-03-01T00:00:00Z'},
    {quiz_id:'q1',student_id:s4,step:3,wrong:[],done_at:'2027-03-01T00:00:00Z'},
    {quiz_id:'q1',student_id:s5,step:1,wrong:[4],done_at:null},
    {quiz_id:'other',student_id:s1,step:3,wrong:[],done_at:'2027-03-01T00:00:00Z'}]);
  assert.ok(changed);
  assert.equal(a.results[s1].status,'submitted','11pm in Malaysia on the due date is on time');
  assert.equal(a.results[s2].status,'late','1am the next day in Malaysia is late');
  assert.equal(a.results[s3].status,'late','teacher choice kept');
  assert.equal(a.results[s4].status,'submitted','missing becomes handed in');
  assert.equal(a.results[s5].status,'unrecorded','unfinished stays unrecorded');
  assert.equal(a.results[s1].quiz.wrong,3);
  assert.ok(!api.applyQuizProgress([{quiz_id:'q1',student_id:s1,step:3,wrong:[1,0,2],done_at:'2027-03-10T15:00:00Z'}]),'second sync changes nothing');
  assert.match(api.quizTag(a,s1),/错 3 次/);assert.ok(api.quizTag(a,s5).includes('1/3'));
  assert.match(api.quizBar(a),/4 人完成 · 1 人在做/);
});
test('每题统计: who got each question wrong, the hardest ones, which way they answered, the Neon Dash switch and leaderboard',()=>{
  const {api}=boot(),a=api.getData().activities.find(a=>a.kind==='homework');
  const [s1,s2,s3,s4]=a.students;
  a.students.forEach(id=>{a.results[id]={status:'unrecorded',score:null,note:''};});
  a.quiz={id:'q1',count:3,open:true};
  const changed=api.applyQuizProgress([
    {quiz_id:'q1',student_id:s1,step:3,wrong:[2,0,1],done_at:'2027-03-01T00:00:00Z',via:['run']},
    {quiz_id:'q1',student_id:s2,step:3,wrong:[1],done_at:'2027-03-01T00:00:00Z',via:['quiz']},
    {quiz_id:'q1',student_id:s3,step:1,wrong:[0,3],done_at:null,via:['run','quiz']},
    {quiz_id:'q1',student_id:s4,step:0,wrong:[],done_at:null}]);   // old cloud: no via column
  assert.ok(changed);
  assert.deepEqual(a.results[s1].quiz.via,['run']);assert.ok(!('via' in a.results[s4]),'nothing stored for an unfinished one');
  assert.match(api.quizTag(a,s1),/🏃/);assert.match(api.quizTag(a,s2),/📝/);assert.match(api.quizTag(a,s3),/🏃 · 📝/);assert.ok(!/🏃|📝/.test(api.quizTag(a,s4)));
  const detail={questions:[{text:'Q one',type:'mc',options:['x','y']},{text:'Q <two>',type:'multi',options:['a','b','c']},{text:'Q three',type:'fill',options:[]}],
    answers:[{type:'mc',answer:[2]},{type:'multi',answer:[1,3]},{type:'fill',accept:['h2o','H₂O']}]};
  let html=api.quizDetailHtml(a,detail,[{quiz_id:'q1',student_id:s1,best:520,runs:3},{quiz_id:'q1',student_id:s3,best:0,runs:1},{quiz_id:'q1',student_id:'stranger',best:999,runs:1}]);
  assert.match(html,/2\/4 人答错过（共错 3 次）/,'q1: s1 twice, s2 once, out of everyone who reached it');
  assert.match(html,/1\/3 人答错过（共错 3 次） · 1 人卡在这题/,'q2: s3 got it wrong 3 times and is still on it');
  assert.match(html,/1\/2 人答错过（共错 1 次）/,'q3');
  assert.match(html,/答案：y/);assert.match(html,/答案：a、c/);assert.match(html,/答案：h2o \/ H₂O/);
  assert.ok(html.includes('Q &lt;two&gt;'),'question text escaped');
  assert.equal((html.match(/class="quiz-hard"/g)||[]).length,1,'3 questions: only the hardest one is marked (half got it wrong, 3 wrong tries)');
  assert.match(html,/<li class="hard"><div class="quiz-stat-q"><span>Q one/);
  assert.match(html,/🏃 霓虹冲刺 2 人 · 📝 普通作答 2 人/);
  assert.match(html,/520/);assert.ok(!html.includes('999'),'other classes left out');assert.match(html,/一共跑了 4 次/);
  assert.match(html,/开着/);a.quiz.run=false;
  html=api.quizDetailHtml(a,null,null);
  assert.match(html,/关着/);assert.match(html,/运行最新的 setup.sql/);assert.match(html,/第 1 题/,'without the questions it still counts');
  assert.ok(!html.includes('undefined')&&!html.includes('NaN'));
  assert.match(api.quizBar(a),/只开普通作答/);
});
test('student page name list: levels of the latest year, each student once, archived left out',()=>{
  const {api}=boot(),d=api.getData();
  d.classes.push({id:'old',code:'C2026-1',name:'F9 x',subject:'x',grade:'F9',year:2026,students:['s1'],archived:false});
  const c2=d.classes.find(c=>c.id==='c2');c2.students.push('s1');
  d.students.find(s=>s.id==='s2').archived=true;
  const levels=api.rosterLevels();
  assert.ok(!levels.some(l=>l.level==='F9'),'older year left out');
  for(const l of levels)assert.equal(new Set(l.students.map(s=>s.id)).size,l.students.length);
  assert.ok(!levels.some(l=>l.students.some(s=>s.id==='s2')));
  assert.equal(JSON.stringify(levels.map(l=>l.level)),JSON.stringify([...levels.map(l=>l.level)].sort()));
});
test('deleting a class closes its online practice; students who left drop off; restoring reopens it',async()=>{
  const calls=[],cloud={label:()=>'',changed(){},quizSetOpen:async(id,open)=>calls.push(['open',id,open]),quizSetRoster:async(id,r)=>calls.push(['roster',id,r.map(x=>x.id).join(',')])};
  const {api}=boot(undefined,undefined,cloud),d=api.getData(),a=d.activities.find(a=>a.kind==='homework'),c=d.classes.find(x=>x.id===a.classId);
  a.quiz={id:'q1',count:2,open:true,rosterSig:'old'};
  await api.tidyQuizzes();assert.equal(calls[0][0],'roster','a changed name list is sent');calls.length=0;
  await api.tidyQuizzes();assert.equal(calls.length,0,'nothing to do twice');
  d.students.find(s=>s.id===a.students[0]).archived=true;await api.tidyQuizzes();
  assert.ok(!calls[0][2].split(',').includes(a.students[0]),'archived student removed');calls.length=0;
  c.archived=true;await api.tidyQuizzes();
  assert.deepEqual(calls[0],['open','q1',false]);assert.equal(a.quiz.open,false);calls.length=0;
  c.archived=false;await api.tidyQuizzes();
  assert.deepEqual(calls[0],['open','q1',true],'restoring the class reopens it');
});
test('students left without a class can be found and binned, and come back when the class is restored',()=>{
  const {api}=boot(),d=api.getData(),c=d.classes.find(x=>x.id==='c2');
  const only=c.students.filter(id=>!d.classes.some(x=>x!==c&&x.students.includes(id)));
  assert.equal(api.classless().length,0);
  c.archived=true;assert.equal(api.classless().length,only.length);
  for(const s of api.classless()){s.archived=true;s.orphaned=true;}
  assert.equal(api.classless().length,0);
  api.onClick({preventDefault(){},target:{closest:q=>q==='[data-action]'?{dataset:{action:'restore',kind:'class',id:'c2'}}:null}});
  assert.ok(only.every(id=>!d.students.find(s=>s.id===id).archived),'students come back with their class');
});
test('practices in the cloud that no live homework points to are closed',async()=>{
  const calls=[],cloud={label:()=>'',changed(){},quizList:async()=>[{id:'gone',open:true},{id:'closed',open:false},{id:'live',open:true}],quizSetOpen:async(id,open)=>calls.push([id,open]),quizSetRoster:async()=>{}};
  const {api}=boot(undefined,undefined,cloud),a=api.getData().activities.find(a=>a.kind==='homework');
  a.quiz={id:'live',count:1,open:true,rosterSig:'x'};
  await api.tidyQuizzes();
  assert.deepEqual(calls,[['gone',false]],'only the orphan is closed');
});

test('收功课: hand-ins mark 已交 / 迟交 by the first hand-in, show their state, and follow the class like practices',async()=>{
  let rows=[];const calls=[];
  const cloud={label:()=>'',changed(){},hwSubs:async()=>rows,hwSet:async(id,p)=>calls.push([id,p]),quizSetRoster:async()=>{},quizSetOpen:async()=>{},quizList:async()=>[]};
  const {api}=boot(undefined,undefined,cloud),d=api.getData(),a=d.activities.find(a=>a.kind==='homework'),c=d.classes.find(x=>x.id===a.classId);
  const [s1,s2,s3]=a.students;
  a.students.forEach(id=>{a.results[id]={status:'unrecorded',score:null,note:''};});
  a.results[s3].status='missing';a.due='2027-03-10';a.hw={id:'h1',open:true,rosterSig:'old'};
  rows=[{id:'x1',hw:'h1',student_id:s1,files:['a/1.jpg'],round:1,status:'checked',history:[],submitted_at:'2027-03-10T15:00:00Z'},
    {id:'x2',hw:'h1',student_id:s2,files:['b/1.jpg'],round:2,status:'new',history:[{round:1,submitted_at:'2027-03-11T02:00:00Z'}],submitted_at:'2027-03-12T02:00:00Z'},
    {id:'x3',hw:'h1',student_id:s3,files:['c/1.jpg'],round:1,status:'pass',history:[],submitted_at:'2027-03-01T00:00:00Z'},
    {id:'x4',hw:'other',student_id:s1,files:[],round:1,status:'new',history:[],submitted_at:'2027-03-01T00:00:00Z'}];
  await api.syncHomework(true);
  assert.equal(a.results[s1].status,'submitted','11pm Malaysia on the due date is on time');
  assert.equal(a.results[s2].status,'late','first hand-in after the due date is late');
  assert.equal(a.results[s3].status,'submitted','未交 becomes handed in');
  assert.match(api.hwBar(a),/3 人交了 · <b>1 等你看<\/b> · 1 等 Claude 改 · 1 过关/);
  assert.match(api.hwTag(a,s2),/等 Claude 改 · 第 2 次/);assert.equal(api.hwTag(a,a.students[4]),'');
  await api.tidyHomework();assert.equal(calls[0][0],'h1');assert.ok(Array.isArray(calls[0][1].roster),'name list, title and due date are sent');calls.length=0;
  await api.tidyHomework();assert.equal(calls.length,0,'nothing to do twice');
  c.archived=true;await api.tidyHomework();assert.equal(JSON.stringify(calls[0]),'["h1",{"open":false}]');calls.length=0;
  c.archived=false;await api.tidyHomework();assert.equal(JSON.stringify(calls[0]),'["h1",{"open":true}]','restoring the class reopens it');
});
test('every cloud function the student page calls exists in setup.sql',()=>{
  const sql=fs.readFileSync(path.join(__dirname,'../supabase/setup.sql'),'utf8'),js=fs.readFileSync(path.join(__dirname,'../dist/quiz-app.js'),'utf8');
  const names=[...new Set([...js.matchAll(/rpc\('(\w+)'/g)].map(m=>m[1]))];
  assert.ok(names.includes('lumi_hw_submit')&&names.includes('lumi_hw_slot'));
  for(const n of names)assert.match(sql,new RegExp(`function public\\.${n}\\(`),n);
});
test('owed homework goes up with the name list; pass mark moves to 40% once and low scores turn red',()=>{
  const {api}=boot(),d=api.getData(),a=d.activities.find(a=>a.kind==='homework'&&!a.archived),c=d.classes.find(x=>x.id===a.classId),sid=a.students[0];
  a.results[sid]={status:'missing',score:null,note:''};
  let lv=api.rosterLevels().find(l=>l.level===c.grade);
  assert.ok(lv.owed[sid].some(o=>o.t===a.title&&o.s==='missing'&&o.c===c.name));
  a.results[sid]={status:'submitted',score:null,note:''};
  lv=api.rosterLevels().find(l=>l.level===c.grade);
  assert.ok(!(lv.owed[sid]||[]).some(o=>o.t===a.title&&o.d===a.date));
  assert.equal(d.settings.pass,40);
  const old=boot({...d,settings:{...d.settings,pass:50,passV:undefined}}).api.getData();
  assert.equal(old.settings.pass,40);
  const kept=boot({...d,settings:{...d.settings,pass:55,passV:1}}).api.getData();
  assert.equal(kept.settings.pass,55);
  const r=boot();r.api.getData().settings.pass=40;r.api.state.page='report';r.api.render();assert.ok(!r.elements.get('#content').innerHTML.includes('class="fail"'));
  r.api.getData().settings.pass=101;r.api.render();assert.ok(r.elements.get('#content').innerHTML.includes('class="fail"'));
  r.api.state.page='student';r.api.render();const h=r.elements.get('#content').innerHTML;assert.ok(h.includes('sum-box bad')&&h.includes('class="fail"'));
});
test('student page lists owed homework from lumi_student_owed',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../dist/quiz-app.js'),'utf8'),sql=fs.readFileSync(path.join(__dirname,'../supabase/setup.sql'),'utf8');
  assert.match(src,/lumi_student_owed/);assert.match(src,/你还欠的功课/);
  assert.match(sql,/function public\.lumi_student_owed\(p_student text\)/);
  assert.match(sql,/grant execute on function public\.lumi_student_owed\(text\) to anon/);
});
test('homework opens for hand-in by itself: new unless unticked, old only when owed; 已交 on paper drops off, online hand-ins stay',async()=>{
  let rows=[];const pub=[],sets=[];
  const cloud={label:()=>'',changed(){},hwSubs:async()=>rows,hwSet:async(id,p)=>sets.push([id,p]),hwPublish:async p=>{pub.push(p);return {id:'h-'+p.p_activity};}};
  const {api}=boot(undefined,undefined,cloud),d=api.getData();
  d.activities=d.activities.filter(a=>a.kind==='homework'&&a.classId==='c1').slice(0,4);
  const [neu,old,off,quiz]=d.activities,[s1,s2,s3]=neu.students;
  for(const a of d.activities)a.students.forEach(id=>{a.results[id]={status:'unrecorded',score:null,note:''};});
  neu.online=true;off.online=false;off.results[s1].status='missing';quiz.quiz={id:'q',open:true};quiz.results[s1].status='missing';
  await api.tidyHomework();assert.deepEqual(pub.map(p=>p.p_activity),[neu.id],'old homework nobody owes stays closed');
  assert.equal(pub[0].p_roster.length,neu.students.length);
  old.results[s1].status='missing';old.results[s2].status='incomplete';
  await api.tidyHomework();assert.equal(pub.length,2);assert.deepEqual([...pub[1].p_roster.map(s=>s.id)],[s1,s2]);assert.equal(sets.length,0);
  const owed=api.rosterLevels().flatMap(l=>l.owed[s1]||[]);assert.ok(owed.some(o=>o.h==='h-'+old.id)&&owed.some(o=>o.q==='q')&&owed.some(o=>!o.h&&!o.q));
  neu.results[s3].status='submitted';
  rows=[{id:'x',hw:old.hw.id,student_id:s1,files:[],round:1,status:'new',history:[],submitted_at:'2027-03-01T00:00:00Z'}];
  await api.syncHomework(true);assert.equal(old.results[s1].status,'submitted');
  await api.tidyHomework();
  assert.ok(!sets.find(x=>x[0]===neu.hw.id)[1].roster.some(s=>s.id===s3),'handed in on paper');
  assert.ok(!sets.some(x=>x[0]===old.hw.id),'online hand-in keeps its place');
  neu.quiz={id:'q2',open:true};sets.length=0;await api.tidyHomework();assert.equal(neu.hw.open,false,'a practice replaces the photo hand-in');
});
test('批改功课: one list for every class, filters, count in the menu, all-correct work passes together',async()=>{
  let rows=[];const saved=[];
  const cloud={label:()=>'',changed(){},hwSubs:async()=>rows,hwReview:async(id,round,p)=>{saved.push([id,round,p.status]);return id==='x5'?[]:[{id}];}};
  const {api,elements}=boot(undefined,undefined,cloud),d=api.getData(),html=()=>elements.get('#content').innerHTML;
  const event=dataset=>({preventDefault(){},target:{closest(s){return s==='[data-action]'?{dataset}:null;}}});
  const hws=d.activities.filter(a=>a.kind==='homework'&&!a.archived),a=hws[0],b=hws.find(x=>x.classId!==a.classId);
  a.hw={id:'h1',open:true};b.hw={id:'h2',open:true};
  elements.get('#app').querySelectorAll=()=>[];
  const sub=(id,hw,sid,status,items,when)=>({id,hw,student_id:sid,files:[],round:1,status,feedback:items&&{items},history:[],submitted_at:when});
  const ok={ok:true},no={ok:false};
  rows=[sub('x1','h1',a.students[0],'checked',[ok,no],'2027-03-02T00:00:00Z'),sub('x2','h1',a.students[1],'new',null,'2027-03-01T00:00:00Z'),
    sub('x3','h2',b.students[0],'checked',[ok,ok],'2027-03-01T00:00:00Z'),sub('x4','h2',b.students[1],'pass',[ok],'2027-03-01T00:00:00Z'),
    sub('x5','h1',a.students[2],'checked',[ok],'2027-03-03T00:00:00Z'),sub('x6','h1',a.students[3],'checked',null,'2027-03-04T00:00:00Z')];
  api.state.page='marking';api.render();assert.match(html(),/还没有学生网上交功课|读取中/);
  await api.syncHomework(true);
  const ids=()=>[...html().matchAll(/data-action="mk-open" data-id="(\w+)"/g)].map(m=>m[1]);
  assert.deepEqual(ids(),['x3','x1','x5','x6','x2'],'ready ones first, oldest first; passed ones hidden');
  assert.deepEqual([...html().matchAll(/data-mk="(\w+)"/g)].map(m=>m[1]),['x3','x5'],'only marked and all correct can be ticked');
  assert.match(elements.get('#app').innerHTML,/id="marking-count" >4</);
  api.onClick(event({action:'mk-status',k:'pass'}));assert.deepEqual(ids(),['x4']);
  api.onClick(event({action:'mk-status',k:'pass'}));
  api.onClick(event({action:'mk-all'}));api.onClick(event({action:'mk-pass'}));
  await new Promise(r=>setImmediate(r));
  assert.deepEqual(saved.sort(),[['x3',1,'pass'],['x5',1,'pass']]);
  assert.equal(api.hwEntries().find(x=>x.r.id==='x3').r.status,'pass');
  assert.equal(api.hwEntries().find(x=>x.r.id==='x5').r.status,'checked','handed in again meanwhile: not passed');
  d.classes.find(c=>c.id===b.classId).archived=true;assert.ok(!api.hwEntries().some(x=>x.a===b),'a deleted class leaves the list');
});
test('writing on homework photos: small to save, turns back and forth, eraser hits, words are safe to show',()=>{
  const ctx=vm.createContext({window:{},document:{}});vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/hw-ink.js'),'utf8'),ctx);
  const K=ctx.window.LumiInk,line=[];for(let i=0;i<=200;i++)line.push(i*2.5,300);
  assert.deepEqual([...K.thin(line)],[0,300,500,300],'a straight line is two points');
  const ring=[];for(let i=0;i<=120;i++)ring.push(500+200*Math.cos(i/19),500+200*Math.sin(i/19));
  const t=K.thin(ring);assert.ok(t.length<ring.length/2&&t.length>16);
  for(let r=0;r<4;r++){const p={h:1333,r};assert.deepEqual([...K.unturned(p,...K.turned(p,120,900))],[120,900],'turn '+r);}
  assert.ok(K.hit({k:'p',w:6,d:[0,300,500,300]},250,304,3));assert.ok(!K.hit({k:'p',w:6,d:[0,300,500,300]},250,330,3));
  assert.ok(K.hit({k:'t',t:'单位',x:100,y:100,s:40,a:0},150,100,0));assert.ok(!K.hit({k:'t',t:'单位',x:100,y:100,s:40,a:0},60,100,0));
  assert.ok(K.hit({k:'t',t:'单位',x:100,y:100,s:40,a:90},100,150,0),'turned words are hit where they show');
  const svg=K.photo('x.jpg',{0:{h:1333,r:1,m:[{k:'t',t:'<img onerror=1>',x:'"><b>',y:1,s:40,c:'red"x',a:0}]}},0);
  assert.ok(!svg.includes('<img')&&!svg.includes('<b>')&&!svg.includes('red"'));assert.match(svg,/viewBox="0 0 1333 1000"/);
  assert.match(K.photo('x.jpg',{},0),/^<img/);assert.equal(K.has({0:{h:1,r:0,m:[]}}),false);
  const cloud=fs.readFileSync(path.join(__dirname,'../dist/cloud.js'),'utf8');
  assert.match(cloud,/hwReview:[^\n]*return=representation/,'without this the cloud answers nothing and a save cannot be told from a miss');
  assert.match(fs.readFileSync(path.join(__dirname,'../supabase/setup.sql'),'utf8'),/lumi_hw_joinink\(s\.feedback -> 'ink', p_feedback -> 'ink'\)/);
});
test('a PDF hand-in becomes photos on the phone: the reader is ours, safe, and only fetched when needed',()=>{
  const js=fs.readFileSync(path.join(__dirname,'../dist/quiz-app.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'../dist/quiz.html'),'utf8');
  for(const f of ['pdf.min.js','pdf.worker.min.js','LICENSE'])assert.ok(fs.existsSync(path.join(__dirname,'../dist/vendor/pdf',f)),f);
  assert.match(js,/import\(base\+'pdf\.min\.js'\)/);assert.match(js,/isEvalSupported:false/);assert.ok(!html.includes('vendor/pdf'));
  const v=/pdfjs-dist@([\d.]+)\//.exec(js)[1];
  assert.ok(fs.readFileSync(path.join(__dirname,'../dist/vendor/pdf/pdf.worker.min.js'),'utf8').includes(v),'the extra fonts must be the same version');
});
