import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { jwt } from 'better-auth/plugins';
import { MongoClient, type Db, type MongoClientOptions } from 'mongodb';

const LOCAL_DEV_URI = 'mongodb://127.0.0.1:27017/bechedaw';

const MONGO_OPTIONS: MongoClientOptions = {
  maxPoolSize: 5,
  minPoolSize: 0,
  maxIdleTimeMS: 30_000,
  serverSelectionTimeoutMS: 10_000,
  connectTimeoutMS: 10_000,
  socketTimeoutMS: 45_000,
  family: 4,
};

function resolveMongoUri(): string {
  const raw = process.env.MONGODB_URI?.trim();
  if (raw) {
    if (!/^mongodb(\+srv)?:\/\//i.test(raw)) {
      throw new Error('Invalid MONGODB_URI: must start with mongodb:// or mongodb+srv://');
    }
    return raw;
  }
  const isProdRuntime =
    process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build';
  if (isProdRuntime) {
    throw new Error('MONGODB_URI environment variable is required in production.');
  }
  return LOCAL_DEV_URI;
}

const f = (def: string) => ({ type: 'string' as const, required: false, defaultValue: def, input: true });
const ro = (def: string) => ({ type: 'string' as const, required: false, defaultValue: def, input: false });
const cleanUrl = (u?: string) => (u || '').trim().replace(/\/+$/, '');

function buildAuth(db: Db) {
  const baseURL =
    cleanUrl(process.env.BETTER_AUTH_URL) ||
    cleanUrl(process.env.NEXT_PUBLIC_APP_URL) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

  const trustedOrigins = Array.from(
    new Set(
      [
        baseURL,
        cleanUrl(process.env.NEXT_PUBLIC_APP_URL),
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
        process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
          : '',
      ].filter(Boolean)
    )
  );

  return betterAuth({
    appName: 'Bechedaw',
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL,
    trustedOrigins,
    database: mongodbAdapter(db),
    emailAndPassword: { enabled: true, minPasswordLength: 6 },
    socialProviders:
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            },
          }
        : undefined,
    plugins: [jwt()],
    user: {
      additionalFields: {
        role: ro('user'),
        sellerStatus: ro('none'),
        phone: f(''),
        address: f(''),
        businessName: f(''),
        businessDescription: f(''),
        banned: { type: 'boolean', required: false, defaultValue: false, input: false },
      },
    },
  });
}

type AuthInstance = ReturnType<typeof buildAuth>;
type MongoAuthCache = {
  client: MongoClient;
  db: Db;
  connectPromise: Promise<MongoClient> | null;
  auth: AuthInstance | null;
};

const globalForAuth = globalThis as typeof globalThis & {
  __bechedawAuthCache?: MongoAuthCache;
};

function getOrCreateCache(): MongoAuthCache {
  if (!globalForAuth.__bechedawAuthCache) {
    const uri = resolveMongoUri();
    const client = new MongoClient(uri, MONGO_OPTIONS);
    // Preserve database name from MONGODB_URI path (e.g. /bechedaw).
    const db = client.db();
    globalForAuth.__bechedawAuthCache = {
      client,
      db,
      connectPromise: null,
      auth: null,
    };
  }
  return globalForAuth.__bechedawAuthCache;
}

export async function getAuthContext(): Promise<{ auth: AuthInstance; db: Db }> {
  const cache = getOrCreateCache();

  if (!cache.connectPromise) {
    cache.connectPromise = cache.client.connect().catch((err) => {
      // Clear failed cache so a subsequent request gets a fresh client topology.
      if (globalForAuth.__bechedawAuthCache === cache) {
        delete globalForAuth.__bechedawAuthCache;
      }
      throw err;
    });
  }

  await cache.connectPromise;

  // Initialize Better Auth only after MongoDB connection is established so its
  // background index setup never fires against a pending or closed topology.
  if (!cache.auth) {
    cache.auth = buildAuth(cache.db);
  }

  return { auth: cache.auth, db: cache.db };
}

export async function getAuth(): Promise<AuthInstance> {
  const { auth } = await getAuthContext();
  return auth;
}
