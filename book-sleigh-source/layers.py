import cv2, numpy as np
from PIL import Image, ImageDraw
cut=np.array(Image.open('cut.png').convert('RGBA'))
H,W=cut.shape[:2]
def polymask(pts):
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(pts,fill=255); return np.array(m)
arm_poly=[(255,165),(258,135),(275,110),(286,100),(287,68),(300,60),(360,57),(358,77),(347,133),(342,150),(328,172),(334,205),(338,232),(312,236),(290,214),(262,198)]
head_poly=[(360,78),(395,74),(445,82),(474,104),(474,125),(470,150),(462,185),(440,210),(405,222),(370,220),(345,208),(332,196),(324,178),(330,160),(341,150),(342,137),(348,130)]
book_poly=[(378,52),(386,44),(590,56),(592,90),(384,84)]
for n,p in [('arm',arm_poly),('head',head_poly),('book',book_poly)]:
    np.save(n+'_mask.npy',polymask(p))
# preview
v=Image.open('cut_view.png').convert('RGB'); d=ImageDraw.Draw(v)
for p,c in [(arm_poly,'cyan'),(head_poly,'yellow'),(book_poly,'magenta')]:
    d.polygon(p,outline=c,width=2)
v.crop((200,20,680,280)).resize((960,520)).save('masks_view.png')
