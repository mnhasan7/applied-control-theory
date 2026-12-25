import {exchanger,cascade,dolly,coldRoom,synthetic} from './models/advanced.js'
import {loop} from './models/dynamics.js'
import {identifyRecord} from './models/identify.js'

export function advanced({fmt,range,trace,col,plot,constant,secs,curve}){
  const peak=(rows,i)=>Math.max(...rows.map(row=>Math.abs(row[i])))
  const lines=(rows,a,b,primary,other)=>[trace(primary,col(rows,a)),trace(other,col(rows,b),'alt')]
  return {
    feedforward:{
      controls:[range('drop','Inlet drop',1,10,.5,6,'°C'),range('ratio','Compensation',0,1.5,.05,.8,'×'),range('late','Signal delay',0,30,1,0,'s')],
      run(p){
        const rows=exchanger(p)
        return {
          plots:[plot(secs,'Outlet change (°C)',[...lines(rows,1,2,'With feedforward','Feedback only'),constant('Target',0,160)],{marker:10}),
            plot(secs,'Heater adjustment (pp)',[trace('Combined command',col(rows,3))])],
          stats:{'Peak error':fmt(peak(rows,1))+' °C','Feedback only':fmt(peak(rows,2))+' °C','Feedforward step':fmt(2*p.ratio*p.drop)+' pp'},
          finding:p.ratio===1&&!p.late?'The two heat inputs cancel exactly in this ideal model. Now add a few seconds of signal delay.':'The inlet cools at 10 s. The extra heat arrives at '+(10+p.late)+' s. Feedback has to correct any mismatch left over.'
        }
      }
    },
    cascade:{
      controls:[range('loss','Supply loss',.5,5,.5,3,'L/min'),range('g','Inner gain g',.5,6,.25,3),range('tv','Flow lag',1,20,1,4,'s')],
      run(p){
        const rows=cascade(p)
        return {
          plots:[plot(secs,'Bath change (°C)',lines(rows,1,2,'Cascade','Single loop'),{marker:10}),
            plot(secs,'Flow change (L/min)',lines(rows,3,4,'Cascade','Single loop'),{marker:10})],
          stats:{'Peak bath error':fmt(peak(rows,1),3)+' °C','Single loop':fmt(peak(rows,2),3)+' °C','Inner tracking lag':fmt(p.tv/p.g)+' s'},
          finding:'Both loops experience the same supply loss at 10 s. The flow sensor can see it before the bath cools appreciably. Compare the two traces when you slow down the flow loop.'
        }
      }
    },
    identification:{
      controls:[range('theta','Transport delay',0,20,1,8,'s'),range('tau','Time constant',8,50,1,28,'s'),range('noise','Noise σ',0,.3,.01,.12,'°C')],
      run(p){
        const rows=synthetic(p),m=identifyRecord(rows)
        const series=a=>a.map((v,j)=>[j,v])
        return {
          plots:[plot(secs,'Outlet (°C)',[trace('Recorded',col(rows,2),'raw'),trace('Fitted',series(m.predicted))],{marker:20}),
            plot(secs,'Residual (°C)',[trace('Measured − fitted',series(m.residual)),constant('Zero',0,210)])],
          stats:{'Estimated K':fmt(m.gain,3)+' °C/pp','Estimated τ':fmt(m.tau)+' s','Estimated θ':fmt(m.delay)+' s','RMSE':fmt(m.rmse,3)+' °C'},
          finding:'The synthetic valve opens by 8 pp at 20 s. The true gain is −0.5 °C/pp. Compare the fitted times with the two sliders. A good fit here still needs a test on a separate record.'
        }
      }
    },
    state:{
      controls:[range('mass','Mass m',1,8,.5,2,'kg'),range('drag','Drag b',.5,5,.25,2,'N·s/m'),range('force','Push F',1,6,.5,3,'N')],
      run(p){
        const rows=dolly(p)
        return {
          plots:[plot(secs,'Position (m)',[trace('Camera',col(rows,1))],{marker:2}),plot(secs,'Speed (m/s)',[trace('Velocity',col(rows,2))],{marker:2})],
          stats:{'Position at release':fmt(rows[100][1])+' m','Release speed':fmt(rows[100][2])+' m/s','Final position':fmt(p.force*2/p.drag)+' m'},
          finding:'The push stops at 2 s. Momentum carries the camera another '+fmt(p.mass*rows[100][2]/p.drag)+' m in the long run. Changing the mass changes the timing even when the final position stays fixed.'
        }
      }
    },
    kalman:{
      controls:[range('q','Assumed process Q',.01,2,.01,.1,'°C²'),range('r','Assumed sensor R',.1,4,.1,1,'°C²')],
      run(p){
        const rows=coldRoom(p)
        const rms=i=>Math.sqrt(rows.reduce((s,r)=>s+(r[i]-r[1])**2,0)/rows.length)
        return {
          plots:[plot('Sample (1 s apart)','Room (°C)',[trace('Probe',col(rows,2),'raw'),trace('True',col(rows,1),'stepDash'),trace('Estimate',col(rows,3))]),
            plot('Sample (1 s apart)','Measurement weight',[trace('Kalman gain',col(rows,5),'alt')],{floor:0})],
          stats:{'Estimate RMSE':fmt(rms(3))+' °C','Probe RMSE':fmt(rms(2))+' °C','Last gain':fmt(rows.at(-1)[5],3)},
          finding:'Every run uses the same noisy readings. The assumed sensor variance changes how strongly the filter trusts them. At sample 26 the temperature jumps unexpectedly.'
        }
      }
    },
    robust:{
      controls:[range('gain','Nominal gain',.5,6,.1,2.5,'s⁻¹'),range('span','Gain uncertainty',0,70,5,30,'%'),range('extra','Extra delay',0,.35,.01,.12,'s')],
      run({gain,span,extra}){
        const pm=(k,d)=>loop({gain:k,lag:.4,delay:d}).pm
        const rangeOf=k=>gain*(1+k/100)
        const pts=d=>curve(2*span||2,v=>pm(rangeOf(v-(span||1)),d)).map(([x,y])=>[x-(span||1),y])
        const worst=pm(rangeOf(span),.15+extra)
        return {
          plots:[plot('Gain error (%)','Phase margin (°)',[trace('Longest delay',pts(.15+extra)),trace('Nominal delay',pts(.15),'alt'),constant('Boundary',0,span||1,-(span||1)),trace('Worst allowed',[[span,worst]],'dot')])],
          stats:{'Nominal crossover':fmt(loop({gain,lag:.4,delay:.15}).wc)+' rad/s','Nominal margin':fmt(pm(gain,.15),1)+'°','Worst margin':fmt(worst,1)+'°','Largest gain':fmt(rangeOf(span))+' s⁻¹'},
          finding:'For this model the largest gain and delay give the smallest phase margin. '+(worst>0?'The specified family stays inside its first stability boundary. A small positive margin can still mean poor tracking.':'The allowed family includes a marginal or unstable loop. Reduce nominal gain or tighten the delay bound.')+(span===0?' Only zero gain error is in the specified family.':'')
        }
      }
    }
  }
}
