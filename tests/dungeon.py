"""두리 던전 시제품 검증. CHROMIUM_EXECUTABLE에 Chromium 경로를 지정하고 실행한다."""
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
errors=[]; missing=[]
shots=os.getenv('DURI_PREVIEWS')
def snap(p,key):
    if shots: p.wait_for_timeout(300); p.screenshot(path=f'{shots}/{key}.png')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--mute-audio'])
    ctx=browser.new_context(viewport={'width':844,'height':390})
    ctx.add_init_script(path=root/'tests/fakepeer.js')
    ctx.add_init_script("Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined;")
    a=ctx.new_page(); a.set_default_timeout(6000)
    a.on('pageerror',lambda e: errors.append(str(e)))
    a.on('console',lambda m: errors.append(m.text) if m.type=='error' and '404' not in m.text else None)
    a.on('response',lambda r: missing.append(r.url) if r.status>=400 else None)
    a.goto(f'http://127.0.0.1:{server.server_port}/'); a.wait_for_selector('#lobby.on')
    a.click('#bGame'); a.click('#mDuo')
    assert 'off' in a.get_attribute('[data-id=dungeon]','class')   # 둘이 하기에서는 막힘
    a.click('#mSolo'); snap(a,'d1-cards')
    a.click('[data-id=dungeon]'); a.wait_for_selector('#mini.on')
    S=lambda e: a.evaluate('(()=>{const S=__wbp.MINI.g.S;return '+e+'})()')
    assert S('S.state')=='intro'; snap(a,'d2-intro')
    a.keyboard.press('z'); a.wait_for_timeout(200)
    assert S('S.state')=='play' and S('S.room')==0
    # 이동과 공격이 실제로 반영되는지
    x0=S('S.p.x'); a.keyboard.down('ArrowRight'); a.wait_for_timeout(500); a.keyboard.up('ArrowRight')
    assert S('S.p.x')>x0+8, '오른쪽 이동'
    a.keyboard.down('z'); a.wait_for_timeout(150); a.keyboard.up('z'); a.keyboard.press('a'); a.wait_for_timeout(250)
    assert S('S.p.cds[0]')>0, '스킬 쿨타임'
    snap(a,'d3-play')
    # 방 3개를 정리하고 문으로 이동
    for room in range(3):
        for _ in range(4):
            a.evaluate('(()=>{const g=__wbp.MINI.g,S=g.S; S.p.hp=100; S.p.inv=5; for(const f of S.foes) f.hp=1; S.p.atk=0; })()')
            a.evaluate('(()=>{const S=__wbp.MINI.g.S; for(const f of S.foes){ f.x=S.p.x+S.p.face*8; f.y=S.p.y; } })()')
            a.keyboard.press('a'); a.wait_for_timeout(200)
            a.evaluate('__wbp.MINI.g.S.p.cds=[0,0,0]')
        assert S('S.foes.every(f=>f.hp<=0)'), f'{room}번 방 정리'
        a.keyboard.down('ArrowRight'); a.wait_for_timeout(100)
        a.evaluate('(()=>{const S=__wbp.MINI.g.S; S.p.x=999;})()'); a.wait_for_timeout(150); a.keyboard.up('ArrowRight'); a.wait_for_timeout(100)
        assert S('S.room')==room+1, f'{room+1}번 방 입장'
    a.wait_for_timeout(300); snap(a,'d4-boss')
    assert S('S.foes.some(f=>f.k==="boss")')
    a.evaluate('(()=>{const S=__wbp.MINI.g.S; S.foes[0].hp=1; S.foes[0].x=S.p.x+10; S.foes[0].y=S.p.y; S.p.face=1; S.p.inv=5;})()')
    a.keyboard.press('a'); a.wait_for_timeout(100)
    assert S('S.state')=='clear'
    a.wait_for_selector('#mRes.on'); assert '클리어' in a.inner_text('#mResT'); snap(a,'d5-clear')
    # 다시하기 → 쓰러지면 실패 문구
    a.click('#mRe2'); a.wait_for_timeout(100); assert S('S.state')=='intro'
    a.mouse.click(*[v for v in (lambda b:(b['x']+b['width']/2,b['y']+b['height']*.77))(a.locator('#mcv').bounding_box())])
    a.evaluate('(()=>{const S=__wbp.MINI.g.S; S.p.hp=1; S.p.inv=0; const f=S.foes[0]; f.x=S.p.x; f.y=S.p.y; f.cd=0;})()')
    a.wait_for_selector('#mRes.on'); assert '쓰러' in a.inner_text('#mResT')
    # 모바일 터치 버튼
    m=browser.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    m.add_init_script(path=root/'tests/fakepeer.js')
    m.add_init_script("Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined;")
    t=m.new_page(); t.on('pageerror',lambda e: errors.append(str(e)))
    t.goto(f'http://127.0.0.1:{server.server_port}/'); t.wait_for_selector('#lobby.on')
    t.tap('#bGame'); t.tap('#mSolo'); t.tap('[data-id=dungeon]'); t.wait_for_selector('#mini.on')
    b=t.locator('#mcv').bounding_box(); P=lambda x,y:(b['x']+b['width']*x/100,b['y']+b['height']*y/100)
    t.touchscreen.tap(*P(50,77)); t.wait_for_timeout(150)
    assert t.evaluate('__wbp.MINI.g.S.state')=='play'
    t.touchscreen.tap(*P(68,76)); t.wait_for_timeout(100)
    assert t.evaluate('__wbp.MINI.g.S.p.cds[0]')>0, '터치 스킬 버튼'
    if shots: t.wait_for_timeout(300); t.screenshot(path=f'{shots}/d6-touch.png')
    browser.close()
assert not errors, errors
print('dungeon ok'); print('missing (기존 파일 누락):',sorted(set(m.split('/',3)[-1] for m in missing)))
