// Flat illustrations of a car and a driver. All colours come from CSS variables (see app/landing.css),
// so they follow the phone's light or dark setting. The movement is in app/motion.css. No images are downloaded.

function Wheel({ cx }: { cx: number }) {
    return (
        <g>
            <circle cx={cx} cy={104} r={26} className="a-tire" />
            <circle cx={cx} cy={104} r={13} className="a-hub" />
            <circle cx={cx} cy={104} r={4} className="a-tire" />
        </g>
    );
}

// Sits with its wheels on y = 130, spans x 10 to 320
export function CarShape() {
    return (
        <g>
            <ellipse cx="165" cy="131" rx="168" ry="7" className="a-shadow" />
            <path
                className="a-car"
                d="M10 95 L10 72 Q10 59 24 56 L72 48 L100 22 Q108 14 120 14 L214 14 Q227 14 237 24 L264 48 L298 54 Q320 58 320 76 L320 95 Q320 104 311 104 L19 104 Q10 104 10 95 Z"
            />
            <path className="a-cardk" d="M10 88 L320 88 L320 95 Q320 104 311 104 L19 104 Q10 104 10 95 Z" />
            <path className="a-glass" d="M112 25 Q116 21 124 21 L160 21 L160 47 L100 47 Z" />
            <path className="a-glass" d="M170 21 L212 21 Q220 21 226 28 L246 47 L170 47 Z" />
            <path d="M166 21 L166 86" className="a-door" />
            <rect x="150" y="58" width="12" height="4" rx="2" className="a-cardk" />
            <rect x="186" y="58" width="12" height="4" rx="2" className="a-cardk" />
            <rect x="305" y="60" width="14" height="10" rx="4" fill="#fde68a" />
            <rect x="9" y="62" width="8" height="14" rx="3" fill="#ef4444" />
            <rect x="24" y="76" width="46" height="13" rx="2" fill="#fcd34d" stroke="#0f172a" strokeWidth="1" />
            <text x="47" y="86" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#0f172a" fontFamily="Arial, Helvetica, sans-serif">
                KDA 123A
            </text>
            <path d="M49 104 A31 31 0 0 1 111 104 Z" className="a-arch" />
            <path d="M221 104 A31 31 0 0 1 283 104 Z" className="a-arch" />
            <Wheel cx={80} />
            <Wheel cx={252} />
        </g>
    );
}

// Feet at (0, 0), waving with a car key in the raised hand
export function DriverShape() {
    return (
        <g>
            <ellipse cx="0" cy="3" rx="30" ry="5" className="a-shadow" />
            <rect x="-15" y="-80" width="13" height="78" rx="5" className="a-pants" />
            <rect x="2" y="-80" width="13" height="78" rx="5" className="a-pants" />
            <ellipse cx="-9" cy="-2" rx="12" ry="5.5" fill="#111827" />
            <ellipse cx="9" cy="-2" rx="12" ry="5.5" fill="#111827" />
            <rect x="-35" y="-136" width="12" height="62" rx="6" className="a-jacket" />
            <circle cx="-29" cy="-72" r="6.5" fill="#8d5524" />
            <path d="M-25 -78 L-25 -126 Q-25 -141 -10 -141 L10 -141 Q25 -141 25 -126 L25 -78 Z" className="a-jacket" />
            <path d="M-9 -141 L0 -124 L9 -141 Z" fill="#f8fafc" />

            {/* The raised arm, hand and key move together */}
            <g className="a-wave">
                <path d="M20 -128 L42 -150 L44 -178" className="a-armline" />
                <circle cx="44" cy="-184" r="7" fill="#8d5524" />
                <g transform="translate(44 -202)" fill="none" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="0" cy="-3" r="5" />
                    <path d="M0 2 V14 M0 9 H5 M0 13 H4" />
                </g>
            </g>

            <rect x="-5" y="-148" width="10" height="9" fill="#7a4a1d" />
            <circle cx="0" cy="-162" r="17" fill="#8d5524" />
            <path d="M-18 -164 Q-18 -182 0 -182 Q18 -182 18 -164 Q10 -173 0 -173 Q-10 -173 -18 -164 Z" fill="#1f1307" />
            <circle cx="-6" cy="-161" r="1.9" fill="#1f1307" />
            <circle cx="6" cy="-161" r="1.9" fill="#1f1307" />
            <path d="M-6 -153 Q0 -148 6 -153" fill="none" stroke="#1f1307" strokeWidth="1.8" strokeLinecap="round" />
        </g>
    );
}

const BUILDINGS = [
    { x: 20, w: 54, h: 150 },
    { x: 82, w: 40, h: 105 },
    { x: 130, w: 60, h: 190 },
    { x: 198, w: 46, h: 120 },
    { x: 252, w: 70, h: 160 },
    { x: 330, w: 44, h: 100 },
    { x: 382, w: 58, h: 175 },
    { x: 448, w: 40, h: 115 },
    { x: 496, w: 64, h: 140 },
];

export function HeroScene() {
    return (
        <svg
            viewBox="0 0 560 600"
            preserveAspectRatio="xMidYMax slice"
            role="img"
            aria-label="Illustration of a driver waving beside a car on a Nairobi street"
            className="l-art"
        >
            <circle cx="120" cy="130" r="64" className="a-sun" />
            <g className="a-cloud">
                <ellipse cx="300" cy="86" rx="46" ry="14" />
                <ellipse cx="330" cy="74" rx="30" ry="14" />
                <ellipse cx="270" cy="78" rx="26" ry="12" />
                <ellipse cx="470" cy="56" rx="38" ry="11" />
                <ellipse cx="494" cy="46" rx="24" ry="11" />
            </g>
            {BUILDINGS.map((b, i) => (
                <rect key={b.x} x={b.x} y={440 - b.h} width={b.w} height={b.h} rx="3" className={i % 2 ? "a-sky2" : "a-sky1"} />
            ))}
            <rect x="0" y="440" width="560" height="15" className="a-curb" />
            <rect x="0" y="455" width="560" height="145" className="a-road" />
            <line x1="0" y1="548" x2="560" y2="548" className="a-lane" strokeDasharray="30 22" />

            <path d="M278 352 C 290 282 384 290 400 216" className="a-route" />
            <g className="a-pin">
                <path
                    d="M400 214 C 400 214 372 184 372 164 A28 28 0 1 1 428 164 C 428 184 400 214 400 214 Z"
                    fill="#f59e0b"
                    stroke="#ffffff"
                    strokeWidth="3"
                />
                <circle cx="400" cy="164" r="10" fill="#ffffff" />
            </g>

            <g transform="translate(110 348)">
                <g className="a-drive">
                    <CarShape />
                </g>
            </g>
            <g transform="translate(492 476)">
                <DriverShape />
            </g>
        </svg>
    );
}

export function DriverBandScene() {
    return (
        <svg viewBox="0 0 420 230" role="img" aria-label="A car on the road" className="l-driver-svg">
            <circle cx="352" cy="54" r="26" fill="#fbbf24" opacity="0.92" />
            <rect x="0" y="176" width="420" height="54" fill="rgba(15, 23, 42, 0.55)" />
            <line x1="0" y1="206" x2="420" y2="206" stroke="rgba(255,255,255,0.55)" strokeWidth="3" strokeDasharray="26 20" />
            <g transform="translate(46 48)">
                <g className="a-onband a-bandcar">
                    <CarShape />
                </g>
            </g>
        </svg>
    );
}