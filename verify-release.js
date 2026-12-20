'use strict'
// Verify the exact embedded Lambda handler without requiring AWS credentials.
const fs=require('node:fs'),assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path')
const t=require('./release/Dhoop-CloudFormation.json')
async function verify(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dhoop-'))
 try {
  const bundle=path.join(dir,'index.js')
  fs.writeFileSync(bundle,t.Resources.Planner.Properties.InlineCode)
  const {handler}=require(bundle)
  for(const file of fs.readdirSync('dist')){
    const r=await handler({rawPath:'/'+file})
    assert.equal(r.statusCode,200)
    assert.equal(r.body.replace('<meta name="dhoop-lambda" content="true">',''),fs.readFileSync('dist/'+file,'utf8'))
  }
  for(let name of ['winter','lens']){
    const r=await handler({path:'/api/'+name,httpMethod:'POST',body:JSON.stringify({date:'2026-12-18',lat:30.77,lon:76.79,views:[{kind:'photo',bearing:180,aspect:1.5,fov:90,horizon:.8,profile:Array(120).fill(.6)}]})})
    assert.equal(r.statusCode,200)
    assert.equal(JSON.parse(r.body).result.length,name==='winter'?151:1)
  }
  const html=fs.readFileSync('release/Dhoop.html','utf8')
  assert(!html.includes('<script src='))
  assert(html.includes('function openCampus()'))
  console.log('Release verification passed')
 } finally {fs.rmSync(dir,{recursive:true,force:true})}
}
verify().catch(err=>{console.error(err);process.exitCode=1})
