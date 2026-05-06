import type { GraphStats } from '../types';

interface Props {
  stats: GraphStats;
}

function densityLabel(d: number): string {
  if (d === 0) return 'No connections yet';
  if (d < 0.15) return 'Sparse — many independent relationships';
  if (d < 0.4) return 'Moderate — some clustering';
  if (d < 0.7) return 'Dense — highly interconnected';
  return 'Very dense — almost everyone knows everyone';
}

function pct(n: number) { return `${(n * 100).toFixed(1)}%`; }

export default function StatsPanel({ stats }: Props) {
  const sorted = [...stats.nodes].sort(
    (a, b) => b.betweennessCentrality - a.betweennessCentrality
  );
  const topCentral = sorted.slice(0, 3).filter(n => n.betweennessCentrality > 0);
  const bridges = stats.nodes.filter(n => n.isBridge);

  const avgClustering =
    stats.nodes.length > 0
      ? stats.nodes.reduce((s, n) => s + n.clusteringCoefficient, 0) / stats.nodes.length
      : 0;

  return (
    <div className="stats-panel">
      <h3>Network overview</h3>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-value">{stats.nodeCount}</span>
          <span className="stat-label">People</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.edgeCount}</span>
          <span className="stat-label">Connections</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pct(stats.density)}</span>
          <span className="stat-label">Density</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{pct(avgClustering)}</span>
          <span className="stat-label">Avg clustering</span>
        </div>
      </div>

      <p className="stat-interpretation">{densityLabel(stats.density)}</p>

      {bridges.length > 0 && (
        <div className="stat-section">
          <h4>Bridge nodes <span className="badge orange">{bridges.length}</span></h4>
          <p className="muted small">Removing these would disconnect parts of your graph.</p>
          <ul className="stat-list">
            {bridges.map(n => <li key={n.id}><span className="dot orange" />{n.name}</li>)}
          </ul>
        </div>
      )}

      {topCentral.length > 0 && (
        <div className="stat-section">
          <h4>Most central</h4>
          <p className="muted small">Highest betweenness — key connectors in your network.</p>
          <ul className="stat-list">
            {topCentral.map((n, i) => (
              <li key={n.id}>
                <span className="rank">#{i + 1}</span>
                {n.name}
                <span className="muted small">{pct(n.betweennessCentrality)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {stats.nodeCount < 3 && (
        <p className="muted small" style={{ marginTop: 16 }}>
          Add more people and connections to see meaningful statistics.
        </p>
      )}
    </div>
  );
}
