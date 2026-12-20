// All angles in degrees. Pixel coordinates and horizon heights are normalised to [0, 1].
(function (root) {
'use strict'
const { sun } = typeof module === 'object' ? require('./model.js') : root.Dhoop
const RAD = Math.PI / 180
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const sample = (a, t) => a[clamp(Math.round(t * (a.length - 1)), 0, a.length - 1)]
const begin = 300, end = 1200
const wrap = a => ((a % 360) + 540) % 360 - 180

// For real photos use the pinhole camera model with vertical tilt but no roll.
// The drawn panorama uses an equirectangular projection instead.
function project(s, view) {
  const delta = wrap(s.az - view.bearing)
  if (view.kind === 'panorama') {
    return [.5 + delta / view.fov, view.horizon - s.alt / view.vertical]
  }
  const f = .5 / Math.tan(view.fov * RAD / 2)
  const p = Math.atan((view.horizon - .5) / (view.aspect * f))
  const side = Math.sin(delta * RAD) * Math.cos(s.alt * RAD)
  const up = Math.sin(s.alt * RAD)
  const forward = Math.cos(delta * RAD) * Math.cos(s.alt * RAD)
  const depth = forward * Math.cos(p) + up * Math.sin(p)
  if (depth <= 0) return [-1, -1]
  return [.5 + f * side / depth, .5 - view.aspect * f * (up * Math.cos(p) - forward * Math.sin(p)) / depth]
}

// Invert a single known solar ray in a zero-roll camera. Image coordinates
// plus local capture time determine yaw and pitch at a given field of view.
function calibrate(s, x, y, aspect, fov) {
  if (s.alt<=0 || s.alt>85 || !(fov>=20 && fov<=125)) return null
  const f=.5/Math.tan(fov*RAD/2)
  const u=(x-.5)/f, v=(.5-y)/(aspect*f)
  const height=Math.sin(s.alt*RAD)*Math.hypot(1,u,v)/Math.hypot(1,v)
  if (Math.abs(height)>=1) return null
  const pitch=Math.asin(height)-Math.atan(v)
  const horiz=.5+aspect*f*Math.tan(pitch)
  if (!(horiz>=0 && horiz<=1.45) || Math.abs(pitch)>Math.PI/2) return null
  const delta=Math.atan2(u,Math.cos(pitch)-v*Math.sin(pitch))/RAD
  return {bearing:(s.az-delta+360)%360,horizon:horiz}
}
// 1 direct, 0 blocked, -1 outside our evidence, -2 night.
function visible(s, view) {
  if (s.alt <= 0) return -2
  const [x, y] = project(s, view)
  if (x < 0 || x > 1 || y < 0 || y > 1) return -1
  return y < Math.min(view.horizon, sample(view.profile, x)) ? 1 : 0
}
function solarDay(date, lat, lon) {
  return Array.from({length: end - begin}, (_, i) => sun(date, begin + i, lat, lon))
}
function intervals(states) {
  const out = []
  for (let i=0; i<states.length; i++) {
    if (i===0 || states[i]!==states[i-1]) out.push({start:begin+i,end:begin+i,state:states[i]})
    out[out.length-1].end++
  }
  return out
}
function analyse(day, view) {
  return intervals(day.map(s => visible(s, view)))
}
function at(runs, t) {
  return runs.find(r=>r.start<=t && t<r.end)
}
// A move takes time. Only recommend a second spot if it is lit on arrival
// and the extra direct minutes exceed the time spent packing and walking.
function relay(schedules, selected, start, transfer=3) {
  const first = at(schedules[selected], start)
  if (!first || first.state!==1) return null
  let winner = null
  const leave = first.end
  for (let i=0; i<schedules.length; i++) {
    if(i===selected) continue
    const second=at(schedules[i],leave+transfer)
    if (second?.state!==1) continue
    const overlap = schedules[selected].reduce((n,r)=>n+(r.state===1?
      Math.max(0,Math.min(r.end,second.end)-Math.max(r.start,leave)):0),0)
    // If we cannot see what the original seat would receive, never invent a gain.
    const unknown = schedules[selected].some(r=>r.state===-1 && r.end>leave && r.start<second.end)
    const bonus=second.end-leave-transfer-overlap
    if(unknown) continue
    if (bonus<=transfer || (winner && bonus<=winner.bonus)) continue
    winner={i,leave,arrive:leave+transfer,end:second.end,bonus}
  }
  return winner
}

// Candidate sky comes from the top border. Propagate only through connected
// blue, pale or bright pixels. Fill tiny gaps with a median filter.
function skyline(rgba,w,h,threshold=0) {
  const seen=new Uint8Array(w*h), queue=new Int32Array(w*h)
  let n=0
  function push(i) {
    if(seen[i])return
    seen[i]=1
    const r=rgba[i*4],g=rgba[i*4+1],b=rgba[i*4+2]
    const light=(r+g*2+b)/4
    const score=Math.max(light - 181 - .48*(Math.max(r,g,b)-Math.min(r,g,b)),
      Math.min(b-124, b-r-16, b-g+3, g-91)*1.6,
      Math.min(g-163,b-121,light-165,60-Math.abs(r-g)),
      Math.min(r-212,g-171,b-88,64-(r-g)))
    if(score>=threshold){seen[i]=2;queue[n++]=i}
  }
  for(let x=0;x<w;x++)push(x)
  const edge=new Array(w).fill(0)
  for(let j=0;j<n;j++){
    const i=queue[j],x=i%w
    edge[x]=Math.max(edge[x],(Math.floor(i/w)+1)/h)
    if(x>0)push(i-1)
    if(x<w-1)push(i+1)
    if(i>=w)push(i-w)
    if(i+w<w*h)push(i+w)
  }
  // A bird or the solar disc can make a small hole completely surrounded
  // by sky. Only let non-sky connected to the ground or a side truncate a ray.
  let tail=0
  function ground(i){
    if(seen[i]===2||seen[i]===3)return
    seen[i]=3
    queue[tail++]=i
  }
  for(let x=0;x<w;x++) ground((h-1)*w+x)
  for(let y=0;y<h;y++){ground(y*w);ground((y+1)*w-1)}
  for(let k=0;k<tail;k++){
    const i=queue[k],x=i%w
    if(i>=w)ground(i-w)
    if(i+w<w*h)ground(i+w)
    if(x>0)ground(i-1)
    if(x<w-1)ground(i+1)
  }
  // A bright cornice or window below a dark roof can be connected sideways
  // to the sky. Stop after a sustained obstruction in each column.
  for(let x=0;x<w;x++) {
    let gap=0
    for(let y=0;y<h*edge[x];y++) {
      gap=seen[y*w+x]===3 ? gap+1 : 0
      if(gap>=Math.max(4,Math.round(.017*h))) {
        edge[x]=(y-gap+1)/h
        break
      }
    }
  }
  const smooth=edge.map((_,i)=>{
    const strip=edge.slice(Math.max(0,i-2),i+3).sort((a,b)=>a-b)
    return strip[Math.floor(strip.length/2)]
  })
  return {profile:smooth,skyFraction:n/(w*h)}
}
function stroke(profile, a, b) {
  if(a[0]>b[0]) [a,b]=[b,a]
  const x0=clamp(Math.round(a[0]*(profile.length-1)),0,profile.length-1)
  const x1=clamp(Math.round(b[0]*(profile.length-1)),0,profile.length-1)
  for(let i=x0;i<=x1;i++)profile[i]=clamp(x0===x1?b[1]:a[1]+(b[1]-a[1])*(i-x0)/(x1-x0),0,1)
}
function validate(v) {
  const between=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi
  return v && ['panorama','photo'].includes(v.kind) && between(v.bearing,0,360)
    && between(v.fov,20,v.kind==='photo'?125:200) && between(v.horizon,0,1.45)
    && (v.kind==='panorama'?between(v.vertical,40,150):between(v.aspect,.1,10))
    && Array.isArray(v.profile) && v.profile.length>=20 && v.profile.length<=1800
    && v.profile.every(t=>between(t,0,1))
}
function plan({views,date,lat,lon}) {
  const day=solarDay(date,lat,lon)
  return views.map(view=>analyse(day,view))
}
// Northern India winter, sampled at every 5th minute for the seasonal chart.
// The detailed day view always uses one-minute resolution.
function winter(date, lat, lon, view) {
  const yr=Number(date.slice(0,4))-(Number(date.slice(5,7))<5 ? 1:0)
  const days=[]
  const endDate=Date.UTC(yr+1,3,1)
  for(let ms=Date.UTC(yr,10,1);ms<endDate;ms+=86400000){
    const on=new Date(ms).toISOString().slice(0,10)
    let code='',light=0,unknown=0
    for(let minute=begin;minute<end;minute+=5){
      const v=visible(sun(on,minute+2,lat,lon),view)
      code+=['n','?','b','s'][v+2]
      if(v===1)light+=5
      if(v===-1)unknown+=5
    }
    days.push({on,code,light,unknown})
  }
  return days
}
const api={winter,calibrate,begin,end,project,visible,solarDay,analyse,at,relay,skyline,stroke,validate,plan,intervals,clamp}
if(typeof module==='object')module.exports=api
else root.Lens=api
})(globalThis)
