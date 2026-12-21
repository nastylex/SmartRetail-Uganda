from pathlib import Path
import base64,json
def read(path):return Path(path).read_text()
out=read('web/index.html').replace('STYLES',read('web/style.css')).replace('FONTDATA',base64.b64encode(Path('assets/font.ttf').read_bytes()).decode()).replace('ICONS',read('web/icons.json')).replace('LEDGER',read('web/ledger.js')).replace('APPJS',read('web/app.js'))
Path('assets/index.html').write_text(out)
