import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseRecord,selectRecord,sampleCSV} from '../src/models/record.js'
import {identifyRecord,propagate} from '../src/models/identify.js'
import {compare,tuningRules,simulateRule} from '../src/models/compare.js'
import {comparisonCSV,comparisonTable} from '../src/studio.js'
import {crane,fourierTip,alternatives} from '../src/art/alternatives.js'
import {hero,field} from '../src/art/response-field.js'
import {figure} from '../src/art/figures.js'
import {swatch} from '../src/plot.js'
import {dolly,filterStep,exchanger,cascade,coldRoom} from '../src/models/advanced.js'
import {loop} from '../src/models/dynamics.js'
import {derivations,worked,leadEquation} from '../src/math.js'
import {diagram} from '../src/diagrams.js'
import {lessons} from '../src/catalog.js'
import {concepts,conceptFigure} from '../src/concepts.js'
const check=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,String(a)+' ≠ '+b)
const fixture=(name)=>readFileSync(new URL('../examples/'+name+'.csv',import.meta.url),'utf8')
const selected=txt=>{const record=parseRecord(txt);return selectRecord(record,record)}
const sample=identifyRecord(selected(sampleCSV()))
const cooling=identifyRecord(selected(fixture('cooling')))

test('heater comparison reproduces the published engineering tradeoff',()=>{
  const result=compare(sample)
  assert.deepEqual(result.runs.map(r=>[r.iae.toFixed(2),r.overshoot.toFixed(2),r.settled.toFixed(1),r.effort.toFixed(2)]),
    [['21.80','1.33','51.4','3.83'],['24.03','0.00','62.6','2.91'],['20.93','60.88','78.5','12.73']])
  assert.match(comparisonTable(result,false),/also overshoots/)
})

test('steady actuator requirement respects plant sign, disturbance direction and equality',()=>{
  for(const m of [sample,cooling])for(const scenario of ['load','step'])for(const amplitude of [1,-1]){
    const load=scenario==='load',required=(load?-amplitude:amplitude)/m.gain
    for(const limit of [Math.abs(required),Math.abs(required)*.99]){
      const result=compare(m,{scenario,amplitude,limit})
      check(result.required,required)
      assert.equal(comparisonTable(result,load).includes('prevents zero'),limit<Math.abs(required))
    }
  }
})

test('home alternatives follow the load, and vector sum models',()=>{
  assert.equal(alternatives.length,2)
  for(const scene of alternatives)assert.doesNotMatch(scene.markup(),/NaN|undefined|Infinity/)
  assert.ok(crane(.15).sway<0)
  for(let t=1.91;t<4.2;t+=.01){
    check(crane(t).cart,1)
    check(crane(t).sway,0)
  }
  assert.ok(Math.abs(crane(2.2).plain)>.01)
  check(fourierTip(.5).at(-1)[4],126-70*(1-1/3+1/5-1/7))

})
test('each selectable animation draws finite paths across the move',()=>{
  for(const scene of alternatives){
    const attrs={}
    const node=key=>({style:{},querySelector:s=>node(key+s),setAttribute:(k,v)=>{attrs[key+k]=String(v)}})
    for(let j=0;j<=40;j++)scene.draw(node,j*scene.seconds/40)
    assert.doesNotMatch(JSON.stringify(attrs),/NaN|Infinity|undefined/)
    assert.ok(Object.keys(attrs).length>5)
  }
  for(let count=1;count<=4;count++){
    const v=fourierTip(.25,count)
    assert.equal(v.length,count)
    check(v.at(-1)[4],126-70*v.reduce((s,_,i)=>s+Math.sin((2*i+1)*Math.PI/4)/(2*i+1),0))
  }
})
test('home crane ends at rest and Fourier vectors meet at the loop boundary',()=>{
  const [lift,wave]=alternatives
  check(crane(lift.seconds).sway,0)
  check(crane(lift.seconds).plain,0)
  assert.ok(wave.loop)
  fourierTip(.22).flat().forEach((v,i)=>check(v,fourierTip(.22+wave.seconds).flat()[i]))
})
test('the ACT home page and lesson drawings share one monochrome design',()=>{
  assert.match(hero,/Applied<br>Control Theory/)
  assert.match(hero,/70<\/b> equations/)
  assert.match(field(),/Crane sway/)
  assert.match(field(),/Fourier synthesis/)
  assert.doesNotMatch(field(),/Next animation|Terms|Phase portrait|Altitude hold/)
  assert.doesNotMatch(field(),/NaN|Infinity|undefined/)
  assert.equal(new Set(lessons.map(({id})=>figure(id))).size,18)
  for(const {id} of lessons)assert.doesNotMatch(figure(id),/undefined|#[0-9a-f]{6}/i)
})
test('monochrome plot keys are distinguishable and rounded equal peaks are reported together',()=>{
  const keys=['line','alt','third','dash'].map(s=>swatch(s).match(/stroke-dasharray="([^"]*)"/)[1])
  assert.equal(new Set(keys).size,4)
  const table=comparisonTable(compare(sample,{scenario:'load'}),true)
  assert.match(table,/IMC PID and SIMC PI share the lowest displayed peak command/)
  assert.doesNotMatch(table,/undefined|NaN/)
})

test('all lessons have accessible math markup and an illustrated signal path',()=>{
  assert.equal(lessons.length,18)
  for(const {id} of lessons){
    assert.ok(derivations[id].work.length>=2)
    assert.match(leadEquation(id),/<math /)
    assert.match(worked(id),/katex-html/)
    assert.doesNotMatch(diagram(id),/undefined/)
    assert.match(diagram(id),/marker-end=/)
  }
})
test('every fixed example is finite, inside its axes and independent of controls',()=>{
  for(const {id} of lessons){
    const c=concepts[id](),html=conceptFigure(id)
    assert.doesNotMatch(html,/NaN|undefined|Infinity|<input|<button|<select/)
    assert.ok(c.caption.length>50)
    const points=[...c.solid,...c.dots??[],...c.dash??[],...c.stems??[]]
    assert.ok(points.length>=2)
    for(const [x,y] of points){
      assert.ok(x>=c.xt[0]&&x<=c.xt.at(-1)&&y>=c.yt[0]&&y<=c.yt.at(-1),id)
    }
  }
})
test('external initial values allow a step at the first row without padding the measurements',()=>{
  const data=selected(fixture('cooling')).filter(([t])=>t>=10).map(([t,u,y])=>[t-10,u,y])
  const initial={input:40,output:data[0][2]}
  assert.throws(()=>identifyRecord(data),/sustained/)
  const m=identifyRecord(data,initial)
  check(m.gain,-.8)
  check(m.delay,4.25,.0001)
  check(m.tau,12,.0001)
  assert.equal(m.bias,initial.output)
  assert.equal(m.predicted.length,data.length)
  assert.equal(m.stepTime,0)
  assert.equal(m.problems.length,0)
  assert.ok(m.warnings.some(w=>w.includes('starting')||w.includes('supplied')))
  assert.ok(compare(m).runs.every(r=>r.settled>0))
  assert.throws(()=>identifyRecord(data,{input:40}),/known/)
  assert.ok(identifyRecord(data,{input:40,output:initial.output+1}).problems.length)
  assert.throws(()=>identifyRecord(selected(sampleCSV()),{input:34,output:64}),/single step/)
})
test('TCLab heater and sensor columns match regardless of channel order',()=>{
  for(const header of ['Time,Q1,Q2,T1,T2','Time,T1,T2,Q1,Q2']){
    const p=parseRecord([header,...Array(15).fill('0,1,2,3,4')].join('\n'))
    assert.deepEqual(p.cols.map(i=>p.headers[i]),['Time','Q1','T1'])
  }
})
test('heating example has signed steady gain, dynamic parameters and realistic residual',()=>{
  assert.deepEqual(selected(fixture('heater')),selected(sampleCSV()))
  check(sample.gain,.6,.001)
  check(sample.tau,34,.05)
  check(sample.delay,8,.02)
  assert.ok(sample.r2>.999&&sample.r2<1)
  assert.ok(sample.rmse>.04&&sample.rmse<.05)
  assert.deepEqual(sample.problems,[])
})
test('millisecond CSV with negative gain and fractional delay',()=>{
  check(cooling.stepTime,10)
  check(cooling.gain,-.8)
  check(cooling.tau,12,.0001)
  check(cooling.delay,4.25,.0001)
  assert.deepEqual(cooling.problems,[])
})
test('ISO time, embedded quotes, European decimals, column mapping and row selection',()=>{
  const iso=Array.from({length:20},(_,j)=>[j.toFixed(1).replace('.',','),new Date(j*500).toISOString(),'4,2'].join(';'))
  const p=parseRecord(['"temp; °C";timestamp;valve_pct',...iso].join('\n'))
  assert.equal(p.unit,'iso')
  const rows=selectRecord(p,{cols:[1,2,0],unit:p.unit,first:4,last:17})
  assert.deepEqual(rows[0],[0,4.2,3])
  assert.deepEqual(rows.at(-1),[6.5,4.2,16])
  assert.equal(rows.length,14)
  const minutes=parseRecord(sampleCSV().replace('time_s','time_min'))
  check(selectRecord(minutes,minutes)[1][0],60)
})
test('malformed or unsuitable records fail explicitly',()=>{
  assert.throws(()=>parseRecord('x,y\n1,2'),/header/)
  const p=parseRecord(sampleCSV())
  assert.throws(()=>selectRecord(p,{...p,cols:[0,1,1]}),/different columns/)
  assert.throws(()=>selectRecord(p,{...p,last:6}),/at least/)
  const rows=selectRecord(p,p)
  assert.throws(()=>identifyRecord(rows.map(([t,u])=>[t,u,1])),/output/)
  assert.throws(()=>identifyRecord(rows.map(([t,,y])=>[t,42,y])),/sustained/)
  assert.throws(()=>identifyRecord(rows.map(([t,u,y])=>[t,t>=120?38:u,y])),/single step/)
  assert.throws(()=>identifyRecord(rows.slice(29)),/three samples|sustained/)
  p.rows[2][0]='1'
  assert.throws(()=>selectRecord(p,p),/strictly/)
  p.rows[2][0]='2'
  p.rows[5][1]=''
  assert.throws(()=>selectRecord(p,p),/row 6/)
})
test('a high score alone cannot pass a truncated step, ramp or inverse response',()=>{
  const data=selected(fixture('cooling'))
  const short=identifyRecord(data.slice(0,47))
  assert.ok(short.r2>.999&&short.problems.length)
  assert.throws(()=>compare(short),/Resolve/)
  const ramp=identifyRecord(data.map(([t,u])=>[t,u,Math.max(0,t-10)]))
  assert.ok(ramp.problems.length)
  const inverse=identifyRecord(data.map(([t,u,y])=>[t,u,t>=10&&t<=12?31:y]))
  assert.ok(inverse.problems.length)
})
test('irregularly sampled descending input recovers continuous-time coefficients',()=>{
  let t=0
  const times=Array.from({length:300},(_,i)=>t+=.4+(i%5)/17)
  const rows=times.map((t,i)=>[t,i<30?42:33,18-9*1.7*(1-Math.exp(-Math.max(0,t-times[30]-2.7)/9.22))])
  const m=identifyRecord(rows)
  check(m.delay,2.7,1e-4);check(m.tau,9.22,1e-4);check(m.gain,1.7)
})
test('exact lag propagation agrees with superposition of multiple delayed input edges',()=>{
  const t=[0,.2,.3,.45,.6,.7,2,8],u=[0,4,8,11,8,7,6,4]
  const z=propagate(t,u,2,.75)
  t.forEach((s,i)=>check(z[i],t.reduce((total,b,j)=>total+(u[j]-(u[j-1]??0))*(1-Math.exp(-Math.max(0,s-b-.75)/2)),0)))
})
test('controller rules use dependent times and signed gains in the correct units',()=>{
  const {rules,lambda}=tuningRules({gain:-.5,tau:40,delay:4,sample:1},2)
  assert.equal(lambda,8)
  const [imc,simc,zn]=rules
  check(imc.kc,-8.4);check(imc.ti,42);check(imc.td,160/84)
  check(simc.kc,-40/6);check(simc.ti,40);check(simc.td,0)
  check(zn.kc,-24);check(zn.ti,8);check(zn.td,2);check(zn.ki,-3);check(zn.kd,-48)
})
test('no resolvable delay omits the reaction curve rule',()=>{
  const plant={...cooling,delay:0}
  const {runs,zn}=compare(plant)
  assert.equal(zn,false)
  assert.equal(runs.length,2)
  assert.ok(runs.every(r=>r.td===0&&r.settled>0))
})
test('signed controller simulations track and respect actuator limits in both scenarios',()=>{
  for(const m of [sample,cooling]){
    for(const scenario of ['step','load']){
      const settings={scenario,amplitude:-1,limit:Infinity}
      const res=compare(m,settings)
      for(const r of res.runs){
        assert.ok(!r.failed&&r.settled>0)
        check(r.response.at(-1)[1],scenario==='step'?-1:0,.001)
        check(r.command.at(-1)[1],(scenario==='step'?-1:1)/m.gain,.001)
      }
      for(const r of compare(m,{...settings,limit:.2}).runs){
        assert.ok(r.clipped&&r.effort<=.2)
        assert.equal(r.settled,null)
      }
      const csv=comparisonCSV(m,res,settings).split('\r\n')
      assert.equal(csv.length,4)
      assert.ok(csv.every(line=>line.split(',').length===csv[0].split(',').length))
    }
  }
})
test('finer simulation steps converge to the same peak and integrated error',()=>{
  const result=compare(sample)
  for(const run of result.runs){
    const fine=simulateRule(sample,run,{amplitude:1,limit:Infinity,scenario:'step'},result.seconds,result.dt/4)
    check(run.peak,fine.peak,.02)
    check(run.iae/fine.iae,1,.025)
  }
})
test('ideal feedforward cancels the matched disturbance and cascade improves the nominal bath dip',()=>{
  assert.ok(exchanger({drop:5,ratio:1,late:0}).every(row=>row[1]===0))
  const rows=cascade({loss:3,g:3,tv:4})
  const peak=i=>Math.max(...rows.map(r=>Math.abs(r[i])))
  assert.ok(peak(1)<peak(2)/5)
})
test('state-space motion obeys the exact impulse balance after release',()=>{
  for(const mass of [1,2,8]){
    const rows=dolly({mass,drag:2,force:3})
    for(const [,x,v] of rows.slice(100))check(x+mass*v/2,3)
  }
})
test('scalar Kalman update uses posterior uncertainty and reproducible observations',()=>{
  const {x,p,gain}=filterStep(2,1,3,.1,1)
  check(gain,1.1/2.1);check(x,2+gain);check(p,gain)
  const a=coldRoom({q:.05,r:1}),b=coldRoom({q:1.5,r:1})
  assert.deepEqual(a.map(r=>r[2]),b.map(r=>r[2]))
  assert.ok(a[25][5]<b[25][5])
})
test('analytic worst margin bounds a dense sweep of the stated plant family',()=>{
  const worst=loop({lag:.4,delay:.27,gain:3.25}).pm
  check(worst,10.1,.06)
  for(let a=0;a<=20;a++)for(let b=0;b<=20;b++)
    assert.ok(loop({lag:.4,delay:.15+.006*b,gain:1.75+.075*a}).pm>=worst-1e-8)
})
