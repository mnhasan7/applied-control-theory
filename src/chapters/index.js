import dynamics from './dynamics.js'
import feedback from './feedback.js'
import signals from './signals.js'
import optimization from './optimization.js'
import advanced from './advanced.js'

export const chapters={...dynamics,...feedback,...signals,...optimization,...advanced}
export const sources={
  ff:['Control Guru · Feedforward models','https://controlguru.com/feed-forward-uses-models-within-the-controller-architecture/'],
  cascade:['Control Guru · Implementing cascade control','https://controlguru.com/an-implementation-recipe-for-cascade-control/'],
  fit:['APMonitor · Process modeling and control (PDF)','https://www.apmonitor.com/che436/uploads/Main/PPC_Textbook.pdf#page=63'],
  state:['MIT OpenCourseWare · State-space models (PDF)','https://ocw.mit.edu/courses/6-241j-dynamic-systems-and-control-spring-2011/71ed66d4f5063dd92ac026870dcf8237_MIT6_241JS11_lec07.pdf'],
  kalman:['Stanford · Linear Gaussian state-space models (PDF)','https://web.stanford.edu/class/stats306b/doc/stats306b-spring14-lecture11_scribed.pdf'],
  robust:['MathWorks · Modeling uncertainty','https://www.mathworks.com/help/robust/gs/modeling-uncertainty.html'],
  imcpid:['APMonitor · IMC correlations for ideal PID (PDF)','https://apmonitor.com/che436/uploads/Main/Lecture4_notes.pdf#page=5'],
  zn:['VŠB · Basic Principles of Automatic Control, table 4.1 (PDF)','https://books.fs.vsb.cz/ZRMS/basic-principles-of-automatic-control.pdf#page=81'],
  analysis:['MIT OpenCourseWare · Second-order step response (PDF)','https://ocw.mit.edu/courses/16-06-principles-of-automatic-control-fall-2012/82a3a9b474b86097dda269af65cd26a4_MIT16_06F12_Recitation_2.pdf'],
  fopdt:['Control Guru · Step test of a heat exchanger','https://controlguru.com/step-test-data-from-the-heat-exchanger-process/'],
  timeConstant:['Doug Cooper · Deriving the 63.2% rule (PDF)','https://controlguru.com/wp-content/uploads/2015/04/derive63rule.pdf'],
  model:['MIT OpenCourseWare · Laplace transform (PDF)','https://ocw.mit.edu/courses/18-04-complex-variables-with-applications-spring-2018/1b1cbc6540b338b58b7bc1b1cc1f280b_MIT18_04S18_topic12.pdf'],
  pid:['MathWorks · PID controller representations','https://www.mathworks.com/help/control/ug/proportional-integral-derivative-pid-controllers.html'],
  derivative:['Control Guru · Derivative on measurement','https://controlguru.com/pid-control-and-derivative-on-measurement/'],
  simc:['S. Skogestad · SIMC tuning rules (PDF)','https://skoge.folk.ntnu.no/prosessregulering/lectures/old-2017/SiS6SIMC_tuning.pdf'],
  imc:['APMonitor · PI tuning correlations','https://apmonitor.com/pdc/index.php/Main/ProportionalIntegralControl'],
  windup:['MathWorks · Anti-windup control','https://www.mathworks.com/help/simulink/slref/anti-windup-control-using-a-pid-controller.html'],
  fourier:['MIT OpenCourseWare · Fourier representations','https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/resources/lecture-19-relations-among-fourier-representations/'],
  fft:['MathWorks · Single-sided amplitude spectrum','https://www.mathworks.com/help/matlab/ref/fft.html'],
  sampling:['MIT OpenCourseWare · Sampling','https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/resources/lecture-21-sampling/'],
  frequency:['MathWorks · Phase margin, delay margin and crossover','https://www.mathworks.com/help/control/ref/dynamicsystem.allmargin.html'],
  convex:['Boyd & Vandenberghe · Convex Optimization','https://web.stanford.edu/~boyd/cvxbook/'],
  mpc:['APMonitor · Dynamic control','https://apmonitor.com/do/index.php/Main/DynamicControl']
}
