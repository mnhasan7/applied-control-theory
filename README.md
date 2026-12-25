# Applied Control Theory (ACT)

[Open the interactive guide](https://mnhasan7.github.io/applied-control-theory/) · [Try the heater experiment](https://mnhasan7.github.io/applied-control-theory/#csv) · [Report a problem or suggest a case](https://github.com/mnhasan7/applied-control-theory/issues/new)

Built by Mohammad Hasan. Explore feedback, signal analysis, system identification and optimization through 18 hands-on lessons.

## Which controller would you choose for a heater?

Open the CSV lab with the simulated heater record. Fit all rows and leave the default +1 °C setpoint change, λ multiplier of 2 and unlimited command. The fitted first-order model has a 34 s time constant and an 8 s delay.

| Tuning | Integrated absolute error (°C·s) | Overshoot | 2% settling (s) | Peak heater change (percentage points) |
| --- | ---: | ---: | ---: | ---: |
| IMC PID | 21.80 | 1.33% | 51.4 | 3.83 |
| SIMC PI | 24.03 | <0.01% | 62.6 | 2.91 |
| Ziegler–Nichols PID | 20.93 | 60.88% | 78.5 | 12.73 |

Ziegler–Nichols has the smallest error integral, yet it overshoots by 0.61 °C on a 1 °C move. If the process permits only 0.05 °C above target, IMC and SIMC meet that requirement in this simulation. IMC settles sooner. SIMC needs less peak heater power.

Now set the command limit to ±1 percentage point. With a gain of 0.60 °C per point, the largest sustained temperature rise is only 0.60 °C. Changing gains cannot recover the missing actuator capacity.

These are model predictions. Validate against independent data and review operating limits before considering equipment changes.

## Using the guide

Open [index.html](index.html) in a current browser. All 18 lessons, equations, plots, simulations and the CSV lab work offline. Reading a linked source requires an internet connection.

Select a lesson title to open it. In list view, use **+** to preview the governing equation. **Reference** includes the worked derivations. **Playground** goes straight to the simulations. The printed curves stay fixed as you change settings. Click a curve to inspect it at 2×, move the pointer or use the arrow keys, then click again or press Escape to close.

## Where to begin

- **Learn a concept.** Start with the governing equation and the meaning of each term. Read the fixed black-and-white plot and block diagram, then follow the story and worked math. The interactive experiment comes after the example. In lesson 01, set ζ = 0.70 and ωₙ = 2.45 rad/s and select **Replay climb**. The ten-metre step has 4.60% overshoot and settles in about 2.44 s. The printed example stays at ζ = 0.18.
- **Investigate a problem.** Open Reference and look for a symptom, or press `/` to search by topic or equipment. Open the matching experiment, change one quantity at a time and inspect the response.
- **Read a step test.** Lesson 02 has a manual worksheet for a clean trace. Lesson 15 explains how to estimate a model from many samples. Use **CSV lab** for recorded data.
- **Compare tuning rules.** In the espresso simulation, **Tune this model** carries the positive process gain, time constant and delay from the sliders into lesson 05. Compare IMC and SIMC on the same plant. Reset restores the experiment defaults.
- **Reproduce a plot.** CSV exports the plotted samples in long form, including current parameters, series name, axis labels and numeric coordinates. Multiple traces may have different time grids. A constant reference may have only two points.
- **Connect the advanced ideas.** Lessons 13 and 14 compare feedforward and cascade control. Lesson 15 fits a cooling jacket. Lessons 16 and 17 use a camera dolly and a cold room to explain state-space models and Kalman filtering. Lesson 18 checks robust stability for a family of tracking dishes.

Bookmarks, the last lesson, completion and layout preference use browser storage when available. Storage can differ by browser, local file path and web address. Slider settings last for the current page session. Worksheet values clear when leaving the experiment. Imported data stays in tab memory until cleared, replaced or reloaded.

When configured with a measurement ID in `analytics.html` before building, GitHub Pages offers optional Google Analytics for page views and the first successful tuning adjustment per comparison (`pid_compare`). Use **Analytics settings** in the footer to change your choice. The site skips analytics offline and when Global Privacy Control or Do Not Track is enabled. The lab passes only a predefined route and event name to the tracking frame. Google receives browser and network information when the tag loads. No filenames, CSV rows, search terms or controller settings are included in the events.

## Fit a recorded step

1. Open **CSV lab** and choose **Open CSV** or drop the file onto the page. Verify **Time**, **Actuator input**, **Measured output** and **Time format**. The input should be the actual actuator command during an open-loop step. Stepping a setpoint under automatic control gives closed-loop dynamics.
2. Select one sustained input change with a steady baseline and a settled tail. Row numbers start at 1 after the header. Keep at least 12 rows, including three before the change and eight from the change onward. Include at least three time constants after the delay. A longer steady tail helps.
3. If recording began exactly at the step, **Step at first row** lets you enter the independently known prior input and steady output. This fixes the intercept and assumes the step occurs at elapsed time zero. It adds no samples. A record that starts halfway through a response cannot establish the missing delay.
4. Choose **Fit selected rows**. Inspect the overlaid prediction and open **Residuals and fit checks**. Look for drift, repeated waves and mismatches near the step. **Fitted data CSV** exports elapsed seconds, input, measurement, prediction and residual. Check the model against a separate record before drawing conclusions.
5. Under **Compare tuning methods**, change the setpoint or introduce a load. Use the same signed output change and optional symmetric command limit for each run. Compare tracking, overshoot or peak deviation, settling, integrated absolute error and peak command. **Results CSV** saves settings and metrics. **Equations, conventions and limits** explains the rules and simulation.

Use UTF-8 with a header. Separate columns with commas, semicolons or tabs. Decimal commas work in semicolon and tab files. Time must increase strictly. Seconds, milliseconds, minutes and ISO date-times are supported. A missing time zone is treated as UTC. Limits are 10 MB, 200 columns, 100,000 rows and 20,000 rows per fit.

### Records to try

| File | Input and output | Expected fit |
| --- | --- | --- |
| [Heater](examples/heater.csv) | Heater percentage points and outlet °C, time in seconds | K ≈ 0.60 °C/pp, τ ≈ 34 s, θ ≈ 8 s |
| [Cooling](examples/cooling.csv) | Valve percentage points and outlet °C, time in milliseconds | K ≈ −0.80 °C/pp, τ ≈ 12 s, θ ≈ 4.25 s |

Both files are simulated. In the cooling example, try rows 1–47. Even with an excellent fit score, the lab withholds tuning because the tail is too short. Restore the full window to compare the controllers.

For an independent check, download the [Dowling Lab step record](https://raw.githubusercontent.com/dowlinglab/pyomo-doe/main/data/tclab_step_test.csv) described in its [TCLab experiment](https://dowlinglab.github.io/pyomo-doe/notebooks/tclab-model/). Select Time in seconds, Q1 and T1. The 901-row file starts with heater 1 already at 50%. For this demonstration assume a switch from 0% at time zero and use 22.84 °C, the first reading, as the initial steady output. Use **Step at first row** and enter these two values. These assumptions cannot be verified from the file alone. The fit gives K ≈ 0.781 °C/pp, τ ≈ 151.9 s, θ ≈ 13.6 s and RMSE ≈ 0.181 °C. The external file is not bundled.

### What the fit means

The lab estimates a **single-input, single-output, self-regulating first-order model with dead time**. It holds each command until the next sample, including irregular time intervals, and splits the calculation at delayed input changes. It searches over lag and delay, solving for signed gain and baseline by least squares at each candidate. The search is numerical. RMSE and R² describe only the rows used for fitting.

Weak excitation, unresolved transients, large excursions and incomplete settling can prevent comparison. The checks are heuristics. Integrating, oscillatory, interacting, strongly nonlinear or drifting processes may require a different structure. The lab cannot detect every unrecorded disturbance.

The comparison applies IMC PID, SIMC PI and the open-loop Ziegler–Nichols PID rule to the same noise-free fitted model. A delay smaller than 99% of the effective sampling interval or 1% of the lag suppresses the Ziegler–Nichols rule. The λ multiplier changes IMC and SIMC only. The export includes signed Kc, Ti and Td in the dependent convention, plus Ki = Kc/Ti and Kd = Kc·Td. Time is in seconds. Derivative acts on a filtered measurement. Conditional integration limits windup.

## Interpreting results

The stories are fictional teaching examples based on engineering applications. The lessons use simulated signals. Only the CSV lab reads your recordings. No live equipment is connected. Model assumptions and linked technical readings appear in the lessons and Reference.

- The drone follows a canonical second-order step. Horizontal movement on the illustration represents time. The 2% settling time uses the last extremum outside the band and a numerical search for the subsequent crossing.
- The step worksheet assumes a first-order, self-regulating process plus delay. It cannot validate whether that structure fits a record. For noisy, integrating or oscillatory data, identify and validate a more suitable model.
- The cruise example is parallel PID with derivative on a filtered measurement slope. The heating example uses dependent PI with a delayed first-order plant and unlimited command. The conveyor demonstrates saturation and conditional integration separately.
- The vibration example uses a one-second, 256-sample record and a direct DFT. The sampling experiment shows one position coordinate. The phase-margin calculation assumes the stated single-crossover loop.
- The delivery problem searches whole-number speeds. Chiller allocation uses a convex scalar quadratic with explicit feasibility checks. The chamber evaluates every binary plan over a short horizon and applies one move.

Never transfer illustrative settings directly to operating equipment. Confirm the model, sign conventions, units, delays, authority, constraints, protective functions and approved operating procedure for the installation.

## Develop

Use a current Node.js release. The checked build uses Node 24. Run these commands from the project directory. On Windows, use `npm.cmd` if the PowerShell wrapper is disabled.

```sh
npm ci
npm test
npm run build
npm start
```

The development preview listens on 127.0.0.1 port 4278 by default, with a PORT override. Reload the browser to see source edits. Run `npm run build` again before sharing the offline file. Only the generated HTML is needed by learners. It contains KaTeX, Papa Parse, math fonts and license notices. The interface uses system monospace fonts.

Choose Crane sway or Fourier synthesis beneath the home illustration. The crane comes to rest after a shaped move. The dashed trace records the direct move for comparison. Fourier synthesis continuously sums four odd harmonics. Both views support pause and reduced motion. The chart renderer supplies the same line patterns to the legends and comparison table.

The CSV workflow lives in `src/studio.js`. Parsing, fitting and simulation are separate modules in `src/models/record.js`, `identify.js` and `compare.js`.

## Add a lesson

1. Register its stable ID, category, title, story heading, reading estimate and search terms in `src/catalog.js`.
2. Write the story, problem, experiment prompt, assumptions, application and sources in `src/chapters/`. Register readings in `src/chapters/index.js`.
3. Use the same ID for TeX and explanations in `src/math.js`, the fixed monochrome plot in `src/concepts.js`, the block diagram in `src/diagrams.js` and the illustration in `src/art/figures.js`.
4. Keep numerical work in `src/models/`. Declare controls, plots and statistics in `src/labs.js` or `src/advanced-labs.js`. The reader and Playground share `src/simulator.js` and `src/plot.js`.
5. Add numerical checks and boundary cases to `test/`. Run the tests. Check the lesson, Playground, reference entry, CSV and narrow-screen layout before rebuilding.
