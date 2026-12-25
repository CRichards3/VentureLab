# python edges.py <frame.png ...> : how far the straight edges of the lamp base bow, as % of their length. Edge positions are for input.jpg only.
import cv2, numpy as np, sys
def trace(img, a, b, r):
    g=cv2.GaussianBlur(cv2.cvtColor(img,cv2.COLOR_BGR2LAB)[...,0],(0,0),1.2).astype(np.float32); a,b=np.float32(a),np.float32(b); d=b-a; L=np.linalg.norm(d); u=d/L; n=np.array([-u[1],u[0]]); pts=[]
    off=np.arange(-r,r+.01,.25)
    for t in np.linspace(.06,.94,90):
        c=a+d*t; q=c+off[:,None]*n; p=np.zeros(len(off),np.float32)
        for s in (-3,-1.5,0,1.5,3): z=(q+u*s).astype(np.float32); p+=cv2.remap(g,z[:,0][None],z[:,1][None],cv2.INTER_LINEAR)[0]
        gr=np.abs(np.gradient(p)); pts.append((t*L,off[gr.argmax()]))
    p=np.array(pts); ok=np.ones(len(p),bool)
    for _ in range(4): f=np.polyfit(p[ok,0],p[ok,1],2); e=np.abs(np.polyval(f,p[:,0])-p[:,1]); ok=e<max(1.0,2.5*np.median(e[ok]))
    return abs(f[0])*L*L/4, 100*abs(f[0])*L/4, ok.mean(), L
I=cv2.resize(cv2.imread(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'input.jpg')),(2000,2000),interpolation=cv2.INTER_AREA)
E={'top left':((388,1724),(832,1858)),'top right':((834,1857),(1316,1677)),'back left':((388,1720),(870,1562))}
sift=cv2.SIFT_create(8000,contrastThreshold=.008); m=np.zeros((2000,2000),np.uint8); m[1500:2000,350:1350]=255; g=lambda x:cv2.cvtColor(x,cv2.COLOR_BGR2GRAY); k,q=sift.detectAndCompute(g(I),m)
print('input', {n:'%.2f%% of length'%trace(I,*e,14)[1] for n,e in E.items()})
for name in sys.argv[1:]:
    f=cv2.imread(name); kf,qf=sift.detectAndCompute(g(f),None); mm=[a for a,b in cv2.BFMatcher().knnMatch(q,qf,k=2) if a.distance<.75*b.distance]; H,ok=cv2.findHomography(np.float32([k[a.queryIdx].pt for a in mm]),np.float32([kf[a.trainIdx].pt for a in mm]),cv2.RANSAC,8); r={}
    for n,e in E.items(): p=cv2.perspectiveTransform(np.float32([e]),H)[0]; o=trace(f,p[0],p[1],14); r[n]='%.2f%% (%.1fpx, %d%% traced)'%(o[1],o[0],100*o[2])
    print(name.split('/')[-1],int(ok.sum()),r)
