import sys,json,os
from PIL import Image,ImageDraw,ImageFont
d,cols,out,title=sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4]
labels=json.load(open(f'{d}/labels.json'));n=len(labels)
tw,th=300,520;rows=(n+cols-1)//cols
try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20);ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',34)
except: f=ft=ImageFont.load_default()
M=Image.new('RGB',(cols*tw,rows*(th+34)+60),'#2a2420');D=ImageDraw.Draw(M);D.text((16,12),title,fill='#ffe9b0',font=ft)
for i,l in enumerate(labels):
    x,y=(i%cols)*tw,60+(i//cols)*(th+34);M.paste(Image.open(f'{d}/{i:02d}.png').convert('RGB'),(x,y))
    D.text((x+8,y+th+5),l[:28],fill='#ffffff',font=f)
M.save(out);print(out,M.size)
