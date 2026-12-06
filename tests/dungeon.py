"""두리 던전 검증. CHROMIUM_EXECUTABLE에 Chromium 경로를 지정하고 실행한다.
DURI_PREVIEWS에 폴더를 지정하면 단계별 화면을 저장한다."""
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
errors=[]; missing=[]
shots=os.getenv('DURI_PREVIEWS')
def snap(p,key):
    if shots: p.wait_for_timeout(250); p.screenshot(path=f'{shots}/{key}.png')
def page(browser,**kw):
    ctx=browser.new_context(viewport={'width':844,'height':390},**kw)
    ctx.add_init_script(path=root/'tests/fakepeer.js')
    ctx.add_init_script("Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined;localStorage.clear();")
    p=ctx.new_page(); p.set_default_timeout(6000)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m: errors.append(m.text) if m.type=='error' and '404' not in m.text else None)
    p.on('response',lambda r: missing.append(r.url) if r.status>=400 else None)
    p.goto(url); p.wait_for_selector('#lobby.on'); return p
JS=lambda p,e: p.evaluate('(()=>{const g=__wbp.MINI.g,S=g.S,P=S.p;'+e+'})()')
def clear_room(a):
    """현재 방의 적을 모두 체력 1로 만들어 물폭탄(A)으로 정리한다."""
    for _ in range(6):
        if JS(a,'return S.foes.filter(f=>f.hp>0).length')==0 and JS(a,'return S.wave>=S.R.waves.length-1'): return
        JS(a,'P.inv=9; P.mp=P.mmp; P.cds=[0,0,0,0,0,0]; P.st="idle"; for(const f of S.foes){ if(f.hp>0){ f.hp=1; f.z=0; f.st="idle"; f.x=P.x+6; f.y=P.y; } }')
        a.keyboard.press('a'); a.wait_for_timeout(450)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--mute-audio'])
    a=page(browser)
    a.click('#bGame'); a.click('#mDuo')
    assert 'off' in a.get_attribute('[data-id=dungeon]','class')    # 둘이 하기에서는 막힘
    a.click('#mSolo'); a.click('[data-id=dungeon]'); a.wait_for_selector('#mini.on.wide')
    box=a.locator('#mcv').bounding_box(); assert box['width']>=840 and box['height']>=385, box   # 화면 전체
    assert JS(a,'return S.state')=='intro'; snap(a,'d1-intro')
    a.keyboard.press('z'); a.wait_for_timeout(300)
    assert JS(a,'return [S.state,S.room]')==['play',0]
    x0=JS(a,'return P.x'); a.keyboard.down('ArrowRight'); a.wait_for_timeout(450); a.keyboard.up('ArrowRight')
    x1=JS(a,'return P.x'); assert x1>x0+8, (x0,x1)
    # 같은 방향 두 번 → 달리기
    a.keyboard.press('ArrowRight'); a.keyboard.down('ArrowRight'); a.wait_for_timeout(120)
    assert JS(a,'return P.st')=='run'; a.keyboard.up('ArrowRight')
    # 3연타
    JS(a,'P.inv=9; const f=S.foes[0]; f.x=P.x+10; f.y=P.y; f.cd=9;')
    a.wait_for_timeout(100)
    for _ in range(3): a.keyboard.press('z'); a.wait_for_timeout(170)
    a.wait_for_timeout(400)
    assert JS(a,'return S.maxCombo')>=2, '연속 공격'
    snap(a,'d2-combo')
    # 스킬 6개가 모두 나가는지 (MP 소모, 쿨타임)
    for i,k in enumerate('asdfgh'):
        JS(a,'P.mp=P.mmp; P.st="idle"; P.inv=9;'); a.keyboard.press(k); a.wait_for_timeout(1300 if k=='h' else 450)
        assert JS(a,f'return P.cds[{i}]')>0, f'스킬 {k}'
        if k=='h': snap(a,'d3-ult')
    for room in range(4):
        clear_room(a)
        assert JS(a,'return S.foes.every(f=>f.hp<=0)'), f'{room}번 방 정리'
        if room==1: snap(a,'d4-room2')
        a.keyboard.down('ArrowRight'); JS(a,'P.x=S.R.w+1'); a.wait_for_timeout(200); a.keyboard.up('ArrowRight'); a.wait_for_timeout(150)
        assert JS(a,'return S.room')==room+1, f'{room+1}번 방 입장'
    # 보스 패턴이 실제로 돌아가는지 몇 초 지켜본다 (플레이어 무적)
    a.wait_for_timeout(2600)
    seen=set()
    for _ in range(80):
        if len(seen-{''})>=3: break
        JS(a,'P.inv=9; P.hp=P.mhp;'); seen.add(JS(a,'const b=S.foes.find(f=>f.E.boss); return b&&b.act||""')); a.wait_for_timeout(150)
    snap(a,'d5-boss')
    assert JS(a,'return S.foes.some(f=>f.E.boss)')
    assert len(seen-{''})>=2, f'보스 패턴: {seen}'
    JS(a,'const b=S.foes.find(f=>f.E.boss); b.hp=500; b.st="idle"; b.z=0; b.x=P.x+8; b.y=P.y; P.inv=9; P.cds=[0,0,0,0,0,0]; P.mp=P.mmp; P.st="idle";')
    a.wait_for_timeout(100); snap(a,'d6-bossbar')
    JS(a,'const b=S.foes.find(f=>f.E.boss); b.hp=1;'); a.keyboard.press('a'); a.wait_for_timeout(300)
    assert JS(a,'return S.state')=='clear'
    a.wait_for_timeout(2300); snap(a,'d7-clear')
    a.wait_for_selector('#mRes.on'); assert '클리어' in a.inner_text('#mResT')
    lv=a.evaluate("JSON.parse(localStorage.getItem('wbp2_dun'+__wbp.sel.ch))")
    assert lv and lv['lv']>1, lv    # 경험치가 저장되어 레벨이 오름
    a.click('#mRe2'); a.wait_for_timeout(100); assert JS(a,'return S.state')=='intro' and not a.is_visible('#mRes.on')
    a.keyboard.press('z'); a.wait_for_timeout(200)
    JS(a,'P.hp=1; P.inv=0; const f=S.foes[0]; f.x=P.x+5; f.y=P.y; f.cd=0; f.st="act"; f.act="lunge"; f.actT=.5;')
    a.wait_for_selector('#mRes.on'); assert '쓰러' in a.inner_text('#mResT')
    # 나가기 버튼(오른쪽 위 ✕)
    a.click('#mRe2'); a.mouse.click(box['x']+box['width']-12,box['y']+12); a.wait_for_selector('#lobby.on')
    assert not a.evaluate("document.getElementById('mini').classList.contains('wide')")
    # 모바일 터치
    t=page(browser,has_touch=True,is_mobile=True)
    t.tap('#bGame'); t.tap('#mSolo'); t.tap('[data-id=dungeon]'); t.wait_for_selector('#mini.on')
    b=t.locator('#mcv').bounding_box(); VW=t.evaluate('100*innerWidth/innerHeight')
    P=lambda x,y:(b['x']+b['width']*x/VW,b['y']+b['height']*y/100)
    t.touchscreen.tap(*P(VW/2,62)); t.wait_for_timeout(200)
    assert JS(t,'return S.state')=='play'
    JS(t,'P.inv=9')
    t.touchscreen.tap(*P(VW-15,82)); t.wait_for_timeout(250); assert JS(t,'return S.p.st')=='atk' or JS(t,'return S.dealt')>=0
    import math
    a0=200*math.pi/180; t.touchscreen.tap(*P(VW-15+math.cos(a0)*17,82+math.sin(a0)*17*1.02)); t.wait_for_timeout(250)
    assert JS(t,'return P.cds[0]')>0, '터치 스킬 버튼'
    snap(t,'d8-touch')
    browser.close()
assert not errors, errors
print('dungeon ok')
if missing: print('404:',sorted(set(m.split('/',3)[-1] for m in missing)))
