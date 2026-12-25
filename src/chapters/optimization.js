export default {
  optimization:{
    problem:'I need to balance several costs in one decision.',
    opening:'A refrigerated van has a 100 km run. Driving faster costs more propulsion energy. Driving slowly keeps the refrigeration unit running longer and ties up the driver. The dispatcher needs one speed for the planning model.',
    insight:'An optimization problem needs a <b>decision</b>, an <b>objective</b> and <b>constraints</b>. Here the decision is a whole-number speed v, the objective is trip cost in dollars, and the model allows 20 through 90 km/h.',
    prompt:'Set the value of time to zero. Even without labour cost, slow trips keep the refrigeration unit running longer. Watch the minimum stay above 20 km/h.',
    title:'Put the trade-off in common units',
    explanation:[
      'The trip takes 100/v hours. Our fictional van uses 8 + 0.003v² kWh for propulsion over the route. Refrigeration draws 5 kW, so it adds 5 × 100/v kWh.',
      'Multiply energy by the electricity price p in dollars per kWh. Multiply hours by the value of time w in dollars per hour. Now both terms are in dollars and can be added.',
      'There are only 71 allowed speeds. Evaluate each one and select the smallest cost. This exhaustive search is exact over the specified list. At the defaults, 72 km/h gives a trip cost of about $19.01.'
    ],
    detail:'For the continuous relaxation, set dJ/dv = 0 to get v³ = (500p + 100w)/(0.006p). Check allowed bounds and neighbouring integers. The simulator compares every allowed speed, so it does not rely on rounding that continuous result.',
    apply:'Keep hard requirements separate from costs. An arrival deadline rules out slow options even if they are cheap. Real route planning needs road limits, stops, traffic and energy reserves. These example coefficients describe a hypothetical trip.',
    sources:['convex']
  },
  convex:{
    problem:'I need the best possible split under equipment limits.',
    opening:'Two chillers share a 90 kW cooling load. The night shift splits it evenly. The day shift favours machine B. Both meet demand. A power meter can settle their argument if we first separate cooling delivered from electricity consumed.',
    insight:'Machine A has a higher cost for each extra unit of cooling at equal loads. Call its cooling output x. Machine B must supply D − x. One decision now determines both outputs.',
    prompt:'Move A’s capacity to 30 kW, then to 25 kW. Notice the difference between a minimum on a boundary and a problem with no solution.',
    title:'Why the lowest point is enough',
    explanation:[
      'The model uses variable electrical power (a x² + (D − x)²)/100. With a = 1.5, the equal split uses 50.625 kW. The derivative is [2ax − 2(D − x)]/100. Setting it to zero gives x = D/(1 + a) = 36 kW. B supplies 54 kW and variable power falls to 48.6 kW.',
      'A <b>convex set</b> contains the full segment between any two feasible points. A <b>convex function</b> lies on or below every chord joining two points on its graph. Minimizing one over a convex set means any local minimum is global. Here the second derivative 2(a + 1)/100 is positive, so a feasible minimum is unique.',
      'B can supply at most 60 kW. A can supply at most C. Both outputs must be nonnegative. The feasible interval runs from max(0, D − 60) to min(C, D). If the endpoints are reversed the demand is impossible. Otherwise move the free minimum to the closest point in this interval.'
    ],
    detail:'This projection works for the stated one-variable quadratic when a feasible interval exists. The factor 1/100 carries inverse-kW units. Demand is a cooling rate, while the objective is the variable part of electrical input power.',
    apply:'List capacities and minimum loads before choosing a solver. Check feasibility first. Fixed start costs and minimum on-times can introduce binary choices and break convexity. Verify a quadratic fit over the operating range before drawing conclusions.',
    sources:['convex']
  },
  mpc:{
    problem:'I know the next setpoint in advance. When should I act?',
    opening:'A test chamber needs to reach 26 °C when a batch arrives at minute ten. The heater has two settings, on and off. Waiting for the temperature request means the first part of the test runs cold. Starting too soon warms the previous batch.',
    insight:'<b>Model predictive control</b> (MPC) simulates possible future moves and ranks them. It applies only the first move. One minute later it measures again and plans from that new starting point.',
    prompt:'Compare one minute of look-ahead with five. Then increase the switch penalty. Watch both the number of switches and the temperature error.',
    title:'Pay for errors and switching',
    explanation:[
      'Each minute, excess temperature above 20 °C decays to 80% of its previous value. An active heater adds 2 °C. In symbols, Tₖ₊₁ = 0.8Tₖ + 4 + 2uₖ where u is zero or one. The target is 26 °C from minute 10 through 22, then 20 °C again.',
      'For each candidate sequence, add squared tracking errors and a penalty ρ whenever the heater changes state. At a five-minute horizon there are 2⁵ = 32 sequences. The heater starts off. The simulation evaluates all plans and selects the lowest cost.',
      'With one minute of look-ahead, the controller can first see the new target at minute nine. A longer horizon lets it accept a small error before the batch to avoid a larger one later. The same logic can turn heat off before minute 23.'
    ],
    detail:'The sum covers the next H stages. This is a finite binary optimization with no terminal penalty. Each interval holds the first chosen move. The display totals absolute error over minutes 0…34 for interpretation. The planner minimizes squared errors plus switch costs over its moving horizon.',
    apply:'Use a forecast only when its timing is credible. Try a changed arrival time and compare the consequence of early heating. Enumeration grows exponentially. Larger systems need an appropriate solver and a defined fallback if a plan is late or infeasible.',
    sources:['mpc','convex']
  }
}
