import test from 'node:test'
import assert from 'node:assert/strict'
import {step, responseStats, firstOrder, cruise, tune, heatLoop, belt, loop} from '../src/models/dynamics.js'
import {spectrum,alias,delivery,routeCosts,dispatch,plan,chamber} from '../src/models/decisions.js'
import {lessons,search} from '../src/catalog.js'
import {chapters,sources} from '../src/chapters/index.js'
import labs,{defaults} from '../src/labs.js'
import {csv} from '../src/simulator.js'
import {identify} from '../src/worksheet.js'

function near(actual,want,tol=1e-9){
  assert.ok(Math.abs(actual-want)<tol,actual+' differs from '+want)
}
test('every catalog entry has a lesson, simulation, story and reading',()=>{
  const ids=lessons.map(l=>l.id).sort()
  assert.deepEqual(ids,Object.keys(chapters).sort())
  assert.deepEqual(ids,Object.keys(labs).sort())
  for(const id of ids){
    const c=chapters[id]
    assert.ok(c.opening.length>20&&c.insight.length>20)
    assert.ok(c.sources.length && c.sources.every(s=>sources[s]?.[1].startsWith('https://')))
  }
  assert.equal(search('PID tuning')[0].id,'tuning')
  assert.equal(search('missing-topic').length,0)
  assert.equal(search('step test')[0].id,'test')
})
test('second order step at critical damping and at a known first peak',()=>{
  near(step(1,1,1),1-2/Math.E)
  near(step(Math.PI/Math.sqrt(.75),.5,1),1.1630335348)
  near(responseStats(.5,1).overshoot,16.30335348,1e-7)
  near(responseStats(.7,2.45).settling,2.4403234,1e-6)
  near(responseStats(1,1).settling,5.8339217,1e-6)
})
test('settling time is the last return to the 2% band across the full slider',()=>{
  for(let i=8;i<=150;i++){
    const z=i/100, w=2.45
    const {settling:t,peak,overshoot}=responseStats(z,w)
    near(Math.abs(step(t,z,w)-1),.02)
    assert.ok(Math.abs(step(t-.000001,z,w)-1)>.02)
    for(let j=1;j<=500;j++)assert.ok(Math.abs(step(t+j*.01,z,w)-1)<.0200001)
    if(z<1)near(step(peak,z,w),1+overshoot/100)
    else assert.equal(overshoot,0)
  }
})
test('step-test gain and delay are independent of the 63.2% time constant',()=>{
  near(firstOrder(5,.6,60,5,10),0)
  near(firstOrder(65,.6,60,5,10),6*(1-1/Math.E))
  near(firstOrder(65,.6,60,5,20),12*(1-1/Math.E))
  near(firstOrder(2000,.6,60,5,10),6)
  const cold=labs.laplace.run(defaults(labs.laplace))
  assert.equal(cold.stats['At 15 s'],'9.36 °C')
})
test('step worksheet accepts falling responses and rejects undefined estimates',()=>{
  const readings={u0:30,u1:40,y0:80,y1:86,delay:5,cross:65}
  const fit=identify(readings)
  near(fit.target,83.792723,1e-6)
  near(fit.k,.6)
  near(fit.tau,60)
  near(identify({...readings,y1:74}).k,-.6)
  near(identify({...readings,u1:20,y1:74}).k,.6)
  for(const invalid of [{u1:30},{y1:80},{delay:-1},{cross:4},{delay:NaN}]){
    assert.ok(identify({...readings,...invalid}).error)
  }
})
test('proportional offset after the hill and integral disturbance rejection',()=>{
  near(cruise({kp:3,ki:0,kd:0}).at(-1)[1],86,.0001)
  const loop=cruise(defaults(labs.pid))
  near(loop.at(-1)[1],90,.01)
  near(loop.at(-1)[2],16,.01)
  assert.ok(loop.every(row=>row[2]>=-20 && row[2]<=30))
})
test('SIMC integral cap, time conversion, dead time and identical settings',()=>{
  const p=defaults(labs.tuning)
  assert.deepEqual(tune(p),{kc:10,ti:40,ki:.25,tc:5})
  near(tune({...p,rule:'IMC'}).ki,1/6)
  assert.deepEqual(tune({...p,lambda:3}),tune({...p,lambda:3,rule:'IMC'}))
  const out=heatLoop(p)
  assert.ok(out.rows.every(([t,y])=>t>5||y===0))
  near(out.rows.at(-1)[1],1,.001)
  near(out.peak,1.116,.001)
})
test('conditional integration releases the conveyor at the request cut',()=>{
  const off=belt({limit:65,protect:false}),on=belt({limit:65,protect:true})
  assert.ok(off[400][4]>500 && off[400][3]===65)
  assert.ok(on[400][4]===0 && on[400][3]===0)
  near(on.at(-1)[1],40,.001)
})
test('Fourier amplitude normalization handles DC, Nyquist and interior tones',()=>{
  const s=Array.from({length:64},(_,n)=>2+.6*Math.sin(2*Math.PI*5*n/64)+(-1)**n*.3)
  const spec=spectrum(s,128)
  near(spec[0][1],2)
  near(spec[32][1],.3)
  near(spec[5][0],10)
  near(spec[5][1],.6)
  const fan=labs.fourier.run(defaults(labs.fourier)).plots[0].series[0].pts
  near(fan[20][1],.4)
  near(fan[60][1],1.2)
})
test('aliased and true cosines agree at every frame',()=>{
  for(let f=1;f<=18;f++)for(let rate=4;rate<=48;rate++){
    const low=alias(f,rate)
    assert.ok(low<=rate/2)
    for(let j=0;j<rate;j++)near(Math.cos(2*Math.PI*f*j/rate),Math.cos(2*Math.PI*low*j/rate))
  }
})
test('extra delay exhausts phase margin without shifting crossover',()=>{
  const p=defaults(labs.margins),a=loop(p)
  near(a.magnitude(a.wc),0)
  near(a.wc,Math.sqrt(5))
  const b=loop({...p,delay:p.delay+a.pm*Math.PI/180/a.wc})
  near(a.wc,b.wc)
  near(b.phase(a.wc),-180)
  assert.ok(loop({...p,delay:.4}).pm<0)
})
test('integer trip optimum agrees with continuous minimum and neighbouring speeds',()=>{
  for(const price of [.1,.35,1])for(const wage of [0,6,30]){
    const v=Math.min(90,Math.max(20,Math.cbrt((500*price+100*wage)/(.006*price))))
    const costs=[Math.floor(v),Math.ceil(v)].map(speed=>delivery({speed,wage,price}).cost)
    near(routeCosts({wage,price}).best[1],Math.min(...costs))
  }
})
test('dispatch handles interior, binding, singleton and infeasible cases',()=>{
  const p=defaults(labs.convex)
  near(dispatch(p).best,36)
  near(dispatch(p).cost(36),48.6)
  near(dispatch({...p,cap:30}).best,30)
  near(dispatch({...p,cap:32,a:.5}).best,32)
  near(dispatch({...p,cap:35,a:3}).best,30)
  assert.equal(dispatch({...p,cap:25}).best,null)
})
test('predictive controller uses the next target and chooses the first move',()=>{
  assert.equal(plan(20,0,8,1,1),0)
  assert.equal(plan(20,0,9,1,1),1)
  const short=chamber({horizon:1,penalty:1}),long=chamber({horizon:5,penalty:1})
  assert.equal(long.rows.find(r=>r[3])[0],8)
  assert.ok(short.error>long.error)
  for(const [t,y,,u] of long.rows.slice(0,-1))near(long.rows[t+1][1],.8*y+4+2*u)
})
test('all control corners and defaults give finite plots, labelled results and CSV columns',()=>{
  for(const [id,lab] of Object.entries(labs)){
    const inputs=lab.controls.reduce((rows,c)=>rows.flatMap(r=>(c.options||[c.min,c.max]).map(v=>({...r,[c.key]:v}))),[{}])
    inputs.push(defaults(lab))
    for(const p of inputs){
      const out=lab.run(p)
      assert.doesNotMatch(JSON.stringify([out.stats,out.finding]),/undefined|NaN|Infinity/,id)
      for(const plot of out.plots){
        assert.ok(plot.x && plot.y && plot.series.length)
        for(const s of plot.series)assert.ok(s.pts.length && s.pts.every(pair=>pair.every(Number.isFinite)),id)
      }
    }
    const p=defaults(lab),plots=lab.run(p).plots
    const lines=csv(id,p,plots).split('\r\n')
    assert.equal(lines.length,1+plots.flatMap(x=>x.series).reduce((n,s)=>n+s.pts.length,0))
    assert.ok(lines.every(row=>row.split('","').length===lines[0].split('","').length))
  }
})
