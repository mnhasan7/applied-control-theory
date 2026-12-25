import {icon} from './icons.js'
import {draw} from './plot.js'
import {chapters} from './chapters/index.js'
import labs,{defaults} from './labs.js'
import {worksheet} from './worksheet.js'

const experiments=new Map()
let transferred=false
const field=c=>`<div class="parameter">
    <label for="param-${c.key}">${c.name}</label>
    ${c.options?`<select id="param-${c.key}" name="${c.key}">${c.options.map(v=>`<option>${v}</option>`).join('')}</select>`:
    `<output for="param-${c.key}"></output><input name="${c.key}" id="param-${c.key}" type="range" min="${c.min}" max="${c.max}" step="${c.step}">`}
  </div>`
export function csv(id,params,plots){
  const table=[['lesson',...Object.keys(params),'plot','series','x_unit','y_unit','x','y']]
  for(const p of plots)for(const s of p.series)for(const [x,y] of s.pts){
    table.push([id,...Object.values(params),p.y,s.label,p.x,p.y,x,y])
  }
  return table.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
}
function download(id,params,plots){
  const data=csv(id,params,plots)
  const url=URL.createObjectURL(new Blob(['\uFEFF'+data],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url
  a.download='act-'+id+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
}

export function simulator(el,id,mode,replay){
  const lab=labs[id]
  let p=experiments.get(id)||defaults(lab)
  el.innerHTML=`
    <div class="lab-head">
      <h2>${mode==='lab'?'Experiment':'Try it yourself'}</h2>
      <div class="actions">
        <button id="reset">${icon('reset',16)}Reset</button>
        <button id="export" aria-label="Download chart data as CSV">${icon('download',17)}CSV</button>
      </div>
    </div>
    <p class="prompt">${chapters[id].prompt} ${['test','identification','tuning','pid'].includes(id)?`<a class="inline" href="#csv">Analyze a step-test CSV ${icon('next',16)}</a>`:''}</p>
    <div class="experiment">
      <div class="tools">
        <div class="params">${lab.controls.map(field).join('')}</div>
        <div id="apply"></div>
      </div>
      <div class="plots"></div>
    </div>
    <div class="outcome" aria-live="polite" aria-atomic="true">
      <dl class="stats"></dl><p class="finding"></p>
    </div>`
  const $=s=>el.querySelector(s),host=$('.plots')
  let result
  function redraw(){
    const w=host.clientWidth
    if(w<1)return
    host.replaceChildren()
    for(const plot of result.plots){
      const box=document.createElement('figure')
      host.append(box)
      const chart=draw(box,plot,w,result.plots.length>1)
      if(id==='response'&&replay)replay(box,chart)
    }
  }
  function update(){
    experiments.set(id,p)
    for(const c of lab.controls){
      const input=$('#param-'+c.key)
      const value=p[c.key]
      input.value=value
      if(c.options)continue
      input.previousElementSibling.value=value+(c.unit?' '+c.unit:'')
      input.style.setProperty('--fill',100*(value-c.min)/(c.max-c.min)+'%')
    }
    result=lab.run(p)
    redraw()
    $('.stats').innerHTML=Object.entries(result.stats).map(([label,v])=>`<div><dt>${label}</dt><dd>${v}</dd></div>`).join('')
    $('.finding').textContent=result.finding
    if(result.apply){
      const {key,value,label}=result.apply
      $('#apply').innerHTML=`<button class="inline" ${p[key]===value?'disabled':''}>${p[key]===value?'Best speed applied':label} ${icon('next',16)}</button>`
      $('#apply button').onclick=()=>{p[key]=value;update()}
    }
    if(result.transfer){
      $('#apply').innerHTML=`<a class="inline" href="#${mode}/tuning">Tune this model ${icon('next',16)}</a>`
      $('#apply a').onclick=()=>{
        const {k,tau,delay}=p
        experiments.set('tuning',{...defaults(labs.tuning),k,tau,delay})
        transferred=true
      }
    }
    if(id==='tuning')$('#apply').textContent=transferred?'Using the model from your step test.':''
  }
  $('.params').oninput=e=>{
    const t=e.target
    p[t.name]=t.type==='range'?t.valueAsNumber:t.value
    if(id==='tuning'&&['k','tau','delay'].includes(t.name))transferred=false
    update()
  }
  $('#reset').onclick=()=>{
    if(id==='tuning')transferred=false
    p=defaults(lab)
    update()
  }
  $('#export').onclick=()=>download(id,p,result.plots)
  update()
  if(id==='test'){
    const sheet=document.createElement('div')
    el.append(sheet)
    worksheet(sheet)
  }
  let prevWidth=host.clientWidth
  const resize=new ResizeObserver(()=>{
    if(host.clientWidth!==prevWidth){prevWidth=host.clientWidth;redraw()}
  })
  resize.observe(host)
  return ()=>resize.disconnect()
}
