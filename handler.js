'use strict'
const fs=require('node:fs')
const model=require('./dist/model.js')
const Lens=require('./dist/lens-engine.js')
const files=['index.html','campus.html','app.js','styles.css','map.js','model.js','lens.css','lens-engine.js','courtyard.js','photo-meta.js','lens.js']
const assets=new Map(files.map(file=>['/'+file,file]))
assets.set('/','index.html')
function response(statusCode,body,type='application/json'){
  return {statusCode,headers:{'Content-Type':type+'; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer'},body}
}
function validDate(date){
  return typeof date==='string' && /^20\d\d-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0,10)===date
}
const invalid=()=>response(400,'{"error":"Check the date, view, coordinates or route."}')
exports.handler=async function(event,context){
  const path=event.rawPath||event.path
  const requestId=context?.awsRequestId||'local'
  const method=event.requestContext?.http?.method||event.httpMethod||'GET'
  if(assets.has(path)&&method==='GET'){
    const file=assets.get(path)
    let content=fs.readFileSync(__dirname+'/dist/'+file,'utf8')
    const html=file.endsWith('.html')
    if(html)content=content.replace('<head>','<head><meta name="dhoop-lambda" content="true">')
    return response(200,content,html?'text/html':file.endsWith('.css')?'text/css':'text/javascript')
  }
  if(method==='POST'&&(path==='/api/lens'||path==='/api/winter')){
    if(typeof event.body!=='string'||event.body.length>180000)return invalid()
    let data
    try{data=JSON.parse(event.isBase64Encoded?Buffer.from(event.body,'base64').toString():event.body)}
    catch{return invalid()}
    const {date,lat,lon,views}=data||{}
    const season=path==='/api/winter'
    if(!validDate(date)||!Number.isFinite(lat)||!Number.isFinite(lon)||lat<6||lat>38||lon<68||lon>98||
      !Array.isArray(views)||!views.length||views.length>(season?1:4)||!views.every(Lens.validate))return invalid()
    const result=season?Lens.winter(date,lat,lon,views[0]):Lens.plan(data)
    console.log(JSON.stringify({requestId,path,views:views.length,samples:season?result.length*180:900*views.length}))
    return response(200,JSON.stringify({result,requestId}))
  }
  if(path!=='/api/plan'||method!=='GET')return response(404,'{}')
  const q=event.queryStringParameters||{},a=Number(q.a),b=Number(q.b),minute=Number(q.minute),date=q.date
  if(!['walk','sit'].includes(q.mode)||!Number.isInteger(minute)||minute<420||minute>1080||
    !validDate(date)||(q.mode==='walk'&&(!model.places[a]||!model.places[b]||a===b)))return invalid()
  const result=q.mode==='walk'?model.routes(a,b,date,minute):model.spots(date,minute)
  console.log(JSON.stringify({requestId,mode:q.mode,count:result.count||result.length}))
  return response(200,JSON.stringify({result,requestId}))
}
