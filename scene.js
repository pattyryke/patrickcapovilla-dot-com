// Coordinates are CSS pixels, with +Z pointing away from the desktop.
function buildDesk(T){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,1,12000)
  camera.position.z=5000
  const key=new T.DirectionalLight(0xfff2de,2.15)
  key.position.set(-1200,1500,2600)
  key.castShadow=true
  key.shadow.mapSize.set(2048,2048)
  key.shadow.normalBias=.7
  scene.add(key,new T.HemisphereLight(0xfffaff,0xffd1cc,1.85))
  const floor=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({opacity:.06,color:0x541931}))
  floor.receiveShadow=true
  floor.visible=false
  function group(){
    const g=new T.Group()
    scene.add(g)
    return g
  }
  function part(parent,geometry,color,x,y,z){
    const obj=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.55}))
    obj.position.set(x,y,z)
    obj.castShadow=obj.receiveShadow=true
    parent.add(obj)
    return obj
  }
  const paper=group(), obstacles=[]
  const corner=new T.Vector3()

  let dispose
  function resize(W,H,w,h,bounds){
    dispose?.();dispose=makeTable(T,scene,bounds)
    renderer.setSize(W,H)
    const extent=Math.max(W,H)
    Object.assign(key.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,far:6500})
    key.shadow.camera.updateProjectionMatrix()
    floor.scale.set(W,H,1)
    Object.assign(camera,{left:-W/2,right:W/2,top:H/2,bottom:-H/2})
    camera.updateProjectionMatrix()
    // Oblique projection reveals the edges while keeping the face readable.
    camera.projectionMatrix.elements[8]=0
    camera.projectionMatrix.elements[9]=1.32/H
    camera.projectionMatrix.elements[12]=0
    camera.projectionMatrix.elements[13]=6600/H
    while(paper.children.length){
      const m=paper.children.pop()
      m.geometry.dispose();m.material.dispose()
    }
    const r=parseFloat(getComputedStyle(card).borderTopLeftRadius)-2
    const l=-w/2+2,b=-h/2+2
    const shape=new T.Shape()
    shape.moveTo(l+r,b)
    shape.lineTo(-l-r,b).absarc(-l-r,b+r,r,-Math.PI/2,0)
    shape.lineTo(-l,-b-r).absarc(-l-r,-b-r,r,0,Math.PI/2)
    shape.lineTo(l+r,-b).absarc(l+r,-b-r,r,Math.PI/2,Math.PI)
    shape.lineTo(l,b+r).absarc(l+r,b+r,r,Math.PI,Math.PI*1.5)
    const thickness=w*.006
    part(paper,new T.ExtrudeGeometry(shape,{depth:thickness,bevelThickness:.25,bevelSize:2,bevelSegments:3}),0xe6d5b9,0,0,-thickness)
  }
  function draw(x,y,a,rx,ry,lift){
    const z=w*.006+1+lift+(Math.abs(Math.sin(rx))*h+Math.abs(Math.sin(ry))*w)/2
    paper.position.set(x-W/2,H/2-y-.66*z,z)
    paper.rotation.set(rx,ry,-a,'ZYX')
    card.style.setProperty("--lift",z+"px")
    renderer.render(scene,camera)
    // Project the three corners so text and accessible controls follow the mesh.
    function screen(u,v){
      corner.set(u-w/2,h/2-v,0).applyMatrix4(paper.matrixWorld).project(camera)
      return [(corner.x+1)*W/2,(1-corner.y)*H/2]
    }
    const [X,Y]=screen(0,0),[R,S]=screen(w,0),[U,V]=screen(0,h)
    card.style.transform='matrix('+[(R-X)/w,(S-Y)/w,(U-X)/h,(V-Y)/h,X,Y].join(',')+')'
  }
  desk.prepend(renderer.domElement)
  desk.classList.add('active3d')
  return {resize,draw,obstacles,showPaper(visible){paper.visible=visible;renderer.render(scene,camera)}}
}
