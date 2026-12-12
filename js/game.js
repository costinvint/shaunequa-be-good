/* ==========================================================================
   Shaunequa Be Good — Core Office Engine, 2.5D Canvas Renderer & Loop
   ========================================================================== */
(function () {
    'use strict';

    window.SBG = window.SBG || {};

    const LOGICAL_W = 840;
    const LOGICAL_H = 560;
    const SAVE_KEY = 'sbg_save_v3';

    const STATIONS = [
        { id: 'printer',  name: 'PRINTER',    icon: '🖨️', x: 120, y: 108, w: 144, h: 86, accent: '#38bdf8' },
        { id: 'desk',     name: 'DESK',       icon: '💻', x: 716, y: 108, w: 152, h: 90, accent: '#a78bfa' },
        { id: 'server',   name: 'CENSUS',     icon: '🖥️', x: 120, y: 288, w: 140, h: 82, accent: '#fbbf24' },
        { id: 'clinical', name: 'CLINICAL',   icon: '🩺', x: 136, y: 462, w: 154, h: 84, accent: '#34d399' },
        { id: 'break',    name: 'BREAK ROOM', icon: '☕', x: 432, y: 462, w: 160, h: 84, accent: '#f472b6' },
        { id: 'supply',   name: 'SUPPLY',     icon: '📦', x: 716, y: 462, w: 144, h: 84, accent: '#fb923c' }
    ];

    class GameEngine {
        constructor() {
            this.canvas = null;
            this.ctx = null;
            this.save = this.loadSave();
            this.selectedWeekId = this.save.unlockedWeek;
            this.state = null;
            this.keys = {};
            this.hoverStationId = null;
            this.rafId = null;
            this.lastTs = 0;
            this.bannerTimer = null;
            this.resolveBannerTimer = null;
            this.floats = []; // floating +$55 / -5 Stress particles on canvas
        }

        loadSave() {
            try {
                const raw = localStorage.getItem(SAVE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    return {
                        unlockedWeek: Math.min(4, Math.max(1, parsed.unlockedWeek || 1)),
                        cash: Math.max(0, parsed.cash || 0),
                        upgrades: parsed.upgrades || {},
                        bestAdmissions: parsed.bestAdmissions || 0
                    };
                }
            } catch (_) {}
            return { unlockedWeek: 1, cash: 0, upgrades: {}, bestAdmissions: 0 };
        }

        persistSave() {
            try {
                localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
            } catch (_) {}
        }

        init() {
            this.canvas = document.getElementById('office-canvas');
            this.ctx = this.canvas.getContext('2d');

            window.SBG.minigames.init(this);
            this.bindUI();
            this.resizeCanvas();
            window.addEventListener('resize', () => this.resizeCanvas());

            // Create initial idle state so canvas renders nicely behind Welcome dialog
            this.createShiftState(this.selectedWeekId);
            this.state.phase = 'menu';
            this.renderOffice(0);
            this.openWelcomeModal();

            this.lastTs = performance.now();
            const loop = (ts) => {
                const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
                this.lastTs = ts;
                this.update(dt, ts / 1000);
                this.renderOffice(ts / 1000);
                this.rafId = requestAnimationFrame(loop);
            };
            this.rafId = requestAnimationFrame(loop);
        }

        resizeCanvas() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            this.canvas.width = LOGICAL_W * dpr;
            this.canvas.height = LOGICAL_H * dpr;
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        bindUI() {
            // Canvas pointer movement & click
            const toLogical = (e) => {
                const r = this.canvas.getBoundingClientRect();
                return {
                    x: ((e.clientX - r.left) / r.width) * LOGICAL_W,
                    y: ((e.clientY - r.top) / r.height) * LOGICAL_H
                };
            };

            this.canvas.addEventListener('pointermove', (e) => {
                if (!this.state || this.state.phase !== 'playing') return;
                const pt = toLogical(e);
                const st = this.findStationAt(pt.x, pt.y);
                this.hoverStationId = st ? st.id : null;
                this.canvas.style.cursor = st ? 'pointer' : 'default';
            });

            this.canvas.addEventListener('pointerdown', (e) => {
                if (!this.state || this.state.phase !== 'playing' || window.SBG.minigames.active) return;
                window.SBG.audio.ensureContext();
                const pt = toLogical(e);
                const st = this.findStationAt(pt.x, pt.y);
                if (st) {
                    window.SBG.audio.sfxClick();
                    this.commandMoveToStation(st);
                } else {
                    // Walk to clicked floor spot
                    this.state.player.isResting = false;
                    this.state.player.targetStation = null;
                    this.state.player.waypoints = this.computePath(this.state.player.x, this.state.player.y, pt.x, pt.y);
                }
            });

            // Keyboard movement + Space/E interact + Escape pause
            window.addEventListener('keydown', (e) => {
                this.keys[e.code] = true;
                if (!this.state || this.state.phase !== 'playing' || window.SBG.minigames.active) return;

                if (e.code === 'Space' || e.code === 'KeyE') {
                    const near = this.findNearestStation(this.state.player.x, this.state.player.y, 115);
                    if (near) {
                        e.preventDefault();
                        this.interactWithStation(near.id);
                    }
                } else if (e.code === 'KeyP') {
                    this.togglePause();
                }
            });
            window.addEventListener('keyup', (e) => {
                this.keys[e.code] = false;
            });

            // Top HUD buttons
            document.getElementById('mute-btn').addEventListener('click', (e) => {
                const muted = window.SBG.audio.toggleMute();
                e.currentTarget.textContent = muted ? '🔇 Muted' : '🔊 Sound';
            });

            document.getElementById('pause-btn').addEventListener('click', () => this.togglePause());
            document.getElementById('menu-btn').addEventListener('click', () => {
                window.SBG.audio.stopMusic();
                this.state.phase = 'menu';
                this.openWelcomeModal();
            });

            // Welcome modal
            document.getElementById('start-shift-btn').addEventListener('click', () => {
                window.SBG.audio.ensureContext();
                window.SBG.audio.sfxClick();
                document.getElementById('welcome-dialog').close();
                this.startShift(this.selectedWeekId);
            });

            document.getElementById('reset-save-btn').addEventListener('click', () => {
                this.save = { unlockedWeek: 1, cash: 0, upgrades: {}, bestAdmissions: 0 };
                this.selectedWeekId = 1;
                this.persistSave();
                this.renderWelcomeWeeks();
            });

            // Pause modal (also resume cleanly if closed via Escape)
            const pauseDlg = document.getElementById('pause-dialog');
            document.getElementById('resume-btn').addEventListener('click', () => this.togglePause());
            pauseDlg.addEventListener('close', () => {
                if (this.state && this.state.phase === 'paused') {
                    this.state.phase = 'playing';
                }
            });

            // Safari fallback for closedby="none" dialogs
            ['welcome-dialog', 'summary-dialog', 'gameover-dialog'].forEach(id => {
                document.getElementById(id).addEventListener('cancel', (e) => e.preventDefault());
            });

            // Game Over modal
            document.getElementById('retry-shift-btn').addEventListener('click', () => {
                document.getElementById('gameover-dialog').close();
                this.startShift(this.state.week.id);
            });
            document.getElementById('gameover-menu-btn').addEventListener('click', () => {
                document.getElementById('gameover-dialog').close();
                this.openWelcomeModal();
            });

            // Day Complete / Upgrade Store modal
            document.getElementById('next-week-btn').addEventListener('click', () => {
                document.getElementById('summary-dialog').close();
                const nextId = Math.min(4, this.state.week.id + 1);
                this.selectedWeekId = nextId;
                this.startShift(nextId);
            });
            document.getElementById('replay-week-btn').addEventListener('click', () => {
                document.getElementById('summary-dialog').close();
                this.startShift(this.state.week.id);
            });
        }

        // =====================================================================
        // SHIFT LIFECYCLE & STATE
        // =====================================================================
        createShiftState(weekId) {
            const week = window.SBG.data.WEEKS.find(w => w.id === weekId) || window.SBG.data.WEEKS[0];
            const up = this.save.upgrades;
            const maxSupplies = up.bulkSupplies ? 16 : 8;

            this.state = {
                phase: 'playing', // 'menu' | 'playing' | 'paused' | 'ended'
                week,
                upgrades: { ...up },
                timeRemaining: week.shiftSeconds,
                elapsed: 0,
                admissions: 0,
                denialsCaught: 0,
                shiftCash: 0,
                stress: up.deskPlant ? 0 : 10,
                resolve: null, // { type: 'affliction'|'virtue', id, name, timer }
                resolveTriggeredAt100: false,
                bulletTimeTimer: 0,
                hazardFreezeTimer: 0,

                player: {
                    x: 420,
                    y: 280,
                    vx: 0,
                    vy: 0,
                    facing: 1,
                    walkPhase: 0,
                    waypoints: [],
                    targetStation: null,
                    isResting: false,
                    actionTimer: 0,
                    actionDuration: 0,
                    actionLabel: '',
                    actionCallback: null,
                    carrying: null // null | { type:'supplies' } | { type:'referral', task }
                },

                printer: {
                    paper: maxSupplies,
                    toner: maxSupplies,
                    maxSupplies,
                    isBroken: false,
                    fault: null,
                    queue: []
                },

                phone: {
                    isRinging: false,
                    timer: week.phoneInterval * 0.65,
                    ringDuration: 0
                },

                census: {
                    isAlert: false,
                    timer: week.censusInterval * 0.75
                },

                fireAlarm: {
                    active: false,
                    duration: 0,
                    timer: week.fireAlarmInterval || 9999
                },

                inspector: week.hasInspector ? {
                    x: 280,
                    y: 200,
                    patrolIdx: 0,
                    angle: 0,
                    citeCooldown: 0,
                    waypoints: [
                        { x: 255, y: 140 },
                        { x: 255, y: 380 },
                        { x: 585, y: 380 },
                        { x: 585, y: 140 }
                    ]
                } : null,

                timers: {
                    nextReferral: 3.5,
                    nextPrinterBreak: week.printerBreakInterval,
                    nextMltss: week.mltssInterval || 9999
                },

                tasks: [],
                taskIdSeq: 1
            };

            this.floats = [];
            this.updateHudDOM();
            this.updateTaskPanelDOM();
            this.applySanityVisuals();
        }

        startShift(weekId) {
            this.createShiftState(weekId);
            this.state.phase = 'playing';
            window.SBG.audio.setStress(this.state.stress);
            window.SBG.audio.startMusic();
            this.showBanner(`${this.state.week.code}: ${this.state.week.title} — Hit ${this.state.week.quota} Admissions!`, 'info', 3.5);
        }

        togglePause() {
            if (!this.state || (this.state.phase !== 'playing' && this.state.phase !== 'paused')) return;
            const dlg = document.getElementById('pause-dialog');
            if (this.state.phase === 'playing') {
                this.state.phase = 'paused';
                if (!dlg.open) dlg.showModal();
            } else {
                this.state.phase = 'playing';
                if (dlg.open) dlg.close();
            }
        }

        // =====================================================================
        // OBSTACLES & PATHFINDING
        // =====================================================================
        getActiveObstacles() {
            const obs = [];
            if (!this.state) return obs;
            if (this.state.week.hasRenovation) {
                obs.push({
                    kind: 'renovation',
                    x: 342, y: 118, w: 162, h: 185,
                    label: '🚧 RENOVATION ZONE'
                });
            }
            if (this.state.fireAlarm.active) {
                obs.push({
                    kind: 'firedoor',
                    x: 392, y: 36, w: 60, h: 266,
                    label: '🔥 FIRE DOOR'
                });
            }
            return obs;
        }

        pointHitsObstacle(x, y, pad = 16) {
            for (const o of this.getActiveObstacles()) {
                if (x >= o.x - pad && x <= o.x + o.w + pad && y >= o.y - pad && y <= o.y + o.h + pad) {
                    return o;
                }
            }
            return null;
        }

        segmentCrossesRect(x1, y1, x2, y2, r, pad = 14) {
            const steps = 16;
            for (let i = 1; i < steps; i++) {
                const t = i / steps;
                const px = x1 + (x2 - x1) * t;
                const py = y1 + (y2 - y1) * t;
                if (px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad) {
                    return true;
                }
            }
            return false;
        }

        computePath(sx, sy, tx, ty) {
            const obs = this.getActiveObstacles();
            const blocked = obs.some(o => this.segmentCrossesRect(sx, sy, tx, ty, o, 14));
            if (!blocked) {
                return [{ x: tx, y: ty }];
            }
            // Route cleanly underneath the central barrier (y = 345)
            const detourY = 348;
            const mid1X = sx < 422 ? 275 : 565;
            const mid2X = tx < 422 ? 275 : 565;
            const pts = [];
            if (Math.abs(sy - detourY) > 25) pts.push({ x: mid1X, y: detourY });
            if (mid1X !== mid2X) pts.push({ x: mid2X, y: detourY });
            pts.push({ x: tx, y: ty });
            return pts;
        }

        findStationAt(x, y) {
            return STATIONS.find(s =>
                x >= s.x - s.w / 2 - 8 && x <= s.x + s.w / 2 + 8 &&
                y >= s.y - s.h / 2 - 8 && y <= s.y + s.h / 2 + 8
            ) || null;
        }

        findNearestStation(x, y, maxDist) {
            let best = null;
            let bestD = maxDist;
            for (const s of STATIONS) {
                const d = Math.hypot(x - s.x, y - s.y);
                if (d < bestD) {
                    bestD = d;
                    best = s;
                }
            }
            return best;
        }

        commandMoveToStation(station) {
            const p = this.state.player;
            p.isResting = false;
            p.actionTimer = 0;
            p.actionCallback = null;
            p.targetStation = station.id;

            // Stand just in front/beside the station center
            const goalX = station.x;
            const goalY = station.y < 200 ? station.y + 52 : (station.y > 400 ? station.y - 52 : station.y + 4);
            p.waypoints = this.computePath(p.x, p.y, goalX, goalY);
        }

        // =====================================================================
        // MAIN UPDATE TICK
        // =====================================================================
        update(dt, nowSec) {
            if (!this.state || this.state.phase !== 'playing') return;

            const s = this.state;
            // Focused Virtue slows world timers to 35% (bullet-time!)
            const worldScale = s.bulletTimeTimer > 0 ? 0.35 : 1.0;
            // While inside a mini-game, world keeps running (Among Us "eyes off surroundings" pillar!)
            // Slightly softened to 0.72x so players can read documents fairly without instant unfair wipes.
            const mgScale = window.SBG.minigames.active ? 0.72 : 1.0;
            const simDt = dt * worldScale * mgScale;

            s.elapsed += simDt;
            s.timeRemaining = Math.max(0, s.timeRemaining - simDt);

            if (s.bulletTimeTimer > 0) s.bulletTimeTimer = Math.max(0, s.bulletTimeTimer - dt);
            if (s.hazardFreezeTimer > 0) s.hazardFreezeTimer = Math.max(0, s.hazardFreezeTimer - dt);

            if (s.resolve && s.resolve.timer > 0) {
                s.resolve.timer = Math.max(0, s.resolve.timer - dt);
                if (s.resolve.timer <= 0 && s.resolve.type === 'virtue') {
                    s.resolve = null;
                }
            }

            // Update floating canvas texts
            for (let i = this.floats.length - 1; i >= 0; i--) {
                this.floats[i].y -= 28 * dt;
                this.floats[i].life -= dt;
                if (this.floats[i].life <= 0) this.floats.splice(i, 1);
            }

            // 1. Player Movement & Station Actions (only when not inside a mini-game)
            if (!window.SBG.minigames.active) {
                this.updatePlayer(dt);
            }

            // 2. Spawners & Environmental Hazards
            if (s.hazardFreezeTimer <= 0) {
                this.updateHazardsAndSpawners(simDt);
            }

            // 3. Week 4 JCAHO Inspector Patrol
            if (s.inspector) {
                this.updateInspector(simDt);
            }

            // 4. Passive Stress & Break Room Recovery
            this.updateStressTick(simDt, dt);

            // 5. Check Shift End
            if (s.timeRemaining <= 0) {
                this.endShift(s.admissions >= s.week.quota);
                return;
            }

            // 6. Sync UI
            this.updateHudDOM();
            this.updateTaskPanelDOM();
            if (window.SBG.minigames.active) {
                window.SBG.minigames.syncHud(s.stress, this.getLiveBackgroundAlert());
            }
        }

        updatePlayer(dt) {
            const s = this.state;
            const p = s.player;

            // Timed in-world action (e.g. printing or grabbing supplies)
            if (p.actionCallback) {
                p.actionTimer += dt;
                if (p.actionTimer >= p.actionDuration) {
                    const cb = p.actionCallback;
                    p.actionCallback = null;
                    p.actionTimer = 0;
                    p.actionDuration = 0;
                    p.actionLabel = '';
                    cb();
                }
                return;
            }

            let speed = s.upgrades.comfySneakers ? 290 : 225;
            if (s.resolve && s.resolve.id === 'hopeless') speed *= 0.6;

            // Manual WASD / Arrow movement cancels waypoint autopilot
            let mx = 0, my = 0;
            if (this.keys.KeyW || this.keys.ArrowUp) my -= 1;
            if (this.keys.KeyS || this.keys.ArrowDown) my += 1;
            if (this.keys.KeyA || this.keys.ArrowLeft) mx -= 1;
            if (this.keys.KeyD || this.keys.ArrowRight) mx += 1;

            if (mx !== 0 || my !== 0) {
                p.isResting = false;
                p.waypoints = [];
                p.targetStation = null;
                const len = Math.hypot(mx, my);
                const nx = Math.max(36, Math.min(LOGICAL_W - 36, p.x + (mx / len) * speed * dt));
                const ny = Math.max(40, Math.min(LOGICAL_H - 36, p.y + (my / len) * speed * dt));
                if (!this.pointHitsObstacle(nx, p.y)) p.x = nx;
                if (!this.pointHitsObstacle(p.x, ny)) p.y = ny;
                if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
                p.walkPhase += dt * 13;
                return;
            }

            // Follow click waypoints
            if (p.waypoints.length > 0) {
                const wp = p.waypoints[0];
                const dx = wp.x - p.x;
                const dy = wp.y - p.y;
                const dist = Math.hypot(dx, dy);
                if (dist <= speed * dt + 4) {
                    p.x = wp.x;
                    p.y = wp.y;
                    p.waypoints.shift();
                    if (p.waypoints.length === 0 && p.targetStation) {
                        const target = p.targetStation;
                        p.targetStation = null;
                        this.interactWithStation(target);
                    }
                } else {
                    const stepX = (dx / dist) * speed * dt;
                    const stepY = (dy / dist) * speed * dt;
                    const nx = p.x + stepX;
                    const ny = p.y + stepY;
                    // Re-route cleanly if a fire door just slammed in front
                    if (this.pointHitsObstacle(nx, ny, 10)) {
                        const finalWp = p.waypoints[p.waypoints.length - 1];
                        p.waypoints = this.computePath(p.x, p.y, finalWp.x, finalWp.y);
                    } else {
                        p.x = nx;
                        p.y = ny;
                    }
                    if (Math.abs(dx) > 2) p.facing = dx > 0 ? 1 : -1;
                    p.walkPhase += dt * 13;
                }
            }
        }

        updateHazardsAndSpawners(dt) {
            const s = this.state;

            // Spawn regular referrals into Printer queue
            s.timers.nextReferral -= dt;
            if (s.timers.nextReferral <= 0) {
                s.timers.nextReferral = s.week.referralInterval;
                if (s.printer.queue.length < 4) {
                    this.spawnReferral(false);
                }
            }

            // Spawn rare MLTSS Boss referral (Weeks 3-4)
            if (s.week.mltssInterval) {
                s.timers.nextMltss -= dt;
                if (s.timers.nextMltss <= 0) {
                    s.timers.nextMltss = s.week.mltssInterval;
                    const hasMltss = s.tasks.some(t => t.isMLTSS && t.state !== 'done');
                    if (!hasMltss && s.printer.queue.length < 4) {
                        this.spawnReferral(true);
                    }
                }
            }

            // Dreaded Phone Call
            if (!s.phone.isRinging) {
                s.phone.timer -= dt;
                if (s.phone.timer <= 0) {
                    s.phone.isRinging = true;
                    s.phone.ringDuration = 0;
                    window.SBG.audio.sfxPhoneRing(false);
                    this.showBanner('📞 DREADED PHONE CALL RINGING AT DESK!', 'danger', 3.0);
                }
            } else {
                s.phone.ringDuration += dt;
                if (Math.floor(s.phone.ringDuration) % 4 === 0 && (s.phone.ringDuration % 1) < dt) {
                    window.SBG.audio.sfxPhoneRing(false);
                }
            }

            // Printer Breakdown ("Murphy's Law")
            if (!s.printer.isBroken) {
                s.timers.nextPrinterBreak -= dt;
                if (s.timers.nextPrinterBreak <= 0) {
                    const failChance = s.upgrades.turboPrinter ? 0.55 : 0.85;
                    s.timers.nextPrinterBreak = s.week.printerBreakInterval;
                    if (Math.random() < failChance) {
                        s.printer.isBroken = true;
                        s.printer.fault = window.SBG.data.pick(window.SBG.data.PRINTER_FAULTS);
                        window.SBG.audio.sfxPrinterBreak();
                        this.showBanner(`⚡ PRINTER WENT DOWN! Diagnose & Repair at Printer!`, 'danger', 3.5);
                    }
                }
            }

            // Census Alert
            if (!s.census.isAlert) {
                s.census.timer -= dt;
                if (s.census.timer <= 0) {
                    s.census.isAlert = true;
                    window.SBG.audio.sfxClick();
                    this.showBanner('🖥️ CENSUS DISCREPANCY ALERT — Check Server Room for Bonus!', 'info', 3.0);
                }
            }

            // Fire Alarm Hazard (Weeks 3-4)
            if (s.week.fireAlarmInterval) {
                if (!s.fireAlarm.active) {
                    s.fireAlarm.timer -= dt;
                    if (s.fireAlarm.timer <= 0) {
                        s.fireAlarm.active = true;
                        s.fireAlarm.duration = 14;
                        s.fireAlarm.timer = s.week.fireAlarmInterval;
                        this.adjustStress(10, '🔥 FIRE ALARM! Fire doors sealed (+10 Stress)');
                        window.SBG.audio.startAlarm();
                        document.getElementById('fire-alarm-overlay').classList.add('active');
                    }
                } else {
                    s.fireAlarm.duration -= dt;
                    if (s.fireAlarm.duration <= 0) {
                        s.fireAlarm.active = false;
                        window.SBG.audio.stopAlarm();
                        document.getElementById('fire-alarm-overlay').classList.remove('active');
                        this.showBanner('Fire Alarm cleared — Fire doors reopened!', 'success', 2.2);
                    }
                }
            }
        }

        updateInspector(dt) {
            const s = this.state;
            const ins = s.inspector;
            const target = ins.waypoints[ins.patrolIdx];
            const dx = target.x - ins.x;
            const dy = target.y - ins.y;
            const dist = Math.hypot(dx, dy);
            const speed = 72;

            if (dist < 6) {
                ins.patrolIdx = (ins.patrolIdx + 1) % ins.waypoints.length;
            } else {
                ins.x += (dx / dist) * speed * dt;
                ins.y += (dy / dist) * speed * dt;
                ins.angle = Math.atan2(dy, dx);
            }

            if (ins.citeCooldown > 0) {
                ins.citeCooldown -= dt;
                return;
            }

            // Check if Inspector is near the Printer and spots a violation
            const printerSt = STATIONS[0];
            const distToPrinter = Math.hypot(ins.x - printerSt.x, ins.y - printerSt.y);
            const hasPrinterViolation = s.printer.isBroken || s.printer.queue.length >= 3 || s.printer.paper === 0;
            if (distToPrinter < 185 && hasPrinterViolation) {
                ins.citeCooldown = 14;
                window.SBG.audio.sfxCitation();
                this.adjustStress(16, '🕵️ JCAHO INSPECTOR SPOTTED A PRINTER HAZARD! (+16 Stress)');
                this.addFloat(ins.x, ins.y - 24, 'JCAHO CITATION!', '#f87171');
            }
        }

        updateStressTick(simDt, realDt) {
            const s = this.state;

            // Break Room recovery!
            if (s.player.isResting && !window.SBG.minigames.active) {
                const healRate = s.upgrades.espressoMachine ? 15.5 : 9.5;
                s.stress = Math.max(0, s.stress - healRate * realDt);
                if (Math.random() < realDt * 1.4) {
                    this.addFloat(s.player.x, s.player.y - 26, '☕ -Cool', '#34d399');
                }
                if (s.stress < 80 && s.resolve && s.resolve.type === 'affliction') {
                    s.resolve = null;
                    s.resolveTriggeredAt100 = false;
                    this.showBanner('Deep breath worked — Affliction cleared!', 'success', 2.5);
                }
            } else {
                // Passive ambient stressors (Darkest Dungeon low-torch analogue)
                let passive = 0;
                if (s.phone.isRinging) passive += 2.1;
                if (s.printer.isBroken) passive += 1.6;
                if (s.printer.queue.length >= 3) passive += 1.2;
                if (s.fireAlarm.active) passive += 1.4;
                if (s.resolve && s.resolve.id === 'furious') passive += 1.1;

                if (passive > 0) {
                    const mult = s.upgrades.ergoChair ? 0.75 : 1.0;
                    this.adjustStress(passive * mult * simDt, null, true);
                }
            }

            window.SBG.audio.setStress(s.stress);
            this.applySanityVisuals();
        }

        // =====================================================================
        // STRESS, RESOLVE TEST & HEART ATTACK
        // =====================================================================
        adjustStress(delta, bannerReason = null, silent = false) {
            const s = this.state;
            if (!s || s.phase !== 'playing') return;

            let amount = delta;
            if (amount > 0 && s.upgrades.ergoChair) {
                amount *= 0.75;
            }
            s.stress = Math.max(0, Math.min(200, s.stress + amount));

            if (bannerReason && !silent) {
                this.showBanner(bannerReason, amount > 0 ? 'danger' : 'success', 2.8);
            }

            if (s.stress < 75) {
                s.resolveTriggeredAt100 = false;
            }

            // Crossing 100 -> RESOLVE TEST!
            if (s.stress >= 100 && !s.resolveTriggeredAt100) {
                s.resolveTriggeredAt100 = true;
                this.triggerResolveTest();
            }

            // Reaching 200 -> HEART ATTACK!
            if (s.stress >= 200) {
                this.triggerHeartAttack();
            }
        }

        triggerResolveTest() {
            const s = this.state;
            const virtueChance = s.upgrades.powerBlazer ? 0.45 : 0.25;
            const isVirtue = Math.random() < virtueChance;

            if (isVirtue) {
                const v = window.SBG.data.pick(window.SBG.data.VIRTUES);
                s.resolve = { type: 'virtue', id: v.id, name: v.name, timer: 16 };
                window.SBG.audio.sfxResolveVirtue();

                if (v.id === 'focused') {
                    s.bulletTimeTimer = 14;
                    s.stress = 55;
                } else if (v.id === 'heroic') {
                    s.hazardFreezeTimer = 8;
                    s.stress = 45;
                    this.awardCash(35);
                } else if (v.id === 'one_call_close') {
                    s.stress = 55;
                }
                this.showResolveOverlay('virtue', `SHAUNEQUA BE GOOD: ${v.name}!`, v.desc);
            } else {
                const a = window.SBG.data.pick(window.SBG.data.AFFLICTIONS);
                s.resolve = { type: 'affliction', id: a.id, name: a.name, timer: 25 };
                window.SBG.audio.sfxResolveAffliction();
                this.showResolveOverlay('affliction', `SHE LOSES IT: ${a.name}!`, a.desc);
            }
        }

        consumeOneCallClose() {
            const s = this.state;
            s.phone.isRinging = false;
            s.phone.timer = s.week.phoneInterval;
            s.resolve = null;
            this.showBanner('✨ ONE-CALL-CLOSE! Caller instantly charmed & resolved!', 'success', 3.0);
        }

        consumeFuriousSlam() {
            const s = this.state;
            s.phone.isRinging = false;
            s.phone.timer = s.week.phoneInterval * 0.8;
            this.adjustStress(12, '💢 FURIOUS! Shaunequa slammed the phone down! (+12 Stress)');
        }

        triggerHeartAttack() {
            const s = this.state;
            s.phase = 'ended';
            window.SBG.audio.stopMusic();
            window.SBG.audio.sfxResolveAffliction();
            if (window.SBG.minigames.active) {
                window.SBG.minigames.close({ outcome: 'gameover' });
            }
            document.getElementById('fire-alarm-overlay').classList.remove('active');
            document.getElementById('go-title').textContent = '💔 HEART ATTACK — BREAKING POINT';
            document.getElementById('go-desc').textContent =
                `Shaunequa’s stress hit 200% while Afflicted and she collapsed at her desk! You completed ${s.admissions}/${s.week.quota} admissions.`;
            document.getElementById('gameover-dialog').showModal();
        }

        // =====================================================================
        // REFERRALS & STATION INTERACTIONS
        // =====================================================================
        spawnReferral(isMLTSS) {
            const s = this.state;
            const packet = window.SBG.data.generatePatientPacket(s.week, isMLTSS);
            const task = {
                id: s.taskIdSeq++,
                patientName: packet.fileName,
                packet,
                isMLTSS,
                state: 'queued', // queued -> carry_to_desk -> booking -> photo -> done
                mltssStage: 1
            };
            s.tasks.push(task);
            s.printer.queue.push(task);
            window.SBG.audio.sfxPrint();

            if (isMLTSS) {
                this.showBanner(`💀 MLTSS BOSS REFERRAL IN PRINTER! Worth +5 Admissions & $150!`, 'boss', 3.6);
            } else {
                this.addFloat(STATIONS[0].x, STATIONS[0].y - 38, '+1 Referral', '#38bdf8');
            }
        }

        interactWithStation(stationId) {
            const s = this.state;
            const p = s.player;
            p.isResting = false;

            if (stationId === 'printer') {
                this._interactPrinter();
            } else if (stationId === 'desk') {
                this._interactDesk();
            } else if (stationId === 'server') {
                this._interactServer();
            } else if (stationId === 'clinical') {
                this._interactClinical();
            } else if (stationId === 'supply') {
                this._interactSupply();
            } else if (stationId === 'break') {
                p.isResting = true;
                window.SBG.audio.sfxCoffeeSip();
                this.showBanner('☕ Sipping coffee in Break Room... Draining Stress while clocks tick!', 'success', 2.4);
            }
        }

        _interactPrinter() {
            const s = this.state;
            const p = s.player;

            // 1. Delivering supplies?
            if (p.carrying && p.carrying.type === 'supplies') {
                const dur = s.upgrades.turboPrinter ? 0.5 : 1.0;
                p.actionLabel = 'Restocking...';
                p.actionDuration = dur;
                p.actionTimer = 0;
                p.actionCallback = () => {
                    s.printer.paper = s.printer.maxSupplies;
                    s.printer.toner = s.printer.maxSupplies;
                    p.carrying = null;
                    window.SBG.audio.sfxStampApprove();
                    this.addFloat(STATIONS[0].x, STATIONS[0].y - 36, 'RESTOCKED!', '#34d399');
                    this.showBanner('Printer restocked with fresh Paper & Toner!', 'success', 2.0);
                };
                return;
            }

            // 2. Printer broken -> Murphy's Law Diagnose & Repair
            if (s.printer.isBroken) {
                window.SBG.minigames.startPrinterRepair(s.printer.fault, (res) => {
                    if (res.outcome === 'success') {
                        s.printer.isBroken = false;
                        s.printer.fault = null;
                        this.adjustStress(-6, '🔧 Printer repaired! (-6 Stress)');
                        this.addFloat(STATIONS[0].x, STATIONS[0].y - 36, 'FIXED!', '#34d399');
                    }
                });
                return;
            }

            // 3. Out of paper or toner?
            if (s.printer.paper <= 0 || s.printer.toner <= 0) {
                window.SBG.audio.sfxCitation();
                this.showBanner('Printer out of Paper/Toner! Run to Supply Closet (bottom-right)!', 'danger', 2.5);
                return;
            }

            // 4. Already carrying a referral?
            if (p.carrying) {
                this.showBanner('Finish your current referral before grabbing another!', 'info', 2.0);
                return;
            }

            // 5. Collect next referral from Printer queue
            if (s.printer.queue.length === 0) {
                this.showBanner('Print queue is empty — check Desk, Census, or grab coffee!', 'info', 2.0);
                return;
            }

            const dur = s.upgrades.turboPrinter ? 0.55 : 1.1;
            p.actionLabel = 'Printing...';
            p.actionDuration = dur;
            p.actionTimer = 0;
            p.actionCallback = () => {
                const task = s.printer.queue.shift();
                s.printer.paper = Math.max(0, s.printer.paper - 1);
                s.printer.toner = Math.max(0, s.printer.toner - 1);
                task.state = 'carry_to_desk';
                p.carrying = { type: 'referral', task };
                window.SBG.audio.sfxPrint();
                this.showBanner(
                    task.isMLTSS
                        ? '💀 Grabbed MLTSS BOSS packet! Take it to your Desk!'
                        : `📄 Collected ${task.patientName}’s referral — take it to your Desk!`,
                    task.isMLTSS ? 'boss' : 'info',
                    2.6
                );
            };
        }

        _interactDesk() {
            const s = this.state;
            const p = s.player;

            // Priority 1: If phone is ringing and player isn't mid-booking, answer phone (or let them answer phone first!)
            if (s.phone.isRinging && (!p.carrying || p.carrying.task?.state !== 'booking')) {
                window.SBG.minigames.startPhoneCall({ isMLTSS: false }, (res) => {
                    if (res.outcome === 'success') {
                        s.phone.isRinging = false;
                        s.phone.timer = s.week.phoneInterval;
                        this.awardCash(20);
                        this.adjustStress(-7, '📞 Phone call handled like a pro! (+$20, -7 Stress)');
                    } else if (res.outcome === 'furious_slam') {
                        // Already handled in consumeFuriousSlam
                    }
                });
                return;
            }

            // Priority 2: Carrying referral to verify or book
            if (p.carrying && p.carrying.type === 'referral') {
                const task = p.carrying.task;

                if (task.state === 'carry_to_desk') {
                    window.SBG.minigames.startDocumentVerification(task.packet, s.week, (res) => {
                        if (res.outcome === 'aborted') return;

                        if (task.isMLTSS) {
                            this._handleMltssAfterVerify(task, res);
                            return;
                        }

                        if (res.outcome === 'approved_ok') {
                            task.state = 'booking';
                            this.adjustStress(-4, null, true);
                            this.showBanner('✓ Verified! Launching Admission Booking Calendar...', 'success', 2.0);
                            setTimeout(() => {
                                if (this.state.phase === 'playing' && !window.SBG.minigames.active) {
                                    this._launchBookingForTask(task);
                                }
                            }, 350);
                        } else if (res.outcome === 'denied_ok') {
                            task.state = 'done';
                            p.carrying = null;
                            s.admissions += 1;
                            s.denialsCaught += 1;
                            this.awardCash(35);
                            this.adjustStress(-6, '🛡️ Bad referral caught & Denied! (+1 Quota, +$35, -6 Stress)');
                            this.addFloat(STATIONS[1].x, STATIONS[1].y - 36, '+$35 CAUGHT!', '#34d399');
                        } else {
                            // Failed verification: file rejected with citation
                            task.state = 'done';
                            p.carrying = null;
                            this.showBanner('Verification citation issued — packet discarded.', 'danger', 2.4);
                        }
                    });
                    return;
                }

                if (task.state === 'booking') {
                    this._launchBookingForTask(task);
                    return;
                }

                if (task.state === 'photo') {
                    this.showBanner('Already booked! Take the patient to CLINICAL (bottom-left) for ID Photo!', 'info', 2.4);
                    return;
                }
            }

            this.showBanner('Grab a Referral from the Printer first (or answer ringing calls here)!', 'info', 2.2);
        }

        _handleMltssAfterVerify(task, res) {
            const s = this.state;
            const p = s.player;

            if (res.outcome === 'denied_ok') {
                // Caught dual-eligible fraud/ineligibility cleanly!
                task.state = 'done';
                p.carrying = null;
                s.admissions += 3;
                this.awardCash(95);
                this.adjustStress(-10, '💀 MLTSS Compliance Trap Caught! (+3 Quota, +$95, -10 Stress)');
                return;
            }

            if (res.outcome !== 'approved_ok') {
                // MLTSS Failure penalty!
                task.state = 'done';
                p.carrying = null;
                this.adjustStress(35, '💀 MLTSS GAUNTLET FAILED! Massive +35 Stress penalty!');
                return;
            }

            // Stage 2: MLTSS Triple Authorization Phone Call
            this.showBanner('💀 MLTSS Stage 1 Clear! Starting Stage 2: Triple Auth Call!', 'boss', 2.2);
            setTimeout(() => {
                if (this.state.phase !== 'playing') return;
                window.SBG.minigames.startPhoneCall({ isMLTSS: true }, (res2) => {
                    if (res2.outcome !== 'success') {
                        task.state = 'done';
                        p.carrying = null;
                        this.adjustStress(35, '💀 MLTSS Phone Auth Abandoned! (+35 Stress)');
                        return;
                    }
                    // Stage 3: MLTSS 3-Service Conflicting Schedule Tetris
                    this.showBanner('💀 MLTSS Stage 2 Clear! Final Stage: Schedule Matrix!', 'boss', 2.2);
                    setTimeout(() => {
                        if (this.state.phase !== 'playing') return;
                        window.SBG.minigames.startCalendarPuzzle(task.patientName, true, (res3) => {
                            task.state = 'done';
                            p.carrying = null;
                            if (res3.outcome === 'success') {
                                s.admissions += 5;
                                this.awardCash(150);
                                window.SBG.audio.sfxCash();
                                this.adjustStress(-18, '👑 MLTSS BOSS CONQUERED! +5 ADMISSIONS & +$150!');
                                this.addFloat(STATIONS[1].x, STATIONS[1].y - 40, '+5 ADMITS! +$150', '#e879f9');
                            } else {
                                this.adjustStress(35, '💀 MLTSS Schedule Failed! (+35 Stress)');
                            }
                        });
                    }, 350);
                });
            }, 350);
        }

        _launchBookingForTask(task) {
            window.SBG.minigames.startCalendarPuzzle(task.patientName, false, (res) => {
                if (res.outcome === 'success') {
                    task.state = 'photo';
                    this.adjustStress(-3, '📅 Booking confirmed! Go to CLINICAL (bottom-left) for ID Photo!');
                }
            });
        }

        _interactServer() {
            const s = this.state;
            if (!s.census.isAlert) {
                this.showBanner('Census is synced — check back when a Census Alert flashes!', 'info', 2.0);
                return;
            }
            window.SBG.minigames.startCensusCheck((res) => {
                if (res.outcome === 'success') {
                    s.census.isAlert = false;
                    s.census.timer = s.week.censusInterval;
                    s.admissions += 1;
                    this.awardCash(30);
                    this.adjustStress(-8, '🖥️ Census Fixed! (+1 Quota, +$30, -8 Stress)');
                    this.addFloat(STATIONS[2].x, STATIONS[2].y - 36, '+$30 CENSUS!', '#fbbf24');
                } else if (res.outcome === 'failed') {
                    s.census.isAlert = false;
                    s.census.timer = s.week.censusInterval;
                    this.adjustStress(10, 'Census audit missed (+10 Stress).');
                }
            });
        }

        _interactClinical() {
            const s = this.state;
            const p = s.player;
            if (!p.carrying || p.carrying.type !== 'referral' || p.carrying.task.state !== 'photo') {
                this.showBanner('Verify & Book a referral at your Desk before bringing them to Clinical!', 'info', 2.2);
                return;
            }

            const task = p.carrying.task;
            window.SBG.minigames.startPhotoShoot(task.patientName, (res) => {
                if (res.outcome === 'aborted') return;
                task.state = 'done';
                p.carrying = null;
                s.admissions += 1;
                const pay = res.outcome === 'success' ? 55 : 35;
                this.awardCash(pay);
                window.SBG.audio.sfxCash();
                if (res.outcome === 'success') {
                    this.adjustStress(-7, `🎉 ${task.patientName} ADMITTED! (+1 Admission, +$${pay}, -7 Stress)`);
                } else {
                    this.showBanner(`${task.patientName} admitted with blurry ID (+$${pay}).`, 'info', 2.4);
                }
                this.addFloat(STATIONS[3].x, STATIONS[3].y - 38, `+1 ADMIT! +$${pay}`, '#34d399');
            });
        }

        _interactSupply() {
            const s = this.state;
            const p = s.player;
            if (p.carrying) {
                this.showBanner('Hands full! Drop off or finish what you’re carrying first.', 'info', 2.0);
                return;
            }
            const dur = s.upgrades.turboPrinter ? 0.5 : 1.0;
            p.actionLabel = 'Grabbing Supplies...';
            p.actionDuration = dur;
            p.actionTimer = 0;
            p.actionCallback = () => {
                p.carrying = { type: 'supplies' };
                window.SBG.audio.sfxClick();
                this.showBanner('📦 Grabbed Paper & Toner — deliver it to the Printer!', 'info', 2.4);
            };
        }

        awardCash(amount) {
            this.state.shiftCash += amount;
            this.save.cash += amount;
            this.persistSave();
        }

        // =====================================================================
        // SHIFT END & UPGRADE STORE
        // =====================================================================
        endShift(won) {
            const s = this.state;
            s.phase = 'ended';
            window.SBG.audio.stopMusic();
            document.getElementById('fire-alarm-overlay').classList.remove('active');
            if (window.SBG.minigames.active) {
                window.SBG.minigames.close({ outcome: 'shift_end' });
            }

            if (won) {
                window.SBG.audio.sfxResolveVirtue();
                const coolBonus = s.stress < 40 ? 40 : (s.stress < 75 ? 20 : 0);
                if (coolBonus > 0) this.awardCash(coolBonus);
                if (s.week.id >= this.save.unlockedWeek && s.week.id < 4) {
                    this.save.unlockedWeek = s.week.id + 1;
                }
                if (s.admissions > this.save.bestAdmissions) {
                    this.save.bestAdmissions = s.admissions;
                }
                this.persistSave();
                this.openSummaryStoreModal(coolBonus);
            } else {
                window.SBG.audio.sfxCitation();
                document.getElementById('go-title').textContent = '⏰ SHIFT ENDED — QUOTA MISSED';
                document.getElementById('go-desc').textContent =
                    `You completed ${s.admissions} of ${s.week.quota} required admissions on ${s.week.code}: ${s.week.title}. Keep your earned $${s.shiftCash} and try again!`;
                document.getElementById('gameover-dialog').showModal();
            }
        }

        openWelcomeModal() {
            this.renderWelcomeWeeks();
            const dlg = document.getElementById('welcome-dialog');
            if (!dlg.open) dlg.showModal();
        }

        renderWelcomeWeeks() {
            const list = document.getElementById('week-selector');
            document.getElementById('welcome-cash').textContent = `$${this.save.cash}`;
            list.innerHTML = '';

            window.SBG.data.WEEKS.forEach(w => {
                const unlocked = w.id <= this.save.unlockedWeek;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `week-option ${this.selectedWeekId === w.id ? 'selected' : ''}`;
                btn.disabled = !unlocked;
                btn.innerHTML = `
                    <div class="week-option-title">
                        <span>${unlocked ? '🟢' : '🔒'} ${w.code}: ${w.title}</span>
                        <span style="color:#fbbf24;">Quota: ${w.quota}</span>
                    </div>
                    <div class="week-option-desc">${w.subtitle}</div>
                `;
                btn.addEventListener('click', () => {
                    window.SBG.audio.sfxClick();
                    this.selectedWeekId = w.id;
                    this.renderWelcomeWeeks();
                });
                list.appendChild(btn);
            });
        }

        openSummaryStoreModal(coolBonus) {
            const s = this.state;
            document.getElementById('sum-title').textContent =
                s.week.id === 4 ? '🏆 WEEK 4 CONQUERED — OFFICE LEGEND!' : `✅ ${s.week.code} COMPLETE!`;
            document.getElementById('sum-admissions').textContent = `${s.admissions} / ${s.week.quota}`;
            document.getElementById('sum-earned').textContent = `$${s.shiftCash}`;
            document.getElementById('sum-cool-bonus').textContent = `+$${coolBonus}`;
            document.getElementById('sum-wallet').textContent = `$${this.save.cash}`;

            const nextBtn = document.getElementById('next-week-btn');
            if (s.week.id < 4) {
                nextBtn.style.display = 'inline-flex';
                nextBtn.textContent = `Start Week ${s.week.id + 1} →`;
            } else {
                nextBtn.style.display = 'none';
            }

            this.renderUpgradeStore();
            document.getElementById('summary-dialog').showModal();
        }

        renderUpgradeStore() {
            const grid = document.getElementById('upgrade-grid');
            document.getElementById('sum-wallet').textContent = `$${this.save.cash}`;
            grid.innerHTML = '';

            window.SBG.data.UPGRADES.forEach(u => {
                const owned = !!this.save.upgrades[u.id];
                const canAfford = this.save.cash >= u.cost;
                const card = document.createElement('div');
                card.className = `upgrade-card ${owned ? 'owned' : ''}`;
                card.innerHTML = `
                    <div class="upgrade-info">
                        <h3>${u.icon} ${u.name}</h3>
                        <p>${u.desc}</p>
                    </div>
                    <button type="button" class="btn ${owned ? 'btn-ghost' : 'btn-amber'}"
                        ${owned || !canAfford ? 'disabled' : ''}>
                        ${owned ? '✓ Owned' : `$${u.cost}`}
                    </button>
                `;
                const buyBtn = card.querySelector('button');
                if (!owned && canAfford) {
                    buyBtn.addEventListener('click', () => {
                        this.save.cash -= u.cost;
                        this.save.upgrades[u.id] = true;
                        this.persistSave();
                        window.SBG.audio.sfxCash();
                        this.renderUpgradeStore();
                    });
                }
                grid.appendChild(card);
            });
        }

        // =====================================================================
        // HUD, SANITY VISUALS & ALERTS
        // =====================================================================
        getLiveBackgroundAlert() {
            const s = this.state;
            if (!s) return '';
            if (s.fireAlarm.active) return '🔥 FIRE ALARM ACTIVE!';
            if (s.phone.isRinging) return '📞 PHONE RINGING!';
            if (s.printer.isBroken) return '⚡ PRINTER BROKEN!';
            if (s.printer.queue.length >= 3) return `🖨️ ${s.printer.queue.length} REFERRALS STACKED!`;
            if (s.census.isAlert) return '🖥️ CENSUS ALERT!';
            return '';
        }

        getRecommendedStationId() {
            const s = this.state;
            if (!s || s.phase !== 'playing') return null;
            if (s.stress >= 85) return 'break';
            if (s.player.carrying) {
                if (s.player.carrying.type === 'supplies') return 'printer';
                const st = s.player.carrying.task.state;
                if (st === 'carry_to_desk' || st === 'booking') return 'desk';
                if (st === 'photo') return 'clinical';
            }
            if (s.phone.isRinging) return 'desk';
            if (s.printer.isBroken) return 'printer';
            if (s.printer.paper === 0 || s.printer.toner === 0) return 'supply';
            if (s.printer.queue.length > 0) return 'printer';
            if (s.census.isAlert) return 'server';
            return null;
        }

        applySanityVisuals() {
            const s = this.state;
            const shell = document.getElementById('app-shell');
            const vig = document.getElementById('sanity-vignette');
            shell.classList.remove('sanity-frazzled', 'sanity-stressed', 'sanity-panicked', 'sanity-afflicted', 'sanity-virtuous');
            vig.classList.remove('level-stressed', 'level-panicked');

            if (s.resolve && s.resolve.type === 'virtue') {
                shell.classList.add('sanity-virtuous');
                return;
            }
            if (s.stress >= 100) {
                shell.classList.add('sanity-afflicted');
                vig.classList.add('level-panicked');
            } else if (s.stress >= 76) {
                shell.classList.add('sanity-panicked');
                vig.classList.add('level-panicked');
            } else if (s.stress >= 51) {
                shell.classList.add('sanity-stressed');
                vig.classList.add('level-stressed');
            } else if (s.stress >= 26) {
                shell.classList.add('sanity-frazzled');
            }
        }

        updateHudDOM() {
            const s = this.state;
            document.getElementById('hud-week-code').textContent = `${s.week.code} • ${s.week.title}`;
            document.getElementById('hud-week-sub').textContent = s.bulletTimeTimer > 0
                ? '⏱️ BULLET-TIME FOCUSED!'
                : (s.fireAlarm.active ? '🔥 FIRE ALARM — DETOUR ACTIVE!' : 'Click stations or WASD + Space');

            // Stress bar (0-200 scale, midpoint line = 100 Resolve Test)
            const fill = document.getElementById('stress-bar-fill');
            const txt = document.getElementById('stress-bar-text');
            const tierEl = document.getElementById('stress-tier-label');
            const pill = document.getElementById('resolve-pill');

            const pct = Math.min(100, (s.stress / 200) * 100);
            fill.style.width = `${pct}%`;
            txt.textContent = `${Math.floor(s.stress)} / 200`;

            if (s.stress >= 100) {
                fill.style.background = 'linear-gradient(90deg, #b91c1c, #7f1d1d)';
                tierEl.textContent = 'BREAKING POINT (HEART ATTACK AT 200)';
                tierEl.style.color = '#fca5a5';
            } else if (s.stress >= 76) {
                fill.style.background = 'linear-gradient(90deg, #ef4444, #dc2626)';
                tierEl.textContent = 'PANICKED';
                tierEl.style.color = '#f87171';
            } else if (s.stress >= 51) {
                fill.style.background = 'linear-gradient(90deg, #f59e0b, #ea580c)';
                tierEl.textContent = 'STRESSED';
                tierEl.style.color = '#fb923c';
            } else if (s.stress >= 26) {
                fill.style.background = 'linear-gradient(90deg, #facc15, #f59e0b)';
                tierEl.textContent = 'FRAZZLED';
                tierEl.style.color = '#fbbf24';
            } else {
                fill.style.background = 'linear-gradient(90deg, #34d399, #10b981)';
                tierEl.textContent = 'COOL & COLLECTED';
                tierEl.style.color = '#34d399';
            }

            if (s.resolve) {
                pill.textContent = s.resolve.name;
                pill.className = s.resolve.type === 'virtue' ? 'virtuous' : 'afflicted';
            } else {
                pill.className = '';
                pill.textContent = '';
            }

            // Clock, Quota, Cash
            const mins = Math.floor(s.timeRemaining / 60);
            const secs = Math.floor(s.timeRemaining % 60);
            const clockEl = document.getElementById('hud-clock');
            clockEl.textContent = `${mins}:${String(secs).padStart(2, '0')}`;
            clockEl.classList.toggle('clock-low', s.timeRemaining <= 25);

            document.getElementById('hud-quota').textContent = `${s.admissions} / ${s.week.quota}`;
            document.getElementById('hud-cash').textContent = `$${this.save.cash}`;
        }

        updateTaskPanelDOM() {
            const s = this.state;
            const carryEl = document.getElementById('carrying-box');

            if (s.player.actionCallback) {
                const pct = Math.min(100, (s.player.actionTimer / s.player.actionDuration) * 100);
                carryEl.innerHTML = `
                    <span class="carry-tag">⏳ ${s.player.actionLabel}</span>
                    <div class="task-timer-bar"><div class="task-timer-fill" style="width:${pct}%"></div></div>
                `;
            } else if (s.player.isResting) {
                carryEl.innerHTML = `
                    <span class="carry-tag" style="color:#f472b6;">☕ Break Room — Deep Breaths</span>
                    <span class="carry-sub">Draining Stress! Click any station when ready.</span>
                `;
            } else if (s.player.carrying) {
                if (s.player.carrying.type === 'supplies') {
                    carryEl.innerHTML = `
                        <span class="carry-tag" style="color:#fb923c;">📦 Paper & Toner Pack</span>
                        <span class="carry-sub">Next: Deliver to <strong>Printer</strong> (top-left)</span>
                    `;
                } else {
                    const t = s.player.carrying.task;
                    const stepHint = t.state === 'carry_to_desk'
                        ? 'Next: Verify at <strong>Desk</strong> (top-right)'
                        : t.state === 'booking'
                            ? 'Next: Book Calendar at <strong>Desk</strong>'
                            : 'Next: Take ID Photo at <strong>Clinical</strong> (bottom-left)';
                    carryEl.innerHTML = `
                        <span class="carry-tag" style="color:${t.isMLTSS ? '#e879f9' : '#38bdf8'};">
                            ${t.isMLTSS ? '💀 MLTSS BOSS' : '📄 Referral'}: ${t.patientName}
                        </span>
                        <span class="carry-sub">${stepHint}</span>
                    `;
                }
            } else {
                carryEl.innerHTML = `
                    <span class="carry-tag" style="color:#a6a2c7;">🙌 Hands Free</span>
                    <span class="carry-sub">Follow the glowing golden station beacon!</span>
                `;
            }

            // Supplies
            const paperEl = document.getElementById('sup-paper');
            const tonerEl = document.getElementById('sup-toner');
            paperEl.textContent = `${s.printer.paper}/${s.printer.maxSupplies}`;
            tonerEl.textContent = `${s.printer.toner}/${s.printer.maxSupplies}`;
            paperEl.parentElement.classList.toggle('low', s.printer.paper <= 2);
            tonerEl.parentElement.classList.toggle('low', s.printer.toner <= 2);

            // Queue list
            const listEl = document.getElementById('task-list-items');
            const items = [];

            if (s.fireAlarm.active) {
                items.push(`<div class="task-card urgent"><div class="task-card-top"><span>🔥 FIRE ALARM</span><span>${Math.ceil(s.fireAlarm.duration)}s</span></div><div class="task-card-step">Fire doors blocking top corridor!</div></div>`);
            }
            if (s.phone.isRinging) {
                items.push(`<div class="task-card urgent"><div class="task-card-top"><span>📞 DREADED PHONE</span><span>RINGING</span></div><div class="task-card-step">Answer at Desk before stress spikes!</div></div>`);
            }
            if (s.printer.isBroken) {
                items.push(`<div class="task-card hazard"><div class="task-card-top"><span>⚡ PRINTER DOWN</span><span>REPAIR</span></div><div class="task-card-step">Run Murphy’s Law troubleshooting at Printer</div></div>`);
            }
            if (s.census.isAlert) {
                items.push(`<div class="task-card hazard"><div class="task-card-top"><span>🖥️ CENSUS ALERT</span><span>BONUS</span></div><div class="task-card-step">Fix room mismatch at Census Server (+$30)</div></div>`);
            }
            s.printer.queue.forEach(t => {
                items.push(`
                    <div class="task-card ${t.isMLTSS ? 'mltss' : ''}">
                        <div class="task-card-top">
                            <span>${t.isMLTSS ? '💀 MLTSS BOSS' : '🖨️ ' + t.patientName}</span>
                            <span>${t.isMLTSS ? '+5 ADM' : 'QUEUED'}</span>
                        </div>
                        <div class="task-card-step">Waiting in Printer tray</div>
                    </div>
                `);
            });

            if (items.length === 0) {
                items.push(`<div style="color:#7e7aa3;font-size:0.8rem;text-align:center;padding:16px 6px;">Inbox clear for a moment… grab a coffee or wait for the next fax!</div>`);
            }
            listEl.innerHTML = items.join('');
        }

        showBanner(text, kind = 'info', seconds = 2.6) {
            const el = document.getElementById('event-banner');
            el.textContent = text;
            el.className = `visible ${kind}`;
            if (this.bannerTimer) clearTimeout(this.bannerTimer);
            this.bannerTimer = setTimeout(() => {
                el.classList.remove('visible');
            }, seconds * 1000);
        }

        showResolveOverlay(kind, title, desc) {
            const el = document.getElementById('resolve-banner');
            el.className = `visible ${kind}`;
            el.querySelector('.resolve-title').textContent = title;
            el.querySelector('.resolve-desc').textContent = desc;
            if (this.resolveBannerTimer) clearTimeout(this.resolveBannerTimer);
            this.resolveBannerTimer = setTimeout(() => {
                el.classList.remove('visible');
            }, 2800);
        }

        addFloat(x, y, text, color) {
            this.floats.push({ x, y, text, color, life: 1.4 });
        }

        // =====================================================================
        // 2.5D "CUTESY-CORPORATE-GOTHIC" CANVAS OFFICE RENDERER
        // =====================================================================
        renderOffice(t) {
            const ctx = this.ctx;
            const s = this.state;
            if (!ctx || !s) return;

            ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

            // 1. Office Floor Tiles (subtle corporate-gothic checkerboard)
            const tile = 40;
            for (let y = 0; y < LOGICAL_H; y += tile) {
                for (let x = 0; x < LOGICAL_W; x += tile) {
                    const even = ((x / tile) + (y / tile)) % 2 === 0;
                    ctx.fillStyle = even ? '#24233a' : '#201f34';
                    ctx.fillRect(x, y, tile, tile);
                }
            }

            // Cozy rug in Break Room area
            ctx.fillStyle = 'rgba(244, 114, 182, 0.12)';
            this._roundRect(ctx, 336, 404, 192, 118, 16);
            ctx.fill();
            ctx.strokeStyle = 'rgba(244, 114, 182, 0.25)';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Subtle office walkway guide lines
            ctx.strokeStyle = 'rgba(167, 139, 250, 0.08)';
            ctx.lineWidth = 24;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(220, 155);
            ctx.lineTo(620, 155);
            ctx.moveTo(220, 355);
            ctx.lineTo(620, 355);
            ctx.stroke();

            // Outer walls with 2.5D top bezel
            ctx.strokeStyle = '#474470';
            ctx.lineWidth = 8;
            ctx.strokeRect(4, 4, LOGICAL_W - 8, LOGICAL_H - 8);

            // 2. Active Obstacles (Week 2 Renovation / Week 3 Fire Door)
            for (const o of this.getActiveObstacles()) {
                this._drawObstacle(ctx, o, t);
            }

            // 3. Stations (2.5D extruded furniture)
            const recId = this.getRecommendedStationId();
            for (const st of STATIONS) {
                this._drawStation(ctx, st, t, st.id === recId, st.id === this.hoverStationId);
            }

            // 4. Waypoint breadcrumb line
            if (s.player.waypoints.length > 0) {
                ctx.save();
                ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
                ctx.lineWidth = 3;
                ctx.setLineDash([7, 7]);
                ctx.beginPath();
                ctx.moveTo(s.player.x, s.player.y);
                for (const wp of s.player.waypoints) ctx.lineTo(wp.x, wp.y);
                ctx.stroke();
                ctx.restore();
            }

            // 5. Week 4 JCAHO Inspector
            if (s.inspector) {
                this._drawInspector(ctx, s.inspector, t);
            }

            // 6. Shaunequa (2.5D expressive cutesy character!)
            this._drawShaunequa(ctx, s.player, t);

            // 7. Floating feedback particles
            ctx.font = 'bold 13px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            for (const f of this.floats) {
                ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
                ctx.fillStyle = '#000';
                ctx.fillText(f.text, f.x + 1, f.y + 1);
                ctx.fillStyle = f.color;
                ctx.fillText(f.text, f.x, f.y);
            }
            ctx.globalAlpha = 1;
        }

        _drawObstacle(ctx, o, t) {
            ctx.save();
            // Ground shadow
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            this._roundRect(ctx, o.x + 6, o.y + 10, o.w, o.h, 10);
            ctx.fill();

            if (o.kind === 'renovation') {
                ctx.fillStyle = '#362d26';
                this._roundRect(ctx, o.x, o.y, o.w, o.h, 10);
                ctx.fill();

                // Caution diagonal stripes
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 3;
                ctx.stroke();

                // Orange cones
                const cones = [
                    [o.x + 22, o.y + 24],
                    [o.x + o.w - 22, o.y + 24],
                    [o.x + 22, o.y + o.h - 24],
                    [o.x + o.w - 22, o.y + o.h - 24]
                ];
                cones.forEach(([cx, cy]) => {
                    ctx.fillStyle = '#f97316';
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - 12);
                    ctx.lineTo(cx + 10, cy + 8);
                    ctx.lineTo(cx - 10, cy + 8);
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = '#fff';
                    ctx.fillRect(cx - 5, cy - 2, 10, 3);
                });

                ctx.fillStyle = '#fde68a';
                ctx.font = 'bold 12px "Segoe UI", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🚧 FLOOR CLOSED', o.x + o.w / 2, o.y + o.h / 2 - 4);
                ctx.fillStyle = '#fcd34d';
                ctx.font = '11px "Segoe UI", sans-serif';
                ctx.fillText('DETOUR BELOW ↓', o.x + o.w / 2, o.y + o.h / 2 + 14);
            } else {
                // Steel Fire Door
                const pulse = 0.55 + Math.sin(t * 10) * 0.45;
                ctx.fillStyle = '#5c181d';
                this._roundRect(ctx, o.x, o.y, o.w, o.h, 6);
                ctx.fill();
                ctx.strokeStyle = `rgba(248, 113, 113, ${pulse})`;
                ctx.lineWidth = 4;
                ctx.stroke();

                ctx.save();
                ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
                ctx.rotate(-Math.PI / 2);
                ctx.fillStyle = '#fecaca';
                ctx.font = 'bold 13px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('🔥 FIRE DOOR SEALED', 0, 5);
                ctx.restore();
            }
            ctx.restore();
        }

        _drawStation(ctx, st, t, isRecommended, isHovered) {
            const s = this.state;
            const left = st.x - st.w / 2;
            const top = st.y - st.h / 2;
            const depth = 12;

            ctx.save();

            // Recommended golden pulsing halo
            if (isRecommended) {
                const glow = 0.45 + Math.sin(t * 6) * 0.35;
                ctx.strokeStyle = `rgba(251, 191, 36, ${glow})`;
                ctx.lineWidth = 6;
                this._roundRect(ctx, left - 6, top - 6, st.w + 12, st.h + depth + 12, 16);
                ctx.stroke();
            }

            // Drop shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            this._roundRect(ctx, left + 4, top + depth + 5, st.w, st.h, 12);
            ctx.fill();

            // 2.5D Extruded front face
            ctx.fillStyle = '#1b192c';
            this._roundRect(ctx, left, top + depth, st.w, st.h, 12);
            ctx.fill();

            // Top surface
            ctx.fillStyle = isHovered ? '#39365e' : '#2d2b4a';
            this._roundRect(ctx, left, top, st.w, st.h, 12);
            ctx.fill();

            ctx.strokeStyle = isHovered ? '#fff' : (isRecommended ? '#fbbf24' : st.accent);
            ctx.lineWidth = isHovered || isRecommended ? 3 : 2;
            ctx.stroke();

            // Cosmetic upgrades rendered right on Shaunequa's Desk!
            if (st.id === 'desk') {
                if (s.upgrades.deskPlant) {
                    ctx.font = '20px sans-serif';
                    ctx.fillText('🪴', left + 18, top + 24);
                }
                if (s.upgrades.proHeadset) {
                    ctx.font = '18px sans-serif';
                    ctx.fillText('🎧', left + st.w - 22, top + 24);
                }
                if (s.upgrades.ergoChair) {
                    ctx.font = '16px sans-serif';
                    ctx.fillText('🪑', left + st.w - 20, top + st.h - 10);
                }
            }
            if (st.id === 'break' && s.upgrades.espressoMachine) {
                ctx.font = '18px sans-serif';
                ctx.fillText('⚡', left + st.w - 20, top + 24);
            }

            // Icon & Name
            ctx.textAlign = 'center';
            ctx.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
            ctx.fillText(st.icon, st.x, st.y - 4);

            ctx.font = '800 12px "Segoe UI", sans-serif';
            ctx.fillStyle = '#f3f1ff';
            ctx.fillText(st.name, st.x, st.y + 18);

            // Live Status Pill on Station
            let badgeText = '';
            let badgeColor = '#34d399';
            if (st.id === 'printer') {
                if (s.printer.isBroken) {
                    badgeText = '⚡ BROKEN!';
                    badgeColor = '#ef4444';
                    // Animated sparks
                    if (Math.sin(t * 22) > 0) {
                        ctx.fillStyle = '#fde047';
                        ctx.beginPath();
                        ctx.arc(st.x + Math.cos(t * 17) * 32, st.y - 24, 4, 0, Math.PI * 2);
                        ctx.fill();
                    }
                } else if (s.printer.paper === 0 || s.printer.toner === 0) {
                    badgeText = 'NO SUPPLIES!';
                    badgeColor = '#f97316';
                } else if (s.printer.queue.length > 0) {
                    const hasBoss = s.printer.queue.some(q => q.isMLTSS);
                    badgeText = hasBoss ? `💀 MLTSS + ${s.printer.queue.length}` : `${s.printer.queue.length} IN QUEUE`;
                    badgeColor = hasBoss ? '#e879f9' : '#38bdf8';
                }
            } else if (st.id === 'desk') {
                if (s.phone.isRinging) {
                    badgeText = '📞 RINGING!';
                    badgeColor = '#ef4444';
                } else if (s.player.carrying?.type === 'referral' && s.player.carrying.task.state !== 'photo') {
                    badgeText = s.player.carrying.task.state === 'booking' ? '📅 BOOK HERE' : '📋 VERIFY HERE';
                    badgeColor = '#fbbf24';
                }
            } else if (st.id === 'server' && s.census.isAlert) {
                badgeText = '⚠️ AUDIT ALERT';
                badgeColor = '#fbbf24';
            } else if (st.id === 'clinical' && s.player.carrying?.task?.state === 'photo') {
                badgeText = '📸 PHOTO READY';
                badgeColor = '#34d399';
            } else if (st.id === 'supply' && (s.printer.paper <= 2 || s.printer.toner <= 2)) {
                badgeText = 'GRAB REFILL';
                badgeColor = '#fb923c';
            } else if (st.id === 'break' && s.player.isResting) {
                badgeText = 'RECOVERING...';
                badgeColor = '#f472b6';
            }

            if (badgeText) {
                const bw = Math.max(88, badgeText.length * 7.2 + 16);
                ctx.fillStyle = badgeColor;
                this._roundRect(ctx, st.x - bw / 2, top - 14, bw, 22, 11);
                ctx.fill();
                ctx.fillStyle = '#111';
                ctx.font = '800 10.5px "Segoe UI", sans-serif';
                ctx.fillText(badgeText, st.x, top + 1);
            }

            ctx.restore();
        }

        _drawInspector(ctx, ins, t) {
            ctx.save();
            // Translucent vision cone
            ctx.translate(ins.x, ins.y);
            ctx.rotate(ins.angle);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, 120, -0.45, 0.45);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            // Character body
            ctx.save();
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath();
            ctx.ellipse(ins.x, ins.y + 18, 16, 7, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#475569';
            this._roundRect(ctx, ins.x - 13, ins.y - 4, 26, 22, 7);
            ctx.fill();

            // Head
            ctx.fillStyle = '#e2c2a4';
            ctx.beginPath();
            ctx.arc(ins.x, ins.y - 12, 12, 0, Math.PI * 2);
            ctx.fill();

            // Label
            ctx.fillStyle = '#fef08a';
            ctx.font = '800 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('JCAHO', ins.x, ins.y - 28);
            ctx.restore();
        }

        _drawShaunequa(ctx, p, t) {
            const s = this.state;
            const bob = (p.waypoints.length > 0 || this.keys.KeyW || this.keys.KeyA || this.keys.KeyS || this.keys.KeyD)
                ? Math.abs(Math.sin(p.walkPhase)) * 5
                : Math.sin(t * 3) * 1.5;

            ctx.save();

            // Virtue / Affliction aura
            if (s.resolve) {
                ctx.strokeStyle = s.resolve.type === 'virtue' ? 'rgba(251, 191, 36, 0.7)' : 'rgba(239, 68, 68, 0.75)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 26 + Math.sin(t * 8) * 3, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Ground shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 19, 17, 7, 0, 0, Math.PI * 2);
            ctx.fill();

            const py = p.y - bob;

            // Body / Outfit (Mint scrub top OR Violet Power Blazer upgrade!)
            ctx.fillStyle = s.upgrades.powerBlazer ? '#8b5cf6' : '#10b981';
            this._roundRect(ctx, p.x - 14, py - 4, 28, 22, 8);
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Lanyard ID badge
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(p.x - 3, py + 4, 6, 8);

            // Hair puff (back)
            ctx.fillStyle = '#1f1421';
            ctx.beginPath();
            ctx.arc(p.x - p.facing * 5, py - 18, 12, 0, Math.PI * 2);
            ctx.fill();

            // Head
            ctx.fillStyle = '#8d5524';
            ctx.beginPath();
            ctx.arc(p.x, py - 14, 13, 0, Math.PI * 2);
            ctx.fill();

            // Eyes
            ctx.fillStyle = '#fff';
            const eyeOff = p.facing * 3;
            ctx.beginPath();
            ctx.arc(p.x + eyeOff - 4, py - 15, 2.5, 0, Math.PI * 2);
            ctx.arc(p.x + eyeOff + 4, py - 15, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#111';
            ctx.beginPath();
            ctx.arc(p.x + eyeOff - 3.5, py - 15, 1.3, 0, Math.PI * 2);
            ctx.arc(p.x + eyeOff + 4.5, py - 15, 1.3, 0, Math.PI * 2);
            ctx.fill();

            // Stress sweat drop when > 55%
            if (s.stress >= 55) {
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(p.x + 15, py - 22 + Math.sin(t * 10) * 2, 3.2, 0, Math.PI * 2);
                ctx.fill();
            }

            // Carried item icon above head
            if (p.carrying) {
                ctx.font = '18px sans-serif';
                ctx.textAlign = 'center';
                const icon = p.carrying.type === 'supplies' ? '📦' : (p.carrying.task.isMLTSS ? '💀' : '📄');
                ctx.fillText(icon, p.x, py - 34);
            } else if (p.isResting) {
                ctx.font = '18px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('☕', p.x, py - 34);
            }

            // Progress bar above head during timed actions
            if (p.actionCallback && p.actionDuration > 0) {
                const pct = Math.min(1, p.actionTimer / p.actionDuration);
                ctx.fillStyle = '#111';
                this._roundRect(ctx, p.x - 24, py - 44, 48, 8, 4);
                ctx.fill();
                ctx.fillStyle = '#34d399';
                this._roundRect(ctx, p.x - 23, py - 43, 46 * pct, 6, 3);
                ctx.fill();
            }

            ctx.restore();
        }

        _roundRect(ctx, x, y, w, h, r) {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + w, y, x + w, y + h, r);
            ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r);
            ctx.arcTo(x, y, x + w, y, r);
            ctx.closePath();
        }
    }

    window.SBG.game = new GameEngine();
    window.addEventListener('DOMContentLoaded', () => {
        window.SBG.game.init();
    });
})();
