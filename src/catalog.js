export const topics=['Dynamics','Feedback','Signals','Optimization']
export const lessons=[
  ['response',0,'Step response','Why a drone flies past its target',6,'overshoot damping settling time rise second order resonance stability altitude'],
  ['test',0,'Step testing','Measure the lag in an espresso machine',8,'system identification dead time delay FOPDT gain model 63 percent heater'],
  ['laplace',0,'Laplace transforms','Can you trust the cold-room thermometer?',8,'pole time constant transfer function initial condition probe lag'],
  ['pid',1,'PID control','Hold a steady speed on a steep hill',9,'cruise car proportional integral derivative feedback gains steady state error offset'],
  ['tuning',1,'PI tuning methods','Choose how fast a heating loop should react',10,'PID tuning SIMC IMC lambda heat delay gain'],
  ['windup',1,'Integral windup','The conveyor that keeps accelerating',6,'saturation actuator limits anti-windup clamping PI'],
  ['fourier',2,'Fourier analysis','Find the hum in a three-blade fan',8,'frequency vibration transform harmonics DFT FFT spectrum noise furies blade passage 60 hz'],
  ['sampling',2,'Sampling & aliasing','Why a wheel seems to spin backward',6,'Nyquist sensor false signal strobe sample rate'],
  ['margins',1,'Stability margins','When a tracking dish starts to hunt',10,'frequency Bode gain phase margin oscillation feedback crossover delay'],
  ['optimization',3,'Optimization','What speed costs a delivery van the least?',7,'minimum objective cost trade off energy search discrete'],
  ['convex',3,'Convex optimization','Split a cooling load between two chillers',9,'infeasible constraints quadratic programming load dispatch global optimum'],
  ['mpc',3,'Model predictive control','Heat the chamber before the batch arrives',10,'MPC prediction horizon model optimizing future tracking scheduling'],
  ['feedforward',1,'Feedforward control','Catch a cold inlet before the outlet cools',8,'measured disturbance compensation preheater feed forward'],
  ['cascade',1,'Cascade control','A second sensor saves the dye bath',9,'inner outer valve flow secondary loop primary supply pressure'],
  ['identification',0,'System identification','Fit a cooling jacket from a recorded step',12,'step test data CSV import regression gain model error residual FOPDT PID'],
  ['state',0,'State-space models','Where will the camera stop rolling?',10,'state space matrices motion ABCD observability controllability'],
  ['kalman',2,'Kalman filtering','Follow a temperature jump through noise',11,'state estimation covariance sensor prediction filter noise variance'],
  ['robust',1,'Robust control','Keep a tracking dish stable through a retrofit',10,'uncertainty worst case robust stability performance feedback']
].map(([id,group,title,story,minutes,tags],i)=>({id,group:topics[group],title,story,minutes,tags,index:i,no:String(i+1).padStart(2,'0')}))

export const findLesson=id=>lessons.find(l=>l.id===id)
export function search(query) {
  const words=query.trim().toLowerCase().split(/\s+/)
  return lessons.filter(l=>words.every(w=>[l.title,l.story,l.group,l.tags,l.no].join(' ').toLowerCase().includes(w)))
}
