// Two original, angular illustrations. The exact silhouette used by the forecast
// is extracted from the rendered, transparent foreground, including individual trees.
(function(root){
'use strict'
const width=1500,height=900,scale=1.5
const sheet=()=>{
 const c=document.createElement('canvas')
 c.width=width;c.height=height;return c
}
const art={}
function make(id) {
 const front=sheet(),g=front.getContext('2d',{willReadFrequently:true})
 g.scale(scale,scale)
 let seed=18391+71*id
 function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
 function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function poly(p,c){
   g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=c;g.fill()
 }
 function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 function mix(top,bottom,y1,y2){
   const f=g.createLinearGradient(0,y1,0,y2);f.addColorStop(0,top);f.addColorStop(1,bottom);return f
 }
 function pine(x,b,h,c,lean=0){
   let w=h*(.10+rand()*.065)
   poly([[x-h*.008,b],[x+lean,b-h],[x+h*.01,b]],c)
   for(let k=0;k<34;k++){
     const f=(k+1)/38, y=b-h+f*h*.87,cx=x+lean*(1-f)
     const size=w*(.04+f*.87)*(.8+rand()*.65)
     for(let dir of [-1,1]){
       let len=size*(.65+.5*rand()),dy=h*(.02+rand()*.056)
       let p=[[cx,y-h*.04],[cx+dir*len*.75,y+dy*.82],[cx+dir*len,y+dy*.74]]
       for(let j=10;j>=0;j--)p.push([cx+dir*len*j/10,y+dy*j/12+h*(.01+rand()*.028)])
       poly(p,c)
     }
   }
 }
 function broad(x,y,r,col,light){
   box(x-r*.045,y,r*.09,165,col)
   for(let j=0;j<36;j++){
     let t=rand()*Math.PI*2,l=Math.sqrt(rand())*r*.9
     let u=x+l*Math.cos(t),v=y+l*Math.sin(t)*.82,q=(.12+rand()*.26)*r
     dot(u,v,q,col)
     for(let k=0;k<22;k++){
       let a=rand()*6.283;dot(u+Math.cos(a)*q,v+Math.sin(a)*q,r*(.012+rand()*.08),k%4===0&&v<y?light:col)
     }
   }
 }
 function building(x,y,w,h,side,rows,cols){
   const s=side>0?1:-1
   let left=s===1?x:x+w,near=left-side
   poly([[left,y],[near,y+21],[near,y+h+21],[left,y+h]],'#773f36')
   box(x,y,w,h,mix('#e29a61','#a4523c',y,y+h))
   for(let j=y+1;j<y+h;j+=4)box(x,j,w,.65,'#713d301e')
   for(let k=0;k<rows;k++){
     let y0=y+14+k*(h-12)/rows,step=w/cols
     for(let j=0;j<cols;j++){
       let xx=x+j*step+4,ww=step-9,hh=(h-14)/rows-14
       box(xx,y0,ww,hh,'#7b4133');box(xx+1.5,y0+3,ww-2,hh-3,'#27393b')
       box(xx+3,y0+6,ww-5,hh-7,'#415354')
       box(xx+ww/2,y0+4,1.7,hh-5,'#222e33')
       box(xx+1,y0+hh*.5,ww-2,1.6,'#243236')
       if(rand()<.27)box(xx+3,y0+6,ww/2-4,hh*.5-7,'#edb563')
       box(xx-2,y0+hh,ww+4,2,'#ffd49a')
     }
     box(x,y0-8,w,3,'#f0b67b')
     for(let j=1;j<4;j++)poly([[left-side*(j-.3)/4,y0+5*j],[left-side*j/4,y0+5*j+2],[left-side*j/4,y0+5*j+19],[left-side*(j-.3)/4,y0+5*j+17]],'#403233')
   }
   box(x-5,y-5,w+10,7,'#ffe1a5');box(x-5,y+2,w+10,3,'#8e4b34')
   poly([[left-5*s,y-5],[near-4*s,y+16],[near-4*s,y+22],[left-5*s,y+2]],'#af7455')
 }
 // Outer foothills and successive ridges
 for(let i=0;i<4;i++){
   let p=[[0,610]],noise=0
   for(let x=0;x<=1002;x+=2){
     noise=noise*.9+(rand()-.5)*5
     let y=349+36*i+27*Math.sin(x/103+i*1.6)+18*Math.sin(x/45+3*i)+6*Math.sin(x/14+i)+noise
     p.push([x,y])
   }
   p.push([1002,610]);poly(p,['#c9c6a7','#91a99a','#607f76','#315e57'][i])
 }
 for(let x=0;x<1000;x+=4+rand()*10)pine(x,490+rand()*29,26+rand()*61,'#3b6356')
 if(!id){
   building(-52,269,253,208,-41,4,8)
   building(110,311,147,144,-34,3,5)
   // Tower
   box(46,206,64,63,'#c97955');box(50,182,7,27,'#e7ae70');box(98,182,7,27,'#cc895b')
   box(42,177,72,8,'#ffce8e');box(39,175,78,3,'#a8583b')
   box(44,202,68,6,'#efb478')
   for(let j=0;j<4;j++)box(53+14*j,214,7,42,'#633d39')
   building(755,279,279,195,39,4,9)
   building(844,208,203,152,50,3,6)
   for(let i=0;i<8;i++)box(852+19*i,189,4,18,'#8b5144')
   box(846,187,168,4,'#a76648')
   pine(688,469,289,'#32594b',-6);pine(647,462,165,'#507862',-4)
   broad(251,373,64,'#9a692e','#efaf43')
   pine(312,477,151,'#3b6554',3)
 }else{
   building(-14,201,301,232,-45,5,11);building(235,268,154,184,-40,4,5)
   pine(389,493,255,'#274b44',-10);pine(445,485,231,'#30574b',-6)
   building(875,334,195,146,32,3,6)
   pine(920,480,266,'#345447',-8);broad(840,403,54,'#92622c','#ffc359')
 }
 for(let x=0;x<1000;x+=26+rand()*28)broad(x,468+rand()*18,23+rand()*23,'#33594a','#688049')
 box(0,465,1000,150,mix('#c6be6d','#717438',465,600))
 for(let i=0;i<1800;i++)box(rand()*1000,468+rand()*132,rand()*5,.85,'#ffe69444')
 poly([[388,465],[409,465],[879,600],[639,600]],'#f6c286')
 poly([[413,468],[1000,561],[1000,595],[492,490]],'#42534683')
 poly([[282,474],[152,600],[98,600],[258,470]],'#40533e80')
 for(let i=0;i<7;i++) {
   const x=340-i*23,y=469+i*i*2
   box(x,y,2+i*.6,27+i*8,'#243e36');dot(x+1,y,3+i, '#fff1ae')
 }
 function bench(x,y,k){
   g.save();g.translate(x,y);g.scale(k,k)
   for(let u of [2,64]){box(u,0,4,31,'#233d36');box(u+5,19,4,12,'#233d36')}
   for(let z of [0,6,12,18]){box(0,z,72,4,'#673c29');box(0,z,72,1,'#e7aa5f')}
   poly([[0,18],[8,15],[79,15],[72,18]],'#ac6538');g.restore()
 }
 bench(351,478,.69);bench(618,504,.93)
 for(let i=0;i<3;i++){
   const x=471+i*51,y=483+i*10
   const c=['#343e40','#ad4831','#29393a'][i]
   dot(x,y-22,3.6,'#2f3131')
   poly([[x-3,y-18],[x+3,y-18],[x+6,y-6],[x-5,y-6]],c)
   poly([[x-4,y-7],[x+4,y-7],[x+5,y],[x+2,y],[x,y-6],[x-3,y],[x-5,y]],'#213332')
 }
 // Framing foliage, dark silhouettes and foreground leaves
 broad(110,474,85,'#264b3e','#597239')
 broad(943,416,95,'#a35829','#efa849')
 pine(784,556,286,'#214837',3)
 pine(727,522,203,'#234c40',3)
 pine(133,581,253,'#1a4136',-14);pine(68,576,302,'#1f483d',-5)
 for(let j=0;j<2;j++)for(let i=0;i<10;i++){
   const x=j?1000-i*31:i*32
   broad(x,513+i*12+rand()*14,56+rand()*23,i%2?'#193d34':'#102e2a','#33513a')
 }
 for(let i=0;i<135;i++){
   let x=rand()*1000
   if(x>298&&x<710)continue
   let y=600-rand()*54
   for(let j=0;j<7;j++)poly([[x,y+12],[x-18+rand()*36,y-10-rand()*25],[x+2,y+14]],i%3?'#112e28':'#355641')
 }
 const data=g.getImageData(0,0,width,height).data,profile=[]
 for(let x=0;x<width;x++){
   let y=0
   while(y<height && data[(y*width+x)*4+3]<135)y++
   profile.push(y/height)
 }
 // Static, subtle paper grain gives the scene a screen-printed texture.
 const noise=sheet(),ng=noise.getContext('2d'),pix=ng.createImageData(width,height)
 for(let i=0;i<pix.data.length;i+=4){
   const v=rand()<.5?0:255
   pix.data[i]=pix.data[i+1]=pix.data[i+2]=v;pix.data[i+3]=rand()*13
 }
 ng.putImageData(pix,0,0)
 art[id]={front,noise}
 return {name:id?'East lawn':'Library steps',kind:'panorama',bearing:180,horizon:.87,fov:156,vertical:64,profile,art:id}
}
function draw(g,v,s,pos) {
 const {front,noise}=art[v.art]
 const warm=Math.min(1,Math.max(0,(30-s.alt)/23))
 const night=Math.min(.85,Math.max(0,(6-s.alt)/14))
 const sky=g.createLinearGradient(0,0,0,490)
 sky.addColorStop(0,'#83b6c4');sky.addColorStop(.49,'#ffe2a4');sky.addColorStop(1,'#ff9f54')
 g.fillStyle=sky;g.fillRect(0,0,1000,600)
 g.fillStyle='rgba(242,115,65,'+warm*.44+')';g.fillRect(0,0,1000,600)
 const x=pos[0]*1000,y=pos[1]*600
 const glow=g.createRadialGradient(x,y,0,x,y,352)
 glow.addColorStop(0,'#fffbc9');glow.addColorStop(.26,'#ffec9588');glow.addColorStop(1,'#ffd46600')
 g.fillStyle=glow;g.fillRect(0,0,1000,600)
 for(let [u,t,l] of [[76,105,135],[150,123,84],[725,116,185],[651,139,92],[258,174,83],[390,296,94]]){
   g.fillStyle='#fffae25e'
   g.beginPath();g.moveTo(u,t);g.quadraticCurveTo(u+l*.19,t-7,u+l*.3,t-5)
   g.bezierCurveTo(u+l*.42,t-23,u+l*.54,t-19,u+l*.6,t-8)
   g.quadraticCurveTo(u+l*.82,t-13,u+l,t);g.closePath();g.fill()
 }
 for(let [u,t,k] of [[338,119,1],[364,109,.72],[377,122,.56],[584,273,.66],[609,261,.49]]){
   g.strokeStyle='#374b44';g.lineWidth=1.4;g.beginPath();g.moveTo(u-8*k,t-3*k)
   g.quadraticCurveTo(u-4*k,t-3*k,u,t+2*k);g.quadraticCurveTo(u+4*k,t-5*k,u+9*k,t-5*k);g.stroke()
 }
 g.drawImage(front,0,0,1000,600)
 g.fillStyle='rgba(38,37,52,'+warm*.24+')';g.fillRect(0,0,1000,600)
 g.fillStyle='rgba(11,24,53,'+night+')';g.fillRect(0,0,1000,600)
 g.drawImage(noise,0,0,1000,600)
}
root.Courtyard={make,draw}
})(globalThis)
