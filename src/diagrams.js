const info={
  response:['Request','Closed loop','Altitude','Sensor','The altitude model represents the entire closed loop.'],
  test:['Heater','Delay θ','Lag τ, gain K','Water','Apply a command step and observe the output in open loop.'],
  laplace:['Room','Heat balance','Probe lag','Reading','The initial reading enters the probe dynamics along with the room temperature.'],
  pid:['Speed','PID','Car + drive','Speed','The controller sees error and measured speed. The derivative acts on speed.'],
  tuning:['Target','PI','Heater + delay','Water','The controller gain and reset time change. The heater model stays fixed.'],
  windup:['Request','PI','Belt drive','Speed','The limiter caps the applied command. Clamping also checks the direction of error.'],
  fourier:['Vibration','Sample record','DFT','Spectrum','Each frequency bin measures a component of the sampled waveform.'],
  sampling:['Motion','Cosine','Sample at fₛ','Frames','Different continuous motions can yield the same sequence of frames.'],
  margins:['Angle','Gain K','Motor + delay','Angle','The loop includes motor lag, an angle integrator and latency.'],
  optimization:['Speed','Energy + time','Cost model','Trip cost','Evaluate every allowed speed and keep the lowest cost.'],
  convex:['Demand','Feasible split','Power model','Power','Test feasibility first. Compare power only for admissible allocations.'],
  mpc:['Schedule','Planner','Chamber','Sensor','Use the measured state to plan again after each one-minute move.'],
  feedforward:['Target','PI','Heater','Outlet','The inlet change d affects both the feedforward command and the outlet.'],
  cascade:['Target','Bath PI','Flow PI','Bath','The flow loop closes inside the bath temperature loop.'],
  identification:['Input','Process','Fit model','Residual','The fit minimizes the difference between the recorded and predicted outputs.'],
  state:['Force','Acceleration','Velocity','Position','Integrate acceleration for speed, then speed for position. Drag opposes motion.'],
  kalman:['Reading','Innovation','Gain L','Estimate','The prediction is corrected by the weighted innovation.'],
  robust:['Angle','Gain K','Motor + delay','Angle','Vary gain and delay together. The measured angle returns to the same comparator.']
}
function box(x,y,w,label,accent=false){
  return `<rect x="${x}" y="${y-19}" width="${w}" height="38" rx="3" class="${accent?'hot':''}"/>${txt(x+w/2,y+5,label)}`
}
function txt(x,y,label,anchor='middle'){
  return `<text x="${x}" y="${y}" text-anchor="${anchor}">${label}</text>`
}
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3" class="junction"/>`
const sum=(x,y,plus=false)=>`<circle cx="${x}" cy="${y}" r="14"/>${txt(x,y+5,'Σ')}${txt(x-22,y-7,'+') }${txt(x+12,y+(plus?-16:25),plus?'+':'−')}`
export function diagram(id){
  const [input,a,b,out,caption]=info[id]
  const marker='arrow-'+id
  const arrow=d=>`<path d="${d}" marker-end="url(#${marker})"/>`
  let h=104,body
  if(['pid','tuning','windup','margins','robust'].includes(id)){
    h=148
    const clip=id==='windup'
    body=txt(3,58,input,'start')+arrow('M72 53H109')+sum(124,53)+arrow('M138 53H181')+txt(158,42,'e')+
      box(183,53,90,a,true)+(clip?arrow('M273 53H302')+box(304,53,76,'Limit')+arrow('M380 53H408')+box(410,53,98,b):
      arrow('M273 53H369')+txt(321,42,'u')+box(371,53,137,b))+
      arrow('M508 53H556')+txt(562,58,out,'start')+dot(534,53)+arrow('M534 53V121H124V69')+txt(336,112,'Measured output')
    if(id==='pid')body+=dot(228,121)+arrow('M228 121V74')+txt(218,102,'y','end')
  }else if(id==='feedforward'){
    h=204
    body=txt(6,121,'Target','start')+arrow('M64 116H91')+sum(107,116)+arrow('M121 116H159')+
      box(161,116,72,'PI')+arrow('M233 116H268')+sum(284,116,true)+arrow('M298 116H341')+
      box(343,116,84,'Heater')+arrow('M427 116H480')+sum(496,116,true)+arrow('M510 116H563')+
      txt(568,121,'Outlet','start')+dot(540,116)+arrow('M540 116V179H107V132')+
      txt(103,41,'Inlet d')+arrow('M136 36H227')+box(229,36,110,'F',true)+arrow('M284 55V100')+
      dot(166,36)+arrow('M166 36V6H496V15')+box(443,36,106,'Inlet lag')+arrow('M496 55V100')
  }else if(id==='cascade'){
    h=183
    body=txt(4,50,'Target','start')+arrow('M61 45H78')+sum(94,45)+arrow('M108 45H131')+box(133,45,79,'Bath PI',true)+
      arrow('M212 45H251')+sum(267,45)+arrow('M281 45H300')+box(302,45,75,'Flow PI',true)+arrow('M377 45H395')+
      box(397,45,69,'Valve')+arrow('M466 45H506')+box(508,45,69,'Bath')+arrow('M577 45H623')+
      dot(485,45)+arrow('M485 45V108H267V61')+txt(383,100,'Flow')+
      dot(598,45)+arrow('M598 45V158H94V61')+txt(365,150,'Temperature')
  }else if(id==='identification'){
    h=146
    body=txt(6,76,'Input','start')+dot(92,71)+arrow('M57 71H92V34H162')+arrow('M92 71V108H162')+
      box(164,34,154,'Actual process')+box(164,108,154,'Fitted model',true)+arrow('M318 34H450')+
      txt(385,23,'Measured')+arrow('M318 108H466V50')+txt(388,99,'Predicted')+sum(466,34)+arrow('M480 34H539')+txt(545,39,'Residual','start')
  }else if(id==='state'){
    h=151
    body=txt(7,48,'Force','start')+arrow('M62 43H94')+sum(110,43)+arrow('M124 43H179')+box(181,43,69,'1/m')+
      arrow('M250 43H295')+box(297,43,72,'1/s',true)+arrow('M369 43H449')+txt(410,32,'v')+
      box(451,43,72,'1/s',true)+arrow('M523 43H552')+txt(561,48,'Position','start')+
      dot(410,43)+arrow('M410 43V112H309')+box(227,112,80,'Drag b')+arrow('M227 112H110V59')
  }else if(id==='mpc'||id==='kalman'){
    h=135
    const mpc=id==='mpc'
    body=txt(6,44,input,'start')+arrow('M88 39H142')+box(144,39,125,mpc?'MPC planner':'Correct',true)+
      arrow('M269 39H383')+txt(326,28,mpc?'First move':'Estimate')+box(385,39,126,mpc?'Chamber':'Predict')+
      arrow('M511 39H572V111H208V60')+txt(408,102,mpc?'Next measurement':'Next prediction and variance')
  }else if(id==='response'){
    body=txt(10,56,'Request','start')+arrow('M88 51H207')+box(209,51,196,'Closed loop G(s)',true)+arrow('M405 51H533')+txt(544,56,'Altitude','start')
  }else{
    body=txt(4,56,input,'start')+arrow('M91 51H142')+box(144,51,142,id==='laplace'?'Air temperature':a)+arrow('M286 51H354')+
      box(356,51,127,b,true)+arrow('M483 51H535')+txt(542,56,out,'start')
    if(id==='laplace')body+=arrow('M419 4V30')+txt(430,18,'Initial reading','start')
  }
  return `<figure class="signal-flow"><div tabindex="0" aria-label="Block diagram"><svg viewBox="0 0 630 ${h}" role="img" aria-label="${caption}">
    <defs><marker id="${marker}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><polygon points="0 0 10 5 0 10"/></marker></defs>
    ${body}</svg></div><figcaption>${caption}</figcaption>
    <button type="button" class="diagram-scale" aria-pressed="false">Enlarge diagram</button></figure>`
}
