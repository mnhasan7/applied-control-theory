// Each drawing runs on a 500 × 269 coordinate system and a common clock.
const pi=Math.PI, n=v=>+v.toFixed(2)
const series=(count,f)=>Array.from({length:count},(_,i)=>f(i)).join('')
const path=(stop,fn)=>'M'+series(Math.ceil(stop*90)+1,i=>fn(Math.min(stop,i/90)).map(n).join(' ')+' ')
const plot=(label,body)=>`<svg class="hover-plot idea" viewBox="0 0 500 269" role="img" aria-label="${label}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${body}</svg>`
const move=(e,x,y=0)=>e.setAttribute('transform',`translate(${n(x)} ${n(y)})`)
const point=(e,x,y)=>{e.setAttribute('cx',n(x));e.setAttribute('cy',n(y))}
const dot=key=>`<circle class="${key}" r="4" fill="currentColor"/>`
const text=(x,y,value,anchor='start')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`

// A zero-vibration input shaper combines two half-amplitude commands,
// offset by half a pendulum period. Linearized, undamped swing model.
const delay=.55,travel=1.35,w=pi/delay,a=pi/travel
function direct(t){
  if(t<=0)return [0,0]
  const s=Math.min(t,travel)
  const cart=(1-Math.cos(a*s))/2
  const lag=a*a*(Math.cos(a*s)-Math.cos(w*s))/(2*(w*w-a*a))
  const rate=a*a*(w*Math.sin(w*s)-a*Math.sin(a*s))/(2*(w*w-a*a))
  return [cart,-lag*Math.cos(w*(t-s))-rate/w*Math.sin(w*(t-s))]
}
export function crane(t){
  const [x,e]=direct(t),[later,f]=direct(t-delay)
  return {cart:(x+later)/2,sway:(e+f)/2,plain:e,directCart:x}
}
const rail=`<path d="M20 35H480M20 43H480M20 39H480" stroke-width="1"/>
  ${series(37,i=>`<path d="M${28+i*12.3} 35l6-7" stroke="#aaa" stroke-width="1"/>`)}
  <path d="M372 68V173" class="guide"/>
  <g class="ghost" stroke-dasharray="4 4" stroke="#777">
    <path class="ghost-cable"/>
    <g class="ghost-load"><path d="M-25 0 0-12 25 0"/><rect x="-29" width="58" height="28"/></g>
  </g>
  <g class="trolley">
    <rect x="-36" y="44" width="72" height="18" rx="2" fill="var(--paper)"/>
    <circle cx="-25" cy="48" r="5" fill="currentColor"/><circle cx="25" cy="48" r="5" fill="currentColor"/>
    <circle cy="60" r="6" fill="var(--paper)"/><circle cy="60" r="2" fill="currentColor"/>
    <path d="M-16 50H16M-16 54H16" stroke-width="1"/>
  </g>
  <g class="sling">
    <path d="M-3 66V133M3 66V133"/>
    <circle cy="135" r="4" fill="currentColor"/>
  </g>
  <g class="load"><path d="M-25 0 0-12 25 0"/><rect x="-29" width="58" height="28" fill="var(--paper)"/>
    <path d="M-23 0V28M23 0V28M-22 1 22 27M22 1-22 27M-29 23H29" stroke-width="1.3"/>
  </g>`
const craneIdea={
title:'Crane sway',seconds:4.25,
  markup:()=>plot('Compare load sway after direct and shaped moves. The solid load follows a shaped move. The dashed outline shows the direct move.',rail+
    `<path class="axis" d="M16 213H484"/><path class="other guide"/><path class="active curve"/>${dot("cursor")}
      <path class="curve" d="M16 252h24"/><path class="guide" d="M228 252h24"/><text x="49" y="258">Shaped move</text><text x="260" y="258">Direct move</text>${text(16,176,'Sway')}`),
draw(get,t){
    const c=crane(t),x=128+244*c.cart,dx=244*c.sway
    const gx=128+244*c.directCart,offset=244*c.plain,gy=60+Math.sqrt(75**2-offset**2)
    get('.ghost').style.opacity=Math.max(0,Math.min(1,(4.25-t)/.45))
    get('.ghost-cable').setAttribute('d',`M${n(gx)} 44V60L${n(gx+offset)} ${n(gy)}`)
    move(get('.ghost-load'),gx+offset,gy+12)
    point(get('.cursor'),16+468*t/4.25,213-155*c.sway)
    move(get('.trolley'),x)
    get('.sling').setAttribute('transform',`translate(${n(x)} 0) rotate(${n(-Math.asin(dx/75)*180/pi)} 0 60)`)
    move(get('.load'),x+dx,72+Math.sqrt(75**2-dx**2))
    for(const [key,sel] of [['plain','.other'],['sway','.active']])
      get(sel).setAttribute('d',path(t,s=>[16+468*s/4.25,213-155*crane(s)[key]]))
  }
}

const orders=[1,3,5,7]
export function fourierTip(t,count=4){
  let x=123,y=126
  return orders.slice(0,count).map(k=>{
    const r=70/k,angle=pi*k*t
    const last=[x,y,r]
    x+=r*Math.cos(angle);y-=r*Math.sin(angle)
    return [...last,x,y]
  })
}
const waveIdea={
title:'Fourier synthesis',seconds:2,loop:true,
  markup:()=>plot('Rotating vectors add odd harmonics. Their vertical sum traces an approximation to a square wave.',
    `<path class="axis" d="M13 126H485M123 18V234"/>
      ${series(4,i=>`<g class="wheel-${i}"><circle class="axis" r="${70/orders[i]}"/><path stroke-width="2"/><circle class="end" r="2.6" fill="currentColor"/></g>`)}
      <path class="guide bridge"/><path class="curve wave"/>${dot('tip')}
      ${text(123,255,'Harmonics','middle')}${text(364,255,'Waveform','middle')}`),
draw(get,t){
    const time=4.22+t
    const vectors=fourierTip(time)
    vectors.forEach(([cx,cy,r,x,y],i)=>{
      const g=get('.wheel-'+i)
      move(g,cx,cy)
      g.querySelector('path').setAttribute('d',`M0 0L${n(x-cx)} ${n(y-cy)}`)
      point(g.querySelector('.end'),x-cx,y-cy)
    })
    const [,,,x,y]=vectors.at(-1)
    get('.bridge').setAttribute('d',`M${n(x)} ${n(y)}H246`)
    point(get('.tip'),246,y)
    get('.wave').setAttribute('d',path(4,s=>[246+59*s,fourierTip(time-s).at(-1)[4]]))
  }
}

export const alternatives=[craneIdea,waveIdea]
