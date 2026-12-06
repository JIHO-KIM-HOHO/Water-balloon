// Run: node tests/motion.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
const code=html.split('// DURI_GAME_MOTION_START')[1].split('// DURI_GAME_MOTION_END')[0];
const {gamePose,paintGamePose}=new Function('asset',code+';return {gamePose,paintGamePose};')(()=>({}));
for(let i=0;i<2;i++)for(let skin=0;skin<=6;skin++)for(let dir=0;dir<4;dir++){
  const idle=gamePose(i,dir,0,false,false,skin,false);
  const frames=[0,.26,.51,.76].map(w=>gamePose(i,dir,w,true,false,skin,false));
  assert.equal(idle.flip,dir===3);assert.equal(idle.active,false);
  assert.deepEqual(frames.map(p=>p.frame),[0,1,2,3]);
  assert.equal(idle.view,'view-3-'+(i*3+(dir===0?2:dir===2?0:1)));
  assert.equal(idle.projection,skin?(dir===0?'back':dir===2?'front':'side'):'front');
  if(!skin&&(dir===1||dir===3)){
    assert.deepEqual(frames.map(p=>p.key),[0,1,2,3].map(j=>'motion-'+i+'-'+j));
    assert.ok(/^motion-[01]-[0-3]$/.test(gamePose(i,dir,.51,true,false,0,true).key));
  }else assert.ok(frames.every(p=>!p.split));
  const reduced=gamePose(i,dir,.6,true,true,skin,true);
  assert.equal(reduced.active,false);assert.equal(reduced.split,false);assert.equal(reduced.key,idle.key);
  const calls=[],ctx={save(){},restore(){},translate(){},scale(){},rotate(){},drawImage(...a){calls.push(a);}};
  paintGamePose(ctx,{width:300,height:400},10,10,50,frames[1],skin);
  assert.equal(calls.length,1);assert.equal(calls[0].length,5);
  assert.ok(calls.every(a=>a.slice(1).every(Number.isFinite)));
}
console.log('DURI motion: 56 direction/outfit cases, safe walk frames, reduced motion and full-image draw calls OK');
