import request from 'supertest';
import { startTestDb, stopTestDb } from './testUtils';

describe('translation requires context + credentials', () => {
  let app: any;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test-secret-for-jest';
    // Register a context WITHOUT googleProjectId so the route returns a clear credential error.
    process.env.CONTEXTS_JSON = JSON.stringify({
      test: { contextId: 'test' },
    });

    const uri = await startTestDb();
    process.env.MONGODB_URI = uri;

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    app = require('../server').default;

    const { connectDB } = await import('../config/database');
    await connectDB();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  it('rejects missing context', async () => {
    const res = await request(app).post('/api/translate').send({
      text: 'hello',
      targetLanguage: 'es',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error?.code).toBe('MISSING_CONTEXT');
  });

  it('returns clear provider-credential error when context has no GCP project', async () => {
    const res = await request(app)
      .post('/api/translate')
      .set('X-Context-Id', 'test')
      .send({ text: 'hello', targetLanguage: 'es' });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error?.code).toBe('GOOGLE_NOT_CONFIGURED');
  });
});

