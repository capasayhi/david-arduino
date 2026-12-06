import crypto from 'node:crypto';

export interface AuthConfigEnv {
  username?: string;
  passcode?: string;
  sessionSecret?: string;
}

export interface StoredCredentialHash {
  username: string;
  saltHex: string;
  hashHex: string;
}

export interface SessionRecord {
  tokenId: string;
  username: string;
  createdAt: number;
  expiresAt: number;
}

export interface AuthStatusSnapshot {
  setupRequired: boolean;
  envConfigured: boolean;
  authenticated: boolean;
  username: string | null;
}

export interface AuthActionResult {
  ok: boolean;
  status: number;
  error?: string;
  token?: string;
  username?: string;
}

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const RATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_FAILED_ATTEMPTS = 10;

function safeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

export class AuthorAuthStore {
  private readonly envUsername: string;
  private readonly envPasscode: string;
  private readonly signingKey: Buffer;
  private claimedCredential: StoredCredentialHash | null = null;
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly failedAttempts = new Map<string, number[]>();

  constructor(env: AuthConfigEnv = {}) {
    this.envPasscode = (env.passcode ?? '').trim();
    const rawEnvUser = (env.username ?? '').trim();
    this.envUsername = rawEnvUser.length > 0 ? rawEnvUser : 'autor';
    const rawSecret = (env.sessionSecret ?? '').trim();
    this.signingKey =
      rawSecret.length >= 16
        ? crypto.createHash('sha256').update(rawSecret, 'utf8').digest()
        : crypto.randomBytes(32);
  }

  public isEnvConfigured(): boolean {
    return this.envPasscode.length > 0;
  }

  public isSetupRequired(): boolean {
    return !this.isEnvConfigured() && this.claimedCredential === null;
  }

  private signTokenId(tokenId: string): string {
    const mac = crypto.createHmac('sha256', this.signingKey).update(tokenId).digest('hex');
    return `${tokenId}.${mac}`;
  }

  private verifySignedToken(token: string): string | null {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [tokenId, macHex] = parts;
    if (!tokenId || !macHex || macHex.length !== 64) return null;
    const expectedMac = crypto.createHmac('sha256', this.signingKey).update(tokenId).digest('hex');
    const a = Buffer.from(macHex, 'utf8');
    const b = Buffer.from(expectedMac, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    return tokenId;
  }

  private createSession(username: string): string {
    const now = Date.now();
    this.pruneExpiredSessions(now);
    const tokenId = crypto.randomBytes(24).toString('hex');
    this.sessions.set(tokenId, {
      tokenId,
      username,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    });
    return this.signTokenId(tokenId);
  }

  private pruneExpiredSessions(now = Date.now()): void {
    for (const [id, rec] of this.sessions.entries()) {
      if (rec.expiresAt <= now) {
        this.sessions.delete(id);
      }
    }
  }

  private isRateLimited(clientKey: string, now = Date.now()): boolean {
    const timestamps = this.failedAttempts.get(clientKey);
    if (!timestamps) return false;
    const recent = timestamps.filter((t) => now - t < RATE_WINDOW_MS);
    if (recent.length === 0) {
      this.failedAttempts.delete(clientKey);
      return false;
    }
    this.failedAttempts.set(clientKey, recent);
    return recent.length >= MAX_FAILED_ATTEMPTS;
  }

  private recordFailure(clientKey: string, now = Date.now()): void {
    const existing = this.failedAttempts.get(clientKey) ?? [];
    const recent = existing.filter((t) => now - t < RATE_WINDOW_MS);
    recent.push(now);
    this.failedAttempts.set(clientKey, recent);
  }

  private clearFailures(clientKey: string): void {
    this.failedAttempts.delete(clientKey);
  }

  public extractBearerToken(authHeader: string | undefined): string | null {
    if (!authHeader || typeof authHeader !== 'string') return null;
    const match = /^Bearer\s+([A-Za-z0-9._-]+)$/.exec(authHeader.trim());
    return match ? match[1] : null;
  }

  public verifyBearerHeader(authHeader: string | undefined): SessionRecord | null {
    const token = this.extractBearerToken(authHeader);
    if (!token) return null;
    const tokenId = this.verifySignedToken(token);
    if (!tokenId) return null;
    const session = this.sessions.get(tokenId);
    if (!session) return null;
    if (session.expiresAt <= Date.now()) {
      this.sessions.delete(tokenId);
      return null;
    }
    return session;
  }

  public getStatus(authHeader?: string): AuthStatusSnapshot {
    const session = this.verifyBearerHeader(authHeader);
    return {
      setupRequired: this.isSetupRequired(),
      envConfigured: this.isEnvConfigured(),
      authenticated: session !== null,
      username: session ? session.username : null,
    };
  }

  public claimInitialCredentials(rawUsername: unknown, rawPassword: unknown): AuthActionResult {
    if (!this.isSetupRequired()) {
      return {
        ok: false,
        status: 409,
        error: 'Las credenciales de autor ya fueron configuradas. Inicia sesión con tu usuario y contraseña.',
      };
    }

    if (typeof rawUsername !== 'string' || typeof rawPassword !== 'string') {
      return { ok: false, status: 400, error: 'Ingresa un usuario y una contraseña válidos.' };
    }

    const username = rawUsername.trim();
    const password = rawPassword;

    if (username.length < 3 || username.length > 64) {
      return {
        ok: false,
        status: 400,
        error: 'El nombre de usuario debe tener entre 3 y 64 caracteres.',
      };
    }

    if (password.length < 8 || password.length > 128) {
      return {
        ok: false,
        status: 400,
        error: 'La contraseña debe tener al menos 8 caracteres.',
      };
    }

    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = hashPasswordScrypt(password, saltHex);
    this.claimedCredential = {
      username: username.toLowerCase(),
      saltHex,
      hashHex,
    };

    const token = this.createSession(username);
    return { ok: true, status: 201, token, username };
  }

  public login(
    rawUsername: unknown,
    rawPassword: unknown,
    clientKey = 'default'
  ): AuthActionResult {
    if (this.isSetupRequired()) {
      return {
        ok: false,
        status: 409,
        error: 'Debes configurar las credenciales iniciales de autor antes de iniciar sesión.',
      };
    }

    if (this.isRateLimited(clientKey)) {
      return {
        ok: false,
        status: 429,
        error: 'Demasiados intentos fallidos. Espera unos minutos antes de intentar nuevamente.',
      };
    }

    if (typeof rawUsername !== 'string' || typeof rawPassword !== 'string') {
      this.recordFailure(clientKey);
      return { ok: false, status: 400, error: 'Credenciales incompletas.' };
    }

    const username = rawUsername.trim();
    const password = rawPassword;
    if (!username || !password || username.length > 128 || password.length > 256) {
      this.recordFailure(clientKey);
      return { ok: false, status: 401, error: 'Usuario o contraseña incorrectos.' };
    }

    let valid = false;
    let displayUsername = username;

    if (this.isEnvConfigured()) {
      // Configured process.env passcode always overrides any claimed in-memory hash
      const userMatch = safeStringEqual(username.toLowerCase(), this.envUsername.toLowerCase());
      const passMatch = safeStringEqual(password, this.envPasscode);
      valid = userMatch && passMatch;
      displayUsername = this.envUsername;
    } else if (this.claimedCredential) {
      const userMatch = safeStringEqual(
        username.toLowerCase(),
        this.claimedCredential.username
      );
      const derivedHex = hashPasswordScrypt(password, this.claimedCredential.saltHex);
      const passMatch = safeStringEqual(derivedHex, this.claimedCredential.hashHex);
      valid = userMatch && passMatch;
      displayUsername = username;
    }

    if (!valid) {
      this.recordFailure(clientKey);
      return { ok: false, status: 401, error: 'Usuario o contraseña incorrectos.' };
    }

    this.clearFailures(clientKey);
    const token = this.createSession(displayUsername);
    return { ok: true, status: 200, token, username: displayUsername };
  }

  public revokeBearerHeader(authHeader: string | undefined): boolean {
    const token = this.extractBearerToken(authHeader);
    if (!token) return false;
    const tokenId = this.verifySignedToken(token);
    if (!tokenId) return false;
    return this.sessions.delete(tokenId);
  }
}
