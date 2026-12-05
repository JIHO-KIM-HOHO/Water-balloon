/* ============================== 미니게임 (확장형 등록 구조) ==============================
   MINIS[id] = {name, desc, icon(c,w,h), make(api)}  →  make()가 돌려주는 게임 객체:
     {reset(), layout(B), draw(c,B,t,dt), down(x,y,e), move(x,y,e), up(x,y,e)}
   api: {setTurn(p), finish(winner|-1), sfx(name), players}
   새 미니게임은 MINIS에 항목 하나만 추가하면 로비 미니게임 목록에 자동으로 나타납니다.        */
const MINI_PLAYERS=[{ch:0,name:'멍멍이',tone:2,stone:'흑'},{ch:1,name:'토순이',tone:0,stone:'백'}];
// Two enamel mascots at a fixed scale so their silhouettes remain legible on small intersections.
const charmSprites=[];
function paintCharm(c,bunny,tone){
  function oval(x,y,rx,ry,colour,angle=0){
    c.fillStyle=colour; c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,Math.PI*2); c.fill();
  }
  const shell=bunny?'#ab7086':'#493347', fur=bunny?'#fff5ec':'#ae7357';
  oval(50,57,45,39,shell); oval(50,53,43,38,TONES[tone]?.hex||(bunny?'#f6c9d7':'#704957'));
  if(bunny){
    oval(32,22,10,21,shell,-.27); oval(66,22,10,21,shell,.23);
    oval(32,22,8,18,fur,-.27); oval(66,22,8,18,fur,.23);
    oval(32,23,3,12,'#f9a7bd',-.27); oval(66,23,3,12,'#f9a7bd',.23);
  }
  oval(50,56,34,30,fur);
  if(!bunny){
    oval(22,43,10,21,'#53384a',.38); oval(77,43,10,20,'#53384a',-.38);
    oval(36,46,11,12,'#805448',.15); oval(51,62,16,12,'#f4ce9d');
  }
  for(const x of [36,64]){
    oval(x,53,4.3,5.4,'#382a39'); oval(x-1.2,51.4,1.4,1.5,'white');
    oval(x+(x<50?-8:8),64,5.5,3,'#eb9a9a');
  }
  oval(50,61,4.2,2.8,bunny?'#ce8092':'#47303c');
  c.beginPath(); c.moveTo(50,63); c.quadraticCurveTo(47,70,44,65); c.moveTo(50,63); c.quadraticCurveTo(53,70,56,65);
  c.strokeStyle='#66404c'; c.lineWidth=1.9; c.lineCap='round'; c.stroke();
  oval(64,79,9,4,TONES[tone]?.hex||(bunny?'#da5570':'#498f86'),-.35); oval(77,79,8,4,TONES[tone]?.hex||(bunny?'#da5570':'#498f86'),.35);
  oval(71,80,3,3,'#ffe29a');
}
function charm(c,x,y,r,bunny,tone=-1){
  const i=(tone+1)*2+Number(bunny);
  if(!charmSprites[i]){
    const cv=document.createElement('canvas'); cv.width=cv.height=160;
    const ctx=cv.getContext('2d'); ctx.scale(1.6,1.6); paintCharm(ctx,bunny,tone); charmSprites[i]=cv;
  }
  c.drawImage(charmSprites[i],x-r,y-r,r*2,r*2);
}
function drawStone(c,x,y,r,white,glow){
  c.save();
  if(glow){c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.strokeStyle=glow;c.lineWidth=Math.max(1,r*.16);c.stroke();}
  const look=MINI.players[Number(white)];
  c.fillStyle=white?'#fff9ec':'#382f3e';c.strokeStyle=white?'#79695e':'#271e28';c.lineWidth=Math.max(.6,r*.06);
  c.beginPath();c.arc(x,y,r*.96,0,Math.PI*2);c.fill();c.stroke();
  charm(c,x,y,r*.94,look.ch===1,look.tone); c.restore();
}
function paw(c,x,y,r,color){
  c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=color;
  for(const [a,b,w,h] of [[0,.2,.44,.32],[-.45,-.18,.16,.21],[-.16,-.46,.16,.22],[.19,-.45,.16,.22],[.46,-.14,.15,.2]]){
    c.beginPath();c.ellipse(a,b,w,h,0,0,2*Math.PI);c.fill();
  } c.restore();
}
function woodBoard(c,x,y,w,h,r){
  c.save(); c.fillStyle='rgba(20,10,30,.45)'; rr(c,x+4,y+8,w,h,r); c.fill();
  const g=c.createLinearGradient(x,y,x+w,y+h); g.addColorStop(0,'#f2c98c'); g.addColorStop(0.5,'#e5b071'); g.addColorStop(1,'#d39a58');
  c.fillStyle=g; rr(c,x,y,w,h,r); c.fill();
  c.save(); rr(c,x,y,w,h,r); c.clip(); c.strokeStyle='rgba(150,90,40,.13)'; c.lineWidth=2;
  for(let i=0;i<14;i++){ const yy=y+h*(i+0.5)/14; c.beginPath(); c.moveTo(x,yy); c.bezierCurveTo(x+w*0.3,yy+h*0.012*Math.sin(i*1.7),x+w*0.7,yy-h*0.012*Math.cos(i),x+w,yy); c.stroke(); } c.restore();
  c.lineWidth=Math.max(3,w*0.008); c.strokeStyle='#5a3416'; rr(c,x,y,w,h,r); c.stroke();
  c.lineWidth=Math.max(1.5,w*0.004); c.strokeStyle='rgba(255,240,210,.6)'; rr(c,x+w*0.008,y+w*0.008,w-w*0.016,h-w*0.016,r*0.9); c.stroke();
  // 눈 쌓인 윗변
  c.fillStyle='#fff'; c.beginPath(); const n=9; c.moveTo(x+r*0.6,y+2);
  for(let i=0;i<=n;i++){ const xx=x+r*0.6+(w-r*1.2)*i/n; c.quadraticCurveTo(xx-(w-r*1.2)/n/2,y-w*0.018,xx,y+2); }
  c.lineTo(x+w-r*0.6,y+w*0.012); for(let i=n;i>=0;i--){ const xx=x+r*0.6+(w-r*1.2)*i/n; c.lineTo(xx,y+w*(0.012+((i*7)%3)*0.004)); } c.closePath(); c.fill();
  c.restore();
}

/* ------------------------------ 오목 15x15 ------------------------------ */
function makeOmok(api){
  const N=15; let g, turn, last, ghost=null, over=false, winLine=null, B=400, m=0, cs=0, hover=null, moves=0;
  const reset=()=>{ g=new Int8Array(N*N); turn=0; last=-1; ghost=null; hover=null; over=false; winLine=null; moves=0; api.setTurn(0); };
  const at=(x,y)=>{ const cx=Math.round((x-m)/cs), cy=Math.round((y-m)/cs); if(cx<0||cy<0||cx>=N||cy>=N) return null;
    const px=m+cx*cs, py=m+cy*cs; if(Math.hypot(px-x,py-y)>cs*0.62) return null; return cy*N+cx; };
  const check=(i,p)=>{ const x=i%N, y=(i/N)|0;
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){ const line=[i];
      for(const s of [1,-1]){ let k=1; while(true){ const xx=x+dx*k*s, yy=y+dy*k*s; if(xx<0||yy<0||xx>=N||yy>=N||g[yy*N+xx]!==p+1) break; line.push(yy*N+xx); k++; } }
      if(line.length===5) return line; } return null; };
  const place=i=>{ if(over||i==null||g[i]) return; g[i]=turn+1; last=i; ghost=null; moves++; api.sfx('place'); vib(10);
    const w=check(i,turn); if(w){ winLine=w; over=true; api.finish(turn); return; }
    if(moves>=N*N){ over=true; api.finish(-1); return; }
    turn=1-turn; api.setTurn(turn); };
  let biscuit=null;
  function bakeBoard(c){
    const crust=c.createLinearGradient(0,0,B,B);
    crust.addColorStop(0,'#7f4854'); crust.addColorStop(1,'#4c3949');
    c.fillStyle=crust; rr(c,0,0,B,B,B*.043); c.fill();
    c.lineWidth=B*.008; c.strokeStyle='#fff1d5'; c.setLineDash([B*.01,B*.012]);
    rr(c,B*.018,B*.018,B*.964,B*.964,B*.035); c.stroke(); c.setLineDash([]);
    const honey=c.createLinearGradient(0,0,B,B);
    honey.addColorStop(0,'#fff1d8'); honey.addColorStop(.56,'#f7d79e'); honey.addColorStop(1,'#dfa885');
    c.fillStyle=honey; rr(c,B*.034,B*.034,B*.932,B*.932,B*.025); c.fill();
    c.fillStyle='#b6784830';
    for(let i=0;i<160;i++){
      const x=.05+((i*73)%163)/163*.9,y=.05+((i*43)%157)/157*.9;
      c.beginPath(); c.ellipse(B*x,B*y,B*.0025,B*.0013,i,0,2*Math.PI); c.fill();
    }
    for(let k=0;k<4;k++){
      c.save();c.translate(B/2,B/2);c.rotate(k*Math.PI/2);c.translate(-B/2,-B/2);
      for(let j=0;j<3;j++){c.fillStyle=['#a3c5a1','#769e83','#e8b58f'][j];c.beginPath();c.ellipse(B*(.037+.017*j),B*.035,B*.013,B*.006,-.7,0,Math.PI*2);c.fill();}
      c.restore();
    }
    c.save(); c.globalAlpha=.1;
    charm(c,B*.32,B*.48,B*.13,false); charm(c,B*.65,B*.48,B*.13,true); c.restore();
    c.save();c.fillStyle='#fff1d2';c.textAlign='center';c.textBaseline='middle';c.font='600 '+Math.max(7,B*.021)+'px system-ui';
    for(let n=0;n<N;n++){const at=m+n*cs;c.fillText('ABCDEFGHIJKLMNO'[n],at,B*.022);c.fillText(String(N-n),B*.019,at);}
    for(let n=0;n<8;n++)paw(c,B*(.11+n*.11),B*.979,B*.013,'#ffdfba');
    c.restore();
      c.strokeStyle='rgba(80,45,15,.74)'; c.lineWidth=Math.max(1,B*0.0028); c.beginPath();
      for(let k=0;k<N;k++){ const v=m+k*cs; c.moveTo(m,v); c.lineTo(B-m,v); c.moveTo(v,m); c.lineTo(v,B-m); } c.stroke();
      c.lineWidth=Math.max(2,B*0.005); c.strokeRect(m,m,B-2*m,B-2*m);
      c.fillStyle='#50300f'; for(const [x,y] of [[3,3],[3,11],[7,7],[11,3],[11,11]]){ c.beginPath(); c.arc(m+x*cs,m+y*cs,cs*0.12,0,6.283); c.fill(); }
  }
  function strength(i, player){
    const x=i%N, y=Math.floor(i/N);
    let score=0;
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
      let count=1, open=0;
      for(const sign of [-1,1]){
        let xx=x+sign*dx, yy=y+sign*dy;
        while(xx>=0 && xx<N && yy>=0 && yy<N && g[yy*N+xx]===player){
          count++; xx+=sign*dx; yy+=sign*dy;
        }
        if(xx>=0 && xx<N && yy>=0 && yy<N && !g[yy*N+xx]) open++;
      }
      if(count===5) return 1000000; if(count>5) continue;
      score+=[0,1,9,80,1500][count]*(open===2?5:open);
    }
    return score;
  }
  return {
    reset, ply:()=>moves,
    apply(i){ if(Number.isInteger(i)&&i>=0&&i<N*N) place(i); },
    snapshot:()=>({cells:Array.from(g),last,moves,turn,over,winLine}),
    restore(s){ if(moves!==s.moves) ghost=hover=null; g.set(s.cells); ({last,moves,turn,over,winLine}=s); },
    bot(){
      let best=-1, top=-Infinity;
      for(let i=0;i<g.length;i++){
        if(g[i]) continue;
        const score=Math.max(strength(i,2),strength(i,1)*0.95)
          -0.03*Math.hypot(i%N-7,Math.floor(i/N)-7);
        if(score>top){ top=score; best=i; }
      }
      if(best>=0) place(best);
    }, layout(b){ B=b; m=B*0.06; cs=(B-2*m)/(N-1); },
    hint(){ return over?'':(ghost!=null?'같은 자리를 한 번 더 누르면 놓여요':'한 번 눌러 선택 · 같은 곳을 다시 눌러 착수'); },
    draw(c,b,t){
      const pixels=Math.ceil(B*Math.min(2,devicePixelRatio||1));
      if(!biscuit || biscuit.width!==pixels){
        biscuit=document.createElement('canvas'); biscuit.width=biscuit.height=pixels;
        const layer=biscuit.getContext('2d');
        layer.scale(pixels/B,pixels/B);
        bakeBoard(layer);
      }
      c.drawImage(biscuit,0,0,B,B);
      const r=cs*0.45;
      for(let i=0;i<N*N;i++) if(g[i]){ const x=m+(i%N)*cs, y=m+((i/N)|0)*cs; drawStone(c,x,y,r,g[i]===2); }
      if(last>=0&&!winLine){ const x=m+(last%N)*cs, y=m+((last/N)|0)*cs; c.fillStyle='#ff4d6d'; c.beginPath(); c.arc(x+r*.7,y+r*.65,r*0.19,0,6.283); c.fill(); }
      if(winLine){ const pu=0.6+0.4*Math.sin(t*6); for(const i of winLine){ const x=m+(i%N)*cs, y=m+((i/N)|0)*cs; c.strokeStyle=`rgba(255,214,80,${pu})`; c.lineWidth=Math.max(3,r*0.3); c.beginPath(); c.arc(x,y,r*1.2,0,6.283); c.stroke(); } }
      const gi=ghost!=null?ghost:hover; if(gi!=null&&!over&&!g[gi]){ const x=m+(gi%N)*cs, y=m+((gi/N)|0)*cs;
        c.globalAlpha=ghost!=null?0.75:0.45; drawStone(c,x,y,r,turn===1,ghost!=null?'#ffd54a':null); c.globalAlpha=1;
        if(ghost!=null){ c.strokeStyle='rgba(255,214,80,.8)'; c.lineWidth=2; c.setLineDash([4,4]); c.beginPath();c.arc(x,y,r*1.18,0,Math.PI*2);c.stroke(); c.beginPath(); c.moveTo(x,m); c.lineTo(x,B-m); c.moveTo(m,y); c.lineTo(B-m,y); c.stroke(); c.setLineDash([]); } }
    },
    down(x,y,e){ if(over) return; const i=at(x,y); if(i==null||g[i]) return;
      if(ghost===i) miniRoom.command(i); else { ghost=i; api.sfx('select'); } },
    move(x,y,e){ hover=e.pointerType==='mouse'?at(x,y):null; },
    up(){}
  };
}

function drawRink(c,size){
  c.save(); c.scale(size/400,size/400);
  const ice=c.createLinearGradient(0,0,330,400);
  ice.addColorStop(0,'#f4fff8'); ice.addColorStop(0.52,'#b5e9e2'); ice.addColorStop(1,'#81c9d3');
  c.fillStyle='#225c67'; rr(c,0,0,400,400,19); c.fill();
  c.fillStyle=ice; rr(c,9,9,382,382,13); c.fill();
  c.strokeStyle='#f7fffa'; c.lineWidth=3; c.setLineDash([4,7]);
  rr(c,14,14,372,372,10); c.stroke(); c.setLineDash([]);
  c.strokeStyle='#79b8bf'; c.lineWidth=1.5;
  c.beginPath(); c.moveTo(15,200); c.lineTo(385,200); c.stroke();
  for(const [x,y,r] of [[200,200,48],[94,90,25],[306,90,25],[94,310,25],[306,310,25]]){
    c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.stroke();
  }
  c.save();c.globalAlpha=.33;
  charm(c,154,201,28,false);charm(c,246,201,28,true); c.restore();
  for(let i=0;i<8;i++){paw(c,28+49*i,27,6,'#72aeb4');paw(c,28+49*i,373,6,'#72aeb4');}
  c.translate(200,200); c.strokeStyle='#f1fff7'; c.lineWidth=3; c.lineCap='round';
  for(let i=0;i<6;i++){
    c.beginPath(); c.moveTo(0,0); c.lineTo(0,-32);
    c.moveTo(-7,-15); c.lineTo(0,-21); c.lineTo(7,-15); c.stroke(); c.rotate(Math.PI/3);
  }
  c.restore();
}

/* ------------------------------ 알까기 ------------------------------ */
function makeAlkkagi(api){
  let ice=null,trail=[],origin=null,before=[6,6],notice=''; const PER=6; let st=[], turn=0, B=400, sel=null, drag=null, moving=false, over=false, R=16, lastHit=0, shots=0;
  const reset=()=>{trail=[];origin=null;notice='';st=[]; for(let p=0;p<2;p++) for(let k=0;k<PER;k++){ st.push({p,x:0.17+k*0.132,y:p===0?0.8:0.2,vx:0,vy:0,fall:0,alive:true}); }
    turn=0; sel=null; drag=null; moving=false; over=false; shots=0; api.setTurn(0); };
  const alive=p=>st.filter(s=>s.alive&&s.fall===0&&(p==null||s.p===p));
  const MAXP=0.18, VMAX=2.4, FR=0.9; // 비율 단위 (판 크기=1)
  function step(dt){
    const n=st.length; let any=false;
    for(const s of st){ if(!s.alive) continue;
      if(s.fall>0){ s.fall+=dt; s.x+=s.vx*dt*0.4; s.y+=s.vy*dt*0.4; if(s.fall>0.45){ s.alive=false; } any=true; continue; }
      const sp=Math.hypot(s.vx,s.vy); if(sp>0){ const ns=Math.max(0,sp-FR*dt)*Math.exp(-0.6*dt); s.vx*=ns/sp; s.vy*=ns/sp; if(ns<0.004){ s.vx=0; s.vy=0; } else any=true; }
      s.x+=s.vx*dt; s.y+=s.vy*dt; }
    const r=R/B;
    for(let i=0;i<n;i++){ const a=st[i]; if(!a.alive||a.fall) continue; for(let j=i+1;j<n;j++){ const b=st[j]; if(!b.alive||b.fall) continue;
      const dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy); if(d>0&&d<2*r){ const nx=dx/d, ny=dy/d, ov=2*r-d; a.x-=nx*ov/2; a.y-=ny*ov/2; b.x+=nx*ov/2; b.y+=ny*ov/2;
        const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny; if(rv<0){ const jm=-(1+0.9)*rv/2; a.vx-=jm*nx; a.vy-=jm*ny; b.vx+=jm*nx; b.vy+=jm*ny;
          const now=performance.now(); if(now-lastHit>60&&-rv>0.08){ lastHit=now; api.sfx('crack'); vib(8); } } } } }
    const edge=0.035;
    for(const s of st){ if(s.alive&&!s.fall&&(s.x<edge||s.x>1-edge||s.y<edge||s.y>1-edge)){ s.fall=0.0001; api.sfx('pop'); } }
    return any;
  }
  function beginShot(piece){before=[alive(0).length,alive(1).length];origin=st.indexOf(piece);trail=[[piece.x,piece.y]];notice='';}
  function endTurn(){ const a=alive(0).length, b=alive(1).length;
    notice=before.map((v,i)=>v>[a,b][i]?MINI.players[i].name+' '+(v-[a,b][i])+'알 탈락':'').filter(Boolean).join(' · ');
    if(a===0||b===0){ over=true; api.finish(a===0&&b===0?-1:a===0?1:0); return; }
    turn=1-turn; api.setTurn(turn); }
  return {
    reset, ply:()=>shots,
    animating:()=>moving, snapshot:()=>({stones:st.map(s=>({...s})),moving,shots,turn,over,trail,notice}),
    restore(s){ if(shots!==s.shots||turn!==s.turn){ sel=null; drag=null; }
      st.forEach((piece,i)=>Object.assign(piece,s.stones[i])); ({moving,shots,turn,over,trail,notice}=s); },
    apply(a){
      if(over||moving||!a||!Number.isInteger(a.i)) return;
      const stone=st[a.i], speed=Math.hypot(a.vx,a.vy);
      if(!stone?.alive||stone.fall||stone.p!==turn||!Number.isFinite(speed)||speed>VMAX+0.00001||speed<0.06*VMAX) return;
      beginShot(stone);stone.vx=a.vx; stone.vy=a.vy; moving=true; shots++; api.sfx('swish'); vib(15);
    }, cancel(){sel=null;drag=null;}, bot(){
      if(over||moving) return;
      const friends=alive(turn), rivals=alive(1-turn);
      let best=null;
      for(const a of friends) for(const b of rivals){
        const dx=b.x-a.x, dy=b.y-a.y, dist=Math.hypot(dx,dy);
        if(!dist) continue;
        const ux=dx/dist, uy=dy/dist;
        const blocked=friends.some(f=>{
          const fx=f.x-a.x, fy=f.y-a.y, along=fx*ux+fy*uy;
          return along>0 && along<dist && Math.abs(fx*uy-fy*ux)<2*R/B;
        });
        const edge=Math.min(ux>0?(1-b.x)/ux:ux<0?-b.x/ux:Infinity,
                            uy>0?(1-b.y)/uy:uy<0?-b.y/uy:Infinity);
        const cost=dist+edge*0.8+(blocked?2:0);
        if(!best||cost<best.cost) best={a,ux,uy,cost,dist,edge};
      }
      if(best){
        const speed=Math.min(VMAX,1.2+best.dist+best.edge);
        beginShot(best.a);best.a.vx=best.ux*speed; best.a.vy=best.uy*speed;
        moving=true; shots++; api.sfx('swish');
      }
    }, feedback:()=>notice, counts(){return [alive(0).length,alive(1).length];}, layout(b){ B=b; R=B*0.042; },
    hint(){ return over?'':moving?'':'내 알을 끌어당겼다 놓으면 날아가요'; },
    update(dt){ if(!moving) return; let any=false; const sub=4; for(let k=0;k<sub;k++) any=step(dt/sub)||any; const disk=st[origin], prev=trail[trail.length-1];if(disk&&prev&&Math.hypot(disk.x-prev[0],disk.y-prev[1])>.028&&trail.length<80)trail.push([disk.x,disk.y]);if(!any){ moving=false; endTurn(); } },
    draw(c,b,t){
      if(!ice || ice.width!==Math.ceil(B*Math.min(2,devicePixelRatio||1))){
        ice=document.createElement('canvas');
        ice.width=ice.height=Math.ceil(B*Math.min(2,devicePixelRatio||1));
        drawRink(ice.getContext('2d'),ice.width);
      }
      c.drawImage(ice,0,0,B,B);
      if(trail.length){c.save();c.strokeStyle='rgba(33,107,128,.65)';c.lineWidth=B*.008;c.setLineDash([B*.012,B*.015]);c.beginPath();trail.forEach(([x,y],i)=>i?c.lineTo(x*B,y*B):c.moveTo(x*B,y*B));c.stroke();c.setLineDash([]);c.beginPath();c.arc(trail[0][0]*B,trail[0][1]*B,R*.55,0,Math.PI*2);c.stroke();c.restore();}
      for(const s of st){ if(!s.alive) continue; const k=s.fall?Math.max(0,1-s.fall/0.45):1; c.globalAlpha=k;
        const mine=!over&&!moving&&s.p===turn; drawStone(c,s.x*B,s.y*B,R*(0.4+0.6*k),s.p===1,mine?(s===sel?'#ffd54a':'rgba(255,214,80,.45)'):null); c.globalAlpha=1; }
      if(sel&&drag){ const dx=drag.sx-drag.x, dy=drag.sy-drag.y, L=Math.hypot(dx,dy), pw=Math.min(1,L/(MAXP*B)); if(pw>0.04){
        const ux=dx/L, uy=dy/L, x0=sel.x*B, y0=sel.y*B, len=R*1.4+pw*B*0.32;
        c.strokeStyle='rgba(255,255,255,.7)'; c.lineWidth=2; c.setLineDash([5,6]); c.beginPath(); c.moveTo(x0,y0); c.lineTo(x0-ux*Math.min(L,MAXP*B),y0-uy*Math.min(L,MAXP*B)); c.stroke(); c.setLineDash([]);
        const col=pw<0.4?'#5fd06a':pw<0.75?'#ffc21a':'#e8383f';
        c.strokeStyle=col; c.fillStyle=col; c.lineWidth=Math.max(4,R*0.42); c.lineCap='round'; c.beginPath(); c.moveTo(x0+ux*R*1.2,y0+uy*R*1.2); c.lineTo(x0+ux*len,y0+uy*len); c.stroke();
        c.beginPath(); c.moveTo(x0+ux*(len+R*0.9),y0+uy*(len+R*0.9)); c.lineTo(x0+ux*len-uy*R*0.7,y0+uy*len+ux*R*0.7); c.lineTo(x0+ux*len+uy*R*0.7,y0+uy*len-ux*R*0.7); c.closePath(); c.fill();
        c.save();c.fillStyle='#284951';rr(c,B*.32,B*.928,B*.36,B*.025,B*.012);c.fill();c.fillStyle=col;rr(c,B*.322,B*.931,B*.356*pw,B*.019,B*.008);c.fill();c.restore();
        c.font=`${Math.round(R*0.9)}px Jua,sans-serif`; c.textAlign='center'; c.lineWidth=4; c.strokeStyle='#4a2410'; c.strokeText(Math.round(pw*100)+'%',x0,y0-R*1.6); c.fillStyle='#fff'; c.fillText(Math.round(pw*100)+'%',x0,y0-R*1.6); } }
    },
    down(x,y){ if(over||moving) return; let best=null, bd=R*1.9; for(const s of alive(turn)){ const d=Math.hypot(s.x*B-x,s.y*B-y); if(d<bd){ bd=d; best=s; } }
      if(best){ sel=best; drag={sx:x,sy:y,x,y}; api.sfx('select'); } },
    move(x,y){ if(drag){ drag.x=x; drag.y=y; } },
    up(){ if(!sel||!drag) { sel=null; drag=null; return; } const dx=drag.sx-drag.x, dy=drag.sy-drag.y, L=Math.hypot(dx,dy), pw=Math.min(1,L/(MAXP*B));
      if(pw>0.06){ miniRoom.command({i:st.indexOf(sel),vx:dx/L*pw*VMAX,vy:dy/L*pw*VMAX}); }
      sel=null; drag=null; }
  };
}

const MINIS={
  omok:{name:'오목',desc:'15×15 · 다섯 알을 먼저 이으면 승리',make:makeOmok,
    icon(c,w,h){ woodBoard(c,w*0.08,h*0.12,w*0.84,h*0.8,w*0.06); const n=6; c.strokeStyle='rgba(80,45,15,.8)'; c.lineWidth=1.5; c.beginPath();
      for(let k=0;k<n;k++){ const x=w*0.16+k*w*0.68/(n-1), y=h*0.2+k*h*0.64/(n-1); c.moveTo(w*0.16,y); c.lineTo(w*0.84,y); c.moveTo(x,h*0.2); c.lineTo(x,h*0.84); } c.stroke();
      const st=[[1,1,0],[2,2,0],[3,3,0],[2,1,1],[3,2,1],[4,4,0],[1,3,1]]; for(const [a,b,wt] of st) drawStone(c,w*0.16+a*w*0.68/5,h*0.2+b*h*0.64/5,w*0.055,!!wt); } },
  alkkagi:{name:'알까기',desc:'알을 튕겨서 상대 알을 모두 밖으로',make:makeAlkkagi,
    icon(c,w,h){ woodBoard(c,w*0.08,h*0.12,w*0.84,h*0.8,w*0.06); drawStone(c,w*0.3,h*0.68,w*0.075,false); drawStone(c,w*0.66,h*0.36,w*0.075,true); drawStone(c,w*0.78,h*0.22,w*0.075,true);
      c.strokeStyle='#e8383f'; c.lineWidth=5; c.lineCap='round'; c.beginPath(); c.moveTo(w*0.38,h*0.6); c.lineTo(w*0.56,h*0.44); c.stroke(); } }
};

// Mini rooms share the main game's PeerJS transport. The host owns the board and the physics.
const miniRoom={
  sub:null, role:null, code:'', game:null, active:false, pending:0, round:0,
  lastInput:0, seq:0, lastState:'', nextSend:0, deadline:0,
  close(){
    this.vote=0;this.peerVote=0;this.pending++; clearTimeout(this.deadline);
    const previous=this.sub; this.sub=null; this.active=false; this.role=null;
    this.unsubscribe?.(); this.unsubscribe=null; previous?.leave();
    this.otherLook=null; this.seq=0; this.lastInput=0; this.round=0; this.lastState=''; this.lastStamp=''; this.nextSend=0;
  },
  menu(id){
    this.close(); this.game=id; $('mrHost').hidden=!id; $('mrTitle').textContent=id?MINIS[id].name+' · 초대방':'방 코드로 참가';
    $('mrCode').value=''; $('mrStatus').textContent='방을 만들거나 초대받은 코드를 입력하세요.';
    $('mrInvite').textContent=''; this.busy(false); ov('mrPop',true);
  },
  busy(value){ for(const id of ['mrHost','mrJoin','mrCode']) $(id).disabled=value; },
  fail(message){
    this.close(); if(isOn('mini')) MINI.exit();
    this.busy(false); $('mrInvite').textContent=''; $('mrStatus').textContent=message; ov('mrPop',true);
  },
  async connect(role){
    if(role==='guest'&&!/^\d{4}$/.test($('mrCode').value.trim())){
      $('mrStatus').textContent='숫자 4자리 방 코드를 입력하세요.'; return;
    }
    if(!this.game&&role==='guest'&&Number($('mrCode').value)<5000){
      const code=$('mrCode').value;ov('mrPop',false);ov('onlinePop',true);$('joinCode').value=code;$('bJoin').click();return;
    }
    this.close(); const attempt=this.pending; this.role=role;
    this.code=role==='host'?String(5000+crypto.getRandomValues(new Uint32Array(1))[0]%5000):$('mrCode').value.trim();
    this.busy(true); $('mrStatus').textContent='방에 연결하고 있어요…';
    try{
      if(!await loadPeerJS()) throw Error('연결 서비스를 불러올 수 없어요.');
      if(attempt!==this.pending) return;
      const sub=await p2pJoin('mini-v2-'+this.code,role);
      if(attempt!==this.pending){ sub.leave(); return; }
      this.sub=sub;
      if(role==='host'){
        $('mrInvite').textContent=this.code;
        $('mrStatus').textContent='상대에게 이 코드를 보내세요. 입장하면 바로 시작해요.';
      }else{
        this.deadline=setTimeout(()=>this.fail('연결 시간이 지났어요. 방 코드를 확인하고 다시 시도하세요.'),22000);
      }
      this.unsubscribe=sub.onPeers(()=>this.receive());
      await sub.presence({hello:1,look:localLook()}); this.receive();
    }catch(e){ if(attempt===this.pending) this.fail(e.type==='unavailable-id'?'이미 사용 중인 코드예요. 방을 다시 만들어 주세요.':'방에 연결하지 못했어요. 네트워크를 확인하고 다시 시도하세요.'); }
  },
  receive(){
    const sub=this.sub; if(!sub) return;
    if(sub.full||sub.noHost){ this.fail(sub.full?'이미 두 명이 있는 방이에요.':'방을 찾지 못했어요. 네 자리 코드를 확인하세요.'); return; }
    const peer=sub.peers().find(p=>!p.isMe);
    if(!peer){ if(this.active) this.fail('상대와 연결이 끊겼어요. 새 방에서 다시 만날 수 있어요.'); return; }
    const data=peer.presence;
    this.peerVote=data.vote||0;
    if(!this.active) this.otherLook=readLook(data.look,MINI_PLAYERS[this.role==='host'?1:0]);
    if(this.role==='host'){
      if(!this.active && data.hello){ this.active=true; this.round=1; ov('mrPop',false); MINI.start(this.game); this.publish(); }
      if(this.vote===this.round&&this.peerVote===this.round&&this.active){this.round++;this.vote=0;MINI.restart();this.publish();}
      const msg=data.input;
      if(!this.active||!msg||msg.seq<=this.lastInput||msg.round!==this.round) return;
      this.lastInput=msg.seq;
      if(MINI.turn===1&&MINI.res==null&&msg.ply===MINI.g.ply()) MINI.g.apply(msg.action);
      this.publish();
    }else if(data.board && Object.hasOwn(MINIS,data.board.game)){
      const s=data.board;
      clearTimeout(this.deadline);
      if(!this.active||s.round!==this.round){
        this.active=true; this.round=s.round; ov('mrPop',false); MINI.start(s.game);
      }
      MINI.g.restore(s.state); MINI.turn=s.turn; MINI.syncTurn();
      if(s.result!=null&&MINI.res==null) MINI.finish(s.result);
    }
  },
  command(action){
    if(this.active&&this.role==='guest'){
      this.sub.presence({input:{round:this.round,seq:++this.seq,ply:MINI.g.ply(),action}});return;
    }
    MINI.g.apply(action); this.publish();
  },
  publish(){
    if(!this.active||this.role!=='host'||!MINI.g) return;
    const stamp=[this.round,MINI.turn,MINI.res,MINI.g.ply()].join('/');
    if(!MINI.g.animating?.()&&stamp===this.lastStamp) return;
    this.lastStamp=stamp;
    const board={game:MINI.id,round:this.round,turn:MINI.turn,result:MINI.res,state:MINI.g.snapshot()};
    const key=JSON.stringify(board);
    if(key!==this.lastState){ this.lastState=key; this.sub.presence({board}); }
  },
  again(){
    if(!this.active){MINI.restart();return;}
    this.vote=this.vote===this.round?0:this.round;
    this.sub.presence({vote:this.vote});this.receive();
  },
  canPlay(){return !this.active||MINI.turn===(this.role==='host'?0:1);}
};
$('quickJoin').onclick=()=>miniRoom.menu(null);
$('copyBattle').onclick=async()=>{try{await navigator.clipboard.writeText($('rCode').textContent);toast('방 코드를 복사했어요');}catch{toast('방 코드 '+$('rCode').textContent);}};
$('rulesBtn').onclick=()=>$('omRules').showModal();
$('mrHost').onclick=()=>miniRoom.connect('host');
$('mrInvite').onclick=async()=>{
  try{await navigator.clipboard.writeText(miniRoom.code);$('mrStatus').textContent='방 코드를 복사했어요. 상대에게 보내세요.';}
  catch{ $('mrStatus').textContent='위의 숫자 네 자리를 상대에게 보내세요.'; }
};
$('mrJoin').onclick=()=>miniRoom.connect('guest');
$('mrCode').onkeydown=e=>{ if(e.key==='Enter'&&!$('mrJoin').disabled) miniRoom.connect('guest'); };
addEventListener('pagehide',()=>miniRoom.close());

const MINI={players:MINI_PLAYERS,id:null,g:null,turn:0,res:null,B:300,cv:null,
  solo:false, botAt:0,
  open(){ const el=$('miniCards'); el.innerHTML='';
    for(const id in MINIS){ const M=MINIS[id], d=document.createElement('button'); d.className='mcard'; d.dataset.id=id;
      const cv=document.createElement('div'); cv.className='miniArt';
      const b=document.createElement('b'); b.textContent=M.name; const sp=document.createElement('span'); sp.textContent=M.desc;
      d.append(cv,b,sp); d.onclick=()=>{ AU.play('click'); ov('miniPop',false); if($('mRemote').getAttribute('aria-pressed')==='true') miniRoom.menu(id); else this.start(id); }; el.appendChild(d); }
    ov('miniPop',true); },
  start(id){ clearTimeout(this.resultTimer); this.solo=!miniRoom.active && $('mSolo').getAttribute('aria-pressed')==='true';
    $('mini').dataset.game=id;
    const me=localLook(), other={...MINI_PLAYERS[1-me.ch],ch:1-me.ch,tone:(me.tone+2)%5};
    const guest=miniRoom.active&&miniRoom.role==='guest';
    this.players=miniRoom.active?(guest?[miniRoom.otherLook,me]:[me,miniRoom.otherLook]):[me,other];
    this.players.forEach((look,i)=>{
      const panel=$('mP'+i);const mine=miniRoom.active&&i===Number(guest);
      panel.querySelector('b').textContent=look.name+(mine?' · 나':this.solo&&i===1?' AI':'');
      panel.style.borderBottom='5px solid '+TONES[look.tone].hex;
      panel.querySelector('canvas').style.background=TONES[look.tone].hex+'33';
    });
    $('rulesBtn').hidden=id!=='omok';
    this.id=id; const M=MINIS[id]; this.res=null;
    const api={ setTurn:p=>{ this.turn=p; this.botAt=this.solo&&p===1?performance.now()+560:0; this.syncTurn(); }, finish:w=>this.finish(w), sfx:n=>AU.play(n), players:this.players };
    try{ if(!(history.state&&history.state.ov)) history.pushState({ov:1},''); }catch(e){}
    $('mP0').querySelector('i').textContent='흑 · 선공'; $('mP1').querySelector('i').textContent='백 · 후공'; this.g=M.make(api); $('mTitle').textContent=M.name; $('mRes').classList.remove('on'); show('mini'); this.layout(); this.g.reset(); this.faces(); this.syncTurn(); },
  exit(){ miniRoom.close(); clearTimeout(this.resultTimer); this.botAt=0; this.id=null; this.g=null; $('mRes').classList.remove('on'); show('lobby'); updLobby(); },
  restart(){ clearTimeout(this.resultTimer); if(!this.g) return; $('mRes').classList.remove('on'); this.res=null; this.g.reset(); this.faces(); this.syncTurn(); },
  faces(ex){ for(let p=0;p<2;p++){ const cv=$('mF'+p); const e=ex?ex[p]:'smile'; drawFaceCanvas(cv,this.players[p].ch,e,false,this.players[p].tone); } },
  syncTurn(){ for(let p=0;p<2;p++) $('mP'+p).classList.toggle('on',this.res==null&&this.turn===p); },
  finish(w){ this.res=w; this.syncTurn(); AU.play(w<0?'draw':'win');
    this.faces(w<0?['surprise','surprise']:[w===0?'laugh':'cry',w===1?'laugh':'cry']);
    this.resultTimer=setTimeout(()=>{ if(this.res==null) return; const r=$('mRes'); $('mResT').textContent=w<0?'무승부!':this.players[w].name+' 승리!';
      drawFaceCanvas($('mResF'),w<0?0:this.players[w].ch,w<0?'surprise':'laugh',false,w<0?0:this.players[w].tone); r.classList.add('on'); },700); },
  layout(){ if(!isOn('mini')&&!this.id) return; const side=Math.max(112,Math.min(210,W*0.2)), pad=10;
    const B=Math.floor(Math.max(200,Math.min(H-pad*2-SAFE.t-SAFE.b,W-side*2-pad*4-SAFE.l-SAFE.r))); this.B=B;
    const cv=$('mcv'), d=Math.min(2,window.devicePixelRatio||1); cv.width=Math.round(B*d); cv.height=Math.round(B*d); cv.style.width=cv.style.height=B+'px';
    if(this.g) this.g.layout(B); },
  frame(t,dt){ if(!this.g||!isOn('mini')) return; if(this.botAt && performance.now()>=this.botAt && this.res==null){
      this.botAt=0; this.g.bot();
    }
    if(this.g.update&&(!miniRoom.active||miniRoom.role==='host')) this.g.update(dt);
    if(miniRoom.active&&miniRoom.role==='host'&&performance.now()>=miniRoom.nextSend){
      miniRoom.nextSend=performance.now()+60; miniRoom.publish();
    }
    const cv=$('mcv'), c=cv.getContext('2d'), d=cv.width/this.B; c.setTransform(d,0,0,d,0,0); c.clearRect(0,0,this.B,this.B); this.g.draw(c,this.B,t,dt);
    if(miniRoom.active){
      const label=miniRoom.vote===miniRoom.round?'요청 취소':miniRoom.peerVote===miniRoom.round?'재대국 수락':'재대국 요청';
      for(const id of ['mRe','mRe2']) if($(id).textContent!==label) $(id).textContent=label;
    }else{for(const id of ['mRe','mRe2']) if($(id).textContent!=='다시하기') $(id).textContent='다시하기';}
    if(this.g.counts){
      this.g.counts().forEach((n,i)=>{const el=$('mP'+i).querySelector('i'); const s=(i?'백':'흑')+' · '+n+'알'; if(el.textContent!==s) el.textContent=s;});
    }
    const h=this.g.feedback?.()|| (miniRoom.active&&!miniRoom.canPlay()?'상대의 차례예요':this.solo&&this.turn===1&&this.res==null?this.players[1].name+'의 차례예요':this.g.hint()); const hn=$('mHint'); if(hn.textContent!==h) hn.textContent=h; },
  pt(e){ const r=$('mcv').getBoundingClientRect(); return [(e.clientX-r.left)*this.B/r.width,(e.clientY-r.top)*this.B/r.height]; }
};
{ const cv=$('mcv');
  cv.addEventListener('pointerdown',e=>{ if(!MINI.g || !miniRoom.canPlay() || !e.isPrimary || (MINI.solo&&MINI.turn===1)) return; e.preventDefault(); AU.init(); try{ cv.setPointerCapture(e.pointerId); }catch(_){} const [x,y]=MINI.pt(e); MINI.g.down(x,y,e); });
  cv.addEventListener('pointermove',e=>{ if(!MINI.g || !miniRoom.canPlay() || !e.isPrimary || (MINI.solo&&MINI.turn===1)) return; const [x,y]=MINI.pt(e); MINI.g.move(x,y,e); });
  const up=e=>{ if(!MINI.g || !miniRoom.canPlay() || !e.isPrimary || (MINI.solo&&MINI.turn===1)) return; const [x,y]=MINI.pt(e); MINI.g.up(x,y,e); };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',()=>MINI.g?.cancel?.());
  for(const btn of [$('mSolo'),$('mDuo'),$('mRemote')]) btn.onclick=()=>{
    for(const el of [$('mSolo'),$('mDuo'),$('mRemote')]) el.setAttribute('aria-pressed',String(btn===el));
    $('mModeHint').textContent=btn.id==='mSolo'?'AI와 대결해요':btn.id==='mRemote'?'게임을 골라 초대방을 열어요':'한 기기에서 번갈아 대결해요';
  };
  $('mRe').onclick=$('mRe2').onclick=()=>{ AU.play('click'); miniRoom.again(); };
  $('mBack').onclick=$('mBack2').onclick=()=>{ AU.play('click'); MINI.exit(); };
}