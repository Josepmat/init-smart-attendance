import React, { useState } from 'react';

// Common structures
interface ChartData {
  label: string;
  value: number;
}

interface PieChartData {
  label: string;
  value: number;
  color?: string;
}

// ----------------------------------------------------
// NEON SVG BAR CHART
// ----------------------------------------------------
export const BarChart: React.FC<{ data: ChartData[]; height?: number }> = ({ 
  data, 
  height = 200 
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  
  if (!data || data.length === 0) {
    return <div style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '20px' }}>No Data Available</div>;
  }

  const maxVal = Math.max(...data.map(d => d.value), 1);
  const chartWidth = 500;
  const chartHeight = height;
  const paddingLeft = 40;
  const paddingRight = 10;
  const paddingTop = 20;
  const paddingBottom = 30;
  
  const innerWidth = chartWidth - paddingLeft - paddingRight;
  const innerHeight = chartHeight - paddingTop - paddingBottom;
  
  const barWidth = (innerWidth / data.length) * 0.65;
  const barGap = (innerWidth / data.length) * 0.35;

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg 
        viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
        style={{ width: '100%', minWidth: '400px', display: 'block' }}
      >
        <defs>
          <linearGradient id="neonBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="1" />
            <stop offset="100%" stopColor="var(--secondary)" stopOpacity="0.15" />
          </linearGradient>
          <filter id="neonGlowBar">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        
        {/* Horizontal gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = paddingTop + innerHeight * (1 - ratio);
          const gridVal = Math.round(maxVal * ratio);
          return (
            <g key={idx}>
              <line 
                x1={paddingLeft} 
                y1={y} 
                x2={chartWidth - paddingRight} 
                y2={y} 
                stroke="rgba(255, 255, 255, 0.05)" 
                strokeDasharray="4 4" 
              />
              <text 
                x={paddingLeft - 8} 
                y={y + 4} 
                fill="var(--text-muted)" 
                fontSize="10" 
                textAnchor="end"
                fontFamily="var(--font-mono)"
              >
                {gridVal}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {data.map((item, idx) => {
          const barHeight = (item.value / maxVal) * innerHeight;
          const x = paddingLeft + idx * (barWidth + barGap) + barGap / 2;
          const y = paddingTop + innerHeight - barHeight;
          const isHovered = hoveredIdx === idx;

          return (
            <g 
              key={idx} 
              onMouseEnter={() => setHoveredIdx(idx)} 
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Actual bar rectangle */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barHeight, 2)}
                fill="url(#neonBarGrad)"
                rx="3"
                filter={isHovered ? "url(#neonGlowBar)" : undefined}
                style={{ transition: 'all 0.2s ease' }}
              />

              {/* Hover Value text overlay */}
              {isHovered && (
                <text
                  x={x + barWidth / 2}
                  y={y - 8}
                  fill="var(--primary)"
                  fontSize="11"
                  fontWeight="bold"
                  textAnchor="middle"
                  fontFamily="var(--font-mono)"
                >
                  {item.value}
                </text>
              )}

              {/* X Axis Label */}
              <text
                x={x + barWidth / 2}
                y={chartHeight - 10}
                fill={isHovered ? '#fff' : 'var(--text-secondary)'}
                fontSize="9"
                textAnchor="middle"
                style={{ transition: 'fill 0.2s' }}
              >
                {item.label.length > 10 ? item.label.substring(0, 8) + '..' : item.label}
              </text>
            </g>
          );
        })}

        {/* X & Y Baseline */}
        <line 
          x1={paddingLeft} 
          y1={paddingTop + innerHeight} 
          x2={chartWidth - paddingRight} 
          y2={paddingTop + innerHeight} 
          stroke="rgba(255, 255, 255, 0.15)" 
        />
      </svg>
    </div>
  );
};

// ----------------------------------------------------
// NEON SVG LINE CHART
// ----------------------------------------------------
export const LineChart: React.FC<{ data: ChartData[]; height?: number }> = ({ 
  data, 
  height = 200 
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return <div style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '20px' }}>No Data Available</div>;
  }

  const maxVal = Math.max(...data.map(d => d.value), 100);
  const chartWidth = 500;
  const chartHeight = height;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 30;

  const innerWidth = chartWidth - paddingLeft - paddingRight;
  const innerHeight = chartHeight - paddingTop - paddingBottom;

  // Build points coordinate string (guard single-point datasets against 0/0 NaN)
  const points = data.map((item, idx) => {
    const x = data.length === 1
      ? paddingLeft + innerWidth / 2
      : paddingLeft + (idx / (data.length - 1)) * innerWidth;
    const y = paddingTop + innerHeight - (item.value / maxVal) * innerHeight;
    return { x, y, item, idx };
  });

  // SVG Line path string
  let pathD = "";
  if (points.length > 0) {
    pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      pathD += ` L ${points[i].x} ${points[i].y}`;
    }
  }

  // Shadow fill path
  const areaD = points.length > 0 
    ? `${pathD} L ${points[points.length - 1].x} ${paddingTop + innerHeight} L ${points[0].x} ${paddingTop + innerHeight} Z`
    : "";

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg 
        viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
        style={{ width: '100%', minWidth: '400px', display: 'block' }}
      >
        <defs>
          <linearGradient id="lineAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.00" />
          </linearGradient>
          <filter id="neonGlowLine">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = paddingTop + innerHeight * (1 - ratio);
          const gridVal = Math.round(maxVal * ratio);
          return (
            <g key={idx}>
              <line 
                x1={paddingLeft} 
                y1={y} 
                x2={chartWidth - paddingRight} 
                y2={y} 
                stroke="rgba(255, 255, 255, 0.05)" 
                strokeDasharray="4 4" 
              />
              <text 
                x={paddingLeft - 8} 
                y={y + 4} 
                fill="var(--text-muted)" 
                fontSize="10" 
                textAnchor="end"
                fontFamily="var(--font-mono)"
              >
                {gridVal}%
              </text>
            </g>
          );
        })}

        {/* Bottom baseline */}
        <line 
          x1={paddingLeft} 
          y1={paddingTop + innerHeight} 
          x2={chartWidth - paddingRight} 
          y2={paddingTop + innerHeight} 
          stroke="rgba(255, 255, 255, 0.15)" 
        />

        {/* Glow fill area under line */}
        {areaD && (
          <path d={areaD} fill="url(#lineAreaGrad)" />
        )}

        {/* Main Line path */}
        {pathD && (
          <path 
            d={pathD} 
            fill="none" 
            stroke="var(--primary)" 
            strokeWidth="3" 
            filter="url(#neonGlowLine)"
          />
        )}

        {/* Point markers */}
        {points.map((pt, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g 
              key={idx}
              onMouseEnter={() => setHoveredIdx(idx)} 
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Interactive larger overlay circle */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r="10"
                fill="transparent"
              />
              
              {/* Visual circle dot */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 6 : 4}
                fill={isHovered ? '#fff' : 'var(--primary)'}
                stroke="#0B0B0B"
                strokeWidth="2"
                style={{ transition: 'all 0.15s ease' }}
              />

              {/* Tooltip value */}
              {isHovered && (
                <g>
                  <rect
                    x={pt.x - 30}
                    y={pt.y - 28}
                    width="60"
                    height="20"
                    rx="4"
                    fill="#171717"
                    stroke="var(--primary)"
                    strokeWidth="1"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 15}
                    fill="var(--primary)"
                    fontSize="10"
                    fontWeight="bold"
                    textAnchor="middle"
                    fontFamily="var(--font-mono)"
                  >
                    {pt.item.value}%
                  </text>
                </g>
              )}

              {/* X Axis Label */}
              <text
                x={pt.x}
                y={chartHeight - 10}
                fill={isHovered ? '#fff' : 'var(--text-secondary)'}
                fontSize="9"
                textAnchor="middle"
                style={{ transition: 'fill 0.2s' }}
              >
                {pt.item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// ----------------------------------------------------
// NEON SVG PIE / DONUT CHART
// ----------------------------------------------------
export const PieChart: React.FC<{ data: PieChartData[] }> = ({ 
  data 
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return <div style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '20px' }}>No Data Available</div>;
  }

  const total = data.reduce((sum, item) => sum + item.value, 0);
  const defaultColors = ['#00FF88', '#00CC66', '#34C759', '#00D2FF', '#FFCC00', '#FF3B30'];
  
  let accumulatedPercent = 0;

  return (
    <div style={pieWrapperStyle}>
      <svg viewBox="0 0 160 160" style={pieSvgStyle}>
        <defs>
          <filter id="donutGlow">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        
        {data.map((item, idx) => {
          const color = item.color || defaultColors[idx % defaultColors.length];
          const percentage = total > 0 ? (item.value / total) * 100 : 0;
          const isHovered = hoveredIdx === idx;
          
          const radius = 45;
          const circ = 2 * Math.PI * radius;
          const strokeLength = (percentage / 100) * circ;
          const strokeOffset = -((accumulatedPercent / 100) * circ);
          
          accumulatedPercent += percentage;

          return (
            <circle
              key={idx}
              cx="80"
              cy="80"
              r={radius}
              fill="transparent"
              stroke={color}
              strokeWidth={isHovered ? 14 : 10}
              strokeDasharray={`${strokeLength} ${circ}`}
              strokeDashoffset={strokeOffset}
              transform="rotate(-90 80 80)"
              filter={isHovered ? "url(#donutGlow)" : undefined}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                transition: 'stroke-width 0.2s ease, filter 0.2s',
                cursor: 'pointer'
              }}
            />
          );
        })}

        {/* Center overlay circle to lock in the donut look */}
        <circle cx="80" cy="80" r="32" fill="#171717" />
        
        {/* Core Info Display text inside Donut hole */}
        <text 
          x="80" 
          y="78" 
          fill="var(--text-secondary)" 
          fontSize="8" 
          fontWeight="500" 
          textAnchor="middle"
          style={{ textTransform: 'uppercase' }}
        >
          {hoveredIdx !== null ? data[hoveredIdx].label : 'Total'}
        </text>
        <text 
          x="80" 
          y="94" 
          fill="#fff" 
          fontSize="14" 
          fontWeight="bold" 
          textAnchor="middle"
          fontFamily="var(--font-mono)"
        >
          {hoveredIdx !== null 
            ? `${total > 0 ? Math.round((data[hoveredIdx].value / total) * 100) : 0}%` 
            : total
          }
        </text>
      </svg>

      {/* Grid Legend labels */}
      <div style={legendContainerStyle}>
        {data.map((item, idx) => {
          const color = item.color || defaultColors[idx % defaultColors.length];
          const isHovered = hoveredIdx === idx;
          return (
            <div 
              key={idx} 
              style={{
                ...legendItemStyle,
                opacity: hoveredIdx !== null && !isHovered ? 0.4 : 1
              }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div style={{ ...colorIndicatorStyle, backgroundColor: color }} />
              <span style={legendTextStyle}>{item.label}</span>
              <span style={legendValueStyle}>{item.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const pieWrapperStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '24px',
  padding: '10px 0'
};

const pieSvgStyle: React.CSSProperties = {
  width: '180px',
  height: '180px'
};

const legendContainerStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, 1fr)',
  gap: '10px 16px',
  width: '100%'
};

const legendItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  cursor: 'pointer',
  transition: 'opacity 0.2s'
};

const colorIndicatorStyle: React.CSSProperties = {
  width: '10px',
  height: '10px',
  borderRadius: '50%',
  flexShrink: 0
};

const legendTextStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  color: 'var(--text-secondary)',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  maxWidth: '85px'
};

const legendValueStyle: React.CSSProperties = {
  fontSize: '0.85rem',
  fontWeight: 'bold',
  color: '#fff',
  fontFamily: 'var(--font-mono)',
  marginLeft: 'auto'
};
