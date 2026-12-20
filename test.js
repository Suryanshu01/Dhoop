const test=require('node:test'),assert=require('node:assert/strict')
const m=require('./dist/model'),{handler}=require('./handler')
const day='2026-12-18'
test('winter solar direction, length, sunset and leap day',()=>{
 let s=m.sun(day,720)
 assert(s.alt>35&&s.alt<37&&s.az>173&&s.az<176)
 assert(Math.abs(Math.hypot(s.dx,s.dy)-1.39)<.01)
 assert(m.sun(day,540).dx<0&&m.sun(day,900).dx>0)
 assert(m.sun('2028-02-29',720).alt>45)
 assert.equal(m.shadows(m.sun(day,1080)).lit(60,60),false)
})
test('walkways do not run through building interiors',()=>{
 for(let [x,y,i,j] of m.roads)for(let k=0;k<=100;k++){
 let u=x+(i-x)*k/100,v=y+(j-y)*k/100
 assert(!m.blocks.some(b=>u>b.x&&u<b.x+b.w&&v>b.y&&v<b.y+b.d))}
})
test('unique paths respect the detour cap and sunlight objective for every pair',()=>{
 let ids=Object.keys(m.places).map(Number)
 for(let a of ids)for(let b of ids)if(a!==b){
 let {best,shortest,count}=m.routes(a,b,day,720)
 assert(count>=1&&best.pct>=shortest.pct&&best.pct<=100)
 assert(best.length<=1.4*shortest.length+.001&&best.length>=shortest.length)
 for(let r of [best,shortest]){
 assert.equal(r.path[0],a);assert.equal(r.path.at(-1),b)
 assert.equal(new Set(r.path).size,r.path.length)
 }} })
test('walk exposure changes with time and falls to zero at night',()=>{
 let r=m.routes(21,34,day,720)
 assert(r.best.pct>r.shortest.pct&&r.best.length>r.shortest.length)
 assert.notEqual(r.best.pct,m.routes(21,34,day,900).best.pct)
 assert.equal(m.routes(21,34,day,1080).best.pct,0)
})
test('ray test for seats agrees with rendered ground polygons',()=>{
 for(let t of [420,480,660,720,871,960,1020,1080]){
 let f=m.shadows(m.sun(day,t))
 for(let p of m.spots(day,t)){
 assert.equal(p.minutes>0,f.lit(p.x,p.y))
 if(p.minutes){
 assert(!m.shadows(m.sun(day,t+p.minutes)).lit(p.x,p.y))
 assert(m.shadows(m.sun(day,t+p.minutes-1)).lit(p.x,p.y))}
 if(p.next)assert(m.shadows(m.sun(day,p.next)).lit(p.x,p.y))
 }}
})
test('Lambda pages, assets and plan response',async()=>{
 assert((await handler({rawPath:'/'})).body.includes('dhoop-lambda'))
 for(let file of ['/styles.css','/model.js','/map.js','/app.js'])assert.equal((await handler({rawPath:file})).statusCode,200)
 const api=q=>handler({rawPath:'/api/plan',queryStringParameters:q},{awsRequestId:'demo'})
 let q={date:day,minute:'720',mode:'walk',a:'21',b:'34'}
 assert.deepEqual(JSON.parse((await api(q)).body).result,m.routes(21,34,day,720))
 assert.equal(JSON.parse((await api({...q,mode:'sit'})).body).result.length,6)
 for(let bad of [{a:34},{date:'2026-02-29'},{a:55},{minute:2000},{mode:'unknown'}])assert.equal((await api({...q,...bad})).statusCode,400)
 assert.equal((await handler({rawPath:'/handler.js'})).statusCode,404)
})
const lens=require('./dist/lens-engine.js')
const view={kind:'photo',bearing:180,aspect:1.5,fov:90,horizon:.82,profile:Array(150).fill(.6)}
const req={date:day,lat:30.76658,lon:76.78553,views:[view]}
test('infer bearing and tilt from a single sun observation, across image positions',()=>{
 let n=0
 for (const bearing of [133,179,201,247])for (const horizon of [.51,.75,.86,1.03])for (let t=480;t<=960;t+=30){
   const s=m.sun(day,t)
   const [x,y]=lens.project(s,{...view,bearing,horizon})
   if(x<0||x>1||y<0||y>1)continue
   const solved=lens.calibrate(s,x,y,view.aspect,view.fov)
   assert.ok(Math.abs(solved.bearing-bearing)<1e-6)
   assert.ok(Math.abs(solved.horizon-horizon)<1e-6)
   n++
 }
 assert.ok(n>60)
 assert.equal(lens.calibrate({alt:-15,az:45},.5,.5,1.5,75),null)
})
test('clear, blocked, off-frame and nighttime are kept separate',()=>{
 assert.equal(lens.visible({az:180,alt:34},view),1)
 assert.equal(lens.visible({az:180,alt:4},view),0)
 assert.equal(lens.visible({az:28,alt:15},view),-1)
 assert.equal(lens.visible({az:180,alt:83},view),-1)
 assert.equal(lens.visible({az:100,alt:-2},view),-2)
 assert.equal(lens.visible({az:3,alt:30},{...view,bearing:355}),1)
})
test('extract a stepped silhouette in blue, grey and warm sky with an isolated object',()=>{
 for(let sky of [[77,166,223],[221,220,225],[255,214,148]]){
  let w=100,h=90,pixels=new Uint8Array(4*w*h)
  for(let x=0;x<w;x++)for(let y=0;y<h;y++){
    let bright=y<(x<50?31:64)&&!(x>20&&x<32&&y>10&&y<20)
    pixels.set([...(bright?sky:[49,60,55]),255],(y*w+x)*4)
  }
  let {profile}=lens.skyline(pixels,w,h)
  assert.equal(profile[26],31/90)
  assert.equal(profile[89],64/90)
  lens.stroke(profile,[.9,.4],[.3,.4])
  assert.equal(profile[58],.4)
 }
})
test('walking time and returning sunlight are deducted from a seat change',()=>{
 const a=[{start:582,end:840,state:1},{start:840,end:855,state:0},{start:855,end:885,state:1},{start:885,end:980,state:0}]
 const b=[{start:720,end:917,state:1}]
 assert.deepEqual(lens.relay([a,b],0,720,3),{i:1,leave:840,arrive:843,end:917,bonus:44})
 assert.equal(lens.relay([a,b],0,720,40),null)
 assert.equal(lens.relay([a,b],0,842,3),null)
 a[1].state=-1
 assert.equal(lens.relay([a,b],0,720,3),null)
})
test('season covers Nov–Mar including a leap winter, aligned to daily forecast',()=>{
 const season=lens.winter('2028-01-03',req.lat,req.lon,view)
 assert.equal(season.length,152)
 assert.equal(season.at(-1).on,'2028-03-31')
 const d=season.find(d=>d.on==='2028-02-29')
 let w=lens.plan({...req,date:d.on})[0]
 for(let i=0;i<180;i++)assert.equal(d.code[i],'n?bs'[lens.at(w,302+i*5).state+2])
})
test('both AWS endpoints, bad input, asset allowlist and encoded requests',async()=>{
 const post=(name,payload)=>handler({httpMethod:'POST',path:'/api/'+name,body:Buffer.from(JSON.stringify(payload)).toString('base64'),isBase64Encoded:true})
 assert.deepEqual(JSON.parse((await post('lens',req)).body).result,lens.plan(req))
 assert.equal(JSON.parse((await post('winter',req)).body).result.length,151)
 for(let bad of [null,{}, {...req,lat:-88},{...req,date:'2026-09-31'},{...req,views:[]},{...req,views:[{...view,profile:[.2]}]},{...req,views:[{...view,bearing:381}]}]){
   assert.equal((await post('lens',bad)).statusCode,400)
 }
 for(let asset of ['/index.html','/campus.html','/lens.css','/lens-engine.js','/courtyard.js','/lens.js']){
   const r=await handler({rawPath:asset})
   assert.equal(r.statusCode,200)
   if(asset.endsWith('.html'))assert.match(r.body,/dhoop-lambda/)
 }
})
test('JPEG metadata only supplies time and lens hints, rejects broken markers',()=>{
 const read=require('./dist/photo-meta.js')
 const a=Buffer.alloc(100)
 a.writeUInt16BE(0xffd8);a.writeUInt16BE(0xffe1,2);a.writeUInt16BE(96,4);a.write('Exif',6)
 const t=a.subarray(12)
 t.write('II');t.writeUInt16LE(42,2);t.writeUInt32LE(8,4);t.writeUInt16LE(1,8)
 function entry(p,type,format,count,value){
   t.writeUInt16LE(type,p);t.writeUInt16LE(format,p+2);t.writeUInt32LE(count,p+4);t.writeUInt32LE(value,p+8)
 }
 entry(10,0x8769,4,1,26);t.writeUInt16LE(2,26)
 entry(28,0x9003,2,20,60);entry(40,0xa405,3,1,26)
 t.write('2026:12:18 14:23:09',60)
 const bytes=a.buffer.slice(a.byteOffset,a.byteOffset+a.length)
 assert.deepEqual(read(bytes,1.5),{date:'2026-12-18',time:'14:23',fov:69})
 assert.deepEqual(read(bytes.slice(0,40),1.5),{})
 assert.deepEqual(read(new ArrayBuffer(0),1.5),{})
})
