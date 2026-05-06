import { Router, Request, Response } from 'express';
import db from '../db';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const node = db.prepare(`
    SELECT n.*, GROUP_CONCAT(t.name) as tags
    FROM nodes n
    LEFT JOIN node_tags nt ON n.id = nt.node_id
    LEFT JOIN tags t ON nt.tag_id = t.id
    WHERE n.is_self = 1
    GROUP BY n.id
  `).get() as any;

  if (!node) return res.json(null);

  const properties = db.prepare(
    'SELECT key, value FROM node_properties WHERE node_id = ?'
  ).all(node.id);

  res.json({ ...node, tags: node.tags ? node.tags.split(',') : [], properties });
});

router.put('/', (req: Request, res: Response) => {
  const { name, notes, tags = [], properties = [] } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)');
  const linkTag = db.prepare(`
    INSERT OR IGNORE INTO node_tags (node_id, tag_id)
    SELECT ?, id FROM tags WHERE name = ? COLLATE NOCASE
  `);
  const insertProp = db.prepare(
    'INSERT INTO node_properties (node_id, key, value) VALUES (?, ?, ?)'
  );

  const id = db.transaction(() => {
    const existing = db.prepare('SELECT id FROM nodes WHERE is_self = 1').get() as any;

    let nodeId: number;
    if (existing) {
      db.prepare('UPDATE nodes SET name = ?, notes = ? WHERE id = ?')
        .run(name, notes ?? null, existing.id);
      nodeId = existing.id;
    } else {
      const { lastInsertRowid } = db.prepare(
        'INSERT INTO nodes (name, notes, is_self) VALUES (?, ?, 1)'
      ).run(name, notes ?? null);
      nodeId = lastInsertRowid as number;
    }

    db.prepare('DELETE FROM node_tags WHERE node_id = ?').run(nodeId);
    for (const tag of tags as string[]) {
      insertTag.run(tag);
      linkTag.run(nodeId, tag);
    }

    db.prepare('DELETE FROM node_properties WHERE node_id = ?').run(nodeId);
    for (const { key, value } of properties as { key: string; value: string }[]) {
      insertProp.run(nodeId, key, value);
    }

    return nodeId;
  })();

  res.json({ id });
});

export default router;
