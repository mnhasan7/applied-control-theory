export default {
  feedforward:{
    problem:'A measured disturbance reaches the process before feedback can react.',
    opening:'The rinse line at a bottle plant gets colder whenever the second washer starts. The inlet probe sees the drop immediately. The outlet probe only complains after several bottles have passed.',
    insight:'The inlet measurement buys time. Feedforward uses it to change heater power while the ordinary feedback loop corrects the error that remains.',
    prompt:'Set compensation to 1× and signal delay to zero. Delay the measurement by ten seconds and watch part of the original temperature dip return.',
    title:'Match the two paths',
    explanation:[
      'This model has two routes to the outlet. A heater change of one percentage point adds 0.5 °C at steady state. A one-degree inlet drop removes one degree at the outlet. Both routes share a 30 s thermal lag.',
      'The feedback controller uses proportional gain 2 pp/°C and integral gain 1/15 pp/(°C·s). It acts on the remaining outlet error. The feedforward adjustment is added directly to that command.',
      'Perfect cancellation assumes matched dynamics, an accurate disturbance sensor and available heater travel. A real heater may react too slowly. If the required inverse needs future information, move the sensor upstream or accept partial compensation.'
    ],
    detail:'The initial outlet change and integral are zero. d is the inlet change in degrees, not its absolute temperature. The signal delay affects only the compensation path. There is no heater saturation in this example.',
    apply:'Find the signal that moves first. Overlay inlet temperature, heater command and outlet error on a common clock. Compare their delay and gain near more than one operating point. A badly timed correction can deepen the dip.',
    sources:['ff']
  },
  cascade:{
    problem:'A slow temperature loop cannot respond quickly to a flow upset.',
    opening:'The last bolts of cloth in a dye run come out a different shade. A neighbouring line is drawing hot water. The flow meter sees the loss straight away, long before the bath thermometer moves.',
    insight:'Cascade gives the flow meter a controller of its own. The outer temperature controller requests a flow. The inner flow controller moves the valve to make that request happen.',
    prompt:'Compare the flow dip with the temperature dip. Increase the flow lag, then reduce inner gain. Watch the advantage of the extra loop change.',
    title:'Close the fast loop first',
    explanation:[
      'At ten seconds a supply upset subtracts flow at the inlet of the valve model. The single-loop comparison sends the temperature correction straight to the valve. Both cases have the same outer PI settings.',
      'The inner controller can move before the outer sensor shows an appreciable error. The bath responds with a 30 s time constant and a gain of 1 °C per L/min. Flow, valve command and supply loss are expressed in equivalent L/min.',
      'Matching the inner integral time to the valve lag cancels one pole in the nominal reference response. A disturbance enters at a different point, so its response has different dynamics. Large inner gains also expose noise, delays and valve limits omitted here.'
    ],
    detail:'The simulation uses 0.01 s Euler steps and zero initial deviations. The outer proportional and integral gains are 1.5 and 0.05 in flow-per-temperature units and their per-second equivalent. The bath setpoint stays fixed.',
    apply:'Look for a secondary measurement that reacts to the relevant upset and valve motion before the primary measurement. Characterize the closed inner loop first. Include its dynamics when designing the outer loop. Plan tracking during manual operation and saturation.',
    sources:['cascade']
  },
  identification:{
    problem:'I have a CSV of input and output and need a model with a fit check.',
    opening:'A jacketed mixing vessel runs hotter than expected. A technician finds an old trend where the cooling valve opened from 40% to 48%. The outlet dropped by about 4 °C. The trace is noisy enough that two people disagree about when it began to fall.',
    insight:'A single crossing is sensitive to noise. Fit a whole trace instead. The input drives a delayed first-order model. The output tells us which parameter choices are plausible.',
    prompt:'Turn noise down to zero and compare the estimates with the settings. Then increase noise. Check whether the sign of the gain survives and look at the residuals.',
    title:'Which parts of the trace carry information?',
    explanation:[
      'A steady baseline anchors the initial output. The two plateaus constrain gain. The flat interval and early slope separate dead time from lag. Without enough time after the step, several large gains and slow time constants can explain nearly the same rise.',
      'For each candidate lag and delay, the CSV lab propagates the measured input as a sequence of held values. It splits an interval wherever a delayed command changes. It solves for gain and baseline by linear least squares and refines a two-dimensional search over the times.',
      'A repeating residual suggests missing dynamics. A persistent offset could indicate drift or an unmeasured load. The same data chose the model and produced the score, so test the prediction against a different run. Strong overshoot, a ramp with no plateau or an initial move in the wrong direction deserves a different structure.'
    ],
    detail:'The model assumes one dominant stable lag, a pure delay and equilibrium at the initial mean input. Each recorded row has equal weight, even with irregular timestamps. The search is numerical and does not guarantee a global optimum. The simulated example has one-second spacing and repeatable Gaussian noise.',
    apply:'Use an open-loop record containing the actual manipulated input and response. Confirm units, timestamps and the operating point. In the CSV lab, select one step and check both the response overlay and the residual. A negative process gain is normal for many cooling valves.',
    sources:['fit','fopdt','timeConstant']
  },
  state:{
    problem:'Two systems show the same reading but move differently after release.',
    opening:'A camera dolly crosses the tape mark. On the first take it is parked there. On the second it passes the same mark at walking speed just as the operator releases it. One position reading cannot tell the director where the camera will end up.',
    insight:'A state is enough information about the present to predict the future, given the model and future input. For this rail, position and speed form a useful pair.',
    prompt:'Push for two seconds. Double the mass without changing drag. The final position hardly seems to care. Look at the speed and position at release to see what did change.',
    title:'Build the matrices from a force balance',
    explanation:[
      'A maps the present position and speed to their rates of change. B tells us how force changes acceleration. The camera encoder reads position, so C selects the first state. Force does not instantly change position, giving D = 0.',
      'The modes are 0 and −b/m. The zero mode lets the dolly stop at many different positions. The speed mode decays after release. A constant force applied forever would produce a nonzero terminal speed, so position would keep growing.',
      'Measuring position over time makes speed observable in this ideal model. Estimating it by differentiating a noisy encoder can produce a jagged signal. A model-based observer can use both the commanded force and the encoder history.'
    ],
    detail:'The rail is horizontal, starts at rest at zero position and has linear viscous drag. The push is constant for two seconds. The simulator integrates exactly over each held-force interval. Final position is the theoretical long-time limit.',
    apply:'Choose the quantities that store energy or memory, write one rate equation per state and specify exactly what the sensor reads. Check dimensions of every matrix row before discretizing. For this camera, changing rail friction would change the predicted stop.',
    sources:['state']
  },
  kalman:{
    problem:'A sensor is noisy and smoothing hides real changes.',
    opening:'A cold-room door opens at sample 26. The probe jumps, just as it did twice in the last minute when nothing happened. How far should the display move on the first surprising reading?',
    insight:'A Kalman filter carries an estimate and a measure of its uncertainty. It predicts first, then uses the difference between prediction and measurement to correct that estimate.',
    prompt:'Raise Q while keeping R fixed. Then raise R alone. Compare how quickly the estimate moves after the door opens and how much it wanders before the jump.',
    title:'One update at a time',
    explanation:[
      'The scalar random-walk model predicts the next temperature is the previous estimate plus an unknown change. It has no door signal. Each prediction adds the assumed process variance Q. Each independent measurement reduces the predicted uncertainty.',
      'The innovation is the new reading minus its prediction. A high sensor variance R gives that surprise less weight. A high Q makes the filter less certain about its prediction, so it follows the probe more closely.',
      'The demonstration uses a deliberate jump from 2 to 6 °C and independent simulated measurement noise with standard deviation 1 °C. That jump challenges the random-walk assumption. The assumed covariance need not match the actual squared error on this trace.'
    ],
    detail:'The estimate starts at 2 °C with variance 1 °C². Q is variance added per one-second step. R is measurement variance. The standard linear Gaussian interpretation assumes independent, zero-mean process and measurement noise. The lab changes the assumptions, keeping the same test data.',
    apply:'Estimate sensor variance from stationary data after removing drift. Examine innovations over time. Repeated same-sign surprises suggest missed dynamics, bias or a delay. Increasing Q can improve responsiveness but cannot identify a broken sensor.',
    sources:['kalman']
  },
  robust:{
    problem:'A nominal design works, but actual gain and latency vary.',
    opening:'A replacement drive makes one tracking dish quicker. A camera upgrade also adds variable latency. Each change looks acceptable in isolation. The engineer needs to know whether the two changes can cause trouble together.',
    insight:'Robust stability asks whether the feedback loop remains stable for every plant in a specified family. For this dish, a higher gain and a longer delay both reduce phase margin. That makes the worst case identifiable without sampling every plant.',
    prompt:'Increase the extra delay until the worst margin becomes negative. Lower the nominal gain to restore a positive margin and watch the nominal crossover frequency fall.',
    title:'Find the limiting combination',
    explanation:[
      'The motor lag stays fixed at 0.4 s. The nominal delay is 0.15 s. We allow any gain in the stated interval and any delay between nominal and its maximum. All combinations are allowed simultaneously.',
      'The open-loop magnitude decreases with frequency, so larger gain pushes the unique crossover higher. Both motor lag and pure delay contribute more phase lag at that higher frequency. Pure delay does not change magnitude.',
      'For this family the upper gain and upper delay give the smallest margin. Lowering nominal gain restores margin but reduces bandwidth. The result certifies only this model family. Other uncertain poles, actuator limits and coupled axes can invalidate the argument.'
    ],
    detail:'The curves show the margins at the shortest and longest delays, with phase unwrapped at the unique gain crossover. The exact worst point follows from monotonicity. A finite sweep alone is generally insufficient to establish robust stability.',
    apply:'Use repeat tests or vendor limits to justify uncertainty bounds. Check tracking, actuator effort and noise across the family after verifying stability. A design can remain stable everywhere and still miss a pointing specification.',
    sources:['robust','frequency']
  }
}
