import cairocffi as cairo, numpy as np, cv2, math, random, os
from PIL import Image
import sys as _sys
MOBILE='--mobile' in _sys.argv  # `python3 render.py --mobile` renders the 1080x1920 phone version into frames_mobile/
W,H=(1080,1920) if MOBILE else (1440,810); N=72; FPS=18
# the snow field repeats in SNOW_BANDS stacked bands, each one wrap tall, so the tall phone frame can keep the slow,
# desktop-matched fall speed (one band per 12 s loop = ~54 px/s at 1080 wide, desktop is ~69 px/s at 1440 wide)
SNOW_BANDS=3 if MOBILE else 1; HB=(H+20)/SNOW_BANDS
SNOW_SLOW=3; NS=N*SNOW_SLOW  # snow falls SNOW_SLOW x slower: the file is NS frames, everything else still repeats every N frames
rng=random.Random(7)
base=Image.open('base.png'); armL=Image.open('armL.png'); headL=Image.open('headL.png'); bookL=Image.open('bookL.png')
CW,CH=base.size; PAD=90
bk=bookL.crop((376,40,596,94))  # the top blue book
def hue_shift(im,dh,sat=1.0,val=1.0):
    a=np.array(im); rgb=cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2HSV).astype(np.int16)
    rgb[...,0]=(rgb[...,0]+dh)%180; rgb[...,1]=np.clip(rgb[...,1]*sat,0,255); rgb[...,2]=np.clip(rgb[...,2]*val,0,255)
    out=cv2.cvtColor(rgb.astype(np.uint8),cv2.COLOR_HSV2RGB); return Image.fromarray(np.dstack([out,a[...,3]]))
bk_red=hue_shift(bk,-105,1.1,1.0); bk_green=hue_shift(bk,-35,0.9,1.0)
bk_red=bk_red.resize((int(bk.width*.55),int(bk.height*.55)),Image.LANCZOS)
bk_green=bk_green.resize((int(bk.width*.45),int(bk.height*.45)),Image.LANCZOS)

def surf_to_np(s):
    a=np.ndarray((s.get_height(),s.get_stride()//4,4),np.uint8,s.get_data())[:, :s.get_width()]
    return a[...,[2,1,0,3]].copy()  # premult RGBA
def np_to_pil_premult(a):
    al=a[...,3:4].astype(np.float32); rgb=np.where(al>0,a[...,:3]*255.0/np.maximum(al,1),0)
    return Image.fromarray(np.dstack([np.clip(rgb,0,255).astype(np.uint8),a[...,3]]))

# ---------- static sky ----------
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
t=yy/H
top=np.array([10,18,48]);bot=np.array([38,62,112])
sky=(top[None,None]*(1-t[...,None])+bot[None,None]*t[...,None])
moon=(789,324) if MOBILE else (215,125); d=np.hypot(xx-moon[0],yy-moon[1])
glow=np.exp(-(d/260)**2)*0.55+np.exp(-(d/90)**2)*0.5
sky+=glow[...,None]*np.array([120,130,150])
sky=np.clip(sky,0,255).astype(np.uint8)
# grain
noise=np.random.default_rng(3).normal(0,6,(H,W,1)).astype(np.float32)
sky=np.clip(sky+noise,0,255).astype(np.uint8)
skyS=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(skyS)
img=Image.fromarray(sky).convert('RGBA'); 
# moon disc
c2=c
sky_pil=img
stars=[(rng.uniform(0,W),rng.uniform(0,H*0.75),rng.uniform(0.6,2.0),rng.uniform(0,1)) for _ in range(170)]
clouds=[]
for i in range(9):
    clouds.append((rng.uniform(0,W),rng.uniform(80,H*0.6),rng.uniform(140,300),rng.uniform(0.05,0.12)))

def draw_moon(ctx):
    ctx.save(); ctx.arc(moon[0],moon[1],58,0,2*math.pi)
    g=cairo.RadialGradient(moon[0]-15,moon[1]-15,5,moon[0],moon[1],60)
    g.add_color_stop_rgb(0,1,.98,.9); g.add_color_stop_rgb(1,.93,.9,.78); ctx.set_source(g); ctx.fill()
    for (dx,dy,r) in [(-18,-8,10),(14,12,13),(20,-20,6),(-6,24,7)]:
        ctx.arc(moon[0]+dx,moon[1]+dy,r,0,2*math.pi); ctx.set_source_rgba(.8,.78,.68,.45); ctx.fill()
    ctx.restore()

def draw_bg(ctx,f):
    ph=(f%N)/N
    for (x,y,r,p) in stars:
        a=0.45+0.45*math.sin(2*math.pi*(ph*2+p))
        ctx.arc(x,y,r,0,2*math.pi); ctx.set_source_rgba(1,1,.9,max(a,0.1)); ctx.fill()
    draw_moon(ctx)
    for (x,y,s,a) in clouds:  # drift right one full width per loop -> flight to the left
        X=(x+ph*W)%(W+2*s)-s
        for k,(dx,dy,rr) in enumerate([(0,0,1),(s*.45,-s*.12,.75),(-s*.45,s*.05,.7),(s*.8,s*.08,.5),(-s*.8,s*.1,.45)]):
            R=s*.42*rr; g=cairo.RadialGradient(X+dx,y+dy,0,X+dx,y+dy,R)
            g.add_color_stop_rgba(0,.75,.82,.95,a); g.add_color_stop_rgba(1,.75,.82,.95,0)
            ctx.set_source(g); ctx.arc(X+dx,y+dy,R,0,2*math.pi); ctx.fill()

def make_flakes(n,rmin,rmax,k):
    yr=H if SNOW_BANDS==1 else HB
    return [(rng.uniform(0,W),rng.uniform(0,yr),rng.uniform(rmin,rmax),rng.uniform(0,1),k) for _ in range(n)]
_dens=(W*HB)/(1440*830)  # same flakes per area as the desktop frame, per band
back=make_flakes(round(220*_dens),1.0,2.6,1); front=make_flakes(round(55*_dens),3.0,6.5,2)
def draw_snow(ctx,fl,f):
    ph=f/NS  # snow uses the long loop
    for (x,y,r,p,k) in fl:
        X=(x+18*math.sin(2*math.pi*(ph*k+p))-ph*0)%W
        for b in range(SNOW_BANDS):
            Y=(y+ph*k*HB)%HB-10+b*HB  # travel exactly one band per cycle so the loop seam doesn't jump
            g=cairo.RadialGradient(X,Y,0,X,Y,r*1.6)
            g.add_color_stop_rgba(0,1,1,1,.95); g.add_color_stop_rgba(.55,1,1,1,.8); g.add_color_stop_rgba(1,1,1,1,0)
            ctx.set_source(g); ctx.arc(X,Y,r*1.6,0,2*math.pi); ctx.fill()

# ---------- reindeer ----------
_n=np.random.default_rng(11).normal(0,1,(H//2,W//2)).astype(np.float32)
_n=cv2.resize(cv2.GaussianBlur(_n,(0,0),1.2),(W,H))
TEX=(1.0+0.045*_n/_n.std()+0.035*np.random.default_rng(12).normal(0,1,(H,W))).astype(np.float32)
BODY=(0.48,0.26,0.15); DARK=(0.30,0.16,0.09); LIGHT=(0.86,0.71,0.52); ANT=(0.93,0.84,0.66)
RED=(0.78,0.12,0.16); GOLD=(0.92,0.72,0.25)
def leg(ctx,hx,hy,a1,a2,l1,l2,w,col):
    kx=hx+l1*math.sin(a1); ky=hy+l1*math.cos(a1)
    fx=kx+l2*math.sin(a2); fy=ky+l2*math.cos(a2)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.set_source_rgb(*col); ctx.set_line_width(w); ctx.move_to(hx,hy); ctx.line_to(kx,ky); ctx.stroke()
    ctx.set_line_width(w*0.7); ctx.move_to(kx,ky); ctx.line_to(fx,fy); ctx.stroke()
    ctx.set_source_rgb(0.18,0.1,0.06); ctx.arc(fx,fy,w*0.42,0,2*math.pi); ctx.fill()
def antler(ctx,x,y,s,flip):
    ctx.set_source_rgb(*ANT); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_width(5*s)
    ctx.move_to(x,y); ctx.curve_to(x+8*s*flip,y-25*s,x+25*s*flip,y-40*s,x+30*s*flip,y-62*s); ctx.stroke()
    ctx.set_line_width(4*s)
    for (t0,dx,dy) in [(0.3,-14,-14),(0.6,-12,-16),(0.55,18,-10)]:
        px=x+ (8+ (25-8)*t0)*s*flip; py=y-(25+15*t0)*s
        ctx.move_to(px,py); ctx.line_to(px+dx*s*flip,py+dy*s); ctx.stroke()
def reindeer(ctx,x,y,s,ph,bells_ph):
    ctx.save(); ctx.translate(x,y); ctx.scale(s,s); ctx.rotate(-0.10)
    g=0.3*math.sin(2*math.pi*ph)
    # far legs (darker)
    leg(ctx,62,8,0.9+0.35*g,1.6+0.3*g,40,42,15,DARK)
    leg(ctx,-50,12,-1.2-0.35*g,-0.3-0.6*g,36,38,14,DARK)
    # tail
    ctx.set_source_rgb(*LIGHT); ctx.save(); ctx.translate(96,-20); ctx.rotate(-0.5+0.15*g); ctx.scale(1,0.55); ctx.arc(0,0,14,0,2*math.pi); ctx.restore(); ctx.fill()
    # body
    ctx.move_to(-82,-22); ctx.curve_to(-70,-44,-30,-46,10,-40); ctx.curve_to(50,-36,88,-40,100,-16)
    ctx.curve_to(108,6,92,30,66,30); ctx.curve_to(30,28,0,30,-30,34); ctx.curve_to(-62,36,-88,22,-90,0); ctx.close_path()
    gr=cairo.LinearGradient(0,-45,0,36); gr.add_color_stop_rgb(0,*[min(1,v*1.2) for v in BODY]); gr.add_color_stop_rgb(0.7,*BODY); gr.add_color_stop_rgb(1,*DARK)
    ctx.set_source(gr); ctx.fill()
    for (ex,ey,rx,ry,an) in [(66,2,34,28,0.3),(-55,4,30,26,-0.2)]:
        ctx.save(); ctx.translate(ex,ey); ctx.rotate(an); ctx.scale(1,ry/rx); ctx.arc(0,0,rx,0,2*math.pi); ctx.restore()
        g2=cairo.RadialGradient(ex-8,ey-10,4,ex,ey,rx); g2.add_color_stop_rgba(0,*[min(1,v*1.25) for v in BODY],0.9); g2.add_color_stop_rgba(1,*BODY,0)
        ctx.set_source(g2); ctx.fill()
    ctx.move_to(-62,28); ctx.curve_to(-30,36,20,30,50,27); ctx.curve_to(20,24,-20,26,-62,22); ctx.close_path()
    ctx.set_source_rgba(*LIGHT,0.85); ctx.fill()
    # neck
    ctx.move_to(-58,-28); ctx.curve_to(-75,-60,-90,-88,-108,-104); ctx.line_to(-132,-86); ctx.curve_to(-112,-62,-98,-30,-80,8); ctx.close_path()
    ctx.set_source_rgb(*BODY); ctx.fill()
    ctx.move_to(-82,0); ctx.curve_to(-100,-30,-112,-58,-128,-80); ctx.line_to(-122,-84); ctx.curve_to(-108,-60,-94,-34,-74,-6); ctx.close_path()
    ctx.set_source_rgba(*LIGHT,0.9); ctx.fill()
    # near legs
    leg(ctx,58,12,0.7-0.35*g,1.4-0.3*g,42,44,17,BODY)
    leg(ctx,-46,16,-1.0+0.35*g,-0.1+0.6*g,38,40,16,BODY)
    # harness
    ctx.set_source_rgb(*RED); ctx.set_line_width(11)
    ctx.move_to(-30,-42); ctx.curve_to(-22,-10,-22,20,-30,44); ctx.stroke()
    ctx.move_to(-30,-2); ctx.line_to(98,-6); ctx.set_line_width(7); ctx.stroke()
    ctx.set_line_width(10); ctx.move_to(-84,-82); ctx.curve_to(-96,-70,-108,-60,-116,-56); ctx.stroke()
    for i,(bx,by) in enumerate([(-27,-20),(-25,0),(-26,20),(-98,-64)]):
        sw=2.5*math.sin(2*math.pi*(bells_ph*2)+i)
        ctx.arc(bx+sw,by+4,5.5,0,2*math.pi); ctx.set_source_rgb(*GOLD); ctx.fill()
        ctx.arc(bx+sw-1.5,by+2.5,1.8,0,2*math.pi); ctx.set_source_rgba(1,1,.85,.9); ctx.fill()
    # head
    ctx.save(); ctx.translate(-128,-104); ctx.rotate(0.35)
    antler(ctx,8,-14,1.35,1); antler(ctx,-4,-16,1.4,-1)
    ctx.save(); ctx.scale(1.0,0.62); ctx.arc(0,0,30,0,2*math.pi); ctx.restore(); ctx.set_source_rgb(*BODY); ctx.fill()
    ctx.move_to(-10,-12); ctx.curve_to(-30,-12,-48,-4,-50,6); ctx.curve_to(-48,14,-30,16,-8,14); ctx.close_path(); ctx.set_source_rgb(*BODY); ctx.fill()
    ctx.move_to(-38,4); ctx.curve_to(-44,12,-30,16,-18,14); ctx.set_source_rgba(*LIGHT,.8); ctx.set_line_width(4); ctx.stroke()
    ctx.arc(-49,3,6.5,0,2*math.pi); ctx.set_source_rgb(0.15,0.08,0.06); ctx.fill()
    ctx.arc(-14,-6,3.6,0,2*math.pi); ctx.set_source_rgb(0.08,0.05,0.04); ctx.fill()
    ctx.arc(-15,-7,1.2,0,2*math.pi); ctx.set_source_rgb(1,1,1); ctx.fill()
    # ear
    ctx.save(); ctx.translate(18,-10); ctx.rotate(0.9+0.1*g); ctx.scale(1,0.4); ctx.arc(0,0,15,0,2*math.pi); ctx.restore(); ctx.set_source_rgb(*DARK); ctx.fill()
    # snow on antlers / moon rim light
    ctx.restore()
    ctx.restore()

GX,GY=672,155; S=0.773  # sleigh group placement (hero v3: scene 0.84x, lowered; was 650,150,0.92)
if MOBILE: GX,GY,S=495,907,0.72  # phone layout, matched to mobile_animation.mp4
def cut2canvas(px,py,bob,rot):
    # sleigh layer is rotated around its center
    cx,cy=CW/2,(CH+PAD)/2; X=px-cx; Y=(py+PAD)-cy
    xr=X*math.cos(rot)-Y*math.sin(rot); yr=X*math.sin(rot)+Y*math.cos(rot)
    return GX+(xr+cx)*S, GY+(yr+cy)*S+bob

def sleigh_frame(f):
    ph=(f%N)/N
    L=Image.new('RGBA',(CW,CH+PAD),(0,0,0,0))
    # floating extra books behind pile
    L.alpha_composite(base,(0,PAD))
    L.alpha_composite(bookL,(0,PAD))
    ang=5+9*math.sin(2*math.pi*ph)
    piv=(305,225)
    arm_r=armL.rotate(ang,resample=Image.BICUBIC,center=piv)
    L.alpha_composite(arm_r,(0,PAD))
    L.alpha_composite(headL,(0,PAD))
    return L

def render(f):
    ph=(f%N)/N
    surf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); ctx=cairo.Context(surf)
    sk=np.array(sky_pil)[...,[2,1,0,3]].copy()
    np.ndarray((H,surf.get_stride()//4,4),np.uint8,surf.get_data())[:,:W]=sk
    surf.mark_dirty()
    draw_bg(ctx,f); draw_snow(ctx,back,f)
    bob=11*math.sin(2*math.pi*ph); rot=math.radians(1.3*math.sin(2*math.pi*ph+0.6))
    rl=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); rc=cairo.Context(rl)
    deer=[(336,411,0.773,0.5),(597,482,0.798,0.0)]  # hero v3 (was (250,455,0.92),(560,540,0.95))
    if MOBILE: deer=[(182,1141,0.71,0.5),(425,1210,0.73,0.0)]  # matched to mobile_animation.mp4
    anchors=[]
    for i,(rx,ry,sc,lag) in enumerate(deer):
        rb=13*math.sin(2*math.pi*ph-0.7*(2-i))
        anchors.append((rx,ry+rb,sc))
    def loc(i,lx,ly):
        rx,ry,sc=anchors[i]; a=-0.10
        return rx+sc*(lx*math.cos(a)-ly*math.sin(a)), ry+sc*(lx*math.sin(a)+ly*math.cos(a))
    front_pt=cut2canvas(120,330,bob,rot)
    rc.set_source_rgb(0.20,0.13,0.07); rc.set_line_width(3.5)
    p=loc(1,-28,6); rc.move_to(*front_pt); rc.curve_to(front_pt[0]-60,front_pt[1]+5,p[0]+90,p[1]+18,*p); rc.stroke()
    p0=loc(1,-100,-66); p1=loc(0,-28,6); rc.move_to(*p0); rc.curve_to(p0[0]-50,p0[1]+30,p1[0]+90,p1[1]+20,*p1); rc.stroke()
    for i in range(2):
        rx,ry,sc=anchors[i]; reindeer(rc,rx,ry,sc,ph*3+0.3*i,ph*3)
    rl.flush()
    ra=surf_to_np(rl)
    tex=TEX[...,None]
    ra[...,:3]=np.clip(ra[...,:3].astype(np.float32)*tex,0,255).astype(np.uint8)
    ra[...,:3]=np.minimum(ra[...,:3],ra[...,3:4])
    deer_layer=np_to_pil_premult(ra)
    surf.flush()
    canvas=np_to_pil_premult(surf_to_np(surf))
    # big "front" snow now goes BEHIND the reindeer and sleigh, so no flake ever crosses the characters
    s2=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c2=cairo.Context(s2); draw_snow(c2,front,f); s2.flush()
    canvas.alpha_composite(np_to_pil_premult(surf_to_np(s2)))
    canvas.alpha_composite(deer_layer)
    L=sleigh_frame(f).rotate(-math.degrees(rot),resample=Image.BICUBIC)
    L=L.resize((int(L.width*S),int(L.height*S)),Image.LANCZOS)
    canvas.alpha_composite(L,(GX,int(GY+bob)))
    return canvas.convert('RGB')

if __name__=='__main__':
    import sys
    out='frames_mobile' if MOBILE else 'frames'
    os.makedirs(out,exist_ok=True)
    fr=[int(a) for a in sys.argv[1:] if a!='--mobile'] or range(NS)
    for f in fr: render(f).save(f'{out}/f{f:03d}.png')
