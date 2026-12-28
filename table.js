// Draw continuous flowing maple grain once, independent of the card's render loop.
const wood=document.querySelector('#grain')
wood.width=2000;wood.height=1400
const ctx=wood.getContext('2d')
let seed=73
function random(){seed=seed*16807%2147483647;return seed/2147483647}
ctx.fillStyle='#ffcc89';ctx.fillRect(0,0,2000,1400)
for(let i=0;i<5100;i++){
 const y=random()*1640-120,start=random()*2600-650,len=random()*950+60
 ctx.beginPath()
 for(let x=start;x<start+len;x+=6){
 const t=y+x*.033+8*Math.sin(x/225+y/160)+4*Math.sin(x/112+y/65)+20*Math.cos(x/385-y/230)
 ctx.lineTo(x,t+12*Math.sin(t/27)*Math.exp(-((x-410)**2)/33000)+random()*.6)
 }
 ctx.strokeStyle=random()<.6?'#9846170c':'#ffeecb24'
 ctx.lineWidth=random()**5*6+.4;ctx.stroke()
}
const grain=ctx.getImageData(0,0,2000,1400)
for(let j=0;j<grain.data.length;j+=4){
 const v=(random()-.5)*14
 for(let k=0;k<3;k++)grain.data[j+k]+=v
}
ctx.putImageData(grain,0,0)

// Rounded toy table in desk coordinates. The front edge faces negative Y.
function makeTable(T,scene,b){
  const root=new T.Group()
  root.position.set(0,b.offset,0)
  scene.add(root)
  const X=b.width/2,Y=b.height/2,d=b.depth,r=b.round
  const tex=new T.CanvasTexture(wood)
  tex.colorSpace=T.SRGBColorSpace
  tex.offset.set(.5,.5);tex.repeat.set(.5/X,.5/Y)
  function mesh(g,color,x,y,z,map=null){
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color,map,roughness:.72}))
    m.position.set(x,y,z);root.add(m)
    return m
  }
  function slab(inset,top,height,bevel,color){
    const a=X-inset-bevel,c=Y-inset-bevel,q=r-bevel-inset*.5
    const s=new T.Shape()
    s.moveTo(-a+q,-c)
    for(const [i,x,y] of [[0,a-q,-c+q],[1,a-q,c-q],[2,-a+q,c-q],[3,-a+q,-c+q]])
      s.absarc(x,y,q,(i-1)*Math.PI/2,i*Math.PI/2)
    s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:height-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:10,curveSegments:20})
    const m=mesh(g,color,0,0,top-height+bevel)
    if(!inset){
      m.material=[new T.MeshStandardMaterial({map:tex,color:0xfff6ed,roughness:1}),m.material]
      m.receiveShadow=true
    }
  }
  slab(d*.25,-d*.7,d*.54,d*.17,0xbd613d)
  slab(0,0,d,d*.32,0xf39b57)
  function ball(x,y,z,sx,sy,sz,color){
    const m=mesh(new T.SphereGeometry(1,32,20),color,x,y,z)
    m.scale.set(sx,sy,sz)
    return m
  }
  for(const sign of [-1,1]){
    const x=sign*(X-r-d*.54)
    const leg=mesh(new T.CylinderGeometry(d*.86,d*.65,d*2.65,48),0xe2834d,x,-Y+d*.98,-2.3*d)
    leg.rotation.set(Math.PI/2,-sign*.12,0)
    ball(x+sign*.16*d,-Y+d*.98,-3.58*d,d*.66,d*.66,d*.34,0xd67543)
    ball(sign*.81*d,-Y-.4,-d*.31,.093*d,1,.17*d,0x342039)
    ball(sign*1.17*d,-Y-.5,-d*.39,.2*d,1,.12*d,0xff7460)
  }
  const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.26*d,-Y-1,-d*.27),new T.Vector3(0,-Y-1,-d*.57),new T.Vector3(.26*d,-Y-1,-d*.27))
  mesh(new T.TubeGeometry(smile,20,.045*d,10,false),0x352337,0,0,0)
  return ()=>{scene.remove(root);tex.dispose();root.children.forEach(m=>{m.geometry.dispose();[m.material].flat().forEach(v=>v.dispose())})}
}
