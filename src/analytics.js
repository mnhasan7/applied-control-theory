import {findLesson,lessons} from './catalog.js'

const site='https://mnhasan7.github.io/applied-control-theory/'
const key='act.analytics.v1'
let frame,ready=false,current

export function pageKey(path,id){
  if(path==='lab')return 'lab/'+(findLesson(id)||lessons[0]).id
  if(path==='lesson'&&findLesson(id))return 'lesson/'+id
  return ['lessons','reference','saved','csv'].includes(path)?path:'home'
}
function send(name){
  if(ready&&current)frame.contentWindow.postMessage({name,page:current},location.origin)
}
export function trackPage(path,id){
  current=pageKey(path,id)
  send('page_view')
}
export function trackComparison(){
  if(current==='csv')send('pid_compare')
}
export function initAnalytics(footer){
  if(typeof ACT_GA_ENABLED!=='undefined'&&!ACT_GA_ENABLED)return
  if(location.origin+location.pathname!==site&&location.origin+location.pathname!==site+'index.html')return
  if(navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
  const bar=document.createElement('aside')
  bar.className='wrap privacy'
  bar.setAttribute('aria-label','Analytics preferences')
  bar.innerHTML='<p>Allow Google Analytics cookies to measure page visits and PID lab use? CSV files and input values stay in your browser. <a href="https://policies.google.com/privacy">Google privacy policy ↗</a></p><button>Allow</button><button>Decline</button>'
  document.querySelector('header').after(bar)
  const settings=document.createElement('button')
  settings.textContent='Analytics settings'
  footer.append(settings)
  const [allow,decline]=bar.querySelectorAll('button')
  settings.onclick=()=>{bar.hidden=false;allow.focus()}
  function apply(choice){
    bar.hidden=choice==='yes'||choice==='no'
    if(choice==='yes'&&!frame){
      frame=document.createElement('iframe')
      frame.hidden=true
      frame.title='Optional analytics'
      frame.referrerPolicy='no-referrer'
      frame.src=site+'analytics.html'
      frame.onload=()=>{ready=true;send('page_view')}
      document.body.append(frame)
    }else if(choice==='no'){
      ready=false
      if(frame){frame.onload=null;frame.remove();frame=null}
      for(const cookie of document.cookie.split(';')){
        const name=cookie.split('=')[0].trim()
        if(/^act_ga(_\w+)?$/.test(name))document.cookie=name+'=; Max-Age=0; Path=/applied-control-theory/; Secure'
      }
    }
  }
  function choose(value){
    try{localStorage.setItem(key,value)}catch{}
    apply(value)
  }
  allow.onclick=()=>choose('yes')
  decline.onclick=()=>choose('no')
  window.addEventListener('storage',e=>{if(e.key===key)apply(e.newValue||'no')})
  let saved
  try{saved=localStorage.getItem(key)}catch{}
  apply(saved)
}
