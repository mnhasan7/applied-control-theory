export function tuningRules(model,factor=2){
  const {tau:T,gain:K,delay:L,sample}=model
  // Avoid making an unresolved delay an arbitrarily fast design target.
  const floor=Math.max(sample,.1*T,L)
  const lambda=factor*floor
  const rule=(name,style,kc,ti,td=0)=>({name,style,kc,ti,td,ki:kc/ti,kd:kc*td})
  const rules=[
    rule('IMC PID','line',(T+.5*L)/(K*(lambda+.5*L)),T+.5*L,T*L/(2*T+L)),
    rule('SIMC PI','alt',T/(K*(lambda+L)),Math.min(T,4*(lambda+L)))
  ]
  const zn=L>=.99*sample && L>=.01*T
  if(zn)rules.push(rule('Z–N PID','third',1.2*T/(K*L),2*L,.5*L))
  return {lambda,rules,zn}
}

// Exact convolution for a fractional delay under zero-order hold. If
// L/dt = m + f, the older command persists over the first f of a tick.
export function simulateRule(model,rule,settings,seconds,dt){
  const {gain,tau,delay}=model
  const {kc,ki,kd,td}=rule
  const {scenario,amplitude,limit}=settings
  const setpoint=scenario==='load'?0:amplitude
  const disturbance=scenario==='load'?amplitude/gain:0
  const n=Math.ceil(seconds/dt),history=new Float64Array(n+1)
  const m=Math.floor(delay/dt),f=delay/dt-m
  const first=-Math.expm1(-f*dt/tau),second=-Math.expm1(-(1-f)*dt/tau)
  const alpha=td?Math.exp(-10*dt/td):0
  let output=0,previous=0,integral=0,derivative=0,peak=0,effort=0,iae=0,lastOutside=-1,clipped=false
  const response=[],command=[]
  const stride=Math.max(1,Math.floor(n/1800))
  for(let j=0;j<=n;j++){
    const t=j*dt,error=setpoint-output
    derivative=alpha*derivative+(1-alpha)*(output-previous)/dt
    previous=output
    const request=kc*error+integral-kd*derivative
    const applied=Math.min(limit,Math.max(-limit,request))
    if(applied!==request)clipped=true
    const delta=ki*error*dt
    if((request<limit||delta<=0)&&(request>-limit||delta>=0))integral+=delta
    history[j]=applied+disturbance
    peak=Math.max(peak,scenario==='load'?Math.abs(output):Math.sign(amplitude)*output)
    effort=Math.max(effort,Math.abs(applied))
    if(j<n)iae+=Math.abs(error)*dt
    if(Math.abs(error)>.02*Math.abs(amplitude))lastOutside=j
    if(!Number.isFinite(request)||Math.abs(output/amplitude)>20)
      return {...rule,failed:true,response:[],command:[]}
    if(j%stride===0||j===n){response.push([t,output]);command.push([t,applied])}
    output+=first*(gain*(history[j-m-1]??0)-output)
    output+=second*(gain*(history[j-m]??0)-output)
  }
  const settled=lastOutside<n-1?(lastOutside+1)*dt:null
  return {...rule,response,command,settled,peak,overshoot:100*Math.max(0,peak/Math.abs(amplitude)-1),effort,iae,clipped}
}

export function compare(model,{factor=2,scenario='step',amplitude=1,limit=Infinity}={}){
  if(model.problems?.length)throw Error('Resolve the model-fit issues before comparing settings.')
  if(!(Number.isFinite(amplitude)&&amplitude!==0&&limit>0&&factor>=1&&factor<=6))throw Error('Enter a nonzero change, positive command limit and λ multiplier between 1 and 6.')
  const {lambda,rules,zn}=tuningRules(model,factor)
  const {tau,delay}=model
  const seconds=Math.max(8*tau,12*(lambda+delay))
  const minScale=Math.min(tau,lambda,zn?delay:Infinity)
  const dt=Math.max(seconds/120000,minScale/60)
  if(dt>minScale/8)throw Error('The delay and lag are too far apart for a reliable comparison at this resolution.')
  const runs=rules.map(rule=>simulateRule(model,rule,{scenario,amplitude,limit},seconds,dt))
  // A load enters at the plant input, so its steady cancellation has the opposite sign.
  const required=(scenario==='load'?-amplitude:amplitude)/model.gain
  return {runs,lambda,zn,dt,required,limit,seconds:Math.ceil(seconds/dt)*dt}
}
