import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {pageKey,initAnalytics,trackPage,trackComparison} from '../src/analytics.js'
import {lessons} from '../src/catalog.js'

test('consent gates tracking and withdrawal stops events',t=>{
  const allow={},decline={},messages=[],frames=[]
  const globals={
    location:{origin:'https://mnhasan7.github.io',pathname:'/applied-control-theory/'},
    window:{addEventListener(){}},localStorage:{getItem(){},setItem(){}},
    document:{cookie:'',querySelector:()=>({after(){}}),body:{append:f=>frames.push(f)},
      createElement:()=>({querySelectorAll:()=>[allow,decline],remove(){},
        setAttribute(){},contentWindow:{postMessage:m=>messages.push(m)}})}
  }
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{configurable:true,value})
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
  }
  initAnalytics({append(){}})
  trackPage('csv')
  assert.equal(frames.length,0)
  allow.onclick()
  assert.equal(frames.length,1)
  frames[0].onload()
  trackComparison()
  decline.onclick()
  trackPage('home')
  assert.deepEqual(messages,[{name:'page_view',page:'csv'},{name:'pid_compare',page:'csv'}])
})

test('only catalog routes enter analytics',()=>{
  assert.equal(pageKey('csv','private.csv'),'csv')
  assert.equal(pageKey('lesson','response?value=20'),'home')
  assert.equal(pageKey('unknown'),'home')
  for(const {id} of lessons)assert.equal(pageKey('lesson',id),'lesson/'+id)
})

test('tracking frame accepts only expected messages from the site',()=>{
  const html=readFileSync(new URL('../analytics.html',import.meta.url),'utf8')
  const origin='https://mnhasan7.github.io',site=origin+'/applied-control-theory/'
  const parent={},scripts=[]
  let receive
  const context={parent,location:{origin,href:site+'analytics.html'},
    document:{createElement:()=>({}),head:{append:s=>scripts.push(s)}},
    addEventListener:(name,fn)=>{receive=fn}}
  context.window=context
  const code=html.split('<script>')[1].split('</script>')[0]
  runInNewContext(code,context)
  assert.equal(scripts.length,1)
  assert.equal(scripts[0].src,'https://www.googletagmanager.com/gtag/js?id=G-H9KMTHB8TZ')
  assert.equal(context.dataLayer[2][1],'G-H9KMTHB8TZ')
  assert.equal(context.dataLayer[2][2].send_page_view,false)
  const data={name:'page_view',page:'csv',file:'private.csv'}
  receive({origin,source:{},data})
  receive({origin,source:parent,data:{...data,page:'csv?file=private.csv'}})
  receive({origin,source:parent,data:{...data,name:'form_submit'}})
  assert.equal(context.dataLayer.length,3)
  receive({origin,source:parent,data})
  receive({origin,source:parent,data:{...data,name:'pid_compare'}})
  assert.equal(context.dataLayer.length,5)
  assert.equal(context.dataLayer[3][2].page_location,site+'#csv')
  assert.doesNotMatch(JSON.stringify(context.dataLayer),/private/)
})
