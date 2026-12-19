import dotenv from 'dotenv';

dotenv.config();

export const ENV = {
  PORT: Number(process.env.PORT || 4100),
  NODE_ENV: process.env.NODE_ENV || 'development',
  APP_ORIGIN: (process.env.APP_ORIGIN || 'http://localhost:5175').replace(/\/+$/, ''),
  SERVER_PUBLIC_URL: (process.env.SERVER_PUBLIC_URL || `http://localhost:${Number(process.env.PORT || 4100)}`).replace(/\/+$/, ''),
  IS_PROD: process.env.NODE_ENV === 'production',
  OAUTH: {
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    facebook: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET)
  },
  SMTP_CONFIGURED: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
  SMTP: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@buildex.local'
  },
  GOOGLE: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || ''
  },
  GITHUB: {
    clientId: process.env.GITHUB_CLIENT_ID || '',
    clientSecret: process.env.GITHUB_CLIENT_SECRET || ''
  }
};
