/* 课堂游戏 entrance: the teacher page lists every game, the student page listens to every room game, and each game's
   student page takes the room (?r) and the teacher page (?h) from the link. */
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const dist=f=>fs.readFileSync(path.join(__dirname,'..','dist',f),'utf8');
const ROOM_GAMES=['hook','rescue','heist','paint','pirate','lava'];
test('games: teacher cards, one student lobby, room links work in every game',()=>{
  const app=dist('app.js'),lobby=dist('games/lobby.js');
  for(const g of [...ROOM_GAMES,'run'])assert.match(app,new RegExp(`\\['${g}',`),g+' card');
  for(const g of ROOM_GAMES){
    assert.ok(fs.existsSync(path.join(__dirname,'..','dist',g,'host.html')),g+' host page');
    assert.match(lobby,new RegExp(`\\b${g}:\\[`),g+' in lobby');
    assert.match(dist(g+'/player.js'),/qp\.get\('r'\),qp\.get\('h'\)\|\|''\)/,g+' reads ?h');
    assert.match(dist(g+'/host.js'),new RegExp(`'${g}-lobby','room'`),g+' announces on its lobby');
  }
  assert.match(dist('quiz.html'),/games\/lobby\.js/);            // rooms show on the student (homework) page
  assert.match(dist('quiz-app.js'),/LumiLobby/);
  assert.match(dist('quiz-app.js'),/function home\(\)/);              // first screen: 功课 / 游戏 doors
  assert.match(dist('run/game.js'),/quiz\.html#hw/);                  // the runner goes back to the homework list
  assert.match(dist('games/index.html'),/quiz\.html/);             // the /lumi/games QR forwards there
  assert.match(fs.readFileSync(path.join(__dirname,'..','.github','workflows','pages.yml'),'utf8'),/dist\/games\/index\.html/);
});
test('normal quiz: a finished practice can be done again without touching the homework record',()=>{
  const q=dist('quiz-app.js');
  assert.match(q,/quiz\.again\?rpc\('lumi_quiz_check'/);assert.match(q,/if\(quiz\.again\)r\.step=step\+1;else via\(\)/);
  assert.ok(q.indexOf('id="plain"')<q.indexOf('href="./${k}/?quiz='));   // normal quiz comes first
});
