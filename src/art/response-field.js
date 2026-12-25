import {icon} from '../icons.js'
import {lessons} from '../catalog.js'
import {derivations} from '../math.js'

import {alternatives as scenes} from './alternatives.js'

export function field(){
  return `<figure class="showcase">
    <div class="scene" id="home-scene"></div>
    <figcaption>
      <div class="scene-tabs" role="group" aria-label="Home animation">
        ${scenes.map(s=>`<button type="button" aria-controls="home-scene">${s.title}</button>`).join('')}
      </div>
      <button class="play-scene" type="button"></button>
    </figcaption>
  </figure>`
}
export function animateField(root){
  const get=s=>root.querySelector(s),play=get('.play-scene')
  const buttons=root.querySelectorAll('.scene-tabs button')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const key='act.home.animation'
  let scene,frame,time=0,running=false,last=0,visible=true
  function update(){
    const done=!scene.loop&&time>=scene.seconds
    play.innerHTML=running?icon('pause',15)+' Pause':done?icon('reset',15)+' Replay':icon('play',15)+' Play'
  }
  function tick(now){
    time+=Math.min(.06,Math.max(0,now-last)/1000)*(scene.loop ? .65 : 1)
    last=now
    if(scene.loop)time%=scene.seconds
    else if(time>=scene.seconds){time=scene.seconds;running=false;update()}
    scene.draw(get,time)
    if(running)frame=requestAnimationFrame(tick)
  }
  function sync(){
    cancelAnimationFrame(frame)
    if(running&&visible&&!document.hidden){
      last=performance.now()
      frame=requestAnimationFrame(tick)
    }
  }
  function reset(){
    running=!motion.matches
    time=running?0:scene.seconds
    scene.draw(get,time)
    update()
    sync()
  }
  function select(choice){
    if(choice===scene)return
    scene=choice
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',scenes[i]===scene))
    get('.scene').innerHTML=scene.markup()
    reset()
  }
  let saved
  try{saved=localStorage.getItem(key)}catch{}
  select(scenes.find(s=>s.title===saved)||scenes[0])
  buttons.forEach((b,i)=>b.onclick=()=>{
    select(scenes[i])
    try{localStorage.setItem(key,scene.title)}catch{}
  })
  play.onclick=()=>{
    if(time>=scene.seconds)time=0
    running=!running
    update()
    sync()
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()})
  observer.observe(root)
  document.addEventListener('visibilitychange',sync)
  motion.addEventListener('change',reset)
  return ()=>{
    observer.disconnect()
    running=false
    cancelAnimationFrame(frame)
    document.removeEventListener('visibilitychange',sync)
    motion.removeEventListener('change',reset)
  }
}

const equations=Object.values(derivations).reduce((n,m)=>n+1+m.work.length,0)
export const hero=`<section class="hero">
  <div>
    <h1>Applied<br>Control Theory</h1>
    <p class="role">A field guide for controls engineers</p>
    <p class="intro">Can the controller with the lowest total error have the most overshoot? Compare three tuning rules on a simulated heater or fit a model to your own step test.</p>
    <div class="hero-actions">
      <a href="#lesson/response" class="button" id="begin">Start learning ${icon('next',17)}</a>
      <a href="#csv" class="button outline">Open CSV lab ${icon('link',16)}</a>
    </div>
  </div>
  ${field()}
</section>
<nav class="highlights" aria-label="Guide shortcuts">
  <a href="#lessons"><strong><b>${lessons.length}</b> lessons</strong><span>Browse by topic</span></a>
  <a href="#reference"><strong><b>${equations}</b> equations</strong><span>See the derivations</span></a>
  <a href="#lab"><strong><b>${lessons.length}</b> experiments</strong><span>Open the playground</span></a>
</nav>`
