import { Router, Request, Response } from 'express';
import db from '../db';
import {
  buildGraph,
  degreeStats,
  clusteringCoefficients,
  betweennessCentrality,
  networkDensity,
  findBridgeNodes,
  NodeData,
  EdgeData,
} from '../graph/algorithms';

const router = Router();

router.get('/stats', (_req: Request, res: Response) => {
  const nodes = db.prepare('SELECT id, name FROM nodes').all() as NodeData[];
  const edges = db.prepare('SELECT id, source_id, target_id, strength FROM edges').all() as EdgeData[];

  const g = buildGraph(nodes, edges);

  const clustering = clusteringCoefficients(g);
  const betweenness = betweennessCentrality(g);
  const degrees = degreeStats(g);
  const density = networkDensity(g);
  const bridgeNodes = findBridgeNodes(g);

  const nodeStats = nodes.map(n => ({
    id: n.id,
    name: n.name,
    degree: degrees[String(n.id)],
    clusteringCoefficient: clustering[String(n.id)] ?? 0,
    betweennessCentrality: betweenness[String(n.id)] ?? 0,
    isBridge: bridgeNodes.includes(String(n.id)),
  }));

  res.json({
    nodeCount: nodes.length,
    edgeCount: edges.length,
    density,
    bridgeNodeCount: bridgeNodes.length,
    nodes: nodeStats,
  });
});

export default router;
