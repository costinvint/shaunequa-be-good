/* ==========================================================================
   Shaunequa Be Good — Game Data, Levels, Upgrades & Procedural Generators
   ========================================================================== */
(function () {
    'use strict';

    window.SBG = window.SBG || {};

    const TODAY_STR = '2026-12-11';

    const WEEKS = [
        {
            id: 1,
            code: 'WEEK 1',
            title: 'The Basics',
            subtitle: 'Clean floorplan • Core admissions loop • Printer jams & Phone calls',
            shiftSeconds: 165,
            quota: 3,
            referralInterval: 22,
            phoneInterval: 34,
            printerBreakInterval: 48,
            censusInterval: 45,
            fireAlarmInterval: null,
            mltssInterval: null,
            hasRenovation: false,
            hasInspector: false,
            conditionalBlueCrossRule: false,
            rules: [
                { field: 'city', label: 'VALID CITIES', text: 'Springfield, Shelbyville, Oceanport' },
                { field: 'expiry', label: 'EXPIRY', text: `Card must not be expired (Today: ${TODAY_STR})` },
                { field: 'insurance', label: 'REJECT PLAN', text: 'All "HealthFirst" plans must be DENIED.' },
                { field: 'address', label: 'RESIDENCY', text: '"No Fixed Address" must be DENIED.' },
                { field: 'notes', label: 'BEHAVIORAL', text: 'History of "Polysubstance" or "Combativeness" must be DENIED.' }
            ]
        },
        {
            id: 2,
            code: 'WEEK 2',
            title: 'The Renovation',
            subtitle: 'Half the floor is taped off for construction • Detours • Census alerts & extra rules',
            shiftSeconds: 180,
            quota: 4,
            referralInterval: 20,
            phoneInterval: 30,
            printerBreakInterval: 42,
            censusInterval: 34,
            fireAlarmInterval: null,
            mltssInterval: null,
            hasRenovation: true,
            hasInspector: false,
            conditionalBlueCrossRule: true,
            rules: [
                { field: 'city', label: 'VALID CITIES', text: 'Springfield, Shelbyville, Oceanport' },
                { field: 'expiry', label: 'EXPIRY', text: `Card must not be expired (Today: ${TODAY_STR})` },
                { field: 'insurance', label: 'REJECT PLAN', text: 'Deny "HealthFirst" AND BlueCross plans ending in "-01".' },
                { field: 'address', label: 'RESIDENCY', text: '"No Fixed Address" must be DENIED.' },
                { field: 'notes', label: 'BEHAVIORAL', text: 'History of "Polysubstance" or "Combativeness" must be DENIED.' }
            ]
        },
        {
            id: 3,
            code: 'WEEK 3',
            title: 'The Fire Drill',
            subtitle: 'Frequent Fire Alarms close fire doors • MLTSS Boss Referrals appear!',
            shiftSeconds: 195,
            quota: 5,
            referralInterval: 20,
            phoneInterval: 28,
            printerBreakInterval: 40,
            censusInterval: 36,
            fireAlarmInterval: 38,
            mltssInterval: 62,
            hasRenovation: false,
            hasInspector: false,
            conditionalBlueCrossRule: true,
            rules: [
                { field: 'city', label: 'VALID CITIES', text: 'Springfield, Shelbyville, Oceanport' },
                { field: 'expiry', label: 'EXPIRY', text: `Card must not be expired (Today: ${TODAY_STR})` },
                { field: 'insurance', label: 'REJECT PLAN', text: 'Deny "HealthFirst" AND BlueCross plans ending in "-01".' },
                { field: 'address', label: 'RESIDENCY', text: '"No Fixed Address" must be DENIED.' },
                { field: 'notes', label: 'BEHAVIORAL', text: 'History of "Polysubstance" or "Combativeness" must be DENIED.' }
            ]
        },
        {
            id: 4,
            code: 'WEEK 4',
            title: 'The Inspection',
            subtitle: 'BOSS WEEK: JCAHO Inspector patrols for hazards • Fire Alarms • MLTSS Gauntlet',
            shiftSeconds: 210,
            quota: 6,
            referralInterval: 19,
            phoneInterval: 27,
            printerBreakInterval: 36,
            censusInterval: 32,
            fireAlarmInterval: 46,
            mltssInterval: 54,
            hasRenovation: true,
            hasInspector: true,
            conditionalBlueCrossRule: true,
            rules: [
                { field: 'city', label: 'VALID CITIES', text: 'Springfield, Shelbyville, Oceanport' },
                { field: 'expiry', label: 'EXPIRY', text: `Card must not be expired (Today: ${TODAY_STR})` },
                { field: 'insurance', label: 'REJECT PLAN', text: 'Deny "HealthFirst" AND BlueCross plans ending in "-01".' },
                { field: 'address', label: 'RESIDENCY', text: '"No Fixed Address" must be DENIED.' },
                { field: 'notes', label: 'BEHAVIORAL', text: 'History of "Polysubstance" or "Combativeness" must be DENIED.' }
            ]
        }
    ];

    const UPGRADES = [
        {
            id: 'ergoChair',
            name: 'Ergonomic Lumbar Chair',
            category: 'Quality of Life',
            cost: 60,
            icon: '🪑',
            desc: 'Passively reduces Stress gain by 25% across the shift.'
        },
        {
            id: 'turboPrinter',
            name: 'Turbo Laser Copier',
            category: 'Equipment',
            cost: 75,
            icon: '⚡',
            desc: 'Cuts print/restock wait in half & lowers printer failure chance by 40%.'
        },
        {
            id: 'proHeadset',
            name: 'Noise-Canceling Headset',
            category: 'Quality of Life',
            cost: 70,
            icon: '🎧',
            desc: 'Shortens Dreaded Phone Call IVR & gives +30% calmer caller tolerance.'
        },
        {
            id: 'bulkSupplies',
            name: 'Bulk Toner & Paper Crate',
            category: 'Resources',
            cost: 50,
            icon: '📦',
            desc: 'Doubles printer capacity (8 → 16) so you make far fewer supply runs.'
        },
        {
            id: 'espressoMachine',
            name: 'Break Room Espresso Bar',
            category: 'Stress Relief',
            cost: 85,
            icon: '☕',
            desc: 'Drains Stress 65% faster while sipping coffee in the Break Room.'
        },
        {
            id: 'comfySneakers',
            name: 'Cloud-Step Sneakers',
            category: 'Mobility',
            cost: 65,
            icon: '👟',
            desc: '+30% walking speed — huge help around Renovation walls & Fire Doors.'
        },
        {
            id: 'deskPlant',
            name: 'Monstera Desk Plant',
            category: 'Cosmetic + Calm',
            cost: 40,
            icon: '🪴',
            desc: 'Brightens Shaunequa’s desk and starts every shift at 0% Stress.'
        },
        {
            id: 'powerBlazer',
            name: 'Cutesy Power Blazer',
            category: 'Cosmetic + Resolve',
            cost: 90,
            icon: '🧥',
            desc: 'Stylish violet blazer & boosts Virtue Resolve chance from 25% → 45%!'
        }
    ];

    const AFFLICTIONS = [
        {
            id: 'furious',
            name: 'FURIOUS',
            desc: 'Shaunequa slams the receiver! Next Dreaded Phone Call auto-fails (+12 Stress) and stress ticks faster.'
        },
        {
            id: 'paranoid',
            name: 'PARANOID',
            desc: 'Second-guessing everything! Document Verification mistakes hurt +50% more.'
        },
        {
            id: 'hopeless',
            name: 'HOPELESS',
            desc: 'Heavy feet of existential dread. Movement speed is reduced by 40% for 18 seconds.'
        },
        {
            id: 'erratic',
            name: 'ERRATIC',
            desc: 'Hands shaking from caffeine & chaos! Slight aim drift and jittery desk focus.'
        }
    ];

    const VIRTUES = [
        {
            id: 'focused',
            name: 'FOCUSED',
            desc: 'Bullet-Time Flow! World timers slow to 35% speed for 14 seconds & Stress drops to 55%.'
        },
        {
            id: 'heroic',
            name: 'HEROIC',
            desc: 'Shaunequa Be Good! All hazards pause for 8 seconds, Stress drops to 45%, and +$35 morale bonus.'
        },
        {
            id: 'one_call_close',
            name: 'ONE-CALL-CLOSE',
            desc: 'Unstoppable charm! Next Dreaded Phone Call resolves as an instant success & Stress drops to 55%.'
        }
    ];

    // --- Procedural Patient / Document Generator ---
    const FIRST_NAMES = [
        'Robert', 'Maria', 'David', 'Emily', 'John', 'Sarah', 'Michael', 'Jessica',
        'William', 'Patricia', 'Carlos', 'Linda', 'Marcus', 'Evelyn', 'Denise', 'Raymond',
        'Tanya', 'Arthur', 'Gloria', 'Vincent', 'Priya', 'Hector', 'Diane', 'Walter'
    ];
    const MIDDLE_INITIALS = ['A.', 'B.', 'C.', 'D.', 'E.', 'J.', 'L.', 'M.', 'R.', 'T.'];
    const LAST_NAMES = [
        'Smith', 'Garcia', 'Kim', 'Chen', 'Johnson', 'Lee', 'Bell', 'Davis',
        'Brown', 'Patel', 'Rivera', 'Thompson', 'Brooks', 'Nguyen', 'Walker', 'Gomez',
        'Morris', 'Carter', 'Diaz', 'Okafor', 'Sullivan', 'Kowalski'
    ];
    const STREETS = [
        '123 Main St', '456 Oak Ave', '789 Pine Ln', '321 Birch Rd',
        '555 Maple Dr', '111 Cedar Ct', '420 River Rd', '987 Old Town Rd',
        '214 Harbor Blvd', '608 Sunset Way', '82 Sycamore Pl'
    ];
    const VALID_CITIES = ['Springfield', 'Shelbyville', 'Oceanport'];
    const INVALID_CITIES = ['Capital City', 'North Haverbrook', 'Ogdenville', 'Cyberton'];
    const VALID_INSURANCES = [
        { name: 'BlueCross PPO', prefix: 'BC' },
        { name: 'Aetna Care', prefix: 'AE' },
        { name: 'Cigna Health', prefix: 'CG' },
        { name: 'UnitedHealth', prefix: 'UH' }
    ];

    function pick(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function randInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function generatePatientPacket(weekConfig, isMLTSS = false) {
        const first = pick(FIRST_NAMES);
        const mid = pick(MIDDLE_INITIALS);
        const last = pick(LAST_NAMES);
        const fullName = `${first} ${mid} ${last}`;
        const dobYear = randInt(1946, 1998);
        const dobMonth = pad2(randInt(1, 12));
        const dobDay = pad2(randInt(1, 25));
        const dob = `${dobYear}-${dobMonth}-${dobDay}`;

        const city = pick(VALID_CITIES);
        const zip = String(randInt(10000, 89999));
        const address = `${pick(STREETS)}, ${city}, ${zip}`;

        const insObj = pick(VALID_INSURANCES);
        let planId = `${insObj.prefix}-${randInt(100, 999)}-${randInt(10, 99)}`;
        // Ensure valid suffix unless deliberately creating Week 2+ BlueCross -01 error
        if (insObj.name === 'BlueCross PPO' && planId.endsWith('-01')) {
            planId = planId.slice(0, -2) + '07';
        }
        const expiry = `${randInt(2027, 2029)}-${pad2(randInt(1, 12))}-${pad2(randInt(1, 28))}`;

        const packet = {
            id: `ADM-${randInt(100, 999)}`,
            isMLTSS,
            fileName: fullName,
            fileDob: dob,
            fileAddress: address,
            fileInsurance: insObj.name,
            filePlanid: planId,
            fileNotes: 'Standard referral. Cleared for intake.',

            cardName: fullName,
            cardDob: dob,
            cardInsurance: insObj.name,
            cardPlanid: planId,
            cardCity: city,
            cardExpiry: expiry,

            // Dual-eligible Medicare card for MLTSS Boss
            medicareName: fullName,
            medicareId: `MC-${randInt(1000, 9999)}-A`,
            medicareStatus: 'Part A & B Active',

            discrepancies: [] // list of { fieldType, reason }
        };

        // Decide whether packet is valid (~32% chance for regular, ~20% for MLTSS) or has 1-2 discrepancies
        const validChance = isMLTSS ? 0.2 : 0.32;
        if (Math.random() < validChance) {
            return packet;
        }

        const possibleErrors = ['dob', 'name', 'planid', 'expiry', 'city', 'insurance', 'address', 'notes'];
        if (isMLTSS) possibleErrors.push('medicare');

        const errorCount = isMLTSS ? 2 : (Math.random() < 0.25 ? 2 : 1);
        const chosen = [];
        while (chosen.length < errorCount && possibleErrors.length > 0) {
            const idx = Math.floor(Math.random() * possibleErrors.length);
            chosen.push(possibleErrors.splice(idx, 1)[0]);
        }

        for (const err of chosen) {
            if (err === 'dob') {
                const wrongDay = pad2(((parseInt(dobDay, 10) + 3) % 25) + 1);
                packet.cardDob = `${dobYear}-${dobMonth}-${wrongDay}`;
                packet.discrepancies.push({ field: 'dob', reason: 'DOB mismatch between File and Card' });
            } else if (err === 'name') {
                const otherMid = pick(MIDDLE_INITIALS.filter(m => m !== mid));
                packet.cardName = `${first} ${otherMid} ${last}`;
                packet.discrepancies.push({ field: 'name', reason: 'Patient Name mismatch' });
            } else if (err === 'planid') {
                const lastDigit = (parseInt(planId.slice(-1), 10) + 4) % 10;
                packet.cardPlanid = planId.slice(0, -1) + String(lastDigit);
                packet.discrepancies.push({ field: 'planid', reason: 'Plan ID mismatch' });
            } else if (err === 'expiry') {
                packet.cardExpiry = `${randInt(2023, 2025)}-${pad2(randInt(1, 11))}-15`;
                packet.discrepancies.push({ field: 'expiry', reason: 'Insurance Card is expired' });
            } else if (err === 'city') {
                const badCity = pick(INVALID_CITIES);
                packet.cardCity = badCity;
                packet.discrepancies.push({ field: 'city', reason: `Invalid issuing city (${badCity})` });
            } else if (err === 'insurance') {
                if (weekConfig.conditionalBlueCrossRule && Math.random() < 0.5) {
                    const bcPlan = `BC-${randInt(200, 899)}-01`;
                    packet.fileInsurance = 'BlueCross PPO';
                    packet.cardInsurance = 'BlueCross PPO';
                    packet.filePlanid = bcPlan;
                    packet.cardPlanid = bcPlan;
                    packet.discrepancies.push({ field: 'insurance', reason: 'BlueCross plan ending in -01 rejected by Rulebook' });
                } else {
                    packet.fileInsurance = 'HealthFirst';
                    packet.cardInsurance = 'HealthFirst';
                    packet.discrepancies.push({ field: 'insurance', reason: 'HealthFirst plans rejected by Rulebook' });
                }
            } else if (err === 'address') {
                packet.fileAddress = 'No Fixed Address';
                packet.discrepancies.push({ field: 'address', reason: '"No Fixed Address" rejected by Rulebook' });
            } else if (err === 'notes') {
                packet.fileNotes = Math.random() < 0.5
                    ? 'History of polysubstance abuse noted in transfer.'
                    : 'Documented history of combativeness with nursing staff.';
                packet.discrepancies.push({ field: 'notes', reason: 'Behavioral exclusion flag in Notes' });
            } else if (err === 'medicare') {
                packet.medicareStatus = 'Part B SUSPENDED';
                packet.discrepancies.push({ field: 'medicare', reason: 'Medicare Part B coverage suspended (MLTSS requires active A & B)' });
            }
        }

        return packet;
    }

    // --- Phone Call Scenarios ("Hold, Please") ---
    const PHONE_SCENARIOS = [
        {
            caller: 'Angry Discharge Planner (St. Jude)',
            ivrPrompts: [
                { digit: '1', label: 'Press 1 for Admissions' },
                { digit: '4', label: 'Press 4 for Prior Auth' },
                { digit: '9', label: 'Press 9 for Urgent Rep' }
            ],
            turns: [
                {
                    line: '"I faxed this referral FORTY minutes ago! Why isn’t Mr. Kowalski in a bed already?!"',
                    choices: [
                        { text: '"Relax, our printer has been jamming all morning."', correct: false, reply: '"That is NOT my problem! Put your supervisor on!"' },
                        { text: '"I see your fax right here — let me verify the auth code so we can expedite his bed."', correct: true, reply: '"Okay... fine. The auth code is 774-B."' },
                        { text: '"I don’t have time for this right now, call back later."', correct: false, reply: '"Excuse me?! I am filing a complaint immediately!"' }
                    ]
                },
                {
                    line: '"Also his family is demanding a private room on the ground floor by 3 PM."',
                    choices: [
                        { text: '"I understand their concern — I’ll note the preference and confirm room availability with Clinical."', correct: true, reply: '"Thank you. Appreciate you handling this, Shaunequa."' },
                        { text: '"Good luck with that, we’re almost at full census."', correct: false, reply: '"Unbelievable! Don’t hang up on me!"' }
                    ]
                }
            ]
        },
        {
            caller: 'Panicked Insurance Authorization Desk',
            ivrPrompts: [
                { digit: '2', label: 'Press 2 for Provider Portal' },
                { digit: '7', label: 'Press 7 for Clinical Review' },
                { digit: '0', label: 'Press 0 for Live Agent' }
            ],
            turns: [
                {
                    line: '"Hold on, our system shows a missing secondary payer code. Without it I have to pend this for 72 hours!"',
                    choices: [
                        { text: '"72 hours?! You people always lose our paperwork!"', correct: false, reply: '"Ma’am, please lower your voice or I will terminate the call."' },
                        { text: '"I have the dual-coverage sheet right in front of me — let’s enter the secondary code together now."', correct: true, reply: '"Oh awesome, that cleared the pend flag!"' }
                    ]
                },
                {
                    line: '"Can you read back the effective date to finalize the authorization number?"',
                    choices: [
                        { text: '"Confirmed effective today — ready for your auth number whenever you are."', correct: true, reply: '"Approved! Your Auth # is AUTH-9921. Have a good shift!"' },
                        { text: '"Just approve it already, I have three lines blinking!"', correct: false, reply: '"Compliance requires verbal confirmation first..."' }
                    ]
                }
            ]
        },
        {
            caller: 'Worried Family Member (Daughter)',
            ivrPrompts: [
                { digit: '3', label: 'Press 3 for Intake Desk' },
                { digit: '5', label: 'Press 5 for Family Line' },
                { digit: '1', label: 'Press 1 to Connect' }
            ],
            turns: [
                {
                    line: '"Nobody will tell me if Mom’s Medicaid paperwork went through! I’m terrified she’ll lose her spot!"',
                    choices: [
                        { text: '"Deep breath — I’m looking at her packet right now and she has not lost her spot. Let’s check it step-by-step."', correct: true, reply: '"Oh thank goodness... I’ve been crying in the parking lot."' },
                        { text: '"You need to call the state Medicaid office, not me."', correct: false, reply: '"They told me to call YOU! Why is nobody helping us?!"' }
                    ]
                },
                {
                    line: '"Do we still need to bring her original ID card today?"',
                    choices: [
                        { text: '"Yes, please bring her ID and insurance card — I’ll fast-track her photo when you arrive."', correct: true, reply: '"You are an angel, Shaunequa. See you at 2!"' },
                        { text: '"It’s on the brochure we emailed last week."', correct: false, reply: '"I never got an email! This is a nightmare!"' }
                    ]
                }
            ]
        }
    ];

    const MLTSS_PHONE_SERVICES = [
        {
            service: 'Home Delivered Meals',
            ivrPrompts: [
                { digit: '1', label: 'Press 1 for MLTSS' },
                { digit: '3', label: 'Press 3 for Nutrition' }
            ],
            line: '"MLTSS Meals Desk: Confirm beneficiary dietary authorization to approve M/W/F delivery."',
            choices: [
                { text: '"Confirmed low-sodium renal diet, dual-eligible packet verified."', correct: true },
                { text: '"Just send whatever meals are available."', correct: false }
            ]
        },
        {
            service: 'Respite Care',
            ivrPrompts: [
                { digit: '2', label: 'Press 2 for Caregiver Relief' },
                { digit: '6', label: 'Press 6 for Respite Auth' }
            ],
            line: '"MLTSS Respite Coordinator: Is the caregiver relief voucher approved for Thu/Fri coverage?"',
            choices: [
                { text: '"Yes, caregiver assessment signed and Thu/Fri slot allocated."', correct: true },
                { text: '"I’m not sure, can we skip that step?"', correct: false }
            ]
        },
        {
            service: 'Vehicle Modifications',
            ivrPrompts: [
                { digit: '4', label: 'Press 4 for DME/Mobility' },
                { digit: '8', label: 'Press 8 for Ramp Spec' }
            ],
            line: '"MLTSS Mobility Unit: Confirm OT ramp inspection sign-off before issuing voucher."',
            choices: [
                { text: '"OT ramp inspection attached and signed — ready for voucher code."', correct: true },
                { text: '"We’ll send the inspection next month."', correct: false }
            ]
        }
    ];

    // --- Schedule Tetris (Calendar Booking Puzzles) ---
    function generateCalendarPuzzle(patientName, isMLTSS = false) {
        // 5 days (Mon=0..Fri=4), 4 time slots (9AM=0, 11AM=1, 1PM=2, 3PM=3)
        if (isMLTSS) {
            // MLTSS Boss: 3 conflicting services with explicit day rules
            const blocked = [
                { day: 1, slot: 0, label: 'Staff Mtg' },
                { day: 1, slot: 1, label: 'Staff Mtg' },
                { day: 2, slot: 3, label: 'Inspect' },
                { day: 4, slot: 0, label: 'Blocked' }
            ];
            return {
                title: `MLTSS Service Matrix — ${patientName}`,
                subtitle: 'Place all 3 MLTSS services while obeying each service’s day constraint!',
                blocked,
                pieces: [
                    {
                        id: 'meals',
                        name: 'Home Meals',
                        desc: '1 slot • Must be Mon or Wed',
                        color: '#34d399',
                        w: 1, h: 2,
                        allowedDays: [0, 2]
                    },
                    {
                        id: 'respite',
                        name: 'Respite Care',
                        desc: '2 slots tall • Must be Thu or Fri',
                        color: '#a78bfa',
                        w: 1, h: 2,
                        allowedDays: [3, 4]
                    },
                    {
                        id: 'vehicle',
                        name: 'Vehicle Mod Eval',
                        desc: '2 days wide × 1 slot • Any open row',
                        color: '#f59e0b',
                        w: 2, h: 1,
                        allowedDays: [0, 1, 2, 3, 4]
                    }
                ]
            };
        }

        // Standard Admission Booking: 3 pieces (Patient, Doctor, Room)
        const blockTemplates = [
            [
                { day: 4, slot: 0, label: 'Dr. Out' },
                { day: 4, slot: 1, label: 'Dr. Out' },
                { day: 0, slot: 0, label: 'Painting' },
                { day: 2, slot: 2, label: 'Full' }
            ],
            [
                { day: 0, slot: 2, label: 'Room 301B' },
                { day: 0, slot: 3, label: 'Room 301B' },
                { day: 3, slot: 0, label: 'Audit' },
                { day: 1, slot: 1, label: 'Rounds' }
            ],
            [
                { day: 2, slot: 0, label: 'Maintenance' },
                { day: 2, slot: 1, label: 'Maintenance' },
                { day: 4, slot: 2, label: 'Closed' },
                { day: 4, slot: 3, label: 'Closed' }
            ]
        ];

        const doctors = ['Dr. Evans', 'Dr. Morales', 'Dr. Chen', 'Dr. Brooks'];
        const rooms = ['Room 204A', 'Room 301B', 'Room 118C', 'Room 402A'];

        return {
            title: `Admission Booking — ${patientName}`,
            subtitle: 'Select a block on the left, then click the weekly grid to book all 3 without overlaps.',
            blocked: pick(blockTemplates),
            pieces: [
                {
                    id: 'patient',
                    name: `Intake: ${patientName.split(' ')[0]}`,
                    desc: '1 day × 2 time slots',
                    color: '#38bdf8',
                    w: 1, h: 2,
                    allowedDays: [0, 1, 2, 3, 4]
                },
                {
                    id: 'doctor',
                    name: pick(doctors),
                    desc: '2 days × 1 time slot',
                    color: '#a78bfa',
                    w: 2, h: 1,
                    allowedDays: [0, 1, 2, 3, 4]
                },
                {
                    id: 'room',
                    name: pick(rooms),
                    desc: '1 day × 1 time slot',
                    color: '#34d399',
                    w: 1, h: 1,
                    allowedDays: [0, 1, 2, 3, 4]
                }
            ]
        };
    }

    // --- Census Data Integrity Generator ---
    function generateCensusPuzzle() {
        const usedLast = [];
        const rows = [];
        const rooms = [101, 104, 109, 201, 205, 212, 302, 308];
        for (let i = 0; i < 6; i++) {
            let last = pick(LAST_NAMES);
            while (usedLast.includes(last)) last = pick(LAST_NAMES);
            usedLast.push(last);
            const room = rooms[i];
            const wing = room < 200 ? 'East' : room < 300 ? 'North' : 'South';
            rows.push({
                patient: `${pick(FIRST_NAMES)[0]}. ${last}`,
                floorRoom: String(room),
                masterRoom: String(room),
                wing
            });
        }

        const errorIndex = randInt(0, rows.length - 1);
        const origRoom = parseInt(rows[errorIndex].masterRoom, 10);
        rows[errorIndex].floorRoom = String(origRoom + pick([-1, 1, 2]));

        return { rows, errorIndex };
    }

    // --- Printer Breakdown ("Murphy's Law") ---
    const PRINTER_FAULTS = [
        {
            id: 'paper_jam',
            name: 'Paper Jam',
            symptom: 'Loud CRUNCH sound, flashing orange feed tray, half-chewed referral sticking out!',
            hint: 'Mash the PULL button rapidly to clear the jammed sheet!'
        },
        {
            id: 'out_of_toner',
            name: 'Out of Toner',
            symptom: 'Pages printing ghost-white with faint gray streaks and "LOW DENSITY" blinking!',
            hint: 'Lock the new toner cartridge right when it crosses the green slot!'
        },
        {
            id: 'faulty_thermistor',
            name: 'Faulty Thermistor',
            symptom: 'Burning plastic smell, sparks near the fuser roller, error code "TEMP-E04"!',
            hint: 'Guide your pointer smoothly across the blue wire conduit without touching the red walls!'
        }
    ];

    window.SBG.data = {
        TODAY_STR,
        WEEKS,
        UPGRADES,
        AFFLICTIONS,
        VIRTUES,
        PHONE_SCENARIOS,
        MLTSS_PHONE_SERVICES,
        PRINTER_FAULTS,
        generatePatientPacket,
        generateCalendarPuzzle,
        generateCensusPuzzle,
        pick,
        randInt
    };
})();
