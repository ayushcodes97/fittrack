import app from '../server/index.js';

/**
 * Vercel serverless adapter for the FITTRACK Express API.
 * vercel.json rewrites /api/* to this function while preserving the request
 * path, so Express handles the same routes as the standalone Node server.
 */
export default function handler(req, res) {
  return app(req, res);
}
