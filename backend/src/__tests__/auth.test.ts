import request from 'supertest';
import { startTestDb, stopTestDb } from './testUtils';

describe('auth flow', () => {
  let app: any;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test-secret-for-jest';
    process.env.CONTEXTS_JSON = JSON.stringify({
      test: { contextId: 'test', defaultLanguage: 'en' },
    });

    const uri = await startTestDb();
    process.env.MONGODB_URI = uri;

    // Import after env is set (context registry builds on import).
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    app = require('../server').default;

    const { connectDB } = await import('../config/database');
    await connectDB();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  it('signup -> login -> me', async () => {
    const signup = await request(app)
      .post('/api/auth/signup')
      .set('X-Context-Id', 'test')
      .send({
        email: 'user@example.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      });

    expect(signup.status).toBe(201);
    expect(signup.body.success).toBe(true);
    expect(signup.body.data?.token).toBeTruthy();

    const login = await request(app)
      .post('/api/auth/login')
      .set('X-Context-Id', 'test')
      .send({ email: 'user@example.com', password: 'password123' });

    expect(login.status).toBe(200);
    expect(login.body.success).toBe(true);
    const token = login.body.data?.token;
    expect(token).toBeTruthy();

    const me = await request(app)
      .get('/api/auth/me')
      .set('X-Context-Id', 'test')
      .set('Authorization', `Bearer ${token}`);

    expect(me.status).toBe(200);
    expect(me.body.success).toBe(true);
    expect(me.body.data?.user?.email).toBe('user@example.com');
  });
});

