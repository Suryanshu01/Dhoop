// Minimal JPEG reader. Inspect only ExifIFD time and focal length. Never follow GPS pointers.
(function(root){
'use strict'
function inspect(buffer,aspect) {
  try{
    const data=new DataView(buffer)
    if(data.getUint16(0)!==0xffd8)return {}
    for(let offset=2;offset+10<data.byteLength;){
      const kind=data.getUint16(offset),length=data.getUint16(offset+2)
      if(length<2||kind===0xffda)break
      const limit=offset+2+length
      if(kind!==0xffe1||data.getUint32(offset+4)!==0x45786966){offset=limit;continue}
      if(limit>data.byteLength)return {}
      const tiff=new DataView(buffer,offset+10,length-8)
      const le=tiff.getUint16(0)===0x4949
      const short=i=>tiff.getUint16(i,le),long=i=>tiff.getUint32(i,le)
      if(short(2)!==42)return {}
      function find(at,key,type,count){
        const n=Math.min(short(at),512)
        for(let i=0;i<n;i++){
          const p=at+2+i*12
          if(short(p)===key&&short(p+2)===type&&long(p+4)===count)return p+8
        }
        return -1
      }
      const ifd=find(long(4),0x8769,4,1)
      if(ifd<0)return {}
      const dir=long(ifd),stamp=find(dir,0x9003,2,20),lens=find(dir,0xa405,3,1)
      const meta={}
      if(stamp>=0){
        let str=''
        for(let i=0;i<19;i++)str+=String.fromCharCode(tiff.getUint8(long(stamp)+i))
        if(/^20\d\d:\d\d:\d\d [0-2]\d:[0-5]\d:[0-5]\d$/.test(str)){
          const on=str.slice(0,10).replaceAll(':','-')
          if(Number.isFinite(Date.parse(on))&&new Date(on).toISOString().startsWith(on)&&Number(str.slice(11,13))<24){
            meta.date=on;meta.time=str.slice(11,16)
          }
        }
      }
      if(lens>=0){
        const mm=short(lens),width=Math.hypot(36,24)*aspect/Math.hypot(aspect,1)
        const fov=2*Math.atan(width/(2*mm))*180/Math.PI
        if(fov>=20&&fov<=125)meta.fov=Math.round(fov)
      }
      return meta
    }
  }catch{ /* A missing or incomplete marker is normal for shared photos. */ }
  return {}
}
if(typeof module==='object')module.exports=inspect
else root.photoMeta=inspect
})(globalThis)
