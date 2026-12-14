"""Bundle the same local game as one offline HTML file and a source archive."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import re
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text()
def embed(m):
    script=(root/m[1]).read_text()
    if '</script' in script.lower():
        raise ValueError(f'embedded HTML tag in {m[1]}')
    return '<script>\n'+script+'\n</script>'
portable=re.sub(r'<script src="([^"]+\.js)"></script>',embed,html)
assert '<script src=' not in portable
(root/'Dustfall.html').write_text(portable)
files=[p for p in root.iterdir() if p.is_file() and (p.suffix in {'.js','.cjs','.md','.png'} or p.name in {'index.html','walk.mp4'})]
for subdir in ['art','tools']:
    files+= [p for p in (root/subdir).iterdir() if p.is_file() and p.suffix!='.tmp']
with ZipFile(root/'dustfall.zip','w',compression=ZIP_DEFLATED,compresslevel=3) as archive:
    for p in sorted(files):
        archive.write(p,Path('dustfall')/p.relative_to(root))
with ZipFile(root/'dustfall.zip') as archive:
    assert archive.testzip() is None
    assert all(f'dustfall/{name}' in archive.namelist() for name in re.findall(r'src="(.+?\.js)"',html))
    # Confirm that extracting the source gives exactly the playable scripts.
    body=archive.read('dustfall/index.html').decode()
    def inline(m):
        return '<script>\n'+archive.read('dustfall/'+m[1]).decode()+'\n</script>'
    restored=re.sub(r'<script src="([^"]+\.js)"></script>',inline,body)
    assert restored==portable==(root/'Dustfall.html').read_text()
print('Checked the offline HTML and the source archive with',len(files),'files.')
