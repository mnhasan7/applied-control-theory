export default {
  pid:{
    problem:'My loop responds slowly or settles short of the setpoint.',
    opening:'Your car settles at 90 km/h on the flat. Then the road tips uphill. You hear the motor work harder, the speedometer dips, and a moment later the needle returns to 90. How does the car keep asking for extra power after the speed error disappears?',
    insight:'A feedback loop measures the result of its last move. The <b>setpoint</b> r is what you asked for. The measurement y tells you what happened. The controller acts on the difference e = r − y. The integral term remembers the extra effort the hill requires.',
    prompt:'Set Ki and Kd to zero. Watch where the speed settles. Bring Ki back, then add Kd and compare the peak and command.',
    title:'What each term contributes',
    explanation:[
      '<b>Proportional</b> effort is Kp times the current error. Here, a 10 km/h error and Kp = 3 ask for 30 units of extra drive. With P alone the effort goes to zero at the target, so the car needs a residual error to sustain the extra drive.',
      '<b>Integral</b> effort accumulates Ki × error × sample time. After the climb it can hold 16 units with zero current error. In a stable loop with enough authority, integration can remove a constant offset. Too much can produce oscillation.',
      '<b>Derivative</b> effort here subtracts a filtered estimate of the measured speed slope. A rapid climb in speed reduces drive even before the error reaches zero. Using measurement avoids a derivative kick on a setpoint step. Filtering limits sensitivity to noise.'
    ],
    detail:'Parallel PID, 20 ms samples, 0.15 s derivative filter and conditional integration. Command u is a change in equivalent steady speed, limited to −20…30 km/h. Drive a follows 0.5 ȧ = u − a. Speed v follows 5 v̇ = 80 + a − h − v. The grade term h changes from 0 to 6 at 18 s. Both states use forward Euler integration.',
    apply:'Compare setpoint tracking with disturbance rejection. Plot the command as well as the measurement. If the command is pinned at its limit, investigate available authority before increasing a gain. Check whether your controller expects independent gains or reset and derivative times.',
    sources:['pid','derivative','windup']
  },
  tuning:{
    problem:'I have a first-order model and need PI settings to simulate.',
    opening:'The espresso-machine team wants a faster warm-up. One proposal reaches the new temperature quickly. The other barely overshoots. The overlooked trace is heater demand. A beautiful response means little if the heater cannot deliver it.',
    insight:'Model-based tuning starts with process gain K, time constant τ and dead time θ. A fourth number, <b>λ</b>, states how fast you want the closed loop to respond. A longer λ asks for less aggressive action.',
    prompt:'Compare IMC and SIMC at λ = θ. Then move λ to 3θ. Look for the point where the two curves become identical.',
    title:'Two rules and one design choice',
    explanation:[
      'For this positive-gain, self-regulating first-order process with delay, both rules use the same controller gain. With K = 0.6 °C/pp, τ = 60 s and λ = θ = 5 s, Kc = 60 / (0.6 × 10) = 10 pp/°C. A 1 °C step immediately requests 10 extra percentage points.',
      '<b>IMC</b> here uses integral time Ti = τ. The <b>Skogestad IMC</b> rule (SIMC) uses Ti = min(τ, 4(λ + θ)). For the example those are 60 s and 40 s. A shorter Ti accumulates effort faster. It can improve load recovery at the expense of a larger setpoint peak.',
      'To convert from the dependent PI form u = Kc(e + ∫ e dt / Ti) to parallel form, use Kp = Kc and Ki = Kc / Ti. The SIMC example gives Ki = 0.25 pp/(°C·s). Entering 40 as an independent integral gain would be a serious units error.'
    ],
    detail:'The simulator varies λ/θ from 1 to 8. It uses the delayed first-order model, a sampled PI controller and an exact process update for each held command. The command is unconstrained. A real heater has limits. Gains and times apply only to the stated controller convention.',
    apply:'Use these numbers as simulation starting points. Compare a plausible range of delay and gain, load changes and actuator limits before evaluating performance. Confirm the sign of feedback, time units and gain convention. Real equipment changes require a site-specific review and approved procedure.',
    sources:['simc','imc','fopdt']
  },
  windup:{
    problem:'The actuator stays at its limit after the request changes.',
    opening:'A parcel sorter runs with a temporary drive limit. The line asks for 100% speed. The belt can only reach 65%. Ten seconds later the request drops to 40%, yet the drive stays flat out. The speed command arrived on time.',
    insight:'While the belt was stuck below target, the integrator kept adding effort. After the cut, the error reversed sign immediately. The accumulated effort needed time to unwind. That delay is a symptom of <b>integral windup</b>.',
    prompt:'Keep the ceiling at 65%. Compare the integral at 10 s with clamping off and on. Look for the first moment the drive leaves the ceiling.',
    title:'When a command has nowhere to go',
    explanation:[
      'The PI controller requests u* = 2e + I. The drive applies the nearest value between zero and its ceiling. Even a request for 600% would still get 65%.',
      'With <b>conditional integration</b>, also called clamping, the integrator pauses when the request is at or beyond a limit and the error would push farther into it. Integration can resume when the error helps bring the command back.',
      'Another option is <b>back-calculation</b>. Feed a scaled difference between the applied and requested command into the integrator. This makes a downstream limit visible if the controller has an accurate applied-command signal.'
    ],
    detail:'Here Ki = 1.2 s⁻¹, the sample time is 0.025 s and speed follows the applied command with a 2 s time constant. I starts at zero. Percentages are relative to rated speed, and pp means percentage points.',
    apply:'Trend the unsaturated request, actual actuator output, error and integral contribution together. An external limiter, a slow valve or a manual override can also keep actual motion far from the request. Internal clamping alone may miss those limits.',
    sources:['windup']
  },
  margins:{
    problem:'I need to know how much delay a feedback loop can tolerate.',
    opening:'A tracking dish follows a satellite smoothly until a new image processor is installed. The motor is unchanged, and every angle estimate looks correct. Each estimate now arrives a fraction of a second later. The dish starts hunting from side to side.',
    insight:'A delay shifts the timing of a sinusoid without changing its amplitude. In a feedback loop, timing decides whether a correction opposes the motion or reinforces it. A <b>Bode plot</b> shows loop gain and phase across frequency.',
    prompt:'Raise the delay from 0.20 s to 0.40 s. The magnitude stays fixed while the phase margin turns negative at the default gain and lag.',
    title:'Read two plots at one frequency',
    explanation:[
      'We use unity negative feedback with open-loop transfer L(s) = K exp(−Ds) / [s(1 + Ts)]. The integrator converts motor speed into angle, T describes the motor lag, and D is pure delay.',
      'Find the <b>gain crossover</b> ωc where 20 log₁₀|L(jωc)| = 0 dB. Read the unwrapped phase at exactly that frequency. The phase margin is the angular distance above −180°. At unity magnitude and −180°, L = −1 and the closed-loop denominator 1 + L vanishes.',
      'At the default crossover of about 2.24 rad/s, another 0.10 s costs roughly 12.8°. Extra delay to the first boundary equals the positive phase margin in radians divided by ωc.'
    ],
    detail:'The phase here is −90° − atan(ωT) − ωD, with both final terms converted from radians to degrees. The crossover is unique because magnitude decreases strictly with frequency. This conclusion about the first stability boundary is specific to this loop.',
    apply:'Budget sensor, computation, communication and actuator latency. Check the sampling model separately. For multiple crossovers, right-half-plane poles or unusual loop shapes, examine the full Nyquist criterion and the closed-loop poles.',
    sources:['frequency']
  }
}
