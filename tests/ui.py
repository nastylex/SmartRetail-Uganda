from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':393,'height':852})
 page.set_default_timeout(2500)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:print(m.text[:150]) if m.type=='error' else None)
 page.goto(Path('assets/index.html').resolve().as_uri())
 def click(s):page.get_by_text(s,exact=True).first.click()
 def fill(id,v):page.locator('#'+id).fill(str(v))
 def snap(n):page.screenshot(path='/tmp/'+n+'.png')
 snap('home')
 print(errors)
 click('Shelves');snap('shelf');click('White bread');fill('price',6000);fill('more',12);click('Save product')
 click('Home');click('Record today’s sales');fill('q0',2);click('Save daily record')
 assert page.evaluate('db.products[0].qty')==28
 click('Records');page.locator('.tile').first.click();snap('record');click('Correct this record');fill('q0',3);click('Save corrected record')
 assert page.evaluate('db.products[0].qty')==27
 click('Finance');snap('finance')
 click('Try setup');fill('business','Test Bakery');fill('pin','01234');fill('again','01234');click('Create business');click('Add product')
 fill('name','Loaf');fill('qty',18);fill('price',5000);fill('cost',2000);click('Save product')
 click('Record today’s sales');fill('q0',4);click('Save daily record');click('Shelves');click('Loaf');fill('price',5500);click('Save product')
 assert page.evaluate('db.days[0].revenue')==20000
 assert page.evaluate('db.products[0].qty')==14
 page.get_by_label('Business settings').click();click('Lock now');fill('pin','01234');click('Unlock')
 click('Records');click('Add day');fill('date','2026-01-01');click('Daily totals');fill('sales',125000);fill('scost',80000);click('Save daily record')
 assert page.evaluate('db.products[0].qty')==14
 assert not errors,errors
 print('PASS mobile onboarding, lock, products, end of day, corrections, historical sales, repricing')
