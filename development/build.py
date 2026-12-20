from pathlib import Path
import sys
base=Path(__file__).parent
app=(base/'app.js').read_text().replace('/* __DASHBOARD__ */',(base/'dashboard.part.js').read_text()).replace('/* __CAPTURE__ */',(base/'capture.part.js').read_text())
script='\n'.join((base/name).read_text() for name in ['core.js','vault.js','foods.js','intake.js'])+'\n'+app
styles='\n'.join((base/name).read_text() for name in ['dashboard.css','capture.css'])
html=(base/'shell.html').read_text().replace('__STYLE_UPDATE__',styles).replace('__SCRIPT__','<script>'+script+'</script>').replace('__PWA__','<script>'+(base/'pwa.js').read_text()+'</script>')
assert not any(x in html for x in ['__SCRIPT__','__PWA__','__STYLE_UPDATE__','__DASHBOARD__','__CAPTURE__'])
(Path(sys.argv[1]) if len(sys.argv)>1 else base/'index.html').write_text(html)
print('Built',len(html.encode()),'bytes')
