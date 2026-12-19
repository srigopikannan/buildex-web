import { createApp, attachErrorHandler } from '../server/app.js';

const app = attachErrorHandler(createApp());

export default app;
