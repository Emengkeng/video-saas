"""Offline repository checks; no app execution, credentials or network."""
from pathlib import Path
import hashlib,json,re,sys,subprocess
ROOT=Path(__file__).resolve().parents[1]
errors=[]
state=json.loads((ROOT/'PROJECT_STATE.json').read_text())
tasks=state['tasks'];seen=set()
for task in tasks:
    if task['id'] in seen:errors.append('duplicate task '+task['id'])
    if not set(task['depends_on']).issubset(seen):errors.append('unordered dependency '+task['id'])
    if not (ROOT/task['file']).is_file():errors.append('missing task '+task['file'])
    seen.add(task['id'])
review=state['quality_review']
for field in ('evidence','research_plan'):
    if not (ROOT/review[field]).is_file():errors.append('missing quality document '+field)
if state['implementation_paused']:
    if state['selected_task'] is not None:errors.append('paused project cannot select implementation work')
    if state['stage']!='animation_quality_research':errors.append('unexpected stage during pause')
    if any(t['status'] in ('ready','in_progress') for t in tasks):errors.append('active task during pause')
else:
    if state['selected_task'] not in seen:errors.append('unknown selected task')
    if review['decision']!='accepted' or not review['approval_record']:errors.append('missing user acceptance and resumption record')
subprocess.run([sys.executable,ROOT/'scripts/verify_films.py','--hash-only'],check=True)
workflow=ROOT/'docs/design/README.md'
if state.get('frontend_workflow')!='docs/design/README.md':errors.append('missing frontend workflow in project state')
guides=['AGENTS.md','CLAUDE.md','apps/saas/frontend/AGENTS.md','docs/START_HERE.md',
        'docs/implementation/ROADMAP.md','docs/testing/STRATEGY.md']
guides.extend('docs/implementation/tasks/'+i+'.md' for i in ['T08','T09','T14','SHOW04','ART04'])
frontend='docs/implementation/FRONTEND.md'
guides.append(frontend)
ui_tasks=[t for t in tasks if t['id'].startswith('UI')]
guides.extend(t['file'] for t in ui_tasks)
for path,expected in [('docs/implementation/ROADMAP.md',tasks),(frontend,ui_tasks)]:
    rows=re.findall(r'^\| \[([A-Z0-9]+)\]\(tasks/[^)]+\) \| ([^|]+) \| ([^|]+) \|$',(ROOT/path).read_text(),re.M)
    if rows!=[(t['id'],t['title'],', '.join(t['depends_on']) or 'none') for t in expected]:
        errors.append('task order, titles or dependencies differ from project state in '+path)
for name in guides:
    if workflow.resolve() not in [(ROOT/name).parent.joinpath(link).resolve() for link in re.findall(r'\]\(([^)]+)\)',(ROOT/name).read_text())]:errors.append('missing frontend guidance in '+name)
for f in [ROOT/'README.md',ROOT/'docs/implementation/HANDOFF.md',*(ROOT/'docs/research/quality').rglob('*.md'),*(ROOT/name for name in guides),*(ROOT/'docs/design').glob('*.md')]:
    for link in re.findall(r'\]\(([^)]+)\)',f.read_text()):
        if '://' in link or link.startswith('#'):continue
        if not (f.parent/link.split('#')[0]).exists():errors.append('broken link '+str(f.relative_to(ROOT))+': '+link)
manifest=json.loads((ROOT/'provenance/source-manifest.json').read_text())
changed=[]
for src in manifest['sources']:
    for name,digest in src['sha256'].items():
        p=ROOT/src['path']/name
        if not p.is_file():errors.append('missing adopted file '+str(p.relative_to(ROOT)));continue
        actual=hashlib.sha256(p.read_bytes()).hexdigest()
        if actual!=digest:changed.append(str(p.relative_to(ROOT)))
        if src['name']=='CharAI' and actual!=src['local_changes'].get(name,digest):
            errors.append('unrecorded animation source change '+name)
# Initial documentation change is intentional. Future source edits must be recorded by task,
# not prevented by a requirement to remain upstream-compatible.
expected={'apps/saas/CLAUDE.md','services/animation/vendor/char/src/stage.js'}
unexpected=set(changed)-expected
if unexpected:print('Recorded source changes to review against task log:',', '.join(sorted(unexpected)))
tracked=set()
if (ROOT/'.git').exists():
    tracked=set(subprocess.check_output(['git','ls-files','-z'],cwd=ROOT,text=True).split('\0'))
for p in ROOT.rglob('*'):
    if not p.is_file() or '.git' in p.parts:continue
    rel=p.relative_to(ROOT)
    if any(x in rel.parts for x in ['node_modules','.venv','.tools','outputs','__pycache__']):
        if not tracked or rel.as_posix() in tracked:errors.append('runtime directory bundled: '+str(rel))
        continue
    if any(x in p.parts for x in ['.working_dir']):errors.append('runtime directory bundled: '+str(rel))
    if p.name.startswith('.env') and not p.name.endswith('.example'):errors.append('local environment file: '+str(rel))
    if p.stat().st_size<1500000:
        try:s=p.read_text()
        except UnicodeDecodeError:continue
        # Detect long provider-style credentials, not short test placeholders or documentation markers.
        if re.search(r'\bsk-[A-Za-z0-9]{35,}\b',s):errors.append('possible embedded provider credential: '+str(rel))
for p in ['AGENTS.md','deploy.md','docs/specifications/PROVIDERS.md','docs/testing/EDGE_CASES.md','contracts/README.md']:
    if not (ROOT/p).is_file():errors.append('missing required file '+p)
if errors:
    print('\n'.join(errors));sys.exit(1)
print(f'PASS: {len(tasks)} ordered tasks, key links, source files and basic credential hygiene. See provenance for imported sources and the local prop fix.')
print('Runtime app, MongoDB, Stripe, provider and duration gates are not exercised by this command.')
