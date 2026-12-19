import dotenv from 'dotenv';

dotenv.config();

const isVercel = Boolean(process.env.VERCEL);
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : 'https://buildex-web.vercel.app';

const port = Number(process.env.PORT || 4100);
const defaultOrigin = isVercel ? vercelUrl : 'http://localhost:5175';
const defaultServerUrl = isVercel ? vercelUrl : `http://localhost:${port}`;

export const ENV = {
  PORT: port,
  NODE_ENV: process.env.NODE_ENV || 'development',
  APP_ORIGIN: (process.env.APP_ORIGIN || defaultOrigin).replace(/\/+$/, ''),
  SERVER_PUBLIC_URL: (process.env.SERVER_PUBLIC_URL || defaultServerUrl).replace(/\/+$/, ''),
  IS_PROD: process.env.NODE_ENV === 'production' || isVercel,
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
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri: (process.env.GOOGLE_REDIRECT_URI || '').trim()
  },
  GITHUB: {
    clientId: process.env.GITHUB_CLIENT_ID || '',
    clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
    redirectUri: (process.env.GITHUB_REDIRECT_URI || '').trim()
  },
  SUPABASE: {
    url: (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim(),
    anonKey: (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim(),
    serviceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  }
};
