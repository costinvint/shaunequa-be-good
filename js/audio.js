/* ==========================================================================
   Shaunequa Be Good — Procedural Web Audio Engine
   Adaptive jazz-to-dissonant stress soundtrack + crisp SFX (no external files)
   ========================================================================== */
(function () {
    'use strict';

    window.SBG = window.SBG || {};

    class AudioEngine {
        constructor() {
            this.ctx = null;
            this.muted = false;
            this.musicInterval = null;
            this.beatIndex = 0;
            this.stressLevel = 10;
            this.alarmActive = false;
            this.alarmInterval = null;
        }

        ensureContext() {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        }

        toggleMute() {
            this.muted = !this.muted;
            if (this.muted) {
                this.stopAlarm();
            }
            return this.muted;
        }

        playTone(freq, duration, type = 'sine', volume = 0.12, slideTo = null, delay = 0) {
            if (this.muted) return;
            const ctx = this.ensureContext();
            if (!ctx) return;

            const now = ctx.currentTime + delay;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (slideTo) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
            }

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(volume, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            osc.stop(now + duration + 0.02);
        }

        // --- Sound Effects ---
        sfxClick() {
            this.playTone(540, 0.06, 'triangle', 0.08, 680);
        }

        sfxPrint() {
            this.playTone(220, 0.08, 'sawtooth', 0.05, 180, 0);
            this.playTone(280, 0.08, 'sawtooth', 0.05, 240, 0.09);
            this.playTone(520, 0.12, 'triangle', 0.08, 660, 0.18);
        }

        sfxStampApprove() {
            this.playTone(160, 0.11, 'square', 0.12, 95, 0);
            this.playTone(523.25, 0.12, 'triangle', 0.1, null, 0.08);
            this.playTone(659.25, 0.18, 'triangle', 0.1, null, 0.18);
        }

        sfxStampDeny() {
            this.playTone(150, 0.12, 'square', 0.12, 85, 0);
            this.playTone(440, 0.14, 'triangle', 0.08, 392, 0.09);
        }

        sfxCitation() {
            this.playTone(210, 0.16, 'sawtooth', 0.14, 150, 0);
            this.playTone(155, 0.25, 'sawtooth', 0.14, 110, 0.15);
        }

        sfxPhoneRing(phantom = false) {
            const vol = phantom ? 0.035 : 0.1;
            const pitch = this.stressLevel > 75 && !phantom ? 0.72 : 1.0;
            this.playTone(880 * pitch, 0.09, 'sine', vol, null, 0);
            this.playTone(1046 * pitch, 0.09, 'sine', vol, null, 0.1);
            this.playTone(880 * pitch, 0.09, 'sine', vol, null, 0.2);
            this.playTone(1046 * pitch, 0.09, 'sine', vol, null, 0.3);
        }

        sfxKeypad(digit) {
            const freqs = [697, 770, 852, 941];
            const idx = (parseInt(digit, 10) || 0) % freqs.length;
            this.playTone(freqs[idx], 0.1, 'sine', 0.1);
            this.playTone(1209 + idx * 120, 0.1, 'sine', 0.07);
        }

        sfxCameraShutter() {
            this.playTone(1200, 0.04, 'square', 0.09, 300, 0);
            this.playTone(800, 0.06, 'triangle', 0.08, 220, 0.05);
        }

        sfxCoffeeSip() {
            this.playTone(392, 0.14, 'sine', 0.09, 523.25, 0);
            this.playTone(587.33, 0.22, 'sine', 0.08, 659.25, 0.14);
        }

        sfxPrinterBreak() {
            this.playTone(300, 0.14, 'sawtooth', 0.12, 90, 0);
            this.playTone(180, 0.22, 'square', 0.1, 60, 0.12);
        }

        sfxCash() {
            this.playTone(880, 0.09, 'triangle', 0.1, null, 0);
            this.playTone(1174.66, 0.18, 'triangle', 0.11, null, 0.09);
            this.playTone(1567.98, 0.25, 'sine', 0.1, null, 0.18);
        }

        sfxResolveAffliction() {
            this.playTone(146.83, 0.55, 'sawtooth', 0.14, 110, 0);
            this.playTone(155.56, 0.55, 'sawtooth', 0.12, 103.8, 0.06);
            this.playTone(98, 0.7, 'triangle', 0.15, 73.4, 0.22);
        }

        sfxResolveVirtue() {
            const notes = [523.25, 659.25, 783.99, 1046.5];
            notes.forEach((n, i) => this.playTone(n, 0.35, 'triangle', 0.11, null, i * 0.09));
        }

        startAlarm() {
            if (this.alarmActive) return;
            this.alarmActive = true;
            const pulse = () => {
                if (!this.alarmActive || this.muted) return;
                this.playTone(920, 0.22, 'sawtooth', 0.09, 680, 0);
                this.playTone(680, 0.22, 'sawtooth', 0.08, 920, 0.24);
            };
            pulse();
            this.alarmInterval = setInterval(pulse, 750);
        }

        stopAlarm() {
            this.alarmActive = false;
            if (this.alarmInterval) {
                clearInterval(this.alarmInterval);
                this.alarmInterval = null;
            }
        }

        // --- Adaptive Office BGM ---
        setStress(stress) {
            this.stressLevel = stress;
        }

        startMusic() {
            if (this.musicInterval) return;
            this.beatIndex = 0;

            const step = () => {
                if (!this.muted && this.ctx && this.ctx.state === 'running') {
                    const s = this.stressLevel;
                    // Upbeat jazzy progression when cool -> discordant / minor when stressed
                    const coolProgression = [261.63, 329.63, 392.0, 493.88, 293.66, 349.23, 440.0, 523.25];
                    const stressedProgression = [246.94, 293.66, 311.13, 369.99, 233.08, 277.18, 311.13, 349.23];

                    const palette = s > 50 ? stressedProgression : coolProgression;
                    const note = palette[this.beatIndex % palette.length];
                    const detune = s > 25 ? (Math.sin(this.beatIndex * 1.7) * (s - 25) * 0.22) : 0;

                    const wave = s > 75 ? 'sawtooth' : 'triangle';
                    const vol = s > 75 ? 0.032 : 0.028;
                    this.playTone(note + detune, 0.22, wave, vol);

                    // Bass pulse on even beats
                    if (this.beatIndex % 2 === 0) {
                        const bass = s > 75 ? 73.42 : 130.81;
                        this.playTone(bass, 0.16, 'sine', s > 75 ? 0.06 : 0.035);
                    }

                    // Hallucinatory faint phone rings when Stressed (51-75)
                    if (s >= 51 && s <= 85 && this.beatIndex % 19 === 0 && Math.random() < 0.45) {
                        this.sfxPhoneRing(true);
                    }

                    this.beatIndex++;
                }

                // Faster tempo as stress rises
                const delayMs = this.stressLevel > 75 ? 290 : this.stressLevel > 50 ? 370 : this.stressLevel > 25 ? 440 : 520;
                this.musicInterval = setTimeout(step, delayMs);
            };

            this.musicInterval = setTimeout(step, 500);
        }

        stopMusic() {
            if (this.musicInterval) {
                clearTimeout(this.musicInterval);
                this.musicInterval = null;
            }
            this.stopAlarm();
        }
    }

    window.SBG.audio = new AudioEngine();
})();
