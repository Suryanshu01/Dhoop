// No third-party build dependencies. Run with Node 22+ in the project root.
const fs = require('node:fs')
const path = require('node:path')
const out = process.argv[2] || 'release'
fs.mkdirSync(out,{recursive:true})
const read = file => fs.readFileSync(file,'utf8')
const assets = Object.fromEntries(fs.readdirSync('dist').filter(name=>/\.(css|html|js)$/.test(name)).map(name=>[name,read('dist/'+name)]))
function inline(file){
  return assets[file]
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_,file)=>'<style>'+assets[file]+'</style>')
    .replace(/<script src="([^"]+)"><\/script>/g, (_,file)=>'<script>'+assets[file]+'</script>')
}
// The standalone build keeps the Sun Lens page alive when the map is open.
const map = inline('campus.html').replace('<button id="share"', '<button hidden id="share"').replaceAll('href="index.html"', 'href="#" onclick="parent.closeCampus();return false"')
const data=JSON.stringify(map).replaceAll('<','\\u003c')
const loader='<script>function openCampus(){let frame=document.createElement("iframe");frame.title="Campus walks";frame.id="campusEmbed";frame.style="position:fixed;inset:0;width:100%;height:100%;border:0;z-index:999;background:white";frame.srcdoc='+data+';document.body.append(frame);document.body.style.overflow="hidden"}function closeCampus(){document.getElementById("campusEmbed")?.remove();document.body.style.overflow=""}</script>'
const offline = inline('index.html').replace('href="campus.html"','href="#" onclick="openCampus();return false"')
  .replaceAll('href="index.html"','href="#"').replace('</body>',()=>loader+'</body>')
fs.writeFileSync(path.join(out,'Dhoop.html'),offline)

// AWS CloudFormation creates index.js for an inline Node function. Keep the
// executable model as readable JS. Serve static resources from a string map.
const application=read('handler.js')
  .replace("const fs=require('node:fs')",()=>"const ui="+JSON.stringify(assets))
  .replace("const model=require('./dist/model.js')",()=> 'const model=(()=>{const module={};\n'+assets['model.js']+'\n;return module.exports})()')
  .replace("const Lens=require('./dist/lens-engine.js')",()=> 'const Lens=(()=>{const module={};\n'+assets['lens-engine.js'].replace("require('./model.js')","model")+'\n;return module.exports})()')
  .replace("fs.readFileSync(__dirname+'/dist/'+file,'utf8')","ui[file]")
const Events = {}
for(let [name,Method,Path] of [
  ['Home','GET','/'],['Assets','GET','/{asset}'],['Analysis','GET','/api/plan'],
  ['Lens','POST','/api/lens'],['Winter','POST','/api/winter']
])Events[name]={Type:'HttpApi',Properties:{Method,Path}}
const template={
  AWSTemplateFormatVersion:'2010-09-09',Transform:'AWS::Serverless-2016-10-31',
  Description:'Dhoop solar and skyline planner',
  Resources:{Planner:{Type:'AWS::Serverless::Function',Properties:{
    Runtime:'nodejs22.x',Handler:'index.handler',MemorySize:512,Timeout:10,InlineCode:application,Events
  }}},
  Outputs:{PlannerUrl:{Value:{'Fn::Sub':'https://${ServerlessHttpApi}.execute-api.${AWS::Region}.${AWS::URLSuffix}/'}}}
}
fs.writeFileSync(path.join(out,'Dhoop-CloudFormation.json'),JSON.stringify(template,null,2))
