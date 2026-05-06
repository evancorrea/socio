import express from 'express';
import cors from 'cors';
import nodesRouter from './routes/nodes';
import edgesRouter from './routes/edges';
import tagsRouter from './routes/tags';
import graphRouter from './routes/graph';
import meRouter from './routes/me';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors());
app.use(express.json());

app.use('/api/nodes', nodesRouter);
app.use('/api/edges', edgesRouter);
app.use('/api/tags', tagsRouter);
app.use('/api/graph', graphRouter);
app.use('/api/me', meRouter);

app.get('/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`socio backend running on http://localhost:${PORT}`);
});
