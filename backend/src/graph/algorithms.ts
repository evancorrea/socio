import Graph from 'graphology';

export interface NodeData {
  id: number;
  name: string;
}

export interface EdgeData {
  id: number;
  source_id: number;
  target_id: number;
  strength: number;
}

export function buildGraph(nodes: NodeData[], edges: EdgeData[]): Graph {
  const g = new Graph({ type: 'directed', multi: false });

  for (const n of nodes) {
    g.addNode(String(n.id), { name: n.name });
  }

  for (const e of edges) {
    g.addEdge(String(e.source_id), String(e.target_id), {
      strength: e.strength,
    });
  }

  return g;
}

export function degreeStats(g: Graph) {
  const stats: Record<string, { name: string; inDegree: number; outDegree: number; total: number }> = {};

  g.forEachNode((node, attrs) => {
    stats[node] = {
      name: attrs.name,
      inDegree: g.inDegree(node),
      outDegree: g.outDegree(node),
      total: g.degree(node),
    };
  });

  return stats;
}

// Clustering coefficient for each node (treating graph as undirected for this metric)
export function clusteringCoefficients(g: Graph): Record<string, number> {
  const undirected = g.copy();
  const coefficients: Record<string, number> = {};

  undirected.forEachNode((node) => {
    const neighbors = undirected.neighbors(node);
    const k = neighbors.length;

    if (k < 2) {
      coefficients[node] = 0;
      return;
    }

    let triangles = 0;
    for (let i = 0; i < neighbors.length; i++) {
      for (let j = i + 1; j < neighbors.length; j++) {
        if (undirected.hasEdge(neighbors[i], neighbors[j]) ||
            undirected.hasEdge(neighbors[j], neighbors[i])) {
          triangles++;
        }
      }
    }

    coefficients[node] = (2 * triangles) / (k * (k - 1));
  });

  return coefficients;
}

// Betweenness centrality via BFS over all source nodes
export function betweennessCentrality(g: Graph): Record<string, number> {
  const nodes = g.nodes();
  const centrality: Record<string, number> = {};
  nodes.forEach(n => { centrality[n] = 0; });

  for (const s of nodes) {
    const stack: string[] = [];
    const pred: Record<string, string[]> = {};
    const sigma: Record<string, number> = {};
    const dist: Record<string, number> = {};

    nodes.forEach(n => { pred[n] = []; sigma[n] = 0; dist[n] = -1; });
    sigma[s] = 1;
    dist[s] = 0;

    const queue = [s];
    while (queue.length) {
      const v = queue.shift()!;
      stack.push(v);
      g.outNeighbors(v).forEach(w => {
        if (dist[w] === -1) {
          queue.push(w);
          dist[w] = dist[v] + 1;
        }
        if (dist[w] === dist[v] + 1) {
          sigma[w] += sigma[v];
          pred[w].push(v);
        }
      });
    }

    const delta: Record<string, number> = {};
    nodes.forEach(n => { delta[n] = 0; });

    while (stack.length) {
      const w = stack.pop()!;
      for (const v of pred[w]) {
        delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
      }
      if (w !== s) centrality[w] += delta[w];
    }
  }

  // Normalize
  const n = nodes.length;
  if (n > 2) {
    const norm = 1 / ((n - 1) * (n - 2));
    nodes.forEach(n => { centrality[n] *= norm; });
  }

  return centrality;
}

export function networkDensity(g: Graph): number {
  const n = g.order;
  const e = g.size;
  if (n < 2) return 0;
  return e / (n * (n - 1));
}

// Nodes whose removal disconnects otherwise-connected parts of the graph
export function findBridgeNodes(g: Graph): string[] {
  const undirected = g.copy();
  const nodes = undirected.nodes();
  const bridges: string[] = [];

  function countReachable(from: string, exclude?: string): number {
    const visited = new Set<string>();
    const queue = [from];
    visited.add(from);
    while (queue.length) {
      const curr = queue.shift()!;
      undirected.neighbors(curr).forEach(n => {
        if (!visited.has(n) && n !== exclude) {
          visited.add(n);
          queue.push(n);
        }
      });
    }
    return visited.size;
  }

  if (nodes.length === 0) return [];
  const fullReach = countReachable(nodes[0]);

  for (const node of nodes) {
    const others = nodes.filter(n => n !== node);
    if (others.length === 0) continue;
    const reach = countReachable(others[0], node);
    if (reach < fullReach - 1) {
      bridges.push(node);
    }
  }

  return bridges;
}
