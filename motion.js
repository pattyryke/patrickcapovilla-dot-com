const card=document.querySelector('#card'), desk=card.parentElement
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let x,y,w,h,W,H,vx,vy,a,spin,drag,frame,last
let world,rx=0,ry=0,lift=0
try{world=buildDesk(THREE)}catch(error){console.warn('Using 2D fallback',error)}
let tap
function clearTap(){tap=null}
let b,intro=false,vz=0
const clamp=(v,b)=>Math.max(-b,Math.min(b,v))
function resolve(){
  if(Math.abs(a)>.51){spin*=-.44;a=clamp(a,.51)}
  const c=Math.cos(a),s=Math.abs(Math.sin(a))
  const margin=b.round*.31+3
  const mx=Math.max(0,(b.width-w*c-h*s)/2-margin)
  const my=Math.max(0,(b.height-h*c-w*s)/2-margin)
  const cx=W/2,cy=H/2-b.offset
  if(Math.abs(x-cx)>mx){
    x=cx+clamp(x-cx,mx)
    if((x-cx)*vx>0){vx*=-.52;spin=clamp(spin+vy*.001,2)}
  }
  if(Math.abs(y-cy)>my){
    y=cy+clamp(y-cy,my)
    if((y-cy)*vy>0){vy*=-.48;spin=clamp(spin-vx*.001,2)}
  }
}
function move(dx,dy,turn){x+=dx;y+=dy;a+=turn;resolve()}
function render(){
  if(!intro)resolve()
  if(world)return world.draw(x,y,a,rx,ry,lift)
  card.style.transform='translate('+(x-w/2)+'px,'+(y-h/2)+'px) rotate('+a+'rad)'
}
function reset(toss=false){
  clearTap()
  cancelAnimationFrame(frame);drag=null
  W=desk.clientWidth;H=desk.clientHeight;w=card.offsetWidth;h=card.offsetHeight
  const width=Math.min(W*.88,H*1.34,1350),height=Math.min(H*.62,H*.81-100,width*(W<H?1.1:.61))
  const depth=Math.min(width*.058,H*.065)
  b={width,height,depth,round:Math.min(width,height)*.135,offset:Math.min(H*.135,Math.max(36,depth*1.12,96-H*.19+depth*1.6))}
  const shadow=document.querySelector('#shadow').style
  Object.assign(shadow,{width:width+'px',height:height+'px',top:(H/2-b.offset-height/2+depth*1.65)+'px',borderRadius:b.round+'px'})
  world?.resize(W,H,w,h,b)
  x=W/2;y=H/2-b.offset;a=-.105;vx=vy=spin=rx=ry=lift=vz=0
  intro=toss===true&&!reduced.matches
  if(!intro){render();return}
  let start
  function fly(now){
    if(!start)start=now
    const t=Math.min(1,(now-start)/720)
    x=W/2-(W/2+w*.8)*(1-t)**1.65-b.width*.075
    lift=b.height*(.18*(1-t)+.92*t*(1-t))
    y=H/2-b.offset+b.height*.28*(1-t)-lift*.66
    a=-.22-1.6*(1-t)**1.6;rx=.47*(1-t);ry=-.3*Math.sin(Math.PI*t)
    render()
    if(t<1){frame=requestAnimationFrame(fly);return}
    intro=false;vx=b.width*.4;vy=-b.height*.1;spin=.6;vz=b.height*.69
    glide()
  }
  fly(performance.now())
}
function tick(now){
  const dt=Math.min(.04,Math.max(0,(now-last)/1000))
  last=now
  rx*=Math.exp(-9*dt);ry*=Math.exp(-9*dt)
  const g=b.height*8
  vz-=g*dt;lift+=vz*dt
  if(lift<=0){lift=0;vz=vz<-.42*b.height?-vz*.22:0}
  move(vx*dt,vy*dt,spin*dt)
  vx*=Math.exp(-5*dt);vy*=Math.exp(-5*dt);spin*=Math.exp(-5*dt)
  render()
  if(Math.hypot(vx,vy,spin*100,rx*500,ry*500,lift*10,vz)>1)frame=requestAnimationFrame(tick)
}
function glide(){
  intro=false;cancelAnimationFrame(frame)
  if(reduced.matches){move(vx*.05,vy*.05,0);render();return}
  last=performance.now();frame=requestAnimationFrame(tick)
}
card.onpointerdown=e=>{
  if(drag||e.button!==0||e.target.closest('button,a'))return
  const twice=tap && e.timeStamp-tap.t<350 && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<28
  clearTap()
  cancelAnimationFrame(frame)
  intro=false;vz=0
  card.setPointerCapture(e.pointerId)
  drag={twice,id:e.pointerId,X:e.clientX,Y:e.clientY,t:e.timeStamp,ox:x,oy:y,moved:false}
  vx=vy=spin=0
  if(!reduced.matches){
    rx=(e.clientY-y)/h*.12
    ry=(e.clientX-x)/w*.12
    lift=2
    render()
  }
}
card.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.X,dy=e.clientY-drag.Y
  if(!drag.moved&&Math.hypot(dx,dy)<(e.pointerType==="touch"?9:5))return
  if(!drag.moved&&!reduced.matches)lift=16
  drag.moved=true
  const dt=Math.max(10,e.timeStamp-drag.t)/1000
  vx=.45*vx+.55*dx/dt;vy=.45*vy+.55*dy/dt
  spin=Math.max(-1.4,Math.min(1.4,((drag.X-x)*vy-(drag.Y-y)*vx)/(w*h)))
  move(dx,dy,reduced.matches?0:spin*dt)
  drag.X=e.clientX;drag.Y=e.clientY;drag.t=e.timeStamp;render()
}
card.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(!drag.moved){
    if(drag.twice){drag=null;pickUp();return}
    tap={x:e.clientX,y:e.clientY,t:e.timeStamp}
    const u=(x-e.clientX)/w,v=(y-e.clientY)/h
    // A center poke bobs in place. Off-center pokes push away from contact.
    const speed=Math.min(180,w*.55)
    vx=2*u*speed
    vy=2*v*speed
    spin=clamp((u-v)*.85,.55)
  }else if(e.timeStamp-drag.t>90||reduced.matches)vx=vy=spin=0
  if(!reduced.matches){
    if(!drag.moved){lift=2;vz=Math.sqrt(b.height*16*5)}
    else vz=Math.min(340,Math.hypot(vx,vy)*.26)
  }
  drag=null
  glide()
}
// A second tap can land just outside the edge after the first nudge.
desk.addEventListener('pointerdown',e=>{
  if(e.target===desk&&tap&&e.button===0&&e.timeStamp-tap.t<350&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<28)card.onpointerdown(e)
})
card.onlostpointercapture=card.onpointercancel=e=>{if(drag?.id===e.pointerId){drag=null;vx=vy=spin=0;glide()}}
card.onkeydown=e=>{
  if(e.target!==card)return
  clearTap()
  if(e.key==='Enter'){e.preventDefault();pickUp();return}
  const push={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],' ':[x>W/2?-1:1,-1]}[e.key]
  if(push){e.preventDefault();vx=push[0]*220;vy=push[1]*220;spin=.4*push[0];glide()}
}
desk.ondblclick=e=>{if(e.target===desk)reset(true)}
addEventListener('keydown',e=>{if(e.key==='Home'&&!document.querySelector('dialog[open]'))reset(true)})
document.querySelectorAll('[data-modal]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.modal).showModal())
addEventListener('resize',reset);reset(true)
