import { useEffect, useState, useMemo } from 'react';
import { useGraph } from './hooks/useGraph';
import GraphCanvas from './components/GraphCanvas';
import NodeForm from './components/NodeForm';
import EdgeForm from './components/EdgeForm';
import NodeDetail from './components/NodeDetail';
import StatsPanel from './components/StatsPanel';
import MeForm from './components/MeForm';
import TagInput from './components/TagInput';
import ThemePicker from './components/ThemePicker';
import LandingPage from './components/LandingPage';
import { PROPERTY_KEYS } from './types';
import { loadTheme, applyTheme, type Theme } from './themes';
import './App.css';

type SidebarView = 'network' | 'add-node' | 'add-edge' | 'stats' | 'me';

export default function App() {
  const graph = useGraph();
  const [view, setView] = useState<SidebarView>('network');
  const [landingState, setLandingState] = useState<'landing' | 'exiting' | 'app'>('landing');
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [propFilters, setPropFilters] = useState<Record<string, string>>({});
  const [minStrength, setMinStrength] = useState(1);
  const [search, setSearch] = useState('');
  const [ctrlNodeId, setCtrlNodeId] = useState<number | null>(null);
  const [quickEdge, setQuickEdge] = useState<{ srcId: number; tgtId: number } | null>(null);
  const [quickEdgeStrength, setQuickEdgeStrength] = useState(3);
  const [quickEdgeError, setQuickEdgeError] = useState('');
  const [theme, setTheme] = useState<Theme>(() => {
    const t = loadTheme();
    applyTheme(t);
    return t;
  });

  const handleThemeChange = (t: Theme) => { applyTheme(t); setTheme(t); };

  useEffect(() => { graph.refresh(); }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  const enterApp = () => {
    setLandingState('exiting');
    window.setTimeout(() => {
      setLandingState('app');
      if (!graph.me) setView('me');
    }, 650);
  };

  // For each property key, collect unique non-empty values across all nodes
  const propValueOptions = useMemo(() => {
    const options: Record<string, string[]> = {};
    for (const { key } of PROPERTY_KEYS) {
      const vals = new Set<string>();
      for (const n of graph.mergedNodes) {
        const v = n.properties[key];
        if (v) vals.add(v);
      }
      options[key] = [...vals].sort();
    }
    return options;
  }, [graph.mergedNodes]);

  const activePropKeys = PROPERTY_KEYS.filter(p => propValueOptions[p.key].length > 0);

  const handleSelectNode = (id: number | null) => setSelectedNodeId(id);

  const handleDeleteNode = async (id: number) => {
    await graph.deleteNode(id);
    setSelectedNodeId(null);
  };

  const filteredNodes = useMemo(() => graph.mergedNodes.filter(n => {
    if (n.is_self) return true; // always keep self node visible
    if (!n.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterTags.length > 0 && !filterTags.every(t => n.tags.includes(t))) return false;
    for (const [key, val] of Object.entries(propFilters)) {
      if (!val) continue;
      if ((n.properties[key] ?? '').toLowerCase() !== val.toLowerCase()) return false;
    }
    return true;
  }), [graph.mergedNodes, search, filterTags, propFilters]);

  const filteredNodeList = filteredNodes.filter(n => !n.is_self);

  const clearFilters = () => { setSearch(''); setFilterTags([]); setPropFilters({}); };
  const hasFilters = search || filterTags.length > 0 || Object.values(propFilters).some(Boolean);

  const activeView = !graph.loading && !graph.me ? 'me' : view;
  const resolvedLandingState = graph.me ? 'app' : landingState;
  const showLanding = !graph.loading && !graph.me && landingState !== 'app';

  return (
    <>
    {showLanding && <LandingPage exiting={landingState === 'exiting'} onEnter={enterApp} />}
    <div className={`app${selectedNodeId !== null ? ' with-detail' : ''}${resolvedLandingState === 'app' ? ' app-visible' : ' app-hidden'}`}>
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-row">
            <span className="logo">socio</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <ThemePicker current={theme} onChange={handleThemeChange} />
              <button
                className={`me-tab-btn${activeView === 'me' ? ' active' : ''}`}
                onClick={() => setView('me')}
                title="Your profile"
              >
                {graph.me ? graph.me.name[0].toUpperCase() : '?'}
              </button>
            </div>
          </div>
          <nav className="tab-nav">
            <button
              className={activeView === 'network' || activeView === 'add-node' || activeView === 'add-edge' ? 'active' : ''}
              onClick={() => setView('network')}
            >
              Network
            </button>
            <button
              className={activeView === 'stats' ? 'active' : ''}
              onClick={() => setView('stats')}
            >
              Stats
            </button>
          </nav>
        </div>

        <div className="sidebar-body">
          {activeView === 'me' && (
            <MeForm
              key={graph.me?.id ?? 'new-profile'}
              me={graph.me}
              tags={graph.tags}
              propOptions={propValueOptions}
              onSave={async data => { await graph.saveMe(data); setView('network'); }}
            />
          )}

          {activeView === 'network' && (
            <>
              <div className="action-row">
                <button className="btn-primary" onClick={() => setView('add-node')}>+ Person</button>
                <button
                  className="btn-secondary"
                  onClick={() => setView('add-edge')}
                  disabled={graph.nodes.length < 2}
                >
                  + Connection
                </button>
              </div>

              <div className="filter-section">
                <input
                  className="search-input"
                  placeholder="Search people…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />

                <TagInput
                  value={filterTags}
                  onChange={setFilterTags}
                  suggestions={graph.tags}
                />

                {activePropKeys.map(p => (
                  <label key={p.key} className="prop-filter-label">
                    {p.label}
                    <select
                      value={propFilters[p.key] ?? ''}
                      onChange={e => setPropFilters(prev => ({ ...prev, [p.key]: e.target.value }))}
                      className="prop-filter-select"
                    >
                      <option value="">All</option>
                      {propValueOptions[p.key].map(v => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                ))}

                <label className="strength-filter">
                  Min strength: <strong>{minStrength}</strong>
                  <input
                    type="range" min={1} max={5} value={minStrength}
                    onChange={e => setMinStrength(Number(e.target.value))}
                    className="strength-slider"
                  />
                </label>

                {hasFilters && (
                  <button className="btn-ghost btn-sm" onClick={clearFilters}>
                    × Clear filters
                  </button>
                )}
              </div>

              <div className="node-list">
                {graph.loading && <p className="muted">Loading…</p>}
                {!graph.loading && filteredNodeList.length === 0 && (
                  <p className="muted">No people match the current filters.</p>
                )}
                {filteredNodeList.map(n => (
                  <div
                    key={n.id}
                    className={`node-list-item${selectedNodeId === n.id ? ' selected' : ''}`}
                    onClick={() => handleSelectNode(n.id)}
                  >
                    <div className="node-list-name">{n.name}</div>
                    {n.tags.length > 0 && (
                      <div className="node-list-tags">
                        {n.tags.map(t => <span key={t} className="tag-chip small">{t}</span>)}
                      </div>
                    )}
                    {Object.entries(n.properties).filter(([, v]) => v).length > 0 && (
                      <div className="node-list-props">
                        {PROPERTY_KEYS.filter(p => n.properties[p.key]).map(p => (
                          <span key={p.key} className="prop-pill">
                            <span className="prop-pill-key">{p.label}</span> {n.properties[p.key]}
                          </span>
                        ))}
                      </div>
                    )}
                    {n.stat && (
                      <div className="node-list-meta">
                        <span className="muted small">{n.stat.degree.total} connection{n.stat.degree.total !== 1 ? 's' : ''}</span>
                        {n.stat.isBridge && <span className="badge orange">bridge</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {activeView === 'add-node' && (
            <NodeForm
              tags={graph.tags}
              nodes={graph.nodes}
              propOptions={propValueOptions}
              onSubmit={async (data, connections) => {
                const newId = await graph.addNode(data);
                for (const c of connections) {
                  await graph.addEdge({ source_id: newId, target_id: c.targetId, strength: c.strength });
                  if (c.bidir) {
                    try {
                      await graph.addEdge({ source_id: c.targetId, target_id: newId, strength: c.strength });
                    } catch { /* reverse already exists */ }
                  }
                }
                setView('network');
              }}
              onCancel={() => setView('network')}
            />
          )}

          {activeView === 'add-edge' && (
            <EdgeForm
              nodes={graph.nodes}
              onSubmit={async data => { await graph.addEdge(data); setView('network'); }}
              onCancel={() => setView('network')}
            />
          )}

          {activeView === 'stats' && graph.stats && <StatsPanel stats={graph.stats} />}
          {activeView === 'stats' && !graph.stats && <p className="muted">Loading stats…</p>}
        </div>
      </aside>

      <main className="main">
        <GraphCanvas
          nodes={filteredNodes}
          edges={graph.edges}
          selectedNodeId={selectedNodeId}
          onSelectNode={handleSelectNode}
          minStrength={minStrength}
          ctrlNodeId={ctrlNodeId}
          onCtrlNodeSelect={setCtrlNodeId}
          onCtrlEdgeRequest={(srcId, tgtId) => {
            setQuickEdgeStrength(3);
            setQuickEdgeError('');
            setQuickEdge({ srcId, tgtId });
          }}
        />
        {ctrlNodeId !== null && !quickEdge && (
          <div className="quick-edge-hint">
            Ctrl+click another person to connect
            <button onClick={() => setCtrlNodeId(null)}>✕</button>
          </div>
        )}
        {quickEdge !== null && (() => {
          const src = graph.nodes.find(n => n.id === quickEdge.srcId);
          const tgt = graph.nodes.find(n => n.id === quickEdge.tgtId);
          return (
            <div className="quick-edge-modal-backdrop" onClick={() => setQuickEdge(null)}>
              <div className="quick-edge-modal" onClick={e => e.stopPropagation()}>
                <h3>Create connection</h3>
                <p className="quick-edge-names">
                  <strong>{src?.name ?? '?'}</strong> → <strong>{tgt?.name ?? '?'}</strong>
                </p>
                <label className="quick-edge-strength-label">
                  Strength
                  <div className="quick-edge-strength-row">
                    {[1, 2, 3, 4, 5].map(s => (
                      <button
                        key={s}
                        className={`strength-btn${quickEdgeStrength === s ? ' active' : ''}`}
                        onClick={() => setQuickEdgeStrength(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </label>
                {quickEdgeError && <p className="form-error">{quickEdgeError}</p>}
                <div className="form-actions">
                  <button className="btn-ghost" onClick={() => setQuickEdge(null)}>Cancel</button>
                  <button
                    className="btn-primary"
                    onClick={async () => {
                      try {
                        await graph.addEdge({ source_id: quickEdge.srcId, target_id: quickEdge.tgtId, strength: quickEdgeStrength });
                        setQuickEdge(null);
                      } catch {
                        setQuickEdgeError('Connection already exists or nodes are invalid.');
                      }
                    }}
                  >
                    Connect
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </main>

      {selectedNodeId !== null && (
        <NodeDetail
          nodeId={selectedNodeId}
          edges={graph.edges}
          nodes={graph.nodes}
          tags={graph.tags}
          onDelete={handleDeleteNode}
          onAddEdge={graph.addEdge}
          onDeleteEdge={async id => { await graph.deleteEdge(id); }}
          onUpdateEdge={async (id, strength) => { await graph.updateEdge(id, strength); }}
          onUpdate={graph.refresh}
          onClose={() => setSelectedNodeId(null)}
        />
      )}
    </div>
    </>
  );
}
