import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { NodeDetail as NodeDetailType, Edge } from '../types';

interface Props {
  nodeId: number;
  edges: Edge[];
  onDelete: (id: number) => void;
  onDeleteEdge: (id: number) => void;
  onUpdateEdge: (id: number, strength: number) => void;
  onClose: () => void;
}

const STRENGTH_LABELS: Record<number, string> = {
  1: 'Acquaintance', 2: 'Familiar', 3: 'Friendly', 4: 'Close', 5: 'Very close',
};

export default function NodeDetail({ nodeId, edges, onDelete, onDeleteEdge, onUpdateEdge, onClose }: Props) {
  const [node, setNode] = useState<NodeDetailType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.getNode(nodeId).then(n => { setNode(n); setLoading(false); });
  }, [nodeId]);

  const outgoing = edges.filter(e => e.source_id === nodeId);
  const incoming = edges.filter(e => e.target_id === nodeId);

  if (loading) return <div className="detail-panel"><p className="muted">Loading…</p></div>;
  if (!node) return null;

  return (
    <div className="detail-panel">
      <div className="detail-header">
        <h2>{node.name}</h2>
        <button className="btn-icon close-btn" onClick={onClose}>×</button>
      </div>

      {node.notes && <p className="detail-notes">{node.notes}</p>}

      {node.tags.length > 0 && (
        <div className="detail-tags">
          {node.tags.map(t => <span key={t} className="tag-chip small">{t}</span>)}
        </div>
      )}

      {node.properties.length > 0 && (
        <div className="detail-section">
          <h4>Properties</h4>
          <dl className="prop-list">
            {node.properties.map(p => (
              <div key={p.key} className="prop-entry">
                <dt>{p.key}</dt>
                <dd>{p.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {outgoing.length > 0 && (
        <div className="detail-section">
          <h4>Connections from {node.name}</h4>
          <ul className="edge-list">
            {outgoing.map(e => (
              <li key={e.id}>
                <div className="edge-row">
                  <span className="edge-target">{e.target_name}</span>
                  <span className="strength-badge s{e.strength}">{STRENGTH_LABELS[e.strength]}</span>
                </div>
                <div className="edge-controls">
                  <input
                    type="range" min={1} max={5} defaultValue={e.strength}
                    onMouseUp={ev => onUpdateEdge(e.id, Number((ev.target as HTMLInputElement).value))}
                    className="strength-slider mini"
                  />
                  <button className="btn-danger-sm" onClick={() => onDeleteEdge(e.id)}>remove</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {incoming.length > 0 && (
        <div className="detail-section">
          <h4>Connections to {node.name}</h4>
          <ul className="edge-list incoming">
            {incoming.map(e => (
              <li key={e.id}>
                <span className="edge-target">{e.source_name}</span>
                <span className="strength-badge">{STRENGTH_LABELS[e.strength]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="detail-footer">
        <button
          className="btn-danger"
          onClick={() => { if (confirm(`Remove ${node.name} from your graph?`)) onDelete(nodeId); }}
        >
          Remove person
        </button>
      </div>
    </div>
  );
}
