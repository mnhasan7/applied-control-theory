import {icon} from './icons.js'
import {lessons} from './catalog.js'
import {chapters,sources} from './chapters/index.js'
import {figure} from './art/figures.js'
import {simulator} from './simulator.js'
import {leadEquation,worked} from './math.js'
import {diagram} from './diagrams.js'
import {conceptFigure} from './concepts.js'
import {replay} from './flight.js'
import {attachLens} from './art/lens.js'

const links=c=>`<div class="sources">${c.sources.map(key=>{
  const [title,url]=sources[key]
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ${icon('link',15)}</a>`
}).join('')}</div>`
const formula=id=>leadEquation(id)+diagram(id)+'<p>'+chapters[id].detail+'</p>'
export function renderReader(main,l,{completion,bookmark}){
  const c=chapters[l.id]
  const next=lessons[l.index+1],prev=lessons[l.index-1]
  main.innerHTML=`<article class="reading">
    <div class="read-nav"><a href="#lessons">${icon('prev',17)} Lessons</a>
      <span>${l.no} / ${lessons.length}</span>
      <a href="#lab/${l.id}">Open experiment ${icon('link',17)}</a>${bookmark(l)}
    </div>
    <section class="copy lead">
      <div class="eyebrow">${l.group} <span>·</span> ${l.minutes} min</div>
      <h1>${l.title}</h1>
      ${leadEquation(l.id)}
      ${conceptFigure(l.id)}
      ${diagram(l.id)}
    </section>
    <section class="copy">
      <div class="story-title">${figure(l.id)}<h2>${l.story}</h2></div>
      <p>${c.opening}</p>
      <p>${c.insight}</p>
      <h2>${c.title}</h2>
      ${worked(l.id)}
    </section>
    <section class="lab" aria-label="Interactive experiment"></section>
    <section class="copy">
      ${c.explanation.map(text=>`<p>${text}</p>`).join('')}
      <details><summary>Model assumptions</summary><p>${c.detail}</p></details>
      <h2>In practice</h2><p>${c.apply}</p>
      <details><summary>Sources &amp; further reading</summary>${links(c)}</details>
      <div class="end-actions">${completion(l)}
        ${next?`<a href="#lesson/${next.id}">Next · ${next.title} ${icon('next')}</a>`:`<a href="#home">Back to lessons ${icon('next')}</a>`}</div>
      ${prev?`<a class="previous" href="#lesson/${prev.id}">${icon('prev',16)} ${prev.title}</a>`:''}
    </section>
  </article>`
  attachLens(main.querySelector('.concept'))
  return simulator(main.querySelector('.lab'),l.id,'lesson',replay)
}

export function renderLab(main,l){
  main.innerHTML=`<div class="wrap playground">
    <div class="bench">
      <aside><h1 class="eyebrow">Playground</h1><label for="experiment">Choose an experiment</label>
        <select id="experiment">${lessons.map(a=>`<option value="${a.id}" ${l===a?'selected':''}>${a.no} · ${a.title}</option>`).join('')}</select>
        <nav aria-label="Simulations">${lessons.map(a=>`<a href="#lab/${a.id}" ${l===a?'aria-current="page"':''}><span class="number">${a.no}</span>${a.title}</a>`).join('')}</nav>
      </aside>
      <div class="workspace">
        <div class="lab-name"><h2>${l.title}</h2><a class="inline" href="#lesson/${l.id}">Read lesson ${icon('next',18)}</a></div>
        <section class="lab" aria-label="Interactive experiment"></section>
        <details><summary>Model &amp; assumptions</summary>${formula(l.id)}${links(chapters[l.id])}</details>
      </div>
    </div></div>`
  main.querySelector('select').onchange=e=>{location.hash='lab/'+e.target.value}
  const close=simulator(main.querySelector('.lab'),l.id,'lab',replay)
  main.querySelector('.lab-name').append(main.querySelector('.actions'))
  return close
}

export function renderReference(main){
  main.innerHTML=`<div class="wrap reference"><div class="page-title"><h1>Reference</h1><p>Start with a problem. Open a row for the model, its limits, and the sources.</p></div>
    <section>${lessons.map(l=>{
      const c=chapters[l.id]
      return `<details><summary><span class="number">${l.no}</span><b>${l.title}</b><span>${c.problem}</span></summary>
        <div class="ref-body">${leadEquation(l.id)}${diagram(l.id)}${worked(l.id)}<p>${c.detail}</p><p>${c.apply}</p>
        <div><a class="inline" href="#lesson/${l.id}">Read lesson ${icon('next',16)}</a><a class="inline" href="#lab/${l.id}">Run experiment ${icon('next',16)}</a></div>
        ${links(c)}</div></details>`
    }).join('')}</section>
    <p class="limits">The stories and numbers are illustrative. These simulations use simplified models for learning. They do not establish settings or operating limits for real equipment. Sources open online.</p>
    </div>`
}
