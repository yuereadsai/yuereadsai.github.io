// Shared by the interactive Journey 14 card and the full shake table.
// Each canvas keeps its own drawing state. Units are metres, seconds and radians.
function createYueQuakeScene(c){
 'use strict'
// Horizontal motion in metres. The roof is one effective mass. Use 4 solver
// updates per display sample so the input record can drive other designs.
const pi=Math.PI,tau=2*pi,dt=1/240,limit=(x,a,b)=>Math.max(a,Math.min(b,x))
const design=(n=10,device=0)=>({n,device,m:1,k:1,z:.045,tune:1,ratio:.06})
const frequency=a=>10/a.n*Math.sqrt(a.k/a.m)
function mass(spec){
 return {...spec,w:tau*frequency(spec),x:0,v:0,b:0,u:0,y:0,r:0,angle:0,spin:0,peak:0,acc:0,travel:0,slip:0,surface:0}
}
function advance(a,g,dg,next){
 const {m,w,x,v,y,r,b,u,device}=a
 // Devices 1, 2, 3 represent a tuned mass, an isolated base and a one-way soil filter.
 const base=device>=2?b:g,velocity=device>=2?u:dg
 let ax=w*w*(base-x)+2*a.z*w*(velocity-v)
 if(device===2||device===3){
  const wb=tau*(device===2?.34:a.site)
  let ab=wb*wb*(g-b)+2*wb*(device===2?.21:.14)*(dg-u)
  // Isolator sized for the combined superstructure + base (base mass = 0.5).
  if(device===2)ab+=(ab-ax)*m/.5
  a.u+=dt*ab;a.b+=dt*a.u
 }else a.b=next
 if(device===1){
  const wb=w*a.tune,ay=wb*wb*(x-y)+.26*wb*(v-r)
  ax-=ay*a.ratio
  a.r+=dt*ay;a.y+=dt*a.r
 }
 a.spin+=dt*(-(9.81*Math.sin(a.angle)+ax*Math.cos(a.angle))/1.12-.85*a.spin)
 a.angle+=dt*a.spin
 a.v+=dt*ax;a.x+=dt*a.v
 a.peak=Math.max(a.peak,Math.abs(a.x-a.b))
 a.acc=Math.max(a.acc,Math.abs(ax))
 a.travel=Math.max(a.travel,Math.abs(a.y-a.x))
 a.slip=Math.max(a.slip,Math.abs(a.b-next))
 a.surface=Math.max(a.surface,Math.abs(a.b))
}
function drive(f,power=0.8){
 const input=[0],w=tau*f
 for(let k=1;k<=2640;k++){
  const t=k*dt,fade=limit(Math.min(t,8-t)/.9,0,1)
  input.push(power/(w*w)*Math.sin(t*w)*(.5-.5*Math.cos(pi*fade)))
 }
 return input
}
function pushSample(world,value){
 const g=world.path.at(-1),v=(value-g)/dt
 for(const a of world.units)advance(a,g,v,value)
 world.path.push(value)
 if(world.path.length%4===1)world.frames.push({g:value,a:world.units.map(a=>({...a}))})
}
function simulate(specs,path=[0],offset=0){
 const units=specs.map(mass)
 for(const a of units){a.x=offset;a.peak=Math.abs(offset)}
 const world={path:[0],units,frames:[{g:0,a:units.map(a=>({...a}))}]}
 for(let i=1;i<path.length;i++)pushSample(world,path[i])
 return world
}
function handStep(world,hand){
 const g=world.path.at(-1)
 hand.v+=dt*(160*(hand.target-g)-22*hand.v)
 pushSample(world,g+dt*hand.v)
}

const ink='#12334a',white='#fff8de',gold='#ffd06c',mint='#84f5d5',coral='#ff986d'
const shades=['#d76534','#0a9082','#8a77dc']
const art={night:false,wall:0,balloon:0,twirl:0,aspect:1}
// Smooth, symmetric display scale. Preserve contrast even around 0.5 m
// of model drift, so the damper comparison remains visible at slow rates.
const sway=v=>61*Math.tanh(1.9*v/Math.sqrt(.018+Math.abs(v)))
function box(x,y,w,h,color,r=0){
 c.fillStyle=color
 if(!r){c.fillRect(x,y,w,h);return}
 c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function circle(x,y,r,color){
 c.beginPath();c.ellipse(x,y,r/art.aspect,r,0,0,tau);c.fillStyle=color;c.fill()
}
function line(x,y,X,Y,color,w=2){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function poly(color,...p){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.closePath();c.fillStyle=color;c.fill()
}
function gradient(y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a))
 return g
}
function label(txt,x,y,size,color=white,align='center',w=780){
 c.textAlign=align;c.fillStyle=color;c.font='bold '+size+'px system-ui'
 c.save();c.translate(x,y);c.scale(1/art.aspect,1);c.fillText(txt,0,0,w*art.aspect);c.restore()
}
function pill(txt,x,y,w,bg=ink,fg=white,size=23){
 box(x-w/2,y-21,w,42,bg,13);label(txt,x,y+8,size,fg,'center',w-12)
}
function sky(){
 box(0,0,800,500,art.night?gradient(0,380,'#0c2141','#384383','#dc8b8b'):gradient(0,342,'#56b6d8','#acdeda','#ffe2ad','#f6bf92'))
 if(art.night)for(let i=0;i<92;i++)circle(i*139%800,i*i*107%214,i%3?1:1.8,'#fffde0')
 for(let r=3;r>0;r--)circle(242,95,40+r*13,'#ffffb927')
 circle(242,95,41,art.night?white:'#fff3b1')
 if(art.night)circle(257,80,35,'#253766')
 c.save();c.globalAlpha=art.night?.08:.82
 for(let i=0;i<6;i++){
  const x=(i*187+art.wall*6+80)%1100-145,y=37+i*87%145
  box(x-55,y,116,16,ivory(),12)
  for(let j=0;j<3;j++)circle(x+(j-1)*25,y-2,j===1?24:16,ivory())
 }
 c.restore()
 for(let j=0;j<3;j++){
  const x=306+j*21+8*Math.cos(art.wall),y=136-j*9,h=6+3*Math.sin(art.wall*3)
  line(x-9,y-h,x,y,ink,2.5);line(x,y,x+9,y-h,ink,2.5)
 }
}
function ivory(){return '#fff8e6'}
function landscape(){
 sky()
 const far=art.night?'#344774':'#739fae',near=art.night?'#243c5c':'#528690'
 poly(far,0,159,88,219,170,159,272,245,334,158,440,247,536,147,725,252,800,179,800,362,0,362)
 poly(near,0,207,63,252,125,225,240,297,329,212,457,275,533,189,688,281,800,221,800,392,0,392)
 for(let i=0;i<28;i++){
  const x=i*30-6,h=38+i*i*23%82
  box(x,344-h,27,h,art.night?'#162f4d':i%2?'#639597':'#82a9a5',2)
  for(let k=0;k<h-12;k+=12)box(x+5,350-h+k,16,4,art.night&&k*i%7<3?'#ffde97':'#c9edf052')
 }
 box(0,344,800,90,art.night?'#204c70':'#4fa5b6')
 for(let i=0;i<53;i++)box((i*167+art.wall*8)%900-50,347+i*17%67,13+i%4*7,2,i%3?'#baf5e688':'#ffecacb3')
 for(let i=0;i<10;i++)box(12+i*94,331,10,89,'#3d5f70')
 box(0,326,800,8,'#223f59')
 for(let i=0;i<4;i++){
  const x=1090-(art.wall*50+226)%1460-i*79
  box(x,300,77,26,ivory(),i===0?9:4)
  box(x+1,317,75,5,'#ed693a')
  for(let j=0;j<6;j++)box(x+4+12*j,304,9,10,art.night?gold:'#295370',2)
 }
}
function air(){
 c.save();c.translate(94+35*Math.sin(art.wall*.32),100+11*Math.sin(art.wall)-art.balloon)
 line(-12,17,-5,33,ink);line(12,17,5,33,ink)
 box(-8,30,16,11,'#a35b3a',3)
 circle(0,-5,29,'#ed6d40');poly('#ed6d40',-26,7,26,7,10,24,-10,24)
 c.beginPath();c.ellipse(0,-3,13/art.aspect,27,0,0,tau);c.fillStyle=white;c.fill()
 box(-10,21,20,6,ink,2);c.restore()
}
function wheel(x,y){
 for(const d of [-1,1])line(x,y,x+d*27,409,ink,6)
 c.save();c.translate(x,y);c.scale(1/art.aspect,1);c.rotate(art.wall*.27+art.twirl)
 const ratio=art.aspect;art.aspect=1
 c.strokeStyle=white;c.lineWidth=3;c.beginPath();c.arc(0,0,47,0,tau);c.stroke()
 for(let j=0;j<10;j++){
  c.rotate(tau/10);line(0,0,0,-47,white,1.5)
  circle(0,-47,9,ink);circle(0,-47,7,[gold,coral,mint][j%3]);box(-4,-50,8,3,'#ffffffaa',1)
 }
 circle(0,0,8,gold);art.aspect=ratio;c.restore()
}
function tree(x,y,r){
 box(x-3,y-r*2,6,r*2,'#693e35')
 circle(x,y-r*1.94,r,art.night?'#103a4c':'#1b6352')
 circle(x-2,y-r*2.24,r*.88,art.night?'#215365':'#36956a')
 circle(x-6,y-r*2.55,r*.53,art.night?'#257982':'#7dbb66')
}
function street(offset,park){
 box(-55,402,910,98,art.night?'#102237':'#355066')
 box(-55,400,910,17,art.night?'#477064':'#82ae6d')
 box(-55,417,910,6,'#ffe1a8')
 for(let x=-80;x<870;x+=48)box(x,453,21,3,'#ffeaba')
 for(const x of park?[20,57,237,493,529,736,775]:[16,33,140,335,401,446,693,770])tree(x,410,14+x%8)
 for(const x of park?[50,494,745]:[34,345,699]){
  line(x,411,x,337,'#203744',4);line(x,337,x+12,337,ink,4)
  if(art.night)circle(x+12,340,20,'#ffdd782e')
  circle(x+12,340,7,art.night?gold:white)
 }
 for(let i=0;i<6;i++){
  const d=i%2?-1:1,x=(art.wall*(d>0?58:46)+i*157)%960-80
  c.save();c.translate((d===1?x:800-x)-offset,d===1?471:439);c.scale(d,1)
  const color=['#ffba3a','#ff8764','#e7f5ed','#7ed7c7','#91bbff','#ffca54'][i]
  if(art.night)poly('#fffcac38',18,0,62,9,64,-6)
  box(-22,-7,44,13,color,5);poly(color,-16,-6,-9,-17,7,-17,17,-6)
  poly(ink,-12,-7,-6,-15,6,-15,13,-7);box(0,-15,2,9,color)
  for(const j of [-13,13]){circle(j,5,5,ink);circle(j,5,2,'#bfd6d7')}
  box(17,-4,4,4,white);box(-22,-4,4,4,'#f34843');c.restore()
 }
 for(let i=-2;i<38;i++){
  circle(i*26,500,16,art.night?'#123d42':'#1d6758');circle(i*26-4,497,11,art.night?'#225756':'#509b67')
 }
}
function tower(a,x,y,index,count,g,section=false){
 const pad=a.device===2?24:a.device===3?36:0
 const w=count===3?65/Math.sqrt(art.aspect):count===2?77:93
 const height=count===3?[112,196,283][index]:110+155*Math.sqrt((a.n-3)/47)
 const tone=count===3?index:index?2:1
 const face=['#ffb877','#7bdbc9','#aaaff0'][tone],shade=['#c56545','#25897c','#606ca9'][tone]
 const slip=sway(a.b-g)*.6,bend=sway(a.x-a.b)
 c.save();c.translate(x,y)
 if(a.device===2){
  for(let j=-2;j<=2;j++){
   line(j*29,0,j*29+slip,-pad,ink,17)
   for(let k=0;k<5;k++)box(j*29+slip*k/5-9,-4.7*k-3,18,3,gold)
  }
 }else if(a.device===3){
  poly('#844936',-w-15,0,w+15,0,w+15+slip,-pad,-w-15+slip,-pad)
  for(let j=-5;j<=5;j++)line(j*16,0,j*16+slip,-pad,'#f8bd74',5)
 }
 c.translate(slip,-pad);box(-w-8,-8,w*2+16,10,ink,3)
 // Shear is illustrative. The nonlinear exaggeration is for the drawing only.
 c.transform(1,0,-bend/height,1,0,0)
 box(-w,-height,w*2,height,shade);box(-w,-height,w*2-15,height,face)
 const rows=Math.min(18,a.n),dh=height/rows
 for(let i=0;i<rows;i++){
  const Y=-dh*(i+1)
  if(section){
   box(-w+7,Y+2,2*w-15,dh-3,'#224b60')
   for(const d of [-1,1])line(-w*d,Y,w*d,Y+dh,face,2+a.k)
  }else if(tone===2){
   box(-w+5,Y+1,2*w-25,dh-2,art.night?'#2a395e':'#375c7d')
   for(let j=0;j<6;j++){
    const X=-w+6+(2*w-24)*j/6
    if(art.night&&(i*7+j*3)%11<4)box(X+2,Y+2,(2*w-24)/6-4,dh-5,'#ffdc89')
    box(X,Y+1,2,dh-2,'#93cedc')
   }
   if(i%4===3)box(-w-3,Y,2*w+6,4,white)
  }else{
   for(let j=0;j<4;j++){
    const X=-w+8+j*(2*w-25)/4
    box(X,Y+dh*.16,(2*w-25)/4-5,dh*.62,art.night&&(i+3*j)%7<4?'#ffe391':'#29516a',1)
    box(X,Y+dh*.16,(2*w-25)/4-5,dh*.12,'#a1ebf799')
   }
   box(-w-2,Y+dh-4,2*w-11,4,white)
  }
 }
 if(!section){
  box(-18,-25,32,25,ink);box(-16,-23,12,22,'#6ba5ae');box(0,-23,12,22,'#6ba5ae')
  if(tone===0)for(let j=0;j<10;j++)box(-w+j*(2*w-12)/10,-35,(2*w-12)/10+1,13,j%2?'#fff5cc':'#e44838',2)
 }
 box(-w-4,-height-6,2*w+8,8,ink,2)
 box(-w+15,-height-20,38,14,shade,2)
 if(tone===2){
  line(w-21,-height-5,w-21,-height-35,ink,3);circle(w-21,-height-35,4,'#ff6352')
 }else if(tone===1){
  box(w-40,-height-22,26,17,white,4)
  for(let j=0;j<3;j++)box(w-36+j*8,-height-19,3,12,shade)
 }
 if(a.device===1){
  box(-w+4,-height+4,2*w-9,92,'#102a41')
  const q=(w-23)*Math.tanh(5*(a.y-a.x))
  for(let j of [-24,24])line(j,-height+5,q,-height+60,white,2)
  circle(q,-height+60,22,'#cc7727');circle(q-2,-height+57,20,'#ffca54');circle(q-8,-height+51,6,'#fff3b2')
  for(let i=-1;i<2;i++)line(q-17,-height+60+7*i,q+17,-height+60+7*i,'#eba33d',1.5)
 }
 c.restore()
 return {x:x+slip+bend,y:y-height-pad,base:x+slip,w}
}
function town(frame,titles,selected,cut=false,mini=false){
 const {a,g}=frame,dx=sway(g)*.6,streetView=a.length===3
 const sites=streetView?[145,400,649]:a.length===2?[224,571]:[400]
 landscape();air()
 c.save();c.translate(dx,0)
 wheel(streetView?271:83,347)
 street(dx,streetView)
 const points=a.map((b,i)=>tower(b,sites[i],404,i,a.length,g,cut))
 points.forEach((p,i)=>{
  const txt=titles[i],y=Math.max(30,p.y-57),x=limit(p.x,92,708)
  line(x,y+20,p.x,p.y-5,ink,2)
  const active=i===selected
  pill(txt,x,y,mini?137/art.aspect:Math.min(188,Math.max(118,txt.length*17)),active?gold:ink,active?ink:white,mini?27:23)
  p.x+=dx;p.base+=dx
 })
 c.restore()
 return points
}

return {art,design,frequency,drive,handStep,simulate,limit,tau,pi,sway,shades,ink,white,gold,mint,coral,box,line,circle,poly,pill,label,gradient,landscape,sky,town}
}
