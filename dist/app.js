const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)]
const icons={ruler:'M3 16 16 3l5 5-13 13zM7 12l2 2m1-5 3 3m0-6 2 2',sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01',share:'M18 8a3 3 0 1 1 0-6 3 3 0 1 1 0 6M18 22a3 3 0 1 1 0-6 3 3 0 1 1 0 6M6 15a3 3 0 1 1 0-6 3 3 0 1 1 0 6M9 11l6-4M9 13l6 4',walk:'M16 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M5 13l2-4 5-2 4 5 4 1m-8-6-2 7 5 3 1 5m-6-8-2 5-4 3',bench:'M5 5h14v6H5zM3 14h18v3H3zM6 17v4m12-4v4M8 11v3m8-3v3',down:'M6 9l6 6 6-6',swap:'M7 20V4L3 8m4-4 4 4m6-4v16l4-4m-4 4-4-4',close:'M5 5l14 14M5 19 19 5',plus:'M5 12h14M12 5v14',minus:'M5 12h14',layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',focus:'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M12 2v4m0 12v4M2 12h4m12 0h4M12 12h.01',route:'M5 9a3 3 0 1 1 0-6 3 3 0 0 1 0 6M19 21a3 3 0 1 1 0-6 3 3 0 0 1 0 6M8 6h10a3 3 0 1 1 0 6H6a3 3 0 1 0 0 6h10',play:'M7 4v16l13-8z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',stop:'M5 5h14v14H5z'}
const icon=name=>'<i aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="'+(['play','pause','stop'].includes(name)?'currentColor':'none')+'" d="'+icons[name]+'"/></svg></i>'
all('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i))
const params=new URLSearchParams(location.hash.slice(1))
let from=+params.get('a')||21,to=+params.get('b')||34,mode=params.get('mode')==='sit'?'sit':'walk',choice=params.get('route')==='shortest'?'shortest':'best'
if(!C.places[from]||!C.places[to]||from===to){from=21;to=34}
let date=params.get('day')||'2026-12-18',minute=+params.get('at')||720,duration=+params.get('stay')||45,focusSpot=params.get('spot')||'',plan,seats=[],timer,animation,toastTimer,server=false,seq=0
if(![15,30,45,60].includes(duration))duration=45
if(!Number.isInteger(minute)||minute<420||minute>1080)minute=720
$('date').value=date;if(!$('date').value||!$('date').validity.valid)$('date').value=date='2026-12-18'
function clock(m){return (Math.floor(m/60)%12||12)+':'+String(Math.floor(m%60)).padStart(2,'0')+(m>=720?' PM':' AM')}
function elapsed(sec){return sec<60?sec+'s':Math.floor(sec/60)+'m'+(sec%60?' '+sec%60+'s':'')}
function toast(s){clearTimeout(toastTimer);$('toast').textContent=s;if(s)toastTimer=setTimeout(()=>toast(''),3200)}
function setTime(m){
 $('clock').textContent=clock(m);$('range').value=m;$('range').setAttribute('aria-valuetext',clock(m)+' IST')
 $('day').firstElementChild.textContent=new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})
 $('fill').style.width=$('sun').style.left=((m-420)/660*100)+'%'
}
function routesUI(){
 for(let id of ['best','shortest']){
 let r=plan[id],best=id==='best'
 $(id).innerHTML='<strong>'+icon(best?'sun':'route')+(best?'Sunniest':'Shortest')+'</strong><em>'+r.pct+'% sun</em><small>'+elapsed(r.seconds)+' &nbsp;·&nbsp; '+Math.round(r.length)+' m</small><div class="bar"><span style="width:'+r.pct+'%"></span></div>'
 $(id).classList.toggle('active',choice===id);$(id).setAttribute('aria-pressed',choice===id)}
 let more=plan.best.seconds-plan.shortest.seconds,gain=Math.round((plan.best.light-plan.shortest.light)/C.speed)
 let message=plan.best.pct===0?'No direct sun on these walks. Try another time.':plan.best.path.join()===plan.shortest.path.join()?'The shortest walk is also the sunniest.':gain>0?'<b>'+elapsed(gain)+' more sun</b> '+(more?'for just '+elapsed(more)+' of extra walking.':'with the same walking time.'):'Both walks have similar sunlight.'
 $('gain').innerHTML=icon('sun')+'<span>'+message+'</span>'
}
function spotsUI(){
 if(!seats.some(p=>p.name===focusSpot))focusSpot=seats[0].name
 $('durations').innerHTML=[15,30,45,60].map(t=>'<button class="'+(duration===t?'active':'')+'">'+t+' min</button>').join('')
 all('#durations button').forEach(b=>b.onclick=()=>{duration=parseInt(b.textContent);focusSpot='';spotsUI();setup()})
 $('spots').innerHTML=seats.map((p,i)=>'<button class="'+(p.name===focusSpot?'active':'')+'"><strong>'+(i+1)+'. '+p.name+'</strong><em>'+(p.minutes>=duration?'Fits':'Too short')+'</em><small>'+(p.minutes?p.minutes+' min of sun · until '+clock(minute+p.minutes):p.next?'In shade · sun at '+clock(p.next):'No sun left today')+'</small></button>').join('')
 all('#spots button').forEach((b,i)=>b.onclick=()=>chooseSpot(seats[i]))
 let n=seats.filter(p=>p.minutes>=duration).length
 $('spotnote').textContent=n?(n+' of '+seats.length+' spots stay sunny for '+duration+' minutes from '+clock(minute)+'.'):'No spot fits. Try an earlier time or a shorter stay.'
}
function chooseSpot(p){stop();focusSpot=p.name;spotsUI();pan=[0,0];setup()
 let [x,y]=project(p.x,p.y)
 pan=[(W+(W>800?350:0))/2-x,$('time').offsetTop/2-y];setup()}
function update(reset=false){
 let version=++seq
 if(reset){pan=[0,0];zoom=1}
 setTime(minute)
 if(mode==='walk'){plan=C.routes(from,to,date,minute);routesUI()}
 else {seats=C.spots(date,minute);spotsUI()}
 if(reset)setup();else draw()
 // SAM serves this same interface. Use its analysis when the Lambda marker is present.
 if(server&&!timer){
 const query=new URLSearchParams({a:from,b:to,date,minute,mode})
 fetch('/api/plan?'+query).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
 if(version!==seq)return
 if(mode==='walk'){plan=data.result;routesUI()}else{seats=data.result;spotsUI()}
 draw();$('compute').textContent='Analysis served by the AWS Lambda handler · '+data.requestId
 }).catch(()=>{$('compute').textContent='API unavailable. Calculating in this browser.'})}
}
function stop(){
 clearInterval(timer);cancelAnimationFrame(animation);timer=animation=null
 $('play').innerHTML=icon('play');$('preview').innerHTML=icon('play')+'Preview walk'
 toast('');setTime(minute);if(transform)draw()
}
function sync(){
 $('origin').value=from;$('target').value=to
 for(let id of ['origin','target'])for(let o of $(id).options)o.disabled=+o.value===(id==='origin'?to:from)
}
for(let id of ['origin','target']){
 for(let [k,name] of Object.entries(C.places))$(id).add(new Option(name,k))
 $(id).onchange=()=>{stop();from=+$('origin').value;to=+$('target').value;sync();update(true)}
}
$('swap').onclick=()=>{stop();[from,to]=[to,from];sync();update(true)}
for(let id of ['best','shortest'])$(id).onclick=()=>{stop();choice=id;routesUI();draw()}
function switchMode(m){
 stop();mode=m;let walk=m==='walk';$('walkPane').hidden=!walk;$('sitPane').hidden=walk
 $('walk').classList.toggle('active',walk);$('sit').classList.toggle('active',!walk)
 document.querySelector('h1').textContent=walk?'Find a sunny walk':'Find a sunny spot'
 document.querySelector('aside').scrollTop=0;update(true)
}
$('walk').onclick=()=>switchMode('walk');$('sit').onclick=()=>switchMode('sit')
$('fold').onclick=()=>{let folded=document.querySelector('aside').classList.toggle('fold');$('fold').setAttribute('aria-label',(folded?'Expand':'Collapse')+' planner');setup()}
$('date').onchange=()=>{if(!$('date').value||!$('date').validity.valid){$('date').value=date;return}stop();date=$('date').value;focusSpot='';update()}
$('range').oninput=e=>{let t=+e.target.value;if(timer||animation)stop();minute=t;focusSpot='';update()}
$('ticks').innerHTML='<span></span>'.repeat(45)
all('.hours span').forEach((e,i)=>e.style.left=(i*200/11)+'%')
$('play').onclick=()=>{
 if(timer){stop();update();return}stop();$('play').innerHTML=icon('pause')
 if(minute>=1080)minute=420
 timer=setInterval(()=>{minute=Math.min(1080,minute+5);focusSpot='';if(minute===1080)stop();update()},110)}
$('preview').onclick=()=>{
 if(animation){stop();return}stop();++seq
 let r=plan[choice],start=performance.now(),prev=-1
 function frame(now){
 let t=Math.min(r.seconds,(now-start)*r.seconds/9500)
 if(t>=r.seconds){stop();toast('Walk complete · '+elapsed(Math.round(r.light/C.speed))+' in sunlight');return}
 if(Math.floor(t)!==prev){prev=Math.floor(t);setTime(minute+t/60);draw(t);$('preview').innerHTML=icon('stop')+'Stop preview · '+elapsed(prev)}
 animation=requestAnimationFrame(frame)}
 animation=requestAnimationFrame(frame)}
$('angle').onclick=()=>{tilted=!tilted;$('angle').firstElementChild.style.transform=tilted?'':'rotate(0deg)';setup()}
$('reset').onclick=()=>{pan=[0,0];zoom=1;setup()}
function zoomBy(k){zoom=Math.max(.55,Math.min(3.2,zoom*k));setup()}
$('plus').onclick=()=>zoomBy(1.22);$('minus').onclick=()=>zoomBy(1/1.22)
$('layers').onclick=()=>{showShade=!showShade;$('legend').hidden=!showShade;toast(showShade?'Shadows visible':'Shadows hidden');draw()}
let drag
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,...pan];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(!drag)return;pan=[drag[2]+e.clientX-drag[0],drag[3]+e.clientY-drag[1]];setup()}
canvas.onpointercancel=()=>drag=null
canvas.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){let p=targets.find(([x,y])=>Math.hypot(x-e.offsetX,y-e.offsetY)<24);if(p)chooseSpot(p[2])}drag=null}
canvas.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.001)) }
all('.info').forEach(b=>b.onclick=()=>{stop();document.querySelector('dialog').showModal()})
$('close').onclick=()=>document.querySelector('dialog').close()
$('share').onclick=async()=>{
 let url=location.href.split('#')[0]+'#'+new URLSearchParams({a:from,b:to,mode,day:date,at:minute,route:choice,stay:duration,spot:focusSpot})
 try{await navigator.clipboard.writeText(url);toast('Link copied · Access settings still apply')}catch{prompt('Copy this plan link',url)}}
$('compute').textContent='Solar and route calculations run in this browser.'
server=!!document.querySelector('meta[name="dhoop-lambda"]')
sync();W=canvas.clientWidth;H=canvas.clientHeight;switchMode(mode);resize()
new ResizeObserver(resize).observe(canvas);new ResizeObserver(()=>setup()).observe(document.querySelector('aside'))
let row
function predict(){
 let day=$('fielddate').value,t=$('fieldtime').valueAsNumber/60000,h=$('pole').valueAsNumber,actual=$('observed').valueAsNumber
 $('csv').disabled=true
 if(!day||!$('fielddate').validity.valid||!Number.isFinite(t)||!(h>=.1&&h<=100000)){$('prediction').textContent='Enter a valid date, time and height.';return}
 let s=C.sun(day,t)
 if(s.alt<=0){$('prediction').textContent='The sun is below the horizon. Choose a daylight time.';return}
 let length=h*Math.hypot(s.dx,s.dy),bearing=(s.az+180)%360,diff=Math.abs(actual-length)
 let output='<strong>'+length.toFixed(1)+' cm predicted</strong>Shadow bearing '+bearing.toFixed(1)+'° from true north · Sun '+s.alt.toFixed(1)+'° high'
 if(s.alt<5)output+='<br>Low sun makes this measurement less reliable.'
 if(actual>=0&&actual<=1000000){
 output+='<br><b>'+diff.toFixed(1)+' cm difference</b> ('+(diff/length*100).toFixed(1)+'% of prediction)'
 row=[day,$('fieldtime').value,h,length.toFixed(2),actual,diff.toFixed(2),bearing.toFixed(2),s.alt.toFixed(2)]
 $('csv').disabled=false}
 $('prediction').innerHTML=output
}
$('test').onclick=()=>{stop();$('fielddate').value=date;$('fieldtime').valueAsNumber=minute*60000;$('observed').value='';predict();$('field').showModal()}
$('now').onclick=()=>{let now=new Date(Date.now()+330*60000).toISOString();$('fielddate').value=now.slice(0,10);$('fieldtime').value=now.slice(11,16);predict()}
$('dismiss').onclick=()=>$('field').close()
all('#field input').forEach(e=>e.oninput=predict)
$('csv').onclick=()=>{
 let url=URL.createObjectURL(new Blob(['date,ist,height_cm,predicted_cm,observed_cm,absolute_error_cm,bearing_deg,altitude_deg\n'+row.join(',')+'\n'],{type:'text/csv'}))
 let a=document.createElement('a');a.href=url;a.download='Dhoop-'+row[0]+'-'+row[1].replace(':','')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
