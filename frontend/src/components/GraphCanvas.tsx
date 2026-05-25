import { useEffect, useRef } from 'react';
import ForceGraph from 'force-graph';
import type { GraphData } from 'force-graph';
import { forceManyBody, forceLink, forceCollide, forceCenter, forceRadial } from 'd3-force';
import type { MergedNode, Edge } from '../types';

interface Props {
  nodes: MergedNode[];
  edges: Edge[];
  selectedNodeId: number | null;
  onSelectNode: (id: number | null) => void;
  minStrength: number;
  ctrlNodeId: number | null;
  onCtrlNodeSelect: (id: number | null) => void;
  onCtrlEdgeRequest: (srcId: number, tgtId: number) => void;
}

type FGNode = {
  id: number;
  label: string;
  size: number;
  degree: number;
  isSelf: boolean;
  isBridge: boolean;
  betweenness: number;
  // d3 runtime:
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number;
  fy?: number;
};

type FGLink = {
  source: number | FGNode;
  target: number | FGNode;
  strength: number;
  width: number;
};

const NODE_COLORS = {
  self: {
    fill: '#ffffff',
    stroke: '#38bdf8',
    ring: 'rgba(56,189,248,0.28)',
  },
  regular: {
    fill: '#ffffff',
    stroke: '#7dd3fc',
  },
  influential: {
    fill: '#ffffff',
    stroke: '#a78bfa',
  },
  hub: {
    fill: '#ffffff',
    stroke: '#c084fc',
  },
  bridge: {
    fill: '#ffffff',
    stroke: '#f0abfc',
  },
  selected: '#38bdf8',
  ctrl: '#a78bfa',
};

// Purple relationship lines, with increasing opacity for stronger relationships.
function edgeColor(strength: number): string {
  const colors = [
    'rgba(139,92,246,0.28)',
    'rgba(139,92,246,0.42)',
    'rgba(168,85,247,0.58)',
    'rgba(192,132,252,0.76)',
    'rgba(216,180,254,0.95)',
  ];
  return colors[Math.max(0, Math.min(4, strength - 1))];
}

function nodeSize(isSelf: boolean, degree: number): number {
  if (isSelf) return 14;
  return Math.min(8 + degree * 1.5, 20);
}

function buildGraphData(nodes: MergedNode[], edges: Edge[], minStrength: number): GraphData<FGNode, FGLink> {
  const visibleIds = new Set(nodes.map(n => n.id));
  const fgNodes: FGNode[] = nodes.map(n => {
    const deg = n.stat?.degree.total ?? 0;
    const isSelf = n.is_self === 1;
    return {
      id: n.id,
      label: isSelf ? `${n.name} (you)` : n.name,
      size: nodeSize(isSelf, deg),
      degree: deg,
      isSelf,
      isBridge: n.stat?.isBridge ?? false,
      betweenness: n.stat?.betweennessCentrality ?? 0,
    };
  });
  const fgLinks: FGLink[] = edges
    .filter(e => e.strength >= minStrength && visibleIds.has(e.source_id) && visibleIds.has(e.target_id))
    .map(e => ({ source: e.source_id, target: e.target_id, strength: e.strength, width: 1 + e.strength * 0.6 }));
  return { nodes: fgNodes, links: fgLinks };
}

function drawHexagon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const px = x + r * Math.cos(angle);
    const py = y + r * Math.sin(angle);
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
}

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.25);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r * 1.25);
  ctx.lineTo(x - r, y);
  ctx.closePath();
}

function fillMatteShape(ctx: CanvasRenderingContext2D, fill: string, stroke: string, globalScale: number) {
  ctx.fillStyle = fill;
  ctx.shadowColor = 'rgba(139,92,246,0.28)';
  ctx.shadowBlur = 14 / globalScale;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.8 / globalScale;
  ctx.stroke();
}

function paintNode(
  node: FGNode,
  ctx: CanvasRenderingContext2D,
  globalScale: number,
  selectedNodeId: number | null,
  ctrlNodeId: number | null,
) {
  const { x = 0, y = 0, size: r, isSelf, isBridge, betweenness, label } = node;
  ctx.save();

  if (isSelf) {
    ctx.beginPath();
    ctx.arc(x, y, r * 1.55, 0, 2 * Math.PI);
    ctx.strokeStyle = NODE_COLORS.self.ring;
    ctx.lineWidth = 3 / globalScale;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    fillMatteShape(ctx, NODE_COLORS.self.fill, NODE_COLORS.self.stroke, globalScale);

  } else if (betweenness > 0.15) {
    drawDiamond(ctx, x, y, r);
    fillMatteShape(ctx, NODE_COLORS.hub.fill, NODE_COLORS.hub.stroke, globalScale);

  } else if (isBridge) {
    drawHexagon(ctx, x, y, r);
    fillMatteShape(ctx, NODE_COLORS.bridge.fill, NODE_COLORS.bridge.stroke, globalScale);
    ctx.setLineDash([3 / globalScale, 3 / globalScale]);
    drawHexagon(ctx, x, y, r + 4 / globalScale);
    ctx.strokeStyle = NODE_COLORS.bridge.stroke;
    ctx.lineWidth = 1.5 / globalScale;
    ctx.stroke();
    ctx.setLineDash([]);

  } else if (betweenness > 0.05) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    fillMatteShape(ctx, NODE_COLORS.influential.fill, NODE_COLORS.influential.stroke, globalScale);

  } else {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    fillMatteShape(ctx, NODE_COLORS.regular.fill, NODE_COLORS.regular.stroke, globalScale);
  }

  // Ctrl-selection ring (source node for quick edge creation)
  if (node.id === ctrlNodeId) {
    ctx.beginPath();
    ctx.arc(x, y, r + 7 / globalScale, 0, 2 * Math.PI);
    ctx.setLineDash([4 / globalScale, 3 / globalScale]);
    ctx.strokeStyle = NODE_COLORS.ctrl;
    ctx.lineWidth = 2 / globalScale;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Selection ring
  if (node.id === selectedNodeId) {
    ctx.beginPath();
    ctx.arc(x, y, r + 5 / globalScale, 0, 2 * Math.PI);
    ctx.strokeStyle = NODE_COLORS.selected;
    ctx.lineWidth = 2.5 / globalScale;
    ctx.stroke();
  }

  // Label
  const fontSize = Math.max(11 / globalScale, 2.5);
  ctx.font = `${isSelf ? '700' : '500'} ${fontSize}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const tw = ctx.measureText(label).width;
  const ph = 3 / globalScale;
  const pv = 2 / globalScale;
  const ly = y + r + 4 / globalScale;
  ctx.fillStyle = 'rgba(6,9,18,0.72)';
  ctx.fillRect(x - tw / 2 - ph, ly - pv, tw + ph * 2, fontSize + pv * 2);
  ctx.fillStyle = 'rgba(248,251,255,0.92)';
  ctx.fillText(label, x, ly);

  ctx.restore();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FGInstance = any;

export default function GraphCanvas({ nodes, edges, selectedNodeId, onSelectNode, minStrength, ctrlNodeId, onCtrlNodeSelect, onCtrlEdgeRequest }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fgRef = useRef<FGInstance | null>(null);
  const selectedNodeIdRef = useRef(selectedNodeId);
  const ctrlNodeIdRef = useRef(ctrlNodeId);
  const isEmpty = nodes.length === 0;

  const refreshNodeCanvas = () => {
    fgRef.current?.nodeCanvasObject((node: FGNode, ctx: CanvasRenderingContext2D, globalScale: number) =>
      paintNode(node as FGNode, ctx, globalScale, selectedNodeIdRef.current, ctrlNodeIdRef.current)
    );
  };

  // Keep refs in sync and refresh canvas
  useEffect(() => {
    selectedNodeIdRef.current = selectedNodeId;
    refreshNodeCanvas();
  }, [selectedNodeId]);

  useEffect(() => {
    ctrlNodeIdRef.current = ctrlNodeId;
    refreshNodeCanvas();
  }, [ctrlNodeId]);

  // Mount: create force-graph instance
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const fg = new ForceGraph<FGNode, FGLink>(el)
      .backgroundColor('#060912')
      .minZoom(0.3)
      .maxZoom(3)
      .enableNodeDrag(true)
      .warmupTicks(120)
      .cooldownTicks(60)
      .cooldownTime(1500)
      .onEngineStop(() => fg.zoomToFit(300, 180))
      .nodeId('id')
      .linkSource('source')
      .linkTarget('target')
      .nodeCanvasObjectMode(() => 'replace')
      .nodeCanvasObject((node, ctx, globalScale) =>
        paintNode(node as FGNode, ctx, globalScale, selectedNodeIdRef.current, ctrlNodeIdRef.current)
      )
      .nodePointerAreaPaint((node, paintColor, ctx) => {
        const n = node as FGNode;
        ctx.fillStyle = paintColor;
        ctx.beginPath();
        ctx.arc(n.x ?? 0, n.y ?? 0, n.size + 2, 0, 2 * Math.PI);
        ctx.fill();
      })
      .linkWidth((link) => (link as FGLink).width)
      .linkColor((link) => edgeColor((link as FGLink).strength))
      .linkDirectionalArrowLength(4)
      .linkDirectionalArrowRelPos(1)
      .linkDirectionalArrowColor((link) => edgeColor((link as FGLink).strength))
      .onNodeClick((node, event) => {
        const id = (node as FGNode).id;
        if (event.ctrlKey || event.metaKey) {
          const src = ctrlNodeIdRef.current;
          if (src === null) {
            onCtrlNodeSelect(id);
          } else if (src === id) {
            onCtrlNodeSelect(null);
          } else {
            onCtrlEdgeRequest(src, id);
            onCtrlNodeSelect(null);
          }
        } else {
          onSelectNode(id);
        }
      })
      .onBackgroundClick((event) => {
        if (event.ctrlKey || event.metaKey) {
          onCtrlNodeSelect(null);
        } else {
          onSelectNode(null);
        }
      });

    // Configure d3 forces
    fg.d3Force('charge', forceManyBody<FGNode>().strength(-1000));
    fg.d3Force(
      'link',
      forceLink<FGNode, FGLink>()
        .id(n => n.id)
        .distance(link => {
          const s = (link as FGLink).strength ?? 3;
          const base = 300 - (s - 1) * 40; // strength 1 → 300px, strength 5 → 140px
          const src = link.source as FGNode | number;
          const tgt = link.target as FGNode | number;
          // Push the cluster away from the self node so sub-clusters can form
          // naturally around their mutual connections rather than around Evan
          const srcSelf = typeof src === 'object' ? src.isSelf : false;
          const tgtSelf = typeof tgt === 'object' ? tgt.isSelf : false;
          if (srcSelf || tgtSelf) return base * 1.8;
          // Extend distance for leaf nodes so their edge clears the cluster
          const srcDeg = typeof src === 'object' ? src.degree : 99;
          const tgtDeg = typeof tgt === 'object' ? tgt.degree : 99;
          if (Math.min(srcDeg, tgtDeg) <= 2) return base * 1.5;
          return base;
        })
        .strength(0.4),
    );
    fg.d3Force('collide', forceCollide<FGNode>().radius(n => n.size + 14));
    fg.d3Force('center', forceCenter().strength(0.03));
    // Push low-degree nodes firmly to the periphery to reduce edge overlap
    fg.d3Force(
      'radial',
      forceRadial<FGNode>(
        node => {
          if (node.isSelf) return 0;         // self stays at center
          if (node.degree <= 2) return 520;  // leaf nodes → far outer ring
          if (node.degree <= 4) return 260;  // lightly connected → mid ring
          return 80;                         // well-connected → near center
        },
        0, 0,
      ).strength(node => {
        if (node.isSelf) return 0;
        if (node.degree <= 2) return 0.25;  // strong push for leaf nodes
        if (node.degree <= 4) return 0.08;  // gentle nudge for mid nodes
        return 0;                            // no radial force for hubs
      }),
    );

    // Size to container
    const obs = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      fg.width(width).height(height);
    });
    obs.observe(el);

    fgRef.current = fg;
    return () => {
      obs.disconnect();
      fg._destructor();
      fgRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update graph data when nodes/edges/minStrength change
  useEffect(() => {
    const data = buildGraphData(nodes, edges, minStrength);
    const prevCount = fgRef.current?.graphData().nodes.length ?? 0;
    fgRef.current?.graphData(data);
    if (data.nodes.length !== prevCount) {
      fgRef.current?.d3ReheatSimulation();
    }
  }, [nodes, edges, minStrength]);

  return (
    <div className="canvas-wrapper">
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {isEmpty && (
        <div className="canvas-empty">
          <p>Your graph is empty.</p>
          <span>Add a person using the sidebar to get started.</span>
        </div>
      )}
      <div className="canvas-legend">
        <span className="legend-dot" style={{ background: NODE_COLORS.self.fill, borderColor: NODE_COLORS.self.stroke }} /> You
        <span className="legend-dot" style={{ background: NODE_COLORS.regular.fill, borderColor: NODE_COLORS.regular.stroke }} /> Regular
        <span className="legend-dot" style={{ background: NODE_COLORS.influential.fill, borderColor: NODE_COLORS.influential.stroke }} /> Influential
        <span className="legend-dot" style={{ background: NODE_COLORS.hub.fill, borderColor: NODE_COLORS.hub.stroke, borderRadius: 2 }} /> Hub
        <span className="legend-dot" style={{ background: NODE_COLORS.bridge.fill, borderColor: NODE_COLORS.bridge.stroke, borderRadius: 3 }} /> Bridge
      </div>
    </div>
  );
}
