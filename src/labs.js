import { step, responseStats, firstOrder, cruise, tune, heatLoop, belt, loop } from './models/dynamics.js'
import { spectrum,alias,delivery,routeCosts,dispatch,chamber } from './models/decisions.js'
import {advanced} from './advanced-labs.js'

export const fmt=(v,d=2)=>Number(v.toFixed(d)).toString()
const range=(key,name,min,max,step,value,unit='')=>({key,name,min,max,step,value,unit})
const choice=(key,name,options)=>({key,name,options,value:options[0]})
const points=(n,fn)=>Array.from({length:n},(_,j)=>fn(j))
const trace=(label,pts,style='line')=>({label,pts,style})
const col=(rows,i)=>rows.map(r=>[r[0],r[i]])
const plot=(x,y,series,extra={})=>({x,y,series,...extra})
const constant=(name,y,end,start=0)=>trace(name,[[start,y],[end,y]],'dash')
const curve=(end,fn,n=401)=>points(n,i=>[i*end/(n-1),fn(i*end/(n-1))])
const secs='Time (s)'
const proc=[
  range('k','Process gain K',.1,2,.1,.6,'°C/pp'),
  range('tau','Time constant τ',5,120,1,60,'s'),
  range('delay','Dead time θ',1,15,1,5,'s')
]
const labs={
  ...advanced({fmt,range,trace,col,plot,constant,secs,curve}),
  response:{
    controls:[range('z','Damping ratio ζ',.08,1.5,.01,.18),range('wn','Natural frequency ωₙ',1,5,.05,2.45,'rad/s')],
    run({z,wn}){
      const {overshoot,settling,peak}=responseStats(z,wn)
      const end=Math.max(8,Math.ceil(1.12*settling))
      return {
        plots:[plot(secs,'Altitude (m)',[trace('Drone',curve(end,t=>10*step(t,z,wn),801)),constant('Target',10,end)],{band:[9.8,10.2]})],
        stats:{'Overshoot':overshoot>0&&overshoot<.05?'<0.05%':fmt(overshoot,1)+'%','First peak':z<1?fmt(peak)+' s':'None','2% settling':fmt(settling)+' s'},
        finding:z>=1?'The approach is monotonic. Compare the settling time here with ζ = 1, the critically damped case.':`The target is 10 m. The first peak reaches ${fmt(10+overshoot/10,3)} m. At fixed damping ratio, changing ωₙ stretches time but leaves the percentage overshoot unchanged.`
      }
    }
  },
  test:{
    controls:[range('du','Heater step Δu',2,20,1,10,'pp'),...proc],
    run({k,tau,delay,du}){
      const end=delay+5*tau
      const target=80+k*du
      const y=t=>80+firstOrder(t,k,tau,delay,du)
      return {
        plots:[plot(secs,'Water (°C)',[trace('Temperature',curve(end,y)),constant('Final value',target,end),trace('63.2% point',[[delay+tau,y(delay+tau)]],'dot')],{marker:delay})],
        stats:{'Final rise':fmt(k*du)+' °C','63.2% time':delay+tau+' s','Gain':fmt(k)+' °C/pp'},
        finding:`At 0 s the heater goes from 30% to ${30+du}%. The reading stays at 80 °C for ${delay} s, then rises to ${fmt(y(delay+tau))} °C by ${delay+tau} s. Subtract the delay to recover τ = ${tau} s.`,
        transfer:true
      }
    }
  },
  laplace:{
    controls:[range('tau','Probe time constant τ',2,50,1,15,'s'),range('initial','Initial reading',10,30,1,22,'°C'),range('air','Air temperature',-5,8,1,2,'°C')],
    run({tau,initial,air}){
      const end=Math.max(100,5*tau)
      const temp=t=>air+(initial-air)*Math.exp(-t/tau)
      return {
        plots:[plot(secs,'Temperature (°C)',[trace('Probe',curve(end,temp)),constant('Room',air,end)])],
        stats:{'Pole':fmt(-1/tau,4)+' s⁻¹','At 15 s':fmt(temp(15))+' °C','Within 1 °C':fmt(tau*Math.log(initial-air))+' s'},
        finding:`Y(s) = (${air}/s + ${tau*initial}) / (${tau}s + 1). At one time constant, ${fmt(temp(tau)-air)} °C of the initial ${initial-air} °C gap remains.`
      }
    }
  },
  pid:{
    controls:[range('kp','Proportional Kp',0,8,.1,3),range('ki','Integral Ki',0,4,.05,.9,'s⁻¹'),range('kd','Derivative Kd',0,4,.1,1,'s')],
    run(p){
      const rows=cruise(p)
      const before=rows[900][1], end=rows.at(-1)[1]
      return {
        plots:[plot(secs,'Speed (km/h)',[trace('Car',col(rows,1)),constant('Target',90,40)],{marker:18}),plot(secs,'Drive change (km/h equivalent)',[trace('Command',col(rows,2))])],
        stats:{'Before hill':fmt(before)+' km/h','Speed at 40 s':fmt(end)+' km/h','Peak speed':fmt(Math.max(...rows.map(r=>r[1])))+' km/h'},
        finding:p.ki===0?`Without I, the model needs an error to hold a higher speed. If the hill continues, the predicted offset is ${fmt(16/(1+p.kp))} km/h.`:'The grade changes at 18 s. A steady 90 km/h now takes 16 units of drive instead of 10. Watch how the integral term supplies that difference as the error fades.'
      }
    }
  },
  tuning:{
    controls:[choice('rule','Tuning rule',['SIMC','IMC']),range('lambda','Response time λ / θ',1,8,.25,1,'×'),...proc],
    run(p){
      const {kc,ti,ki,tc}=tune(p)
      const {rows,peak}=heatLoop(p)
      const other={...p,rule:p.rule==='SIMC'?'IMC':'SIMC'}
      const alt=heatLoop(other)
      const same=ti===tune(other).ti
      return {
        plots:[plot(secs,'Temperature change (°C)',[trace(p.rule,col(rows,1)),constant('Target',1,rows.at(-1)[0]),...same?[]:[trace(other.rule,col(alt.rows,1),'alt')]]),
          plot(secs,'Heater change (pp)',[trace('Requested change',col(rows,2))])],
        stats:{'Gain Kc':fmt(kc,3)+' pp/°C','Time Ti':fmt(ti)+' s','Parallel Ki':fmt(ki,4)+' pp/(°C·s)'},
        finding:`At λ = ${fmt(tc)} s, ${p.rule} peaks at ${fmt(peak,3)} °C for a 1 °C request. ${same?'Both rules give the same gains because τ ≤ 4(λ + θ).':'SIMC shortens the integral time. The other curve uses the same gain and a different integral time.'} The simulated heater has unlimited travel. Check the command before judging the response.`
      }
    }
  },
  windup:{
    controls:[choice('protect','Clamping',['Off','On']),range('limit','Drive ceiling',50,90,5,65,'%')],
    run(p){
      const rows=belt({...p,protect:p.protect==='On'})
      const exit=rows.find(r=>r[0]>=10&&r[3]<p.limit)
      return {
        plots:[plot(secs,'Belt speed (%)',[trace('Speed',col(rows,1)),trace('Request',col(rows,2),'stepDash')]),
          plot(secs,'Controller output (pp)',[trace('Drive',col(rows,3)),trace('Integral term',col(rows,4),'alt')])],
        stats:{'I at 10 s':fmt(rows[400][4],1)+' pp','Time at ceiling after cut':exit?fmt(exit[0]-10)+' s':'>20 s'},
        finding:p.protect==='Off'?'The request falls to 40% at 10 s. The motor can stay pinned while the stored integral unwinds. Switch clamping on and compare the delay.':'While the drive is pinned, clamping blocks integration that would push it farther out of range. The motor can respond as soon as the request drops.'
      }
    }
  },
  fourier:{
    controls:[range('rpm','Shaft speed',600,1800,60,1200,'rpm'),range('amp','Once per turn',.1,2,.1,.4,'mm/s'),range('blade','Blade passage',.1,2,.1,1.2,'mm/s')],
    run({rpm,amp,blade}){
      const f=rpm/60
      const samples=points(256,j=>amp*Math.sin(2*Math.PI*f*j/256)+blade*Math.sin(6*Math.PI*f*j/256+.35))
      const bins=spectrum(samples,256)
      return {
        plots:[plot('Frequency (Hz)','Peak velocity (mm/s)',[trace('Spectrum',bins,'bars')],{floor:0}),plot(secs,'Velocity (mm/s)',[trace('Sensor · first 0.25 s',samples.slice(0,65).map((y,i)=>[i/256,y]))])],
        stats:{'Shaft':f+' Hz','Blade passage':3*f+' Hz','Bin spacing':'1 Hz'},
        finding:`There are ${f} turns per second and three blade passes per turn. ${amp===blade?'Both tones have equal amplitude.':`The louder tone is at ${amp>blade?f:3*f} Hz.`} Move the speed by 60 rpm. The shaft peak shifts by 1 Hz and the blade peak by 3 Hz.`
      }
    }
  },
  sampling:{
    controls:[range('f','Rotation rate',1,18,1,12,'Hz'),range('rate','Frame rate',4,48,1,10,'Hz')],
    run({f,rate}){
      const apparent=alias(f,rate)
      const wave=(t,h)=>Math.cos(2*Math.PI*h*t)
      return {
        plots:[plot(secs,'Marker position (radii)',[trace('Actual',curve(1,t=>wave(t,f),601)),...f>rate/2?[trace('Alias',curve(1,t=>wave(t,apparent)),'alt')]:[],trace('Frames',points(rate+1,i=>[i/rate,wave(i/rate,f)]),'dot')])],
        stats:{'Nyquist frequency':rate/2+' Hz','Apparent rate':apparent+' Hz','Samples per turn':fmt(rate/f)},
        finding:rate>2*f?'The sampling rate exceeds twice this tone. The sampled cosine is unambiguous within the assumed band.':rate===2*f?'Exactly two frames per turn. A quarter-turn change of phase could make every sample zero. Leave more margin.':`A ${apparent} Hz cosine hits every sample of the ${f} Hz signal. ${apparent===0?'The marker looks stationary.':'One position coordinate cannot tell you the direction of rotation.'}`
      }
    }
  },
  margins:{
    controls:[range('gain','Loop gain K',.5,8,.1,3,'s⁻¹'),range('lag','Motor lag T',.1,1,.05,.4,'s'),range('delay','Delay D',0,.8,.01,.2,'s')],
    run(p){
      const {wc,magnitude,phase,pm}=loop(p)
      const freq=points(301,i=>10**(i/150-1))
      const bode=(y,label,fn,ref)=>plot('Angular frequency (rad/s, log scale)',y,[trace(label,freq.map(w=>[w,fn(w)])),constant('Reference',ref,10,.1),trace('Crossover',[[wc,fn(wc)]],'dot')],{log:true})
      return {
        plots:[bode('Gain (dB)','Magnitude',magnitude,0),bode('Phase (°)','Unwrapped phase',phase,-180)],
        stats:{'Crossover':fmt(wc)+' rad/s','Phase margin':fmt(pm,1)+'°','Extra delay to boundary':pm>0?fmt(pm*Math.PI/(180*wc),3)+' s':'None'},
        finding:pm>0?'At crossover the gain is one. Delay takes away phase without changing gain. The time budget assumes that only pure delay changes.':"This model has reached or crossed its first stability boundary. Reduce delay or gain. The frequency response of the open loop is still defined."
      }
    }
  },
  optimization:{
    controls:[range('speed','Speed',20,90,1,45,'km/h'),range('wage','Value of time',0,30,.5,6,'$/h'),range('price','Electricity price',.1,1,.05,.35,'$/kWh')],
    run(p){
      const {energy,cost}=delivery(p),{points:pts,best}=routeCosts(p)
      return {
        plots:[plot('Speed (km/h)','Trip cost ($)',[trace('Trip cost',pts),trace('Your speed',[[p.speed,cost]],'dot'),trace('Minimum',[best],'square')])],
        stats:{'Energy':fmt(energy)+' kWh','Your cost':'$'+cost.toFixed(2),'Best speed':best[0]+' km/h'},
        finding:`The least expensive 100 km trip costs $${best[1].toFixed(2)}. ${p.speed===best[0]?'You are at the best whole-number speed. Change the price of time.':`Moving to ${best[0]} km/h saves $${(cost-best[1]).toFixed(2)} per trip.`}`,
        apply:{key:'speed',value:best[0],label:'Use best speed'}
      }
    }
  },
  convex:{
    controls:[range('demand','Cooling demand',20,140,5,90,'kW'),range('cap','Capacity of A',20,90,5,50,'kW'),range('a','Loss weight for A',.4,3,.1,1.5)],
    run(p){
      const {lo,hi,free,best,cost}=dispatch(p)
      const ok=best!==null
      return {
        plots:[plot('Cooling from A (kW)','Variable power (kW)',[trace('Ignoring limits',curve(p.demand,cost),'dash'),...ok?[trace('Feasible',curve(hi-lo,x=>cost(x+lo)).map(([x,y])=>[x+lo,y])),trace('Optimum',[[best,cost(best)]],'dot')]:[]])],
        stats:ok?{'Chiller A':fmt(best)+' kW','Chiller B':fmt(p.demand-best)+' kW','Variable power':fmt(cost(best))+' kW'}:{'Unmet load':p.demand-p.cap-60+' kW','Status':'Infeasible'},
        finding:ok?`A can supply ${lo} to ${hi} kW. The unconstrained minimum is at ${fmt(free)} kW. ${best===free?'It fits inside the interval.':`A capacity limit forces the split to the nearest endpoint, ${best} kW.`}`:'The two chillers together fall short. No split can meet demand. Reduce the load or add capacity before optimizing.'
      }
    }
  },
  mpc:{
    controls:[range('horizon','Look-ahead',1,8,1,5,'min'),range('penalty','Switch penalty',0,10,.5,1,'°C²')],
    run(p){
      const {rows,changes,error}=chamber(p)
      const first=rows.find(r=>r[3]===1)?.[0]
      return {
        plots:[plot('Time (min)','Chamber (°C)',[trace('Temperature',col(rows,1)),trace('Schedule',col(rows,2),'stepDash')]),plot('Time (min)','Heater (1 = on)',[trace('Power',col(rows,3),'step')],{binary:true})],
        stats:{'First heat':first+' min','Switches':changes,'Absolute error sum':fmt(error,1)+' °C'},
        finding:`At each minute the controller compares ${2**p.horizon} possible plans. ${first<10?`It first heats ${10-first} min before the 26 °C target.`:'Heating starts at or after the target change.'} Try a one-minute horizon and compare the error sum.`
      }
    }
  }
}
export default labs
export const defaults=lab=>Object.fromEntries(lab.controls.map(c=>[c.key,c.value]))
