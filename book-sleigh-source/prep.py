import cv2, numpy as np
from PIL import Image
cut=np.array(Image.open('cut.png').convert('RGBA'))
# remove the snow specks painted into the illustration (small white dots surrounded by sleigh red),
# so no snowflake is ever in front of the sleigh; only below the rim (y>=290 in cut.png), never the face
def remove_painted_snow(cut):
    hsv=cv2.cvtColor(cut[...,:3],cv2.COLOR_RGB2HSV)
    bright=((hsv[...,2]>165)&(hsv[...,1]<120)&(cut[...,3]>200)).astype(np.uint8)
    red=(((hsv[...,0]<12)|(hsv[...,0]>165))&(hsv[...,1]>80)).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(bright,8)
    spk=np.zeros(bright.shape,np.uint8)
    for i in range(1,n):
        if st[i,cv2.CC_STAT_AREA]>140: continue
        x,y,w,h=st[i,:4]
        if y<290: continue  # sleigh body only: keeps the eyes, hands and book highlights above the rim
        x0,y0=max(x-6,0),max(y-6,0); x1,y1=x+w+6,y+h+6
        comp=(lab[y0:y1,x0:x1]==i).astype(np.uint8)
        ring=cv2.dilate(comp,np.ones((9,9),np.uint8))&(1-cv2.dilate(comp,np.ones((3,3),np.uint8)))
        if ring.sum() and (red[y0:y1,x0:x1][ring>0].mean()>0.6): spk[y0:y1,x0:x1][comp>0]=255
    spk=cv2.dilate(spk,np.ones((11,11),np.uint8))  # wide enough to take the soft glow round each flake
    out=cut.copy()
    out[...,:3]=cv2.inpaint(cut[...,:3],spk,7,cv2.INPAINT_TELEA)
    return out,spk
cut,_specks=remove_painted_snow(cut)
arm=np.load('arm_mask.npy'); head=np.load('head_mask.npy'); book=np.load('book_mask.npy')
a=cut[...,3]
armL=cut.copy(); armL[...,3]=np.minimum(a,cv2.GaussianBlur(arm,(3,3),0))
hsv=cv2.cvtColor(cut[...,:3],cv2.COLOR_RGB2HSV)
cream=((hsv[...,1]<90)&(hsv[...,2]>150)).astype(np.uint8)*255
box=np.zeros_like(cream); box[147:186,300:345]=255
cr=cv2.dilate(cv2.bitwise_and(cream,box),np.ones((5,5),np.uint8))
armL[...,3][cr>0]=0
headL=cut.copy(); headL[...,3]=np.minimum(a,cv2.GaussianBlur(head,(5,5),0))
_h=cv2.cvtColor(cut[...,:3],cv2.COLOR_RGB2HSV)
notred=(_h[...,1]<120)|((_h[...,0]>=8)&(_h[...,0]<=170)&(_h[...,0]<14))
bx=np.zeros(notred.shape,bool); bx[60:118,338:360]=True
or_=(_h[...,0]>=9)&(_h[...,0]<=28)&(_h[...,1]>60)
bx2=np.zeros(notred.shape,bool); bx2[116:151,336:350]=True
notred=(notred&bx)|(or_&bx2); bx=bx|bx2
nr=cv2.morphologyEx((notred&bx).astype(np.uint8)*255,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
nr=cv2.dilate(nr,np.ones((3,3),np.uint8))
headL[...,3][nr>0]=0
bookL=cut.copy(); bookL[...,3]=np.minimum(a,cv2.GaussianBlur(book,(3,3),0))
# base: remove arm and top book, inpaint
hole=cv2.dilate(np.maximum(arm,book),np.ones((5,5),np.uint8))
rgb=cv2.cvtColor(cut[...,:3],cv2.COLOR_RGB2BGR)
rgb2=cv2.inpaint(rgb,hole,9,cv2.INPAINT_TELEA)
alpha2=a.copy()
# arm region: keep alpha only where it overlaps solid stuff behind (books/body); estimate by inpainting alpha
alpha2=cv2.inpaint(a,hole,9,cv2.INPAINT_TELEA)
alpha2[book>0]=0
yy=np.arange(alpha2.shape[0])[:,None]
sky=(hole>0)&(yy<205)
alpha2[sky]=0
near=cv2.dilate(head,np.ones((25,25),np.uint8))>0
keep=np.zeros_like(near)
alpha2[keep]=a[keep]
b2=cv2.cvtColor(rgb2,cv2.COLOR_BGR2RGB); b2[keep]=cut[...,:3][keep]
fade=(hole>0)&(yy>=205)&(yy<222)
alpha2[fade]=(alpha2[fade]*((yy.repeat(alpha2.shape[1],1)[fade]-205)/17)).astype(np.uint8)  # above book pile is sky
base=np.dstack([b2,alpha2])
for n,L in [('base',base),('armL',armL),('headL',headL),('bookL',bookL)]:
    Image.fromarray(L).save(n+'.png')
v=Image.new('RGBA',base.shape[1::-1],(40,200,40,255)); v.alpha_composite(Image.fromarray(base)); v.save('base_view.png')
