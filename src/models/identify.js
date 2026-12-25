const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
function median(a){
  const b=[...a].sort((x,y)=>x-y)
  return (b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])/2
}
const rms=a=>Math.sqrt(mean(a.map(x=>x*x)))
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))

// Propagate a unit-gain first order lag. Each sample is held until the
// next timestamp. Split an integration interval at every delayed input edge.
export function propagate(t,u,tau,delay,out=new Float64Array(t.length)){
  let state=0,prior=t[0],j=0,level=0
  out[0]=0
  for(let i=1;i<t.length;i++){
    while(j<t.length&&t[j]+delay<=t[i]){
      const edge=t[j]+delay
      state+=(level-state)*(-Math.expm1(-(edge-prior)/tau))
      prior=edge
      level=u[j++]
    }
    state+=(level-state)*(-Math.expm1(-(t[i]-prior)/tau))
    prior=t[i]
    out[i]=state
  }
  return out
}

export function identifyRecord(rows,initial=null){
  const n=rows.length
  if(n<12)throw Error('A fit needs at least 12 samples.')
  const t=rows.map(r=>r[0]),u=rows.map(r=>r[1]),y=rows.map(r=>r[2])
  const intervals=t.slice(1).map((v,i)=>v-t[i])
  if(intervals.some(dt=>!(dt>0)))throw Error('Time must increase strictly.')
  const dt=median(intervals)
  if(initial&&![initial.input,initial.output].every(x=>Number.isFinite(x)&&Math.abs(x)<=1e12))
    throw Error('Enter both known starting values in the same units as the record.')
  const left=initial?initial.input:median(u.slice(0,3)),right=median(u.slice(-3))
  const shift=right-left
  if(Math.abs(shift)<1e-12*Math.max(1,Math.abs(left),Math.abs(right)))throw Error('The input has no sustained step. Select a single change. If the step occurred exactly at the first row, enter the known starting values.')
  const edge=initial?0:u.findIndex(v=>(v-left)/shift>=.5)
  if(!initial&&(edge<3||edge>n-8))throw Error('Include at least three samples before the step and eight from the step onward.')
  const u0=initial?initial.input:mean(u.slice(0,edge)),u1=mean(u.slice(edge))
  const du=u1-u0,dev=u.map((v,i)=>(v-(i<edge?u0:u1))/du)
  if(!Number.isFinite(rms(dev))||rms(dev)>.07||dev.some(x=>Math.abs(x)>.24))
    throw Error('The input does not hold a single step. Check the actuator column or narrow the row range to two steady levels.')
  const y0=initial?initial.output:mean(y.slice(0,edge))
  const tail=Math.max(3,Math.floor((n-edge)*.14))
  const dy=mean(y.slice(-tail))-y0
  const noise=initial?0:rms(y.slice(0,edge).map(v=>v-y0))
  if(Math.abs(dy)<=Math.max(1e-12*Math.max(1,Math.abs(y0)),3*noise))
    throw Error('No clear output change above the baseline variation. Check the signal and select a longer, steady record.')
  const normalized=u.map(v=>(v-u0)/du)
  const obs=y.map(v=>(v-y0)/dy),z=mean(obs)
  const ss=obs.reduce((s,v)=>s+(v-z)**2,0)
  const duration=t.at(-1)-t[edge]
  const crossing=f=>t[obs.findIndex((v,i)=>i>=edge&&v>=f)]-t[edge]
  const approx63=crossing(.63212056),approx28=crossing(.28346869)
  const minTau=dt*.1,maxTau=duration*4,maxDelay=duration*.95
  const scratch=new Float64Array(n)
  let best
  // A known initial condition fixes the intercept. Otherwise fit it along
  // with the slope. Only actual observations contribute to the fit scores.
  const center=initial?0:z
  function trial(tau,delay){
    tau=clamp(tau,minTau,maxTau)
    delay=clamp(delay,0,maxDelay)
    propagate(t,normalized,tau,delay,scratch)
    let sx=0,xx=0,xy=0
    for(let i=0;i<n;i++){
      const x=scratch[i]
      sx+=x;xx+=x*x;xy+=x*(obs[i]-center)
    }
    const denominator=initial?xx:xx-sx*sx/n
    if(denominator<1e-12)return
    const slope=xy/denominator,offset=initial?0:z-slope*sx/n
    let sse=0
    for(let i=0;i<n;i++)sse+=(obs[i]-offset-slope*scratch[i])**2
    if(!best||sse<best.sse)best={tau,delay,slope,offset,sse}
  }
  const guess=Math.max(minTau,1.5*(approx63-approx28))
  trial(guess,approx63-guess)
  // A logarithmic time-constant grid and a denser delay grid near zero.
  for(let a=0;a<=14;a++)for(let b=0;b<=14;b++)
    trial(minTau*(maxTau/minTau)**(a/14),maxDelay*(b/14)**2)
  if(!best||!Number.isFinite(best.sse))throw Error('The selected record cannot support a finite fit.')
  let h=.45,d=Math.min(duration/8,Math.max(best.tau*.6,dt))
  for(let j=0;j<68 && h>1e-7;j++){
    const base=best
    for(const a of [-1,0,1])for(const b of [-1,0,1])if(a||b)trial(base.tau*Math.exp(a*h),base.delay+b*d)
    if(best===base){h*=.5;d*=.5}
  }
  const {tau,delay,slope,offset,sse}=best
  const gain=dy*slope/du,bias=y0+offset*dy
  const predicted=Array.from(propagate(t,normalized,tau,delay),v=>bias+gain*du*v)
  const residual=y.map((v,i)=>v-predicted[i])
  const r2=1-sse/ss,rmse=rms(residual)
  const problems=[],warnings=[]
  if(![gain,bias,tau,delay,r2,rmse].every(Number.isFinite)||slope<=0)throw Error('No consistent step response was found.')
  if(r2<.90||rmse/Math.abs(dy)>.1)problems.push('The model misses too much of the observed change. Check for oscillation, drift or a second disturbance.')
  // A long quiet tail can mask a pronounced inverse response or overshoot
  // in the global R². Inspect local averages relative to the noise floor.
  const tolerance=Math.max(.15,3*noise/Math.abs(dy))
  for(let j=edge+2;j<n;j++){
    const level=(obs[j]+obs[j-1]+obs[j-2])/3
    if(level < -tolerance || level > 1+tolerance){
      problems.push('The output moves outside the two plateaus. A single stable lag cannot explain this excursion.')
      break
    }
  }
  if(duration-delay<3*tau || Math.abs(mean(obs.slice(-tail))-mean(obs.slice(-2*tail,-tail)))>.12)
    problems.push('A final plateau is missing. Include at least three time constants after the delay and a steady tail.')
  const start=Math.max(0,edge-1)
  const sample=Math.max(dt,intervals[start])
  if(tau<3*dt)problems.push('Fewer than three typical intervals span one time constant. Use a faster log.')
  if(Math.max(...intervals.slice(start).filter((v,i)=>t[start+i]<t[edge]+delay+2*tau))>tau*.55)
    problems.push('A large sampling gap obscures the step or early response.')
  if(Math.abs(offset)>.09)problems.push('The fitted starting value disagrees with the baseline. Check time alignment and initial drift.')
  if(initial){
    warnings.push('The fit assumes a step at the first timestamp from the values you supplied. This file cannot verify initial steadiness or baseline noise.')
    if(Math.abs(obs[0])>.09)problems.push('The first measurement disagrees with the starting value by more than 9% of the observed change. Check the baseline and step time.')
  }
  if(delay<.99*sample)warnings.push('The delay is below the sampling resolution. Delay-sensitive Ziegler–Nichols gains are withheld.')
  if(noise>Math.abs(dy)*.045)warnings.push('Baseline noise is visible. Derivative action can amplify it.')
  if(delay>tau)warnings.push('Delay exceeds the lag. Check sensitivity to delay error before interpreting fast tunings.')
  return {gain,bias,tau,delay,edge,stepTime:t[edge],dt,sample,du,dy,u0,u1,predicted,residual,rmse,r2,problems,warnings}
}
