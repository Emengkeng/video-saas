import json,csv,math
from pathlib import Path
runs=[json.loads(x) for x in Path('benchmarks/results.jsonl').read_text().splitlines()]
with open('benchmarks/measurements.csv','w') as f:
 for i,r in enumerate(runs):
  for j,a in enumerate(r['runs']):
   row=dict(batch=i,worker=j,workers=r['workers'],wall_seconds=r['wall'],avg_cores=r['cores'],**a)
   if not i:w=csv.DictWriter(f,fieldnames=row.keys(),lineterminator="\n");w.writeheader()
   w.writerow(row)
with open('benchmarks/projections.csv','w') as f:
 w=csv.writer(f,lineterminator="\n");w.writerow(['scene','width','fps','film_minutes','frames','serial_minutes','idealized_four_workers_minutes_at_70pct','task_USD_2vcpu_4GB'])
 for r in runs[:27]:
  a=r['runs'][0]
  for m in [1,5,10,30,50]:
   elapsed=m*a['ratio']
   w.writerow([a['scene'],a['w'],a['fps'],m,m*a['fps']*60,round(elapsed,3),round(elapsed/2.8,3),round(max(60,math.ceil(elapsed*60))*.000027428,5)])
for i in range(0,27,3):
 a,b,c=[x['runs'][0] for x in runs[i:i+3]]
 print('|',a['w'],'|',a['fps'],'|',*(f"{x['ratio']:.2f} |" for x in [a,b,c]))
