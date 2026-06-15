const path = require('path');
const express = require('express');
const cors = require('cors');

const statsRoutes = require('./routes/stats');

const app = express();

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '50kb' }));

// Serve static frontend
app.use(express.static(path.resolve(process.cwd())));

app.use('/api', statsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
});

