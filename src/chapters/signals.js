export default {
  fourier:{
    problem:'A machine hums. Which frequencies track its speed?',
    opening:'A three-blade extraction fan turns at 1,200 rpm. The loudest vibration is at 60 Hz. Someone suspects an electrical fault. Then the operator changes speed to 1,260 rpm and the peak moves to 63 Hz. The building supply has not changed.',
    insight:'One turn takes 1/20 of a second at the original speed. Three blades pass a fixed point each turn. A 60 Hz tone fits both a blade-passage theory and a 60 Hz supply. The shift with shaft speed is the useful clue.',
    prompt:'Move the shaft speed by 60 rpm. Then increase the once-per-turn amplitude. Watch which peak moves and which gets taller.',
    title:'From a waveform to a list of tones',
    explanation:[
      'A Fourier series builds a periodic signal from harmonically related sinusoids. The Fourier transform extends the frequency description to more general signals. With a finite record of samples, the <b>discrete Fourier transform</b> (DFT) checks a grid of frequencies.',
      'For each frequency, multiply the record by a matching cosine and a negative sine, then sum each product. Matching cycles reinforce each other. The two sums form the real and imaginary parts of a complex coefficient. Its magnitude measures strength and its angle carries phase.',
      'Here 256 samples in one second give 1 Hz spacing. For a real, unwindowed record with tones exactly on bins, each positive-frequency peak amplitude is 2|Xₖ|/N except at DC and the Nyquist bin, which use |Xₖ|/N. An FFT is a faster way to compute the DFT.'
    ],
    detail:'The sum runs from n = 0 to N − 1, j² = −1 and fₛ is the sample rate. The synthesized vibration adds a shaft sine and its third harmonic with a 0.35 rad phase shift. The spectrum uses the full second. The waveform zooms into the first quarter.',
    apply:'Compare spectra at several steady speeds. A peak that tracks speed suggests a rotating source, but it cannot identify the faulty part by itself. For noninteger cycles, account for leakage and correct the amplitude for the chosen window. Record longer to reduce bin spacing.',
    sources:['fourier','fft']
  },
  sampling:{
    problem:'My sampled signal seems slower than the machine.',
    opening:'On video, the wheel of a test rig seems to drift backward. A painted dot on the rim makes almost one full turn between frames. The small gap left over looks like a slow turn in the opposite direction.',
    insight:'A camera records positions at discrete times. Many motions can land on the same positions. In this experiment we retain just the horizontal coordinate of the dot. A spinning wheel becomes a cosine, and even its direction is ambiguous.',
    prompt:'Start at 12 turns per second and 10 frames per second. Change the frame rate to 12, then 30. Watch where the sampled dots fall on each curve.',
    title:'A convincing false frequency',
    explanation:[
      'At 12 Hz and 10 frames/s, each interval contains 1.2 turns. The sampled coordinate matches a 2 Hz cosine. At 12 frames/s the dot returns to the same spot every frame. The inferred frequency is zero.',
      'The <b>Nyquist frequency</b> is half the sample rate. For ideal reconstruction of a baseband signal, its highest frequency must be strictly below this boundary. Exactly at the boundary, some phases disappear from the samples.',
      'The folded frequency is the distance to the nearest integer multiple of the sample rate. It always lies between zero and half the rate. A digital filter applied after sampling cannot generally distinguish two tones that already produce identical samples.'
    ],
    detail:'The graph displays x(t) = cos(2πft) at t = n/fₛ for integer n. Both endpoints are shown. For a full wheel image, 9 turns/s filmed at 10 frames/s can look like one backward turn/s. A single cosine coordinate loses that sign.',
    apply:'Check the highest frequency present before the converter, including harmonics and interference. Allow a transition band for a physical anti-alias filter. A feedback controller also needs margin for sample-and-hold delay and computation.',
    sources:['sampling']
  }
}
