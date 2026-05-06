import { Router, Request, Response } from 'express';
import db from '../db';

const router = Router();

// All tags with usage counts — drives autocomplete suggestions
router.get('/', (_req: Request, res: Response) => {
  const tags = db.prepare(`
    SELECT t.id, t.name, COUNT(nt.node_id) as usage_count
    FROM tags t
    LEFT JOIN node_tags nt ON t.id = nt.tag_id
    GROUP BY t.id
    ORDER BY usage_count DESC, t.name ASC
  `).all();
  res.json(tags);
});

export default router;
