import numpy as np,xml.etree.ElementTree as ET
from PIL import Image
from pathlib import Path
import hashlib
a=np.loadtxt('motion.txt')
assert a.shape==(120,5) and np.array_equal(a[:,0],np.arange(120))
assert np.minimum(a[:,3],a[:,4]).max()<.001
assert np.all(np.diff(a[:,1])>=0)
seen=set()
sheet=Image.new('RGB',(1440,1080))
for i,x,y,dh,dp in a:
 i=int(i)
 f=Path(f'frames/{i:03}.svg')
 doc=ET.parse(f)
 assert len(doc.findall('.//*[@id="lantern"]'))==1
 seen.add(hashlib.sha256(f.read_bytes()).digest())
 img=Image.open(f.with_suffix('.png'))
 assert img.size==(1280,720)
 r,g,b=img.getpixel((int(x),int(y)+30))
 assert r>230 and g>185
 sheet.paste(img.resize((144,81)),(144*(i%10),90*(i//10)))
assert len(seen)==120
sheet.save('Review.jpg',quality=92)
print('frames with both anchors aligned',np.where(a[:,3:].max(axis=1)<.001)[0])
print('peak displacement',np.linalg.norm(np.diff(a[:,1:3],axis=0),axis=1).max())
