/* ============================== 미니게임 (확장형 등록 구조) ==============================
   MINIS[id] = {name, desc, icon(c,w,h), make(api)}  →  make()가 돌려주는 게임 객체:
     {reset(), layout(B), draw(c,B,t,dt), down(x,y,e), move(x,y,e), up(x,y,e)}
   api: {setTurn(p), finish(winner|-1), sfx(name), players}
   새 미니게임은 MINIS에 항목 하나만 추가하면 로비 미니게임 목록에 자동으로 나타납니다.        */
const MINI_PLAYERS=[{ch:0,name:'멍멍이',stone:'흑'},{ch:1,name:'토순이',stone:'백'}];
function drawStone(c,x,y,r,white,glow){
  c.save();
  c.fillStyle='rgba(30,15,5,.35)'; c.beginPath(); c.ellipse(x+r*0.1,y+r*0.22,r*0.98,r*0.9,0,0,6.283); c.fill();
  const g=c.createRadialGradient(x-r*0.35,y-r*0.4,r*0.08,x,y,r*1.05);
  if(white){ g.addColorStop(0,'#ffffff'); g.addColorStop(0.55,'#f1f3f8'); g.addColorStop(1,'#b9c2d2'); }
  else { g.addColorStop(0,'#7a7f8c'); g.addColorStop(0.35,'#2b2e36'); g.addColorStop(1,'#0b0c10'); }
  c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,6.283); c.fill();
  c.lineWidth=Math.max(1,r*0.07); c.strokeStyle=white?'#8b95a8':'#000'; c.stroke();
  c.fillStyle=white?'rgba(255,255,255,.9)':'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(x-r*0.35,y-r*0.42,r*0.3,r*0.16,-0.6,0,6.283); c.fill();
  if(glow){ c.lineWidth=Math.max(2,r*0.2); c.strokeStyle=glow; c.beginPath(); c.arc(x,y,r*1.18,0,6.283); c.stroke(); }
  c.restore();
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
  const reset=()=>{ g=new Int8Array(N*N); turn=0; last=-1; ghost=null; over=false; winLine=null; moves=0; api.setTurn(0); };
  const at=(x,y)=>{ const cx=Math.round((x-m)/cs), cy=Math.round((y-m)/cs); if(cx<0||cy<0||cx>=N||cy>=N) return null;
    const px=m+cx*cs, py=m+cy*cs; if(Math.hypot(px-x,py-y)>cs*0.62) return null; return cy*N+cx; };
  const check=(i,p)=>{ const x=i%N, y=(i/N)|0;
    for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){ const line=[i];
      for(const s of [1,-1]){ let k=1; while(true){ const xx=x+dx*k*s, yy=y+dy*k*s; if(xx<0||yy<0||xx>=N||yy>=N||g[yy*N+xx]!==p+1) break; line.push(yy*N+xx); k++; } }
      if(line.length>=5) return line; } return null; };
  const place=i=>{ if(over||i==null||g[i]) return; g[i]=turn+1; last=i; ghost=null; moves++; api.sfx('place'); vib(10);
    const w=check(i,turn); if(w){ winLine=w; over=true; api.finish(turn); return; }
    if(moves>=N*N){ over=true; api.finish(-1); return; }
    turn=1-turn; api.setTurn(turn); };
  return {
    reset, layout(b){ B=b; m=B*0.06; cs=(B-2*m)/(N-1); },
    hint(){ return over?'':(ghost!=null?'같은 자리를 한 번 더 누르면 놓여요':'놓을 자리를 누르세요'); },
    draw(c,b,t){
      woodBoard(c,0,0,B,B,B*0.04);
      c.strokeStyle='rgba(80,45,15,.85)'; c.lineWidth=Math.max(1,B*0.0028); c.beginPath();
      for(let k=0;k<N;k++){ const v=m+k*cs; c.moveTo(m,v); c.lineTo(B-m,v); c.moveTo(v,m); c.lineTo(v,B-m); } c.stroke();
      c.lineWidth=Math.max(2,B*0.005); c.strokeRect(m,m,B-2*m,B-2*m);
      c.fillStyle='#50300f'; for(const [x,y] of [[3,3],[3,11],[7,7],[11,3],[11,11]]){ c.beginPath(); c.arc(m+x*cs,m+y*cs,cs*0.12,0,6.283); c.fill(); }
      const r=cs*0.45;
      for(let i=0;i<N*N;i++) if(g[i]){ const x=m+(i%N)*cs, y=m+((i/N)|0)*cs; drawStone(c,x,y,r,g[i]===2); }
      if(last>=0&&!winLine){ const x=m+(last%N)*cs, y=m+((last/N)|0)*cs; c.fillStyle='#ff4d6d'; c.beginPath(); c.arc(x,y,r*0.24,0,6.283); c.fill(); }
      if(winLine){ const pu=0.6+0.4*Math.sin(t*6); for(const i of winLine){ const x=m+(i%N)*cs, y=m+((i/N)|0)*cs; c.strokeStyle=`rgba(255,214,80,${pu})`; c.lineWidth=Math.max(3,r*0.3); c.beginPath(); c.arc(x,y,r*1.2,0,6.283); c.stroke(); } }
      const gi=ghost!=null?ghost:hover; if(gi!=null&&!over&&!g[gi]){ const x=m+(gi%N)*cs, y=m+((gi/N)|0)*cs;
        c.globalAlpha=ghost!=null?0.75:0.45; drawStone(c,x,y,r,turn===1,ghost!=null?'#ffd54a':null); c.globalAlpha=1;
        if(ghost!=null){ c.strokeStyle='rgba(255,214,80,.8)'; c.lineWidth=2; c.setLineDash([4,4]); c.beginPath(); c.moveTo(x,m); c.lineTo(x,B-m); c.moveTo(m,y); c.lineTo(B-m,y); c.stroke(); c.setLineDash([]); } }
    },
    down(x,y,e){ if(over) return; const i=at(x,y); if(i==null||g[i]) return;
      if(e.pointerType==='mouse') place(i); else if(ghost===i) place(i); else { ghost=i; api.sfx('select'); } },
    move(x,y,e){ hover=e.pointerType==='mouse'?at(x,y):null; },
    up(){}
  };
}

/* ------------------------------ 알까기 ------------------------------ */
function makeAlkkagi(api){
  const PER=6; let st=[], turn=0, B=400, sel=null, drag=null, moving=false, over=false, R=16, lastHit=0, shots=0;
  const reset=()=>{ st=[]; for(let p=0;p<2;p++) for(let k=0;k<PER;k++){ st.push({p,x:0.17+k*0.132,y:p===0?0.8:0.2,vx:0,vy:0,fall:0,alive:true}); }
    turn=0; sel=null; drag=null; moving=false; over=false; shots=0; api.setTurn(0); };
  const alive=p=>st.filter(s=>s.alive&&s.fall===0&&(p==null||s.p===p));
  const MAXP=0.32, VMAX=2.4, FR=0.9; // 비율 단위 (판 크기=1)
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
  function endTurn(){ const a=alive(0).length, b=alive(1).length;
    if(a===0||b===0){ over=true; api.finish(a===0&&b===0?-1:a===0?1:0); return; }
    turn=1-turn; api.setTurn(turn); }
  return {
    reset, layout(b){ B=b; R=B*0.042; },
    hint(){ return over?'':moving?'':'내 알을 끌어당겼다 놓으면 날아가요'; },
    update(dt){ if(!moving) return; let any=false; const sub=4; for(let k=0;k<sub;k++) any=step(dt/sub)||any; if(!any){ moving=false; endTurn(); } },
    draw(c,b,t){
      woodBoard(c,0,0,B,B,B*0.05);
      const m=B*0.035; c.strokeStyle='rgba(80,45,15,.45)'; c.lineWidth=Math.max(1,B*0.0025); c.beginPath();
      for(let k=0;k<9;k++){ const v=m+k*(B-2*m)/8; c.moveTo(m,v); c.lineTo(B-m,v); c.moveTo(v,m); c.lineTo(v,B-m); } c.stroke();
      c.strokeStyle='rgba(232,56,63,.55)'; c.lineWidth=Math.max(2,B*0.006); c.setLineDash([B*0.02,B*0.015]); c.strokeRect(m,m,B-2*m,B-2*m); c.setLineDash([]);
      for(const s of st){ if(!s.alive) continue; const k=s.fall?Math.max(0,1-s.fall/0.45):1; c.globalAlpha=k;
        const mine=!over&&!moving&&s.p===turn; drawStone(c,s.x*B,s.y*B,R*(0.4+0.6*k),s.p===1,mine?(s===sel?'#ffd54a':'rgba(255,214,80,.45)'):null); c.globalAlpha=1; }
      if(sel&&drag){ const dx=drag.sx-drag.x, dy=drag.sy-drag.y, L=Math.hypot(dx,dy), pw=Math.min(1,L/(MAXP*B)); if(pw>0.04){
        const ux=dx/L, uy=dy/L, x0=sel.x*B, y0=sel.y*B, len=R*1.4+pw*B*0.32;
        c.strokeStyle='rgba(255,255,255,.7)'; c.lineWidth=2; c.setLineDash([5,6]); c.beginPath(); c.moveTo(x0,y0); c.lineTo(x0-ux*Math.min(L,MAXP*B),y0-uy*Math.min(L,MAXP*B)); c.stroke(); c.setLineDash([]);
        const col=pw<0.4?'#5fd06a':pw<0.75?'#ffc21a':'#e8383f';
        c.strokeStyle=col; c.fillStyle=col; c.lineWidth=Math.max(4,R*0.42); c.lineCap='round'; c.beginPath(); c.moveTo(x0+ux*R*1.2,y0+uy*R*1.2); c.lineTo(x0+ux*len,y0+uy*len); c.stroke();
        c.beginPath(); c.moveTo(x0+ux*(len+R*0.9),y0+uy*(len+R*0.9)); c.lineTo(x0+ux*len-uy*R*0.7,y0+uy*len+ux*R*0.7); c.lineTo(x0+ux*len+uy*R*0.7,y0+uy*len-ux*R*0.7); c.closePath(); c.fill();
        c.font=`${Math.round(R*0.9)}px Jua,sans-serif`; c.textAlign='center'; c.lineWidth=4; c.strokeStyle='#4a2410'; c.strokeText(Math.round(pw*100)+'%',x0,y0-R*1.6); c.fillStyle='#fff'; c.fillText(Math.round(pw*100)+'%',x0,y0-R*1.6); } }
    },
    down(x,y){ if(over||moving) return; let best=null, bd=R*1.9; for(const s of alive(turn)){ const d=Math.hypot(s.x*B-x,s.y*B-y); if(d<bd){ bd=d; best=s; } }
      if(best){ sel=best; drag={sx:x,sy:y,x,y}; api.sfx('select'); } },
    move(x,y){ if(drag){ drag.x=x; drag.y=y; } },
    up(){ if(!sel||!drag) { sel=null; drag=null; return; } const dx=drag.sx-drag.x, dy=drag.sy-drag.y, L=Math.hypot(dx,dy), pw=Math.min(1,L/(MAXP*B));
      if(pw>0.06){ sel.vx=dx/L*pw*VMAX; sel.vy=dy/L*pw*VMAX; moving=true; shots++; api.sfx('swish'); vib(15); }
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

const MINI={id:null,g:null,turn:0,res:null,B:300,cv:null,
  open(){ const el=$('miniCards'); el.innerHTML='';
    for(const id in MINIS){ const M=MINIS[id], d=document.createElement('button'); d.className='mcard'; d.dataset.id=id;
      const cv=document.createElement('canvas'); cv.width=240; cv.height=170; M.icon(cv.getContext('2d'),240,170);
      const b=document.createElement('b'); b.textContent=M.name; const sp=document.createElement('span'); sp.textContent=M.desc;
      d.append(cv,b,sp); d.onclick=()=>{ AU.play('click'); ov('miniPop',false); this.start(id); }; el.appendChild(d); }
    ov('miniPop',true); },
  start(id){ this.id=id; const M=MINIS[id]; this.res=null;
    const api={ setTurn:p=>{ this.turn=p; this.syncTurn(); }, finish:w=>this.finish(w), sfx:n=>AU.play(n), players:MINI_PLAYERS };
    this.g=M.make(api); $('mTitle').textContent=M.name; $('mRes').classList.remove('on'); show('mini'); this.layout(); this.g.reset(); this.faces(); this.syncTurn(); },
  exit(){ this.id=null; this.g=null; $('mRes').classList.remove('on'); show('lobby'); updLobby(); },
  restart(){ if(!this.g) return; $('mRes').classList.remove('on'); this.res=null; this.g.reset(); this.faces(); this.syncTurn(); },
  faces(ex){ for(let p=0;p<2;p++){ const cv=$('mF'+p); const e=ex?ex[p]:'smile'; drawFaceCanvas(cv,MINI_PLAYERS[p].ch,e,false); } },
  syncTurn(){ for(let p=0;p<2;p++) $('mP'+p).classList.toggle('on',this.res==null&&this.turn===p); },
  finish(w){ this.res=w; this.syncTurn(); AU.play(w<0?'draw':'win');
    this.faces(w<0?['surprise','surprise']:[w===0?'laugh':'cry',w===1?'laugh':'cry']);
    setTimeout(()=>{ if(this.res==null) return; const r=$('mRes'); $('mResT').textContent=w<0?'무승부!':MINI_PLAYERS[w].name+' 승리!';
      drawFaceCanvas($('mResF'),w<0?0:MINI_PLAYERS[w].ch,w<0?'surprise':'laugh',false); r.classList.add('on'); },700); },
  layout(){ if(!isOn('mini')&&!this.id) return; const side=Math.max(112,Math.min(210,W*0.2)), pad=10;
    const B=Math.floor(Math.max(200,Math.min(H-pad*2-SAFE.t-SAFE.b,W-side*2-pad*4-SAFE.l-SAFE.r))); this.B=B;
    const cv=$('mcv'), d=Math.min(2,window.devicePixelRatio||1); cv.width=Math.round(B*d); cv.height=Math.round(B*d); cv.style.width=cv.style.height=B+'px';
    if(this.g) this.g.layout(B); },
  frame(t,dt){ if(!this.g||!isOn('mini')) return; if(this.g.update) this.g.update(dt);
    const cv=$('mcv'), c=cv.getContext('2d'), d=cv.width/this.B; c.setTransform(d,0,0,d,0,0); c.clearRect(0,0,this.B,this.B); this.g.draw(c,this.B,t,dt);
    const h=this.g.hint?this.g.hint():''; const hn=$('mHint'); if(hn.textContent!==h) hn.textContent=h; },
  pt(e){ const r=$('mcv').getBoundingClientRect(); return [(e.clientX-r.left)*this.B/r.width,(e.clientY-r.top)*this.B/r.height]; }
};
{ const cv=$('mcv');
  cv.addEventListener('pointerdown',e=>{ if(!MINI.g) return; e.preventDefault(); AU.init(); try{ cv.setPointerCapture(e.pointerId); }catch(_){} const [x,y]=MINI.pt(e); MINI.g.down(x,y,e); });
  cv.addEventListener('pointermove',e=>{ if(!MINI.g) return; const [x,y]=MINI.pt(e); MINI.g.move(x,y,e); });
  const up=e=>{ if(!MINI.g) return; const [x,y]=MINI.pt(e); MINI.g.up(x,y,e); };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  $('mRe').onclick=$('mRe2').onclick=()=>{ AU.play('click'); MINI.restart(); };
  $('mBack').onclick=$('mBack2').onclick=()=>{ AU.play('click'); MINI.exit(); };
}
