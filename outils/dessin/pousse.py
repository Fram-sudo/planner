# pousse l'arbre : colonisation de l'espace, puis racines. Sortie : cônes.txt (branche x y z r x2 y2 z2 r2) et bouts.json
import numpy as np, json, sys
from scipy.spatial import cKDTree
G=np.random.default_rng(int(sys.argv[1]) if len(sys.argv)>1 else 7)
# repère : x à droite, y en haut, z vers nous ; le pied est en 0,0,0
def spl(P,n):
    P=np.array(P,float);t=np.linspace(0,1,len(P));from scipy.interpolate import CubicSpline;return CubicSpline(t,P)(np.linspace(0,1,n))
N=[];PA=[]
def add(p,pa):N.append(np.array(p,float));PA.append(pa);return len(N)-1
def chaine(P,pa,step=11):
    P=np.array(P,float);L=np.linalg.norm(np.diff(spl(P,200),axis=0),axis=1).sum();S=spl(P,max(3,int(L/step)))
    last=pa
    for q in S[(1 if pa>=0 else 0):]:last=add(q+G.normal(0,1.5,3),last)
    return last
tr=chaine([[0,-6,0],[-16,70,4],[-30,142,8],[-14,214,4],[10,276,-2]],-1)
# grandes branches, tordues comme un vieux cerisier
def pres(p,l=None):
    p=np.array(p,float);return min(l or range(len(N)),key=lambda i:np.linalg.norm(N[i]-p))
A=chaine([N[tr],[-30,318,16],[-78,352,30],[-138,372,36],[-196,428,40],[-268,446,46],[-340,470,46]],tr)
chaine([N[pres([-138,372,36])],[-150,430,20],[-196,500,8],[-214,570,4]],pres([-138,372,36]))
B=chaine([N[tr],[26,336,-16],[6,404,-30],[-30,462,-30],[-34,540,-30],[-66,610,-34],[-74,690,-30]],tr)
chaine([N[pres([-30,462,-30])],[-84,520,-10],[-104,590,10],[-140,640,20]],pres([-30,462,-30]))
chaine([N[pres([-34,540,-30])],[4,590,-40],[30,650,-46],[34,720,-46]],pres([-34,540,-30]))
q=pres([-14,214,4]);C=chaine([N[q],[34,262,18],[98,300,32],[150,316,38],[206,374,34],[284,400,36],[352,446,40]],q)
chaine([N[pres([150,316,38])],[196,340,60],[250,350,70],[300,390,80]],pres([150,316,38]))
chaine([N[pres([206,374,34])],[236,450,20],[282,510,10],[312,570,6]],pres([206,374,34]))
q=pres([26,336,-16]);D=chaine([N[q],[70,388,-40],[84,452,-44],[134,520,-36],[150,600,-44],[204,660,-44]],q)
chaine([N[pres([84,452,-44])],[70,520,-20],[92,600,-20],[84,690,-30]],pres([84,452,-44]))
chaine([N[pres([-78,352,30])],[-120,340,70],[-190,356,90],[-250,392,96]],pres([-78,352,30]))
chaine([N[pres([134,520,-36])],[186,540,-20],[232,590,-10]],pres([134,520,-36]))
nc=len(N)
# la couronne : des nuages de feuillage étagés, avec du vide entre eux
nu=[(-345,476,40,125,62),(-235,585,10,135,75),(-85,700,-20,150,78),(75,742,-40,145,72),(215,672,-30,140,76),(345,555,25,125,66),(395,452,40,85,46),(-140,500,95,110,52),(110,560,90,130,62),(255,470,95,95,46),(-20,610,80,110,56),(-400,410,45,70,36),(20,600,-120,190,90),(-235,428,100,85,38),(322,428,84,75,40)]
at=[]
for x,y,z,a,b in nu:
    n=int(a*b/42);u=G.normal(size=(n,3));u/=np.linalg.norm(u,axis=1)[:,None];r=G.random(n)**(1/2.4);v=u*r[:,None]*[a,b,a*.62];v[:,1]=np.where(v[:,1]<0,v[:,1]*.55,v[:,1]);at.append(v+[x,y,z])
at=np.vstack(at);pas=9.;vivant=np.ones(len(at),bool)
for it in range(260):
    T=cKDTree(np.array(N));a=at[vivant]
    if len(a)==0:break
    d,i=T.query(a);dr={}
    for q,j,e in zip(a,i,d):
        if e<170 and N[j][1]>330:dr.setdefault(j,[]).append((q-N[j])/max(e,1e-6))
    if not dr:break
    nv=0
    for j,l in dr.items():
        v=np.sum(l,0);v/=np.linalg.norm(v)+1e-9;pd=N[j]-N[PA[j]];pd/=np.linalg.norm(pd)+1e-9
        v=v*.62+pd*.42+G.normal(0,.2,3)+[0,.03,0];v/=np.linalg.norm(v);p=N[j]+v*pas
        if T.query(p)[0]>pas*.5:add(p,j);nv+=1
    vi=np.where(vivant)[0];d,_=cKDTree(np.array(N)).query(at[vi]);vivant[vi[d<15]]=False
    if not nv:break
n=len(N);N=np.array(N);PA=np.array(PA);kids=[[] for _ in range(n)]
for i in range(n):
    if PA[i]>=0:kids[PA[i]].append(i)
# épaisseur : chaque branche porte ce qui pousse au bout
e=1.85;w=np.zeros(n)
for i in range(n-1,-1,-1):w[i]=sum(w[k] for k in kids[i]) if kids[i] else 1.35**e
r=w**(1/e);r*=np.interp(r,[1,8,60],[1.0,1.0,1.0]);r=np.where(r>2.2,2.2+(r-2.2)*(36-2.2)/(r[0]-2.2),r)
for i in range(tr+1):y=N[i][1];r[i]*=1+.2*np.exp(-y/55)
r=np.array([r[i] if i==0 else min(r[i],r[PA[i]]) for i in range(n)])
# lisse un peu le tracé
for _ in range(3):
    M=N.copy()
    for i in range(1,n):
        if kids[i]:
            k=max(kids[i],key=lambda q:w[q]);M[i]=N[i]*.5+(N[PA[i]]+N[k])*.25
    N=M
con=[];bid=0;todo=[(0,None)]
while todo:
    i,pa=todo.pop();b=bid;bid+=1;c=i;prev=pa
    while True:
        if prev is not None:
            r1=min(r[prev],r[c]*1.25) if prev==pa else r[prev];con.append((b,*N[prev],r1,*N[c],r[c]))
        ks=sorted(kids[c],key=lambda q:-w[q])
        for q in ks[1:]:todo.append((q,c))
        if not ks:break
        prev=c;c=ks[0]
bois=len(con);open('nb','w').write(str(bois))
# ---- racines : elles partent du tronc, courent sur le sol, plongent et ressortent
def sol(x,z):return 9*np.exp(-(x*x+z*z)/9000)+2.2*np.sin(x*.021+1)+1.6*np.sin(z*.05+x*.013)
def racine(an,L,r0,h,fork=0,p0=None):
    global bid
    b=bid;bid+=1;n=int(L/7);x,z=(0,0) if p0 is None else p0[:2];a=an;P=[];ph=G.random()*6.28;fq=G.uniform(.03,.05);am=G.uniform(.13,.24)
    for k in range(n+1):
        s=k*7;u=s/L;rr=(r0*np.exp(-s/ (L*.42))*.94+r0*.1)*(1-u**3)+1
        de=max(0,1-s/84) if p0 is None else 0;y=h*de**2.3
        yy=sol(x,z)+y+rr*(.18-.95*u**1.6)+(.34*rr*np.sin(s*fq*1.9+ph)+1.4*np.sin(s*.05+ph*2))*min(1,s/60)
        P.append((x,yy,z,rr));a+=am*np.cos(s*fq+ph)*min(1,s/40)+G.normal(0,.09)-.06*np.sin(a-an);x+=7*np.cos(a);z+=7*np.sin(a)
    for q,t in zip(P,P[1:]):con.append((b,*q,*t))
    for f in range(fork):
        k=int(n*G.uniform(.2,.55));q=P[k];sg=1 if (f+int(ph*10))%2 else -1;racine(np.arctan2(P[min(k+1,n)][2]-q[2],P[min(k+1,n)][0]-q[0])+sg*G.uniform(.4,.8),L*G.uniform(.35,.6),q[3]*.7,0,1 if fork>2 and f==0 else 0,(q[0],q[2]))
for an,L,r0,h,fk in [(3.02,330,20,84,3),(2.62,260,17,70,3),(2.2,190,14,52,2),(1.62,150,13,44,2),(1.02,200,15,60,2),(.55,270,17,72,3),(.08,340,20,88,3),(-.5,220,15,60,1),(-2.65,230,15,56,1),(-1.6,120,12,40,0),(2.85,200,11,34,1),(.3,210,11,36,1)]:racine(an+G.normal(0,.05),L,r0,h,fk)
np.savetxt('cones.txt',np.array(con),fmt='%d '+'%.3f '*7+'%.3f',header=str(len(con)),comments='')
bt=[i for i in range(n) if not kids[i]]
json.dump(dict(n=N.round(2).tolist(),r=r.round(3).tolist(),pa=PA.tolist(),bouts=bt),open('squelette.json','w'))
print('noeuds',n,'cônes',len(con),'bouts',len(bt),'x',N[:,0].min().round(),N[:,0].max().round(),'y',N[:,1].max().round(),'r',r[0].round(1),r[tr].round(1))
