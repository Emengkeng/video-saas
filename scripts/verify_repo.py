"""Check active documentation, source notices and task selection."""
import json
import re
from pathlib import Path

state = json.loads(Path("PROJECT_STATE.json").read_text())
assert state["selected_task"] in Path(state["roadmap"]).read_text()
assert Path(state["evidence"]).is_file()
for source in json.loads(Path("provenance/source-manifest.json").read_text())["sources"]:
    assert Path(source["path"]).exists()
    assert re.fullmatch("[a-f0-9]{40}", source["commit"])
for notice in ("apps/saas/LICENSE", "services/toonflow/LICENSE.toonflow", "services/vimax/LICENSE"):
    assert "MIT" in Path(notice).read_text()
assert "Apache License" in Path("services/aidrama/LICENSE").read_text()
for page in [*Path(".").glob("*.md"), *Path("docs").rglob("*.md"), *Path("contracts").glob("*.md")]:
    if "reference" in page.parts:
        continue
    for link in re.findall(r"\]\(([^)]+)\)", page.read_text()):
        if "://" not in link and not link.startswith("#"):
            assert (page.parent / link.split("#")[0]).exists(), (page, link)
