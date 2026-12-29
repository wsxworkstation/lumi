/* 课堂游戏 entrance: the teacher page lists every game, the student lobby listens to every room game, and each game's
   student page takes the room (?r) and the teacher page (?h) from the link. */
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const dist=f=>fs.readFileSync(path.join(__dirname,'..','dist',f),'utf8');
const ROOM_GAMES=['hook','rescue','heist','paint','pirate','lava'];
test('games: teacher cards, one student lobby, room links work in every game',()=>{
  const app=dist('app.js'),lobby=dist('games/games.js');
  for(const g of [...ROOM_GAMES,'run'])assert.match(app,new RegExp(`\\['${g}',`),g+' card');
  for(const g of ROOM_GAMES){
    assert.ok(fs.existsSync(path.join(__dirname,'..','dist',g,'host.html')),g+' host page');
    assert.match(lobby,new RegExp(`\\b${g}:\\[`),g+' in lobby');
    assert.match(dist(g+'/player.js'),/qp\.get\('r'\),qp\.get\('h'\)\|\|''\)/,g+' reads ?h');
    assert.match(dist(g+'/host.js'),new RegExp(`'${g}-lobby','room'`),g+' announces on its lobby');
  }
  assert.match(dist('games/index.html'),/touch-guard\.js/);
  assert.ok(fs.existsSync(path.join(__dirname,'..','dist','assets','lumi-games-qr.png')));
  assert.match(fs.readFileSync(path.join(__dirname,'..','.github','workflows','pages.yml'),'utf8'),/dist\/games\/index\.html/);
});
