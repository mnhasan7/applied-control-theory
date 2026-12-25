const fields=[
  ['u0','Input before',30],['u1','Input after',40],
  ['y0','Output before',80],['y1','Output plateau',86],
  ['delay','First response (s)',5],['cross','63.2% crossing (s)',65]
]
const fmt=x=>Number(x.toPrecision(6)).toString()

// Unit-independent, provided both readings of each signal use the same units.
export function identify({u0,u1,y0,y1,delay,cross}){
  const error=msg=>({error:msg})
  if(![y0,y1].every(Number.isFinite))return error('Enter both output readings.')
  const target=y0+(1-1/Math.E)*(y1-y0)
  if(y1===y0)return error('The output did not change. This trace cannot identify a time constant.')
  if(!Number.isFinite(target))return error('Use a smaller numerical scale for the readings.')
  if(![u0,u1,delay,cross].every(Number.isFinite))return {target,...error('Fill in the remaining readings.')}
  if(u1===u0)return {target,...error('The input step must be nonzero.')}
  if(delay<0||cross<=delay)return {target,...error('The delay must be nonnegative. The crossing must come after the first response.')}
  const k=(y1-y0)/(u1-u0)
  if(!Number.isFinite(k)||k===0)return {target,...error('Use a smaller numerical scale for the readings.')}
  return {target,k,tau:cross-delay,delay}
}

export function worksheet(el){
  el.innerHTML=`<details class="worksheet">
    <summary>Use your own step-test readings</summary>
    <p>Use a single open-loop step with a clear plateau and a monotonic response. Keep the input units consistent and do the same for the output. Measure both times from the command change at 0 s.</p>
    <div class="entries">${fields.map(([key,label,value],i)=>`
      ${i===4?'<p id="crossing"></p>':''}
      <label>${label}<input name="${key}" type="number" step="any" value="${value}"></label>`).join('')}
    </div>
    <div id="estimate" aria-live="polite"></div>
    <button class="inline" type="button">Restore example</button>
  </details>`
  const inputs=Array.from(el.querySelectorAll('input'))
  function report(){
    const fit=identify(Object.fromEntries(inputs.map(i=>[i.name,i.valueAsNumber])))
    el.querySelector('#crossing').textContent=fit.target==null?'Read the first response and the 63.2% crossing from the trend.':
      'Find where the output first reaches '+fmt(fit.target)+' on the trend. That is 63.2% of the way to the new plateau.'
    const output=el.querySelector('#estimate')
    if(fit.error){output.textContent=fit.error;return}
    output.innerHTML=`<b>K = ${fmt(fit.k)}</b> output units per input unit &nbsp; · &nbsp; <b>θ = ${fmt(fit.delay)} s</b> &nbsp; · &nbsp; <b>τ = ${fmt(fit.tau)} s</b>
      <p>${fit.k<0?'This model has negative gain. The heating example in PI tuning assumes positive gain.':fit.delay===0?'No measurable delay. The tuning experiment requires a positive delay.':'These are estimates from the readings above. Compare them with another step under similar conditions.'}</p>`
  }
  el.addEventListener('input',report)
  el.querySelector('button').onclick=()=>{
    inputs.forEach(input=>input.value=input.defaultValue)
    report()
  }
  report()
}
