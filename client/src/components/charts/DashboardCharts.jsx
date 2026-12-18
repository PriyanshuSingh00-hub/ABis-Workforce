export const DepartmentBarChart = ({ departments = [] }) => {
  if (!departments.length) {
    return (
      <div style={{ color: 'var(--text-secondary)', fontSize: 13, padding: '16px 0' }}>
        No department distribution data available yet.
      </div>
    );
  }

  const maxCount = Math.max(...departments.map((d) => d.employeeCount || 0), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {departments.map((dept) => {
        const count = dept.employeeCount || 0;
        const activeCount = dept.activeCount || 0;
        const pct = Math.round((count / maxCount) * 100);
        const activePct = count > 0 ? Math.round((activeCount / count) * pct) : 0;

        return (
          <div key={dept._id || dept.name}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 5,
                fontSize: 13,
              }}
            >
              <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{dept.name}</span>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>
                <strong>{count}</strong> {count === 1 ? 'employee' : 'employees'} ({activeCount} active)
              </span>
            </div>
            <div
              style={{
                height: 10,
                background: '#eef2f6',
                borderRadius: 999,
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  background: '#bfdbfe',
                  borderRadius: 999,
                  position: 'relative',
                  transition: 'width 0.35s ease',
                }}
              >
                <div
                  style={{
                    width: pct > 0 ? `${Math.round((activePct / pct) * 100)}%` : '0%',
                    height: '100%',
                    background: '#2563eb',
                    borderRadius: 999,
                  }}
                />
              </div>
            </div>
          </div>
        );
      })}
      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: '#2563eb', display: 'inline-block' }} />
          Active
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: '#bfdbfe', display: 'inline-block' }} />
          Total Assigned
        </span>
      </div>
    </div>
  );
};

export const DonutBreakdownChart = ({ segments = [], centerLabel = 'Total', centerValue = 0 }) => {
  const total = segments.reduce((sum, s) => sum + (s.value || 0), 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const computedSegments = segments.reduce(
    (acc, seg) => {
      if (!seg.value || total === 0) return acc;
      const segmentLength = (seg.value / total) * circumference;
      acc.items.push({
        ...seg,
        dashArray: `${segmentLength} ${circumference - segmentLength}`,
        dashOffset: -acc.offset,
      });
      acc.offset += segmentLength;
      return acc;
    },
    { items: [], offset: 0 }
  ).items;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: 140, height: 140, flexShrink: 0 }}>
        <svg width="140" height="140" viewBox="0 0 140 140">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#eef2f6"
            strokeWidth="16"
          />
          {computedSegments.map((seg) => (
            <circle
              key={seg.label}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="16"
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              transform="rotate(-90 70 70)"
            />
          ))}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.1 }}>
            {centerValue}
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{centerLabel}</span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 160, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div
              key={seg.label}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--text-primary)' }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: seg.color,
                    display: 'inline-block',
                  }}
                />
                {seg.label}
              </span>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                {seg.value} <span style={{ fontWeight: 400, fontSize: 12 }}>({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
