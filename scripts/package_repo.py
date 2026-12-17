"""Create a clean source distribution outside the repository."""
from pathlib import Path
import zipfile
ROOT=Path(__file__).resolve().parents[1]
out=ROOT.parent/'video-saas-project.zip'
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for p in sorted(ROOT.rglob('*')):
        if not p.is_file():continue
        if any(x in p.relative_to(ROOT).parts for x in ['.git','__pycache__','.venv','node_modules','.tools','outputs','.working_dir','.vimax']):continue
        if (p.suffix == ".mp4" and p.parent != ROOT/"docs/research/quality/videos") or p.suffix in {".wav",".log"} or p.relative_to(ROOT).as_posix() in {"apps/saas/backend/config/dev.yaml","apps/saas/backend/config/prod.yaml"}:continue
        if p.name.startswith('.env') and not p.name.endswith('.example'):continue
        z.write(p,Path(ROOT.name)/p.relative_to(ROOT))
print(out)
