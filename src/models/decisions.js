export function spectrum(samples,rate) {
  // One-sided peak amplitudes. DC and the even-length Nyquist bin stand alone.
  const n=samples.length
  const bins=[]
  for(let k=0;k<=Math.floor(n/2);k++) {
    let re=0,im=0
    for(let j=0;j<n;j++) {
      const angle=2*Math.PI*j*k/n
      re+=samples[j]*Math.cos(angle)
      im-=samples[j]*Math.sin(angle)
    }
    bins.push([k*rate/n,Math.hypot(re,im)/n*(k===0 || k===n/2?1:2)])
  }
  return bins
}

export function alias(f,rate){
  return Math.abs(f-Math.round(f/rate)*rate)
}

export function delivery({speed,wage,price}) {
  // 100 km, constant speed. All coefficients belong to this example.
  const travel=100/speed
  const energy=8+.003*speed*speed+5*travel
  const cost=price*energy+wage*travel
  return {travel,energy,cost}
}
export function routeCosts(p){
  const points=Array.from({length:71},(_,j)=>[20+j,delivery({...p,speed:20+j}).cost])
  const best=points.reduce((a,b)=>b[1]<a[1]?b:a)
  return {points,best}
}

export function dispatch({demand,cap,a}) {
  // qA + qB = demand with a convex quadratic cost and box constraints.
  const lo=Math.max(0,demand-60), hi=Math.min(cap,demand)
  const free=demand/(1+a)
  const cost=x=>(a*x*x+(demand-x)**2)/100
  const best=lo<=hi ? Math.max(lo,Math.min(free,hi)) : null
  return {lo,hi,free,best,cost}
}

export function targetAt(j){return j<10 ? 20 : j<23 ? 26 : 20}
export function plan(y,previous,j,horizon,penalty) {
  // Enumerate every binary plan. Earliest stage is the least significant bit.
  let best=Infinity, choice=0
  for(let seq=0;seq<2**horizon;seq++){
    let temp=y, last=previous, cost=0
    for(let k=0;k<horizon;k++){
      const on=(seq>>k)&1
      temp=.8*temp+4+2*on
      cost+=(temp-targetAt(j+k+1))**2+penalty*(on-last)**2
      last=on
    }
    if(cost<best){best=cost; choice=seq&1}
  }
  return choice
}
export function chamber({horizon,penalty}){
  let temp=20,prev=0,changes=0,error=0
  const rows=[]
  for(let j=0;j<=34;j++){
    error+=Math.abs(temp-targetAt(j))
    const u=j===34?prev:plan(temp,prev,j,horizon,penalty)
    rows.push([j,temp,targetAt(j),u])
    changes+=Number(u!==prev)
    prev=u
    temp=.8*temp+4+2*u
  }
  return {rows,changes,error}
}
