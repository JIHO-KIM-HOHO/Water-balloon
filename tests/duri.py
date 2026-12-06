"""Launch with CHROMIUM_EXECUTABLE set to a local Chromium. No real peer service needed."""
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
errors=[]
def snap(page,key):
    if os.getenv('DURI_PREVIEWS'):
        page.wait_for_timeout(480)
        page.screenshot(path=os.environ['DURI_PREVIEWS']+'/'+key+'.png')
def tab(ctx):
    page=ctx.new_page()
    page.set_default_timeout(6000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
    page.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    page.goto(url)
    page.wait_for_selector('#lobby.on')
    return page
def click(p,*ids):
    for id in ids: p.click('#'+id)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--mute-audio'])
    ctx=browser.new_context(viewport={'width':844,'height':390})
    ctx.add_init_script(path=root/'tests/fakepeer.js')
    ctx.add_init_script("Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined;")
    a=tab(ctx)
    snap(a,'01-home')
    click(a,'bCustom')
    snap(a,'02-skins')
    a.select_option('#skinChoice','6')
    a.click('#chCards button:last-child')
    a.click('#swatches button:nth-child(3)')
    click(a,'wardDone')
    a.reload()
    a.wait_for_selector('#lobby.on')
    assert a.evaluate('[__wbp.sel.ch,__wbp.sel.skin,__wbp.sel.tone]')==[1,6,2]
    click(a,'bCustom')
    a.select_option('#skinChoice','2')
    a.click('[data-close=customPop]')
    assert a.evaluate('__wbp.sel.skin')==6
    click(a,'bSet1')
    snap(a,'03-settings')
    click(a,'bSetClose','bGame','mDuo')
    snap(a,'04-choose')
    a.click('[data-id=omok]')
    a.click('#mcv')
    a.click('#mcv')
    snap(a,'05-omok')
    assert a.evaluate('__wbp.MINI.turn')==1
    # Play a legal alternating continuation ending in five black stones.
    a.evaluate('for(const i of [15,113,16,114,17,115,18,116]) __wbp.MINI.g.apply(i)')
    a.wait_for_selector('#mRes.on')
    assert a.evaluate('__wbp.MINI.res')==0
    snap(a,'07-result')
    click(a,'mBack2','bGame','mDuo')
    a.click('[data-id=alkkagi]')
    snap(a,'06-alkkagi')
    box=a.locator('#mcv').bounding_box()
    x=box['x']+.17*box['width']
    a.mouse.move(x,box['y']+.8*box['height'])
    a.mouse.down()
    a.mouse.move(x,box['y']+.96*box['height'],steps=5)
    a.mouse.up()
    a.wait_for_function('__wbp.MINI.g.ply()===1')
    click(a,'mBack','xBadge')
    assert '오목' in a.inner_text('#historyList')
    snap(a,'08-album')
    a.click('[data-close=usPop]')
    print('skins, settings, boards, result UI and album OK',flush=True)
    b=tab(ctx)
    click(b,'bCustom')
    b.click('#chCards button:first-child')
    b.select_option('#skinChoice','5')
    b.click('#swatches button:first-child')
    click(b,'wardDone')
    for p in [a,b]: click(p,'bGame','mRemote','cardBalloon')
    snap(a,'09-invite')
    click(a,'bCreate')
    a.wait_for_selector('#room.on')
    snap(a,'10-room')
    code=a.inner_text('#rCode')
    assert len(code)==4
    b.fill('#joinCode',code)
    click(b,'bJoin')
    a.wait_for_selector('#bStart:enabled')
    click(a,'bStart')
    for p in [a,b]:
        p.wait_for_function("!!__wbp.G && __wbp.mode!=='menu'")
    for p in [a,b]:
        p.wait_for_function("__wbp.G?.phase==='play'")
        assert p.evaluate('__wbp.snapOf(__wbp.G).skins')==[6,5]
    a.wait_for_timeout(500)
    snap(a,'11-match')
    assert all(p.evaluate("__wbp.G?.phase==='play'") for p in [a,b])
    assert a.evaluate('__wbp.mode')=='host' and b.evaluate('__wbp.mode')=='guest'
    print('two-tab room, join and start OK',flush=True)
    assert not errors,errors[:4]
    browser.close()
server.shutdown()
