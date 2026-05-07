import { useState, useCallback } from 'react';
import { api } from '../api/client';
import type { NodeListItem, Edge, Tag, GraphStats, MergedNode, MeNode } from '../types';

interface GraphState {
  nodes: NodeListItem[];
  edges: Edge[];
  tags: Tag[];
  stats: GraphStats | null;
  me: MeNode | null;
  loading: boolean;
  error: string | null;
}

const initial: GraphState = {
  nodes: [],
  edges: [],
  tags: [],
  stats: null,
  me: null,
  loading: true,
  error: null,
};

export function useGraph() {
  const [state, setState] = useState<GraphState>(initial);

  const refresh = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const [nodes, edges, tags, stats, me] = await Promise.all([
        api.getNodes(),
        api.getEdges(),
        api.getTags(),
        api.getStats(),
        api.getMe(),
      ]);
      setState({ nodes, edges, tags, stats, me, loading: false, error: null });
    } catch {
      setState(s => ({ ...s, loading: false, error: 'Failed to load graph data.' }));
    }
  }, []);

  const mergedNodes: MergedNode[] = state.nodes.map(n => ({
    ...n,
    stat: state.stats?.nodes.find(s => s.id === n.id) ?? null,
  }));

  const addNode = useCallback(async (data: Parameters<typeof api.createNode>[0]): Promise<number> => {
    const { id } = await api.createNode(data);
    await refresh();
    return id;
  }, [refresh]);

  const deleteNode = useCallback(async (id: number) => {
    await api.deleteNode(id);
    await refresh();
  }, [refresh]);

  const addEdge = useCallback(async (data: Parameters<typeof api.createEdge>[0]) => {
    await api.createEdge(data);
    await refresh();
  }, [refresh]);

  const deleteEdge = useCallback(async (id: number) => {
    await api.deleteEdge(id);
    await refresh();
  }, [refresh]);

  const updateEdge = useCallback(async (id: number, strength: number) => {
    await api.updateEdge(id, strength);
    await refresh();
  }, [refresh]);

  const saveMe = useCallback(async (data: Parameters<typeof api.saveMe>[0]) => {
    await api.saveMe(data);
    await refresh();
  }, [refresh]);

  return {
    ...state,
    mergedNodes,
    refresh,
    addNode,
    deleteNode,
    addEdge,
    deleteEdge,
    updateEdge,
    saveMe,
  };
}
