"""Blender sculpt layers, articulated pieces and hard surface accessories."""
from workshop import *

def cast():
    begin('Crown','flock')
    # Blend individually combed locks into one watertight hood around the cheeks.
    oval((0,.03,-.05),(1.03,1,.91),W,22,14)
    for i in range(142):
        y=1-2*(i+.5)/142
        a=i*2.39996323
        q=sqrt(1-y*y)
        x,z=q*sin(a),q*cos(a)
        if z>.53 and x*x+(y+.035)**2<.58:continue
        r=rand.uniform(.154,.235)
        p=(x*.98,.045+y*.954,z*.866-.04)
        oval(p,(r,r*1.08,r),W,10,7,angle=a)
        if i%2:
            oval((p[0]+x*r*.65,p[1]+.045+y*r*.55,p[2]+z*r*.65),r*.57,W,8,6)
    for i in range(16):
        a=tau*i/16
        oval((.808*sin(a),.774*cos(a)-.01,.571),(.189,.211,.17),W,10,7,angle=-a)
    for i in range(-4,5):
        h=.73-i*i*.015
        oval((i*.177,h,.847-abs(i)*.047),(.18,.22+.025*cos(i*4),.192),W,12,8,angle=-i*.17)
        if abs(i)<4:oval((i*.183,h+.182,.672),(.184,.19,.219),W)
    finish(.03,12700,.205,.31)
    begin('Coat','flock')
    oval((0,0,0),(.792,.804,.681),W,20,12)
    for i in range(79):
        y=1-2*(i+.5)/79
        a=i*2.39996
        q=sqrt(1-y*y)
        r=rand.uniform(.155,.22)
        oval((.718*q*sin(a),y*.697,.61*q*cos(a)),(r,r*1.25,r),W,10,7,angle=sin(a)*.5)
    finish(.034,6120,.22,.27)
    begin('Face','flock')
    def form(x,y,z):
        sockets=exp(-((abs(x)-.35)**2/.052+(y-.109)**2/.044))
        return x*(1-.055*y+.036*cos(y*7)),y,z-.052*sockets*max(0,z*2)+.052*exp(-20*(y+.123)**2)
    oval((0,-.015,.636),(.8,.765,.467),'ffffff',36,24,form=form)
    finish(lod=.32)
    begin('Ear','flock')
    rows=[]
    for i in range(17):
        u=i/16
        r=.043+.195*sin(pi*u)**.73
        rows.append([(-.22+u*.932, r*cos(tau*j/14)+.13*u*u, r*sin(tau*j/14)*.66-.18*u**1.5-.062*max(0,sin(tau*j/14))**2*sin(pi*u)) for j in range(14)])
    layer(rows,lambda i,j:'ff8587' if 2<i<15 and 0<j<6 else 'ffffff')
    finish(lod=.34)
    begin('Mitten','flock')
    oval((0,-.216,.143),(.22,.41,.202),W,12,9,k=.87,tilt=-.32)
    loop((0,-.36,.18),.175,.07,'f7c589',n=14)
    for i in range(8):
        oval((.145*cos(i*pi/4),-.34,.17+.14*sin(i*pi/4)),.1,W,7,5)
    for s in (-1,1):
        oval((s*.076,-.54,.236),(.111,.179,.17),'5a2a3c',10,7,k=.7,angle=-s*.12)
    finish(lod=.3,ao=.14)
    begin('Boot','flock')
    oval((0,-.089,0),(.223,.228,.2),W,12,8)
    oval((0,-.238,.023),(.211,.163,.221),'572940',12,7,.6)
    for s in (-1,1):
        oval((s*.094,-.314,.107),(.11,.132,.178),'48203b',10,7,k=.64)
    loop((0,-.165,0),.201,.032,G,n=16)
    finish(lod=.28,ao=.12)
    begin("Horn","flock")
    # Swept spiral with a ribbed keratin profile, blue-violet root cuff and gilded tip.
    for side in (-1,1):
        def centre(t):
            a=2.76-t*5.56
            return (side*(1.106+(.676-.35*t)*cos(a)),.298+(.769-.434*t)*sin(a),.264+.66*t)
        def size(t):return (.32-.287*t**1.58)*(1-.083*abs(cos(t*18*pi))**8)
        pipe([centre(i/108) for i in range(109)],size,lambda i,j:'c2681b' if i%6==0 else 'fcc050' if i>92 else 'ffab29',13)
        for t in (.11,.144,.86):
            pipe([centre(t-.006),centre(t),centre(t+.006)],lambda a:size(t)*1.03+.019*sin(a*pi),L if t!=.11 else '7b395e',15)
    finish(lod=.29,ao=.25)
    begin('Pack','flight')
    oval((0,-.004,-.757),(.528,.373,.225),D,14,9,.43)
    oval((0,.015,-.974),(.28,.306,.139),red,12,8,.55)
    for x in (-.37,.37):
        a=(x,0,-.86)
        lathe(a,[(-.352,.198),(-.32,.253),(-.22,.261),(.255,.255),(.357,.23),(.4,.163)],W,22)
        lathe(a,[(.354,.259),(.394,.258),(.484,.224),(.584,.161),(.677,.074),(.71,.02)],red,22)
        lathe(a,[(-.555,.251),(-.499,.237),(-.395,.176),(-.353,.22)],'3b3764',18)
        # Insulating ceramic throat and vented collar.
        lathe(a,[(-.609,.196),(-.594,.228),(-.551,.231)],"2d2256",18)
        for k in range(10):
            phi=tau*k/10
            pipe([(x+.228*sin(phi),-.603,-.86+.228*cos(phi)),(x+.251*sin(phi),-.55,-.86+.251*cos(phi))],.012,L,5)
        for y in [-.536,-.32,.342]:
            loop((x,y,-.86),.253 if y>-.4 else .229,.036,G,n=20)
        for y in [-.46,-.405]:loop((x,y,-.86),.213 if y<-.42 else .191,.016,M,n=16)
        loop((x,.248,-.86),.258,.022,S,n=18)
        for y in [-.2,-.12,-.04,.04,.12]:
            oval((x,y,-1.12),(.074,.022,.018),'1c76aa',8,5,.64)
        oval((x,.189,-1.114),(.05,.049,.018),M,9,5)
        s=1 if x>0 else -1
        prism([(x+s*.2,.041),(x+s*.389,-.175),(x+s*.43,-.46),(x+s*.229,-.314)],-.877,.132,red,.17)
    loop((0,.018,-1.107),.207,.035,L,'z',22)
    oval((0,.018,-1.11),(.175,.175,.054),B,16,8)
    star(0,.018,-1.18,.164,L)
    finish(lod=.25,ao=.18)
    begin('Laugh','flight')
    # A rounded open smile, front incisors, canines and a cupped tongue.
    oval((0,-.346,1.091),(.399,.299,.11),'561f38',24,14,k=.87,form=lambda x,y,z:(x*(1+.46*y),y+.69*x*x,z))
    oval((0,-.345,1.114),(.366,.281,.103),'320d28',22,12,k=.92,form=lambda x,y,z:(x*(1+.5*y),y+.67*x*x,z))
    for sign in (-1,1):
        oval((sign*.115,-.188,1.204),(.113,.087,.047),'fff9ed',12,8,k=.5,angle=.05*sign)
        lathe((sign*.284,-.159,1.17),[(-.107,.011),(.005,.062),(.056,.05)],'fffaf1',10)
        oval((sign*.132,-.104,1.152),(.214,.121,.121),'ffe9d4',16,10,angle=sign*.04)
        oval((sign*.052,-.017,1.256),(.081,.068,.07),'592438',12,8)
    oval((0,-.048,1.254),(.085,.074,.061),'592438')
    oval((0,-.497,1.2),(.217,.109,.055),'fa3768',18,10)
    oval((-.073,-.492,1.24),(.078,.034,.017),'ff81a2',9,5)
    finish(lod=.28,ao=.085)
    begin("Booster","flight")
    lathe((0,0,0),[(-1.72,.34),(-1.52,.496),(-1.21,.589),(-.86,.678),(-.37,.744),(.18,.763),(.63,.724),(1.04,.636)],'fff7ec',36,'x')
    lathe((0,0,0),[(.996,.665),(1.15,.629),(1.42,.525),(1.71,.391),(1.94,.229),(2.123,.082),(2.167,.015)],red,36,'x')
    for x,r,w,c in [(-1.52,.5,.068,G),(-1.245,.576,.081,red),(-1.14,.62,.03,L),(.924,.668,.021,plum),(1.018,.656,.049,G)]:
        loop((x,0,0),r,w,c,'x',36)
    lathe((0,0,0),[(-1.88,.521),(-1.811,.526),(-1.66,.416),(-1.53,.511)],D,32,'x')
    for x,r in [(-1.86,.503),(-1.73,.46)]:loop((x,0,0),r,.04,'46e4ec','x',26)
    for j in range(4):
        rows=[]
        a=j*pi/2
        for x,r,h,w in [(-1.992,.997,.009,.009),(-1.914,.984,.074,.096),(-1.73,.86,.206,.135),(-1.46,.762,.287,.157),(-1.137,.652,.263,.169),(-.803,.598,.189,.115),(-.521,.56,.05,.024)]:
            row=[]
            for i in range(14):
                u=r+h*cos(tau*i/14);v=w*sin(tau*i/14)
                row.append((x,u*cos(a)-v*sin(a),u*sin(a)+v*cos(a)))
            rows.append(row)
        layer(rows,red)
    for s in [-1,1]:
        loop((.26,0,s*.735),.395,.07,G,'z',34)
        for j in range(10):
            a=tau*j/10
            oval((.26+.394*sin(a),.395*cos(a),s*.8),.025,L,7,5)
        oval((.26,0,s*.738),(.362,.362,.14),S,24,12)
    for i in range(3):
        prism([(-.51-i*.165,.146),(-.407-i*.165,0),(-.51-i*.165,-.146),(-.448-i*.165,-.146),(-.336-i*.165,0),(-.448-i*.165,.146)],.77-i*.032,.034,red if i<2 else G)
    finish(ao=.19)
