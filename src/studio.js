import {parseRecord,selectRecord,sampleCSV} from './models/record.js'
import {identifyRecord} from './models/identify.js'
import {trackComparison} from './analytics.js'
import {compare} from './models/compare.js'
import {icon} from './icons.js'
import {draw,swatch} from './plot.js'
import {equation as eq} from './math.js'
import {sources} from './chapters/index.js'

const display=x=>Number(x.toPrecision(5)).toString()
const texValue=n=>Number(n.toPrecision(4)).toString().replace(/e([+-]?\d+)/,'\\times10^{$1}')
const time=x=>display(x)+' s'
const trace=(label,pts,style='line')=>({label,pts,style})
const constant=(name,v,t)=>trace(name,[[0,v],[t,v]],'dash')
const plot=(y,series,marker)=>({x:'Elapsed time (s)',y,series,marker})
const stats=values=>'<dl class="stats">'+Object.entries(values).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>'
const citations=ids=>ids.map(id=>`<a href="${sources[id][1]}" target="_blank" rel="noopener noreferrer">${sources[id][0]} ${icon('link',15)}</a>`).join('')
const unitLabels={s:'Seconds',ms:'Milliseconds',min:'Minutes',iso:'ISO date & time'}
const example=()=>({record:parseRecord(sampleCSV()),title:'Heater test · simulated example',demo:true})
let current

function download(name,data){
  const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download='act-'+name+'.csv';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
}
export function comparisonCSV(fit,result,settings){
  const out=[['method','gain','tau_s','delay_s','scenario','output_change','command_limit','lambda_s','Kc','Ti_s','Td_s','Ki','Kd','sample_s','horizon_s','settle_2pct_s','overshoot_pct','peak_deviation','IAE','peak_command','status']]
  for(const r of result.runs){
    out.push([r.name,fit.gain,fit.tau,fit.delay,settings.scenario,settings.amplitude,settings.limit===Infinity?'unlimited':settings.limit,
      r.name==='Z–N PID'?'':result.lambda,r.kc,r.ti,r.td,r.ki,r.kd,result.dt,result.seconds,r.settled??'',
      settings.scenario==='step'?r.overshoot:'',settings.scenario==='load'?r.peak:'',r.iae,r.effort,
      r.failed?'stopped':r.clipped?'limited':'simulated'])
  }
  return '\uFEFF'+out.map(a=>a.join(',')).join('\r\n')
}

function methods(){
  return `<details class="methods"><summary>Equations, conventions and limits</summary>
    ${eq(String.raw`u=K_c e+K_i\!\int e\,dt-K_d\dot y_f`)}
    ${eq(String.raw`K_i=K_c/T_i,\qquad K_d=K_cT_d`)}
    <p>Signed gain K uses output units per input unit. With e = r − y, Kc has the inverse units. Ti and Td are seconds. The derivative acts on the measured output, with a first-order filter of time Td/10. All three simulations use this same convention and conditional integration at the command limit.</p>
    <h3>IMC PID</h3>
    ${eq(String.raw`K_c=\frac{\tau+\theta/2}{K(\lambda+\theta/2)}`)}
    ${eq(String.raw`T_i=\tau+\frac{\theta}{2},\quad T_d=\frac{\tau\theta}{2\tau+\theta}`)}
    <p>λ is the desired response time. The multiplier acts on the largest of θ, 0.1τ and the sampling interval used for delay resolution. That interval is the larger of the median interval and the gap at the step. This lower bound is a design choice for this lab.</p>
    <h3>SIMC PI</h3>
    ${eq(String.raw`K_c=\frac{\tau}{K(\lambda+\theta)},\quad T_d=0`)}
    ${eq(String.raw`T_i=\min\{\tau,4(\lambda+\theta)\}`)}
    <p>This comparison includes a PI alternative. At zero fitted delay, IMC PID also reduces to a PI rule.</p>
    <h3>Ziegler–Nichols PID · open-loop rule</h3>
    ${eq(String.raw`K_c=\frac{1.2\tau}{K\theta},\quad T_i=2\theta,\quad T_d=\frac{\theta}{2}`)}
    <p>The reaction-curve rule uses the fitted lag and delay. It has no λ setting. Small delays make its gains sensitive to timing errors. The lab omits it below 99% of a sampling interval or 1% of τ.</p>
    <h3>How to read the comparison</h3>
    ${eq(String.raw`\mathrm{IAE}=\int_0^{t_f}|r(t)-y(t)|\,dt`)}
    <p>IAE adds absolute errors over the same horizon for each method. Settling is the last return to a ±2% band around the requested output, relative to the size of the test. For a load test, the reference stays at zero and a sustained input change of Δy/K is added downstream of the command limiter. The band is ±2% of |Δy|. A dash means the trace did not settle within the window.</p>
    <p>These continuous-design gains are compared with a sampled, noise-free simulation. It holds each command, propagates the lag exactly over that interval and splits the interval at the delayed command change. A simulation stops if the response exceeds 20 times the test size. Verify sensor noise, operating limits, uncertainty, units and controller implementation separately before engineering review.</p>
    <div class="sources">${citations(['imcpid','simc','zn','derivative','windup'])}</div>
  </details>`
}
function comparisonHeader(){
  return `<div class="stage-title"><h2>Compare tuning methods</h2><button class="inline" id="save-methods">${icon('download',16)} Results CSV</button></div>
    <p>Run the same test on the fitted model. All changes are relative to the starting operating point.</p>
    <form class="trial" id="trial">
      <label>Test<select name="scenario"><option value="step">Setpoint change</option><option value="load">Load disturbance</option></select></label>
      <label>Output change Δy<input type="number" name="amplitude" step="any" value="1" required></label>
      <label>Command limit ±<input type="number" name="limit" step="any" min="0" placeholder="Unlimited"></label>
      <label>λ multiplier<select name="factor">${[1,1.5,2,3,4,5,6].map(f=>`<option ${f===2?'selected':''} value="${f}">${f}×</option>`).join('')}</select></label>
    </form>
    <div id="outcomes" aria-live="polite"></div><div id="test-plots" class="plots"></div>
    <p class="note">For simulation only. A fit to one test cannot establish safe settings on equipment. Δy uses output units. The optional command limit uses actuator input units.</p>
    ${methods()}`
}

export function comparisonTable(result,load){
  const {runs,lambda,zn}=result
  const complete=runs.filter(r=>!r.failed&&r.settled!==null)
  const note=complete.length?(()=>{
    const low=complete.reduce((a,b)=>a.iae<=b.iae?a:b)
    const spare=complete.reduce((a,b)=>a.effort<=b.effort?a:b)
    if(complete.length===1)return low.name+' is the only run that finishes inside the 2% band with at least one more sample in range.'
    const best=(key,run,label,unit='')=>{
      const value=display(run[key])
      const names=complete.filter(r=>display(r[key])===value).map(r=>r.name)
      const who=names.length===complete.length?'All settled runs':names.join(' and ')
      return who+(names.length===1?' has the lowest ':' share the lowest displayed ')+label+' ('+value+unit+').'
    }
    const tradeoff=!load && low.overshoot>=1
      ? ' '+low.name+' also overshoots by '+display(low.overshoot)+'%.'
      : ''
    return 'Among settled runs, '+best('iae',low,'integrated absolute error').replace(/^All settled runs/,'all methods')+tradeoff+' '+best('effort',spare,'peak command',' input units')
  })():'No run settles within the simulated window. Check the command limit and the requested change.'
  const rows=runs.map(r=>`<tr><th scope="row">${swatch(r.style)}${r.name}</th>
    ${[r.kc,r.ti,r.td].map(v=>`<td>${display(v)}</td>`).join('')}
    ${r.failed?'<td colspan="4">Simulation stopped</td>':`<td>${load?display(r.peak):r.overshoot<.01&&r.overshoot>0?'&lt;0.01%':display(r.overshoot)+'%'}</td>
    <td>${r.settled===null?'—':time(r.settled)}</td><td>${display(r.iae)}</td><td>${display(r.effort)}${r.clipped?' *':''}</td>`}</tr>`).join('')
  return `<p class="note">λ = ${time(lambda)} · simulation interval ${time(result.dt)} · horizon ${time(result.seconds)}. ${zn?'Z–N uses a fixed rule.':'The delay is too small for a Z–N comparison.'}</p>
    <div class="table-wrap" tabindex="0" aria-label="Tuning comparison"><table><thead><tr><th>Method</th><th>Kc</th><th>Ti (s)</th><th>Td (s)</th><th>${load?'Peak |Δy|':'Overshoot'}</th><th>2% settling</th><th>IAE</th><th>Peak |Δu|</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p>${note}</p>
    ${Math.abs(result.required)>result.limit?`<p class="problem">${load?'Canceling this load':'Holding this setpoint'} requires a steady command change of ${display(result.required)} input units. The ±${display(result.limit)} limit prevents zero steady-state error, even with different tuning.</p>`:''}
    ${runs.some(r=>r.clipped)?'<p class="note">* The command was limited during the simulation.</p>':''}
    ${runs.some(r=>r.failed)?'<p class="problem">A response exceeded the display limit. That run is omitted from the charts.</p>':''}`
}

export function renderStudio(main){
  current??=example()
  main.innerHTML=`<div class="wrap studio">
    <section class="importer">
      <div><h1>Step-test lab</h1><p>Fit a process model to a recorded step and compare PI and PID settings.</p></div>
      <div class="import-actions"><input type="file" accept=".csv,.txt,.tsv,text/csv" id="file" hidden>
        <button class="button" id="choose">${icon('download',19)} Open CSV</button>
        <button class="inline" id="sample">Example CSV ${icon('download',16)}</button></div>
    </section>
    <details class="guide"><summary>CSV format and fit requirements</summary>
      <p>Choose a UTF-8 file with a header and at least three columns. Use commas, tabs or semicolons. Semicolon and tab files also accept decimal commas. Numeric time can be in seconds, milliseconds or minutes. ISO timestamps can use a space or T and a time zone. Missing zones are treated as UTC.</p>
      <pre>time_s,heater_pct,outlet_degC
0,34,64.00
1,34,64.03
2,34,63.98</pre>
      <p>Use the actuator command and measured response from an open-loop test. A setpoint step in automatic mode identifies different dynamics. Select one sustained change with a steady baseline, a clear response and a settled tail. Keep at least three rows before the change and eight from the change onward, with at least 12 rows total.</p>
      <p>If logging began exactly when the input changed, check “Step at first row” and supply the steady input and output from just before the change. Leave this off if the step time or initial values are unknown. A trace that begins partway through the response cannot identify the delay.</p>
      <p>Use at most 10 MB, 100,000 rows and 200 columns, with up to 20,000 rows per fit. Missing numbers, reversed timestamps and multiple input steps need correction or a shorter window. Files stay in this tab’s memory until replaced, cleared or reloaded.</p>
      <a class="inline" href="#lesson/identification">How the model is fitted ${icon('next',16)}</a>
    </details>
    <div class="file-info"><strong id="file-title"></strong><span id="row-count"></span><button class="inline" id="clear">Clear &amp; use example</button></div>
    <div class="analysis-layout"><form class="mapping" id="mapping"></form><div><p role="alert" id="issue"></p>
      <div id="observations" class="plots"></div></div></div>
    <section id="fit"></section><section id="comparison"></section>
  </div>`
  const $=s=>main.querySelector(s)
  const graphs=new Map()
  function redraw(){
    for(const [host,plots] of graphs){
      if(!host.isConnected){graphs.delete(host);continue}
      host.replaceChildren()
      for(const p of plots){
        const box=document.createElement('figure')
        host.append(box)
        draw(box,p,box.clientWidth,true)
      }
    }
  }
  let width=main.clientWidth
  const resize=new ResizeObserver(()=>{if(main.clientWidth!==width){width=main.clientWidth;redraw()}})
  resize.observe(main)
  let disposed=false,request=0
  function clear(){
    graphs.clear()
    for(const id of ['issue','observations','fit','comparison'])$('#'+id).replaceChildren()
  }
  function outcomes(fit){
    const form=$('#trial'),field=form.elements
    form.onsubmit=e=>e.preventDefault()
    if(current.settings)for(const [k,v] of Object.entries(current.settings))field[k].value=v
    function run(){
      current.settings=Object.fromEntries(new FormData(form))
      const settings={factor:+field.factor.value,amplitude:field.amplitude.valueAsNumber,
        limit:field.limit.validity.badInput?NaN:field.limit.value===''?Infinity:field.limit.valueAsNumber,scenario:field.scenario.value}
      const load=settings.scenario==='load'
      const host=$('#test-plots')
      try{
        const result=compare(fit,settings)
        $('#outcomes').innerHTML=comparisonTable(result,load)
        const valid=result.runs.filter(r=>!r.failed)
        graphs.set(host,valid.length?[
          plot('Output change', [...valid.map(r=>trace(r.name,r.response,r.style)),constant('Target',load?0:settings.amplitude,result.seconds)]),
          plot('Command change',valid.map(r=>trace(r.name,r.command,r.style)))
        ]:[])
        $('#save-methods').disabled=false
        $('#save-methods').onclick=()=>download('tuning',comparisonCSV(fit,result,settings))
        redraw()
      }catch(e){
        $('#outcomes').textContent=e.message
        $('#save-methods').disabled=true
        graphs.delete(host);host.replaceChildren()
      }
    }
    let reported=false
    form.oninput=()=>{
      run()
      if(!reported&&!$('#save-methods').disabled){
        trackComparison()
        reported=true
      }
    }
    run()
  }
  function analyze(){
    clear()
    const record=current.record
    const inputs=$('#mapping').elements
    const selected={cols:['t','u','y'].map(key=>+inputs[key].value),unit:inputs.unit.value,first:+inputs.first.value,last:+inputs.last.value}
    if(inputs.atStart.checked)selected.initial={input:inputs.beforeU.valueAsNumber,output:inputs.beforeY.valueAsNumber}
    current.selected=selected
    try{
      const rows=selectRecord(record,selected)
      const line=key=>rows.map(r=>[r[0],r[key]])
      const input=plot('Actuator input',[trace('Command',line(1),'step')])
      const output=plot('Measured output',[trace('Recorded',line(2),'raw')])
      graphs.set($('#observations'),[input,output])
      const m=identifyRecord(rows,selected.initial)
      const samples=values=>values.map((v,i)=>[rows[i][0],v])
      input.marker=output.marker=m.stepTime
      output.series.push(trace('FOPDT fit',samples(m.predicted)))
      const end=rows.at(-1)[0]
      $('#fit').innerHTML=`<div class="stage-title"><h2>First-order model with delay</h2>
        <button class="inline" id="fit-download">${icon('download',16)} Fitted data CSV</button></div>
        ${stats({'Gain K':display(m.gain),'Time constant τ':time(m.tau),'Dead time θ':time(m.delay),'RMSE':display(m.rmse),'R²':display(m.r2)})}
        <div class="fit-explain"><div>${eq(String.raw`G(s)=\frac{${texValue(m.gain)}\,e^{-${texValue(m.delay)}s}}{${texValue(m.tau)}s+1}`)}
        <p class="note">Gain is in output units per input unit. RMSE uses output units.</p></div>
        <p>At ${time(m.stepTime)} the command moves from ${display(m.u0)} to ${display(m.u1)}. The fitted response starts at ${display(m.bias)} and approaches ${display(m.bias+m.du*m.gain)}. Inspect the residual for drift or repeating structure. Check a second record before relying on this fit.</p></div>
        ${[...m.problems,...m.warnings].map(v=>`<p class="problem">${v}</p>`).join('')}
        <details id="residual"><summary>Residuals and fit checks</summary><div class="plots"></div>
          <p>We fit gain, ${selected.initial?'lag and delay with your starting output held fixed':'baseline, lag and delay'} by least squares on the selected rows, treating the input as held between samples. R² is an in-sample score. A high score can still hide a systematic error.</p>
          <p>The lab withholds tuning if R² falls below 0.90, RMSE exceeds 10% of the change, the baseline or tail drifts too far, or the data do not resolve the rise or settling. These are screening heuristics.</p>
          <a class="inline" href="#lesson/identification">See the equations ${icon('next',16)}</a></details>`
      $('#fit-download').onclick=()=>download('fit',['elapsed_s,input,output,fitted,residual',...rows.map((r,j)=>[...r,m.predicted[j],m.residual[j]].join(','))].join('\r\n'))
      const residual=$('#residual .plots')
      $('#residual').ontoggle=()=>{
        if($('#residual')?.open){
          graphs.set(residual,[plot('Residual',[trace('Observed − fitted',samples(m.residual)),constant('Zero',0,end)])])
          redraw()
        }else graphs.delete(residual)
      }
      if(m.problems.length)$('#comparison').innerHTML='<p class="problem">Tuning comparison withheld. Review the selected window and model assumptions.</p>'
      else{$('#comparison').innerHTML=comparisonHeader();outcomes(m)}
    }catch(e){$('#issue').textContent=e.message}
    redraw()
  }
  function mount(){
    const {record,selected,demo,title}=current
    $('#file-title').textContent=title
    $('#clear').hidden=!!demo
    $('#row-count').textContent=record.rows.length+' rows'
    const mapping=$('#mapping')
    mapping.innerHTML=`<h2>Signals</h2>
      ${['t','u','y'].map((key,i)=>`<label>${['Time','Actuator input','Measured output'][i]}<select name="${key}"></select></label>`).join('')}
      <label>Time format<select name="unit">${Object.entries(unitLabels).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
      <div class="window"><label>First row<input type="number" name="first" min="1" max="${record.rows.length}" value="${selected?.first??1}" required></label>
      <label>Last row<input type="number" name="last" min="1" max="${record.rows.length}" value="${selected?.last??Math.min(20000,record.rows.length)}" required></label></div>
      <label class="at-start"><input type="checkbox" name="atStart"> Step at first row</label>
      <div class="window" id="initial" hidden>
        <label>Prior input<input type="number" step="any" name="beforeU" required></label>
        <label>Prior output<input type="number" step="any" name="beforeY" required></label>
      </div>
      <button class="button">Fit selected rows ${icon('next',18)}</button>
      <span class="note">Data rows start at 1. Time starts at the first selected row.</span>`
    for(const [i,key] of ['t','u','y'].entries()){
      const sel=mapping.elements[key]
      record.headers.forEach((h,j)=>sel.add(new Option((j+1)+' · '+h,j)))
      sel.value=(selected??record).cols[i]
    }
    mapping.elements.unit.value=selected?.unit??record.unit
    const {atStart,beforeU,beforeY}=mapping.elements
    atStart.checked=!!selected?.initial
    beforeU.value=selected?.initial?.input??''
    beforeY.value=selected?.initial?.output??''
    function showInitial(){
      $('#initial').hidden=beforeU.disabled=beforeY.disabled=!atStart.checked
    }
    showInitial()
    mapping.oninput=()=>{
      showInitial()
      clear()
      $('#issue').textContent='Select Fit selected rows to update the model.'
    }
    mapping.onsubmit=e=>{e.preventDefault();analyze()}
    analyze()
  }
  async function load(file){
    if(!file)return
    const ticket=++request
    clear();$('#mapping').replaceChildren()
    $('#issue').textContent='Reading the CSV…'
    $('#file-title').textContent=file.name
    $('#row-count').textContent=''
    $('#clear').hidden=false
    current=null
    try{
      if(file.size>10*1024*1024)throw Error('Please choose a CSV under 10 MB.')
      const raw=await file.text()
      if(disposed||ticket!==request)return
      current={record:parseRecord(raw),title:file.name}
      mount()
    }catch(e){if(!disposed&&ticket===request)$('#issue').textContent=e.message}
  }
  const input=$('#file'),zone=$('.studio')
  $('#choose').onclick=()=>input.click()
  input.onchange=()=>{load(input.files[0]);input.value=''}
  $('#clear').onclick=()=>{request++;current=example();mount()}
  $('#sample').onclick=()=>download('example',sampleCSV())
  zone.ondragover=e=>{e.preventDefault();zone.classList.add('dragging')}
  zone.ondragleave=()=>zone.classList.remove('dragging')
  zone.ondrop=e=>{e.preventDefault();zone.classList.remove('dragging');load(e.dataTransfer.files[0])}
  mount()
  return ()=>{disposed=true;resize.disconnect();graphs.clear()}
}
