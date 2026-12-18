"""Portable, deterministic archive. Only sources, fixtures and documentation."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo
from hashlib import sha256
root = Path(__file__).resolve().parents[1]
files = ['LICENSE','package.json','README.md','CHANGELOG.md','CONTRIBUTING.md']
for folder in ['src','lab','originals','tests','data','docs']:
    files += [str(p.relative_to(root)) for p in (root/folder).iterdir() if p.suffix in {'.csv','.mjs','.py','.json','.md','.txt','.css','.jpg'} and p.is_file() and not p.is_symlink()]
dest = root/'dist'/'metadata-review.zip'
with ZipFile(dest,'w') as archive:
    checks = []
    for file in sorted(files):
        content = (root/file).read_bytes()
        checks.append(sha256(content).hexdigest()+'  '+file)
        archive.writestr(ZipInfo(file),content)
    archive.writestr(ZipInfo('SHA256SUMS.txt'),'\n'.join(checks)+'\n')
(dest.parent/'SHA256SUMS.txt').write_text(sha256(dest.read_bytes()).hexdigest()+'  '+dest.name+'\n')
