import dotenv from 'dotenv';

dotenv.config();

export const ENV = {
  PORT: Number(process.env.PORT || 4100),
  NODE_ENV: process.env.NODE_ENV || 'development',
  APP_ORIGIN: process.env.APP_ORIGIN || 'http://localhost:5175',
  IS_PROD: process.env.NODE_ENV === 'production',
  OAUTH: {
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    facebook: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET)
  },
  SMTP_CONFIGURED: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
};
