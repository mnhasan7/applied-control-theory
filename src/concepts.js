import {belt,cruise,firstOrder,heatLoop,loop,responseStats,step} from './models/dynamics.js'
import {chamber,dispatch,routeCosts} from './models/decisions.js'
import {cascade,coldRoom,dolly,exchanger,synthetic} from './models/advanced.js'
import {identifyRecord} from './models/identify.js'

// Each plate is a fixed worked example. Its values never depend on lab settings.
const curve=(end,f,n=300)=>Array.from({length:n+1},(_,i)=>[end*i/n,f(end*i/n)])
const col=(rows,i,stride=1)=>rows.filter((_,j)=>j%stride===0).map(r=>[r[0],r[i]])
const level=(x,y)=>[[0,y],[x,y]]
const time='Time (s)'
const fixed=(y,xt,yt,caption,solid,extras={})=>({x:time,y,xt,yt,caption,solid,...extras})

export const concepts={
  response(){
    const tp=responseStats(.18,2.45).peak
    const y=t=>10*step(t,.18,2.45)
    return fixed('Altitude (m)',[0,2,4,6,8],[0,5,10,15,20],
      'The dashed line is the 10 m request. At ζ = 0.18 and ωₙ = 2.45 rad/s, the first peak is 5.63 m too high. Later peaks shrink as the motion dies away.',
      curve(8,y),{dash:level(8,10),mark:[tp,y(tp),'15.63 m']})
  },
  test(){
    const y=t=>80+firstOrder(t,.6,60,5,10)
    return fixed('Temperature (°C)',[0,65,130,195,260],[80,82,84,86,87],
      'After a 5 s delay, the temperature rises toward 86 °C. One time constant later, at 65 s, it has covered 63.2% of the 6 °C rise.',
      curve(260,y),{dash:level(260,86),mark:[65,y(65),'83.79 °C'],guide:true})
  },
  laplace(){
    const y=t=>2+20*Math.exp(-t/15)
    return fixed('Probe reading (°C)',[0,15,30,45,60,75],[0,5,10,15,20,25],
      'The pole at −1/15 s⁻¹ leaves 36.8% of the initial temperature difference after 15 s. The dashed line is the room temperature.',
      curve(75,y),{dash:level(75,2),mark:[15,y(15),'9.36 °C'],guide:true})
  },
  pid(){
    const run=ki=>col(cruise({kp:3,ki,kd:1}),1,5)
    return fixed('Speed (km/h)',[0,10,18,30,40],[80,84,88,92,96],
      'With integral action (solid), the car recovers to 90 km/h after the hill begins at 18 s. With only P and D (dashed), the same hill leaves a 4 km/h error.',
      run(.9),{dash:run(0),mark:[18,run(.9)[180][1],'Hill begins'],guide:true})
  },
  tuning(){
    const run=lambda=>col(heatLoop({k:.6,tau:60,delay:5,lambda,rule:'SIMC'}).rows,1).filter(([x])=>x<=120)
    return fixed('Temperature rise (°C)',[0,30,60,90,120],[0,.5,1,1.5],
      'The same SIMC rule targets a 1 °C rise. A 5 s response time (solid) gives a faster rise and more overshoot than 20 s (dashed). The heater delay is 5 s in both cases.',
      run(1),{dash:run(4)})
  },
  windup(){
    const run=protect=>col(belt({limit:65,protect}),4,3)
    return fixed('Stored integral effort (points)',[0,5,10,15,20,25,30],[0,200,400,600,800],
      'The drive cannot reach 100% speed. By the time the request falls to 40%, the unprotected integral (solid) has stored over 570 points. Clamping (dashed) prevents that buildup.',
      run(false),{dash:run(true),mark:[10,belt({limit:65,protect:false})[400][4],'Request falls'],guide:true})
  },
  fourier(){
    return fixed('Peak vibration (mm/s)',[0,20,40,60,80,100],[0,.4,.8,1.2,1.6],
      'At 1,200 rpm the shaft turns 20 times per second. Three blades pass the probe each turn. The taller line at 60 Hz is the blade-passage component.',
      [],{x:'Frequency (Hz)',stems:[[20,.4,'Shaft'],[60,1.2,'Blades']]})
  },
  sampling(){
    const cosine=f=>t=>Math.cos(2*Math.PI*f*t)
    return fixed('Position (normalized)',[0,.1,.2,.3,.4,.5],[-1.25,-1,0,1,1.25],
      'At 10 samples per second the dots belong to both curves. The 12 Hz motion (solid) and its 2 Hz alias (dashed) agree at every sample.',
      curve(.5,cosine(12)),{dash:curve(.5,cosine(2)),dots:curve(.5,cosine(2),5),yLabels:[-1,0,1]})
  },
  margins(){
    const m=loop({gain:3,lag:.4,delay:.2})
    return fixed('Loop phase (°)',[0,1,2,3,4],[-200,-180,-150,-120,-90],
      'At unity gain (2.24 rad/s), phase is about −157.4°. The vertical distance to the dashed −180° line is the phase margin, 22.6°. The left endpoint shows the low-frequency limit.',
      curve(4,m.phase),{x:'Angular frequency (rad/s)',dash:level(4,-180),mark:[m.wc,m.phase(m.wc),'Unity gain'],guide:true})
  },
  optimization(){
    const {points,best}=routeCosts({wage:6,price:.35})
    return fixed('Trip cost ($)',[20,40,60,80,90],[15,20,25,30,35,40,45],
      'At $0.35 per kWh and $6 per hour, refrigeration and labour make slow trips expensive. Drag raises the cost again at high speed. Of the integer speeds, 72 km/h costs least.',
      points,{x:'Speed (km/h)',mark:[...best,'72 km/h'],yLabels:[15,25,35,45]})
  },
  convex(){
    const {cost,best}=dispatch({demand:90,cap:50,a:1.5})
    return fixed('Electrical power (kW)',[30,36,40,45,50],[48,50,52,54,56],
      'The two chillers can meet 90 kW of demand with A anywhere from 30 to 50 kW. The curve bends upward, so the stationary point is the unique minimum. B takes the remaining 54 kW.',
      curve(20,x=>cost(x+30)).map(([x,y])=>[x+30,y]),{x:'Cooling from A (kW)',mark:[best,cost(best),'36 kW']})
  },
  mpc(){
    const {rows}=chamber({horizon:5,penalty:1})
    return fixed('Chamber temperature (°C)',[0,8,10,16,23,30,34],[18,20,22,24,26,28,30],
      'The dashed schedule rises to 26 °C at minute 10. A five-minute horizon makes the controller turn on at minute 8. The solid line joins the predicted one-minute temperatures.',
      col(rows,1),{x:'Time (min)',dash:[[0,20],[10,20],[10,26],[23,26],[23,20],[34,20]],mark:[8,20,'Heat on',-1],yLabels:[18,20,23,26,30]})
  },
  feedforward(){
    const r=exchanger({drop:6,ratio:.8,late:0})
    return fixed('Outlet change (°C)',[0,40,80,120,160],[-2.5,-2,-1,0,.5],
      'The inlet cools by 6 °C at 10 s. Correcting 80% of the expected loss immediately (solid) shrinks the dip to one fifth of the feedback-only dip (dashed).',
      col(r,1,4),{dash:col(r,2,4)})
  },
  cascade(){
    const r=cascade({loss:3,g:3,tv:4})
    return fixed('Bath temperature change (°C)',[0,30,60,90,120,150],[-1.2,-1,-.5,0,.2],
      'A supply disturbance cuts flow by 3 L/min in steady open loop. The inner flow controller (solid) corrects most of it before the bath cools. The single temperature loop (dashed) reacts later.',
      col(r,1,3),{dash:col(r,2,3)})
  },
  identification(){
    const r=synthetic({theta:8,tau:28,noise:.12}),m=identifyRecord(r)
    return fixed('Jacket outlet (°C)',[0,30,60,90,120,150,180,210],[55,56,57,58,59,60,61],
      'The simulated measurements fall after the valve opens at 20 s. The solid least-squares fit follows the trend. Opening the valve increases cooling, so the gain is negative.',
      m.predicted.map((v,i)=>[i,v]),{dots:col(r,2),xtLabels:[0,30,60,120,180,210]})
  },
  state(){
    const r=dolly({mass:2,drag:2,force:3})
    return fixed('Position (m)',[0,2,4,6,8],[0,1,2,3,4],
      'The push ends at 2 s. The dolly is only 1.70 m down the rail, but it still has speed. Drag brings it to rest asymptotically at 3 m.',
      col(r,1).filter(([x])=>x<=8),{dash:level(8,3),mark:[2,r[100][1],'Release',-1],guide:true})
  },
  kalman(){
    const r=coldRoom({q:.1,r:1})
    return fixed('Temperature (°C)',[0,15,26,45,60,75],[-1,0,2,4,6,8,9],
      'Each dot is a noisy probe reading. The estimate (solid) follows the jump at sample 26 over several updates. Here the assumed process and sensor variances are 0.1 and 1 °C².',
      col(r,3),{x:'Sample',dots:col(r,2),yLabels:[0,2,4,6,8]})
  },
  robust(){
    const pm=gain=>d=>loop({gain,delay:d,lag:.4}).pm
    const path=k=>curve(.12,d=>pm(k)(.15+d)).map(([x,y])=>[.15+x,y])
    return fixed('Phase margin (°)',[.15,.18,.21,.24,.27],[0,10,20,30,40,50,60],
      'The two gain limits bound the allowed margins. At the highest gain (solid) and longest delay, only 10.1° remains. The dashed curve uses the lowest gain.',
      path(3.25),{x:'Delay (s)',dash:path(1.75),mark:[.27,pm(3.25)(.27),'10.1°',-1]})
  }
}

const rounded=n=>Number(n.toFixed(2))
const label=n=>String(n).replace('-','−')
function plate(c,compact){
  const w=compact?340:560,h=compact?218:240,left=compact?38:46,top=28,bottom=h-46,right=w-19
  const scale=(ticks,a,b)=>v=>rounded(a+(b-a)*(v-ticks[0])/(ticks.at(-1)-ticks[0]))
  const x=scale(c.xt,left,right),y=scale(c.yt,bottom,top)
  const path=(d,width=1,dash='')=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-dasharray="${dash||'none'}"/>`
  const text=(x,y,s,anchor='middle',bold=false)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-weight="${bold?610:440}">${s}</text>`
  const line=(pts,width=2,dash)=>pts?.length?path('M'+pts.map(([a,b])=>[x(a),y(b)].join(' ')).join('L'),width,dash):''
  const dot=(a,b,r=3.4)=>`<circle cx="${x(a)}" cy="${y(b)}" r="${r}"/>`
  function marker([a,b,s,side=a>c.xt.at(-1)*.62?-1:1]){
    const yLabel=y(b)-12
    return (c.guide?path(`M${x(a)} ${y(b)}V${bottom}`,1,'2 4'):'')+
      dot(a,b)+`<g class="ink-note">${text(x(a)+side*6,yLabel,s,side<0?'end':'start',true)}</g>`
  }
  return `<svg class="${compact?'narrow':'wide'}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    ${text(left,15,c.y,'start',true)}${text((left+right)/2,h-3,c.x,'middle',true)}
    ${path(`M${left} ${top}V${bottom}H${right}`,1.25)}
    ${(c.xtLabels??c.xt).map(v=>path(`M${x(v)} ${bottom}v5`)+text(x(v),bottom+23,label(v))).join('')}
    ${(c.yLabels??c.yt).map(v=>path(`M${left} ${y(v)}h-5`)+text(left-8,y(v)+4,label(v),'end')).join('')}
    ${line(c.dash,1.5,'6 5')}
    ${c.dots?`<g opacity="${c.dots.length>20?.57:1}">${c.dots.map(([a,b])=>dot(a,b,c.dots.length>20?2:3.6)).join('')}</g>`:''}
    ${line(c.solid)}
    ${(c.stems??[]).map(p=>path(`M${x(p[0])} ${bottom}V${y(p[1])}`,2)+marker(p)).join('')}
    ${c.mark?marker(c.mark):''}
  </svg>`
}
export function conceptFigure(id){
  const c=concepts[id]()
  return `<figure class="concept">${plate(c,false)}${plate(c,true)}<figcaption>${c.caption}</figcaption></figure>`
}
