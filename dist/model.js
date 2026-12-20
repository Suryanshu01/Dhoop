// Local east and south coordinates in metres. A schematic, editable PEC study area.
// The college plan informs the neighbourhoods. All geometry is illustrative.
(function(root){
const X=[0,85,172,263,355,448,540],Y=[0,75,150,225,300,390]
const nodes={},adj={},roads=[],blocks=[],trees=[]
const places={21:'Computer Centre',34:'Auditorium',35:'Admin Block',13:'Central Library',12:'CSE Department',11:'PEC Market',42:'Cricket Ground',45:'Main Gate',24:'Electrical Dept.',32:'Workshops',41:'Football Ground',15:'Academic Block'}
const stops=[['Library lawn',205,68],['Workshop garden',159,210],['Auditorium steps',342,228],['Cricket boundary',201,320],['Market square',64,65],['East courtyard',386,142]]
function link(a,b,width=5){
 let [x,y]=nodes[a],[i,j]=nodes[b],d=Math.hypot(x-i,y-j)
 adj[a].push([b,d]);adj[b].push([a,d]);roads.push([x,y,i,j,width])
}
Y.forEach((y,r)=>X.forEach((x,c)=>{let id=r*10+c;nodes[id]=[x,y+(id===31?18:id===32?12:id===33?6:0)];adj[id]=[]
 if(c && !(r===5 && c<4))link(id,id-1,r===4?11:r===2?8:5)
 if(r && !(r===5 && (c===1||c===2)))link(id,id-10,c===5?10:5)
}))

function rect(x,y,w,d,h=12){blocks.push({x,y,w,d,h})}
;[[-85,14,52,41],[-75,85,54,18],[-66,103,42,27],[-62,174,46,37],[-80,243,60,38],
[10,10,58,17,8],[10,27,16,22,8],[43,35,26,13,7],
[98,9,17,46,14],[115,9,43,16,14],[115,39,26,16,14],
[186,10,54,26,14],[220,36,24,25,11],[280,12,61,19],[280,31,19,23],
[367,8,65,17,14],[367,25,18,31,14],[413,25,19,31,14],
[464,18,56,34,15],[12,91,46,15,10],[12,106,17,31,10],[43,120,24,17,10],
[96,94,55,18,16],[128,112,23,22,16],
[191,93,59,20,11],[191,113,16,18,11],[276,87,19,48,13],[295,87,48,18,13],[295,119,38,16,13],
[374,89,55,28,14],[408,117,21,17,14],[462,87,18,47],[480,87,47,17],
[10,161,58,16,14],[10,177,18,30,14],[50,177,18,30,14],
[97,157,62,23,16],[97,180,22,31,16],[130,192,18,19,9],
[185,157,64,20,19],[185,177,18,28,19],[231,177,18,28,19],
[275,157,67,17,16],[275,174,18,33,16],[324,174,18,33,16],
[372,161,59,17,13],[372,178,21,29,13],[464,168,56,32,12],
[13,239,52,19,9],[13,268,52,17,9],[102,253,52,28,10],
[188,256,55,22,10],[282,251,42,32,13],[367,247,63,18,12],[389,265,18,18,12],
[475,241,42,43,11],[365,334,42,17,10],[366,351,25,24,10],[465,326,56,25],
[477,361,34,16],[-72,328,52,19],[-72,359,52,19]].forEach(b=>rect(...b))
for(let x=-130;x<700;x+=90){rect(x,-65,53,22,13);rect(x+15,-43,22,14,13);rect(x,419,60,27,11)}
for(let y=0;y<390;y+=77)rect(570,y,42,52,15)
let seed=121
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function tree(x,y,r){trees.push({x,y,r,h:r*2.35})}
for(let [x,y,u,v,w] of roads){
 let d=Math.hypot(u-x,v-y),off=w/2+5
 for(let i=11;i<d-6;i+=10+rand()*10){
  let k=rand()<.5?-1:1,a=x+(u-x)*i/d+(v-y)*k*off/d,b=y+(v-y)*i/d+(u-x)*k*off/d
  if(!blocks.some(t=>a>t.x-3&&a<t.x+t.w+3&&b>t.y-3&&b<t.y+t.d+3)&&!stops.some(s=>Math.hypot(a-s[1],b-s[2])<7))tree(a,b,3+rand()*3.8)
 }
}
for(let i=0;i<320;i++){
 let x=rand()*940-200,y=rand()*770-200
 if((x<-100||x>625||y<-82||y>459||y>315&&y<324&&x>279&&x<331))tree(x,y,4+rand()*4)
}
const rad=Math.PI/180
// NOAA fractional-year approximation, local Indian Standard Time.
function sun(date,min,latitude=30.76658,longitude=76.78553){
 let lat=latitude*rad,lon=longitude
 let t=Date.parse(date),y=new Date(t).getUTCFullYear(),start=Date.UTC(y,0,1)
 let g=2*Math.PI*(t-start+(min-720)*60000)/(Date.UTC(y+1,0,1)-start)
 let c=Math.cos,s=Math.sin
 let eq=229.18*(.000075+.001868*c(g)-.032077*s(g)-.014615*c(2*g)-.040849*s(2*g))
 let dec=.006918-.399912*c(g)+.070257*s(g)-.006758*c(2*g)+.000907*s(2*g)-.002697*c(3*g)+.00148*s(3*g)
 let ha=((min+eq+4*lon-330)/4-180)*rad
 let z=s(lat)*s(dec)+c(lat)*c(dec)*c(ha),east=-c(dec)*s(ha),south=s(lat)*c(dec)*c(ha)-c(lat)*s(dec)
 return {dx:-east/Math.max(.001,z),dy:-south/Math.max(.001,z),alt:Math.asin(z)/rad,az:(Math.atan2(east,-south)/rad+360)%360}
}
// Ground shadows as convex hulls of displaced roof corners, and circular tree crowns.
function hull(p){
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 function half(list){let out=[]
 for(let a of list){while(out.length>=2){let [x,y]=out.at(-2),[u,v]=out.at(-1)
 if((u-x)*(a[1]-y)-(v-y)*(a[0]-x)>0)break
 out.pop()}out.push(a)}out.pop();return out}
 return half(p).concat(half(p.reverse()))
}
function shadows(s){
 let polys=[],circles=[],grid=new Map()
 function add(key,x,y,u,v){for(let a=Math.max(-2,Math.floor(x/25));a<=Math.min(24,Math.floor(u/25));a++)
 for(let b=Math.max(-2,Math.floor(y/25));b<=Math.min(18,Math.floor(v/25));b++){let k=a*100+b;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(key)}}
 if(s.alt>0){
 for(let {x,y,w,d,h} of blocks){
 let p=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]],a=s.dx*h,b=s.dy*h
 let poly=hull(p.concat(p.map(([i,j])=>[i+a,j+b])))
 add(polys.push(poly)-1,x+Math.min(a,0),y+Math.min(b,0),x+w+Math.max(a,0),y+d+Math.max(b,0))}
 for(let t of trees){let x=t.x+s.dx*t.h,y=t.y+s.dy*t.h,r=t.r;add(-circles.push([x,y,r]),x-r,y-r,x+r,y+r)}
 }
 function lit(x,y){
 if(s.alt<=0)return false
 let bucket=grid.get(Math.floor(x/25)*100+Math.floor(y/25))
 if(!bucket)return true
 outer:for(let id of bucket){
 if(id<0){let [a,b,r]=circles[-id-1];if((x-a)**2+(y-b)**2<=r*r)return false;continue}
 let p=polys[id]
 for(let i=0;i<p.length;i++){let [a,b]=p[i],[c,d]=p[(i+1)%p.length];if((c-a)*(y-b)<(d-b)*(x-a))continue outer}
 return false}return true}
 return {lit,polys,circles}
}
const speed=1.25
function routes(a,b,date,min){
 let dist={[b]:0},queue=[b]
 while(queue.length){let u=queue.shift();for(let [v,d] of adj[u])if(!(v in dist)||dist[v]>dist[u]+d){dist[v]=dist[u]+d;queue.push(v)}}
 let limit=dist[a]*1.4,paths=[],cache={},edgeCache={}
 function walk(path,length,light){
 let u=path.at(-1)
 if(u===b){paths.push({path,length,light,pct:Math.round(100*light/length),seconds:Math.round(length/speed)});return}
 for(let [v,d] of adj[u]){
 if(length+d+dist[v]>limit+.001||path.includes(v))continue
 let key=u+'-'+v+'-'+length
 if(!(key in edgeCache)){
 let [x,y]=nodes[u],[i,j]=nodes[v],n=Math.ceil(d/2),score=0
 for(let m=0;m<n;m++){let f=(m+.5)/n,t=Math.floor(min+(length+d*f)/(60*speed))
 let field=cache[t]??=shadows(sun(date,t))
 if(field.lit(x+(i-x)*f,y+(j-y)*f))score+=d/n}
 edgeCache[key]=score}
 walk([...path,v],length+d,light+edgeCache[key])}}
 walk([a],0,0)
 let shortest=paths.sort((x,y)=>x.length-y.length||y.light-x.light)[0]
 let best=paths.sort((x,y)=>y.light/y.length-x.light/x.length||x.length-y.length)[0]
 return {best,shortest,count:paths.length}
}
function spots(date,min){
 let result=stops.map(([name,x,y])=>({name,x,y,minutes:0,next:null}))
 for(let t=min;t<=1200;t++){
 let s=sun(date,t);if(s.alt<=0&&t>720)break
 let active=result.filter(p=>p.minutes===t-min||(!p.minutes&&!p.next))
 if(!active.length)break
 // Evaluate just six points with a reverse ray, equivalent to ground projection.
 for(let p of active){
 let lit=s.alt>0&&!blocks.some(({x,y,w,d,h})=>{
 let ax=(p.x-x)/ (s.dx||1e-10),bx=(p.x-x-w)/(s.dx||1e-10),ay=(p.y-y)/(s.dy||1e-10),by=(p.y-y-d)/(s.dy||1e-10)
 return Math.max(0,Math.min(ax,bx),Math.min(ay,by))<=Math.min(h,Math.max(ax,bx),Math.max(ay,by))
 })&&!trees.some(({x,y,r,h})=>(x+s.dx*h-p.x)**2+(y+s.dy*h-p.y)**2<=r*r)
 if(lit){if(p.minutes===t-min)p.minutes++;else p.next=t}
 }}
 return result.sort((a,b)=>b.minutes-a.minutes||(a.next||2000)-(b.next||2000))
}
const api={nodes,roads,blocks,trees,places,stops,sun,shadows,routes,spots,speed}
if(typeof module!=='undefined')module.exports=api;else root.Dhoop=api
})(globalThis)
