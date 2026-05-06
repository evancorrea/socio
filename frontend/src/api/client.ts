import axios from 'axios';
import type { NodeListItem, NodeDetail, Edge, Tag, GraphStats, MeNode } from '../types';

const http = axios.create({ baseURL: '/api' });

export const api = {
  // Nodes
  getNodes: () => http.get<NodeListItem[]>('/nodes').then(r => r.data),
  getNode: (id: number) => http.get<NodeDetail>(`/nodes/${id}`).then(r => r.data),
  createNode: (data: { name: string; notes?: string; tags?: string[]; properties?: { key: string; value: string }[] }) =>
    http.post<{ id: number }>('/nodes', data).then(r => r.data),
  updateNode: (id: number, data: Partial<{ name: string; notes: string; tags: string[]; properties: { key: string; value: string }[] }>) =>
    http.patch(`/nodes/${id}`, data),
  deleteNode: (id: number) => http.delete(`/nodes/${id}`),

  // Edges
  getEdges: () => http.get<Edge[]>('/edges').then(r => r.data),
  createEdge: (data: { source_id: number; target_id: number; strength: number }) =>
    http.post<{ id: number }>('/edges', data).then(r => r.data),
  updateEdge: (id: number, strength: number) => http.patch(`/edges/${id}`, { strength }),
  deleteEdge: (id: number) => http.delete(`/edges/${id}`),

  // Tags
  getTags: () => http.get<Tag[]>('/tags').then(r => r.data),

  // Graph
  getStats: () => http.get<GraphStats>('/graph/stats').then(r => r.data),

  // Me
  getMe: () => http.get<MeNode | null>('/me').then(r => r.data),
  saveMe: (data: { name: string; notes?: string; tags?: string[]; properties?: { key: string; value: string }[] }) =>
    http.put<{ id: number }>('/me', data).then(r => r.data),
};
