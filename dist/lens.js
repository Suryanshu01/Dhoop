'use strict'
const $ = id => document.getElementById(id)
const icons={
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
 calendar:'M4 5h16v16H4zM8 3v5m8-5v5M4 11h16',pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01',
 trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',chev:'M6 9l6 6 6-6',
 tune:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 map:'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15m6-12v15',
 scan:'M3 9V6q0-3 3-3h3m6 0h3q3 0 3 3v3m0 6v3q0 3-3 3h-3m-6 0H6q-3 0-3-3v-3M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 outline:'M2 20V8h5v5h4V4h5v11h6v5z',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',play:'M7 4v16l13-8z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
 nodes:'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
 route:'M5 9a3 3 0 1 1 0-6 3 3 0 0 1 0 6M19 21a3 3 0 1 1 0-6 3 3 0 0 1 0 6M8 6h10a3 3 0 1 1 0 6H6a3 3 0 1 0 0 6h10',
 shade:'M3 20h18M5 20V7l7-4 7 4v13M9 20v-7h6v7'
}
function icon(k){return '<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg></i>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
const time=t=>(Math.floor(t/60)%12||12)+':'+String(t%60).padStart(2,'0')+(t>=720?' PM':' AM')
const duration=t=>t<60?t+' min':Math.floor(t/60)+'h'+(t%60?' '+t%60+'m':'')
const capped=v=>v.kind==='photo'?{...v,profile:v.profile.map(y=>Math.min(y,v.horizon))}:v
const E=Lens,canvas=$('view'),g=canvas.getContext('2d')
const cities={'Chandigarh':[30.76658,76.78553],'Delhi':[28.61,77.21],'Shimla':[31.10,77.17],'Jaipur':[26.91,75.79],'Bengaluru':[12.97,77.59],'Mumbai':[19.08,72.88],'Kolkata':[22.57,88.36]}
const scenes=[Courtyard.make(0),Courtyard.make(1)]
const photos=[]
let views=scenes,chosen=0,day,windows=[],minute=720,move=3,outline=false,playing=null,revision=0
let [lat,lon]=cities.Chandigarh, date='2026-12-18',nameOfCity='Chandigarh'
let computed='',lastBox
const current=()=>views[chosen]
const direct=runs=>runs.filter(r=>r.state===1)
const total=runs=>direct(runs).reduce((a,r)=>a+r.end-r.start,0)
const evidence=(runs,t)=>E.at(runs,t)?.state
function data(view){
 const {kind,profile,bearing,fov,vertical,horizon,aspect}=view
 return {kind,bearing,fov,vertical,horizon,aspect,profile:profile.map(v=>+v.toFixed(6))}
}
function button(text,action) {
 let el=document.createElement('button')
 el.textContent=text;el.onclick=action
 return el
}
function recalc(){
 stop()
 const seq=++revision
 day=E.solarDay(date,lat,lon)
 windows=views.map(v=>E.analyse(day,v))
 $('date').value=date
 $('day').textContent=new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
 $('city').textContent=nameOfCity
 computed='Forecast calculated in this browser.'
 show()
 if(!document.querySelector('meta[name="dhoop-lambda"]'))return
 computed='Calculating with the forecast API…'
 fetch('/api/lens',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({date,lat,lon,views:views.map(data)})})
 .then(r=>{if(!r.ok)throw Error('analysis');return r.json()})
 .then(res=>{
   if(seq!==revision)return
   windows=res.result
   computed='AWS Lambda handler · '+res.requestId+' · '+day.length+' solar samples per seat. No photo pixels sent.'
   $('server').textContent=computed
   show()
 }).catch(()=>{
   if(seq!==revision)return
   computed='API unavailable. Using the in-browser forecast.'
   $('server').textContent=computed
 })
}
function select(i,t=minute){stop();chosen=i;minute=t;show()}
function bands(runs,el){
 el.innerHTML=''
 for(let r of runs){
   let b=document.createElement('div')
   b.className='band '+({'1':'light','0':'shade','-1':'unseen'}[r.state]||'')
   b.style.width=(r.end-r.start)/(E.end-E.begin)*100+'%'
   el.append(b)
 }
}
function show(){
 const v=current(),custom=views===photos
 $('source').textContent=custom?(v.practice?'Practice image':'Calibrated photo'):'Illustrated example'
 $('editbar').hidden=!custom
 $('views').replaceChildren()
 views.forEach((view,i)=>{
   let b=button(view.name,()=>select(i));b.className=i===chosen?'on':''
   b.setAttribute('aria-pressed',i===chosen);$('views').append(b)
 })
 const el=$('views').querySelector('.on');$('views').scrollLeft=Math.max(0,el.offsetLeft+el.offsetWidth-$('views').clientWidth+7)
 $('note').textContent=custom?'Striped intervals are outside the frame. Predictions depend on camera calibration.': 'Illustrated views in '+nameOfCity+' · Add a photo to predict sunlight at your own seat.'
 bands(windows[chosen],$('ribbon'))
 update()
}
function update(){
 $('time').value=minute
 $('time').setAttribute('aria-valuetext',time(minute)+' IST')
 $('clock').textContent=time(minute)
 $('needle').style.left=((minute-E.begin)/(E.end-E.begin)*100)+'%'
 const runs=windows[chosen],now=E.at(runs,minute),future=direct(runs).find(r=>r.start>minute)
 const bright=now.state===1
 const exit=evidence(runs,now.end)
 const unknown=now.state===-1
 let status=bright?'In direct sun':unknown?'Outside view':now.state===-2?'Below horizon':'In shade'
 let title=bright?duration(now.end-minute)+' of sun':future?'Sun at '+time(future.start):unknown?'Beyond the frame':'No more sun in view'
 const why=exit===-1?'The sun leaves this view at ':exit===-2?'The sun sets around ':'Shade reaches this seat at '
 let detail=bright?why+'<b>'+time(now.end)+'</b>.':future?'The next visible stretch lasts <b>'+duration(future.end-future.start)+'</b>.':unknown?'Add a wider view or check the visible hours below.':'There are no later sunny minutes in this view today.'
 $('summary').innerHTML='<div class="status '+(bright?'':'dim')+'">'+icon(bright?'sun':'shade')+status+'</div><h1>'+title+'</h1><p>'+detail+'</p>'
 let relay=E.relay(windows,chosen,minute,move)
 if(views===photos&&now.state===1){
   // Local sensitivity only, not a confidence interval. Check both compass directions.
   const endings=[-3,0,3].map(offset=>{
     const v={...current(),bearing:(current().bearing+offset+360)%360}
     const r=E.at(E.analyse(day,v),minute)
     return r.state===1?r.end:minute
   })
   const lo=Math.min(...endings),hi=Math.max(...endings)
   const msg=document.createElement('small')
   msg.className='rangeHint'
   msg.textContent=lo===hi?'Same end time at bearings 3° either side.':'With ±3° bearing changes, sun ends between '+time(lo)+' and '+time(hi)+'.'
   $('summary').append(msg)
 }
 const panel=$('switcher')
 function tip(heading,body,cta,action){
   panel.innerHTML='<div class="relhead">'+icon('route')+'<span></span></div><p></p>'
   panel.querySelector('span').textContent=heading;panel.querySelector('p').textContent=body
   panel.append(button(cta,action))
 }
 if(relay){
   const {i,leave,arrive,end,bonus}=relay
   tip('Get '+duration(bonus)+' more sun','Leave for '+views[i].name+' at '+time(leave)+'. After a '+move+' min move, you’ll have sun until '+time(end)+'.','Preview the switch',()=>select(i,arrive))
 }else if(!bright&&views.some((_,i)=>evidence(windows[i],minute+move)===1)){
   const i=windows.findIndex(w=>evidence(w,minute+move)===1)
   const r=E.at(windows[i],minute+move)
   tip('Sun at '+views[i].name,'Allow '+move+' min to move. This spot has sun in view until '+time(r.end)+'.','See this seat',()=>select(i,minute+move))
 }else if(views===photos&&views.length===1){
   tip('Keep the sun a little longer','Add a second seat to see whether moving can extend your break.','Add another seat',openScan)
 }else{
   const times=direct(runs),top=times.sort((a,b)=>(b.end-b.start)-(a.end-a.start))[0]
   if(top)tip('Longest sunny stretch',time(top.start)+' to '+time(top.end)+' · '+duration(top.end-top.start)+' of uninterrupted sun in this view.','Preview this window',()=>select(chosen,top.start))
   else tip('Try a different view','No direct sunlight is visible here today. Check the orientation or add another seat.','Add a view',openScan)
 }
 const list=$('windows');list.replaceChildren()
 let spans=direct(runs)
 if(!spans.length)list.innerHTML='<p>No direct sun in the frame for this date.</p>'
 spans.forEach(r=>{
   let b=button('',()=>select(chosen,r.start))
   b.className='window'+(r===now?' active':'')
   b.innerHTML='<span>'+time(r.start)+' – '+time(r.end)+'</span><b>'+duration(r.end-r.start)+'</b>'
   list.append(b)
 })
 draw()
}
function stop(){clearInterval(playing);playing=null;$('play').innerHTML=icon('play')}
$('play').onclick=()=>{
 if(playing){stop();return}
 if(minute>=1139)minute=330
 $('play').innerHTML=icon('pause')
 playing=setInterval(()=>{minute=Math.min(1199,minute+3);update();if(minute===1199)stop()},75)
}
$('time').oninput=()=>{stop();minute=+$('time').value;update()}
for(let i=360;i<=1140;i+=120){
 let t=document.createElement('span');t.style.left=(i-300)/9+'%';t.textContent=time(i).replace(':00','');$('ticks').append(t)
}
$('now').onclick=()=>{
 const now=new Date(Date.now()+330*60000)
 date=now.toISOString().slice(0,10)
 minute=E.clamp(now.getUTCHours()*60+now.getUTCMinutes(),300,1199)
 recalc()
 if(now.getUTCHours()<5||now.getUTCHours()>=20)$('note').textContent='It’s night in India. Showing the nearest edge of the 5 AM – 8 PM timeline.'
}
$('date').value=date
$('date').onchange=()=>{
 if(!$('date').value||!$('date').validity.valid){$('date').value=date;return}
 date=$('date').value;recalc()
}
$('help').onclick=()=>{stop();$('guide').showModal()}
$('location').onclick=()=>{
 stop();$('lat').value=lat;$('lon').value=lon;$('geoMsg').textContent='';$('town').showModal()
}
function locate(name,x,y){
 if(!(x>=6&&x<=38&&y>=68&&y<=98)){$('geoMsg').textContent='Use coordinates within the Indian study area (6–38° N, 68–98° E).';return}
 nameOfCity=name;lat=x;lon=y;$('town').close();recalc()
}
Object.entries(cities).forEach(([city,coords])=>$('cities').append(button(city,()=>locate(city,...coords))))
$('coords').onclick=()=>locate('My location',+$('lat').value,+$('lon').value)
$('gps').onclick=()=>{
 const fail=()=>$('geoMsg').textContent='Location unavailable. Select a city or enter coordinates.'
 if(!navigator.geolocation){fail();return}
 $('geoMsg').textContent='Locating…'
 navigator.geolocation.getCurrentPosition(p=>{
 if(!$('town').open)return
 $('lat').value=p.coords.latitude.toFixed(3);$('lon').value=p.coords.longitude.toFixed(3)
 $('geoMsg').textContent='Check the coordinates and select Apply.'
 },fail,{timeout:10000})
}
$('compare').onclick=()=>{
 stop();$('rows').replaceChildren();$('transfer').value=move
 views.forEach((v,i)=>{
   let b=button('',()=>{$('comparison').close();select(i)})
   b.className=i===chosen?'selected':''
   b.innerHTML='<div class="between"><span></span><b>'+duration(total(windows[i]))+'</b></div><div class="mini"></div><small><span>5 AM</span><span>8 PM</span></small>'
   b.querySelector('span').textContent=v.name
   bands(windows[i],b.querySelector('.mini'));$('rows').append(b)
 })
 $('comparison').showModal()
}
$('apply').onclick=()=>{
 if(!$('transfer').reportValidity()||$('transfer').value==='')return
 move=+$('transfer').value;$('comparison').close();update()
}
$('engine').onclick=()=>{
 stop();let s=day[minute-E.begin],v=current()
 $('stats').innerHTML='Sun elevation <b>'+s.alt.toFixed(1)+'°</b> · Bearing <b>'+s.az.toFixed(1)+'°</b><br>Skyline samples <b>'+v.profile.length+'</b> · Direct sun <b>'+duration(total(windows[chosen]))+'</b>'
 $('server').textContent=computed;$('math').showModal()
}
$('export').onclick=()=>{
 const csv=['seat,date,ist,elevation_deg,azimuth_deg,state']
 windows.forEach((runs,i)=>day.forEach((s,j)=>{
   const t=j+300,key=evidence(runs,t)
   const name=views[i].name.replace(/[^a-zA-Z0-9 _-]/g,'').replace(/^[ -]+/,'')||'Seat '+(i+1)
   csv.push([name,date,time(t),s.alt.toFixed(3),s.az.toFixed(3),({'1':'direct','0':'blocked','-1':'outside','-2':'night'})[key]].join(','))
 }))
 const u=URL.createObjectURL(new Blob([csv.join('\n')],{type:'text/csv'}))
 const a=document.createElement('a');a.href=u;a.download='Dhoop-'+date+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)
}
// Draw one angular path through the skyline. The same projection drives both hit-testing and analysis.
function fit(canvas,context){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio||1)
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
 }
 context.setTransform(d,0,0,d,0,0)
 return [w,h]
}
function outlinePath(ctx,view,x,y,w,h){
 ctx.save()
 ctx.beginPath()
 view.profile.forEach((level,i)=>ctx.lineTo(x+i*w/(view.profile.length-1),y+h*level))
 ctx.lineJoin='round';ctx.strokeStyle='#3418069e';ctx.lineWidth=5;ctx.stroke()
 ctx.lineWidth=2.6;ctx.strokeStyle='#ff8433';ctx.stroke();ctx.restore()
}
function path(ctx,v,x,y,w,h,thin=false) {
 const coords=s=>{let [a,b]=E.project(s,v);return [x+a*w,y+b*h]}
 ctx.save()
 ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
 ctx.lineJoin='round';ctx.lineCap='round'
 function stroke(points,lit){
   if(points.length<2)return
   ctx.beginPath()
   points.forEach(([u,t])=>ctx.lineTo(u,t))
   ctx.setLineDash(lit?[]:[5,7])
   ctx.strokeStyle=lit?'#73361884':'#14292e88';ctx.lineWidth=thin?3:5;ctx.stroke()
   ctx.strokeStyle=lit?'#ffbd4d':'#fffdf1';ctx.lineWidth=thin?1.5:lit?3:2;ctx.stroke()
 }
 let points=[],prev
 for(let s of day){
   const state=E.visible(s,v)
   if(state!==prev){if(state>=0&&points.length)points.push(coords(s));stroke(points,prev===1);points=[]}
   prev=state
   if(state>=0)points.push(coords(s))
 }
 stroke(points,prev===1);ctx.setLineDash([])
 let [px,py]=coords(day[minute-300])
 ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='600 '+(w<550?11:13)+'px Arial'
 for(let t=360;t<=1140;t+=w<530?120:60){
   const s=day[t-300]
   if(E.visible(s,v)<0)continue
   let [u,b]=coords(s)
   if(Math.hypot(u-px,b-py)<(w<530?44:60)||u<22||u>w+x-22||b<27||b>h+y-40)continue
   ctx.fillStyle='white';ctx.beginPath();ctx.arc(u,b,3.5,0,Math.PI*2);ctx.fill()
   ctx.strokeStyle='#7d4c24';ctx.lineWidth=1.3;ctx.stroke()
   if(!thin){
     let label=time(t).replace(':00','')
     ctx.fillStyle=E.visible(s,v)?'#413723':'#fff'
     ctx.strokeStyle=E.visible(s,v)?'#fff6deaa':'#18302bc9';ctx.lineWidth=3
     ctx.strokeText(label,u,b-18);ctx.fillText(label,u,b-18)
   }
 }
 if(E.visible(day[minute-300],v)>=0){
   const lit=E.visible(day[minute-300],v)===1
   const radius=thin?7:w<550?12:19
   ctx.translate(px,py)
   if(lit){
     const glow=ctx.createRadialGradient(0,0,0,0,0,radius*4)
     glow.addColorStop(0,'#fff49ddd');glow.addColorStop(1,'#ffea5900')
     ctx.fillStyle=glow;ctx.fillRect(-radius*4,-radius*4,radius*8,radius*8)
   }
   ctx.strokeStyle=lit?'#fffbdc':'#fff';ctx.lineWidth=2
   if(!thin)for(let i=0;i<12;i++){
     ctx.rotate(Math.PI/6);ctx.beginPath();ctx.moveTo(0,radius*1.34);ctx.lineTo(0,radius*1.63);ctx.stroke()
   }
   ctx.fillStyle=lit?'#ffae23':'#244136'
   ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();ctx.stroke()
   if(!thin){
     ctx.fillStyle=lit?'#fffceb':'#9da9a1';ctx.beginPath();ctx.arc(0,0,radius*.73,0,Math.PI*2);ctx.fill()
   }
 }
 ctx.restore()
}
function draw(){
 let [W,H]=fit(canvas,g)
 if(!W||!H)return
 let v=current(),s=day[minute-300],w=W,h=H,x=0,y=0
 if(v.kind==='photo'){
   g.fillStyle='#172e28';g.fillRect(0,0,W,H)
   w=Math.min(W,H*v.aspect);h=w/v.aspect;x=(W-w)/2;y=(H-h)/2
   g.drawImage(v.photo,x,y,w,h)
 }else{
   g.save();g.scale(W/1000,H/600)
   Courtyard.draw(g,v,s,E.project(s,v));g.restore()
 }
 lastBox={x,y,w,h}
 const fade=g.createLinearGradient(0,H*.76,0,H)
 fade.addColorStop(0,'#12261f00');fade.addColorStop(1,'#0e211bab')
 g.fillStyle=fade;g.fillRect(0,0,W,H)
 path(g,v,x,y,w,h)
 if(outline)outlinePath(g,capped(v),x,y,w,h)
}
let dragging=false
function seek(e){
 let {x,y,w,h}=lastBox,best=Infinity,result=minute
 for(let i=0;i<day.length;i++){
   if(E.visible(day[i],current())<0)continue
   const [u,v]=E.project(day[i],current())
   let d=(u*w+x-e.offsetX)**2+.06*(v*h+y-e.offsetY)**2
   if(d<best){best=d;result=300+i}
 }
 minute=result;update()
}
canvas.onpointerdown=e=>{stop();dragging=true;canvas.setPointerCapture(e.pointerId);seek(e)}
canvas.onpointermove=e=>{if(dragging)seek(e)}
canvas.onpointercancel=canvas.onpointerup=()=>dragging=false
$('profile').onclick=()=>{outline=!outline;$('profile').classList.toggle('on',outline);draw()}
$('expand').onclick=()=>document.querySelector('.scene').classList.toggle('full')
window.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelector('.scene').classList.remove('full')})
// Photo processing. Never serialise the original image or its metadata.
let draft,editing=-1,raster,historyLines=[],previousPoint,marking=false
const trace=$('trace'),pen=trace.getContext('2d')
function openScan(){
 stop();$('guide').close()
 if(photos.length>=4){$('scanMsg').textContent='Remove one of your four views before adding a new one.'}
 else $('scanMsg').textContent=''
 $('startScan').hidden=false;$('editor').hidden=true;$('scan').classList.remove('wide')
 $('scanTitle').textContent='Add a view';$('photo').value='';editing=-1
 $('tryPhoto').disabled=photos.length>=4;$('photo').disabled=photos.length>=4
 $('scan').showModal()
}
$('introAdd').onclick=$('add').onclick=openScan
function prepare(photo,practice=false,old=null,meta={}){
 const c=document.createElement('canvas')
 c.width=600;c.height=Math.round(c.width*photo.height/photo.width)
 const ctx=c.getContext('2d')
 ctx.drawImage(photo,0,0,c.width,c.height)
 raster=ctx.getImageData(0,0,c.width,c.height)
 draft=old?{...old,profile:old.profile.slice()}:{kind:'photo',aspect:photo.width/photo.height,bearing:180,horizon:.72,fov:70,name:practice?'Practice seat':'Seat '+(photos.length+1),practice,photo,threshold:0}
 if(practice&&!old){draft.bearing=187;draft.fov=90;draft.horizon=.86;draft.name='Practice '+(photos.length+1)}
 marking=false
 $('fixStatus').textContent=''
 $('anchor').textContent='Mark the sun'
 if(meta.fov)draft.fov=meta.fov
 $('capturedOn').value=old?.captureDate||meta.date||date
 $('capture').value=old?.captureTime||meta.time||(practice?'12:00':'')
 $('fixNote').textContent=(practice?'The practice sun is set to noon. Tap its white centre to recover the camera direction.':'Use an existing photo with a visible sun. Enter its capture time, then tap the sun. Confirm the lens width first.')+' '+nameOfCity+' · IST.'+(meta.date||meta.fov?' Check the JPEG defaults, especially time zone and crop.':'')
 $('scan').classList.add('wide');$('scanTitle').textContent='Check your skyline'
 $('editor').hidden=false;$('startScan').hidden=true
 $('name').value=draft.name;$('threshold').value=draft.threshold
 $('bearing').value=draft.bearing;$('fov').value=draft.fov;$('horizon').value=draft.horizon*100
 historyLines=[];$('scanMsg').textContent=''
 if(!old)detect()
 else paint()
 $('scan').scrollTop=0
}
function detect(){
 const res=E.skyline(raster.data,raster.width,raster.height,+$('threshold').value)
 draft.profile=res.profile;draft.threshold=+$('threshold').value
 historyLines=[];paint()
}
function paint(){
 if(!draft||$('editor').hidden)return
 draft.bearing=+$('bearing').value;draft.fov=+$('fov').value;draft.horizon=+$('horizon').value/100
 $('position').textContent=Math.round(draft.horizon*100)+'%'
 $('undo').disabled=!historyLines.length
 let available=trace.parentElement.clientWidth
 trace.style.width=Math.min(available,innerHeight*.5*draft.aspect)+'px'
 trace.style.height=parseFloat(trace.style.width)/draft.aspect+'px'
 trace.style.margin='auto'
 const [w,h]=fit(trace,pen)
 if(!w||!h)return
 pen.drawImage(draft.photo,0,0,w,h)
 pen.save();pen.fillStyle='#fb8c1f36';pen.beginPath();pen.moveTo(0,0)
 draft.profile.forEach((v,i)=>pen.lineTo(w*i/(draft.profile.length-1),v*h));pen.lineTo(w,0);pen.fill();pen.restore()
 pen.save();pen.setLineDash([6,5]);pen.strokeStyle='white';pen.lineWidth=2;pen.beginPath()
 pen.moveTo(0,h*draft.horizon);pen.lineTo(w,h*draft.horizon);pen.stroke();pen.restore()
 outlinePath(pen,capped(draft),0,0,w,h)
 if(!E.validate(draft)){$('quality').textContent='Check the camera angles.';return}
 if(!marking)path(pen,draft,0,0,w,h,true)
 const result=E.analyse(day,draft),covered=result.filter(r=>r.state>=0).reduce((s,r)=>s+r.end-r.start,0)
 const bad=draft.profile.filter(z=>z<.01||z>.99).length>draft.profile.length*.55
 $('quality').textContent=bad?'Sky edge unclear. Adjust detection or draw the boundary manually.':covered?duration(covered)+' of the day in frame · '+duration(total(result))+' of estimated sun.':'The sun misses this frame. Check the bearing, horizon and lens width.'
}
$('photo').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 if(file.size>20*1024*1024){$('scanMsg').textContent='Choose a photo under 20 MB.';return}
 try{
   const img=await createImageBitmap(file)
   const c=document.createElement('canvas')
   let k=Math.min(1,1800/Math.max(img.width,img.height))
   c.width=Math.round(img.width*k);c.height=Math.round(img.height*k)
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
   if(c.width/c.height<.25||c.width/c.height>5)throw Error()
   const meta=file.type==='image/jpeg'?photoMeta(await file.slice(0,524288).arrayBuffer(),c.width/c.height):{}
   if($('scan').open)prepare(c,false,null,meta)
 }catch{$('scanMsg').textContent='Use a standard JPEG, PNG or WebP photo with a normal aspect ratio.'}
}
$('tryPhoto').onclick=()=>{
 let c=document.createElement('canvas');c.width=1200;c.height=720
 let ctx=c.getContext('2d');ctx.scale(1.2,1.2)
 const s=day[420],pos=E.project(s,{kind:'photo',bearing:187,fov:90,horizon:.86,aspect:5/3})
 Courtyard.draw(ctx,scenes[photos.length%2],s,pos)
 if(s.alt>0&&pos[0]>=0&&pos[1]>=0&&pos[0]<=1&&pos[1]<=1){
   ctx.fillStyle='#ffb119';ctx.beginPath();ctx.arc(pos[0]*1000,pos[1]*600,18,0,Math.PI*2);ctx.fill()
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(pos[0]*1000,pos[1]*600,14,0,Math.PI*2);ctx.fill()
 }
 prepare(c,true)
}
$('configure').onclick=()=>{
 stop();editing=chosen;$('scan').showModal();prepare(current().photo,current().practice,current())
}
$('forget').onclick=()=>{
 stop();photos.splice(chosen,1);chosen=0;views=photos.length?photos:scenes;recalc()
}
$('threshold').oninput=detect
for(let key of ['bearing','fov','horizon'])$(key).oninput=paint
function mark(e){
 const pt=[e.offsetX/trace.clientWidth,e.offsetY/trace.clientHeight]
 E.stroke(draft.profile,previousPoint||pt,pt);previousPoint=pt;paint()
}
$('anchor').onclick=()=>{
 if(!$('capture').value||!$('capturedOn').value||!$('capturedOn').validity.valid){$('fixStatus').textContent='Check the photo date and time.';return}
 marking=!marking
 $('fixStatus').textContent=marking?'Tap the sun in the image.':''
 $('anchor').textContent=marking?'Cancel':'Mark the sun'
 if(marking)trace.scrollIntoView({block:'nearest'})
 paint()
}
trace.onpointerdown=e=>{
 if(marking){
   const ray=Dhoop.sun($('capturedOn').value,$('capture').valueAsNumber/60000,lat,lon)
   const solution=E.calibrate(ray,e.offsetX/trace.clientWidth,e.offsetY/trace.clientHeight,draft.aspect,draft.fov)
   marking=false
   $('anchor').textContent='Mark the sun'
   if(solution){
     $('bearing').value=solution.bearing.toFixed(2)
     $('horizon').value=(solution.horizon*100).toFixed(2)
     $('fixStatus').textContent='Estimated bearing '+solution.bearing.toFixed(1)+'° · Eye level '+(100*solution.horizon).toFixed(1)+'%.'
   }else $('fixStatus').textContent='No usable solution. Check the time, sun position and lens width.'
   paint()
   return
 }
 trace.setPointerCapture(e.pointerId)
 historyLines.push(draft.profile.slice());if(historyLines.length>30)historyLines.shift()
 mark(e)
}
trace.onpointermove=e=>{if(previousPoint)mark(e)}
trace.onpointerup=trace.onpointercancel=()=>previousPoint=null
$('undo').onclick=()=>{if(historyLines.length){draft.profile=historyLines.pop();paint()}}
$('save').onclick=()=>{
 if(marking){$('scanMsg').textContent='Tap the sun or cancel calibration first.';return}
 if(!E.validate(draft)||!$('bearing').value||!$('fov').value){$('scanMsg').textContent='Bearing must be 0–360° and lens width must be 20–125°.';return}
 draft.captureTime=$('capture').value;draft.captureDate=$('capturedOn').value
 draft.name=$('name').value.trim()||'My seat'
 if(photos.some((p,i)=>p.name===draft.name&&i!==editing)){$('scanMsg').textContent='Give this seat a distinct name.';return}
 if(editing===-1)photos.push(draft)
 else photos[editing]=draft
 views=photos;chosen=editing===-1?photos.length-1:editing
 $('scan').close()
 const run=direct(E.analyse(day,draft)).sort((a,b)=>(b.end-b.start)-(a.end-a.start))[0]
 if(run&&E.visible(day[minute-300],draft)<0)minute=run.start
 recalc()
}
$('scan').onclose=()=>{draft=null;raster=null;historyLines=[];previousPoint=null}
recalc()
new ResizeObserver(draw).observe(canvas)
window.addEventListener('resize',paint)

let seasonData=[], seasonRequest=0
const seasonCanvas=$('seasonMap'),sg=seasonCanvas.getContext('2d')
function writeSeason(){
  if(!$('season').open||!seasonData.length)return
  const [w,h]=fit(seasonCanvas,sg)
  const num=+$('seasonDay').value
  const d=seasonData[num]
  if(!d)return
  const iw=w-56,ih=h-30,dx=iw/seasonData.length,dy=ih/180
  const colors={s:'#ffaf38',b:'#557668','?':'#bec7c3',n:'#f1f2ee'}
  sg.clearRect(0,0,w,h)
  sg.font='12px Arial';sg.textAlign='center';sg.textBaseline='middle'
  for(let i=0;i<seasonData.length;i++){
    let row=seasonData[i]
    for(let j=0;j<180;j++){
      sg.fillStyle=colors[row.code[j]]
      sg.fillRect(44+i*dx,5+j*dy,dx+.4,dy+.5)
    }
    if(row.on.endsWith('01')){
      sg.fillStyle='#495c53'
      sg.fillText(new Date(row.on+'T00:00:00Z').toLocaleDateString('en-GB',{month:'short',timeZone:'UTC'}),44+(i+14)*dx,h-10)
    }
  }
  for(let t of [480,720,960]){
    sg.fillStyle='#495c53';sg.fillText(time(t).replace(':00',''),20,5+ih*(t-300)/900)
    sg.fillStyle='#ffffff77';sg.fillRect(44,5+ih*(t-300)/900,iw,1)
  }
  sg.strokeStyle='#1b3831';sg.lineWidth=2;sg.strokeRect(44+num*dx,5,Math.max(2,dx),ih)
  const dayName=new Date(d.on+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
  $('winterDetail').textContent=dayName+' · '+duration(d.light)+' of direct sun in view (approx.)'+(d.unknown?' · '+duration(d.unknown)+' outside the frame':'')
}
function chooseWinter(e){
  $('seasonDay').value=E.clamp(Math.floor((e.offsetX-44)/(seasonCanvas.clientWidth-56)*seasonData.length),0,seasonData.length-1)
  writeSeason()
}
seasonCanvas.onpointerdown=e=>{seasonCanvas.setPointerCapture(e.pointerId);chooseWinter(e)}
seasonCanvas.onpointermove=e=>{if(seasonCanvas.hasPointerCapture(e.pointerId))chooseWinter(e)}
$('seasonDay').oninput=writeSeason
$('winter').onclick=async()=>{
  stop()
  const token=++seasonRequest
  const v=data(current())
  $('season').showModal()
  $('winterTitle').textContent=current().name+' · Each column is one day, from November through March. Choose a column to see its estimated direct sunlight.'
  $('winterCompute').textContent='Calculating the season…'
  $('gotoDay').disabled=true
  seasonData=[]
  await new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)))
  let result,source='Calculated on this device.'
  if(document.querySelector('meta[name="dhoop-lambda"]')){
    try{
      const r=await fetch('/api/winter',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({date,lat,lon,views:[v]}),signal:AbortSignal.timeout(12000)})
      if(!r.ok)throw Error('API')
      const data=await r.json()
      result=data.result;source='AWS Lambda handler · '+data.requestId
    }catch{source='API unavailable. Calculated on this device.'}
  }
  if(token!==seasonRequest||!$('season').open)return
  seasonData=result||E.winter(date,lat,lon,v)
  $('seasonDay').max=seasonData.length-1
  const j=seasonData.findIndex(d=>d.on===date)
  $('seasonDay').value=j<0?0:j
  $('winterCompute').textContent=source+' '+(seasonData.length*180).toLocaleString('en-IN')+' samples, five minutes apart. Uses the same skyline all winter, assuming clear skies.'
  $('gotoDay').disabled=false
  writeSeason()
}
$('gotoDay').onclick=()=>{
  const d=seasonData[+$('seasonDay').value]
  date=d.on
  $('season').close();recalc()
}
window.addEventListener('resize',writeSeason)
