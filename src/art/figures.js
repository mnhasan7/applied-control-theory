// 32-unit engineering symbols shared by the lesson list and story headings.
const drawings={
  response:'<path d="M2 8h10M20 8h10M7 8v5l6 3M25 8v5l-6 3M6 11h2v3H6zM24 11h2v3h-2zM10 15h12l-2 5h-8zM12 20l-3 5H6m14-5 3 5h3"/><circle cx="16" cy="22" r="2.4"/>',
  test:'<path d="M5 4h22v8H5zM5 12v15h22v-2H8V12M13 12v3h7v-3m0 2h9M12 19h10a6 6 0 0 1-6 6h2a6 6 0 0 1-6-6Zm10 1h3q0 3-4 3M7 8h2M23 8h2"/><circle cx="16" cy="8" r="2.3"/>',
  laplace:'<path d="M10 3v26M3 16h26M7 6l3-3 3 3m13 7 3 3-3 3M3 12l5 8m0-8-5 8M14 7c4 0 2 17 14 17"/>',
  pid:'<path d="M5 24a13 13 0 1 1 22 0ZM16 7v3M7 16h3m12 0h3M9.5 9.5l2 2M17.5 17 24 9"/><circle cx="16" cy="19" r="2.2"/>',
  tuning:'<path d="M6 3v5m0 5v16M16 3v16m0 5v5M26 3v8m0 5v13"/><rect x="2.5" y="8" width="7" height="5" rx="1"/><rect x="12.5" y="19" width="7" height="5" rx="1"/><rect x="22.5" y="11" width="7" height="5" rx="1"/>',
  windup:'<path d="M4 27v-3m24 3v-3M5 7h9v8H5zM18 7h9v8h-9z"/><rect x="1.5" y="17.5" width="29" height="7" rx="3.5"/><path d="M6 21h.3m4.6 0h.3m4.6 0h.3m4.6 0h.3m4.6 0h.3" stroke-width="2.5"/>',
  fourier:'<circle cx="16" cy="16" r="14"/><circle cx="16" cy="16" r="2.6"/>'+[0,120,240].map(a=>`<path d="M14 14C7 7 20 2 21 7c.6 3-3 3-4 6" transform="rotate(${a} 16 16)"/>`).join(''),
  sampling:'<circle cx="16" cy="16" r="12.5"/><circle cx="16" cy="16" r="3"/><path d="M16 3.5V13m0 6v9.5M3.5 16H13m6 0h9.5M7 7l7 7m4 4 7 7M7 25l7-7m4-4 7-7"/>',
  margins:'<path d="M5 6a14 14 0 0 0 21 18zM15.5 15 23 7M12 24l-2 5h12l-2-4M26 4q3 1 3 5"/><circle cx="24" cy="6" r="1.5"/>',
  optimization:'<path d="M3 13V7h16v15H12M3 19v3h2m14-11h6l5 7v4h-2M22 22h-3M1 13h7M1 16h5M22 12v5h7"/><circle cx="8.5" cy="23" r="3.4"/><circle cx="25" cy="23" r="3.4"/>',
  convex:'<path d="M3 5h26v21H3zM16 5v21M6 21.5h7m6 0h7M5 29h22"/>'+[9.5,22.5].map(x=>`<circle cx="${x}" cy="13" r="4"/><path d="M${x-2.8} 10.2l5.6 5.6m-5.6 0 5.6-5.6"/>`).join(''),
  mpc:'<rect x="4" y="3" width="24" height="25" rx="1.5"/><path d="M4 10h24M8 6.5h1m3 0h1m6 0h5M7 14h18v10H7zM12 21q-1-1 0-2t0-2m4 4q-1-1 0-2t0-2m4 4q-1-1 0-2t0-2"/>',
  feedforward:'<path d="M4 10h24v14H4zM1.5 13h22v4h-15v4h22M21 10V4h-6m-3 20v5h6M2 8v18M30 8v18"/><circle cx="7" cy="5" r="3.5"/><path d="m7 5 1.5-1.5M7 8.5V10"/>',
  cascade:'<path d="M6 9v18h20V9M12 9V5h17v13h-3M16 10v12m-5 0h10M7 16q2-2 5 0t5 0 5 0 4 0M2 12h4M3 29h26"/><circle cx="6" cy="5" r="3.5"/><path d="m6 5 2-1"/>',
  identification:'<rect x="2" y="4" width="28" height="20" rx="1"/><path d="M13 24v4m6-4v4M9 28h14M6 9v11h20M8 17h4c4 0 2-9 13-9"/><path d="M10 14.5h.1m6 .1h.1m2-6h.1m5 2h.1" stroke-width="2"/>',
  state:'<path d="M2 27h28M4 19h24v3H4zM8 11h12v8H8zm12 3 6-3v8l-6-3"/><circle cx="10" cy="7" r="3.3"/><circle cx="17" cy="7" r="3.3"/><circle cx="9" cy="24.5" r="2.3"/><circle cx="23" cy="24.5" r="2.3"/>',
  kalman:'<path d="M8 18V6a3 3 0 0 1 6 0v12a6 6 0 1 1-6 0ZM11 23V10M18 14h2l2-6 3 13 2-7h3"/><circle cx="11" cy="23" r="2"/>',
  robust:'<path d="M16 2c4 3 8 4 12 4v9q0 9-12 15Q4 24 4 15V6q6 0 12-4Z"/><path d="M8 18h3c1 0 1-9 3-9s1 12 4 12 1-6 4-6h2"/>'
}
export function figure(id){
  return `<span class="sketch" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5">${drawings[id]}</svg></span>`
}
