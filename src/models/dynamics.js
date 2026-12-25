// Canonical continuous-time responses, in deviation variables unless noted.
export function step(t, zeta, wn) {
  if (t <= 0) return 0
  const x = wn*t
  if (zeta === 1) return 1-(1+x)*Math.exp(-x)
  if (zeta < 1) {
    const b = Math.sqrt(1-zeta*zeta)
    return 1-Math.exp(-zeta*x)*(Math.cos(b*x)+zeta/b*Math.sin(b*x))
  }
  const b = Math.sqrt(zeta*zeta-1)
  return 1-((zeta+b)*Math.exp((-zeta+b)*x)-(zeta-b)*Math.exp((-zeta-b)*x))/(2*b)
}

export function responseStats(z,wn) {
  // Find the last extremum outside the 2% band, then bisect its return.
  const b = Math.sqrt(Math.max(0,1-z*z))
  const decay = b ? Math.PI*z/b : Infinity
  const n = Math.max(0, Math.ceil(Math.log(50)/decay)-1)
  let lo = n ? n*Math.PI/(wn*b) : 0
  let hi = b ? Math.min((n+1)*Math.PI/(wn*b),lo+10/(wn*z)) : (10+10*z)/wn
  for(let i=0;i<50;i++){
    const mid = (lo+hi)/2
    if(Math.abs(step(mid,z,wn)-1)>.02)lo=mid
    else hi=mid
  }
  return { overshoot:100*Math.exp(-decay),settling:hi,peak:b?Math.PI/(wn*b):Infinity }
}

export function firstOrder(t,k,tau,delay,du) {
  return t<=delay ? 0 : -k*du*Math.expm1(-(t-delay)/tau)
}

// Error uses the same units as y. Gains are in parallel form.
// Conditional integration freezes I only if the error pushes farther into a limit.
function clamp(v,lo,hi){ return Math.min(hi,Math.max(lo,v)) }
export function integrate(i,change,drive,lo,hi,protect) {
  if(protect && ((drive>=hi && change>0) || (drive<=lo && change<0)))return i
  return i+change
}

export function cruise({kp,ki,kd}) {
  // Linearized about 80 km/h, with a 0.5 s actuator lag and 5 s vehicle lag.
  const dt=.02, rows=[]
  let speed=80,drive=0,integral=0,prior=80,slope=0
  const alpha = Math.exp(-dt/.15)
  for(let j=0;j<=2000;j++){
    const t=j*dt, hill=t>=18 ? 6 : 0, e=90-speed
    slope = alpha*slope+(1-alpha)*(speed-prior)/dt
    const u = kp*e+integral-kd*slope
    const request=clamp(u,-20,30)
    rows.push([t,speed,request])
    integral=integrate(integral,ki*dt*e,u,-20,30,true)
    prior=speed
    speed+=dt*(80+drive-hill-speed)/5
    drive+=dt*(request-drive)/.5
  }
  return rows
}

export function tune({k,tau,delay,lambda,rule}) {
  const tc=lambda*delay
  const kc=tau/(k*(tc+delay))
  const ti=rule==='SIMC'?Math.min(tau,4*(tc+delay)):tau
  return {kc,ti,ki:kc/ti,tc}
}

export function heatLoop(p) {
  const {kc,ki}=tune(p)
  const {k,tau,delay}=p
  // Exact ZOH process update. Use an integer number of samples per dead time.
  const lag=Math.max(30,Math.ceil(50*delay/tau))
  const dt=delay/lag, gain=-Math.expm1(-dt/tau)
  const horizon = Math.max(4*tau,8*(p.lambda+1)*delay)
  const n=Math.ceil(horizon/dt), commands=[], rows=[]
  let y=0, integral=0, peak=0, iae=0
  for(let j=0;j<=n;j++){
    const e=1-y, u=kc*e+integral
    commands.push(u)
    if(j%Math.max(1,Math.floor(n/850))===0 || j===n)rows.push([j*dt,y,u])
    peak=Math.max(y,peak)
    if(j<n)iae+=Math.abs(e)*dt
    integral+=dt*ki*e
    y+=gain*(k*(commands[j-lag]??0)-y)
  }
  return {rows,peak,iae}
}

export function belt({limit,protect}) {
  // First-order drive in percent of rated speed. A short unreachable request.
  const dt=.025, rows=[]
  let y=0,i=0
  for(let j=0;j<=1200;j++){
    const t=dt*j, target=t<10?100:40, e=target-y
    const u=2*e+i, bounded=clamp(u,0,limit)
    rows.push([t,y,target,bounded,i])
    i=integrate(i,dt*1.2*e,u,0,limit,protect)
    y+=(-Math.expm1(-dt/2))*(bounded-y)
  }
  return rows
}

// Open loop L(s) = K exp(-D s) / (s (1 + T s)), unity negative feedback.
export function loop({gain,lag,delay}) {
  const magnitude=w=>20*Math.log10(gain/(w*Math.hypot(1,w*lag)))
  const phase=w=>-90-(Math.atan(w*lag)+w*delay)*180/Math.PI
  const wc=Math.sqrt(2*gain*gain/(1+Math.hypot(1,2*gain*lag)))
  return {magnitude,phase,wc,pm:180+phase(wc)}
}
