import {fmt} from './labs.js'

const ink='#141414'
function number(x,d=3){
  return x!==0&&(Math.abs(x)<Math.max(1e-4,10**-d)||Math.abs(x)>=1e5)?x.toExponential(2):fmt(x,d)
}
function niceTicks(min,max,count){
  const step=(max-min)/count,pow=10**Math.floor(Math.log10(step))
  const size=pow*[1,2,2.5,5,10].find(v=>v>=step/pow-1e-8)
  const values=[]
  const start=Math.ceil(min/size-1e-9)
  for(let j=0;j<count+3 && start+j<=Math.floor(max/size+1e-9);j++){
    const value=(start+j)*size
    values.push([value,number(value,Math.max(1,1-Math.floor(Math.log10(size))))])
  }
  return values
}
function color(style){
  if(style==='third')return '#555'
  if(style==='raw')return '#929292'
  return ['dash','stepDash'].includes(style)?'#666':style==='alt'?'#333':ink
}
function pen(style){
  const ref=style==='dash'||style==='stepDash'
  const dash=ref?'4 6':style==='alt'?'11 5':style==='third'?'1 4.4':'none'
  const width=style==='raw'?1.3:ref?1.5:2.35
  return `fill="none" stroke="${color(style)}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${width}" stroke-dasharray="${dash}"`
}
export function swatch(style){
  const shape=style==='dot'?' <circle cx="14" cy="6" r="3.5"/>':
    style==='square'?'<rect x="10" y="2" width="8" height="8" fill="none" stroke="currentColor" stroke-width="2"/>':
    style==='bars'?'<path stroke="currentColor" stroke-width="3" d="M9 11V5M14 11V1M19 11V7"/>':
    `<path d="M2 6H27" ${pen(style)}/>`
  return `<svg class="swatch" width="29" height="12" viewBox="0 0 29 12" aria-hidden="true">${shape}</svg>`
}
export function draw(root,p,width,short){
  const h=short?195:254,w=Math.max(225,Math.floor(width)),right=w-15,top=11,bottom=h-30
  const all=p.series.flatMap(s=>s.pts)
  let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity
  for(const [x,y] of all){
    xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)
  }
  const margin=Math.max((ymax-ymin||1)*.09,Math.abs(ymax)*1e-12,1e-16)
  ymin=p.floor??(ymin-margin)
  ymax+=margin
  const scale=x=>p.log?Math.log10(x):x
  const X=x=>left+(right-left)*(scale(x)-scale(xmin))/(scale(xmax)-scale(xmin))
  const Y=y=>top+(bottom-top)*(ymax-y)/(ymax-ymin)
  const xt=p.log?(w<400?[.1,1,10]:[.1,.2,.5,1,2,5,10]).map(x=>[x,x]):niceTicks(xmin,xmax,Math.max(2,Math.min(7,Math.floor((w-65)/(xmax>1e4||xmax<.01?75:53)))))
  const yt=p.binary?[[0,'0'],[1,'1']]:niceTicks(ymin,ymax,short?5:6)
  const left=Math.max(w<390?40:49,...yt.map(([,t])=>8+t.length*7))
  const segment=(x,y,x2,y2,dash='')=>`<path d="M${x} ${y}L${x2} ${y2}" stroke-dasharray="${dash}"/>`
  const series=p.series.map(({style,pts})=>{
    const c=color(style)
    const [x,y]=pts[0]
    if(style==='dot')return pts.map(([a,b])=>`<circle cx="${X(a)}" cy="${Y(b)}" r="${pts.length>1?3.5:5}" fill="${c}" stroke="var(--paper)" stroke-width="1.1"/>`).join('')
    if(style==='square')return `<rect x="${X(x)-7}" y="${Y(y)-7}" width="14" height="14" stroke="${c}" stroke-width="2" fill="none"/>`
    if(style==='bars')return pts.filter(([,v])=>v>1e-10).map(([a,b])=>`<rect x="${X(a)-3.5}" y="${Y(b)}" width="7" height="${Y(0)-Y(b)}" fill="${c}"/><text x="${X(a)}" y="${Y(b)-5}" text-anchor="middle">${fmt(a)}</text>`).join('')
    const path=pts.map(([a,b],i)=>{
      const x=X(a).toFixed(2),y=Y(b).toFixed(2)
      if(i && style.startsWith('step'))return 'H'+x+'V'+y
      return (i?'L':'M')+x+' '+y
    }).join('')
    return `<path d="${path}" ${pen(style)}/>`
  }).join('')
  root.innerHTML=`<div class="plot-top"><strong>${p.y}</strong><div class="legend">${p.series.map(s=>`<span>${swatch(s.style)}${s.label}</span>`).join('')}</div></div>
    <div class="drawing">
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${p.y} against ${p.x}. ${p.series.map(s=>s.label).join(', ')}">
      ${p.band?`<rect x="${left}" y="${Y(p.band[1])}" width="${right-left}" height="${Y(p.band[0])-Y(p.band[1])}" fill="#dfdfdf"/>`:''}
      <g stroke="#dedede" stroke-width=".9">
        ${yt.map(([y])=>segment(left,Y(y),right,Y(y))).join('')}
        ${xt.map(([x])=>segment(X(x),top,X(x),bottom,'2 4')).join('')}
      </g>
      ${yt.map(([y,t])=>`<text x="${left-8}" y="${Y(y)+4}" text-anchor="end">${t}</text>`).join('')}
      ${xt.map(([x,t])=>`<text x="${Math.min(X(x),right+10-3.8*String(t).length)}" y="${bottom+19}" text-anchor="middle">${t}</text>`).join('')}
      ${p.marker?`<g stroke="#797979">${segment(X(p.marker),top,X(p.marker),bottom,'3 4')}</g>`:''}
      ${series}
      <path class="hair" stroke="#888" stroke-dasharray="2 2" visibility="hidden"/>
    </svg>
    <div class="tooltip" hidden></div></div>
    <div class="xlabel">${p.x}</div>`
  const svg=root.querySelector('svg'),tip=root.querySelector('.tooltip'),hair=svg.querySelector('.hair')
  // Snap both the hairline and its label to the same sample. This also
  // preserves the transition times of held heater and conveyor commands.
  const anchors=p.series.reduce((a,b)=>a.pts.length>=b.pts.length?a:b).pts
  const closest=(pts,pixel)=>pts.reduce((prev,q)=>Math.abs(X(q[0])-pixel)<Math.abs(X(prev[0])-pixel)?q:prev)
  function hide(){tip.hidden=true;hair.setAttribute('visibility','hidden')}
  svg.onpointerleave=hide
  svg.onpointermove=svg.onpointerdown=e=>{
    const bounds=svg.getBoundingClientRect()
    const cursor=(e.clientX-bounds.left)*w/bounds.width
    if(cursor<left-3||cursor>right+3){hide();return}
    const domain=closest(anchors,cursor)[0]
    const x=X(domain)
    const items=p.series.filter(s=>s.pts.length>1 && domain>=s.pts[0][0] && domain<=s.pts.at(-1)[0]).map(s=>{
      const nearest=closest(s.pts,x)
      return `<div>${s.label} · ${number(nearest[1])}${s.style==='dot'?' at '+number(nearest[0]):''}</div>`
    })
    hair.setAttribute('d',`M${x} ${top}V${bottom}`)
    hair.setAttribute('visibility','visible')
    tip.innerHTML=`<b>${p.x} · ${number(domain)}</b>${items.join('')}`
    tip.hidden=false
    tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth-1,x>w*.58?x-tip.offsetWidth-9:x+9))+'px'
  }
  return {X,Y,svg,anchors}
}
