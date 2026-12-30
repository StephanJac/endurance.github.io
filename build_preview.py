"""Static preview fallback for this limited Liquid layout. Use Jekyll for production."""
import json,re,shutil
from pathlib import Path
root=Path(__file__).parent
dist=root/'dist'
if dist.exists():shutil.rmtree(dist)
dist.mkdir()
shutil.copytree(root/'assets',dist/'assets')
layout=(root/'_layouts/default.html').read_text()
for f in ['index.html','en/index.html']:
    src=(root/f).read_text()
    _,front,content=src.split('---',2)
    data={}
    for line in front.strip().splitlines():
        k,v=line.split(':',1)
        v=v.strip()
        data[k]=json.loads(v) if v.startswith('"') else v
    out=layout.replace('{{ content }}',content).replace('{{ site.baseurl }}','')
    for k,v in data.items():out=out.replace('{{ page.'+k+' }}',v)
    if '{{' in out or '{%' in out:raise ValueError('Unresolved Liquid token')
    target=dist/f
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(out)
print('Static DE/EN preview built successfully.')
