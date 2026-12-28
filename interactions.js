const reader=document.querySelector('#reader')
const face=card.cloneNode(true)
for(const attr of ['id','style','tabindex','title','aria-label'])face.removeAttribute(attr)
face.querySelector('.avatar').removeAttribute('id')
face.querySelector('footer button').onclick=()=>document.querySelector('#details').showModal()
reader.append(face)
function travel(reverse){
  const target=face.getBoundingClientRect()
  const dx=x-target.left-target.width/2,dy=y-target.top-target.height/2
  const from='translate('+dx+'px,'+dy+'px) rotate('+a+'rad) scale('+w/target.width+','+h/target.height+')'
  return face.animate([{transform:from},{transform:'none'}],{
    duration:reduced.matches?0:reverse?240:380,
    easing:'cubic-bezier(.22,.68,.28,1)',direction:reverse?'reverse':'normal',fill:'backwards'
  })
}
function pickUp(){
  if(reader.open)return
  clearTap();cancelAnimationFrame(frame)
  drag=null;intro=false;vx=vy=spin=rx=ry=lift=vz=0
  render()
  reader.showModal()
  card.style.visibility='hidden';world?.showPaper(false)
  travel(false)
}
let closing=false
async function putDown(){
  if(closing)return
  closing=true
  await travel(true).finished
  reader.close()
  card.style.visibility=''
  world?.showPaper(true)
  card.focus({preventScroll:true})
  closing=false
}
reader.oncancel=e=>{e.preventDefault();putDown()}
reader.onclick=e=>{if(e.target===reader||e.target.closest('.dismiss'))putDown()}
face.ondblclick=putDown
const inquiry=document.querySelector('#inquiry'), feedback=document.querySelector('#feedback')
function draft(){
  const data=new FormData(inquiry)
  const message=data.get('message').trim()
  inquiry.elements.message.setCustomValidity(message?'':'Please describe your project.')
  if(!inquiry.reportValidity())return
  return ['Hi Patrick,','',message,'',data.get('visitor').trim(),data.get('email')].join('\r\n')
}
inquiry.oninput=()=>{inquiry.elements.message.setCustomValidity('');feedback.textContent=''}
inquiry.onsubmit=async e=>{
  e.preventDefault()
  const button=inquiry.querySelector('[type=submit]')
  if(button.disabled||!draft())return
  const data=Object.fromEntries(new FormData(inquiry))
  data._url=location.protocol==='file:'?'http://127.0.0.1:8743/':location.origin+location.pathname
  button.disabled=true
  feedback.textContent='Sending…'
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),25000)
  try{
    const response=await fetch(inquiry.action,{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify(data),signal:controller.signal})
    const result=await response.json()
    if(/activat|confirm your email/i.test(result.message||'')){
      feedback.textContent='Email activation is pending. Please contact patjoecap@gmail.com directly.'
    }else if(response.ok&&String(result.success)==='true'){
      feedback.textContent='Thanks! Your message was accepted for delivery.'
      inquiry.reset()
    }else throw Error('Submission rejected')
  }catch{
    feedback.textContent='Delivery could not be confirmed. Copy your message and email patjoecap@gmail.com directly.'
  }finally{clearTimeout(timer);button.disabled=false}
}
document.querySelector('#copy').onclick=async()=>{
  const body=draft()
  if(!body)return
  try{
    await navigator.clipboard.writeText(body)
    feedback.textContent='Copied. Paste into an email to patjoecap@gmail.com.'
  }catch{
    const text=document.createElement('textarea')
    text.readOnly=true;text.value=body;text.ariaLabel='Message to copy'
    feedback.replaceChildren(text);text.select()
  }
}
