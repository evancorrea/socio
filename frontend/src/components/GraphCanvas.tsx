import { useEffect, useRef } from 'react';
import cytoscape from 'cytoscape';
import type { Core, ElementDefinition } from 'cytoscape';
import type { MergedNode, Edge } from '../types';

interface Props {
  nodes: MergedNode[];
  edges: Edge[];
  selectedNodeId: number | null;
  onSelectNode: (id: number | null) => void;
  filterTags: string[];
  minStrength: number;
}

function nodeColor(isSelf: boolean, isBridge: boolean, betweenness: number): string {
  if (isSelf) return '#111827';
  if (isBridge) return '#f97316';
  if (betweenness > 0.15) return '#7c3aed';
  if (betweenness > 0.05) return '#2563eb';
  return '#4361ee';
}

function nodeSize(isSelf: boolean, degree: number): number {
  if (isSelf) return 44;
  return Math.min(28 + degree * 5, 60);
}

function buildElements(
  nodes: MergedNode[],
  edges: Edge[],
  filterTags: string[],
  minStrength: number
): ElementDefinition[] {
  const visibleNodeIds = new Set(
    filterTags.length === 0
      ? nodes.map(n => n.id)
      : nodes.filter(n => n.is_self || filterTags.every(t => n.tags.includes(t))).map(n => n.id)
  );

  const nodeEls: ElementDefinition[] = nodes
    .filter(n => visibleNodeIds.has(n.id))
    .map(n => {
      const isSelf = Boolean(n.is_self);
      return {
        data: {
          id: String(n.id),
          label: isSelf ? `${n.name} (you)` : n.name,
          color: nodeColor(isSelf, n.stat?.isBridge ?? false, n.stat?.betweennessCentrality ?? 0),
          size: nodeSize(isSelf, n.stat?.degree.total ?? 0),
          isBridge: n.stat?.isBridge ?? false,
          isSelf,
        },
      };
    });

  const edgeEls: ElementDefinition[] = edges
    .filter(
      e =>
        e.strength >= minStrength &&
        visibleNodeIds.has(e.source_id) &&
        visibleNodeIds.has(e.target_id)
    )
    .map(e => ({
      data: {
        id: `e${e.id}`,
        source: String(e.source_id),
        target: String(e.target_id),
        strength: e.strength,
        width: 1 + e.strength * 0.6,
      },
    }));

  return [...nodeEls, ...edgeEls];
}

const STYLESHEET: cytoscape.Stylesheet[] = [
  {
    selector: 'node',
    style: {
      'background-color': 'data(color)',
      'width': 'data(size)',
      'height': 'data(size)',
      'label': 'data(label)',
      'color': '#111827',
      'font-size': 11,
      'font-weight': '500',
      'text-valign': 'bottom',
      'text-margin-y': 5,
      'text-background-color': '#f8f9fb',
      'text-background-opacity': 0.7,
      'text-background-padding': '2px',
    },
  },
  {
    selector: 'node[?isSelf]',
    style: {
      'shape': 'star',
      'color': '#111827',
      'font-weight': '700',
      'font-size': 12,
    },
  },
  {
    selector: 'node[?isBridge]',
    style: {
      'border-width': 3,
      'border-color': '#ea580c',
    },
  },
  {
    selector: 'node:selected',
    style: {
      'border-width': 3,
      'border-color': '#111827',
      'border-opacity': 1,
    },
  },
  {
    selector: 'edge',
    style: {
      'width': 'data(width)',
      'line-color': '#cbd5e1',
      'target-arrow-color': '#94a3b8',
      'target-arrow-shape': 'triangle',
      'curve-style': 'bezier',
      'opacity': 0.8,
    },
  },
  {
    selector: 'edge:selected',
    style: {
      'line-color': '#4361ee',
      'target-arrow-color': '#4361ee',
    },
  },
];

export default function GraphCanvas({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
  filterTags,
  minStrength,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const cy = cytoscape({
      container: containerRef.current,
      elements: [],
      style: STYLESHEET,
      layout: { name: 'cose', animate: false } as cytoscape.LayoutOptions,
      minZoom: 0.3,
      maxZoom: 3,
    });

    cy.on('tap', 'node', evt => {
      onSelectNode(Number(evt.target.id()));
    });

    cy.on('tap', evt => {
      if (evt.target === cy) onSelectNode(null);
    });

    cyRef.current = cy;
    return () => {
      cy.destroy();
      cyRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    const elements = buildElements(nodes, edges, filterTags, minStrength);

    const positions: Record<string, { x: number; y: number }> = {};
    cy.nodes().forEach(n => { positions[n.id()] = n.position(); });

    cy.elements().remove();
    cy.add(elements);

    let hasNew = false;
    cy.nodes().forEach(n => {
      if (positions[n.id()]) {
        n.position(positions[n.id()]);
      } else {
        hasNew = true;
      }
    });

    if (hasNew || cy.nodes().length === elements.filter(e => !e.data.source).length) {
      cy.layout({
        name: 'cose',
        animate: false,
        randomize: false,
        nodeRepulsion: () => 8000,
        idealEdgeLength: () => 120,
        edgeElasticity: () => 100,
      } as cytoscape.LayoutOptions).run();
    }
  }, [nodes, edges, filterTags, minStrength]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.nodes().unselect();
    if (selectedNodeId !== null) {
      cy.$(`#${selectedNodeId}`).select();
    }
  }, [selectedNodeId]);

  const isEmpty = nodes.length === 0;

  return (
    <div className="canvas-wrapper">
      <div ref={containerRef} className="cytoscape-container" />
      {isEmpty && (
        <div className="canvas-empty">
          <p>Your graph is empty.</p>
          <span>Add a person using the sidebar to get started.</span>
        </div>
      )}
      <div className="canvas-legend">
        <span className="legend-dot" style={{ background: '#111827', borderRadius: 2 }} /> You
        <span className="legend-dot" style={{ background: '#4361ee' }} /> Regular
        <span className="legend-dot" style={{ background: '#7c3aed' }} /> High centrality
        <span className="legend-dot" style={{ background: '#f97316' }} /> Bridge
      </div>
    </div>
  );
}
