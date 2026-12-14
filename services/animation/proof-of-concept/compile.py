import subprocess as sp,json,wave,os,pathlib
P=pathlib.Path
story=json.loads(P('proof-of-concept/story.json').read_text())
offset=0
tracks={}
mix=bytearray()
manifest=[]
for s in story['scenes']:
 name=s['id']
 if offset:assert s['holder']==holder
 holder=s['holder']
 header=[f"film \"{story['title']}\" {s['duration']}s","set "+s['set']]
 for i,(actor,(skin,voice)) in enumerate(story['cast'].items()):
  header.append(f"actor {actor} = skin {skin} at {s['x'][i]}"+(' facing left' if i else ''))
 header.append('prop lantern')
 beats=[[0,holder,'hold(lantern, quick=1)']]+s['beats']
 for t,a,action in s['beats']:
  if action.startswith('give('):
   assert a==holder
   holder=action.split('with=')[1].split(',')[0]
 for i,(t,a,line) in enumerate(s['lines']):
  id=name+str(i)
  voice=story['cast'][a][1]
  wav=f'proof-of-concept/{id}.wav'
  sp.run(['ffmpeg','-v','error','-y','-f','lavfi','-i',f"flite=text='{line}':voice={voice}",'-ar','24000','-ac','1',wav],check=True)
  with wave.open(wav) as f:raw=f.readframes(f.getnframes())
  dur=len(raw)/48000
  assert t+dur<=s['duration']
  start=round((t+offset)*24000)*2
  assert start>=len(mix),(id,dur)
  mix.extend(bytes(start-len(mix))+raw)
  cues=json.loads(sp.check_output([os.getenv('RHUBARB','rhubarb'),'-q','-f','json','-r','phonetic',wav]))
  tracks[id]={'mouthCues':cues['mouthCues']}
  beats.append([t,a,f'say("{line}", for={dur:.5f}, track="{id}")'])
  manifest.append([offset+t,dur,line,a,id])
 P('test-scenes/'+name+'.char').write_text('\n'.join(header+[f'{t} {a}: {b}' for t,a,b in sorted(beats,key=lambda x:x[0])])+'\n')
 offset+=s['duration']
with wave.open('proof-of-concept/mix.wav','wb') as f:
 f.setparams((1,2,24000,0,'NONE',''));f.writeframes(mix+bytes(offset*48000-len(mix)))
P('proof-of-concept/cues.json').write_text(json.dumps(tracks,indent=1))
P('proof-of-concept/lines.json').write_text(json.dumps(manifest,indent=1))
