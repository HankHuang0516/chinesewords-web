from PIL import Image, ImageDraw
import os
B=os.path.expanduser('~/workspace/board65')
pages=['home','stroke','word','sentence','quiz-answering','quiz-correct','quiz-wrong','result','complete','story','parent-hold','parent-panel','settings','about','load-loading','load-error','load-offline','locked-grade','locked-version']+[f'map-{l}' for l in ['k1-00','k1-01','k1-02','k1-03','k1-04','k1-05','k1-06','k1b-01','k1b-02','k1b-03','k1b-04','k1b-05','k1b-06','k1b-07','k1b-08','k1b-09','k1b-10','k1b-11','k1b-12']]
for p in pages:
 for d in ['ipad','mobile']:
  t=Image.open(f'{B}/target/{p}-{d}.jpg').convert('RGB')
  s=Image.open(f'{B}/shots/{p}-{d}.png').convert('RGB')
  H=560
  def rs(im):
   w=int(im.width*H/im.height); return im.resize((w,H))
  t,s=rs(t),rs(s)
  out=Image.new('RGB',(t.width+s.width+8,H+28),'white')
  dr=ImageDraw.Draw(out); dr.text((4,4),f'{p} {d} TARGET | LIVE 54e6044df',fill='black')
  out.paste(t,(0,28)); out.paste(s,(t.width+8,28))
  out.save(f'{B}/compare/{p}-{d}.jpg',quality=82)
print('compare',len(os.listdir(f'{B}/compare')))
# montages: 4 compares per sheet, ipad and mobile separate groups of pages
os.makedirs(f'{B}/montage',exist_ok=True)
for d in ['ipad','mobile']:
 for i in range(0,len(pages),4):
  grp=pages[i:i+4]
  ims=[Image.open(f'{B}/compare/{p}-{d}.jpg') for p in grp]
  W=max(im.width for im in ims); H=sum(im.height for im in ims)
  sheet=Image.new('RGB',(W,H),'white'); y=0
  for im in ims: sheet.paste(im,(0,y)); y+=im.height
  sheet.save(f'{B}/montage/{d}-{i//4:02d}.jpg',quality=80)
print('montage done')
