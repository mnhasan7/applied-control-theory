import drone from './art/drone.svg'
import { icon } from './icons.js'

// Move the drone along the live experiment with the same clock as the plot.
export function replay(host,{X,Y,svg,anchors}){
  const button=document.createElement('button')
  button.className='inline'
  button.innerHTML=icon('play',16)+' Replay climb'
  host.append(button)
  const craft=document.createElementNS('http://www.w3.org/2000/svg','g')
  craft.innerHTML=drone.replace(/<svg[^>]*viewBox="[^"]*"/,'<g transform="scale(.17)"').replace('</svg>','</g>')
  craft.style.pointerEvents='none'
  let frame
  function stop(){
    cancelAnimationFrame(frame)
    craft.remove()
    button.innerHTML=icon('play',16)+' Replay climb'
  }
  button.onclick=()=>{
    if(craft.isConnected){stop();return}
    button.innerHTML=icon('reset',16)+' Stop replay'
    svg.append(craft)
    const start=performance.now()
    function tick(now){
      if(!svg.isConnected)return
      const t=Math.max(0,(now-start)/1000)
      if(t>=anchors.at(-1)[0]){stop();return}
      const idx=t/anchors.at(-1)[0]*(anchors.length-1)
      const i=Math.min(Math.floor(idx),anchors.length-2)
      const y=anchors[i][1]+(idx-i)*(anchors[i+1][1]-anchors[i][1])
      craft.setAttribute('transform','translate('+X(t)+' '+Y(y)+')')
      frame=requestAnimationFrame(tick)
    }
    tick(start)
  }
}
