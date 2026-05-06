import { Router, Request, Response } from 'express';
import db from '../db';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const edges = db.prepare(`
    SELECT e.*,
      sn.name as source_name,
      tn.name as target_name
    FROM edges e
    JOIN nodes sn ON e.source_id = sn.id
    JOIN nodes tn ON e.target_id = tn.id
  `).all();
  res.json(edges);
});

router.post('/', (req: Request, res: Response) => {
  const { source_id, target_id, strength } = req.body;

  if (!source_id || !target_id || strength === undefined) {
    return res.status(400).json({ error: 'source_id, target_id, and strength are required' });
  }
  if (strength < 1 || strength > 5) {
    return res.status(400).json({ error: 'strength must be between 1 and 5' });
  }
  if (source_id === target_id) {
    return res.status(400).json({ error: 'self-edges are not allowed' });
  }

  try {
    const { lastInsertRowid } = db.prepare(
      'INSERT INTO edges (source_id, target_id, strength) VALUES (?, ?, ?)'
    ).run(source_id, target_id, strength);
    res.status(201).json({ id: lastInsertRowid });
  } catch (err: any) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Edge already exists' });
    }
    if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      return res.status(400).json({ error: 'One or both nodes do not exist' });
    }
    throw err;
  }
});

router.patch('/:id', (req: Request, res: Response) => {
  const { strength } = req.body;
  if (strength === undefined) return res.status(400).json({ error: 'strength is required' });
  if (strength < 1 || strength > 5) return res.status(400).json({ error: 'strength must be between 1 and 5' });

  const result = db.prepare(
    'UPDATE edges SET strength = ? WHERE id = ?'
  ).run(strength, req.params.id);

  if (result.changes === 0) return res.status(404).json({ error: 'Edge not found' });
  res.json({ ok: true });
});

router.delete('/:id', (req: Request, res: Response) => {
  const result = db.prepare('DELETE FROM edges WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Edge not found' });
  res.json({ ok: true });
});

export default router;
