from pathlib import Path
import base64
kit=Path('../design')
fonts=(kit/'fonts.css').read_text()
for f in kit.glob('fonts/*ttf'):fonts=fonts.replace('./fonts/'+f.name,'data:font/ttf;base64,'+base64.b64encode(f.read_bytes()).decode())
s=Path('src/layout.html').read_text().replace('@@css',fonts+(kit/'tokens.css').read_text()+Path('src/style.css').read_text()).replace('@@js',Path('src/app.js').read_text()).replace('@@logo',(kit/'daily-plate.svg').read_text()).replace('@@license','\n'.join(f.read_text() for f in kit.glob('fonts/*txt')))
Path('index.html').write_text(s)
