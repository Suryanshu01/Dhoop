// Orthographic campus renderer. World basis is east/south, verticals point up the screen.
const canvas=document.querySelector('#map'),ctx=canvas.getContext('2d')
let W,H,zoom=1,pan=[0,0],tilted=true,showShade=true,transform,targets=[],base=document.createElement('canvas')
const C=Dhoop, pi=Math.PI,orange='#ed5915',ink='#20362e'
let g=ctx
function poly(p,fill,stroke,w=1){
 g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
 if(fill){g.closePath();g.fillStyle=fill;g.fill()}
 if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
}
function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
function circle(x,y,r,color,stroke,w=1){
 g.beginPath();g.arc(x,y,r,0,2*pi);g.fillStyle=color;g.fill()
 if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
}
function ground(){
 let seed=368
 function rnd(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
 box(-3000,-3000,6000,6000,'#d9e6c5')
 for(let i=0;i<390;i++){let x=rnd()*1400-500,y=rnd()*1020-320;circle(x,y,8+rnd()*39,['#f7edb436','#9ec29124','#f9f7db45'][i%3])}
 for(let i=0;i<3800;i++){let x=rnd()*1100-340,y=rnd()*830-270;circle(x,y,rnd()*.8,'#87a36039')}
 function road(path,width,paved=false){
 poly(path,null,'#cdcbb7',width+1.6);poly(path,null,paved?'#e4e1d6':'#fffbed',width)
 if(paved){g.setLineDash([4,5]);poly(path,null,'#fffdf4',.85);g.setLineDash([])}
 }
 for(let y of [-100,0,75,150,300,390,466])road([[-2000,y],[1800,y]],y===300?13:6,y===300)
 for(let x of [-105,-6+6,448,540,639])road([[x,-1400],[x,1400]],x===448||x===-105?12:6,x===448||x===-105)
 for(let [x,y,u,v,w] of C.roads)road([[x,y],[u,v]],w,w>=10)
 for(let [x,y,u,v,w] of C.roads)poly([[x,y],[u,v]],null,w>=10?'#e4e1d6':'#fffbed',w-.1)
 for(let x of [85,172,263,355,448])for(let k=-4;k<=4;k+=2)box(x-3,300+k,6,1.2,'#fff')
 // Sports facilities
 box(10,311,124,69,'#a7c88d')
 for(let i=0;i<10;i+=2)box(12+12*i,313,12,65,'#a0c188')
 g.strokeStyle='#fffde9';g.lineWidth=.8;g.strokeRect(13,314,118,63);g.strokeRect(13,328,16,35);g.strokeRect(115,328,16,35)
 circle(72,345.5,9,'transparent','#fffde9',.8);poly([[72,314],[72,377]],null,'#fffde9',.8)
 g.save();g.translate(201,345);g.scale(1.44,1);circle(0,0,39,'#aaca89','#ffffef',1.2);circle(0,0,26,'#b7d49a','#e4efca',.7);g.restore()
 box(198,335,6,20,'#e9d4a0')
 for(let x of [-58,285,310,547]){
 let y=x===-58?220:337
 box(x,y,22,43,'#8ac3bc');box(x+2,y+3,18,37,'#7fb3bf');g.lineWidth=.55;g.strokeStyle='#fff';g.strokeRect(x+2,y+3,18,37);g.strokeRect(x+5,y+3,12,37);g.strokeRect(x+5,y+10,12,23)
 box(x+10.8,y+10,.5,23,'white');box(x,y+21,22,.7,'white')
 }
 for(let t of C.blocks){
 g.fillStyle='#e8e6d1';g.fillRect(t.x-2,t.y-2,t.w+4,t.d+4)
 }
 // Paved plazas, short approach paths, benches
 for(let [name,x,y] of C.stops){
 circle(x,y,6,'#efe5c5');box(x-2.7,y-.9,5.4,1.8,'#a57444');box(x-2.7,y-.2,5.4,.3,'#ecc692')}
 for(let x of [85,172,263,355])for(let y of [0,75,150,300])circle(x,y,3.6,'#fffbee')
}
function project(x,y,h=0){let {a,b,c,d,e,f,l}=transform;return [a*x+c*y+e,b*x+d*y+f-h*l]}
function world(){let {a,b,c,d,e,f,ratio}=transform;g.setTransform(ratio*a,ratio*b,ratio*c,ratio*d,ratio*e,ratio*f)}
function screen(){let {ratio}=transform;g.setTransform(ratio,0,0,ratio,0,0)}
function building(t){
 let {x,y,w,d,h}=t,P=(u,v,z=h)=>project(x+u,y+v,z)
 if(tilted){
 for(let [u,v,i,j,c] of [[0,0,0,d,'#cec3af'],[0,d,w,d,'#dfd5be']]){
 let face=[P(u,v),P(i,j),P(i,j,0),P(u,v,0)]
 poly(face,c,'#b7af9c',.65)
 let count=Math.round((i+j-u-v)/4),floors=Math.floor(h/3.6)
 for(let f=0;f<floors;f++)for(let k=0;k<count;k++){
 let q=(k+.2)/count,r=(k+.76)/count,z=h-1.4-f*3.6
 let at=(a,b)=>P(u+(i-u)*a,v+(j-v)*a,b)
 poly([at(q,z),at(r,z),at(r,z-1.7),at(q,z-1.7)],f===floors-1&&k%4===0?'#998e7c':'#a69f8e')
 }
 }}
 let roof=(m)=>[P(m,m),P(w-m,m),P(w-m,d-m),P(m,d-m)]
 let warm=(x+y)%5===0
 poly(roof(0),'#fffef7','#c9c1af',.9)
 poly(roof(1.55),warm?'#edbd97':'#f7f0dd',warm?'#dfa97f':'#dfd8c9',.7)
 poly([P(1.6,d-1.6),P(1.6,1.6),P(w-1.6,1.6)],null,'#95877738',1)
 if(w>20&&d>12){
 for(let k=0;k<(w>39?2:1);k++){
 let u=w-10-k*7
 poly([P(u-1,5),P(u+5,5),P(u+5,9),P(u-1,9)],'#d2cbb9')
 poly([P(u,4),P(u+5,4),P(u+5,8),P(u,8)],'#fffdf6','#bfb6a6',.5)
 }}
}
function tree(t,i){
 let [x,y]=project(t.x,t.y,t.h*.53),r=t.r*transform.scale
 let palette=[['#6e9f65','#a5c87a'],['#719a62','#9fc17a'],['#87ab65','#b7d17d'],['#82ab75','#acd096'],['#5e956a','#8cbc7a'],['#bb9d53','#e7c46e']][i%13===0?5:i%5]
 circle(x,y+1,r*1.06,'#45683225');circle(x,y,r,palette[0]);circle(x+r*.12,y-r*.19,r*.79,palette[1]);circle(x+r*.37,y-r*.35,r*.32,'#ffffcc44')
}
function label(x,y,text,sz=13,color='#505c50'){
 g.font='600 '+sz+'px Arial';g.textBaseline='middle';g.textAlign='center';g.lineJoin='round'
 g.lineWidth=3.7;g.strokeStyle='#fffef2eb';g.strokeText(text,x,y)
 g.fillStyle=color;g.fillText(text,x,y)
}
function pin(x,y,c,letter,name,side){
 g.save();g.shadowColor='#18342545';g.shadowBlur=5;g.shadowOffsetY=2
 if(name){let width=g.measureText(name).width
 g.font='bold 14px Arial';width=g.measureText(name).width+22
 let start=side>0?x+15:x-15-width
 if(start<0||start+width>W)start=x-width/2
 let top=start===x-width/2?y-77:y-40
 g.fillStyle='white';g.beginPath();g.roundRect(start,top,width,31,9);g.fill();g.shadowBlur=0;g.shadowOffsetY=0
 g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.fillText(name,start+width/2,top+16)}
 g.fillStyle=c;g.strokeStyle='white';g.lineWidth=2.8;g.beginPath();g.moveTo(x,y+2);g.bezierCurveTo(x-5,y-6,x-18,y-14,x-18,y-26);g.arc(x,y-26,18,pi,2*pi);g.bezierCurveTo(x+18,y-14,x+5,y-6,x,y+2);g.closePath();g.stroke();g.fill()
 g.shadowBlur=0;g.shadowOffsetY=0;g.fillStyle='white';g.font='bold 16px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(letter,x,y-25);g.restore()
}
function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight
 let ratio=Math.min(2,devicePixelRatio||1)
 canvas.width=base.width=Math.round(W*ratio);canvas.height=base.height=Math.round(H*ratio)
 setup()
}
function setup(){
 let mobile=W<=800,ph=document.querySelector('aside').offsetHeight
 document.documentElement.style.setProperty('--ph',ph+'px')
 let L=mobile?0:document.querySelector('aside').getBoundingClientRect().right,R=mobile?20:44,V=H-(mobile?ph+94:105)
 let scale=Math.max(.47,Math.min((W-L-R)/(mode==='sit'?474:468),V/304))*zoom
 let angle=tilted?-19*pi/180:0,a=Math.cos(angle)*scale,c=-Math.sin(angle)*scale,b=-c*(tilted?.78:1),d=a*(tilted?.78:1)
 let mid=mode==='sit'?[224,193]:[(C.nodes[from][0]+C.nodes[to][0])/2,(C.nodes[from][1]+C.nodes[to][1])/2]
 transform={ratio:Math.min(2,devicePixelRatio||1),a,b,c,d,e:(W+L-R)/2+pan[0]-a*mid[0]-c*mid[1],f:V/2+22+pan[1]-b*mid[0]-d*mid[1],l:tilted?scale*.66:0,scale}
 g=base.getContext('2d');world();g.lineCap=g.lineJoin='round';ground();g=ctx;draw()
}
function draw(extra=0){
 let m=minute+extra/60,s=C.sun(date,m),field=C.shadows(s)
 g.resetTransform();g.drawImage(base,0,0)
 if(showShade&&s.alt>0){
 world();g.beginPath()
 for(let p of field.polys){p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()}
 for(let [x,y,r] of field.circles){g.moveTo(x+r,y);g.arc(x,y,r,0,pi*2)}
 g.fillStyle='#34435948';g.fill()
 }
 screen();g.lineJoin=g.lineCap='round'
 let objects=[...C.blocks,...C.trees].sort((t,u)=>project(t.x+(t.w||0)/2,t.y+(t.d||0)/2)[1]-project(u.x+(u.w||0)/2,u.y+(u.d||0)/2)[1])
 objects.forEach((t,i)=>{if(t.w)building(t);else tree(t,i)})
 if(s.alt<6&&showShade)box(0,0,W,H,'rgba(57,64,104,'+Math.min(.46,(6-s.alt)/19)+')')
 targets=[]
 let badges=[]
 if(mode==='walk'){
 for(let id of [from,to]){let [x,y]=project(...C.nodes[id]);badges.push([x,y-24])}
 }else for(let p of seats)badges.push(project(p.x,p.y))
 const labs=[[128,112,'Computer Centre',21],[119,33,'CSE Department',12],[211,32,'Central Library',13],[31,37,'PEC Market',11],[398,33,'Academic Block',15],[301,112,'Electrical Dept.',24],[398,271,'Admin Block',35],[302,273,'Auditorium',34],[125,275,'Workshops',32],[70,346,'Football Ground',41],[200,346,'Cricket Ground',42],[449,310,'Main Gate',45],[491,190,'Mechanical Dept.'],[220,184,'Civil Dept.'],[310,181,'Applied Science'],[385,354,'Guest House'],[40,113,'Student Centre'],[576,108,'Hostels']]
 for(let [x,y,name,id] of labs){
 if(mode==='walk'&&(id===from||id===to))continue
 let [u,v]=project(x,y,7)
 if(badges.some(([a,b])=>Math.abs(u-a)<(W<801?98:111)&&Math.abs(v-b)<40))continue
 badges.push([u,v]);label(u,v,name,W<801?11:13)
 }
 if(mode==='walk'){
 let route=plan[choice],alt=plan[choice==='best'?'shortest':'best']
 let points=r=>r.path.map(k=>project(...C.nodes[k]))
 let p=points(route),q=points(alt)
 poly(q,null,'#fff',8);g.setLineDash([5,7]);poly(q,null,'#657878',4.5);g.setLineDash([])
 let col=choice==='best'?orange:'#335d68'
 poly(p,null,'#30351d33',12);poly(p,null,'white',10);poly(p,null,col,6.5)
 let mark=p[0]
 for(let i=1,dist=0;i<p.length;i++){
 let [x,y]=p[i-1],[u,v]=p[i],len=Math.hypot(u-x,v-y)
 let steps=Math.floor(len/28)
 for(let j=1;j<=steps;j++)circle(x+(u-x)*j/(steps+1),y+(v-y)*j/(steps+1),1.6,'#fff')
 let next
 let real=Math.hypot(...C.nodes[route.path[i]].map((v,k)=>v-C.nodes[route.path[i-1]][k]))
 next=dist+real
 let f=Math.min(1,(extra*C.speed-dist)/real)
 if(f>0)mark=[x+(u-x)*f,y+(v-y)*f]
 dist=next
 }
 let dir=p[0][0]<p.at(-1)[0]?1:-1
 pin(...p[0],ink,'A',W>800?C.places[from]:'',dir)
 pin(...p.at(-1),col,'B',W>800?C.places[to]:'',-dir)
 if(extra>0){circle(...mark,19,'#19493b40');circle(...mark,10,ink,'white',3)}
 }else{
 for(let [i,p] of seats.entries()){
 let [x,y]=project(p.x,p.y);targets.push([x,y,p])
 if(p.name!==focusSpot){circle(x,y,14,p.minutes>=duration?orange:'#63766a','white',2);label(x,y,''+(i+1),13,ink)}
 }
 let i=seats.findIndex(p=>p.name===focusSpot)
 if(i>=0){let p=seats[i];pin(...project(p.x,p.y),p.minutes>=duration?orange:ink,''+(i+1),p.name,1)}
 }
}
