import React from 'react';

interface HeaderAntTrackProps {
  isDark: boolean;
}

type CargoType = 'paper' | 'shield' | 'check';

const MARCHERS: Array<{
  id: string;
  delay: string;
  duration: string;
  cargo: CargoType;
}> = [
  { id: 'ant-paper', delay: '0s', duration: '26s', cargo: 'paper' },
  { id: 'ant-shield', delay: '-8.6s', duration: '26s', cargo: 'shield' },
  { id: 'ant-check', delay: '-17.2s', duration: '26s', cargo: 'check' },
];

export const HeaderAntTrack: React.FC<HeaderAntTrackProps> = ({ isDark }) => {
  const antBodyFill = isDark ? '#FBBF24' : '#0F294A';
  const antLegStroke = isDark ? '#F59E0B' : '#1E3A5F';
  const cargoAccent = isDark ? '#60A5FA' : '#DC2626';
  const cargoPaperFill = isDark ? '#F8FAFC' : '#FFFFFF';
  const cargoLineStroke = isDark ? '#0F294A' : '#0F294A';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-3.5 overflow-hidden select-none"
    >
      {MARCHERS.map((ant) => (
        <div
          key={ant.id}
          className="ant-marcher absolute bottom-[1px] left-0 will-change-transform"
          style={{
            animationDuration: ant.duration,
            animationDelay: ant.delay,
          }}
        >
          <svg
            width="28"
            height="14"
            viewBox="0 0 28 14"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="block"
          >
            {/* Exam-themed cargo balanced over the ant's thorax */}
            {ant.cargo === 'paper' && (
              <g>
                <rect
                  x="7"
                  y="0.5"
                  width="7"
                  height="6"
                  rx="1"
                  fill={cargoPaperFill}
                  stroke={cargoAccent}
                  strokeWidth="0.9"
                />
                <line
                  x1="8.7"
                  y1="2.4"
                  x2="12.3"
                  y2="2.4"
                  stroke={cargoLineStroke}
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />
                <line
                  x1="8.7"
                  y1="4.2"
                  x2="11.4"
                  y2="4.2"
                  stroke={cargoAccent}
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />
              </g>
            )}

            {ant.cargo === 'shield' && (
              <g>
                <path
                  d="M10.5 0.6L14 1.9V4.2C14 5.7 12.4 6.8 10.5 7.3C8.6 6.8 7 5.7 7 4.2V1.9L10.5 0.6Z"
                  fill={cargoAccent}
                  stroke={cargoPaperFill}
                  strokeWidth="0.7"
                />
                <path
                  d="M9.3 3.9L10.2 4.8L11.9 3.0"
                  stroke="#FFFFFF"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {ant.cargo === 'check' && (
              <g>
                <circle
                  cx="10.5"
                  cy="3.6"
                  r="3.1"
                  fill={cargoPaperFill}
                  stroke={cargoAccent}
                  strokeWidth="0.9"
                />
                <path
                  d="M9.0 3.7L10.1 4.7L12.1 2.6"
                  stroke={cargoAccent}
                  strokeWidth="1.0"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {/* Segmented scout ant silhouette facing right */}
            <ellipse cx="4.8" cy="9.6" rx="3.4" ry="2.2" fill={antBodyFill} />
            <ellipse cx="11.2" cy="9.8" rx="2.3" ry="1.5" fill={antBodyFill} />
            <circle cx="16.2" cy="9.2" r="1.9" fill={antBodyFill} />

            {/* Antennae */}
            <path
              d="M17.6 8.2L20.1 6.7M17.8 9.0L20.4 8.5"
              stroke={antLegStroke}
              strokeWidth="0.95"
              strokeLinecap="round"
            />

            {/* Alternating tripod-gait legs */}
            <g className="ant-leg-a" stroke={antLegStroke} strokeWidth="0.95" strokeLinecap="round">
              <path d="M9.5 10.6L8.1 13.4" />
              <path d="M12.9 10.5L14.2 13.4" />
              <path d="M5.6 10.8L4.0 13.4" />
            </g>
            <g className="ant-leg-b" stroke={antLegStroke} strokeWidth="0.95" strokeLinecap="round">
              <path d="M11.1 10.6L11.0 13.4" />
              <path d="M14.3 10.2L16.3 13.4" />
              <path d="M7.0 10.8L6.2 13.4" />
            </g>
          </svg>
        </div>
      ))}
    </div>
  );
};
