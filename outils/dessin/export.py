import numpy as np,subprocess,json,io,base64
from PIL import Image
from scipy.ndimage import gaussian_filter,zoom
nb=open('nb').read()
E=2.5;w,h=2600,2500;subprocess.run(['./rendu',str(w),str(h),str(E),'520','905',nb],check=True)
def half(O):
    O=O.astype(np.float32)/255;a=O[...,3:];P=np.concatenate([O[...,:3]*a,a],-1);P=(P[::2,::2]+P[1::2,::2]+P[::2,1::2]+P[1::2,1::2])/4;return np.concatenate([P[...,:3]/np.maximum(P[...,3:],1e-4),P[...,3:]],-1)
B=half(np.fromfile('bois.raw','u1').reshape(h,w,4));S=np.fromfile('sol.raw','u1').reshape(h,w)[::4,::4]/255.
subprocess.run(['./lanterne','720','1140','6','60','178'],check=True);La=half(np.fromfile('lan.raw','u1').reshape(1140,720,4));LS=np.fromfile('lsol.raw','u1').reshape(1140,720)[::4,::4]/255.
def b64(im,q,**k):
    f=io.BytesIO();im.save(f,'WEBP',quality=q,method=6,**k);return 'data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
u=lambda x:(np.clip(x,0,1)*255+.5).astype('u1')
def la(l,a,q):l=u(l);return b64(Image.fromarray(np.dstack([l,l,l,u(a)])),q,alpha_quality=88)
def gr(l,q):l=u(l);return b64(Image.fromarray(np.dstack([l,l,l])),q)
bas=lambda l,a:np.where(a>.02,l,.35)
A={}
A['bois']=la(bas(B[...,0],B[...,3]),B[...,3],80);m=(B[...,1]*B[...,3])[::2,::2];v=(B[...,2]*B[...,3])[::2,::2]
v=v*np.clip((np.arange(v.shape[0])[:,None]/v.shape[0]*1000-600)/170,0,1);A['mousse']=gr(m,60);A['feu']=gr(v,68)
# ombre au sol : bande 760..1000 de l'image, s'éteint sur les bords et vers le fond
S=gaussian_filter(S,1.1);hh,ww=S.shape;y=np.arange(hh)[:,None]/hh*1000;x=np.arange(ww)[None]/ww*1040;S*=np.clip((y-868)/22,0,1)*np.clip((1000-y)/30,0,1)*np.clip(x/70,0,1)*np.clip((1040-x)/70,0,1);A['ombre']=gr(S[int(hh*.84):],60)
A['pierre']=la(bas(La[...,0],La[...,3]),La[...,3],82);A['pmousse']=gr((La[...,1]*La[...,3])[::2,::2],60);A['pfeu']=gr(La[...,2]*La[...,3],72);hh,ww=LS.shape;y=np.arange(hh)[:,None]/hh*190;x=np.arange(ww)[None]/ww*120;A['pombre']=gr(gaussian_filter(LS,1)*np.clip((y-166)/6,0,1)*np.clip(x/14,0,1)*np.clip((120-x)/14,0,1),60)
# rochers
G=np.random.default_rng(5)
def bruit(sh,s,seed):
    g=np.random.default_rng(seed);r=0;a=1
    for k in range(5):r=r+a*zoom(g.random((sh[0]//s+3,sh[1]//s+3)),s,order=3)[:sh[0],:sh[1]];a*=.5;s=max(2,s//2)
    return (r-r.min())/(r.max()-r.min())
def rocher(W,H,seed):
    y,x=np.mgrid[0:H,0:W];X=(x/W*2-1)*1.12;Y=(y/H-.62)/.6*1.0;n=bruit((H,W),46,seed);n2=bruit((H,W),14,seed+9);rr=1-(np.abs(X)**2.3+np.abs(Y*np.where(Y<0,1.0,1.7))**2.2)+(n-.5)*.75;z=np.sqrt(np.clip(rr,0,None))*.62*H+n2*9;z=np.round(z/26)*26*.35+z*.65;gy,gx=np.gradient(gaussian_filter(z,1.3));N=np.dstack([-gx,-gy,np.ones_like(z)*.9]);N/=np.linalg.norm(N,axis=2)[...,None];l=np.clip(N@np.array([-.6,-.62,.5]),0,1);am=.3+.2*np.clip(-N[...,1],0,1);lum=(.42+.3*n2)*(l*1.35+am);lum*=np.clip(1.15-(y/H-.55)*1.1,.35,1);a=np.clip(rr*14,0,1)*np.clip((.93-y/H+(n2-.5)*.1)*18,0,1);mo=np.clip((-N[...,1]*.9+n-.75)*4,0,1)*a;return np.clip(lum,0,1)**(1/1.6),a,mo
ro=[rocher(200,130,s) for s in(3,12,27)];A['roc']=la(np.hstack([r[0] for r in ro]),np.hstack([r[1] for r in ro]),80);A['rmousse']=gr(np.hstack([r[2] for r in ro])[::2,::2],60)
# bouts : une grappe par jour, bien réparties dès le début
sk=json.load(open('squelette.json'));N=np.array(sk['n']);cp,sp=np.cos(.21),np.sin(.21);P=N[[i for i in sk['bouts'] if N[i][1]>290]];X=520+P[:,0];Y=905-(P[:,1]*cp-P[:,2]*sp)
Q=np.c_[X,Y,P[:,2]*.5];choix=[int(np.argmax(-np.abs(X-300)-np.abs(Y-430)))];d=np.linalg.norm(Q-Q[choix[0]],axis=1)
while len(choix)<min(366,len(Q)):i=int(np.argmax(d));choix.append(i);d=np.minimum(d,np.linalg.norm(Q-Q[i],axis=1))
print('grappes',len(choix),'écart',d.max())
# ordre : au hasard mais dispersé
R0=np.array(choix);o=[0];re=list(range(1,len(R0)))
while re:
    c=G.choice(re,min(9,len(re)),replace=False);dd=[min(np.linalg.norm(Q[R0[i]]-Q[R0[j]]) for j in o[-90:]) for i in c];i=int(c[int(np.argmax(dd))]);o.append(i);re.remove(i)
T=[]
from scipy.spatial import cKDTree
tr=cKDTree(np.c_[520+N[:,0],905-(N[:,1]*cp-N[:,2]*sp)]);hautes=np.array([r<4 for r in sk['r']])
for i in o:
    j=R0[i];p=P[j];l=np.clip(.46+.42*(-p[0]*.9/460+(p[1]-560)*1.1/260+p[2]*.5/120)+G.normal(0,.1),0,1);v=[k for k in tr.query_ball_point([X[j],Y[j]],62) if hautes[k]];e=[]
    for k in G.permutation(v)[:5]:e+=[int(round(tr.data[k][0]-X[j])),int(round(tr.data[k][1]-Y[j]))]
    T.append([int(round(X[j]))-20,int(round(Y[j])),round(float(l),2),e,int(round(p[2]))])
import re as _r
old=subprocess.run(['git','show','v1.1.0:app/art.js'],capture_output=True,text=True).stdout  # montagnes et rive d'origine
g=lambda k:_r.search(r'"'+k+r'": "(data:[^"]+)"',old).group(1)
D={'mont':g('mont'),'rive':g('rive'),**A,'bouts':T}
open('../../app/art.js','w').write('// montagnes, rive, cerisier et lanterne, dessinés pour ce planner\nself.ART='+json.dumps(D,separators=(',',':'))+';\n')
print({k:len(v)//1024 if isinstance(v,str) else len(v) for k,v in D.items()})
