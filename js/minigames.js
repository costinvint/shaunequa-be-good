/* ==========================================================================
   Shaunequa Be Good — Mini-Games Engine
   1. Document Verification (Papers, Please) + MLTSS Dual-Eligible
   2. Hold, Please (Dreaded Phone Call IVR + De-escalation) + MLTSS 3-Auth
   3. Schedule Tetris (Calendar Booking Grid) + MLTSS 3-Service Matrix
   4. Data Integrity Check (Census Spot-the-Difference)
   5. ID Photo Shoot (WarioWare Timing Viewfinder)
   6. Murphy's Law (Printer Diagnose & Repair Micro-Games)
   ========================================================================== */
(function () {
    'use strict';

    window.SBG = window.SBG || {};

    class MinigameManager {
        constructor() {
            this.dialog = null;
            this.titleEl = null;
            this.bodyEl = null;
            this.stressFillEl = null;
            this.stressValEl = null;
            this.alertEl = null;
            this.closeBtn = null;

            this.active = false;
            this.currentType = null;
            this.cleanupFns = [];
            this.onComplete = null;
            this.host = null; // reference to main game controller
        }

        init(host) {
            this.host = host;
            this.dialog = document.getElementById('minigame-dialog');
            this.titleEl = document.getElementById('mg-title');
            this.bodyEl = document.getElementById('mg-body');
            this.stressFillEl = document.getElementById('mg-stress-fill');
            this.stressValEl = document.getElementById('mg-stress-val');
            this.alertEl = document.getElementById('mg-live-alert');
            this.closeBtn = document.getElementById('mg-step-away-btn');

            this.closeBtn.addEventListener('click', () => {
                if (!this.active) return;
                window.SBG.audio.sfxClick();
                this.close({ outcome: 'aborted' });
            });

            // Intercept Escape key cleanly when closedby="none" is unsupported
            this.dialog.addEventListener('cancel', (e) => {
                e.preventDefault();
                if (this.active) {
                    this.close({ outcome: 'aborted' });
                }
            });
        }

        registerCleanup(fn) {
            this.cleanupFns.push(fn);
        }

        runCleanups() {
            while (this.cleanupFns.length) {
                try { this.cleanupFns.pop()(); } catch (_) {}
            }
        }

        syncHud(stress, liveAlertText) {
            if (!this.active) return;
            const pct = Math.min(100, (stress / 200) * 100);
            this.stressFillEl.style.width = `${pct}%`;
            this.stressValEl.textContent = `${Math.floor(stress)}%`;
            if (stress >= 100) this.stressFillEl.style.background = '#dc2626';
            else if (stress >= 75) this.stressFillEl.style.background = '#ef4444';
            else if (stress >= 50) this.stressFillEl.style.background = '#f59e0b';
            else this.stressFillEl.style.background = '#34d399';

            if (liveAlertText) {
                this.alertEl.textContent = liveAlertText;
                this.alertEl.classList.add('visible');
            } else {
                this.alertEl.classList.remove('visible');
            }
        }

        open(type, title, builderFn, onComplete) {
            this.runCleanups();
            this.active = true;
            this.currentType = type;
            this.onComplete = onComplete;
            this.titleEl.textContent = title;
            this.bodyEl.innerHTML = '';

            builderFn(this.bodyEl);

            if (!this.dialog.open) {
                this.dialog.showModal();
            }
            this.syncHud(this.host.state.stress, this.host.getLiveBackgroundAlert());
        }

        close(result) {
            if (!this.active) return;
            this.active = false;
            this.runCleanups();
            if (this.dialog.open) {
                this.dialog.close();
            }
            const cb = this.onComplete;
            this.onComplete = null;
            this.currentType = null;
            if (cb) cb(result);
        }

        // =====================================================================
        // 1. DOCUMENT VERIFICATION (Papers, Please)
        // =====================================================================
        startDocumentVerification(packet, weekConfig, onComplete) {
            const isMLTSS = !!packet.isMLTSS;
            const title = isMLTSS
                ? '💀 MLTSS GAUNTLET (1/3) — DUAL-ELIGIBLE VERIFICATION'
                : `📋 DOCUMENT VERIFICATION — ${packet.id}`;

            this.open('verify', title, (container) => {
                const requiredTypes = packet.discrepancies.map(d => d.field);
                const foundSet = new Set();
                const verifiedCleanSet = new Set();
                let selectedEl = null;
                let decided = false;

                const rules = [...weekConfig.rules];
                if (isMLTSS) {
                    rules.push({
                        field: 'medicare',
                        label: 'MLTSS DUAL-ELIGIBLE',
                        text: 'Medicare must show "Part A & B Active". Suspended parts must be DENIED.'
                    });
                }

                container.innerHTML = `
                    <div class="desk-surface">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;color:#fef3c7;font-size:0.84rem;font-weight:700;">
                            <span>Click two matching fields (or a field + a Rulebook rule) to cross-reference discrepancies.</span>
                            <span id="dv-found-counter" style="background:rgba(0,0,0,0.4);padding:4px 10px;border-radius:999px;">Discrepancies Spotted: 0</span>
                        </div>
                        <div class="doc-grid">
                            <div class="paper-doc">
                                <div class="paper-title"><span>Patient File</span><span>${packet.id}</span></div>
                                <div class="doc-row"><span class="doc-label">NAME</span><span class="data-field" data-field-type="name">${packet.fileName}</span></div>
                                <div class="doc-row"><span class="doc-label">DOB</span><span class="data-field" data-field-type="dob">${packet.fileDob}</span></div>
                                <div class="doc-row"><span class="doc-label">ADDRESS</span><span class="data-field" data-field-type="address">${packet.fileAddress}</span></div>
                                <div class="doc-row"><span class="doc-label">INSURANCE</span><span class="data-field" data-field-type="insurance">${packet.fileInsurance}</span></div>
                                <div class="doc-row"><span class="doc-label">PLAN ID</span><span class="data-field" data-field-type="planid">${packet.filePlanid}</span></div>
                                <div class="doc-row"><span class="doc-label">CLINICAL NOTES</span><span class="data-field" data-field-type="notes">${packet.fileNotes}</span></div>
                            </div>

                            <div style="display:flex;flex-direction:column;gap:10px;">
                                <div class="paper-doc insurance-card">
                                    <div class="paper-title"><span>${isMLTSS ? 'Medicaid Card' : 'Insurance Card'}</span><span>ID</span></div>
                                    <div class="doc-row"><span class="doc-label">MEMBER</span><span class="data-field" data-field-type="name">${packet.cardName}</span></div>
                                    <div class="doc-row"><span class="doc-label">DOB</span><span class="data-field" data-field-type="dob">${packet.cardDob}</span></div>
                                    <div class="doc-row"><span class="doc-label">PLAN</span><span class="data-field" data-field-type="insurance">${packet.cardInsurance}</span></div>
                                    <div class="doc-row"><span class="doc-label">MEMBER ID</span><span class="data-field" data-field-type="planid">${packet.cardPlanid}</span></div>
                                    <div class="doc-row"><span class="doc-label">ISSUED CITY</span><span class="data-field" data-field-type="city">${packet.cardCity}</span></div>
                                    <div class="doc-row"><span class="doc-label">EXPIRES</span><span class="data-field" data-field-type="expiry">${packet.cardExpiry}</span></div>
                                </div>
                                ${isMLTSS ? `
                                <div class="paper-doc medicare-card">
                                    <div class="paper-title"><span>Medicare Card (Dual)</span><span>MLTSS</span></div>
                                    <div class="doc-row"><span class="doc-label">BENEFICIARY</span><span class="data-field" data-field-type="name">${packet.medicareName}</span></div>
                                    <div class="doc-row"><span class="doc-label">MEDICARE ID</span><span>${packet.medicareId}</span></div>
                                    <div class="doc-row"><span class="doc-label">COVERAGE STATUS</span><span class="data-field" data-field-type="medicare">${packet.medicareStatus}</span></div>
                                </div>` : ''}
                            </div>

                            <div class="paper-doc rulebook">
                                <div class="paper-title"><span>Daily Rulebook</span><span>${weekConfig.code}</span></div>
                                ${rules.map(r => `
                                    <div class="rule-item" data-field-type="${r.field}" data-is-rule="true">
                                        <strong>${r.label}:</strong> ${r.text}
                                    </div>
                                `).join('')}
                                <div class="doc-actions-row">
                                    <button type="button" class="btn btn-primary" id="dv-approve">✓ APPROVE</button>
                                    <button type="button" class="btn btn-danger" id="dv-deny">✕ DENY</button>
                                </div>
                                <div id="dv-citation" class="citation-banner info">Inspect fields & cross-reference before stamping.</div>
                            </div>
                        </div>
                    </div>
                `;

                const citationEl = container.querySelector('#dv-citation');
                const counterEl = container.querySelector('#dv-found-counter');
                const approveBtn = container.querySelector('#dv-approve');
                const denyBtn = container.querySelector('#dv-deny');

                const setCitation = (msg, kind) => {
                    citationEl.textContent = msg;
                    citationEl.className = `citation-banner ${kind}`;
                };

                const clickables = container.querySelectorAll('.data-field, .rule-item');
                clickables.forEach(el => {
                    el.addEventListener('click', () => {
                        if (decided || el.classList.contains('mismatch-found')) return;
                        window.SBG.audio.sfxClick();

                        if (!selectedEl) {
                            selectedEl = el;
                            el.classList.add('selected');
                            return;
                        }

                        if (selectedEl === el) {
                            el.classList.remove('selected');
                            selectedEl = null;
                            return;
                        }

                        const typeA = selectedEl.dataset.fieldType;
                        const typeB = el.dataset.fieldType;

                        // Allow comparing planid <-> insurance when BlueCross -01 rule applies!
                        const isConditionalMatch =
                            weekConfig.conditionalBlueCrossRule &&
                            ((typeA === 'planid' && typeB === 'insurance') || (typeA === 'insurance' && typeB === 'planid'));

                        const matchedType = typeA === typeB ? typeA : (isConditionalMatch ? 'insurance' : null);

                        if (matchedType) {
                            if (requiredTypes.includes(matchedType)) {
                                if (!foundSet.has(matchedType)) {
                                    foundSet.add(matchedType);
                                    container.querySelectorAll(`[data-field-type="${matchedType}"]`).forEach(n => {
                                        n.classList.add('mismatch-found');
                                    });
                                    counterEl.textContent = `Discrepancies Spotted: ${foundSet.size}`;
                                    const disc = packet.discrepancies.find(d => d.field === matchedType);
                                    setCitation(`DISCREPANCY FLAGGED: ${disc ? disc.reason : matchedType}`, 'ok');
                                    window.SBG.audio.sfxStampApprove();
                                }
                            } else {
                                if (!verifiedCleanSet.has(matchedType)) {
                                    verifiedCleanSet.add(matchedType);
                                    this.host.adjustStress(-1, null, true);
                                }
                                setCitation('Verified clean — no violation on this field.', 'info');
                            }
                        } else {
                            this.host.adjustStress(3, null, true);
                            window.SBG.audio.sfxCitation();
                            setCitation('Unrelated fields compared (+3 Stress). Match same category or rule!', 'err');
                        }

                        selectedEl.classList.remove('selected');
                        selectedEl = null;
                    });
                });

                const finalize = (decision) => {
                    if (decided) return;
                    decided = true;
                    approveBtn.disabled = true;
                    denyBtn.disabled = true;

                    const hasDiscrepancies = requiredTypes.length > 0;
                    const correctDecision = hasDiscrepancies ? 'DENY' : 'APPROVE';
                    const allFound = foundSet.size === requiredTypes.length;
                    const paranoidMult = this.host.state.resolve?.id === 'paranoid' ? 1.5 : 1;

                    const highlightMissed = () => {
                        requiredTypes.forEach(ft => {
                            if (!foundSet.has(ft)) {
                                container.querySelectorAll(`[data-field-type="${ft}"]`).forEach(n => {
                                    n.classList.add('mismatch-missed');
                                });
                            }
                        });
                    };

                    let outcome = 'failed';
                    if (decision === correctDecision && allFound) {
                        outcome = decision === 'APPROVE' ? 'approved_ok' : 'denied_ok';
                        setCitation(
                            decision === 'APPROVE'
                                ? 'STAMPED APPROVED — Ready for Admission Booking!'
                                : 'STAMPED DENIED — Fraud/Rule violation caught cleanly!',
                            'ok'
                        );
                        if (decision === 'APPROVE') window.SBG.audio.sfxStampApprove();
                        else window.SBG.audio.sfxStampDeny();
                    } else if (decision === correctDecision && !allFound) {
                        // Right instinct, missed flagging the proof
                        outcome = 'missed_flag';
                        highlightMissed();
                        const pen = Math.round(10 * paranoidMult);
                        this.host.adjustStress(pen, null, true);
                        window.SBG.audio.sfxCitation();
                        setCitation(`CITATION: Right call, but you didn’t flag the discrepancy first (+${pen} Stress).`, 'err');
                    } else {
                        outcome = 'wrong_decision';
                        highlightMissed();
                        const pen = Math.round(16 * paranoidMult);
                        this.host.adjustStress(pen, null, true);
                        window.SBG.audio.sfxCitation();
                        const firstReason = packet.discrepancies[0]?.reason || 'All fields were valid!';
                        setCitation(`CITATION: Wrong stamp! ${firstReason} (+${pen} Stress)`, 'err');
                    }

                    const timer = setTimeout(() => this.close({ outcome, decision }), 1350);
                    this.registerCleanup(() => clearTimeout(timer));
                };

                approveBtn.addEventListener('click', () => finalize('APPROVE'));
                denyBtn.addEventListener('click', () => finalize('DENY'));
            }, onComplete);
        }

        // =====================================================================
        // 2. HOLD, PLEASE (Dreaded Phone Call — IVR Rhythm + Dialogue Tree)
        // =====================================================================
        startPhoneCall(options, onComplete) {
            const isMLTSS = !!options.isMLTSS;
            const hasHeadset = !!this.host.state.upgrades.proHeadset;

            // Check Resolve modifiers!
            if (!isMLTSS && this.host.state.resolve?.id === 'one_call_close') {
                window.SBG.audio.sfxResolveVirtue();
                this.host.consumeOneCallClose();
                onComplete({ outcome: 'success', instant: true });
                return;
            }
            if (!isMLTSS && this.host.state.resolve?.id === 'furious') {
                window.SBG.audio.sfxCitation();
                this.host.consumeFuriousSlam();
                onComplete({ outcome: 'furious_slam' });
                return;
            }

            const title = isMLTSS
                ? '💀 MLTSS GAUNTLET (2/3) — TRIPLE AUTHORIZATION CALL'
                : '📞 HOLD, PLEASE — THE DREADED PHONE CALL';

            this.open('phone', title, (container) => {
                if (isMLTSS) {
                    this._buildMltssPhone(container, hasHeadset);
                } else {
                    this._buildStandardPhone(container, hasHeadset);
                }
            }, onComplete);
        }

        _buildStandardPhone(container, hasHeadset) {
            const scenario = window.SBG.data.pick(window.SBG.data.PHONE_SCENARIOS);
            const prompts = hasHeadset ? scenario.ivrPrompts.slice(0, 2) : scenario.ivrPrompts;
            let stage = 'ivr'; // 'ivr' -> 'dialogue'
            let ivrIdx = 0;
            let turnIdx = 0;
            let finished = false;

            container.innerHTML = `
                <div class="phone-layout">
                    <div class="phone-handset">
                        <div class="phone-screen" id="ph-screen">
                            <div style="font-size:0.7rem;color:#34d399;">AUTOMATED MENU</div>
                            <div id="ph-prompt" style="font-weight:800;font-size:0.95rem;">${prompts[0].label}</div>
                            <div id="ph-seq" style="font-size:0.74rem;color:#a7f3d0;">Step 1 / ${prompts.length}</div>
                        </div>
                        <div class="keypad-grid" id="ph-keypad">
                            ${['1','2','3','4','5','6','7','8','9','*','0','#'].map(k =>
                                `<button type="button" class="keypad-btn" data-key="${k}">${k}</button>`
                            ).join('')}
                        </div>
                    </div>

                    <div class="dialogue-box" id="ph-dialogue">
                        <div class="caller-bubble">
                            <div class="caller-name">☎️ ${scenario.caller}</div>
                            <div id="ph-caller-line">Navigating phone tree... Hit the exact keypad digits (or keyboard 0-9) as prompted!</div>
                        </div>
                        <div id="ph-feedback" class="citation-banner info">Stage 1: Automated IVR Menu ${hasHeadset ? '(Headset Bonus: Shorter menu!)' : ''}</div>
                        <div class="dialogue-choices" id="ph-choices"></div>
                    </div>
                </div>
            `;

            const promptEl = container.querySelector('#ph-prompt');
            const seqEl = container.querySelector('#ph-seq');
            const callerLineEl = container.querySelector('#ph-caller-line');
            const feedbackEl = container.querySelector('#ph-feedback');
            const choicesEl = container.querySelector('#ph-choices');

            const renderDialogueTurn = () => {
                const turn = scenario.turns[turnIdx];
                callerLineEl.textContent = turn.line;
                feedbackEl.className = 'citation-banner info';
                feedbackEl.textContent = `Stage 2: De-escalate Caller (Turn ${turnIdx + 1}/${scenario.turns.length})`;
                choicesEl.innerHTML = '';

                // Shuffle choices slightly
                const shuffled = [...turn.choices].sort(() => Math.random() - 0.5);
                shuffled.forEach(ch => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'choice-btn';
                    btn.textContent = ch.text;
                    btn.addEventListener('click', () => {
                        if (finished) return;
                        if (ch.correct) {
                            window.SBG.audio.sfxStampApprove();
                            callerLineEl.textContent = ch.reply;
                            turnIdx++;
                            if (turnIdx >= scenario.turns.length) {
                                finished = true;
                                feedbackEl.className = 'citation-banner ok';
                                feedbackEl.textContent = 'Call resolved cleanly! Stress relieved.';
                                choicesEl.innerHTML = '';
                                const t = setTimeout(() => this.close({ outcome: 'success' }), 950);
                                this.registerCleanup(() => clearTimeout(t));
                            } else {
                                feedbackEl.className = 'citation-banner ok';
                                feedbackEl.textContent = 'Good de-escalation! Next question...';
                                choicesEl.innerHTML = '';
                                const t = setTimeout(renderDialogueTurn, 700);
                                this.registerCleanup(() => clearTimeout(t));
                            }
                        } else {
                            window.SBG.audio.sfxCitation();
                            const pen = hasHeadset ? 5 : 8;
                            this.host.adjustStress(pen, null, true);
                            callerLineEl.textContent = ch.reply;
                            feedbackEl.className = 'citation-banner err';
                            feedbackEl.textContent = `Caller escalated! (+${pen} Stress) Try a calmer approach.`;
                            btn.disabled = true;
                        }
                    });
                    choicesEl.appendChild(btn);
                });
            };

            const handleDigit = (digit) => {
                if (finished || stage !== 'ivr') return;
                window.SBG.audio.sfxKeypad(digit);
                if (digit === prompts[ivrIdx].digit) {
                    ivrIdx++;
                    if (ivrIdx >= prompts.length) {
                        stage = 'dialogue';
                        promptEl.textContent = 'CONNECTED!';
                        seqEl.textContent = 'Live Agent';
                        renderDialogueTurn();
                    } else {
                        promptEl.textContent = prompts[ivrIdx].label;
                        seqEl.textContent = `Step ${ivrIdx + 1} / ${prompts.length}`;
                    }
                } else {
                    ivrIdx = 0;
                    this.host.adjustStress(4, null, true);
                    window.SBG.audio.sfxCitation();
                    promptEl.textContent = prompts[0].label;
                    seqEl.textContent = 'Wrong key — Menu restarted!';
                    feedbackEl.className = 'citation-banner err';
                    feedbackEl.textContent = 'Wrong keypad digit! Menu restarted (+4 Stress).';
                }
            };

            container.querySelectorAll('.keypad-btn').forEach(btn => {
                btn.addEventListener('click', () => handleDigit(btn.dataset.key));
            });

            const onKeyDown = (e) => {
                if (/^[0-9*#]$/.test(e.key)) {
                    handleDigit(e.key);
                }
            };
            window.addEventListener('keydown', onKeyDown);
            this.registerCleanup(() => window.removeEventListener('keydown', onKeyDown));
        }

        _buildMltssPhone(container, hasHeadset) {
            const services = window.SBG.data.MLTSS_PHONE_SERVICES;
            let svcIdx = 0;
            let subStage = 'ivr';
            let ivrIdx = 0;
            let finished = false;

            const render = () => {
                const svc = services[svcIdx];
                const prompts = hasHeadset ? svc.ivrPrompts.slice(0, 1) : svc.ivrPrompts;

                container.innerHTML = `
                    <div style="margin-bottom:10px;display:flex;gap:8px;">
                        ${services.map((s, i) => `
                            <div style="flex:1;padding:6px 10px;border-radius:6px;font-size:0.78rem;font-weight:700;text-align:center;
                                background:${i < svcIdx ? '#064e3b' : i === svcIdx ? '#581c87' : '#1b1a2e'};
                                border:1px solid ${i === svcIdx ? '#e879f9' : '#3f3d63'};">
                                ${i < svcIdx ? '✓ ' : `${i + 1}. `}${s.service}
                            </div>
                        `).join('')}
                    </div>
                    <div class="phone-layout">
                        <div class="phone-handset">
                            <div class="phone-screen">
                                <div style="font-size:0.7rem;color:#e879f9;">MLTSS AUTH ${svcIdx + 1}/3</div>
                                <div id="mp-prompt" style="font-weight:800;">${subStage === 'ivr' ? prompts[ivrIdx].label : 'AUTH CONNECTED'}</div>
                            </div>
                            <div class="keypad-grid">
                                ${['1','2','3','4','5','6','7','8','9','*','0','#'].map(k =>
                                    `<button type="button" class="keypad-btn" data-key="${k}">${k}</button>`
                                ).join('')}
                            </div>
                        </div>
                        <div class="dialogue-box">
                            <div class="caller-bubble">
                                <div class="caller-name">💀 MLTSS — ${svc.service}</div>
                                <div>${subStage === 'ivr' ? 'Enter the IVR code to reach the service desk.' : svc.line}</div>
                            </div>
                            <div id="mp-fb" class="citation-banner info">${subStage === 'ivr' ? 'Press highlighted keypad digit' : 'Confirm authorization requirement'}</div>
                            <div class="dialogue-choices" id="mp-choices"></div>
                        </div>
                    </div>
                `;

                const fb = container.querySelector('#mp-fb');
                const choicesEl = container.querySelector('#mp-choices');

                if (subStage === 'ivr') {
                    container.querySelectorAll('.keypad-btn').forEach(btn => {
                        btn.addEventListener('click', () => {
                            if (finished) return;
                            window.SBG.audio.sfxKeypad(btn.dataset.key);
                            if (btn.dataset.key === prompts[ivrIdx].digit) {
                                ivrIdx++;
                                if (ivrIdx >= prompts.length) {
                                    subStage = 'dialogue';
                                    render();
                                } else {
                                    render();
                                }
                            } else {
                                ivrIdx = 0;
                                this.host.adjustStress(5, null, true);
                                window.SBG.audio.sfxCitation();
                                fb.className = 'citation-banner err';
                                fb.textContent = 'Wrong digit! Restarting this service IVR (+5 Stress).';
                            }
                        });
                    });
                } else {
                    const shuffled = [...svc.choices].sort(() => Math.random() - 0.5);
                    shuffled.forEach(ch => {
                        const b = document.createElement('button');
                        b.type = 'button';
                        b.className = 'choice-btn';
                        b.textContent = ch.text;
                        b.addEventListener('click', () => {
                            if (finished) return;
                            if (ch.correct) {
                                window.SBG.audio.sfxStampApprove();
                                svcIdx++;
                                if (svcIdx >= services.length) {
                                    finished = true;
                                    fb.className = 'citation-banner ok';
                                    fb.textContent = 'All 3 MLTSS Authorizations Secured!';
                                    const t = setTimeout(() => this.close({ outcome: 'success' }), 850);
                                    this.registerCleanup(() => clearTimeout(t));
                                } else {
                                    subStage = 'ivr';
                                    ivrIdx = 0;
                                    render();
                                }
                            } else {
                                window.SBG.audio.sfxCitation();
                                this.host.adjustStress(8, null, true);
                                fb.className = 'citation-banner err';
                                fb.textContent = 'Authorization denied! Give the compliant confirmation (+8 Stress).';
                                b.disabled = true;
                            }
                        });
                        choicesEl.appendChild(b);
                    });
                }
            };

            render();
        }

        // =====================================================================
        // 3. SCHEDULE TETRIS (Admission Bookings Calendar Puzzle)
        // =====================================================================
        startCalendarPuzzle(patientName, isMLTSS, onComplete) {
            const puzzle = window.SBG.data.generateCalendarPuzzle(patientName, isMLTSS);
            const title = isMLTSS
                ? '💀 MLTSS GAUNTLET (3/3) — SCHEDULE TETRIS MATRIX'
                : '📅 SCHEDULE TETRIS — ADMISSION BOOKING';

            this.open('calendar', title, (container) => {
                const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
                const SLOTS = ['9:00 AM', '11:00 AM', '1:00 PM', '3:00 PM'];
                const placements = {}; // pieceId -> { day, slot }
                let selectedId = puzzle.pieces[0].id;
                let done = false;

                const isBlocked = (d, s) => puzzle.blocked.find(b => b.day === d && b.slot === s);

                const occupantAt = (d, s, ignorePieceId = null) => {
                    for (const p of puzzle.pieces) {
                        if (p.id === ignorePieceId) continue;
                        const pl = placements[p.id];
                        if (!pl) continue;
                        if (d >= pl.day && d < pl.day + p.w && s >= pl.slot && s < pl.slot + p.h) {
                            return p;
                        }
                    }
                    return null;
                };

                const canPlace = (piece, day, slot) => {
                    if (day + piece.w > 5 || slot + piece.h > 4) return false;
                    for (let dx = 0; dx < piece.w; dx++) {
                        if (!piece.allowedDays.includes(day + dx)) return false;
                        for (let dy = 0; dy < piece.h; dy++) {
                            if (isBlocked(day + dx, slot + dy)) return false;
                            if (occupantAt(day + dx, slot + dy, piece.id)) return false;
                        }
                    }
                    return true;
                };

                container.innerHTML = `
                    <p style="margin:0 0 12px;color:#d6d3ed;font-size:0.88rem;">${puzzle.subtitle}</p>
                    <div class="calendar-layout">
                        <div class="piece-tray" id="cal-tray"></div>
                        <div>
                            <div class="calendar-grid" id="cal-grid"></div>
                            <div id="cal-msg" class="citation-banner info" style="margin-top:10px;">Select a block, then click a slot on the calendar grid.</div>
                        </div>
                    </div>
                `;

                const trayEl = container.querySelector('#cal-tray');
                const gridEl = container.querySelector('#cal-grid');
                const msgEl = container.querySelector('#cal-msg');

                const renderAll = () => {
                    // Render tray
                    trayEl.innerHTML = '';
                    puzzle.pieces.forEach(p => {
                        const placed = !!placements[p.id];
                        const card = document.createElement('div');
                        card.className = `schedule-piece ${selectedId === p.id ? 'selected' : ''} ${placed ? 'placed' : ''}`;
                        card.draggable = true;
                        card.innerHTML = `
                            <div style="font-weight:800;font-size:0.88rem;">
                                <span class="piece-badge" style="background:${p.color};"></span>${p.name}
                                ${placed ? '<span style="float:right;color:#34d399;">✓</span>' : ''}
                            </div>
                            <div style="font-size:0.74rem;color:#a6a2c7;margin-top:4px;">${p.desc}</div>
                        `;
                        card.addEventListener('click', () => {
                            if (done) return;
                            window.SBG.audio.sfxClick();
                            if (placements[p.id]) {
                                delete placements[p.id];
                            }
                            selectedId = p.id;
                            renderAll();
                        });
                        card.addEventListener('dragstart', () => {
                            selectedId = p.id;
                        });
                        trayEl.appendChild(card);
                    });

                    // Render grid
                    gridEl.innerHTML = '';
                    gridEl.appendChild(Object.assign(document.createElement('div'), { className: 'cal-head', textContent: 'TIME' }));
                    DAYS.forEach(dayName => {
                        gridEl.appendChild(Object.assign(document.createElement('div'), { className: 'cal-head', textContent: dayName }));
                    });

                    const cellMap = [];
                    for (let s = 0; s < 4; s++) {
                        gridEl.appendChild(Object.assign(document.createElement('div'), { className: 'cal-time', textContent: SLOTS[s] }));
                        for (let d = 0; d < 5; d++) {
                            const cell = document.createElement('div');
                            cell.className = 'cal-cell';
                            cell.dataset.day = d;
                            cell.dataset.slot = s;

                            const blk = isBlocked(d, s);
                            const occ = occupantAt(d, s);

                            if (blk) {
                                cell.classList.add('blocked');
                                cell.textContent = blk.label;
                            } else if (occ) {
                                cell.style.background = occ.color;
                                cell.style.color = '#111';
                                cell.style.borderColor = '#fff';
                                cell.textContent = occ.name;
                            }

                            cell.addEventListener('mouseenter', () => {
                                if (done || !selectedId) return;
                                highlightPreview(d, s);
                            });
                            cell.addEventListener('mouseleave', () => clearPreview());
                            cell.addEventListener('dragover', (e) => {
                                e.preventDefault();
                                highlightPreview(d, s);
                            });
                            cell.addEventListener('drop', (e) => {
                                e.preventDefault();
                                tryPlaceAt(d, s);
                            });
                            cell.addEventListener('click', () => tryPlaceAt(d, s));

                            gridEl.appendChild(cell);
                            cellMap.push(cell);
                        }
                    }

                    const clearPreview = () => {
                        cellMap.forEach(c => c.classList.remove('preview-ok', 'preview-bad'));
                    };

                    const highlightPreview = (day, slot) => {
                        clearPreview();
                        const piece = puzzle.pieces.find(p => p.id === selectedId);
                        if (!piece) return;
                        const ok = canPlace(piece, day, slot);
                        for (let dx = 0; dx < piece.w; dx++) {
                            for (let dy = 0; dy < piece.h; dy++) {
                                const td = day + dx;
                                const ts = slot + dy;
                                if (td < 5 && ts < 4) {
                                    const target = cellMap[ts * 5 + td];
                                    if (target) target.classList.add(ok ? 'preview-ok' : 'preview-bad');
                                }
                            }
                        }
                    };

                    const tryPlaceAt = (day, slot) => {
                        if (done) return;
                        const occ = occupantAt(day, slot);
                        if (occ && occ.id !== selectedId && !selectedId) {
                            selectedId = occ.id;
                            delete placements[occ.id];
                            renderAll();
                            return;
                        }
                        const piece = puzzle.pieces.find(p => p.id === selectedId);
                        if (!piece) return;

                        if (canPlace(piece, day, slot)) {
                            placements[piece.id] = { day, slot };
                            window.SBG.audio.sfxStampApprove();
                            // Auto-select next unplaced piece
                            const nextUnplaced = puzzle.pieces.find(p => !placements[p.id]);
                            selectedId = nextUnplaced ? nextUnplaced.id : null;
                            renderAll();

                            if (!nextUnplaced) {
                                done = true;
                                msgEl.className = 'citation-banner ok';
                                msgEl.textContent = isMLTSS
                                    ? 'ALL MLTSS SERVICES BOOKED! BOSS GAUNTLET CONQUERED!'
                                    : 'ADMISSION SCHEDULE CONFIRMED! Head to Clinical for ID Photo!';
                                const t = setTimeout(() => this.close({ outcome: 'success' }), 950);
                                this.registerCleanup(() => clearTimeout(t));
                            } else {
                                msgEl.className = 'citation-banner info';
                                msgEl.textContent = `Placed ${piece.name}! Now place ${nextUnplaced.name}.`;
                            }
                        } else {
                            window.SBG.audio.sfxCitation();
                            msgEl.className = 'citation-banner err';
                            msgEl.textContent = `Can’t place ${piece.name} there — check blocked slots & day rules!`;
                        }
                    };
                };

                renderAll();
            }, onComplete);
        }

        // =====================================================================
        // 4. DATA INTEGRITY CHECK (Census Spot-the-Difference)
        // =====================================================================
        startCensusCheck(onComplete) {
            const puzzle = window.SBG.data.generateCensusPuzzle();

            this.open('census', '🖥️ DATA INTEGRITY CHECK — CENSUS AUDIT', (container) => {
                let timeLeft = 18.0;
                let done = false;

                container.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                        <span style="font-size:0.88rem;color:#d6d3ed;">Spot & click the <strong>ONE patient</strong> whose Floor Room doesn’t match the Master Census!</span>
                        <span id="cen-timer" style="font-family:var(--font-mono);font-weight:800;color:#fbbf24;">18.0s</span>
                    </div>
                    <div class="census-grid">
                        <div class="panel-card">
                            <div class="panel-title">Floor Roster (Click the Mismatch)</div>
                            <table class="census-table">
                                <thead><tr><th>Patient</th><th>Wing</th><th>Floor Rm</th></tr></thead>
                                <tbody id="cen-floor"></tbody>
                            </table>
                        </div>
                        <div class="panel-card">
                            <div class="panel-title">Master Census List (Source of Truth)</div>
                            <table class="census-table">
                                <thead><tr><th>Patient</th><th>Wing</th><th>Master Rm</th></tr></thead>
                                <tbody id="cen-master"></tbody>
                            </table>
                        </div>
                    </div>
                    <div id="cen-msg" class="citation-banner info" style="margin-top:12px;">Quickly scan room numbers side-by-side!</div>
                `;

                const floorBody = container.querySelector('#cen-floor');
                const masterBody = container.querySelector('#cen-master');
                const msgEl = container.querySelector('#cen-msg');
                const timerEl = container.querySelector('#cen-timer');

                puzzle.rows.forEach((row, idx) => {
                    const trF = document.createElement('tr');
                    trF.className = 'census-row-btn';
                    trF.innerHTML = `<td>${row.patient}</td><td>${row.wing}</td><td><strong>${row.floorRoom}</strong></td>`;
                    trF.addEventListener('click', () => {
                        if (done) return;
                        if (idx === puzzle.errorIndex) {
                            done = true;
                            trF.classList.add('correct');
                            window.SBG.audio.sfxCash();
                            msgEl.className = 'citation-banner ok';
                            msgEl.textContent = `Fixed ${row.patient} (Rm ${row.floorRoom} → ${row.masterRoom})! Bonus Cash & Stress Relief!`;
                            const t = setTimeout(() => this.close({ outcome: 'success' }), 950);
                            this.registerCleanup(() => clearTimeout(t));
                        } else {
                            trF.classList.add('wrong');
                            window.SBG.audio.sfxCitation();
                            this.host.adjustStress(7, null, true);
                            msgEl.className = 'citation-banner err';
                            msgEl.textContent = `${row.patient} matches! Keep scanning (+7 Stress).`;
                        }
                    });
                    floorBody.appendChild(trF);

                    const trM = document.createElement('tr');
                    trM.innerHTML = `<td>${row.patient}</td><td>${row.wing}</td><td><strong>${row.masterRoom}</strong></td>`;
                    masterBody.appendChild(trM);
                });

                const interval = setInterval(() => {
                    if (done) return;
                    timeLeft = Math.max(0, timeLeft - 0.1);
                    timerEl.textContent = `${timeLeft.toFixed(1)}s`;
                    if (timeLeft <= 0) {
                        done = true;
                        window.SBG.audio.sfxCitation();
                        msgEl.className = 'citation-banner err';
                        msgEl.textContent = 'Census audit timed out!';
                        const t = setTimeout(() => this.close({ outcome: 'failed' }), 900);
                        this.registerCleanup(() => clearTimeout(t));
                    }
                }, 100);
                this.registerCleanup(() => clearInterval(interval));
            }, onComplete);
        }

        // =====================================================================
        // 5. ID PHOTO SHOOT (WarioWare Timing / Aiming Micro-Game)
        // =====================================================================
        startPhotoShoot(patientName, onComplete) {
            this.open('photo', `📸 ID PHOTO SHOOT — ${patientName}`, (container) => {
                let triesLeft = 3;
                let done = false;
                let flashAlpha = 0;
                const startT = performance.now();
                const isErratic = this.host.state.resolve?.id === 'erratic';

                container.innerHTML = `
                    <div class="camera-stage">
                        <p style="margin:0;color:#d6d3ed;font-size:0.9rem;">
                            Click <strong>SNAP PHOTO</strong> (or press <span class="kbd">Space</span>) when the patient is <strong>CENTERED</strong> in the green box AND <strong>SMILING!</strong>
                        </p>
                        <canvas id="photo-canvas" width="460" height="270"></canvas>
                        <div style="display:flex;gap:12px;align-items:center;width:100%;max-width:460px;justify-content:space-between;">
                            <span id="ph-tries" style="font-family:var(--font-mono);font-size:0.84rem;color:#fbbf24;">Shots left: 3</span>
                            <button type="button" class="btn btn-primary" id="ph-snap" style="min-width:190px;font-size:1rem;">📸 SNAP PHOTO</button>
                        </div>
                        <div id="ph-status" class="citation-banner info" style="width:100%;max-width:460px;">Wait for center + big smile!</div>
                    </div>
                `;

                const canvas = container.querySelector('#photo-canvas');
                const ctx = canvas.getContext('2d');
                const snapBtn = container.querySelector('#ph-snap');
                const triesEl = container.querySelector('#ph-tries');
                const statusEl = container.querySelector('#ph-status');

                let currentCentered = false;
                let currentSmiling = false;
                let rafId = null;

                const drawFrame = (now) => {
                    const t = (now - startT) / 1000;
                    ctx.clearRect(0, 0, canvas.width, canvas.height);

                    // Backdrop
                    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
                    bg.addColorStop(0, '#1e293b');
                    bg.addColorStop(1, '#0f172a');
                    ctx.fillStyle = bg;
                    ctx.fillRect(0, 0, canvas.width, canvas.height);

                    // Patient horizontal drift + expression cycle
                    const speed = isErratic ? 2.4 : 1.7;
                    const faceX = canvas.width / 2 + Math.sin(t * speed) * 118;
                    const faceY = canvas.height / 2 + Math.cos(t * 2.1) * 14;

                    // Expression: 0..1.4 neutral, 1.4..2.8 SMILE, 2.8..3.4 blink/sneeze
                    const cycle = t % 3.4;
                    const expr = cycle >= 1.15 && cycle <= 2.65 ? 'smile' : (cycle > 2.95 ? 'blink' : 'neutral');

                    currentCentered = Math.abs(faceX - canvas.width / 2) <= 58;
                    currentSmiling = expr === 'smile';

                    // Shoulders
                    ctx.fillStyle = '#38bdf8';
                    ctx.beginPath();
                    ctx.ellipse(faceX, faceY + 82, 54, 42, 0, Math.PI, Math.PI * 2);
                    ctx.fill();

                    // Head
                    ctx.fillStyle = '#f3c69f';
                    ctx.beginPath();
                    ctx.arc(faceX, faceY, 44, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = '#7c4a2d';
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    // Hair
                    ctx.fillStyle = '#3b2820';
                    ctx.beginPath();
                    ctx.arc(faceX, faceY - 12, 44, Math.PI, Math.PI * 2);
                    ctx.fill();

                    // Eyes
                    ctx.fillStyle = '#1f1d2e';
                    if (expr === 'blink') {
                        ctx.fillRect(faceX - 20, faceY - 5, 12, 3);
                        ctx.fillRect(faceX + 8, faceY - 5, 12, 3);
                    } else {
                        ctx.beginPath();
                        ctx.arc(faceX - 14, faceY - 4, 4.5, 0, Math.PI * 2);
                        ctx.arc(faceX + 14, faceY - 4, 4.5, 0, Math.PI * 2);
                        ctx.fill();
                    }

                    // Mouth
                    ctx.strokeStyle = '#1f1d2e';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    if (expr === 'smile') {
                        ctx.fillStyle = '#fff';
                        ctx.arc(faceX, faceY + 10, 16, 0.1 * Math.PI, 0.9 * Math.PI);
                        ctx.closePath();
                        ctx.fill();
                        ctx.stroke();
                    } else if (expr === 'blink') {
                        ctx.arc(faceX, faceY + 18, 7, 0, Math.PI * 2);
                        ctx.stroke();
                    } else {
                        ctx.moveTo(faceX - 11, faceY + 15);
                        ctx.lineTo(faceX + 11, faceY + 15);
                        ctx.stroke();
                    }

                    // Center target reticle
                    const boxOk = currentCentered && currentSmiling;
                    ctx.strokeStyle = boxOk ? '#34d399' : (currentCentered ? '#fbbf24' : '#f87171');
                    ctx.lineWidth = boxOk ? 4 : 2.5;
                    ctx.strokeRect(canvas.width / 2 - 64, canvas.height / 2 - 66, 128, 132);

                    // HUD Badges inside viewfinder
                    ctx.font = 'bold 12px monospace';
                    ctx.fillStyle = currentCentered ? '#34d399' : '#94a3b8';
                    ctx.fillText(currentCentered ? '● CENTERED' : '○ OFF-CENTER', 14, 22);
                    ctx.fillStyle = currentSmiling ? '#34d399' : '#94a3b8';
                    ctx.fillText(currentSmiling ? '● SMILING!' : '○ NOT SMILING', 14, 40);

                    if (flashAlpha > 0) {
                        ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                        flashAlpha = Math.max(0, flashAlpha - 0.08);
                    }

                    if (!done) {
                        rafId = requestAnimationFrame(drawFrame);
                    }
                };

                rafId = requestAnimationFrame(drawFrame);
                this.registerCleanup(() => { if (rafId) cancelAnimationFrame(rafId); });

                const takeShot = () => {
                    if (done) return;
                    flashAlpha = 0.9;
                    window.SBG.audio.sfxCameraShutter();

                    if (currentCentered && currentSmiling) {
                        done = true;
                        snapBtn.disabled = true;
                        statusEl.className = 'citation-banner ok';
                        statusEl.textContent = 'PERFECT ID PHOTO! Patient officially added to Census!';
                        const t = setTimeout(() => this.close({ outcome: 'success' }), 850);
                        this.registerCleanup(() => clearTimeout(t));
                    } else {
                        triesLeft--;
                        triesEl.textContent = `Shots left: ${triesLeft}`;
                        const why = !currentCentered && !currentSmiling ? 'Off-center AND not smiling!'
                            : !currentCentered ? 'Patient wasn’t centered!' : 'Patient wasn’t smiling!';
                        if (triesLeft <= 0) {
                            done = true;
                            snapBtn.disabled = true;
                            this.host.adjustStress(8, null, true);
                            statusEl.className = 'citation-banner err';
                            statusEl.textContent = `Blurry photo accepted with penalty (+8 Stress).`;
                            const t = setTimeout(() => this.close({ outcome: 'sloppy' }), 950);
                            this.registerCleanup(() => clearTimeout(t));
                        } else {
                            statusEl.className = 'citation-banner err';
                            statusEl.textContent = `${why} Retake!`;
                        }
                    }
                };

                snapBtn.addEventListener('click', takeShot);
                const onSpace = (e) => {
                    if (e.code === 'Space') {
                        e.preventDefault();
                        takeShot();
                    }
                };
                window.addEventListener('keydown', onSpace);
                this.registerCleanup(() => window.removeEventListener('keydown', onSpace));
            }, onComplete);
        }

        // =====================================================================
        // 6. MURPHY'S LAW — PRINTER DIAGNOSE & REPAIR
        // =====================================================================
        startPrinterRepair(fault, onComplete) {
            this.open('printer', '🔧 MURPHY’S LAW — PRINTER TROUBLESHOOTING', (container) => {
                const renderDiagnosis = () => {
                    container.innerHTML = `
                        <div class="repair-box">
                            <div style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.12em;color:#fbbf24;font-weight:800;">Step 1: Diagnose the Hardware Failure</div>
                            <p style="font-size:1.05rem;margin:12px 0;color:#fecaca;font-weight:700;">⚠️ "${fault.symptom}"</p>
                            <div class="diagnosis-grid">
                                ${window.SBG.data.PRINTER_FAULTS.map(f => `
                                    <button type="button" class="diag-card" data-fault="${f.id}">${f.name}</button>
                                `).join('')}
                            </div>
                            <div id="pr-diag-msg" class="citation-banner info" style="margin-top:14px;">Select the correct diagnosis to begin repair.</div>
                        </div>
                    `;
                    const msgEl = container.querySelector('#pr-diag-msg');
                    container.querySelectorAll('.diag-card').forEach(btn => {
                        btn.addEventListener('click', () => {
                            if (btn.dataset.fault === fault.id) {
                                window.SBG.audio.sfxStampApprove();
                                renderRepairStep();
                            } else {
                                window.SBG.audio.sfxCitation();
                                this.host.adjustStress(6, null, true);
                                msgEl.className = 'citation-banner err';
                                msgEl.textContent = 'Wrong diagnosis (+6 Stress)! Re-read the symptom carefully.';
                                btn.disabled = true;
                            }
                        });
                    });
                };

                const renderRepairStep = () => {
                    if (fault.id === 'paper_jam') {
                        let pulls = 0;
                        const goal = 10;
                        let done = false;
                        container.innerHTML = `
                            <div class="repair-box">
                                <div style="font-size:0.8rem;text-transform:uppercase;color:#34d399;font-weight:800;">Step 2: Clear Paper Jam!</div>
                                <p style="margin:8px 0 14px;">${fault.hint}</p>
                                <div class="stress-track" style="max-width:400px;margin:0 auto 16px;height:26px;">
                                    <div id="jam-fill" style="height:100%;width:0%;background:linear-gradient(90deg,#fbbf24,#34d399);transition:width 0.08s;"></div>
                                </div>
                                <button type="button" class="btn btn-amber" id="jam-btn" style="font-size:1.1rem;padding:14px 30px;">📄 YANK PAPER! (Space / Click)</button>
                            </div>
                        `;
                        const fill = container.querySelector('#jam-fill');
                        const btn = container.querySelector('#jam-btn');
                        const slip = setInterval(() => {
                            if (done) return;
                            pulls = Math.max(0, pulls - 0.35);
                            fill.style.width = `${(pulls / goal) * 100}%`;
                        }, 180);
                        this.registerCleanup(() => clearInterval(slip));

                        const pull = () => {
                            if (done) return;
                            pulls++;
                            window.SBG.audio.sfxClick();
                            fill.style.width = `${Math.min(100, (pulls / goal) * 100)}%`;
                            if (pulls >= goal) {
                                done = true;
                                btn.disabled = true;
                                window.SBG.audio.sfxStampApprove();
                                const t = setTimeout(() => this.close({ outcome: 'success' }), 450);
                                this.registerCleanup(() => clearTimeout(t));
                            }
                        };
                        btn.addEventListener('click', pull);
                        const onKey = (e) => { if (e.code === 'Space') { e.preventDefault(); pull(); } };
                        window.addEventListener('keydown', onKey);
                        this.registerCleanup(() => window.removeEventListener('keydown', onKey));
                    } else if (fault.id === 'out_of_toner') {
                        let pos = 0;
                        let dir = 1;
                        let done = false;
                        const targetStart = 38;
                        const targetWidth = 24;

                        container.innerHTML = `
                            <div class="repair-box">
                                <div style="font-size:0.8rem;text-transform:uppercase;color:#34d399;font-weight:800;">Step 2: Slot New Toner Cartridge!</div>
                                <p style="margin:8px 0;">${fault.hint}</p>
                                <div class="toner-track">
                                    <div class="toner-target" style="left:${targetStart}%;width:${targetWidth}%;"></div>
                                    <div class="toner-cursor" id="toner-cur" style="left:0%;"></div>
                                </div>
                                <button type="button" class="btn btn-primary" id="toner-btn" style="font-size:1.05rem;padding:12px 28px;">⚡ SLOT CARTRIDGE (Space / Click)</button>
                                <div id="toner-msg" class="citation-banner info" style="margin-top:12px;">Hit right inside the green zone!</div>
                            </div>
                        `;
                        const curEl = container.querySelector('#toner-cur');
                        const btn = container.querySelector('#toner-btn');
                        const msgEl = container.querySelector('#toner-msg');

                        let rafId = null;
                        const tick = () => {
                            if (done) return;
                            pos += dir * 1.9;
                            if (pos >= 94) { pos = 94; dir = -1; }
                            if (pos <= 0) { pos = 0; dir = 1; }
                            curEl.style.left = `${pos}%`;
                            rafId = requestAnimationFrame(tick);
                        };
                        rafId = requestAnimationFrame(tick);
                        this.registerCleanup(() => { if (rafId) cancelAnimationFrame(rafId); });

                        const lock = () => {
                            if (done) return;
                            if (pos >= targetStart - 3 && pos <= targetStart + targetWidth) {
                                done = true;
                                btn.disabled = true;
                                window.SBG.audio.sfxStampApprove();
                                msgEl.className = 'citation-banner ok';
                                msgEl.textContent = 'Toner locked cleanly! Printer back online!';
                                const t = setTimeout(() => this.close({ outcome: 'success' }), 550);
                                this.registerCleanup(() => clearTimeout(t));
                            } else {
                                window.SBG.audio.sfxCitation();
                                this.host.adjustStress(5, null, true);
                                msgEl.className = 'citation-banner err';
                                msgEl.textContent = 'Missed the slot — toner dust everywhere! (+5 Stress) Try again!';
                            }
                        };
                        btn.addEventListener('click', lock);
                        const onKey = (e) => { if (e.code === 'Space') { e.preventDefault(); lock(); } };
                        window.addEventListener('keydown', onKey);
                        this.registerCleanup(() => window.removeEventListener('keydown', onKey));
                    } else {
                        // Faulty Thermistor: Steady-Hand Wire Conduit
                        let started = false;
                        let done = false;
                        container.innerHTML = `
                            <div class="repair-box">
                                <div style="font-size:0.8rem;text-transform:uppercase;color:#34d399;font-weight:800;">Step 2: Steady-Hand Thermistor Rewire</div>
                                <p style="margin:6px 0 12px;">Hover into <strong>START</strong>, then guide your pointer along the blue path to <strong>FIX</strong> without touching red walls!</p>
                                <canvas id="wire-canvas" width="460" height="170" style="border:2px solid #4c4a73;border-radius:10px;background:#2b1218;cursor:crosshair;max-width:100%;"></canvas>
                                <div id="wire-msg" class="citation-banner info" style="margin-top:10px;">Move pointer onto green START pad.</div>
                            </div>
                        `;
                        const canvas = container.querySelector('#wire-canvas');
                        const ctx = canvas.getContext('2d');
                        const msgEl = container.querySelector('#wire-msg');

                        const corridorY = (x) => 85 + Math.sin((x - 40) / 55) * 38;
                        const halfW = 24;

                        const drawTrack = (px, py) => {
                            ctx.fillStyle = '#3b151e';
                            ctx.fillRect(0, 0, canvas.width, canvas.height);

                            // Draw safe blue conduit
                            ctx.strokeStyle = '#38bdf8';
                            ctx.lineWidth = halfW * 2;
                            ctx.lineCap = 'round';
                            ctx.beginPath();
                            for (let x = 35; x <= 425; x += 6) {
                                const y = corridorY(x);
                                if (x === 35) ctx.moveTo(x, y);
                                else ctx.lineTo(x, y);
                            }
                            ctx.stroke();

                            // Center guide wire
                            ctx.strokeStyle = 'rgba(255,255,255,0.45)';
                            ctx.lineWidth = 2;
                            ctx.setLineDash([6, 6]);
                            ctx.stroke();
                            ctx.setLineDash([]);

                            // START pad
                            ctx.fillStyle = '#10b981';
                            ctx.beginPath();
                            ctx.arc(38, corridorY(38), 22, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.fillStyle = '#042f2e';
                            ctx.font = 'bold 11px sans-serif';
                            ctx.textAlign = 'center';
                            ctx.fillText('START', 38, corridorY(38) + 4);

                            // END pad
                            ctx.fillStyle = '#fbbf24';
                            ctx.beginPath();
                            ctx.arc(422, corridorY(422), 22, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.fillStyle = '#1f1404';
                            ctx.fillText('FIX', 422, corridorY(422) + 4);

                            if (started && px != null) {
                                ctx.fillStyle = '#fff';
                                ctx.beginPath();
                                ctx.arc(px, py, 7, 0, Math.PI * 2);
                                ctx.fill();
                            }
                        };

                        drawTrack(null, null);

                        canvas.addEventListener('pointermove', (e) => {
                            if (done) return;
                            const r = canvas.getBoundingClientRect();
                            const x = (e.clientX - r.left) * (canvas.width / r.width);
                            const y = (e.clientY - r.top) * (canvas.height / r.height);

                            if (!started) {
                                if (Math.hypot(x - 38, y - corridorY(38)) <= 24) {
                                    started = true;
                                    window.SBG.audio.sfxClick();
                                    msgEl.className = 'citation-banner info';
                                    msgEl.textContent = 'Steady hands... guide to the yellow FIX pad!';
                                }
                                drawTrack(x, y);
                                return;
                            }

                            drawTrack(x, y);

                            if (Math.hypot(x - 422, y - corridorY(422)) <= 24) {
                                done = true;
                                window.SBG.audio.sfxStampApprove();
                                msgEl.className = 'citation-banner ok';
                                msgEl.textContent = 'Thermistor calibrated! Printer back online!';
                                const t = setTimeout(() => this.close({ outcome: 'success' }), 550);
                                this.registerCleanup(() => clearTimeout(t));
                                return;
                            }

                            const dist = Math.abs(y - corridorY(x));
                            if (x < 16 || x > 445 || dist > halfW + 2) {
                                started = false;
                                window.SBG.audio.sfxCitation();
                                this.host.adjustStress(5, null, true);
                                msgEl.className = 'citation-banner err';
                                msgEl.textContent = 'ZAP! Touched the wall (+5 Stress). Return to START!';
                                drawTrack(null, null);
                            }
                        });
                    }
                };

                renderDiagnosis();
            }, onComplete);
        }
    }

    window.SBG.minigames = new MinigameManager();
})();
