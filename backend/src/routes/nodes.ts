import { Router, Request, Response } from 'express';
import db from '../db';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const nodes = db.prepare(`
    SELECT n.*, GROUP_CONCAT(t.name) as tags
    FROM nodes n
    LEFT JOIN node_tags nt ON n.id = nt.node_id
    LEFT JOIN tags t ON nt.tag_id = t.id
    GROUP BY n.id
  `).all() as any[];

  const props = db.prepare(
    'SELECT node_id, key, value FROM node_properties'
  ).all() as { node_id: number; key: string; value: string }[];

  const propsByNode: Record<number, Record<string, string>> = {};
  for (const p of props) {
    if (!propsByNode[p.node_id]) propsByNode[p.node_id] = {};
    propsByNode[p.node_id][p.key] = p.value;
  }

  const result = nodes.map(n => ({
    ...n,
    tags: n.tags ? n.tags.split(',') : [],
    properties: propsByNode[n.id] ?? {},
  }));

  res.json(result);
});

router.get('/:id', (req: Request, res: Response) => {
  const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(req.params.id);
  if (!node) return res.status(404).json({ error: 'Node not found' });

  const tags = db.prepare(`
    SELECT t.name FROM tags t
    JOIN node_tags nt ON t.id = nt.tag_id
    WHERE nt.node_id = ?
  `).all(req.params.id);

  const properties = db.prepare(
    'SELECT key, value FROM node_properties WHERE node_id = ?'
  ).all(req.params.id);

  res.json({ ...node, tags: (tags as any[]).map(t => t.name), properties });
});

router.post('/', (req: Request, res: Response) => {
  const { name, notes, tags = [], properties = [] } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const insertNode = db.prepare('INSERT INTO nodes (name, notes) VALUES (?, ?)');
  const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)');
  const linkTag = db.prepare(`
    INSERT OR IGNORE INTO node_tags (node_id, tag_id)
    SELECT ?, id FROM tags WHERE name = ? COLLATE NOCASE
  `);
  const insertProp = db.prepare(
    'INSERT INTO node_properties (node_id, key, value) VALUES (?, ?, ?)'
  );

  const result = db.transaction(() => {
    const { lastInsertRowid } = insertNode.run(name, notes ?? null);
    const nodeId = lastInsertRowid as number;

    for (const tag of tags as string[]) {
      insertTag.run(tag);
      linkTag.run(nodeId, tag);
    }

    for (const { key, value } of properties as { key: string; value: string }[]) {
      insertProp.run(nodeId, key, value);
    }

    return nodeId;
  })();

  res.status(201).json({ id: result });
});

router.patch('/:id', (req: Request, res: Response) => {
  const { name, notes, tags, properties } = req.body;
  const id = req.params.id;

  const node = db.prepare('SELECT id FROM nodes WHERE id = ?').get(id);
  if (!node) return res.status(404).json({ error: 'Node not found' });

  db.transaction(() => {
    if (name !== undefined || notes !== undefined) {
      const fields: string[] = [];
      const vals: unknown[] = [];
      if (name !== undefined) { fields.push('name = ?'); vals.push(name); }
      if (notes !== undefined) { fields.push('notes = ?'); vals.push(notes); }
      vals.push(id);
      db.prepare(`UPDATE nodes SET ${fields.join(', ')} WHERE id = ?`).run(...vals);
    }

    if (tags !== undefined) {
      db.prepare('DELETE FROM node_tags WHERE node_id = ?').run(id);
      const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)');
      const linkTag = db.prepare(`
        INSERT OR IGNORE INTO node_tags (node_id, tag_id)
        SELECT ?, id FROM tags WHERE name = ? COLLATE NOCASE
      `);
      for (const tag of tags as string[]) {
        insertTag.run(tag);
        linkTag.run(id, tag);
      }
    }

    if (properties !== undefined) {
      db.prepare('DELETE FROM node_properties WHERE node_id = ?').run(id);
      const insertProp = db.prepare(
        'INSERT INTO node_properties (node_id, key, value) VALUES (?, ?, ?)'
      );
      for (const { key, value } of properties as { key: string; value: string }[]) {
        insertProp.run(id, key, value);
      }
    }
  })();

  res.json({ ok: true });
});

router.delete('/:id', (req: Request, res: Response) => {
  const result = db.prepare('DELETE FROM nodes WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Node not found' });
  res.json({ ok: true });
});

export default router;
