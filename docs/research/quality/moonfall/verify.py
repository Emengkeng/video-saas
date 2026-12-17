from film import *
from PIL import Image
hits=[]
sheet=Image.new('RGB',(1280,1080))
for i in range(480):
 svg,cam,h,k,a,b=scene(i)
 assert 'NaN' not in svg
 if 288<=i<420 and intersect(h,k,a,b):hits.append(i)
 assert Image.open(f'frames/{i:03}.png').size==(1280,720)
for j,i in enumerate([29,87,126,165,195,212,225,236,249,263,272,276,282,289,296,297,303,326,353,368,401,411,423,463]):
 sheet.paste(Image.open(f'frames/{i:03}.png').resize((320,180)),(320*(j%4),180*(j//4)))
sheet.save('Shots.jpg',quality=93)
print(min(hits),max(hits),len(hits))
assert hits[0]==297
