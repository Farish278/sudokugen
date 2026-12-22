/* === SUDOKUGEN: A5 BOOKLET DIRECTOR'S CUT — REMASTERED EDITION (Three.js r160) === */
(function () {
    'use strict';

    const PAPER_W = 2.97;
    const PAPER_H = 2.10;
    const SHEET_HALF_THICK = 0.0045;
    const DESK_Y = 0.0;
    const SLOT_EXIT_Z = -0.52;

    // Fallback authentic mini sudoku boards if user hasn't generated any yet
    const SAMPLE_PUZZLES = [
        {
            puzzle: [
                5,3,0,0,7,0,0,0,0, 6,0,0,1,9,5,0,0,0, 0,9,8,0,0,0,0,6,0,
                8,0,0,0,6,0,0,0,3, 4,0,0,8,0,3,0,0,1, 7,0,0,0,2,0,0,0,6,
                0,6,0,0,0,0,2,8,0, 0,0,0,4,1,9,0,0,5, 0,0,0,0,8,0,0,7,9
            ],
            solution: [
                5,3,4,6,7,8,9,1,2, 6,7,2,1,9,5,3,4,8, 1,9,8,3,4,2,5,6,7,
                8,5,9,7,6,1,4,2,3, 4,2,6,8,5,3,7,9,1, 7,1,3,9,2,4,8,5,6,
                9,6,1,5,3,7,2,8,4, 2,8,7,4,1,9,6,3,5, 3,4,5,2,8,6,1,7,9
            ]
        },
        {
            puzzle: [
                0,0,0,2,6,0,7,0,1, 6,8,0,0,7,0,0,9,0, 1,9,0,0,0,4,5,0,0,
                8,2,0,1,0,0,0,4,0, 0,0,4,6,0,2,9,0,0, 0,5,0,0,0,3,0,2,8,
                0,0,9,3,0,0,0,7,4, 0,4,0,0,5,0,0,3,6, 7,0,3,0,1,8,0,0,0
            ],
            solution: [
                4,3,5,2,6,9,7,8,1, 6,8,2,5,7,1,4,9,3, 1,9,7,8,3,4,5,6,2,
                8,2,6,1,9,5,3,4,7, 3,7,4,6,8,2,9,1,5, 9,5,1,7,4,3,6,2,8,
                5,1,9,3,2,6,8,7,4, 2,4,8,9,5,7,1,3,6, 7,6,3,4,1,8,2,5,9
            ]
        }
    ];

    // Acts for both modes (calibrated for smooth unbroken Steadicam pacing)
    const TIMELINES = {
        duplex: {
            duration: 26.0,
            acts: [
                { id: 'intro', start: 0.0, end: 3.4, label: 'PROLOGUE', caption: '' },
                {
                    id: 'config', start: 3.4, end: 8.0, label: 'ACT I · CONFIGURE',
                    title: 'Select Landscape & Short-Edge Duplex',
                    caption: 'Set orientation to Landscape, scale 100%, and Two-Sided → Flip on short edge.'
                },
                {
                    id: 'print', start: 8.0, end: 13.4, label: 'ACT II · IMPRESSION',
                    title: 'Front Spread Printed (4 | 1)',
                    caption: 'Pages 4 and 1 glide out in crisp landscape alignment along the dashed center line.'
                },
                {
                    id: 'flip', start: 13.4, end: 18.8, label: 'ACT III · THE TURN',
                    title: 'Automatic Short-Edge Flip',
                    caption: 'The sheet turns left-to-right keeping ▲ TOP upright, printing pages 2 | 3 right-side up.'
                },
                {
                    id: 'fold', start: 18.8, end: 26.0, label: 'ACT IV · BINDING',
                    title: 'Fold & Bind — A5 Booklet Complete',
                    caption: 'Crease along the center line with Page 1 on the outside cover. Saddle-stitched to perfection.'
                }
            ]
        },
        manual: {
            duration: 30.0,
            acts: [
                { id: 'intro', start: 0.0, end: 3.2, label: 'PROLOGUE', caption: '' },
                {
                    id: 'pass1', start: 3.2, end: 8.8, label: 'ACT I · PASS 1',
                    title: 'Print Odd Pages Only (4 | 1)',
                    caption: 'Set Landscape and 100% scale, then print Odd pages only to lay down the front spreads.'
                },
                {
                    id: 'reload', start: 8.8, end: 16.0, label: 'ACT II · RELOAD',
                    title: 'Flip Stack Left-to-Right & Reload',
                    caption: 'Keep ▲ TOP upright, turn the stack along the short edge, and return it smoothly to the tray.'
                },
                {
                    id: 'pass2', start: 16.0, end: 22.0, label: 'ACT III · PASS 2',
                    title: 'Print Even Pages on Reverse (2 | 3)',
                    caption: 'Print Even pages only. Enable Reverse order if your printer outputs face-up.'
                },
                {
                    id: 'fold', start: 22.0, end: 30.0, label: 'ACT IV · BINDING',
                    title: 'Fold & Bind — A5 Booklet Complete',
                    caption: 'Align the sheets in order and fold along the dashed center line with Page 1 outside.'
                }
            ]
        }
    };

    // Math / smooth cinematic easing utilities
    const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const rangeT = (t, a, b) => clamp((t - a) / (b - a));
    const smoothstep = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
    const smootherstep = (x) => { const t = clamp(x); return t * t * t * (t * (t * 6 - 15) + 10); };
    const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
    const easeInOutCubic = (x) => {
        const t = clamp(x);
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };
    const easeInOutSine = (x) => -(Math.cos(Math.PI * clamp(x)) - 1) / 2;
    const easeInCubic = (x) => { const t = clamp(x); return t * t * t; };

    // === STUDIO CINEMA AUDIO ENGINE (Stereo Hall Reverb + Ambient Score + Precision Foley) ===
    function createAudioEngine() {
        let ctx = null;
        let masterGain = null;
        let dryBus = null;
        let wetBus = null;
        let padBus = null;
        let padVoices = [];
        let padFilter = null;
        let padLfo = null;
        let pinkBuffer = null;
        let whiteBuffer = null;
        let muted = false;
        let started = false;
        let cuesEnabled = true;
        const fired = new Set();

        function buildImpulseResponse(audioCtx, duration = 2.6, decay = 2.8) {
            const rate = audioCtx.sampleRate;
            const len = Math.floor(rate * duration);
            const impulse = audioCtx.createBuffer(2, len, rate);
            for (let ch = 0; ch < 2; ch++) {
                const data = impulse.getChannelData(ch);
                let last = 0;
                for (let i = 0; i < len; i++) {
                    const n = i / len;
                    const env = Math.pow(1 - n, decay) * (1 - Math.exp(-i / (rate * 0.015)));
                    // Gently low-passed stereo noise for silky hall warmth
                    const white = Math.random() * 2 - 1;
                    last = last * 0.65 + white * 0.35;
                    data[i] = last * env;
                }
            }
            return impulse;
        }

        function buildNoiseBuffers(audioCtx) {
            const len = audioCtx.sampleRate * 3;
            const wBuf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
            const pBuf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
            for (let ch = 0; ch < 2; ch++) {
                const w = wBuf.getChannelData(ch);
                const p = pBuf.getChannelData(ch);
                let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
                for (let i = 0; i < len; i++) {
                    const white = Math.random() * 2 - 1;
                    w[i] = white;
                    // Paul Kellet pink noise approximation (silky airy texture)
                    b0 = 0.99886 * b0 + white * 0.0555179;
                    b1 = 0.99332 * b1 + white * 0.0750759;
                    b2 = 0.96900 * b2 + white * 0.1538520;
                    b3 = 0.86650 * b3 + white * 0.3104856;
                    b4 = 0.55000 * b4 + white * 0.5329522;
                    b5 = -0.7616 * b5 - white * 0.0168980;
                    p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
                    b6 = white * 0.115926;
                }
            }
            return { wBuf, pBuf };
        }

        function ensure() {
            if (started) return true;
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return false;
            try {
                ctx = new AudioCtx();

                // Master compressor prevents any clipping and glues score + foley
                const comp = ctx.createDynamicsCompressor();
                comp.threshold.value = -14;
                comp.knee.value = 18;
                comp.ratio.value = 4;
                comp.attack.value = 0.008;
                comp.release.value = 0.18;

                masterGain = ctx.createGain();
                masterGain.gain.value = muted ? 0 : 0.44;

                dryBus = ctx.createGain();
                dryBus.gain.value = 0.85;

                const convolver = ctx.createConvolver();
                convolver.buffer = buildImpulseResponse(ctx, 2.8, 3.0);

                wetBus = ctx.createGain();
                wetBus.gain.value = 0.42;

                dryBus.connect(comp);
                wetBus.connect(convolver);
                convolver.connect(comp);
                comp.connect(masterGain);
                masterGain.connect(ctx.destination);

                // Lush ambient stereo cinema pad in D minor9 (clean pure sine + soft detuned triangles, zero buzz!)
                padBus = ctx.createGain();
                padBus.gain.value = 0.0;

                padFilter = ctx.createBiquadFilter();
                padFilter.type = 'lowpass';
                padFilter.frequency.value = 540;
                padFilter.Q.value = 0.7;

                padLfo = ctx.createOscillator();
                padLfo.type = 'sine';
                padLfo.frequency.value = 0.11;
                const lfoGain = ctx.createGain();
                lfoGain.gain.value = 160;
                padLfo.connect(lfoGain);
                lfoGain.connect(padFilter.frequency);
                padLfo.start();

                const padSpecs = [
                    { freq: 73.42, type: 'sine', vol: 0.24, pan: 0.0 },      // D2 pure warm sub
                    { freq: 146.83, type: 'triangle', vol: 0.11, pan: -0.35 }, // D3
                    { freq: 147.22, type: 'triangle', vol: 0.11, pan: 0.35 },  // D3 slight chorus
                    { freq: 220.00, type: 'sine', vol: 0.10, pan: -0.45 },     // A3 fifth
                    { freq: 261.63, type: 'sine', vol: 0.06, pan: 0.45 },      // C4 gentle 7th
                    { freq: 329.63, type: 'sine', vol: 0.05, pan: 0.0 }        // E4 lush 9th
                ];
                padVoices = padSpecs.map(sp => {
                    const osc = ctx.createOscillator();
                    osc.type = sp.type;
                    osc.frequency.value = sp.freq;
                    const g = ctx.createGain();
                    g.gain.value = sp.vol;
                    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
                    osc.connect(g);
                    if (panner) {
                        panner.pan.value = sp.pan;
                        g.connect(panner);
                        panner.connect(padFilter);
                    } else {
                        g.connect(padFilter);
                    }
                    osc.start();
                    return { osc, gain: g };
                });

                padFilter.connect(padBus);
                padBus.connect(dryBus);
                padBus.connect(wetBus);

                const bufs = buildNoiseBuffers(ctx);
                whiteBuffer = bufs.wBuf;
                pinkBuffer = bufs.pBuf;

                started = true;
                return true;
            } catch (_) {
                return false;
            }
        }

        function setMuted(nextMuted) {
            muted = nextMuted;
            if (masterGain && ctx) {
                masterGain.gain.setTargetAtTime(muted ? 0 : 0.44, ctx.currentTime, 0.06);
            }
        }

        function setActive(playing) {
            if (!started || !ctx || !padBus) return;
            if (playing && ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
            }
            padBus.gain.setTargetAtTime(playing ? 0.42 : 0.0, ctx.currentTime, 0.45);
        }

        function resetCues() {
            fired.clear();
        }

        function setCuesEnabled(enabled) {
            cuesEnabled = enabled;
        }

        function cue(key, fn) {
            if (!cuesEnabled || fired.has(key) || !started || muted || !ctx) return;
            fired.add(key);
            fn();
        }

        // Helper: warm glassy felt-piano / chime note bathed in hall reverb
        function playBellNote(freq, startOffset = 0, dur = 1.6, vol = 0.16, pan = 0) {
            const now = ctx.currentTime + startOffset;
            const fundamental = ctx.createOscillator();
            const overtone = ctx.createOscillator();
            fundamental.type = 'sine';
            overtone.type = 'triangle';
            fundamental.frequency.setValueAtTime(freq, now);
            overtone.frequency.setValueAtTime(freq * 2, now);

            const g1 = ctx.createGain();
            g1.gain.setValueAtTime(0.0001, now);
            g1.gain.linearRampToValueAtTime(vol, now + 0.014);
            g1.gain.exponentialRampToValueAtTime(0.0001, now + dur);

            const g2 = ctx.createGain();
            g2.gain.setValueAtTime(0.0001, now);
            g2.gain.linearRampToValueAtTime(vol * 0.22, now + 0.008);
            g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.38);

            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(3400, now);
            lp.frequency.exponentialRampToValueAtTime(900, now + dur);

            const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
            fundamental.connect(g1);
            overtone.connect(g2);
            g1.connect(lp);
            g2.connect(lp);

            if (panner) {
                panner.pan.value = pan;
                lp.connect(panner);
                panner.connect(dryBus);
                panner.connect(wetBus);
            } else {
                lp.connect(dryBus);
                lp.connect(wetBus);
            }

            fundamental.start(now);
            overtone.start(now);
            fundamental.stop(now + dur + 0.05);
            overtone.stop(now + dur + 0.05);
        }

        // Prologue: Deep clean cinema sub-swell + shimmering harmonic fifths (A24 / Apple prestige vibe)
        function playStudioSting() {
            const now = ctx.currentTime;
            // Pure sine cinema sub drop (zero buzz, velvety low end)
            const sub = ctx.createOscillator();
            const subGain = ctx.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(110, now);
            sub.frequency.exponentialRampToValueAtTime(55, now + 1.1);
            sub.frequency.exponentialRampToValueAtTime(36.71, now + 2.8); // D1

            subGain.gain.setValueAtTime(0.0001, now);
            subGain.gain.linearRampToValueAtTime(0.32, now + 0.35);
            subGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.0);

            sub.connect(subGain);
            subGain.connect(dryBus);
            sub.start(now);
            sub.stop(now + 3.1);

            // Airy shimmer swell
            const air = ctx.createBufferSource();
            air.buffer = pinkBuffer;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(420, now);
            bp.frequency.exponentialRampToValueAtTime(2200, now + 1.4);
            bp.frequency.exponentialRampToValueAtTime(680, now + 2.9);
            bp.Q.value = 1.2;
            const ag = ctx.createGain();
            ag.gain.setValueAtTime(0.0001, now);
            ag.gain.linearRampToValueAtTime(0.14, now + 1.1);
            ag.gain.exponentialRampToValueAtTime(0.0001, now + 2.9);
            air.connect(bp);
            bp.connect(ag);
            ag.connect(wetBus);
            air.start(now);
            air.stop(now + 3.0);

            // Iconic two-note prestige chime (D5 -> A4)
            playBellNote(587.33, 0.25, 2.6, 0.14, -0.2);
            playBellNote(440.00, 0.55, 2.8, 0.15, 0.2);
            playBellNote(880.00, 0.90, 2.2, 0.08, 0.0);
        }

        // Act I: Sleek glassy Apple/PS5-grade UI confirmation chime
        function playUiLock(stepIdx = 0) {
            const freqs = [587.33, 698.46, 880.00]; // D5, F5, A5
            const f = freqs[stepIdx % freqs.length];
            playBellNote(f, 0, stepIdx === 2 ? 1.5 : 0.75, stepIdx === 2 ? 0.19 : 0.13, (stepIdx - 1) * 0.28);
            if (stepIdx === 2) {
                playBellNote(1174.66, 0.07, 1.4, 0.10, 0.22); // D6 sparkle
            }
        }

        // Act II / Pass 1 & 2: Precision servo motor + realistic matte paper slide (ZERO buzz!)
        function playPrinterFeed(dur = 2.2) {
            const now = ctx.currentTime;

            // Delicate high-precision brushless servo hum (pure quiet sine harmonic pair)
            const s1 = ctx.createOscillator();
            const s2 = ctx.createOscillator();
            s1.type = 'sine';
            s2.type = 'sine';
            s1.frequency.setValueAtTime(340, now);
            s1.frequency.linearRampToValueAtTime(480, now + 0.45);
            s1.frequency.setValueAtTime(480, now + dur - 0.5);
            s1.frequency.linearRampToValueAtTime(310, now + dur);

            s2.frequency.setValueAtTime(680, now);
            s2.frequency.linearRampToValueAtTime(960, now + 0.45);
            s2.frequency.setValueAtTime(960, now + dur - 0.5);
            s2.frequency.linearRampToValueAtTime(620, now + dur);

            const sg = ctx.createGain();
            sg.gain.setValueAtTime(0.0001, now);
            sg.gain.linearRampToValueAtTime(0.032, now + 0.25);
            sg.gain.setValueAtTime(0.028, now + dur - 0.35);
            sg.gain.exponentialRampToValueAtTime(0.0001, now + dur);

            s1.connect(sg);
            s2.connect(sg);
            sg.connect(dryBus);
            sg.connect(wetBus);
            s1.start(now);
            s2.start(now);
            s1.stop(now + dur + 0.05);
            s2.stop(now + dur + 0.05);

            // Realistic matte cotton paper gliding across steel rollers (shaped stereo pink noise)
            const noise = ctx.createBufferSource();
            noise.buffer = pinkBuffer;
            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 1350;
            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(3200, now);
            lp.frequency.linearRampToValueAtTime(5400, now + dur * 0.65);
            lp.frequency.linearRampToValueAtTime(2400, now + dur);

            const ng = ctx.createGain();
            ng.gain.setValueAtTime(0.0001, now);
            ng.gain.linearRampToValueAtTime(0.22, now + 0.28);
            ng.gain.setValueAtTime(0.18, now + dur - 0.45);
            ng.gain.exponentialRampToValueAtTime(0.0001, now + dur);

            noise.connect(hp);
            hp.connect(lp);
            lp.connect(ng);
            ng.connect(dryBus);
            ng.connect(wetBus);
            noise.start(now);
            noise.stop(now + dur + 0.05);

            // Soft musical cue pulse marking the impression
            playBellNote(293.66, 0.12, 1.4, 0.09, -0.3);
            playBellNote(440.00, 0.55, 1.6, 0.08, 0.3);
        }

        // Act III: Silky stereo-panned airy paper whoosh + subtle harmonic swell
        function playPaperTurn(dur = 1.8) {
            const now = ctx.currentTime;
            const noise = ctx.createBufferSource();
            noise.buffer = pinkBuffer;

            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(480, now);
            bp.frequency.exponentialRampToValueAtTime(2400, now + dur * 0.48);
            bp.frequency.exponentialRampToValueAtTime(520, now + dur);
            bp.Q.value = 0.9;

            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.26, now + dur * 0.42);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

            const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
            noise.connect(bp);
            bp.connect(g);
            if (panner) {
                panner.pan.setValueAtTime(-0.65, now);
                panner.pan.linearRampToValueAtTime(0.65, now + dur);
                g.connect(panner);
                panner.connect(dryBus);
                panner.connect(wetBus);
            } else {
                g.connect(dryBus);
                g.connect(wetBus);
            }
            noise.start(now);
            noise.stop(now + dur + 0.06);

            // Ethereal mid-air turn arpeggio
            playBellNote(349.23, 0.15, 1.8, 0.09, -0.4); // F4
            playBellNote(440.00, 0.55, 1.9, 0.10, 0.0);  // A4
            playBellNote(523.25, 0.95, 2.0, 0.10, 0.4);  // C5
        }

        // Act IV: Soft paper crease sound as sheet folds smoothly
        function playPaperFold(dur = 1.4) {
            const now = ctx.currentTime;
            const noise = ctx.createBufferSource();
            noise.buffer = pinkBuffer;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(1800, now);
            bp.frequency.exponentialRampToValueAtTime(3600, now + dur * 0.6);
            bp.frequency.exponentialRampToValueAtTime(1400, now + dur);
            bp.Q.value = 1.4;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.18, now + dur * 0.5);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            noise.connect(bp);
            bp.connect(g);
            g.connect(dryBus);
            g.connect(wetBus);
            noise.start(now);
            noise.stop(now + dur + 0.05);
        }

        // Act IV: Twin chrome staple mechanical ka-CHINK + clean cinema sub hit
        function playStapleImpact() {
            const now = ctx.currentTime;

            // Clean tight cinematic sub punch (no distortion)
            const sub = ctx.createOscillator();
            const sg = ctx.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(125, now);
            sub.frequency.exponentialRampToValueAtTime(38, now + 0.24);
            sg.gain.setValueAtTime(0.55, now);
            sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
            sub.connect(sg);
            sg.connect(dryBus);
            sub.start(now);
            sub.stop(now + 0.38);

            // Double metallic precision staple click-clack (32ms apart!)
            [0, 0.032].forEach((offset, idx) => {
                const t0 = now + offset;
                const click = ctx.createBufferSource();
                click.buffer = whiteBuffer;
                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.value = idx === 0 ? 3600 : 4400;
                bp.Q.value = 2.0;
                const cg = ctx.createGain();
                cg.gain.setValueAtTime(0.36, t0);
                cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
                click.connect(bp);
                bp.connect(cg);
                cg.connect(dryBus);
                cg.connect(wetBus);
                click.start(t0);
                click.stop(t0 + 0.065);

                // Crisp steel harmonic ring
                const ping = ctx.createOscillator();
                const pg = ctx.createGain();
                ping.type = 'sine';
                ping.frequency.value = idx === 0 ? 2349.32 : 2959.96; // D7 / F#7 steel shimmer
                pg.gain.setValueAtTime(0.075, t0);
                pg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
                ping.connect(pg);
                pg.connect(wetBus);
                ping.start(t0);
                ping.stop(t0 + 0.58);
            });
        }

        // Act IV: Lush triumphant orchestral D-major-9 finale chord with reverb bloom
        function playCompletionChord() {
            const notes = [
                { f: 146.83, d: 0.00, v: 0.16, p: 0.0 },   // D3
                { f: 220.00, d: 0.05, v: 0.13, p: -0.35 }, // A3
                { f: 293.66, d: 0.11, v: 0.13, p: 0.35 },  // D4
                { f: 369.99, d: 0.18, v: 0.13, p: -0.2 },  // F#4 (major triumph!)
                { f: 440.00, d: 0.25, v: 0.11, p: 0.2 },   // A4
                { f: 659.25, d: 0.34, v: 0.10, p: -0.4 },  // E5 (maj9 shimmer)
                { f: 739.99, d: 0.44, v: 0.08, p: 0.4 }    // F#5 crystalline top
            ];
            notes.forEach(n => playBellNote(n.f, n.d, 3.6, n.v, n.p));
        }

        function dispose() {
            if (!ctx) return;
            try {
                padLfo.stop();
                padVoices.forEach(v => v.osc.stop());
                ctx.close();
            } catch (_) {}
            ctx = null;
            started = false;
        }

        return {
            ensure,
            setMuted,
            isMuted: () => muted,
            setActive,
            setCuesEnabled,
            resetCues,
            cue,
            playStudioSting,
            playUiLock,
            playPrinterFeed,
            playPaperTurn,
            playPaperFold,
            playStapleImpact,
            playCompletionChord,
            dispose
        };
    }

    // === PROCEDURAL TEXTURE GENERATORS ===

    function makePaperGrainCanvas(size = 256) {
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const g = c.getContext('2d');
        const img = g.createImageData(size, size);
        for (let i = 0; i < img.data.length; i += 4) {
            const v = 128 + (Math.random() - 0.5) * 28;
            img.data[i] = v;
            img.data[i + 1] = v;
            img.data[i + 2] = v;
            img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        g.strokeStyle = 'rgba(255,255,255,0.08)';
        for (let i = 0; i < 120; i++) {
            const x = Math.random() * size;
            const y = Math.random() * size;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 4);
            g.stroke();
        }
        return c;
    }

    function makeDeskTextures() {
        const w = 1024;
        const h = 1024;
        const col = document.createElement('canvas');
        col.width = w;
        col.height = h;
        const cg = col.getContext('2d');

        const grad = cg.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.65);
        grad.addColorStop(0, '#262a36');
        grad.addColorStop(0.5, '#161820');
        grad.addColorStop(1, '#090a0e');
        cg.fillStyle = grad;
        cg.fillRect(0, 0, w, h);

        for (let i = 0; i < 18000; i++) {
            const x = Math.random() * w;
            const y = Math.random() * h;
            const a = Math.random() * 0.036;
            cg.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.4})`;
            cg.fillRect(x, y, 2, 1);
        }

        // Architectural studio grid lines
        cg.strokeStyle = 'rgba(255, 255, 255, 0.035)';
        cg.lineWidth = 1;
        const step = 64;
        for (let x = 0; x <= w; x += step) {
            cg.beginPath();
            cg.moveTo(x, 0);
            cg.lineTo(x, h);
            cg.stroke();
        }
        for (let y = 0; y <= h; y += step) {
            cg.beginPath();
            cg.moveTo(0, y);
            cg.lineTo(w, y);
            cg.stroke();
        }

        // Subtle prestige turntable studio ring centered on the printer stage
        cg.strokeStyle = 'rgba(209, 70, 58, 0.14)';
        cg.lineWidth = 2;
        cg.beginPath();
        cg.arc(w / 2, h / 2, 178, 0, Math.PI * 2);
        cg.stroke();

        cg.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        cg.lineWidth = 1;
        cg.beginPath();
        cg.arc(w / 2, h / 2, 232, 0, Math.PI * 2);
        cg.stroke();

        const rough = document.createElement('canvas');
        rough.width = 512;
        rough.height = 512;
        const rg = rough.getContext('2d');
        rg.fillStyle = '#888888';
        rg.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 6000; i++) {
            const v = 95 + Math.floor(Math.random() * 80);
            rg.fillStyle = `rgb(${v},${v},${v})`;
            rg.fillRect(Math.random() * 512, Math.random() * 512, 18, 2);
        }

        const colorTex = new THREE.CanvasTexture(col);
        colorTex.colorSpace = THREE.SRGBColorSpace;
        const roughTex = new THREE.CanvasTexture(rough);
        return { colorTex, roughTex };
    }

    function drawMiniSudokuGrid(g, x, y, size, board, isSolution, givens) {
        g.fillStyle = '#FFFFFF';
        g.fillRect(x, y, size, size);

        const cell = size / 9;
        g.strokeStyle = '#C0BFC8';
        g.lineWidth = Math.max(1, size * 0.005);
        for (let i = 0; i <= 9; i++) {
            if (i % 3 === 0) continue;
            g.beginPath();
            g.moveTo(x + i * cell, y);
            g.lineTo(x + i * cell, y + size);
            g.stroke();
            g.beginPath();
            g.moveTo(x, y + i * cell);
            g.lineTo(x + size, y + i * cell);
            g.stroke();
        }

        // Signature red 3x3 box borders
        g.strokeStyle = '#D1463A';
        g.lineWidth = Math.max(2, size * 0.015);
        for (let i = 3; i <= 6; i += 3) {
            g.beginPath();
            g.moveTo(x + i * cell, y);
            g.lineTo(x + i * cell, y + size);
            g.stroke();
            g.beginPath();
            g.moveTo(x, y + i * cell);
            g.lineTo(x + size, y + i * cell);
            g.stroke();
        }

        g.strokeStyle = '#1B1C20';
        g.lineWidth = Math.max(2.5, size * 0.018);
        g.strokeRect(x, y, size, size);

        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const fontPx = Math.floor(cell * 0.62);
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                const idx = r * 9 + c;
                const val = board[idx];
                if (!val) continue;
                const isGiven = !isSolution || !givens || givens[idx] > 0;
                g.font = `${isGiven ? '700' : '500'} ${fontPx}px Consolas, "SF Mono", monospace`;
                g.fillStyle = isGiven ? '#1B1C20' : '#717178';
                g.fillText(String(val), x + (c + 0.5) * cell, y + (r + 0.5) * cell + 0.5);
            }
        }
    }

    function drawBookletHalf(g, ox, w, h, spec) {
        if (spec.blank) {
            g.fillStyle = '#F6F6F9';
            g.fillRect(ox, 0, w, h);
            g.fillStyle = '#6A6A76';
            g.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText('BLANK REVERSE SIDE', ox + w / 2, h / 2 - 14);
            g.fillStyle = '#9796A6';
            g.font = '600 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            g.fillText('READY FOR PASS 2', ox + w / 2, h / 2 + 18);
            return;
        }

        g.fillStyle = '#FCFCFD';
        g.fillRect(ox, 0, w, h);

        for (let i = 0; i < 650; i++) {
            g.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.016)' : 'rgba(255,255,255,0.05)';
            g.fillRect(ox + Math.random() * w, Math.random() * h, 2, 2);
        }

        const pad = w * 0.1;
        if (spec.isCover) {
            g.fillStyle = '#D1463A';
            g.fillRect(ox + pad, h * 0.095, w * 0.16, 6);

            g.textAlign = 'left';
            g.textBaseline = 'top';
            g.fillStyle = '#1B1C20';
            g.font = '800 38px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            g.fillText('sudokugen', ox + pad, h * 0.125);

            g.fillStyle = '#717178';
            g.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            g.fillText('A5 POCKET BOOKLET · EDITION 01', ox + pad, h * 0.195);

            const gSize = Math.min(w * 0.66, h * 0.50);
            const gx = ox + (w - gSize) / 2;
            const gy = h * 0.27;
            drawMiniSudokuGrid(g, gx, gy, gSize, spec.puzzleA.puzzle, false, null);

            g.fillStyle = '#D1463A';
            g.font = '700 17px Consolas, monospace';
            g.textAlign = 'center';
            g.fillText('FRONT COVER', ox + w / 2, h * 0.835);
        } else {
            g.textAlign = 'left';
            g.textBaseline = 'top';
            g.fillStyle = spec.isSolution ? '#1C7C54' : '#1B1C20';
            g.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            g.fillText(spec.title, ox + pad, h * 0.075);

            g.fillStyle = '#717178';
            g.font = '500 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            g.fillText(spec.subtitle, ox + pad, h * 0.125);

            const gSize = Math.min(w * 0.37, h * 0.28);
            const gapX = w * 0.06;
            const startX = ox + (w - (gSize * 2 + gapX)) / 2;
            const row1Y = h * 0.23;
            const row2Y = row1Y + gSize + h * 0.095;

            const labels = spec.gridLabels || ['#1', '#2', '#3', '#4'];
            const boards = [spec.puzzleA, spec.puzzleB, spec.puzzleA, spec.puzzleB];
            for (let i = 0; i < 4; i++) {
                const col = i % 2;
                const row = Math.floor(i / 2);
                const gx = startX + col * (gSize + gapX);
                const gy = row === 0 ? row1Y : row2Y;
                g.fillStyle = spec.isSolution ? '#1C7C54' : '#1B1C20';
                g.font = '700 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                g.textAlign = 'left';
                g.fillText(labels[i], gx, gy - 17);
                const b = boards[i];
                drawMiniSudokuGrid(
                    g, gx, gy, gSize,
                    spec.isSolution ? b.solution : b.puzzle,
                    spec.isSolution,
                    b.puzzle
                );
            }
        }

        const badgeX = ox + w / 2;
        const badgeY = h * 0.915;
        g.fillStyle = spec.isCover ? '#D1463A' : '#1B1C20';
        g.font = '700 22px Consolas, "SF Mono", monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(spec.pageNum), badgeX, badgeY);

        g.fillStyle = '#9E9DAA';
        g.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        g.fillText(spec.tag, badgeX, badgeY + 24);
    }

    function createSheetTexture(leftSpec, rightSpec, showTopMarker = true) {
        const w = 1188;
        const h = 840;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d');

        drawBookletHalf(g, 0, w / 2, h, leftSpec);
        drawBookletHalf(g, w / 2, w / 2, h, rightSpec);

        g.save();
        g.strokeStyle = 'rgba(209, 70, 58, 0.55)';
        g.lineWidth = 2.5;
        g.setLineDash([12, 10]);
        g.beginPath();
        g.moveTo(w / 2, 18);
        g.lineTo(w / 2, h - 18);
        g.stroke();
        g.restore();

        if (showTopMarker) {
            g.save();
            g.fillStyle = '#D1463A';
            g.fillRect(w / 2 - 48, 8, 96, 26);
            g.fillStyle = '#FFFFFF';
            g.font = '700 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText('▲ TOP', w / 2, 22);
            g.restore();
        }

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        return tex;
    }

    function createLCDTexture() {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 128;
        const g = c.getContext('2d');
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;

        function update(title, subtitle, accentColor = '#3AE08F', progress = 0) {
            g.fillStyle = '#070A0E';
            g.fillRect(0, 0, 512, 128);

            g.fillStyle = 'rgba(255,255,255,0.03)';
            for (let y = 0; y < 128; y += 4) g.fillRect(0, y, 512, 1);

            g.fillStyle = accentColor;
            g.beginPath();
            g.arc(34, 46, 9, 0, Math.PI * 2);
            g.fill();

            g.fillStyle = '#F2F4F8';
            g.font = '700 28px Consolas, "SF Mono", monospace';
            g.textAlign = 'left';
            g.textBaseline = 'middle';
            g.fillText(title, 58, 46);

            g.fillStyle = accentColor;
            g.font = '600 19px Consolas, "SF Mono", monospace';
            g.fillText(subtitle, 58, 86);

            g.fillStyle = 'rgba(255,255,255,0.12)';
            g.fillRect(26, 108, 460, 6);
            if (progress > 0) {
                g.fillStyle = accentColor;
                g.fillRect(26, 108, Math.max(8, 460 * clamp(progress)), 6);
            }
            tex.needsUpdate = true;
        }

        update('SUDOKUGEN MK-V', 'STANDBY · 1200 DPI', '#3AE08F', 0);
        return { tex, update };
    }

    function createHUDCardTexture() {
        const c = document.createElement('canvas');
        c.width = 768;
        c.height = 420;
        const g = c.getContext('2d');
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;

        function roundRect(x, y, w, h, r) {
            g.beginPath();
            g.moveTo(x + r, y);
            g.arcTo(x + w, y, x + w, y + h, r);
            g.arcTo(x + w, y + h, x, y + h, r);
            g.arcTo(x, y + h, x, y, r);
            g.arcTo(x, y, x + w, y, r);
            g.closePath();
        }

        function update(stepIndex, pulse) {
            g.clearRect(0, 0, 768, 420);

            roundRect(14, 14, 740, 392, 26);
            g.fillStyle = 'rgba(13, 15, 22, 0.92)';
            g.fill();
            g.lineWidth = 2.5;
            g.strokeStyle = 'rgba(255, 255, 255, 0.18)';
            g.stroke();

            g.fillStyle = '#D1463A';
            g.fillRect(46, 50, 12, 34);
            g.fillStyle = '#FFFFFF';
            g.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            g.textAlign = 'left';
            g.textBaseline = 'middle';
            g.fillText('PRINT DIALOG · A5 BOOKLET', 74, 67);

            const rows = [
                { k: 'ORIENTATION', v: 'LANDSCAPE', key: false },
                { k: 'SCALE', v: '100% (ACTUAL SIZE)', key: false },
                { k: 'TWO-SIDED', v: '⇄ FLIP ON SHORT EDGE', key: true }
            ];

            rows.forEach((row, i) => {
                const ry = 128 + i * 86;
                const locked = stepIndex >= i;
                roundRect(42, ry, 684, 68, 14);
                if (row.key && locked) {
                    const glow = 0.24 + pulse * 0.18;
                    g.fillStyle = `rgba(209, 70, 58, ${glow})`;
                    g.fill();
                    g.strokeStyle = '#FF5E4F';
                    g.lineWidth = 3;
                    g.stroke();
                } else if (locked) {
                    g.fillStyle = 'rgba(255, 255, 255, 0.09)';
                    g.fill();
                    g.strokeStyle = 'rgba(255, 255, 255, 0.28)';
                    g.lineWidth = 1.5;
                    g.stroke();
                } else {
                    g.fillStyle = 'rgba(255, 255, 255, 0.03)';
                    g.fill();
                    g.strokeStyle = 'rgba(255, 255, 255, 0.08)';
                    g.lineWidth = 1;
                    g.stroke();
                }

                g.fillStyle = locked ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.28)';
                g.font = '600 18px Consolas, monospace';
                g.textAlign = 'left';
                g.fillText(row.k, 68, ry + 35);

                g.fillStyle = row.key && locked ? '#FF7A6D' : (locked ? '#FFFFFF' : 'rgba(255,255,255,0.25)');
                g.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                g.textAlign = 'right';
                g.fillText(row.v, 672, ry + 35);

                if (locked) {
                    g.fillStyle = row.key ? '#FF5E4F' : '#3AE08F';
                    g.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                    g.textAlign = 'right';
                    g.fillText('✓', 706, ry + 35);
                }
            });

            tex.needsUpdate = true;
        }

        update(-1, 0);
        return { tex, update };
    }

    function createBokehTexture() {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, 'rgba(255,248,232,1.0)');
        grad.addColorStop(0.32, 'rgba(255,232,198,0.58)');
        grad.addColorStop(1, 'rgba(255,220,180,0.0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    }

    function createLabelSprite(text, color = '#FF6255') {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 96;
        const g = c.getContext('2d');
        g.fillStyle = 'rgba(10, 11, 16, 0.88)';
        g.strokeStyle = color;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(12, 14, 488, 68, 34);
        g.fill();
        g.stroke();

        g.fillStyle = '#FFFFFF';
        g.font = '700 29px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, 256, 49);

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
        const sprite = new THREE.Sprite(mat);
        sprite.scale.set(1.55, 0.29, 1);
        return { sprite, mat, tex };
    }

    function createVolumetricCone(radiusTop, radiusBottom, height, colorHex, opacity = 0.065) {
        const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 40, 1, true);
        const mat = new THREE.ShaderMaterial({
            uniforms: {
                uColor: { value: new THREE.Color(colorHex) },
                uOpacity: { value: opacity },
                uTime: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vNormalView;
                varying vec3 vViewPos;
                void main() {
                    vUv = uv;
                    vec4 mv = modelViewMatrix * vec4(position, 1.0);
                    vViewPos = -mv.xyz;
                    vNormalView = normalize(normalMatrix * normal);
                    gl_Position = projectionMatrix * mv;
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                uniform float uOpacity;
                uniform float uTime;
                varying vec2 vUv;
                varying vec3 vNormalView;
                varying vec3 vViewPos;
                void main() {
                    float edge = pow(abs(dot(normalize(vNormalView), normalize(vViewPos))), 1.7);
                    float vFade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
                    float shimmer = 0.86 + 0.14 * sin(vUv.x * 16.0 + uTime * 0.7);
                    float alpha = edge * vFade * uOpacity * shimmer;
                    gl_FragColor = vec4(uColor, alpha);
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        });
        return new THREE.Mesh(geo, mat);
    }

    // === BUILD STUDIO ENVIRONMENT MAP ===
    function buildStudioEnvMap(renderer) {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x0b0c11);

        const panels = [
            { pos: [-8, 7, 5], rot: [0.4, 0.8, 0], size: [9, 5], color: 0xffedd6, intensity: 3.4 },
            { pos: [8, 5, -6], rot: [0.3, -2.2, 0], size: [8, 4.5], color: 0x8ebcff, intensity: 2.8 },
            { pos: [0, 10, 0], rot: [Math.PI / 2, 0, 0], size: [14, 3.2], color: 0xffffff, intensity: 1.7 },
            { pos: [-3, 1.8, 9], rot: [0, 0.3, 0], size: [8, 0.65], color: 0xe0483a, intensity: 2.5 }
        ];
        panels.forEach(p => {
            const m = new THREE.Mesh(
                new THREE.PlaneGeometry(p.size[0], p.size[1]),
                new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(p.intensity), side: THREE.DoubleSide })
            );
            m.position.set(p.pos[0], p.pos[1], p.pos[2]);
            m.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
            envScene.add(m);
        });

        const rt = pmrem.fromScene(envScene, 0.04);
        pmrem.dispose();
        return rt.texture;
    }

    // === BUILD SCULPTED LASER PRINTER ===
    function buildPrinter(lcd) {
        const group = new THREE.Group();

        const matteBody = new THREE.MeshStandardMaterial({
            color: 0x1e2028, roughness: 0.40, metalness: 0.22
        });
        const darkTrim = new THREE.MeshStandardMaterial({
            color: 0x101116, roughness: 0.22, metalness: 0.48
        });
        const glossyTop = new THREE.MeshPhysicalMaterial({
            color: 0x181a22, roughness: 0.16, metalness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.10
        });
        const brushedAlum = new THREE.MeshStandardMaterial({
            color: 0xa4aab8, roughness: 0.24, metalness: 0.92
        });
        const redAccent = new THREE.MeshStandardMaterial({
            color: 0xd1463a, roughness: 0.28, metalness: 0.3, emissive: 0xd1463a, emissiveIntensity: 0.45
        });

        const shape = new THREE.Shape();
        const d = 1.15;
        shape.moveTo(-d, 0.06);
        shape.lineTo(d, 0.06);
        shape.quadraticCurveTo(d + 0.08, 0.06, d + 0.08, 0.18);
        shape.lineTo(d + 0.08, 0.62);
        shape.lineTo(d - 0.16, 0.72);
        shape.lineTo(d - 0.22, 1.04);
        shape.quadraticCurveTo(d - 0.24, 1.24, d - 0.46, 1.26);
        shape.lineTo(-d + 0.12, 1.26);
        shape.quadraticCurveTo(-d - 0.04, 1.26, -d - 0.04, 1.06);
        shape.lineTo(-d - 0.04, 0.18);
        shape.quadraticCurveTo(-d - 0.04, 0.06, -d, 0.06);

        const bodyGeo = new THREE.ExtrudeGeometry(shape, {
            depth: 3.72,
            bevelEnabled: true,
            bevelThickness: 0.08,
            bevelSize: 0.05,
            bevelSegments: 4
        });
        bodyGeo.center();
        bodyGeo.rotateY(-Math.PI / 2);
        const body = new THREE.Mesh(bodyGeo, matteBody);
        body.position.set(0, 0.67, -1.9);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        const topLid = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.08, 1.56), glossyTop);
        topLid.position.set(0, 1.32, -2.02);
        topLid.castShadow = true;
        topLid.receiveShadow = true;
        group.add(topLid);

        const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.47, 0.028, 0.06), redAccent);
        stripe.position.set(0, 1.352, -1.32);
        group.add(stripe);

        const footGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.08, 16);
        [[-1.55, -2.75], [1.55, -2.75], [-1.55, -1.05], [1.55, -1.05]].forEach(([fx, fz]) => {
            const foot = new THREE.Mesh(footGeo, darkTrim);
            foot.position.set(fx, 0.04, fz);
            group.add(foot);
        });

        // Sculpted front fascia + LCD + buttons
        const fascia = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.34, 0.16), darkTrim);
        fascia.position.set(0, 0.98, -0.84);
        fascia.rotation.x = -0.22;
        fascia.castShadow = true;
        group.add(fascia);

        const lcdMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(1.52, 0.27),
            new THREE.MeshBasicMaterial({ map: lcd.tex })
        );
        lcdMesh.position.set(-0.62, 1.0, -0.74);
        lcdMesh.rotation.x = -0.22;
        group.add(lcdMesh);

        const btnMat = new THREE.MeshStandardMaterial({ color: 0x454b5a, roughness: 0.26, metalness: 0.76 });
        for (let i = 0; i < 3; i++) {
            const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.05, 20), i === 0 ? brushedAlum : btnMat);
            btn.rotation.x = Math.PI / 2 - 0.22;
            btn.position.set(0.95 + i * 0.22, 0.99, -0.73);
            group.add(btn);
        }

        const ledMat = new THREE.MeshBasicMaterial({ color: 0x3ae08f });
        const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.036, 0.03), ledMat);
        ledBar.position.set(1.36, 1.24, -0.96);
        ledBar.rotation.x = -0.2;
        group.add(ledBar);

        const ledLight = new THREE.PointLight(0x3ae08f, 1.1, 4.2);
        ledLight.position.set(1.36, 1.32, -0.72);
        group.add(ledLight);

        // Output slot mouth
        const slotMouth = new THREE.Mesh(
            new THREE.BoxGeometry(3.26, 0.19, 0.18),
            new THREE.MeshBasicMaterial({ color: 0x050608 })
        );
        slotMouth.position.set(0, 0.45, -0.61);
        group.add(slotMouth);

        // Spinning chrome feed rollers
        const rollers = [];
        const rollerGeo = new THREE.CylinderGeometry(0.042, 0.042, 3.18, 20);
        rollerGeo.rotateZ(Math.PI / 2);
        for (let i = 0; i < 2; i++) {
            const roller = new THREE.Mesh(rollerGeo, brushedAlum);
            roller.position.set(0, 0.495 - i * 0.09, -0.55);
            group.add(roller);
            rollers.push(roller);
        }

        // Laser bar + active scanning laser head that zips across X!
        const laserMat = new THREE.MeshBasicMaterial({
            color: 0xff4938, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending
        });
        const laserBeam = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.024, 0.06), laserMat);
        laserBeam.position.set(0, 0.45, -0.50);
        group.add(laserBeam);

        const scanDotMat = new THREE.MeshBasicMaterial({
            color: 0xffc8b0, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending
        });
        const scanHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.042, 0.08), scanDotMat);
        scanHead.position.set(0, 0.45, -0.49);
        group.add(scanHead);

        const laserPoint = new THREE.PointLight(0xff4938, 0.0, 5.8);
        laserPoint.position.set(0, 0.50, -0.10);
        group.add(laserPoint);

        // Front output tray ledge (sits cleanly at y = 0.34, below sheet exit y = 0.45!)
        const trayLip = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.04, 0.56), darkTrim);
        trayLip.position.set(0, 0.33, -0.44);
        trayLip.rotation.x = 0.04;
        trayLip.receiveShadow = true;
        trayLip.castShadow = true;
        group.add(trayLip);

        // Lower sliding input tray (physically sized to hold a full 2.10-deep A4 landscape sheet with zero overhang!)
        const trayMat = new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.46, metalness: 0.25 });
        const inputTray = new THREE.Group();
        const trayBase = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.06, 2.34), trayMat);
        trayBase.position.set(0, 0.08, -0.78);
        trayBase.receiveShadow = true;
        trayBase.castShadow = true;
        inputTray.add(trayBase);
        // Side rails keep the paper stack visibly nested inside the tray
        const railGeo = new THREE.BoxGeometry(0.08, 0.19, 2.34);
        [-1.59, 1.59].forEach(rx => {
            const rail = new THREE.Mesh(railGeo, trayMat);
            rail.position.set(rx, 0.155, -0.78);
            rail.castShadow = true;
            inputTray.add(rail);
        });
        const trayFront = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.22, 0.08), brushedAlum);
        trayFront.position.set(0, 0.16, 0.42);
        trayFront.castShadow = true;
        inputTray.add(trayFront);
        const trayHandle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.055, 0.09), darkTrim);
        trayHandle.position.set(0, 0.16, 0.48);
        inputTray.add(trayHandle);
        group.add(inputTray);

        // Side exhaust grilles
        for (let side of [-1, 1]) {
            for (let i = 0; i < 6; i++) {
                const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.9), darkTrim);
                slat.position.set(side * 1.94, 0.42 + i * 0.085, -1.9);
                group.add(slat);
            }
        }

        // Brand badge
        const badgeC = document.createElement('canvas');
        badgeC.width = 256;
        badgeC.height = 48;
        const bg = badgeC.getContext('2d');
        bg.fillStyle = '#E6E7EE';
        bg.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        bg.textAlign = 'center';
        bg.textBaseline = 'middle';
        bg.fillText('MK-V · A4 LASER', 128, 24);
        const badgeTex = new THREE.CanvasTexture(badgeC);
        badgeTex.colorSpace = THREE.SRGBColorSpace;
        const badgeMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(0.92, 0.17),
            new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true, opacity: 0.88 })
        );
        badgeMesh.position.set(-1.12, 0.71, -0.55);
        badgeMesh.rotation.x = -0.1;
        group.add(badgeMesh);

        // Blank paper stack sitting cleanly inside input tray (spans z = -1.84 to +0.28, top at y = 0.21)
        const stackGeo = new THREE.BoxGeometry(2.96, 0.10, 2.12);
        const stackMat = new THREE.MeshStandardMaterial({ color: 0xe2e1e7, roughness: 0.84, metalness: 0.0 });
        const trayPaperStack = new THREE.Mesh(stackGeo, stackMat);
        trayPaperStack.position.set(0, 0.16, -0.78);
        trayPaperStack.castShadow = true;
        trayPaperStack.receiveShadow = true;
        inputTray.add(trayPaperStack);

        return {
            group,
            rollers,
            ledBar,
            ledMat,
            ledLight,
            laserBeam,
            laserMat,
            scanHead,
            scanDotMat,
            laserPoint,
            inputTray
        };
    }

    // === BUILD DEFORMABLE DOUBLE-SIDED A4 PAPER SHEET (with optional slot clip plane!) ===
    function buildDeformableSheet(frontTex, backTex, grainTex) {
        const segX = 48;
        const segY = 20;

        const frontGeo = new THREE.PlaneGeometry(PAPER_W, PAPER_H, segX, segY);
        const backGeo = new THREE.PlaneGeometry(PAPER_W, PAPER_H, segX, segY);
        const basePos = new Float32Array(frontGeo.attributes.position.array);

        const backUV = backGeo.attributes.uv;
        for (let i = 0; i < backUV.count; i++) {
            backUV.setX(i, 1.0 - backUV.getX(i));
        }

        const frontMat = new THREE.MeshPhysicalMaterial({
            map: frontTex,
            bumpMap: grainTex,
            bumpScale: 0.007,
            roughness: 0.76,
            metalness: 0.0,
            sheen: 0.35,
            sheenRoughness: 0.78,
            sheenColor: new THREE.Color(0xffffff),
            side: THREE.FrontSide
        });

        const backMat = new THREE.MeshPhysicalMaterial({
            map: backTex,
            bumpMap: grainTex,
            bumpScale: 0.007,
            roughness: 0.76,
            metalness: 0.0,
            sheen: 0.35,
            sheenRoughness: 0.78,
            sheenColor: new THREE.Color(0xffffff),
            side: THREE.BackSide
        });

        const frontMesh = new THREE.Mesh(frontGeo, frontMat);
        const backMesh = new THREE.Mesh(backGeo, backMat);
        frontMesh.castShadow = true;
        frontMesh.receiveShadow = true;
        backMesh.castShadow = true;
        backMesh.receiveShadow = true;

        const group = new THREE.Group();
        group.add(frontMesh);
        group.add(backMesh);

        // Clip plane used strictly while sheet is feeding out of / into the printer mouth
        // so ZERO paper ever pokes out the back or top of the printer chassis!
        const slotClipPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -SLOT_EXIT_Z);
        const clipOn = [slotClipPlane];
        const clipOff = [];

        function setSlotClipping(enabled, zCutoff = SLOT_EXIT_Z) {
            slotClipPlane.constant = -zCutoff;
            const planes = enabled ? clipOn : clipOff;
            if (frontMat.clippingPlanes !== planes) {
                frontMat.clippingPlanes = planes;
                backMat.clippingPlanes = planes;
            }
        }

        function deform({ droop = 0, bow = 0, fold = 0, flutter = 0, spineOffset = 0 } = {}) {
            // droop: gentle downward gravity drape at the leading edge (NEVER upward into the printer hood!)
            // bow: smooth air-resistance curve during mid-air flip
            // fold: 0 (flat) -> 1 (tight crisp folded A5 booklet)
            const fPos = frontGeo.attributes.position.array;
            const bPos = backGeo.attributes.position.array;
            const foldAngle = fold * (Math.PI - 0.035);
            const spineW = spineOffset < 0 ? 0.042 : 0.096;

            for (let i = 0; i < fPos.length; i += 3) {
                let x = basePos[i];
                let y = basePos[i + 1];
                let z = basePos[i + 2];

                // Gentle gravity droop along leading edge (when rotated -PI/2 around X, local -Z is world -Y downward!)
                if (droop !== 0) {
                    const ny = (y + PAPER_H * 0.5) / PAPER_H; // 0 = leading (+Z) edge, 1 = trailing (-Z) edge inside slot
                    const curve = Math.pow(1 - ny, 2.2);
                    z -= droop * curve * 0.14;
                }

                // Air-resistance bow along X during dramatic mid-air turn
                if (bow !== 0) {
                    const nx = x / (PAPER_W * 0.5);
                    z += bow * (1 - nx * nx) * 0.15;
                }

                // Subtle organic air flutter
                if (flutter !== 0) {
                    const nx = x / (PAPER_W * 0.5);
                    const ny = y / (PAPER_H * 0.5);
                    z += Math.sin(nx * 2.4 + ny * 1.4 + flutter * 5.0) * 0.014 * Math.abs(nx);
                }

                // Realistic curved spine booklet fold (left half folds OVER right half toward +Z)
                if (foldAngle > 0.001 && x < spineW * 0.5) {
                    const d = spineW * 0.5 - x;
                    if (d <= spineW) {
                        const frac = d / spineW;
                        const theta = frac * foldAngle;
                        const radius = spineW / Math.max(foldAngle, 0.001);
                        x = spineW * 0.5 - Math.sin(theta) * radius;
                        z += (1 - Math.cos(theta)) * radius;
                    } else {
                        const radius = spineW / Math.max(foldAngle, 0.001);
                        const arcX = spineW * 0.5 - Math.sin(foldAngle) * radius;
                        const arcZ = (1 - Math.cos(foldAngle)) * radius;
                        const rem = d - spineW;
                        x = arcX - Math.cos(foldAngle) * rem;
                        z += arcZ + Math.sin(foldAngle) * rem;
                    }
                }

                let nX = 0;
                let nZ = 1;
                if (foldAngle > 0.001 && basePos[i] < spineW * 0.5) {
                    const d = spineW * 0.5 - basePos[i];
                    const t = Math.min(1, d / spineW);
                    const th = t * foldAngle;
                    nX = Math.sin(th);
                    nZ = Math.cos(th);
                }

                fPos[i] = x + nX * SHEET_HALF_THICK;
                fPos[i + 1] = y;
                fPos[i + 2] = z + nZ * SHEET_HALF_THICK;

                bPos[i] = x - nX * SHEET_HALF_THICK;
                bPos[i + 1] = y;
                bPos[i + 2] = z - nZ * SHEET_HALF_THICK;
            }

            frontGeo.attributes.position.needsUpdate = true;
            backGeo.attributes.position.needsUpdate = true;
            frontGeo.computeVertexNormals();
            backGeo.computeVertexNormals();
        }

        deform({});

        return {
            group,
            frontMesh,
            backMesh,
            frontMat,
            backMat,
            deform,
            setSlotClipping,
            setMaps(fTex, bTex) {
                if (fTex && frontMat.map !== fTex) {
                    frontMat.map = fTex;
                    frontMat.needsUpdate = true;
                }
                if (bTex && backMat.map !== bTex) {
                    backMat.map = bTex;
                    backMat.needsUpdate = true;
                }
            }
        };
    }

    // === BUILD HYDRAULIC PRECISION BINDING PRESS HEAD (Act IV Overproduction!) ===
    function buildBinderHead() {
        const group = new THREE.Group();
        const darkMetal = new THREE.MeshStandardMaterial({ color: 0x181a22, roughness: 0.28, metalness: 0.72 });
        const chrome = new THREE.MeshStandardMaterial({ color: 0xe8ecf4, roughness: 0.14, metalness: 0.96 });
        const redGlow = new THREE.MeshBasicMaterial({ color: 0xff4938 });

        // Twin hydraulic pistons + anodized crossbar housing
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.56, 0.34), darkMetal);
        bar.position.set(0, 0, 0.28);
        bar.castShadow = true;
        group.add(bar);

        // Twin chrome hammering plungers aligned with the two staples (y = ±0.56)
        [-0.56, 0.56].forEach(y => {
            const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.20), chrome);
            sleeve.position.set(0, y, 0.08);
            group.add(sleeve);
            const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.03), redGlow);
            led.position.set(0.12, y, 0.26);
            group.add(led);
        });

        // Subtle red targeting laser strip along spine
        const targetStrip = new THREE.Mesh(
            new THREE.BoxGeometry(0.015, 1.46, 0.015),
            new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
        );
        targetStrip.position.set(0, 0, -0.02);
        group.add(targetStrip);

        group.visible = false;
        return group;
    }

    // === BUILD CHROME U-SHAPED STAPLES ===
    function buildStaples() {
        const group = new THREE.Group();
        const chromeMat = new THREE.MeshStandardMaterial({
            color: 0xf4f6fb, roughness: 0.12, metalness: 0.98
        });

        function makeStaple() {
            const s = new THREE.Group();
            const crown = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.24, 0.038), chromeMat);
            crown.position.z = 0.018;
            crown.castShadow = true;
            s.add(crown);

            const legGeo = new THREE.BoxGeometry(0.024, 0.024, 0.07);
            const legA = new THREE.Mesh(legGeo, chromeMat);
            legA.position.set(0, 0.106, -0.018);
            const legB = new THREE.Mesh(legGeo, chromeMat);
            legB.position.set(0, -0.106, -0.018);
            s.add(legA, legB);
            return s;
        }

        const top = makeStaple();
        top.position.set(0, 0.56, 0);
        const bot = makeStaple();
        bot.position.set(0, -0.56, 0);
        group.add(top, bot);

        return { group, top, bot };
    }

    // === BUILD IMPACT FX (GOLDEN SPARKS + SHOCKWAVE RING) ===
    function buildImpactFX() {
        const sparkCount = 64;
        const positions = new Float32Array(sparkCount * 3);
        const velocities = [];
        for (let i = 0; i < sparkCount; i++) {
            const ang = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.35;
            const spd = 1.0 + Math.random() * 2.8;
            velocities.push({
                vx: Math.cos(ang) * spd * 0.75,
                vy: 0.8 + Math.random() * 2.6,
                vz: Math.sin(ang) * spd
            });
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({
            map: createBokehTexture(),
            color: 0xffd796,
            size: 0.24,
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const sparks = new THREE.Points(geo, mat);

        const ringGeo = new THREE.RingGeometry(0.18, 0.25, 64);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0xff6255, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(0, 0.025, 1.35);

        const group = new THREE.Group();
        group.add(sparks, ring);

        function update(originX, originY, originZ, p) {
            if (p <= 0 || p >= 1) {
                mat.opacity = 0;
                ringMat.opacity = 0;
                return;
            }
            const t = p * 0.95;
            for (let i = 0; i < sparkCount; i++) {
                const v = velocities[i];
                positions[i * 3] = originX + v.vx * t;
                positions[i * 3 + 1] = Math.max(0.025, originY + v.vy * t - 4.8 * t * t);
                positions[i * 3 + 2] = originZ + v.vz * t;
            }
            geo.attributes.position.needsUpdate = true;
            mat.opacity = (1 - p) * 0.95;

            const scale = 1 + easeOutCubic(p) * 10.5;
            ring.position.set(originX, 0.025, originZ);
            ring.scale.set(scale, 1, scale);
            ringMat.opacity = (1 - p) * 0.58;
        }

        return { group, update };
    }

    // === BUILD NON-CLIPPING SPLIT FLIP AXIS & DUAL ORBITAL RIBBONS ===
    function buildFlipGuide() {
        const group = new THREE.Group();

        const axisMat = new THREE.MeshBasicMaterial({
            color: 0xff4f40, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
        });
        // Split top & bottom axis pins — NEVER pierce through the middle of the paper sheet!
        const topPin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.55, 16), axisMat);
        topPin.position.set(0, 1.48, 0);
        const botPin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.55, 16), axisMat);
        botPin.position.set(0, -1.48, 0);
        group.add(topPin, botPin);

        // Dual sleek orbiting ribbons completely OUTSIDE the paper's 1.485 sweep radius (r = 1.76)!
        const arcMat = new THREE.MeshBasicMaterial({
            color: 0xff6e60, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
        });
        const arcGeo1 = new THREE.TorusGeometry(1.76, 0.014, 12, 64, Math.PI * 0.72);
        arcGeo1.rotateX(Math.PI / 2);
        const arc1 = new THREE.Mesh(arcGeo1, arcMat);
        const arc2 = new THREE.Mesh(arcGeo1, arcMat);
        arc2.rotation.y = Math.PI;

        const orbitGroup = new THREE.Group();
        orbitGroup.add(arc1, arc2);
        group.add(orbitGroup);

        const label = createLabelSprite('⇄ SHORT-EDGE AXIS', '#FF5E4F');
        label.sprite.position.set(0, 1.92, 0);
        group.add(label.sprite);

        function setOpacity(o, spin = 0) {
            axisMat.opacity = o * 0.88;
            arcMat.opacity = o * 0.76;
            label.mat.opacity = o;
            orbitGroup.rotation.y = spin;
            group.visible = o > 0.01;
        }

        setOpacity(0, 0);
        return { group, setOpacity };
    }

    // === CINEMA CONTROLLER ===
    let modalEl = null;
    let renderer = null;
    let scene = null;
    let camera = null;
    let rafId = null;
    let isOpenFlag = false;
    let isPlaying = true;
    let currentMode = 'duplex';
    let timelineTime = 0;
    let lastNow = 0;
    let activeActId = '';
    let dragYaw = 0;
    let dragPitch = 0;
    let targetDragYaw = 0;
    let targetDragPitch = 0;
    let isDragging = false;
    let isScrubbing = false;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let onCloseCallback = null;

    // Smooth Steadicam damped state so camera NEVER jerks across any boundary
    const smoothCamPos = new THREE.Vector3(-3.8, 2.2, 8.6);
    const smoothLookVec = new THREE.Vector3(0, 0.78, -1.35);
    let smoothFov = 36;
    let camNeedsSnap = true;

    let world = null;
    const audio = createAudioEngine();
    let dom = {};

    function cacheDom() {
        modalEl = document.getElementById('cinema-modal');
        dom = {
            canvasHost: document.getElementById('cinema-canvas-host'),
            titleCard: document.getElementById('cinema-title-card'),
            titleKicker: document.getElementById('cinema-title-kicker'),
            titleMain: document.getElementById('cinema-title-main'),
            titleSub: document.getElementById('cinema-title-sub'),
            actLabel: document.getElementById('cinema-act-label'),
            captionTitle: document.getElementById('cinema-caption-title'),
            captionDesc: document.getElementById('cinema-caption-desc'),
            captionBox: document.getElementById('cinema-caption-box'),
            flare: document.getElementById('cinema-flare'),
            flash: document.getElementById('cinema-flash'),
            fade: document.getElementById('cinema-fade'),
            playBtn: document.getElementById('cinema-play-btn'),
            replayBtn: document.getElementById('cinema-replay-btn'),
            muteBtn: document.getElementById('cinema-mute-btn'),
            closeBtn: document.getElementById('cinema-close-btn'),
            scrub: document.getElementById('cinema-scrub'),
            timeReadout: document.getElementById('cinema-time'),
            modeBtns: Array.from(document.querySelectorAll('.cinema-mode-btn')),
            actTicks: document.getElementById('cinema-act-ticks')
        };
    }

    function initScene(puzzles) {
        if (renderer) disposeScene();

        const host = dom.canvasHost;
        const w = Math.max(320, host.clientWidth || window.innerWidth);
        const h = Math.max(200, host.clientHeight || window.innerHeight);

        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.2;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.localClippingEnabled = true; // Enables clean slot clipping with ZERO paper poke-through!
        host.innerHTML = '';
        host.appendChild(renderer.domElement);

        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a0b0f);
        scene.fog = new THREE.FogExp2(0x0a0b0f, 0.048);
        scene.environment = buildStudioEnvMap(renderer);

        camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 60);
        camera.position.set(-3.8, 2.2, 8.6);
        camNeedsSnap = true;

        // 4-point dynamic studio lighting rig
        const hemi = new THREE.HemisphereLight(0xdce6ff, 0x1e1816, 0.62);
        scene.add(hemi);

        const keyLight = new THREE.SpotLight(0xffe9cc, 130);
        keyLight.position.set(-5.8, 8.8, 5.4);
        keyLight.angle = Math.PI / 5.0;
        keyLight.penumbra = 0.68;
        keyLight.decay = 1.45;
        keyLight.distance = 30;
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(2048, 2048);
        keyLight.shadow.bias = -0.0004;
        keyLight.shadow.normalBias = 0.02;
        scene.add(keyLight);

        const rimLight = new THREE.SpotLight(0x88b4ff, 105);
        rimLight.position.set(6.4, 5.6, -5.2);
        rimLight.angle = Math.PI / 4.4;
        rimLight.penumbra = 0.72;
        rimLight.decay = 1.45;
        rimLight.distance = 28;
        scene.add(rimLight);

        // Moving subtle overhead specular accent light that glides across the chassis & paper
        const sweepLight = new THREE.PointLight(0xfff1dc, 18, 12, 1.5);
        sweepLight.position.set(0, 3.6, 1.0);
        scene.add(sweepLight);

        const accentFill = new THREE.PointLight(0xe0483a, 1.6, 11);
        accentFill.position.set(-3.2, 1.5, 3.2);
        scene.add(accentFill);

        const successLight = new THREE.SpotLight(0x28c784, 0.0);
        successLight.position.set(2.4, 3.8, -3.5);
        successLight.angle = Math.PI / 3.0;
        successLight.penumbra = 0.85;
        successLight.decay = 1.3;
        scene.add(successLight);

        // Studio desk
        const deskTex = makeDeskTextures();
        const desk = new THREE.Mesh(
            new THREE.PlaneGeometry(44, 44),
            new THREE.MeshStandardMaterial({
                map: deskTex.colorTex,
                roughnessMap: deskTex.roughTex,
                roughness: 0.74,
                metalness: 0.16
            })
        );
        desk.rotation.x = -Math.PI / 2;
        desk.position.y = DESK_Y;
        desk.receiveShadow = true;
        scene.add(desk);

        // Volumetric god-rays
        const keyRay = createVolumetricCone(0.8, 5.0, 13.0, 0xffe6c4, 0.06);
        keyRay.position.set(-3.0, 4.5, 1.8);
        keyRay.rotation.set(-0.34, 0, -0.52);
        scene.add(keyRay);

        const rimRay = createVolumetricCone(0.6, 3.9, 12.0, 0x7aa8ff, 0.045);
        rimRay.position.set(3.2, 3.7, -2.6);
        rimRay.rotation.set(0.4, 0, 0.62);
        scene.add(rimRay);

        // Atmospheric drifting dust motes
        const dustCount = 210;
        const dustArr = new Float32Array(dustCount * 3);
        const dustBase = new Float32Array(dustCount * 3);
        for (let i = 0; i < dustCount; i++) {
            const x = (Math.random() - 0.5) * 15;
            const y = 0.25 + Math.random() * 6.0;
            const z = (Math.random() - 0.5) * 11;
            dustArr[i * 3] = dustBase[i * 3] = x;
            dustArr[i * 3 + 1] = dustBase[i * 3 + 1] = y;
            dustArr[i * 3 + 2] = dustBase[i * 3 + 2] = z;
        }
        const dustGeo = new THREE.BufferGeometry();
        dustGeo.setAttribute('position', new THREE.BufferAttribute(dustArr, 3));
        const dustMat = new THREE.PointsMaterial({
            map: createBokehTexture(),
            size: 0.08,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        const dust = new THREE.Points(dustGeo, dustMat);
        scene.add(dust);

        // Pick real user puzzles or authentic fallback
        const pA = (puzzles && puzzles[0]) ? puzzles[0] : SAMPLE_PUZZLES[0];
        const pB = (puzzles && puzzles[1]) ? puzzles[1] : SAMPLE_PUZZLES[1];

        const grainTex = new THREE.CanvasTexture(makePaperGrainCanvas(256));
        grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
        grainTex.repeat.set(3, 2);

        const texFront = createSheetTexture(
            {
                pageNum: 4, tag: 'BACK COVER', title: 'Solutions',
                subtitle: 'Easy · Page 4 of 4', isSolution: true,
                gridLabels: ['Solution #1', 'Solution #2', 'Solution #3', 'Solution #4'],
                puzzleA: pA, puzzleB: pB
            },
            {
                pageNum: 1, tag: 'FRONT COVER', isCover: true,
                puzzleA: pA, puzzleB: pB
            },
            true
        );

        const texBackPrinted = createSheetTexture(
            {
                pageNum: 2, tag: 'INSIDE LEFT', title: 'Puzzles',
                subtitle: 'Easy · Page 2 of 4', isSolution: false,
                gridLabels: ['Puzzle #1', 'Puzzle #2', 'Puzzle #3', 'Puzzle #4'],
                puzzleA: pA, puzzleB: pB
            },
            {
                pageNum: 3, tag: 'INSIDE RIGHT', title: 'Puzzles',
                subtitle: 'Easy · Page 3 of 4', isSolution: false,
                gridLabels: ['Puzzle #5', 'Puzzle #6', 'Puzzle #7', 'Puzzle #8'],
                puzzleA: pB, puzzleB: pA
            },
            true
        );

        const texBlank = createSheetTexture({ blank: true }, { blank: true }, true);

        const lcd = createLCDTexture();
        const printer = buildPrinter(lcd);
        scene.add(printer.group);

        // Hero deformable sheet + 2 nested inner folio sheets (so booklet & stack have genuine multi-page depth!)
        const sheet = buildDeformableSheet(texFront, texBackPrinted, grainTex);
        scene.add(sheet.group);

        const innerSheet = buildDeformableSheet(texBackPrinted, texBackPrinted, grainTex);
        innerSheet.group.visible = false;
        scene.add(innerSheet.group);

        // Floating 3D Print Dialog HUD card
        const hudCard = createHUDCardTexture();
        const hudMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(2.85, 1.56),
            new THREE.MeshBasicMaterial({ map: hudCard.tex, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
        );
        hudMesh.position.set(2.35, 1.95, 0.35);
        hudMesh.rotation.y = -0.30;
        scene.add(hudMesh);

        // Subtle glowing crease laser guide placed cleanly ON the front surface (never clips!)
        const creaseMat = new THREE.MeshBasicMaterial({
            color: 0xff4938, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
        });
        const creaseLine = new THREE.Mesh(new THREE.BoxGeometry(0.018, PAPER_H + 0.06, 0.006), creaseMat);
        scene.add(creaseLine);

        const flipGuide = buildFlipGuide();
        scene.add(flipGuide.group);

        const binderHead = buildBinderHead();
        scene.add(binderHead);

        const staples = buildStaples();
        staples.group.visible = false;
        scene.add(staples.group);

        const impactFX = buildImpactFX();
        scene.add(impactFX.group);

        world = {
            keyLight, rimLight, sweepLight, accentFill, successLight,
            keyRay, rimRay, dust, dustArr, dustBase,
            lcd, printer, sheet, innerSheet,
            texFront, texBackPrinted, texBlank,
            hudCard, hudMesh, creaseLine, creaseMat,
            flipGuide, binderHead, staples, impactFX
        };

        renderActTicks();
    }

    function disposeScene() {
        if (renderer) {
            renderer.dispose();
            renderer = null;
        }
        if (scene) {
            scene.traverse((obj) => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) {
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    mats.forEach(m => {
                        if (m.map) m.map.dispose();
                        if (m.roughnessMap) m.roughnessMap.dispose();
                        if (m.bumpMap) m.bumpMap.dispose();
                        m.dispose();
                    });
                }
            });
            scene = null;
        }
        world = null;
    }

    function renderActTicks() {
        const tl = TIMELINES[currentMode];
        dom.actTicks.innerHTML = '';
        tl.acts.forEach((act) => {
            if (act.id === 'intro') return;
            const pct = (act.start / tl.duration) * 100;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cinema-act-tick';
            btn.style.left = `${pct}%`;
            btn.title = act.label;
            btn.addEventListener('click', () => {
                timelineTime = act.start + 0.05;
                camNeedsSnap = true;
                audio.resetCues();
                audio.setCuesEnabled(false);
                updateFrame(timelineTime, 0.016);
                audio.setCuesEnabled(isPlaying && !isScrubbing);
            });
            dom.actTicks.appendChild(btn);
        });
    }

    // === SHARED FOLD & HYDRAULIC BINDING SEQUENCE (Zero Clipping, Multi-Sheet Thickness!) ===
    function applyFoldAct(tLocal, dur, camTarget, lookVec) {
        const s = world.sheet;
        const inner = world.innerSheet;
        const st = world.staples;
        const bh = world.binderHead;
        const fx = world.impactFX;

        // Inside spread (2 | 3) faces viewer (+Z) while outside cover (4 | 1) is on back (-Z).
        // Folding left half (x < 0, Page 2) over right half (Page 3) cleanly swings Page 1 Cover
        // upright & unmirrored onto the viewer-facing side!
        s.setMaps(world.texBackPrinted, world.texFront);
        s.setSlotClipping(false);
        s.group.visible = true;

        const settleT = smootherstep(rangeT(tLocal, 0.0, 0.95));
        const foldP = smootherstep(rangeT(tLocal, 1.05, 3.25));
        const heroTilt = smootherstep(rangeT(tLocal, 2.8, 4.4));

        if (tLocal >= 1.1) audio.cue('fold-sound', () => audio.playPaperFold(1.7));

        // Starts seamlessly from exact end pose of previous Act (y = 1.56, z = 1.95, rotX = -0.34)
        // and eases down smoothly into the clear stage well in front of the printer & tray!
        const shiftX = lerp(0.0, -0.68, foldP);
        const hoverY = lerp(1.56, 1.20, settleT)
            + Math.sin(foldP * Math.PI) * 0.10
            + (tLocal > 4.6 ? Math.sin((tLocal - 4.6) * 1.1) * 0.028 : 0);
        const posZ = lerp(1.95, 1.58, settleT) - foldP * 0.12;

        const rotX = lerp(-0.34, -0.10, lerp(settleT * 0.65, 1.0, heroTilt));
        const rotY = lerp(0.0, -0.26, heroTilt);
        const rotZ = lerp(0.0, 0.02, heroTilt);

        s.group.position.set(shiftX, hoverY, posZ);
        s.group.rotation.set(rotX, rotY, rotZ);
        s.deform({ fold: foldP, flutter: foldP < 0.98 ? 0 : (tLocal - 3.25) * 0.12 });

        // Nested inner folio sheet sits STRICTLY inside outer sheet (z = 0.016..0.043 vs outer 0.000..0.061)!
        inner.setMaps(world.texBackPrinted, world.texBackPrinted);
        inner.setSlotClipping(false);
        inner.group.visible = foldP > 0.15;
        if (inner.group.visible) {
            const inset = new THREE.Vector3(0.028, 0, 0.016).applyEuler(s.group.rotation);
            inner.group.position.copy(s.group.position).add(inset);
            inner.group.rotation.copy(s.group.rotation);
            inner.group.scale.set(0.982, 0.990, 1);
            inner.deform({ fold: foldP, spineOffset: -1 });
        }

        // Flush red laser crease guide right on the paper front face — fades cleanly BEFORE leaf closes over it!
        const creaseO = smoothstep(rangeT(tLocal, 0.15, 0.65)) * (1 - smoothstep(rangeT(tLocal, 1.35, 1.95)));
        world.creaseMat.opacity = creaseO * 0.85;
        world.creaseLine.visible = creaseO > 0.01;
        if (world.creaseLine.visible) {
            const cOff = new THREE.Vector3(0, 0, 0.014).applyEuler(s.group.rotation);
            world.creaseLine.position.copy(s.group.position).add(cOff);
            world.creaseLine.rotation.copy(s.group.rotation);
        }

        // Overproduced Hydraulic Binding Head descends from above, stamps twin chrome staples at tLocal = 4.25s, then retracts!
        const pressEnter = 3.25;
        const pressImpact = 4.25;
        const pressHoldEnd = 4.42;
        const pressExitEnd = 5.35;

        if (tLocal >= pressEnter && tLocal <= pressExitEnd) {
            bh.visible = true;
            let pressDist = 0;
            if (tLocal < pressImpact) {
                // Smooth poised approach then decisive hydraulic punch
                const p = rangeT(tLocal, pressEnter, pressImpact);
                pressDist = p < 0.72
                    ? lerp(3.4, 0.52, easeOutCubic(p / 0.72))
                    : lerp(0.52, 0.0, easeInCubic((p - 0.72) / 0.28));
            } else if (tLocal <= pressHoldEnd) {
                pressDist = 0.0;
            } else {
                pressDist = easeInOutCubic(rangeT(tLocal, pressHoldEnd, pressExitEnd)) * 3.8;
            }

            bh.position.copy(s.group.position);
            bh.rotation.copy(s.group.rotation);
            const hOff = new THREE.Vector3(0.095, 0, 0.10 + pressDist).applyEuler(s.group.rotation);
            bh.position.add(hOff);
        } else {
            bh.visible = false;
        }

        // Twin chrome staples appear locked flush onto spine the instant the press hits!
        if (tLocal >= pressImpact - 0.04) {
            st.group.visible = true;
            const recoil = tLocal >= pressImpact
                ? Math.exp(-(tLocal - pressImpact) * 14) * Math.sin((tLocal - pressImpact) * 42) * 0.018
                : 0;
            st.group.position.copy(s.group.position);
            st.group.rotation.copy(s.group.rotation);
            st.group.scale.setScalar(0.86);
            const spineOffset = new THREE.Vector3(0.095, 0, 0.068 - recoil).applyEuler(s.group.rotation);
            st.group.position.add(spineOffset);

            if (tLocal >= pressImpact) {
                audio.cue('staple', () => audio.playStapleImpact());
            }
        } else {
            st.group.visible = false;
        }

        // Golden sparks, shockwave ring, micro-shake & anamorphic lens flare on impact!
        if (tLocal >= pressImpact && tLocal < pressImpact + 1.55) {
            const fp = (tLocal - pressImpact) / 1.55;
            const fxWorld = new THREE.Vector3(0.095, 0, 0.085).applyEuler(s.group.rotation).add(s.group.position);
            fx.update(fxWorld.x, fxWorld.y, fxWorld.z, fp);
            const shake = Math.exp(-(tLocal - pressImpact) * 14) * 0.11;
            camTarget.x += Math.sin(tLocal * 95) * shake;
            camTarget.y += Math.cos(tLocal * 110) * shake * 0.7;
            dom.flash.style.opacity = String(Math.max(0, (1 - (tLocal - pressImpact) * 6.5) * 0.38));
            dom.flare.style.opacity = String(Math.max(0, (1 - (tLocal - pressImpact) * 2.0) * 0.85));
        } else {
            fx.update(0, 0, 0, 0);
            dom.flash.style.opacity = '0';
        }

        // Triumphant emerald rim halo swells behind the finished booklet!
        const winT = smootherstep(rangeT(tLocal, pressImpact, pressImpact + 1.6));
        world.successLight.intensity = winT * 85;
        world.lcd.update(
            winT > 0.3 ? 'BOOKLET COMPLETE ✓' : 'BINDING A5 SPINE',
            winT > 0.3 ? 'PAGE 1 FRONT · READY' : 'ALIGNING CENTER CREASE',
            winT > 0.3 ? '#3AE08F' : '#FF7A6D',
            clamp(rangeT(tLocal, 0, pressImpact))
        );
        if (winT > 0.22) {
            audio.cue('chord', () => audio.playCompletionChord());
        }

        // Hero camera choreography — matches previous Act end (-0.85, 2.75, 7.85) smoothly!
        const orbit = smootherstep(rangeT(tLocal, 0, dur));
        const zoomIn = smootherstep(rangeT(tLocal, 3.0, dur));
        camTarget.set(
            lerp(-0.85, 1.45, orbit) + (winT > 0.1 ? Math.sin(tLocal * 0.5) * 0.22 : 0),
            lerp(2.75, 2.15, smootherstep(rangeT(tLocal, 0, 4.5))),
            lerp(7.85, 6.75, zoomIn)
        );
        lookVec.set(
            lerp(0.0, 0.04, orbit),
            lerp(1.42, 1.08, smootherstep(rangeT(tLocal, 0, 4.0))),
            lerp(1.75, 1.42, smootherstep(rangeT(tLocal, 0, 4.0)))
        );
        return lerp(34, 31.0, zoomIn); // subtle prestige telephoto rack-zoom with full top/bottom margins!
    }

    // === MAIN TIMELINE EVALUATOR ===
    function updateFrame(t, dt) {
        if (!world || !renderer || !scene || !camera) return;

        const tl = TIMELINES[currentMode];
        const duration = tl.duration;
        const clampedT = clamp(t, 0, duration);

        dom.scrub.value = String((clampedT / duration) * 100);
        dom.timeReadout.textContent = `${clampedT.toFixed(1)}s / ${duration.toFixed(1)}s`;

        let act = tl.acts[tl.acts.length - 1];
        for (const a of tl.acts) {
            if (clampedT >= a.start && clampedT <= a.end) {
                act = a;
                break;
            }
        }

        if (act.id !== activeActId) {
            activeActId = act.id;
            dom.actLabel.textContent = act.label;
            if (act.id === 'intro') {
                dom.captionBox.classList.remove('is-visible');
            } else {
                dom.captionTitle.textContent = act.title;
                dom.captionDesc.textContent = act.caption;
                dom.captionBox.classList.add('is-visible');
            }
        }

        // Atmospheric motion: dust motes + breathing specular studio sweep light
        const dArr = world.dustArr;
        const dBase = world.dustBase;
        for (let i = 0; i < dArr.length; i += 3) {
            const ph = i * 0.13;
            dArr[i] = dBase[i] + Math.sin(clampedT * 0.24 + ph) * 0.20;
            dArr[i + 1] = dBase[i + 1] + Math.cos(clampedT * 0.18 + ph) * 0.14;
        }
        world.dust.geometry.attributes.position.needsUpdate = true;
        world.keyRay.material.uniforms.uTime.value = clampedT;
        world.rimRay.material.uniforms.uTime.value = clampedT;
        world.sweepLight.position.x = Math.sin(clampedT * 0.45) * 3.8;
        world.sweepLight.position.z = 0.6 + Math.cos(clampedT * 0.35) * 1.4;

        // Default reset of ephemeral props
        world.hudMesh.material.opacity = 0;
        world.flipGuide.setOpacity(0, 0);
        world.creaseMat.opacity = 0;
        world.creaseLine.visible = false;
        world.binderHead.visible = false;
        world.staples.group.visible = false;
        world.impactFX.update(0, 0, 0, 0);
        world.printer.laserMat.opacity = 0;
        world.printer.scanDotMat.opacity = 0;
        world.printer.laserPoint.intensity = 0;
        world.printer.inputTray.position.z = 0;
        world.printer.group.position.x = 0;
        world.printer.group.position.y = 0;
        world.successLight.intensity = 0;
        world.innerSheet.group.visible = false;
        world.sheet.setSlotClipping(false);
        world.innerSheet.setSlotClipping(false);
        dom.flash.style.opacity = '0';
        dom.flare.style.opacity = '0';

        // Default camera targets
        const camPos = new THREE.Vector3(-2.1, 2.2, 6.8);
        const lookVec = new THREE.Vector3(0, 0.8, -0.5);
        let targetFov = 34;

        const s = world.sheet;
        const inner = world.innerSheet;
        const p = world.printer;

        // === PROLOGUE (Shared Studio Sting) ===
        if (act.id === 'intro') {
            audio.cue('sting', () => audio.playStudioSting());
            const introP = rangeT(clampedT, 0, act.end);
            const show = smootherstep(rangeT(introP, 0.08, 0.28)) * (1 - smootherstep(rangeT(introP, 0.72, 0.96)));
            dom.titleCard.style.opacity = String(show);
            dom.titleCard.style.transform = `translate(-50%, -50%) scale(${lerp(0.96, 1.03, introP)})`;
            dom.titleKicker.textContent = 'SUDOKUGEN PICTURES PRESENTS';
            dom.titleMain.textContent = currentMode === 'duplex' ? 'THE A5 BOOKLET' : 'MANUAL DUPLEX';
            dom.titleSub.textContent = currentMode === 'duplex'
                ? 'A SHORT-EDGE TRILOGY'
                : 'ONE TRAY · TWO PASSES · NO MERCY';
            dom.flare.style.opacity = String(show * 0.55);
            dom.fade.style.opacity = String(1 - smootherstep(rangeT(clampedT, 0, 0.85)));

            s.group.visible = false;
            p.ledMat.color.setHex(0x3ae08f);
            p.ledLight.color.setHex(0x3ae08f);
            p.ledLight.intensity = 0.7 + Math.sin(clampedT * 4) * 0.35;
            world.lcd.update('SUDOKUGEN MK-V', 'INITIALIZING…', '#3AE08F', introP);

            const ep = smootherstep(introP);
            camPos.set(lerp(-3.8, -2.1, ep), lerp(2.3, 2.15, ep), lerp(8.8, 6.5, ep));
            lookVec.set(lerp(0, 0.1, ep), lerp(0.75, 1.05, ep), lerp(-1.45, -0.85, ep));
            targetFov = lerp(38, 34, ep);
        } else {
            dom.titleCard.style.opacity = '0';
            // Smooth end-of-loop fade-to-black during final 0.55s so looping is buttery!
            const endFade = smoothstep(rangeT(clampedT, duration - 0.55, duration));
            dom.fade.style.opacity = String(endFade);
        }

        // === DUPLEX CHOREOGRAPHY (Unbroken Steadicam Flow!) ===
        if (currentMode === 'duplex') {
            if (act.id === 'config') {
                const tL = clampedT - act.start;
                const actP = smootherstep(rangeT(tL, 0, act.end - act.start));
                s.group.visible = false;

                const hudIn = smootherstep(rangeT(tL, 0.25, 0.95));
                const hudOut = 1 - smootherstep(rangeT(tL, 3.85, 4.5));
                world.hudMesh.material.opacity = hudIn * hudOut;
                world.hudMesh.position.set(2.32, 1.90 + Math.sin(tL * 1.5) * 0.035, 0.38);

                let stepIdx = -1;
                if (tL >= 0.85) { stepIdx = 0; audio.cue('d-tick0', () => audio.playUiLock(0)); }
                if (tL >= 1.75) { stepIdx = 1; audio.cue('d-tick1', () => audio.playUiLock(1)); }
                if (tL >= 2.65) { stepIdx = 2; audio.cue('d-tick2', () => audio.playUiLock(2)); }
                world.hudCard.update(stepIdx, 0.5 + 0.5 * Math.sin(tL * 5.5));

                p.ledMat.color.setHex(stepIdx >= 2 ? 0xff5a4a : 0x3ae08f);
                p.ledLight.color.setHex(stepIdx >= 2 ? 0xff5a4a : 0x3ae08f);
                world.lcd.update('DUPLEX: SHORT EDGE', 'LANDSCAPE · 100%', '#FF7A6D', rangeT(tL, 0, 4.5));

                // Starts EXACTLY where intro ended (-2.1, 2.15, 6.5) -> sweeps around to Print start (-2.25, 2.45, 5.2)!
                const swing = Math.sin(actP * Math.PI);
                camPos.set(
                    lerp(-2.1, -2.25, actP) + swing * 2.1,
                    lerp(2.15, 2.45, actP) + swing * 0.22,
                    lerp(6.5, 5.2, actP) + swing * 0.45
                );
                lookVec.set(
                    lerp(0.1, 0.0, actP) + swing * 0.55,
                    lerp(1.05, 0.65, actP) + swing * 0.32,
                    lerp(-0.85, 0.1, actP)
                );
                targetFov = lerp(34, 32, actP);
            } else if (act.id === 'print') {
                const tL = clampedT - act.start;
                audio.cue('d-feed', () => audio.playPrinterFeed(2.3));
                const eject = smootherstep(rangeT(tL, 0.25, 2.85));
                const liftOff = smootherstep(rangeT(tL, 3.15, 5.35));

                s.setMaps(world.texFront, world.texBackPrinted);
                s.group.visible = true;
                // True local clipping plane right at the slot exit so ZERO paper pokes behind or above printer!
                s.setSlotClipping(liftOff < 0.02, SLOT_EXIT_Z);

                // Emerges flat & clean from slot mouth (y = 0.45) well above trayLip (0.33), then floats smoothly up to clear Flip pose (y = 1.56, z = 1.95)!
                const zPos = lerp(-1.57, 0.72, eject) + lerp(0, 1.23, liftOff);
                const yPos = lerp(0.45, 0.44, eject) + lerp(0, 1.12, liftOff);
                s.group.position.set(0, yPos, zPos);
                s.group.rotation.set(lerp(-Math.PI / 2, -0.34, liftOff), 0, 0);
                s.deform({ droop: lerp(0.85, 0.12, eject) * (1 - liftOff), bow: Math.sin(liftOff * Math.PI) * 0.14 });

                const printing = tL > 0.2 && tL < 2.9;
                if (printing) {
                    p.rollers.forEach(r => { r.rotation.x += dt * 11; });
                    p.laserMat.opacity = 0.72 + Math.sin(tL * 24) * 0.18;
                    p.scanDotMat.opacity = 0.95;
                    p.scanHead.position.x = Math.sin(tL * 14) * 1.35;
                    p.laserPoint.position.x = p.scanHead.position.x * 0.7;
                    p.laserPoint.intensity = 2.8 + Math.sin(tL * 24) * 0.6;
                    p.group.position.x = Math.sin(tL * 55) * 0.004;
                }
                p.ledMat.color.setHex(0xff5a4a);
                p.ledLight.color.setHex(0xff5a4a);
                world.lcd.update('PRINTING FRONT', 'PAGES 4 | 1 · 1200 DPI', '#FF7A6D', eject);

                // Smoothly glides from (-2.25, 2.45, 5.2) -> Flip start (0.95, 2.75, 7.85)!
                const actP = smootherstep(rangeT(tL, 0, act.end - act.start));
                camPos.set(lerp(-2.25, 0.95, actP), lerp(2.45, 2.75, actP), lerp(5.2, 7.85, actP));
                lookVec.set(0, lerp(0.65, 1.42, actP), lerp(0.1, 1.75, actP));
                targetFov = lerp(32, 34, actP);
            } else if (act.id === 'flip') {
                const tL = clampedT - act.start;
                const flipP = smootherstep(rangeT(tL, 0.75, 3.75));
                if (tL >= 0.8) audio.cue('d-turn', () => audio.playPaperTurn(1.9));

                // Starts EXACTLY where Print ended: (0, 1.56, 1.95), rotX = -0.34 — ZERO CLIPPING & FULL FRAME MARGIN!
                s.setMaps(world.texFront, world.texBackPrinted);
                s.group.visible = true;
                s.group.position.set(0, 1.56 + Math.sin(flipP * Math.PI) * 0.18, 1.95);
                s.group.rotation.set(-0.34, flipP * Math.PI, Math.sin(flipP * Math.PI) * 0.04);
                s.deform({ bow: Math.sin(flipP * Math.PI) * 0.85, flutter: tL * 0.3 });

                const axisO = smootherstep(rangeT(tL, 0.15, 0.75)) * (1 - smootherstep(rangeT(tL, 4.35, 5.1)));
                world.flipGuide.setOpacity(axisO, flipP * Math.PI * 1.15);
                world.flipGuide.group.position.set(0, 1.56, 1.95);

                p.ledMat.color.setHex(0x3ae08f);
                p.ledLight.color.setHex(0x3ae08f);
                world.lcd.update(flipP < 0.5 ? 'AUTO-FLIPPING' : 'PRINTING REVERSE', 'PAGES 2 | 3 · UPRIGHT', '#3AE08F', flipP);

                // Glides smoothly from (0.95, 2.75, 7.85) -> (-0.85, 2.75, 7.85) — exact start of Fold Act!
                const actP = smootherstep(rangeT(tL, 0, act.end - act.start));
                camPos.set(lerp(0.95, -0.85, actP), 2.75, 7.85);
                lookVec.set(0, 1.42, 1.75);
                targetFov = 34;
            } else if (act.id === 'fold') {
                targetFov = applyFoldAct(clampedT - act.start, act.end - act.start, camPos, lookVec);
            }
        }

        // === MANUAL CHOREOGRAPHY (Zero Clipping, Smooth Tray Reload!) ===
        if (currentMode === 'manual') {
            if (act.id === 'pass1') {
                const tL = clampedT - act.start;
                audio.cue('m-feed1', () => audio.playPrinterFeed(2.3));
                const eject = smootherstep(rangeT(tL, 0.3, 2.9));
                const lift = smootherstep(rangeT(tL, 3.25, 5.55));

                s.setMaps(world.texFront, world.texBlank);
                s.setSlotClipping(lift < 0.02, SLOT_EXIT_Z);
                s.group.visible = true;
                s.group.position.set(0, lerp(0.45, 0.44, eject) + lift * 1.16, lerp(-1.57, 0.72, eject) + lift * 1.23);
                s.group.rotation.set(lerp(-Math.PI / 2, -0.34, lift), 0, 0);
                s.deform({ droop: lerp(0.85, 0.10, eject) * (1 - lift), bow: Math.sin(lift * Math.PI) * 0.12 });

                // Clean second sheet slightly below top sheet (well above trayLip y=0.33, zero clipping!)
                inner.setMaps(world.texFront, world.texBlank);
                inner.setSlotClipping(lift < 0.02, SLOT_EXIT_Z);
                inner.group.visible = eject > 0.38;
                if (inner.group.visible) {
                    const stackOff = new THREE.Vector3(0.035, -0.028, 0.025);
                    inner.group.position.copy(s.group.position).add(stackOff);
                    inner.group.rotation.copy(s.group.rotation);
                    inner.deform({});
                }

                if (tL > 0.25 && tL < 2.95) {
                    p.rollers.forEach(r => { r.rotation.x += dt * 11; });
                    p.laserMat.opacity = 0.74 + Math.sin(tL * 24) * 0.18;
                    p.scanDotMat.opacity = 0.95;
                    p.scanHead.position.x = Math.sin(tL * 14) * 1.35;
                    p.laserPoint.position.x = p.scanHead.position.x * 0.7;
                    p.laserPoint.intensity = 2.8;
                    p.group.position.x = Math.sin(tL * 55) * 0.004;
                }
                p.ledMat.color.setHex(0xffa93a);
                p.ledLight.color.setHex(0xffa93a);
                world.lcd.update('PASS 1 · ODD PAGES', 'FRONTS: 4 | 1', '#FFB84D', eject);

                const actP = smootherstep(rangeT(tL, 0, act.end - act.start));
                camPos.set(lerp(-2.1, 1.25, actP), lerp(2.15, 2.75, actP), lerp(6.5, 7.85, actP));
                lookVec.set(0, lerp(1.05, 1.42, actP), lerp(-0.85, 1.75, actP));
                targetFov = 34;
            } else if (act.id === 'reload') {
                const tL = clampedT - act.start;
                const flipP = smootherstep(rangeT(tL, 0.55, 2.95));
                const trayExtend = smootherstep(rangeT(tL, 2.3, 3.6));
                const flatten = smootherstep(rangeT(tL, 2.95, 4.35));
                const dropToTray = smootherstep(rangeT(tL, 4.25, 5.25));
                const trayRetract = smootherstep(rangeT(tL, 5.35, 6.95));

                if (tL >= 0.65) audio.cue('m-turn', () => audio.playPaperTurn(1.8));

                const trayTravel = 1.95;
                const trayZ = lerp(0, trayTravel, trayExtend) * (1 - trayRetract);
                p.inputTray.position.z = trayZ;

                s.setMaps(world.texFront, world.texBlank);
                s.group.visible = true;
                s.setSlotClipping(dropToTray > 0.25, -0.58);

                // Tray paper bed sits at z = -0.78 + trayTravel = +1.17 (front wall at +2.37),
                // so a 2.10-deep A4 sheet spans +0.12..+2.22 — 100% enclosed inside the tray walls & side rails!
                const sheetY = lerp(1.60, 0.74, flatten) + Math.sin(flipP * Math.PI) * 0.16 - dropToTray * 0.515;
                const sheetZ = lerp(1.95, -0.78 + trayTravel, flatten) - trayRetract * trayTravel;
                s.group.position.set(0, sheetY, sheetZ);
                s.group.rotation.set(
                    lerp(-0.34, -Math.PI / 2, flatten),
                    flipP * Math.PI,
                    Math.sin(flipP * Math.PI) * 0.04
                );
                s.deform({ bow: Math.sin(flipP * Math.PI) * 0.82 });

                const axisO = smootherstep(rangeT(tL, 0.1, 0.6)) * (1 - smootherstep(rangeT(tL, 3.0, 3.55)));
                world.flipGuide.setOpacity(axisO, flipP * Math.PI);
                world.flipGuide.group.position.set(0, 1.60, 1.95);

                p.ledMat.color.setHex(0xffa93a);
                p.ledLight.color.setHex(0xffa93a);
                world.lcd.update('RELOAD PRINT STACK', 'BLANK SIDE UP · ▲ TOP', '#FFB84D', rangeT(tL, 0, 6.9));

                const actP = smootherstep(rangeT(tL, 0, act.end - act.start));
                camPos.set(lerp(1.25, 2.35, actP), lerp(2.75, 2.35, actP), lerp(7.85, 5.55, actP));
                lookVec.set(0, lerp(1.42, 0.55, actP), lerp(1.75, 0.25, actP));
                targetFov = lerp(34, 32, actP);
            } else if (act.id === 'pass2') {
                const tL = clampedT - act.start;
                audio.cue('m-feed2', () => audio.playPrinterFeed(2.3));
                const eject = smootherstep(rangeT(tL, 0.35, 3.0));
                const lift = smootherstep(rangeT(tL, 3.35, 5.85));

                s.setMaps(world.texBackPrinted, world.texFront);
                s.setSlotClipping(lift < 0.02, SLOT_EXIT_Z);
                s.group.visible = true;
                s.group.position.set(0, lerp(0.45, 0.44, eject) + lift * 1.12, lerp(-1.57, 0.72, eject) + lift * 1.23);
                s.group.rotation.set(lerp(-Math.PI / 2, -0.34, lift), 0, 0);
                s.deform({ droop: lerp(0.85, 0.10, eject) * (1 - lift), bow: Math.sin(lift * Math.PI) * 0.14 });

                if (tL > 0.3 && tL < 3.05) {
                    p.rollers.forEach(r => { r.rotation.x += dt * 11; });
                    p.laserMat.opacity = 0.85 + Math.sin(tL * 26) * 0.15;
                    p.scanDotMat.opacity = 0.98;
                    p.scanHead.position.x = Math.sin(tL * 15) * 1.35;
                    p.laserPoint.position.x = p.scanHead.position.x * 0.7;
                    p.laserPoint.intensity = 3.2;
                    p.group.position.x = Math.sin(tL * 55) * 0.004;
                }
                p.ledMat.color.setHex(0x3ae08f);
                p.ledLight.color.setHex(0x3ae08f);
                world.lcd.update('PASS 2 · EVEN PAGES', 'BACKS: 2 | 3', '#3AE08F', eject);

                // Glides smoothly from (2.35, 2.35, 5.55) -> (-0.85, 2.75, 7.85) exact Fold start!
                const actP = smootherstep(rangeT(tL, 0, act.end - act.start));
                camPos.set(lerp(2.35, -0.85, actP), lerp(2.35, 2.75, actP), lerp(5.55, 7.85, actP));
                lookVec.set(0, lerp(0.55, 1.42, actP), lerp(0.25, 1.75, actP));
                targetFov = lerp(32, 34, actP);
            } else if (act.id === 'fold') {
                targetFov = applyFoldAct(clampedT - act.start, act.end - act.start, camPos, lookVec);
            }
        }

        // Critically-damped Steadicam camera smoothing (eliminates any micro-jerk!)
        if (camNeedsSnap || dt <= 0) {
            smoothCamPos.copy(camPos);
            smoothLookVec.copy(lookVec);
            smoothFov = targetFov;
            camNeedsSnap = false;
        } else {
            const k = 1 - Math.exp(-dt * 8.5);
            smoothCamPos.lerp(camPos, k);
            smoothLookVec.lerp(lookVec, k);
            smoothFov = lerp(smoothFov, targetFov, k);
        }

        if (Math.abs(camera.fov - smoothFov) > 0.01) {
            camera.fov = smoothFov;
            camera.updateProjectionMatrix();
        }

        // Interactive subtle drag orbit layered cleanly on top
        const dk = 1 - Math.exp(-Math.max(dt, 0.016) * 7.0);
        dragYaw += (targetDragYaw - dragYaw) * dk;
        dragPitch += (targetDragPitch - dragPitch) * dk;
        const rel = smoothCamPos.clone().sub(smoothLookVec);
        const sph = new THREE.Spherical().setFromVector3(rel);
        sph.theta += dragYaw;
        sph.phi = clamp(sph.phi + dragPitch, 0.2, Math.PI * 0.48);
        rel.setFromSpherical(sph);
        camera.position.copy(smoothLookVec).add(rel);
        camera.lookAt(smoothLookVec);

        renderer.render(scene, camera);
    }

    function loop(now) {
        if (!isOpenFlag) return;
        rafId = requestAnimationFrame(loop);

        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;

        const tl = TIMELINES[currentMode];
        if (isPlaying && !isScrubbing) {
            audio.setCuesEnabled(true);
            timelineTime += dt;
            if (timelineTime >= tl.duration) {
                timelineTime = 0;
                camNeedsSnap = true;
                audio.resetCues();
            }
        } else {
            audio.setCuesEnabled(false);
        }
        updateFrame(timelineTime, dt);
    }

    function handleResize() {
        if (!renderer || !camera || !dom.canvasHost) return;
        const w = Math.max(320, dom.canvasHost.clientWidth || window.innerWidth);
        const h = Math.max(200, dom.canvasHost.clientHeight || window.innerHeight);
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }

    const ICON_PLAY = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3.4 12.6 8 5 12.6V3.4Z"/></svg>';
    const ICON_PAUSE = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4" y="3.2" width="2.8" height="9.6" rx="0.8"/><rect x="9.2" y="3.2" width="2.8" height="9.6" rx="0.8"/></svg>';
    const ICON_VOL_ON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.2h2.6l3.3-2.7v9l-3.3-2.7H2.5V6.2Z" fill="currentColor" stroke="none"/><path d="M10.8 5.5a3.5 3.5 0 0 1 0 5"/><path d="M12.7 3.6a6 6 0 0 1 0 8.8"/></svg>';
    const ICON_VOL_OFF = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.2h2.6l3.3-2.7v9l-3.3-2.7H2.5V6.2Z" fill="currentColor" stroke="none"/><path d="M10.8 5.8l3.6 4.4M14.4 5.8l-3.6 4.4"/></svg>';

    function setPlaying(next) {
        isPlaying = next;
        dom.playBtn.innerHTML = isPlaying ? ICON_PAUSE : ICON_PLAY;
        dom.playBtn.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
        audio.setCuesEnabled(isPlaying && !isScrubbing);
        audio.setActive(isPlaying && isOpenFlag && !isScrubbing);
    }

    function updateMuteIcon() {
        const isMuted = audio.isMuted();
        dom.muteBtn.innerHTML = isMuted ? ICON_VOL_OFF : ICON_VOL_ON;
        dom.muteBtn.setAttribute('aria-label', isMuted ? 'Unmute audio' : 'Mute audio');
    }

    function switchMode(mode) {
        if (!TIMELINES[mode]) return;
        currentMode = mode;
        timelineTime = 0;
        activeActId = '';
        camNeedsSnap = true;
        audio.resetCues();
        dom.modeBtns.forEach(b => b.classList.toggle('active', b.dataset.cinemaMode === mode));
        renderActTicks();
        audio.setCuesEnabled(false);
        updateFrame(0, 0.016);
        audio.setCuesEnabled(isPlaying && !isScrubbing);
    }

    function open(mode = 'duplex', puzzles = null, onClose = null) {
        if (!modalEl) cacheDom();
        if (typeof window.THREE === 'undefined') return;

        currentMode = TIMELINES[mode] ? mode : 'duplex';
        onCloseCallback = onClose;
        timelineTime = 0;
        activeActId = '';
        camNeedsSnap = true;
        dragYaw = dragPitch = targetDragYaw = targetDragPitch = 0;

        modalEl.hidden = false;
        isOpenFlag = true;
        dom.modeBtns.forEach(b => b.classList.toggle('active', b.dataset.cinemaMode === currentMode));

        initScene(puzzles);
        audio.ensure();
        audio.resetCues();
        setPlaying(true);

        lastNow = performance.now();
        updateFrame(0, 0.016);
        rafId = requestAnimationFrame(loop);
        dom.closeBtn.focus();
    }

    function close() {
        if (!isOpenFlag) return;
        isOpenFlag = false;
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        audio.setActive(false);
        modalEl.hidden = true;
        disposeScene();
        if (typeof onCloseCallback === 'function') {
            onCloseCallback();
            onCloseCallback = null;
        }
    }

    function bindEvents() {
        cacheDom();
        if (!modalEl) return;

        dom.closeBtn.addEventListener('click', close);
        dom.playBtn.addEventListener('click', () => setPlaying(!isPlaying));
        dom.replayBtn.addEventListener('click', () => {
            timelineTime = 0;
            activeActId = '';
            camNeedsSnap = true;
            audio.resetCues();
            setPlaying(true);
        });
        dom.muteBtn.addEventListener('click', () => {
            const next = !audio.isMuted();
            audio.setMuted(next);
            updateMuteIcon();
        });
        updateMuteIcon();
        dom.playBtn.innerHTML = ICON_PAUSE;
        const beginScrub = () => {
            if (isScrubbing) return;
            isScrubbing = true;
            audio.setCuesEnabled(false);
            audio.setActive(false);
        };
        const endScrub = () => {
            if (!isScrubbing) return;
            isScrubbing = false;
            audio.resetCues();
            audio.setCuesEnabled(isPlaying);
            audio.setActive(isPlaying && isOpenFlag);
        };

        dom.scrub.addEventListener('pointerdown', beginScrub);
        dom.scrub.addEventListener('touchstart', beginScrub, { passive: true });
        dom.scrub.addEventListener('input', () => {
            beginScrub();
            const tl = TIMELINES[currentMode];
            timelineTime = (parseFloat(dom.scrub.value) / 100) * tl.duration;
            camNeedsSnap = true;
            audio.setCuesEnabled(false);
            updateFrame(timelineTime, 0.016);
        });
        dom.scrub.addEventListener('change', endScrub);
        window.addEventListener('pointerup', endScrub);
        window.addEventListener('touchend', endScrub);
        dom.modeBtns.forEach(btn => {
            btn.addEventListener('click', () => switchMode(btn.dataset.cinemaMode));
        });

        dom.canvasHost.addEventListener('pointerdown', (e) => {
            isDragging = true;
            lastPtrX = e.clientX;
            lastPtrY = e.clientY;
        });
        window.addEventListener('pointermove', (e) => {
            if (!isDragging || !isOpenFlag) return;
            const dx = e.clientX - lastPtrX;
            const dy = e.clientY - lastPtrY;
            lastPtrX = e.clientX;
            lastPtrY = e.clientY;
            targetDragYaw = clamp(targetDragYaw - dx * 0.005, -0.85, 0.85);
            targetDragPitch = clamp(targetDragPitch - dy * 0.004, -0.35, 0.35);
        });
        window.addEventListener('pointerup', () => { isDragging = false; });
        dom.canvasHost.addEventListener('dblclick', () => {
            targetDragYaw = 0;
            targetDragPitch = 0;
        });

        window.addEventListener('resize', handleResize);
        document.addEventListener('keydown', (e) => {
            if (!isOpenFlag) return;
            if (e.key === 'Escape') {
                e.stopPropagation();
                close();
            } else if (e.key === ' ') {
                e.preventDefault();
                setPlaying(!isPlaying);
            } else if (e.key.toLowerCase() === 'm') {
                dom.muteBtn.click();
            } else if (e.key === 'ArrowRight') {
                timelineTime = clamp(timelineTime + 2.0, 0, TIMELINES[currentMode].duration - 0.1);
                camNeedsSnap = true;
                audio.resetCues();
                audio.setCuesEnabled(false);
                updateFrame(timelineTime, 0.016);
                audio.setCuesEnabled(isPlaying && !isScrubbing);
            } else if (e.key === 'ArrowLeft') {
                timelineTime = clamp(timelineTime - 2.0, 0, TIMELINES[currentMode].duration);
                camNeedsSnap = true;
                audio.resetCues();
                audio.setCuesEnabled(false);
                updateFrame(timelineTime, 0.016);
                audio.setCuesEnabled(isPlaying && !isScrubbing);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindEvents);
    } else {
        bindEvents();
    }

    window.BookletCinema = {
        open,
        close,
        isOpen: () => isOpenFlag,
        seek: (seconds) => {
            if (!isOpenFlag) return;
            timelineTime = clamp(seconds, 0, TIMELINES[currentMode].duration - 0.01);
            camNeedsSnap = true;
            audio.resetCues();
            audio.setCuesEnabled(false);
            updateFrame(timelineTime, 0.016);
            audio.setCuesEnabled(isPlaying && !isScrubbing);
        },
        setPlaying,
        switchMode,
        getDuration: () => TIMELINES[currentMode].duration
    };
})();
