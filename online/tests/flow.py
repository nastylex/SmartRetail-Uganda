"""Two-session integration test. Use a dedicated disposable account and an isolated test store."""
import os,secrets
from playwright.sync_api import sync_playwright
from pathlib import Path
url=os.environ.get('TEST_URL','http://localhost:3000')
email=os.environ['TEST_EMAIL']
pw=secrets.token_urlsafe(20)
with sync_playwright() as w:
 b=w.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']} if os.environ.get('HTTPS_PROXY') else None,executable_path=os.environ['CHROME'],args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns'])
 errors=[]
 def load(width,height):
  p=b.new_page(viewport=dict(width=width,height=height),permissions=['microphone'])
  p.set_default_timeout(25000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:print('console',m.text[:100],flush=True) if m.type=='error' else None)
  p.goto(url,wait_until='domcontentloaded')
  p.locator('#email').wait_for()
  p.evaluate('document.fonts.ready')
  return p
 def fill(id,v):p.locator('#'+id).fill(str(v))
 def click(label):p.get_by_text(label,exact=True).first.click()
 def closed():p.locator('dialog').wait_for(state='hidden')
 try:
  p=manager=load(1366,830)
  p.screenshot(path='/tmp/sr-home.png')
  click('Create a business');fill('business','QA Bakery');fill('email',email);fill('pass',pw);fill('again',pw);click('Create business')
  click('Add product');fill('name','Bread');fill('cost',2000);fill('fee',100);fill('price',5000);fill('qty',18)
  p.locator('#photo').set_input_files('public/mark192.png')
  click('Save product');closed();click('Shelves');p.locator('.product img').wait_for()
  print('Created shop + photo',flush=True)
  p.get_by_label('Business settings').click();click('On-Site access');click('Generate staff code');p.locator('h2.shade').wait_for()
  code=p.locator('h2.shade').inner_text()
  p.get_by_label('Close',exact=True).click();click('Home')
  p=staff=load(390,844);p.screenshot(path='/tmp/sr-mobile.png')
  click('Use a staff access code');fill('email',email);fill('pass',code);click('Open On-Site')
  click('Record a sale');fill('qty0',3);click('Authorise sale');closed()
  p.get_by_text('15 available',exact=False).first.wait_for()
  p=manager;p.get_by_label('Refresh records').click();p.get_by_text('15,000',exact=False).first.wait_for()
  p.screenshot(path='/tmp/sr-manager.png')
  print('Staff sale received',flush=True)
  p=staff;click('Call manager');p.get_by_text('Calling Manager…').wait_for()
  p=manager;p.evaluate('checkCall()');click('Answer');p.get_by_text('Connected · On-Site').wait_for()
  assert staff.evaluate('pc.connectionState')=='connected'
  click('End')
  print('WebRTC connected',flush=True)
  click('Shelves');click('Bread');fill('price',5500);click('Save product');closed()
  click('Records');p.locator('.tile').first.click();p.get_by_text('3 × UGX 5,000').wait_for()
  assert not errors
  print('PASS',flush=True)
 except Exception as exc:
  print('Errors',errors)
  if 'p' in globals():print(p.locator('body').inner_text()[:450].replace(email,'[test]').replace(pw,'[redacted]'))
  print(str(exc)[:250].replace(email,'[test]').replace(pw,'[redacted]'))
  raise SystemExit(1)
