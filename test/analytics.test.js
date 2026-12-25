import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {pageKey} from '../src/analytics.js'
import {lessons} from '../src/catalog.js'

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
  runInNewContext(code.replace("const id=''","const id='G-TESTONLY'"),context)
  assert.equal(scripts.length,1)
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
