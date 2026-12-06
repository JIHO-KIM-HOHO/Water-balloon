"""두리 던전 2인 협동 검증. 같은 브라우저의 두 탭을 가짜 PeerJS(tests/fakepeer.js)로 잇는다.
실행: CHROMIUM_EXECUTABLE=<Chromium 경로> python tests/dungeon_coop.py  (DURI_PREVIEWS=<폴더> 지정 시 화면 저장)"""
import os
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
errors=[]; shots=os.getenv('DURI_PREVIEWS')
def snap(p,key):
    if shots: p.wait_for_timeout(250); p.screenshot(path=f'{shots}/{key}.png')
JS=lambda p,e: p.evaluate('(()=>{const g=__wbp.MINI.g,S=g.S;'+e+'})()')
def wait(p,cond,ms=4000,msg=''):
    for _ in range(ms//50):
        if JS(p,'return !!('+cond+')'): return
        p.wait_for_timeout(50)
    raise AssertionError(msg or cond)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--mute-audio'])
    ctx=browser.new_context(viewport={'width':844,'height':390})
    ctx.add_init_script(path=root/'tests/fakepeer.js')
    ctx.add_init_script("Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined;")
    pages=[]
    for name,ch in [('방장',0),('참가',1)]:
        p=ctx.new_page(); p.set_default_timeout(8000)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('console',lambda m: errors.append(m.text) if m.type=='error' and '404' not in m.text else None)
        p.goto(url); p.wait_for_selector('#lobby.on'); pages.append(p)
    a,b=pages
    b.evaluate("__wbp.sel.ch=1")                         # 참가자는 리리
    a.click('#bGame'); a.click('#mRemote'); a.click('[data-id=dungeon]'); a.wait_for_selector('#mrPop.on')
    a.click('#mrHost'); a.wait_for_function("/^\\d{4}$/.test(document.getElementById('mrInvite').textContent)")
    code=a.inner_text('#mrInvite')
    b.click('#bGame'); b.click('#mRemote'); b.click('[data-id=dungeon]'); b.fill('#mrCode',code); b.click('#mrJoin')
    for p in pages: p.wait_for_selector('#mini.on.wide')
    wait(b,'S.R&&S.ps.length===2',msg='참가자 상태 수신')
    assert JS(a,'return S.ps.length')==2
    assert JS(b,'return [S.ps[0].ch,S.ps[1].ch]')==[0,1]
    snap(b,'c1-intro-guest')
    # 참가자가 시작 → 방장 쪽에서 시작
    b.keyboard.press('z'); wait(a,'S.state==="play"',msg='참가자 시작 입력')
    wait(b,'S.state==="play"')
    # 참가자 이동이 방장 계산에 반영되고 다시 참가자 화면에 돌아오는지
    x0=JS(a,'return S.ps[1].x'); b.keyboard.down('ArrowRight'); b.wait_for_timeout(600); b.keyboard.up('ArrowRight')
    wait(a,f'S.ps[1].x>{x0}+8',msg='참가자 이동')
    wait(b,f'S.ps[1].x>{x0}+8',msg='참가자 화면 반영')
    # 참가자 스킬: 방장에서 MP 소모와 쿨타임
    JS(a,'S.ps[1].mp=S.ps[1].mmp; S.ps.forEach(p=>p.inv=99);')
    b.keyboard.press('a'); wait(a,'S.ps[1].cds[0]>0',msg='참가자 스킬'); wait(b,'S.ps[1].cds[0]>0')
    # 방장 공격으로 맞은 적이 참가자 화면에서도 줄어드는지
    JS(a,'const f=S.foes[0]; f.x=S.ps[0].x+8; f.y=S.ps[0].y; f.cd=9;'); hp0=JS(a,'return S.foes[0].hp')
    a.keyboard.press('z'); a.wait_for_timeout(400)
    fid=JS(a,'return S.foes[0].id')
    wait(b,f'S.foes.some(f=>f.id==={fid}&&f.hp<{hp0})||!S.foes.some(f=>f.id==={fid})',msg='적 체력 동기화')
    wait(b,'S.fx.some(f=>f.t==="num")||S.kills>0',2000,'이펙트 이벤트 전달')
    snap(b,'c2-fight-guest'); snap(a,'c2-fight-host')
    # 방 4개 정리 후 보스 방
    for room in range(4):
        for _ in range(8):
            if JS(a,'return S.foes.every(f=>f.hp<=0)&&S.wave>=S.R.waves.length-1'): break
            JS(a,'S.ps.forEach(p=>{p.inv=99;p.mp=p.mmp;p.cds=[0,0,0,0,0,0];p.st="idle";}); const P=S.ps[0]; for(const f of S.foes) if(f.hp>0){ f.hp=1; f.z=0; f.st="idle"; f.x=P.x+6; f.y=P.y; }')
            a.keyboard.press('a'); a.wait_for_timeout(450)
        JS(a,'S.ps[1].x=S.R.w+3'); wait(a,f'S.room==={room+1}',msg=f'{room+1}번 방')
        wait(b,f'S.room==={room+1}',msg=f'참가자 {room+1}번 방')
    wait(b,'S.foes.some(f=>f.E.boss)'); a.wait_for_timeout(2500); snap(b,'c3-boss-guest')
    # 한 명이 쓰러져도 계속, 다른 한 명이 보스를 잡으면 클리어
    JS(a,'const p=S.ps[1]; p.inv=0; p.st="idle"; p.hp=1; const b=S.foes.find(f=>f.E.boss); p.x=b.x; p.y=b.y; b.st="act"; b.act="charge"; b.actT=.5; b.z=0;')
    wait(a,'S.ps[1].hp<=0',msg='참가자 쓰러짐'); assert JS(a,'return S.state')=='play'
    wait(b,'S.ps[1].hp<=0'); snap(b,'c4-down-guest')
    JS(a,'const b=S.foes.find(f=>f.E.boss); b.hp=1; b.st="idle"; b.x=S.ps[0].x+8; b.y=S.ps[0].y; S.ps[0].inv=99; S.ps[0].cds=[0,0,0,0,0,0]; S.ps[0].mp=S.ps[0].mmp; S.ps[0].st="idle";')
    a.keyboard.press('a'); wait(a,'S.state==="clear"',msg='협동 클리어')
    for p in pages: p.wait_for_selector('#mRes.on')
    assert '함께' in a.inner_text('#mResT') and '함께' in b.inner_text('#mResT'), b.inner_text('#mResT')
    snap(b,'c5-clear-guest')
    lv=b.evaluate("JSON.parse(localStorage.getItem('wbp2_dun1'))"); assert lv and lv['lv']>1, lv   # 참가자 레벨 저장
    # 다시하기 투표 → 둘 다 처음 화면
    a.click('#mRe2'); b.click('#mRe2')
    for p in pages: wait(p,'S.state==="intro"',msg='재시작')
    # 참가자가 나가면 방장에게 안내
    b.mouse.click(844-12,12); b.wait_for_selector('#lobby.on')
    a.wait_for_selector('#mrPop.on',timeout=9000); assert '끊겼' in a.inner_text('#mrStatus')
    browser.close()
assert not errors, errors
print('dungeon coop ok')
