import request from 'supertest';
import { startTestDb, stopTestDb } from './testUtils';

describe('story save', () => {
  let app: any;
  let token: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test-secret-for-jest';
    process.env.CONTEXTS_JSON = JSON.stringify({
      test: { contextId: 'test', defaultLanguage: 'en' },
    });

    const uri = await startTestDb();
    process.env.MONGODB_URI = uri;

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    app = require('../server').default;

    const { connectDB } = await import('../config/database');
    await connectDB();

    const signup = await request(app)
      .post('/api/auth/signup')
      .set('X-Context-Id', 'test')
      .send({
        email: 'story@example.com',
        password: 'password123',
        firstName: 'Story',
        lastName: 'User',
      });
    token = signup.body.data.token;
  });

  afterAll(async () => {
    await stopTestDb();
  });

  it('creates a story', async () => {
    const res = await request(app)
      .post('/api/storytelling')
      .set('X-Context-Id', 'test')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'My Story',
        originalText: 'This is a story long enough.',
        originalLanguage: 'en',
        inputType: 'text',
        tags: ['test'],
        isPublic: false,
        translations: [],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data?.title).toBe('My Story');
  });
});

