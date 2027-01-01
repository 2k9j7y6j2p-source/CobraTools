from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json,shutil,sys
root=Path(__file__).resolve().parent
c=root/'fontes'
dest=Path(sys.argv[1])
d=dest/'Cobra Tool - Chrome';d.mkdir(parents=True,exist_ok=True)
manifest=json.loads((c/'manifest.json').read_text())
files=['manifest.json',manifest['icons']['128'],*[f for entry in manifest['content_scripts'] for f in entry['js']],'THIRD-PARTY-NOTICES.md']
assert len(files)==len(set(files))
arquivo=dest/'Cobra-Tool-Chrome.zip'
with ZipFile(arquivo,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
 for name in files:
  src=root/name if name.endswith('.md') else c/name
  assert src.is_file() and '..' not in name
  f=d/name;f.parent.mkdir(exist_ok=True,parents=True)
  shutil.copyfile(src,f)
  # Datas fixas para que a hora da cópia local não altere o ZIP.
  info=ZipInfo(name)
  info.create_system=3
  info.external_attr=0o100644 << 16
  z.writestr(info,f.read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=9)
with ZipFile(arquivo) as z:
 assert z.testzip() is None and set(z.namelist())==set(files)
 for name in files:assert z.read(name)==(d/name).read_bytes()
print(manifest['name'],manifest['version'],len(files),'arquivos conferidos no ZIP,',arquivo.stat().st_size,'bytes')
