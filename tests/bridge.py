"""UI contract test with a mock Android bridge. Does not emulate the OS or its keystore."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':360,'height':740})
 page.set_default_timeout(3000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script("""window.Retail={
 exists(){return !!localStorage.state},
 create(pin,s){localStorage.pin=pin;return this.save(s)},
 open(pin){return localStorage.pin===pin?localStorage.state:'Incorrect passcode.'},
 save(s){localStorage.state=s;return true},
 lock(){},requestAlerts(){},photo(id){return 'data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAAAAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=='},
 camera(){captured('pic-test')}}
 """)
 page.goto(Path('assets/index.html').resolve().as_uri())
 def click(s):page.get_by_text(s,exact=True).first.click()
 def fill(id,v):page.locator('#'+id).fill(str(v))
 fill('business','Smart Bakery');fill('pin','03456');fill('again','03456');click('Create business')
 click('Add product');click('Take photo');fill('name','Loaves of bread');fill('qty',18);fill('price',5000);fill('fee',100);fill('cost',2000);click('Save product')
 click('Record today’s sales');fill('q0',18);click('Save daily record')
 page.reload();fill('pin','11111');click('Unlock');assert page.locator('#error').inner_text()
 fill('pin','03456');click('Unlock');click('Shelves');click('Loaves of bread');fill('more',20);fill('price',5500);fill('cost',2300);click('Save product')
 assert page.evaluate('db.products[0].photo')=='pic-test'
 assert page.evaluate('db.products[0].qty')==20
 assert page.evaluate('totals(db.days).contribution')==52200
 assert page.evaluate('db.days[0].lines[0].price')==5000
 assert page.evaluate('document.body.scrollWidth<=innerWidth')
 print('PASS mock Android bridge, reopen, wrong PIN, restock after sellout, retained photo, historic costs')
 assert not errors,errors
