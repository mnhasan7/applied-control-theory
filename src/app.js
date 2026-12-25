import { lessons, findLesson, topics, search } from './catalog.js'
import { icon,brand } from './icons.js'
import { hero,animateField } from './art/response-field.js'
import {leadEquation} from './math.js'
import { figure } from './art/figures.js'
import { renderReader,renderLab,renderReference } from './reader.js'
import {renderStudio} from './studio.js'
import {initAnalytics,trackPage} from './analytics.js'

const $=s=>document.querySelector(s)
const main=$('main'),dialog=$('dialog')
let prefs={saved:[],done:[],last:'',view:'list'}
const storageKey='applied-control-theory.v1'
try{Object.assign(prefs,JSON.parse(localStorage.getItem(storageKey)??localStorage.getItem('stepwake.v1')))}catch{}
let category='',dispose,timeout
function announce(message){
  $('#notice').textContent=message
  $('#notice').classList.add('show')
  clearTimeout(timeout)
  timeout=setTimeout(()=>$('#notice').classList.remove('show'),2400)
}
function persist(){
  try{localStorage.setItem(storageKey,JSON.stringify(prefs))}
  catch{announce('Progress is available for this session only.')}
}
function header(active) {
  $('header').innerHTML=`<div class="wrap top">
    ${brand}
    <nav aria-label="Main">${[['lessons','Lessons'],['lab','Playground'],['csv','CSV lab'],['reference','Reference']].map(([id,text])=>
      `<a href="#${id}" ${active===id?'aria-current="page"':''}>${text}</a>`).join('')}</nav>
    <div class="utilities">
      <button data-search aria-label="Search lessons" title="Search lessons (/)">${icon('search',19)}<span>Search</span></button>
      <a href="#saved" aria-label="Saved lessons" ${active==='saved'?'aria-current="page"':''}>${icon('book',20,prefs.saved.length>0)}<span>Saved</span></a>
      <a class="github" href="https://github.com/mnhasan7/applied-control-theory" aria-label="Applied Control Theory on GitHub"><svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6V21c-3.3.7-4-1.4-4-1.4-.6-1.4-1.4-1.8-1.4-1.8-1.1-.8.1-.8.1-.8 1.2.1 1.8 1.3 1.8 1.3 1.1 1.9 2.8 1.4 3.5 1.1.1-.8.4-1.4.8-1.7-2.7-.3-5.5-1.3-5.5-6a4.7 4.7 0 0 1 1.2-3.2c-.1-.3-.5-1.6.1-3.2 0 0 1-.3 3.3 1.2a11.6 11.6 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.9.1 3.2a4.7 4.7 0 0 1 1.2 3.2c0 4.7-2.8 5.7-5.5 6 .5.4.9 1.1.9 2.2v3.4c0 .3.2.7.8.6A12 12 0 0 0 12 .5"/></svg><span>GitHub ↗</span></a>
    </div>
  </div>`
}
function bookmark(l){
  const saved=prefs.saved.includes(l.id)
  return `<button class="bookmark ${saved?'chosen':''}" data-save="${l.id}" aria-pressed="${saved}" aria-label="Save ${l.title}" title="${saved?'Remove from saved':'Save lesson'}">${icon('book',20,saved)}</button>`
}
function completion(l) {
  const complete=prefs.done.includes(l.id)
  return `<button class="button ${complete?'complete':''}" data-complete="${l.id}" aria-pressed="${complete}">${icon('check',18)} ${complete?'Completed':'Mark complete'}</button>`
}
function row(l){
  return `<li class="lesson-entry">
    <div class="entry-row">
      <a class="entry-link" href="#lesson/${l.id}">
        ${figure(l.id)}
        <div class="entry-label"><h3><span class="number">${prefs.done.includes(l.id)?`<span class="tick" aria-label="Completed">${icon('check',16)}</span>`:l.no}</span> ${l.title}</h3><p>${l.story}</p></div>
        <span class="meta"><span>${l.group} · </span>${l.minutes} min</span>
      </a>${bookmark(l)}
      <button class="expand" aria-expanded="false" aria-controls="preview-${l.id}" data-preview="${l.id}" aria-label="Preview ${l.title}" title="Preview equation"></button>
    </div>
    <div class="preview" id="preview-${l.id}" hidden></div>
  </li>`
}
function showList(saved) {
  const all=saved?lessons.filter(l=>prefs.saved.includes(l.id)):lessons
  const selected=all.filter(l=>!category||l.group===category)
  $('#library').innerHTML=`
    <div class="browse">
      <h2>${saved?'Saved':'Lessons'}</h2>
      <select aria-label="Filter lessons by topic" class="mobile-filter">
       ${['',...topics].map(c=>`<option value="${c}" ${category===c?'selected':''}>${c||'All topics'}</option>`).join('')}
      </select>
      <div class="topics" role="group" aria-label="Filter by topic">
       ${['',...topics].map(c=>`<button aria-pressed="${c===category}" data-group="${c}">${c||'All'}</button>`).join('')}
      </div>
      <div class="views" role="group" aria-label="Change layout">
       ${['list','grid'].map(view=>`<button aria-label="${view==='list'?'List':'Grid'} view" data-view="${view}" aria-pressed="${prefs.view===view}">${icon(view,19)}</button>`).join('')}
      </div>
    </div>
    ${selected.length?`<ol class="lessons ${prefs.view}">${selected.map(row).join('')}</ol>`:
    `<section class="empty"><h2>${all.length?'No saved lessons in this topic':'Keep a lesson handy'}</h2><p>Use the bookmark beside a lesson to save it on this device.</p><a class="button" href="#home">Browse lessons ${icon('next')}</a></section>`}`
  $('.mobile-filter').onchange=e=>{
    category=e.target.value
    showList(saved)
    $('.mobile-filter').focus({preventScroll:true})
  }
}
function home(saved){
  if(saved||location.hash==='#lessons')category=''
  main.innerHTML=`<div class="wrap">${saved?`<div class="page-title"><h1>Saved lessons</h1><p>${prefs.done.length} of ${lessons.length} lessons completed</p></div>`:hero}<section id="library" aria-label="Lessons"></section></div>`
  if(!saved){
    dispose=animateField($('.showcase'))
    const next=prefs.done.includes(prefs.last)?lessons.find(l=>!prefs.done.includes(l.id)):findLesson(prefs.last)
    if(next){
      $('#begin').href='#lesson/'+next.id
      $('#begin').innerHTML='Continue '+icon('next',17)
    }
  }
  showList(saved)
}

function openSearch(){
  dialog.innerHTML=`<form method="dialog">${icon('search',22)}
    <input type="search" placeholder="Search topics or problems" aria-label="Search topics or problems" autofocus>
    <button type="button" aria-label="Close search">${icon('close')}</button></form><div id="matches"></div>`
  function match(){
    const results=search($('dialog input').value)
    $('#matches').innerHTML=results.length?results.map(l=>
      `<a href="#lesson/${l.id}"><span class="number">${l.no}</span><div><strong>${l.title}</strong><p>${l.story}</p></div>${icon('next')}</a>`).join(''):'<p class="none">No matches. Try “delay”, “PID” or “energy”.</p>'
    $('#matches').scrollTop=0
  }
  match()
  $('dialog input').oninput=match
  $('dialog form button').onclick=()=>dialog.close()
  $('dialog form').onsubmit=e=>{
    e.preventDefault()
    $('#matches a')?.click()
  }
  dialog.showModal()
  $('dialog input').focus()
}
dialog.addEventListener('click',e=>{
  if(e.target.closest('a')||e.target===dialog)dialog.close()
})
document.addEventListener('keydown',e=>{
  if(!dialog.open && !e.target.matches('input,textarea,select') && (e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key==='k'))){
    e.preventDefault()
    openSearch()
  }
})
document.addEventListener('click',e=>{
  const a=e.target.closest('a')
  if(a && a.getAttribute('href')==='#content'){e.preventDefault(); main.focus();return}
  if(a && a.hash===location.hash && a.host===location.host){
    if(a.hash==='#lessons'){category='';showList(false);$('#library').scrollIntoView()}
    else window.scrollTo(0,0)
  }
  const b=e.target.closest('button')
  if(!b)return
  if(b.matches('.diagram-scale')){
    const enlarged=b.closest('figure').classList.toggle('enlarged')
    b.setAttribute('aria-pressed',enlarged)
    b.textContent=enlarged?'Fit diagram':'Enlarge diagram'
    return
  }
  const {save,group,view,complete}=b.dataset
  if(b.dataset.preview){
    const l=findLesson(b.dataset.preview),host=$('#preview-'+l.id),opening=host.hidden
    if(opening&&!host.hasChildNodes()){
      host.innerHTML=leadEquation(l.id)+`<div class="preview-links"><a class="inline" href="#lesson/${l.id}">Read lesson ${icon('next',16)}</a><a class="inline" href="#lab/${l.id}">Run experiment ${icon('link',16)}</a></div>`
      observeEquations()
    }
    host.hidden=!opening
    b.setAttribute('aria-expanded',opening)
    b.title=opening?'Close preview':'Preview equation'
    return
  }
  if(b.hasAttribute('data-search'))openSearch()
  const saved=location.hash==='#saved'
  if(group!==undefined || view){
    if(view){prefs.view=view;persist()}
    if(group!==undefined)category=group
    showList(saved)
    $(view?`[data-view="${view}"]`:`[data-group="${group}"]`).focus({preventScroll:true})
  }
  if(save || complete){
    const key=save?'saved':'done',id=save||complete,l=findLesson(id)
    const was=prefs[key].includes(id)
    prefs[key]=was?prefs[key].filter(v=>v!==id):[...prefs[key],id]
    announce(save?(was?'Removed from saved':'Lesson saved'):(was?'Marked incomplete':'Lesson completed'))
    persist()
    if(saved){showList(true)}
    else {
      b.outerHTML=save?bookmark(l):completion(l)
      $(save?`[data-save="${id}"]`:`[data-complete="${id}"]`).focus({preventScroll:true})
    }
    $('.utilities a svg').setAttribute('fill',prefs.saved.length?'currentColor':'none')
  }
})
$('footer').innerHTML=`<div class="wrap bottom"><span>© ${new Date().getFullYear()} Mohammad Hasan</span><a href="#reference">Formulas &amp; sources ${icon('link',16)}</a></div>`
initAnalytics($('footer .bottom'))
function route(){
  dispose?.()
  dispose=null
  if(dialog.open)dialog.close()
  const [path,id]=location.hash.slice(1).split('/')
  const l=findLesson(id)
  header(['saved','lab','reference','csv'].includes(path)?path:'lessons')
  let title=''
  if(path==='lesson' && l){
    title=l.title
    prefs.last=l.id
    persist()
    dispose=renderReader(main,l,{bookmark,completion})
  }else if(path==='lab'){
    title='Playground'
    dispose=renderLab(main,l||lessons[0])
  }else if(path==='csv'){
    title='Step-test CSV lab'
    dispose=renderStudio(main)
  }else if(path==='reference'){
    title='Reference'
    renderReference(main)
  }else{
    if(path==='saved')title='Saved lessons'
    home(path==='saved')
  }
  document.title=(title?title+' · ':'')+'Applied Control Theory'
  trackPage(path,l?.id)
  observeEquations()
  window.scrollTo(0,0)
  main.focus({preventScroll:true})
  if(path==='lessons')$('#library').scrollIntoView()
}
const equationWidth=new WeakMap()
const equationSize=new ResizeObserver(entries=>{
  for(const entry of entries){
    const el=entry.target,w=el.clientWidth
    if(!w||!el.isConnected||equationWidth.get(el)===w)continue
    equationWidth.set(el,w)
    const display=el.querySelector('.katex-display')
    if(!display)continue
    display.style.fontSize=''
    const ratio=(w-5)/display.scrollWidth
    const desired=ratio<.98?(Math.max(.76,ratio)*100).toFixed(1)+'%':''
    display.style.fontSize=desired
  }
})
function observeEquations(){
  equationSize.disconnect()
  main.querySelectorAll('.display-equation').forEach(el=>equationSize.observe(el))
}
window.addEventListener('hashchange',route)
route()
