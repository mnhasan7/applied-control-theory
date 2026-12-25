// Each heat-balance model uses deviations from the initial equilibrium.
export function exchanger({drop,ratio,late}){
  const dt=.1,rows=[]
  let y=0,i=0,base=0,baseI=0
  for(let j=0;j<=1600;j++){
    const t=j*dt,d=t>=10?-drop:0
    const ff=t>=10+late?ratio*drop/.5:0
    const u=-2*y+i+ff,plain=-2*base+baseI
    rows.push([t,y,base,u])
    i-=dt*y/15
    baseI-=dt*base/15
    y+=(-Math.expm1(-dt/30))*(.5*u+d-y)
    base+=(-Math.expm1(-dt/30))*(.5*plain+d-base)
  }
  return rows
}

export function cascade({loss,g,tv}){
  const dt=.01,rows=[]
  let y=0,q=0,s=0,i=0,yBase=0,qBase=0,iBase=0
  for(let j=0;j<=15000;j++){
    const d=j<1000?0:-loss,r=-1.5*y+i,u=g*(r-q)+s,plain=-1.5*yBase+iBase
    if(j%10===0)rows.push([j*dt,y,yBase,q,qBase,u])
    i-=.05*dt*y
    iBase-=.05*dt*yBase
    s+=dt*(g/tv)*(r-q)
    y+=dt*(q-y)/30
    yBase+=dt*(qBase-yBase)/30
    q+=dt*(u+d-q)/tv
    qBase+=dt*(plain+d-qBase)/tv
  }
  return rows
}

export function dolly({mass,drag,force}){
  const dt=.02,r=drag/mass,rows=[]
  let pos=0,v=0
  for(let j=0;j<=600;j++){
    const F=j<100?force:0
    rows.push([j*dt,pos,v,F])
    // Exact solution over one constant-force interval.
    const vInf=F/drag,a=-Math.expm1(-r*dt)
    pos+=vInf*dt+(v-vInf)*a/r
    v+=(vInf-v)*a
  }
  return rows
}

// Repeat the same noise realization when a learner changes a design assumption.
function gaussian(){
  let state=591
  const next=()=>((state=Math.imul(state,1664525)+1013904223>>>0)+.5)/4294967296
  return ()=>Math.sqrt(-2*Math.log(next()))*Math.cos(2*Math.PI*next())
}
export function filterStep(x,p,z,q,r){
  const prior=p+q,gain=prior/(prior+r)
  return {x:x+gain*(z-x),p:(1-gain)*prior,gain}
}
export function coldRoom({q,r}){
  const normal=gaussian(),rows=[]
  let x=2,p=1
  for(let i=1;i<=75;i++){
    const truth=i<26?2:6,z=truth+normal()
    const updated=filterStep(x,p,z,q,r)
    x=updated.x;p=updated.p
    rows.push([i,truth,z,x,p,updated.gain])
  }
  return rows
}

export function synthetic({theta,noise,tau}){
  const normal=gaussian()
  return Array.from({length:211},(_,t)=>[
    t,t<20?40:48,60-4*(1-Math.exp(-Math.max(0,t-20-theta)/tau))+noise*normal()
  ])
}
