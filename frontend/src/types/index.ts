export const PROPERTY_KEYS = [
  { key: 'school',   label: 'School'   },
  { key: 'company',  label: 'Company'  },
  { key: 'city',     label: 'City'     },
  { key: 'industry', label: 'Industry' },
  { key: 'role',     label: 'Role'     },
] as const;

export type PropertyKey = typeof PROPERTY_KEYS[number]['key'];

// properties are stored as a flat Record<key, value> in list responses
export interface NodeListItem {
  id: number;
  name: string;
  notes: string | null;
  is_self: number;
  tags: string[];
  properties: Record<string, string>;
  created_at: string;
}

// full detail keeps the array form for the single-node endpoint
export interface NodeDetail extends Omit<NodeListItem, 'properties'> {
  properties: { key: string; value: string }[];
}

export interface Edge {
  id: number;
  source_id: number;
  target_id: number;
  source_name: string;
  target_name: string;
  strength: number;
  created_at: string;
}

export interface Tag {
  id: number;
  name: string;
  usage_count: number;
}

export interface NodeStat {
  id: number;
  name: string;
  degree: { inDegree: number; outDegree: number; total: number };
  clusteringCoefficient: number;
  betweennessCentrality: number;
  isBridge: boolean;
}

export interface GraphStats {
  nodeCount: number;
  edgeCount: number;
  density: number;
  bridgeNodeCount: number;
  nodes: NodeStat[];
}

export interface MeNode {
  id: number;
  name: string;
  notes: string | null;
  tags: string[];
  properties: { key: string; value: string }[];
}

export interface MergedNode extends NodeListItem {
  stat: NodeStat | null;
}
