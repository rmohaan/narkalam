export function Mark() {
  return (
    <svg
      width="42"
      height="42"
      viewBox="-25 -25 50 50"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
    >
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={"rotate(" + i * 30 + ")"}>
          <path d="M0 -8 Q-7 -14 0 -22 Q7 -14 0 -8Z" />
          <path d="M0 -11V-17" />
          <circle cx="5.8" cy="-21" r=".75" />
        </g>
      ))}
      <circle r="7" />
      <circle r="4" fill="currentColor" />
    </svg>
  );
}
function Tower({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path fill="currentColor" d="M-43 0V-24H-38L-19 -122H19L38 -24H43V0Z" />
      {Array.from({ length: 8 }, (_, i) => {
        let w = 40 - i * 3;
        return (
          <g key={i} transform={`translate(0 ${-23 - i * 13})`}>
            <path
              d={`M-${w} 0h${w * 2}l3 -5 -5 2 -2 -5h-${w * 2 - 8}l-2 5 -5 -2Z`}
              fill="currentColor"
            />
            <path d={`M-${w} -2h${w * 2}`} stroke="#ffcfad" opacity=".48" />
            {Array.from({ length: 7 }, (_, j) => (
              <path
                key={j}
                transform={`translate(${((j - 3) * (w - 4)) / 3} 0)`}
                fill="#ffdaa8"
                opacity={j === 3 ? 0.63 : 0.29}
                d="M-1.6 -5v-4l1.6-2 1.6 2v4Z"
              />
            ))}
          </g>
        );
      })}
      <path fill="currentColor" d="M-24 -122q4 -1 6 -8q18 -8 36 0q2 7 6 8Z" />
      {[-15, -10, -5, 0, 5, 10, 15].map((i) => (
        <path
          key={i}
          transform={`translate(${i} -131)`}
          fill="currentColor"
          d="M-1 0l-1 -3 2-5 2 5-1 3Z"
        />
      ))}
      <path fill="#ffdab6" d="M-6 0v-14l6 -5 6 5V0Z" />
    </g>
  );
}
export function Scene() {
  return (
    <svg
      className="art"
      viewBox="0 0 830 300"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#e1def8" />
          <stop offset=".48" stopColor="#fddbc9" />
          <stop offset=".7" stopColor="#ffd7ab" />
          <stop offset="1" stopColor="#b9aedb" />
        </linearGradient>
        <linearGradient id="mist">
          <stop stopColor="#f3f0fc" />
          <stop offset=".46" stopColor="#f3f0fc" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#fff9cc" />
          <stop offset="1" stopColor="#ffaf59" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".7"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill="url(#sky)" d="M0 0H830V300H0Z" />
      <g transform="translate(483 140)" stroke="#fff6cf" fill="none">
        {[85, 90, 113, 145].map((r) => (
          <circle key={r} r={r} opacity=".65" />
        ))}
        {Array.from({ length: 64 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + i * 5.625 + ")"}
            opacity=".6"
            d={i % 2 ? "M0 -94V-100" : "M0 -95V-108M0 -118V-142"}
          />
        ))}
        <circle r="72" fill="url(#sun)" />
      </g>
      <path
        fill="#fff3e3"
        opacity=".55"
        d="M201 103q48-6 64-4 45-27 80-3 53-1 94 6Z M551 77q54-5 78-4 42-23 71-2l83 6Z M283 137q57-7 73-5l27-3 44 8Z"
      />
      <path
        fill="#cfafc6"
        d="M0 171Q120 90 240 159T438 166Q472 155 531 162T694 126L830 103V224H0Z"
      />
      <path
        fill="#a598c4"
        d="M0 202Q200 105 302 165T457 182Q498 174 540 177L758 145L830 122V228H0Z"
      />
      <path
        fill="#897da9"
        d="M0 210Q88 167 220 188L330 178Q413 201 511 194Q601 168 692 179L830 151V213H0Z"
      />
      <g color="#736494">
        <Tower x={370} y={197} s={0.35} />
        <Tower x={714} y={193} s={0.64} />
      </g>
      <g color="#574675">
        <Tower x={629} y={200} s={1.07} />
        <Tower x={562} y={200} s={0.46} />
        <Tower x={754} y={200} s={0.45} />
      </g>
      <path
        fill="#534572"
        d="M490 209l47-10h42v-7h21v-4h10v10h58v-8h59v-5h103v31H490Z"
      />
      {[532, 541, 671, 689, 702, 731, 787, 811, 818].map((x, i) => (
        <g
          key={x}
          transform={`translate(${x} 200) scale(${0.48 + (i % 5) * 0.125})`}
          fill="#574675"
        >
          <path d="M0 0Q0 -25 5 -45Q-2 -32 -4 0Z" />
          {[-85, -52, -25, 15, 47, 82, 116].map((a) => (
            <path
              key={a}
              transform={`translate(4 -43) rotate(${a})`}
              d="M0 0Q8 -24 25 -15Q11 -15 0 0"
            />
          ))}
        </g>
      ))}
      <path fill="#e9c3c2" d="M0 211H830V300H0Z" />
      <path
        fill="#ffe4bb"
        d="M421 211h118l-51 5 40 3-72 4 54 4-76 7 49-6-32-3 37-7Z"
      />
      {Array.from({ length: 90 }, (_, i) => (
        <rect
          key={i}
          x={(i * 97) % 830}
          y={212 + ((i * 13) % 70)}
          width={12 + (i % 43)}
          height={1 + (i % 2)}
          fill="#8673ad"
          opacity=".25"
        />
      ))}
      <path fill="#776696" d="M830 204l-209 8 34 4-86 8 67 3-36 6 230 29Z" />
      <path
        fill="#4a3b69"
        d="M830 188L759 205l-27 14-52 6 18 5-46 4-64 22-124 28 366 16Z"
      />
      {[
        [310, 85],
        [334, 72],
        [353, 92],
        [298, 103],
        [723, 46],
        [745, 59],
      ].map(([x, y], i) => (
        <path
          key={x}
          transform={`translate(${x} ${y}) scale(${i % 2 ? 0.72 : 1}) rotate(-9)`}
          fill="#6b567d"
          d="M-10 -3Q-3 -4 0 1Q4 -5 11 -4Q4 -2 0 4Q-5 -2 -10 -3"
        />
      ))}
      <rect width="100%" height="100%" filter="url(#grain)" opacity=".095" />
      <path fill="url(#mist)" d="M0 0H830V300H0Z" />
    </svg>
  );
}
