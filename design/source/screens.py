"""Writes the mockup screens into design/screens."""
import math,random,re
from collections import Counter
from pathlib import Path
SCREENS=Path(__file__).resolve().parent.parent/'screens'
R=random.Random(4)
W='#f3f1e7';DIM='#b9c2bb';YE='#f6d978';RED='#ff8f7d';BL='#9fd0f2'
COL=dict(C=W,H=BL,O=RED,N=YE)
DISP="'Caveat Brush','Segoe Print',cursive";HAND="'Patrick Hand','Comic Sans MS',cursive"
j=lambda a:R.uniform(-a,a)
f=lambda v:f'{v:.1f}'
def line(x1,y1,x2,y2,c=W,w=4,dash=''):
    L=math.hypot(x2-x1,y2-y1);k=min(3,L*.03)
    mx,my=(x1+x2)/2+j(k),(y1+y2)/2+j(k)
    d=f' stroke-dasharray="{dash}"' if dash else ''
    return f'<path d="M{f(x1+j(1))} {f(y1+j(1))}Q{f(mx)} {f(my)} {f(x2+j(1))} {f(y2+j(1))}" stroke="{c}" stroke-width="{w}"{d}/>'
def ring(x,y,r,c,w=3.5,fill='none',fo=0,sq=1.0):
    a0=R.uniform(-2.4,-1.4);n=9;p=[]
    for i in range(n+2):
        a=a0+i*2*math.pi/n;rr=r*(1+j(.03))+(i-n/2)*r*.007
        p.append((x+rr*math.cos(a),y+rr*sq*math.sin(a)))
    d=f'M{f(p[0][0])} {f(p[0][1])}'
    for i in range(1,len(p)-1):
        q=p[i];m=((q[0]+p[i+1][0])/2,(q[1]+p[i+1][1])/2);d+=f'Q{f(q[0])} {f(q[1])} {f(m[0])} {f(m[1])}'
    return f'<path d="{d}" stroke="{c}" stroke-width="{w}" fill="{fill}" fill-opacity="{fo}"/>'
def scribble(x,y,r,c):
    d='';n=9
    for i in range(n+1):
        t=-1+2*i/n;h=math.sqrt(max(.05,1-t*t))*r*.86;yy=y+t*r*.86
        d+=('M' if i==0 else 'L')+f'{f(x-h+j(1.5))} {f(yy+3)}L{f(x+h+j(1.5))} {f(yy-3)}'
    return f'<path d="{d}" stroke="{c}" stroke-width="{f(r*.2)}" opacity=".36"/>'
def txt(x,y,s,c,size,anchor='middle',font=DISP):
    return f'<text x="{f(x)}" y="{f(y)}" fill="{c}" stroke="none" font-family="{font}" font-size="{f(size)}" text-anchor="{anchor}">{s}</text>'
def mol(A,B,ox,oy,s,r,style='ring',stubs=(),w=4,hr=.78):
    """A: id->(el,x,y) in units; B: (a,b,order[,colour])"""
    P={k:(ox+x*s,oy+y*s,e,(r*(hr if e=='H' else 1))) for k,(e,x,y) in A.items()};o=''
    gap={'ring':1.12,'letter':.86,'solid':1.0}[style]
    for b in B:
        x1,y1,_,r1=P[b[0]];x2,y2,_,r2=P[b[1]];c=b[3] if len(b)>3 else W
        L=math.hypot(x2-x1,y2-y1);ux,uy=(x2-x1)/L,(y2-y1)/L
        for k in ([0] if b[2]==1 else [-1,1]):
            q=k*w*1.3
            o+=line(x1+ux*r1*gap-uy*q,y1+uy*r1*gap+ux*q,x2-ux*r2*gap-uy*q,y2-uy*r2*gap+ux*q,c,w)
    for a,dx,dy in stubs:
        x,y,_,rr=P[a];o+=line(x+dx*rr*1.25,y+dy*rr*1.25,x+dx*s*.66,y+dy*s*.66,YE,w,'7 9')+ring(x+dx*s,y+dy*s,r*hr*.55,YE,2.5)
    for x,y,e,rr in P.values():
        c=COL[e]
        if style=='ring':o+=ring(x,y,rr,c,w*.85)
        if style=='solid':o+=scribble(x,y,rr,c)+ring(x,y,rr,c,w*.85)
        o+=txt(x,y+rr*(.48 if style!='letter' else .55),e,c if style!='solid' else '#fff',rr*(1.42 if style!='letter' else 1.7))
    return o
def svg(x,y,w,h,body,label='',fl='c'):
    a=f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return f'<svg {a} class="{fl}" width="{w}" height="{h}" viewBox="0 0 {w} {h}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="position: absolute; left: {x}px; top: {y}px; overflow: visible">{body}</svg>\n'
def t(x,y,s,size,c=W,font=HAND,w=None,tag='div',al='left',ex=''):
    ww=f'width: {w}px; ' if w else 'white-space: nowrap; '
    return f'<{tag} class="s" style="position: absolute; left: {x}px; top: {y}px; {ww}margin: 0; font: 400 {size}px/1.15 {font}; color: {c}; text-align: {al}; {ex}">{s}</{tag}>\n'
def F(s):return re.sub(r'(\d+)',r'<sub style="font-size: .58em; vertical-align: baseline; position: relative; top: .28em">\1</sub>',s)
WOB='border-radius: 240px 18px 210px 16px / 16px 210px 18px 240px'
def btn(x,y,w,h,s,size=24,c=W,href=None,fill=''):
    tag='a' if href else 'button';hr=f' href="{href}"' if href else ' type="button"'
    bg=f'background: {fill}; ' if fill else 'background: transparent; '
    return f'<{tag}{hr} class="s" style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {h}px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; border: 3px solid {c if not fill else fill}; {WOB}; {bg}color: {c if not fill else "#1d2623"}; font: 400 {size}px/1 {DISP}; text-decoration: none; cursor: pointer">{s}</{tag}>\n'
def stick(x,y,el,left,full,L=150,h=30,name=''):
    """a paper-sleeved chalk whose length shows atoms left"""
    c={'C':'#f1efe6','H':'#a5d2f0','O':'#f58d7c'}[el];k=left/full;tip=int((L-74)*k)
    body=f'''<ellipse cx="{(74+tip)/2+6}" cy="{h+3}" rx="{(74+tip)/2+4}" ry="5" fill="#000" opacity=".38"/>'''
    if tip:body+=f'<path d="M70 1H{70+tip-5}q6 1 6 {h/2-1}t-6 {h/2-1}H70z" fill="url(#k{el})"/><ellipse cx="{70+tip-4}" cy="{h/2}" rx="5" ry="{h/2-2}" fill="#fff" opacity=".35"/>'
    body+=f'<rect x="0" y="0" width="74" height="{h}" rx="2" fill="url(#pap)"/><path d="M4 0v{h}M70 0v{h}" stroke="{c}" stroke-width="3" stroke-linecap="butt"/><text x="12" y="{h*.76}" font-family="{DISP}" font-size="{h*.8}" fill="#25211c">{el}</text><text x="64" y="{h*.72}" text-anchor="end" font-family="{HAND}" font-size="{h*.62}" fill="#4a4239">×{left}</text>'
    return f'<button type="button" aria-label="{name}, {left} left" style="position: absolute; left: {x}px; top: {y-8}px; width: {L}px; height: {h+20}px; padding: 8px 0 0; border: 0; background: transparent; cursor: grab"><svg aria-hidden="true" width="{L}" height="{h+10}" viewBox="0 0 {L} {h+10}" style="display: block; overflow: visible">{body}</svg></button>\n'
def eraser(x,y,w=116,h=44):
    b=f'<ellipse cx="{w/2}" cy="{h+2}" rx="{w/2+2}" ry="6" fill="#000" opacity=".4"/><rect x="2" y="{h*.5}" width="{w-4}" height="{h*.5}" rx="4" fill="#4d5358"/><path d="M8 {h*.62}H{w-8}M8 {h*.78}H{w-8}" stroke="#777f83" stroke-width="2"/><path d="M4 {h-4}H{w-4}" stroke="#dfe3dc" stroke-width="5" opacity=".75"/><rect x="0" y="0" width="{w}" height="{h*.56}" rx="6" fill="url(#wd)"/><text x="{w/2}" y="{h*.42}" text-anchor="middle" font-family="{DISP}" font-size="{h*.42}" fill="#3a2110">Eraser</text>'
    return f'<button type="button" aria-label="Eraser" style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {h+8}px; padding: 0; border: 0; background: transparent; cursor: pointer"><svg aria-hidden="true" width="{w}" height="{h+8}" viewBox="0 0 {w} {h+8}" style="display: block; overflow: visible">{b}</svg></button>\n'
def g(i,a,b):return f'<linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
DEFS='''<svg aria-hidden="true" width="0" height="0" style="position: absolute"><defs>
<filter id="chalk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 8 -3" result="g"/><feComposite in="d" in2="g" operator="in" result="m"/><feGaussianBlur in="d" stdDeviation="2.5" result="b"/><feComponentTransfer in="b" result="h"><feFuncA type="linear" slope=".3"/></feComponentTransfer><feMerge><feMergeNode in="h"/><feMergeNode in="m"/></feMerge></filter>
<filter id="soft" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 5 -1" result="g"/><feComposite in="SourceGraphic" in2="g" operator="in"/></filter>'''+g('kC','#fffef8','#c9c6ba')+g('kH','#c3e3f8','#6fa3c6')+g('kO','#ffb0a0','#c95f50')+g('pap','#fbf6e6','#d6ccb2')+g('wd','#d9a368','#a66d38')+'</defs></svg>\n'
def page(name,title,w,h,bg,body):
    html=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width={w}">
<title>{title}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat+Brush&family=Patrick+Hand&display=swap">
<style>
body{{margin:0;background:#151b19}}
a{{color:{W}}}a:hover{{color:{YE}}}
.bg{{background:#26302d url(../assets/{bg}.jpg) center/100% 100% no-repeat}}
.c{{filter:url(#chalk)}}
.s{{filter:url(#soft)}}
</style>
</head>
<body>
<div class="bg" style="position: relative; width: {w}px; height: {h}px; margin: 0 auto; overflow: hidden; font-family: {HAND}; color: {W}">
{DEFS}{body}</div>
</body>
</html>
'''
    (SCREENS/f'{name}.html').write_text(html,encoding='utf-8')
# ---- molecules (unit = one bond)
def H(d,k,x,y,a):
    for i,(dx,dy) in enumerate(a):d[0][f'{k}h{i}']=('H',x+dx,y+dy);d[1].append((k,f'{k}h{i}',1))
U,D,Lf,Rt=(0,-1),(0,1),(-1,0),(1,0)
def build(heavy,bonds,hs):
    A={k:v for k,v in heavy.items()};B=list(bonds)
    for k,l in hs.items():H((A,B),k,A[k][1],A[k][2],l)
    return A,B
prop2=lambda hs:build({'a':('C',-1,0),'b':('C',0,0),'c':('C',1,0),'o':('O',0,-1)},[('a','b',1),('b','c',1),('b','o',1)],hs)
P2=prop2({'a':[Lf,U,D],'b':[D],'c':[U,D,Rt],'o':[(.8,-.6)]})
P1=build({'a':('C',-1.5,0),'b':('C',-.5,0),'c':('C',.5,0),'o':('O',1.5,0)},[('a','b',1),('b','c',1),('c','o',1)],{'a':[Lf,U,D],'b':[U,D],'c':[U,D],'o':[(.8,-.6)]})
ME=build({'a':('C',-1.5,0),'b':('C',-.5,0),'o':('O',.5,0),'c':('C',1.5,0)},[('a','b',1),('b','o',1),('o','c',1)],{'a':[Lf,U,D],'b':[U,D],'c':[U,D,Rt]})
for m in (P1,P2,ME):
    c=Counter(v[0] for v in m[0].values());assert (c['C'],c['H'],c['O'])==(3,8,1),c
    d=Counter()
    for b in m[1]:d[b[0]]+=b[2];d[b[1]]+=b[2]
    assert all(d[k]=={'C':4,'H':1,'O':2}[v[0]] for k,v in m[0].items())
def box(w,h,c=W,sw=3):return line(2,4,w-3,2,c,sw)+line(w-3,1,w-2,h-2,c,sw)+line(w,h-3,2,h-2,c,sw)+line(3,h,2,2,c,sw)
def slots(x,y,found,sw=196,sh=134,gap=14):
    o=''
    for i in range(3):
        yy=y+i*(sh+gap)
        b=box(sw,sh,W if i<found else DIM,2.5 if i<found else 2)
        b+=mol(*[P1,P2,ME][i],sw/2,sh/2+2,35,12.5,'letter',w=2.4) if i<found else txt(sw/2,sh/2+16,'?',DIM,50)
        o+=svg(x,yy,sw,sh,b,'Found form' if i<found else 'Form not found yet','s')
    return o
def tray(h,o=0):
    return stick(150,712,'C',0,3,name='Carbon',L=110)+stick(270,712,'H',h,8,name='Hydrogen',L=230)+stick(520,712,'O',o,1,name='Oxygen',L=110)+eraser(1010,706)
def desk(centre,h):
    return ('<a href="lessons.html" class="s" style="position: absolute; left: 54px; top: 42px; height: 44px; display: flex; align-items: center; font: 400 23px/1 '+HAND+f'; color: {W}">&lt; Lessons</a>\n'
    +t(54,104,'Draw every form of',27,W)+t(52,130,F('C3H8O'),92,W,DISP,tag='h1')
    +svg(54,238,226,14,line(0,8,222,4,YE,4))
    +t(54,284,'Bonds each atom makes',22,DIM)
    +svg(54,320,220,190,''.join(ring(24,28+i*62,20,COL[e],3)+txt(24,37+i*62,e,COL[e],27)+''.join(line(64+k*22,14+i*62,62+k*22,42+i*62,COL[e],4) for k in range(n)) for i,(e,n) in enumerate([('C',4),('O',2),('H',1)])),'Carbon 4, oxygen 2, hydrogen 1')
    +btn(54,612,112,48,'Hint',25)+btn(180,612,112,48,'Undo',25)
    +t(1022,46,'Found 1 of 3',30,W,DISP)+slots(1020,92,1)+centre+tray(h))
S=112
# puzzle
A,B=prop2({'a':[Lf,U,D],'b':[D],'c':[U],'o':[(.8,-.6)]})
c=mol(A,B,320,340,S,32,stubs=[('c',0,1),('c',1,0)],w=5)
hx,hy=320+2.35*S,340+.62*S
c+=ring(hx,hy,27,BL,4.2,BL,.14)+txt(hx,hy+12,'H',BL,34)+line(hx-20,hy-26,320+2*S+14,340+22,YE,2.5,'2 8')
page('puzzle','Puzzle in progress',1280,800,'desk',desk(svg(330,20,680,676,c,'A half-drawn molecule: three carbons, one oxygen, six hydrogens, with two open bonds')+t(470,622,'Two bonds are still open.',27,YE,w=400,al='center'),1))
# mistake
A,B=prop2({'a':[Lf,U,D],'b':[D],'c':[U,Rt],'o':[(.8,-.6)]})
A['x']=('H',0,-2.05);B.append(('o','x',1,RED))
c=mol(A,B,320,340,S,32,stubs=[('c',0,1)],w=5)
ox,oy=320,340-S;mx,my=ox,oy-.55*S
c+=line(mx-17,my-15,mx+15,my+19,RED,6)+line(mx+15,my-17,mx-17,my+17,RED,6)+line(218,150,284,164,RED,3)
page('too-many-bonds','Too many bonds',1280,800,'desk',desk(svg(330,20,680,676,c,'The oxygen has three bonds; the third is crossed out in red')+t(378,130,'Oxygen only makes 2 bonds.',30,RED,DISP,w=196,al='left')+t(470,622,'That hydrogen goes back to the tray.',27,W,w=400,al='center'),0))
# solved
b=t(0,48,'All 3 forms found!',68,W,DISP,1280,'h1','center')+svg(420,126,440,16,line(0,10,436,4,YE,5))
b+=t(0,150,f'{F("C3H8O")} makes three molecules. Same atoms, different boiling points.',27,DIM,HAND,1280,al='center')
for i,(m,n,bp) in enumerate([(P1,'Propan-1-ol','boils at 97 °C'),(P2,'Propan-2-ol','boils at 82 °C'),(ME,'Methoxyethane','boils at 7 °C')]):
    x=58+i*394
    b+=svg(x,206,376,420,box(376,420,W,3)+mol(*m,188-(0 if i else 8),165+(24 if i==1 else 0),60,20,w=3.4),n)
    b+=t(x,508,n,38,W,DISP,376,'h2','center')+t(x,560,bp,25,YE,HAND,376,al='center')
    b+=svg(x+318,190,60,50,line(6,26,22,44,YE,7)+line(22,44,56,2,YE,7))
b+=btn(414,660,210,64,'Lessons',30,href='lessons.html')+btn(650,660,220,64,'Next puzzle',30,YE,href='puzzle.html',fill=YE)
page('all-forms-found','All forms found',1280,800,'plain',b)
# title: caffeine
r3=math.sqrt(3)/2
q={'n1':('N',-r3,-.5),'c6':('C',0,-1),'c5':('C',r3,-.5),'c4':('C',r3,.5),'n3':('N',0,1),'c2':('C',-r3,.5)}
q.update({'n7':('N',r3+.95,-.81),'c8':('C',r3+1.54,0),'n9':('N',r3+.95,.81),'o6':('O',0,-2),'o2':('O',-2*r3,1),'m1':('C',-2*r3,-1),'m3':('C',0,2),'m7':('C',r3+1.27,-1.76)})
qb=[('n1','c6',1),('c6','c5',1),('c5','c4',2),('c4','n3',1),('n3','c2',1),('c2','n1',1),('c5','n7',1),('n7','c8',1),('c8','n9',2),('n9','c4',1),('c6','o6',2),('c2','o2',2),('n1','m1',1),('n3','m3',1),('n7','m7',1)]
CAF=lambda ox,oy,s,r,w:mol(q,qb,ox,oy,s,r,w=w)
b=svg(560,20,700,760,CAF(290,385,142,38,6),'A caffeine molecule drawn in chalk')
b+=t(78,190,'Puzzle<br>Molecule',128,W,DISP,tag='h1',ex='line-height: .88')+svg(80,424,430,20,line(0,12,420,5,YE,6))
b+=t(80,456,'Join the atoms. Find every form.',31,DIM)
b+=btn(80,536,230,76,'Play',42,YE,'lessons.html',YE)+btn(332,536,190,76,'Settings',30)
page('title','Title screen',1280,800,'plain',b)
# lessons
rows=[('One form',[('H2O',1,1),('NH3',1,1),('CH4',1,1),('CO2',1,1)]),('Two or three',[('C2H6O',2,2),('C2H4O',3,3),('C4H10',2,2),('C3H8O',1,3)]),('Five or more',[('C4H8',0,5),('C6H14',0,5),('C4H10O',0,7),('C7H16',0,9)])]
def tally(x,y,fnd,n,s=1,dim=False):
    o='';st=16*s
    for k in range(n):
        o+=ring(x-(n-1)*st/2+k*st,y,5*s,YE if k<fnd else DIM,2,YE if k<fnd else 'none',.95 if k<fnd else 0)
    return o
def cell(x,y,w,h,fm,fnd,n,size,cur):
    lock=fnd==0;c=DIM if lock else W;o=''
    if cur:o+=svg(x,y,w,h,ring(w/2,h/2+2,w*.5,YE,4.5,sq=h/w*1.0))
    o+=t(x,y+h*.14,F(fm),size,c,DISP,w,al='center')+svg(x,y,w,h,tally(w/2,h*.8,fnd,n,.95 if w<120 else 1.1))
    lab=f'{fm}, {fnd} of {n} forms found'
    return o+(f'<a href="puzzle.html" aria-label="{lab}" style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {h}px"></a>\n' if not lock else '')
b=t(64,48,'Lessons',72,W,DISP,tag='h1')+svg(64,128,238,14,line(0,8,232,4,YE,5))
b+=t(930,74,'12 of 40 forms found',29,W,w=286,al='right')
for i,(n,cs) in enumerate(rows):
    y=172+i*194
    b+=t(66,y+54,n,33,DIM if i==2 else W,HAND,w=180)
    for k,(fm,fn,nn) in enumerate(cs):b+=cell(262+k*242,y,218,150,fm,fn,nn,62,fm=='C3H8O')
    if i<2:b+=svg(64,y+170,1152,8,line(0,4,1150,4,'#8b9790',2))
page('lessons','Lesson list',1280,800,'plain',b)
# phones
def back():return f'<a href="phone-lessons.html" class="s" style="position: absolute; left: 26px; top: 20px; height: 44px; display: flex; align-items: center; font: 400 21px/1 {HAND}; color: {W}">&lt; Lessons</a>\n'
b=back()+t(26,64,F('C3H8O'),60,W,DISP,tag='h1')+t(190,34,'Found 1 of 3',22,W,HAND,174,al='right')
for i in range(3):b+=svg(176+i*64,68,58,58,box(58,58,W if i==0 else DIM,2)+(line(10,35,23,24,W,3)+line(23,24,36,35,W,3)+line(36,35,45,27,RED,3)+f'<circle cx="47" cy="25" r="5" fill="{RED}"/>' if i==0 else txt(29,41,'?',DIM,34)))
A,B=prop2({'a':[Lf,U,D],'b':[D],'c':[U],'o':[(.8,-.6)]})
b+=svg(0,112,390,460,mol(A,B,190,262,70,24,stubs=[('c',0,1),('c',1,0)],w=4),'A half-drawn molecule with two open bonds')
b+=t(20,524,'Two bonds are still open.',24,YE,w=350,al='center')
b+=btn(28,630,100,48,'Hint',24)+btn(142,630,100,48,'Undo',24)
b+=stick(24,734,'C',0,3,L=80,h=32,name='Carbon')+stick(110,734,'H',2,8,L=94,h=32,name='Hydrogen')+stick(208,734,'O',0,1,L=80,h=32,name='Oxygen')+eraser(292,728,82,40)
page('phone-puzzle','Puzzle on a phone',390,844,'phone',b)
b=svg(0,30,390,440,CAF(164,215,65,20,4),'A caffeine molecule drawn in chalk')+t(0,462,'Puzzle<br>Molecule',86,W,DISP,390,'h1','center','line-height: .88')+t(0,628,'Join the atoms. Find every form.',24,DIM,w=390,al='center')+btn(75,682,240,64,'Play',36,YE,'phone-lessons.html',YE)+btn(125,762,140,48,'Settings',23)
page('phone-title','Title on a phone',390,844,'phone-plain',b)
b=t(28,30,'Lessons',52,W,DISP,tag='h1')+t(210,48,'12 of 40 forms',22,W,w=152,al='right')+svg(28,90,170,12,line(0,6,166,3,YE,4))
for i,(n,cs) in enumerate(rows):
    y=112+i*238
    b+=t(28,y,n,24,DIM if i==2 else W)
    for k,(fm,fn,nn) in enumerate(cs):b+=cell(30+(k%2)*172,y+32+(k//2)*96,158,88,fm,fn,nn,42,fm=='C3H8O')
    if i<2:b+=svg(28,y+228,334,6,line(0,3,332,3,'#8b9790',2))
page('phone-lessons','Lessons on a phone',390,844,'phone-plain',b)
b=t(0,30,'All 3 forms found!',44,W,DISP,390,'h1','center')+svg(60,86,270,12,line(0,7,266,3,YE,4))
for i,(m,n,bp) in enumerate([(P1,'Propan-1-ol','boils at 97 °C'),(P2,'Propan-2-ol','boils at 82 °C'),(ME,'Methoxyethane','boils at 7 °C')]):
    y=112+i*208
    b+=svg(26,y,338,194,box(338,194,W,2.5)+mol(*m,169-(0 if i else 4),72+(16 if i==1 else 0),40 if i!=1 else 36,12.5,w=2.4),n)+t(42,y+150,n,27,W,DISP,tag='h2')+t(190,y+154,bp,22,YE,w=158,al='right')
b+=btn(28,752,130,56,'Lessons',25,href='phone-lessons.html')+btn(174,752,188,56,'Next puzzle',27,YE,'phone-puzzle.html',YE)
page('phone-solved','Solved on a phone',390,844,'phone-plain',b)
# atom styles
b=''
for i,(st,n,d) in enumerate([('ring','A. Chalk circles','Each atom is a ring you can grab'),('letter','B. Letters only','Closest to a textbook'),('solid','C. Shaded discs','Boldest, most colour')]):
    x=50+i*396
    b+=t(x,46,n,42,W,DISP,388,'h2','center')+svg(x,110,388,350,mol(*P2,190,195,76,26,st,w=4.4),n)+t(x,474,d,26,DIM,HAND,388,al='center')
    if i<2:b+=svg(x+390,60,6,440,line(3,0,3,436,'#8b9790',2))
page('atom-styles','Three ways to draw an atom',1280,560,'styles',b)
