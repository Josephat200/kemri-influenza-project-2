export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'development-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  storeMode: process.env.STORE_MODE || 'memory',
  databaseUrl: process.env.DATABASE_URL || '',
  frontendDist: process.env.FRONTEND_DIST || '',
};