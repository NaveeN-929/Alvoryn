import session from 'express-session';
import { RedisStore } from 'connect-redis';
import { redis } from '../infrastructure/redis/client';
import { env } from '../config/env';

const store = new RedisStore({ client: redis as never });

export const sessionMiddleware = session({
  store,
  secret: env.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: env.nodeEnv === 'production',
    httpOnly: true,
    sameSite: 'lax'
  }
});

