export default {
  response:{
    problem:'My system keeps bouncing past its target.',
    opening:'A camera drone has one job before the director calls action. Climb ten metres and hold the shot. At the default setting it sails past fifteen metres, dips below seven, then bobs back into frame. The pilot only touched the stick once.',
    insight:'A sudden, sustained change in the requested height is a <b>step</b>. The controller is already backing off as the drone approaches the target, but the drone still has upward speed. Damping determines how quickly that motion dies away.',
    prompt:'Set ζ to 0.70 and ωₙ to 2.45 rad/s. Watch the climb settle in under three seconds with less than 5% overshoot.',
    title:'Read the whole landing',
    explanation:[
      'The <b>rise time</b> measures how long the first climb takes, often between 10% and 90% of the change. <b>Overshoot</b> measures how far the first peak goes beyond the target, relative to the size of the step.',
      'For <b>settling time</b>, follow the trace from the right. Find the last time it returned to the shaded band. Here the band is ±2% of the ten-metre step, or 9.8 to 10.2 m. The first crossing of 10 m tells you very little about the camera shot.',
      'We model the closed loop as a second-order system with unity final gain, no zeros and zero initial displacement and velocity. The natural frequency ωₙ sets the time scale. A damping ratio ζ below one gives oscillatory modes. At one, the two poles coincide. Above one, a slow mode can stretch out the approach.'
    ],
    detail:'For 0 < ζ < 1, peak overshoot is 100 exp(−πζ / √(1 − ζ²)) percent. The time of the first peak is π / (ωₙ√(1 − ζ²)). The graph uses the exact step response. Time runs horizontally, even when the drone follows the curve.',
    apply:'Write the requirement in the units your customer sees. A camera operator might allow a 0.5 m overshoot and need a steady shot after 3 s. Check both conditions. On an aircraft, thrust limits, wind and sensor delays can change this ideal response.',
    sources:['analysis']
  },
  test:{
    problem:'I need a model from an input and output trend.',
    opening:'The espresso tastes different after lunch. The technician finds a curious trace from the machine’s test bench. Heater power jumped from 30% to 40%, but the water temperature sat at 80 °C for five seconds. Did the heater ignore the command?',
    insight:'The sensor sits downstream. Water already in the line has to pass it first. Once warmer water arrives, the reading climbs gradually toward 86 °C. Those two parts of the trace give us a <b>delay</b> and a <b>time constant</b>.',
    prompt:'Double the heater step. The final temperature rise doubles, while the time to reach 63.2% of that rise stays the same.',
    title:'Three numbers from one trace',
    explanation:[
      '<b>Gain K.</b> Start with a steady baseline and a new plateau. The temperature changed by 6 °C for 10 percentage points (pp) of heater command. That gives 0.6 °C/pp. A fall in temperature for a positive step would give a negative gain.',
      '<b>Dead time θ.</b> Measure from the command change to the start of the response. In the clean example, θ = 5 s. In noisy data, a first wiggle could be noise. Fit several points and compare a second run.',
      '<b>Time constant τ.</b> The target reading is 80 + 0.632 × 6 ≈ 83.79 °C. It arrives 65 s after the command. Subtract the 5 s delay to get τ = 60 s. The fraction comes from 1 − exp(−1).'
    ],
    detail:'This first-order plus dead time model (FOPDT) applies for t ≥ θ. Before θ, Δy = 0. Time starts at the command step. Doubling Δu doubles the rise only where local linearity holds. This example uses an open-loop input step.',
    apply:'Look for a single input change, a steady starting value, little disturbance and a clear final plateau in an approved test record. Reject this fit for a level that keeps ramping or a trace with strong overshoot. Compare predictions against a separate step near the same operating point.',
    sources:['fopdt','timeConstant']
  },
  laplace:{
    problem:'I want to turn a differential equation into a transfer function.',
    opening:'A technician carries a 22 °C probe into a cold room. Fifteen seconds later it reads 9.36 °C. The wall display says 2 °C. Before calling maintenance, she checks how quickly the probe itself can cool.',
    insight:'The probe loses heat faster when the temperature gap is large. Write its reading as y and the room temperature as u. A simple heat balance gives <b>τ dy/dt + y = u</b>. A Laplace transform turns this differential equation into algebra.',
    prompt:'Keep the room at 2 °C. Halve the time constant. Watch the pole move and compare the wait for a reading within 1 °C.',
    title:'Keep the starting temperature',
    explanation:[
      'There is a quick check on the algebra. Substitute zero for time. The expression must return the initial 22 °C. Now let time grow large. The reading should approach the room temperature of 2 °C.',
      'The <b>transfer function</b> is the output-to-input ratio with zero initial conditions. Here G(s) = 1/(τs + 1). Its pole is the root of the denominator, s = −1/τ. A more negative real pole corresponds to faster decay in this model.'
    ],
    detail:'Split Y(s) into u/s + (y₀ − u)/(s + 1/τ) and invert each term. The constant comes from 1/s. The decaying part comes from 1/(s + 1/τ). The simulator uses the resulting time function.',
    apply:'Separate sensor dynamics from process dynamics before retuning. Compare two probes in the same stable environment. After three time constants, a first-order probe still carries about 5% of its original error.',
    sources:['model','timeConstant']
  }
}
