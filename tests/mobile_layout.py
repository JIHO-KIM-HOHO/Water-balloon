from playwright.sync_api import sync_playwright
from pathlib import Path
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
 p=b.new_page();p.add_init_script(path=root/'tests/fakepeer.js')
 p.goto((root/'index.html').as_uri(),wait_until='domcontentloaded')
 p.evaluate("Object.defineProperty(document.documentElement,'requestFullscreen',{value:undefined,configurable:true});Object.defineProperty(document.documentElement,'webkitRequestFullscreen',{value:undefined,configurable:true})")
 for width,height in [(667,375),(740,360),(844,390),(568,320)]:
  p.set_viewport_size(dict(width=width,height=height))
  p.click('#bSet1');p.click('#bSetClose')
  p.click('#bGame');p.click('#mRemote');p.click('#cardBalloon');p.click('#bCreate');p.wait_for_selector('#room.on')
  r=p.locator('#rCode').bounding_box();assert r['y']>=0 and r['y']+r['height']<=height
  assert p.locator('#rCode').evaluate('(e)=>{let r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
  p.click('#bLeaveRoom')
  print(width,height,'OK',flush=True)
 p.evaluate("Object.defineProperty(document.documentElement,'requestFullscreen',{value:undefined});Object.defineProperty(document.documentElement,'webkitRequestFullscreen',{value:undefined})")
 p.click('#bFull');p.wait_for_selector('#fullHelp[open]');p.click('#fullHelp button')
 p.click('#bGame');p.click('#mSolo');p.click('#cardBalloon');print('practice open',flush=True)
 p.click('#bPStart');p.wait_for_selector('#joyZone')
 z=p.locator('#joyZone');r=z.bounding_box();x=r['x']+r['width']*.45;y=r['height']-25
 p.mouse.move(x,y);p.mouse.down()
 assert p.evaluate('window.__wbp.IN.dir')==2
 p.evaluate("dispatchEvent(new Event('blur'))")
 assert p.evaluate('window.__wbp.IN.dir')==-1
 p.mouse.up();print('fullscreen guide and joystick reset OK')
