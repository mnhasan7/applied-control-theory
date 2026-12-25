const paths = {
  search:'<circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/>',
  book:'<path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z"/>',
  next:'<path d="M3.5 12h17M14 5.5l6.5 6.5L14 18.5"/>',
  prev:'<path d="M20 12H3.5M10 5.5L3.5 12 10 18.5"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  close:'<path d="M5 5l14 14M5 19 19 5"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  reset:'<path d="M3.5 4v5.5H9m-5.2 0A8.5 8.5 0 1 1 4 16"/>',
  play:'<path fill="currentColor" d="M6 4v16l13-8Z"/>',
  pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  link:'<path d="M6 18 18 6M6 6h12v12"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3"/>',
  grid:'<path d="M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z"/>'
}
export const icon=(name,size=19,fill=false)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
export const brand=`<a class="brand" href="#home" aria-label="Applied Control Theory home"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" fill="none"><path d="m3 5 7 7-7 7m9 0h10"/></svg><span>ACT</span></a>`
