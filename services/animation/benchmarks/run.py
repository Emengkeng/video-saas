import subprocess as sp, time,json,resource
def trial(s,w,f,n,k=1):
 def usage():
  u=resource.getrusage(resource.RUSAGE_CHILDREN)
  return u.ru_utime+u.ru_stime
 cpu=usage()
 start=time.perf_counter()
 jobs=[sp.Popen(['node','benchmarks/run.cjs',s,str(w),str(f),str(n)],stdout=sp.PIPE) for _ in range(k)]
 results=[json.loads(j.communicate()[0]) for j in jobs]
 wall=time.perf_counter()-start
 print(json.dumps(dict(workers=k,wall=wall,cores=(usage()-cpu)/wall,runs=results)),flush=True)
for w in [1280,1920,3840]:
 for f in [24,30,60]:
  for s in 'ACG':trial(s,w,f,12)
for k in [1,2,4]:trial('G',1280,24,48,k)
