require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { startExpiryJob } = require('./jobs/expireRequests');

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing. Add it to your .env file.');
    await connectDB();
    startExpiryJob();
    app.listen(PORT, () => console.log(`[server] running on http://localhost:${PORT}`));
  } catch (err) {
    console.error('[server] failed to start:', err.message);
    process.exit(1);
  }
})();
