// The original plot remains at its printed size. The lens uses a second
// copy of its SVG so fine lines stay sharp at twice the scale.
export function attachLens(figure){
  const surface=document.createElement('button')
  surface.className='scope'
  surface.type='button'
  surface.setAttribute('aria-label','Magnify fixed graph. Use the arrow keys to move the lens and Escape to close.')
  surface.setAttribute('aria-pressed','false')
  surface.title='Click to magnify the graph'
  const sheet=document.createElement('span')
  sheet.className='sheet'
  sheet.append(...figure.querySelectorAll('svg'))
  surface.append(sheet)
  surface.insertAdjacentHTML('beforeend','<span class="inspect" aria-hidden="true">2×</span><span class="lens" aria-hidden="true"></span><span class="ring" aria-hidden="true"></span>')
  figure.prepend(surface)
  const lens=surface.querySelector('.lens')
  let x=.5,y=.5
  function move(a,b){
    x=Math.max(0,Math.min(1,a))
    y=Math.max(0,Math.min(1,b))
    surface.style.setProperty('--x',100*x+'%')
    surface.style.setProperty('--y',100*y+'%')
  }
  function pointer(e){
    const rect=surface.getBoundingClientRect()
    move((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height)
  }
  function focusOnCurve(){
    const graph=[...sheet.querySelectorAll('svg')].find(svg=>svg.clientWidth)
    const feature=graph?.querySelector('.ink-note')?.previousElementSibling
    if(feature){
      const r=feature.getBoundingClientRect()
      pointer({clientX:r.left+r.width/2,clientY:r.top+r.height/2})
      return
    }
    const line=graph?.querySelector('path[stroke-width="2"]')
    if(line){
      const point=line.getPointAtLength(line.getTotalLength()/2).matrixTransform(line.getScreenCTM())
      pointer({clientX:point.x,clientY:point.y})
      return
    }
    move(.5,.5)
  }
  function enable(on){
    if(on&&!lens.firstChild)lens.append(sheet.cloneNode(true))
    surface.setAttribute('aria-pressed',String(on))
    surface.title=on?'Click to close':'Click to magnify the graph'
  }
  const on=()=>surface.getAttribute('aria-pressed')==='true'
  surface.onclick=e=>{
    if(!on()){
      if(!e.detail||e.target.closest('.inspect'))focusOnCurve()
      else pointer(e)
    }
    enable(!on())
  }
  surface.onpointermove=e=>{if(on()&&e.pointerType==='mouse')pointer(e)}
  surface.onkeydown=e=>{
    if(!on())return
    if(e.key==='Escape'){enable(false);return}
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key]
    if(d){
      e.preventDefault()
      move(x+d[0]*.045,y+d[1]*.08)
    }
  }
  surface.onblur=()=>enable(false)
}
