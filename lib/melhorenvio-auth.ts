import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const TOKEN_KEY = "pulso:checkout:melhorenvio:oauth:v1";
const LOCK_KEY = `${TOKEN_KEY}:refresh-lock`;
const STATE_KEY_PREFIX = "pulso:checkout:melhorenvio:oauth-state:v1:";
const STATE_LIFETIME_SECONDS = 10 * 60;
const REFRESH_TOKEN_LIFETIME_MS = 45 * 24 * 60 * 60 * 1000;

type StoredTokens = {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: number;
  refreshExpiresAt: number;
};

type TokenResponse = {
  access_token?: unknown;
  refresh_token?: unknown;
  expires_in?: unknown;
  token_type?: unknown;
};

function apiBaseUrl() {
  return (process.env.MELHORENVIO_API_BASE_URL ?? "https://melhorenvio.com.br").replace(/\/$/, "");
}

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

function encryptionKey() {
  const key = Buffer.from(required("MELHORENVIO_TOKEN_ENCRYPTION_KEY"), "base64");
  if (key.byteLength !== 32) throw new Error("Invalid Melhor Envio token encryption key");
  return key;
}

function redirectUri() {
  const value = required("MELHORENVIO_REDIRECT_URI");
  const url = new URL(value);
  if (url.protocol !== "https:") throw new Error("OAuth callback must use HTTPS");
  return url.toString().replace(/\/$/, "");
}

function upstashConfig() {
  const rawUrl = process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.UPSTASH_REDIS_REST_KV_REST_API_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.UPSTASH_REDIS_REST_KV_REST_API_TOKEN?.trim();
  if (!rawUrl) throw new Error("Missing UPSTASH_REDIS_REST_URL");
  if (!token) throw new Error("Missing UPSTASH_REDIS_REST_TOKEN");
  const url = new URL(rawUrl);
  if (url.protocol !== "https:") throw new Error("Upstash REST URL must use HTTPS");
  return { url: url.toString().replace(/\/$/, ""), token };
}

function hasUpstashCredentials() {
  return Boolean(
    (process.env.UPSTASH_REDIS_REST_URL?.trim() || process.env.UPSTASH_REDIS_REST_KV_REST_API_URL?.trim()) &&
    (process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || process.env.UPSTASH_REDIS_REST_KV_REST_API_TOKEN?.trim()),
  );
}

export function isMelhorEnvioOAuthConfigured() {
  return Boolean(
    process.env.MELHORENVIO_CLIENT_ID?.trim() &&
    process.env.MELHORENVIO_CLIENT_SECRET?.trim() &&
    process.env.MELHORENVIO_REDIRECT_URI?.trim() &&
    process.env.MELHORENVIO_CONTACT_EMAIL?.trim() &&
    hasUpstashCredentials() &&
    process.env.MELHORENVIO_TOKEN_ENCRYPTION_KEY?.trim(),
  );
}

export function getOAuthRedirectUri() {
  return redirectUri();
}

function oauthStateKey(state: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(state)) throw new Error("Invalid Melhor Envio OAuth state");
  return `${STATE_KEY_PREFIX}${state}`;
}

export async function storeOAuthState(state: string) {
  await redisCommand(["SET", oauthStateKey(state), "1", "EX", STATE_LIFETIME_SECONDS]);
}

export async function consumeOAuthState(state: string) {
  const script = "local value = redis.call('get', KEYS[1]); if value then redis.call('del', KEYS[1]); end; return value";
  return await redisCommand(["EVAL", script, "1", oauthStateKey(state)]) === "1";
}

function encrypt(value: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), nonce);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", nonce.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}

function decrypt(value: string) {
  const [version, nonceValue, tagValue, ciphertextValue] = value.split(".");
  if (version !== "v1" || !nonceValue || !tagValue || !ciphertextValue) throw new Error("Invalid stored Melhor Envio token");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(nonceValue, "base64url"));
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertextValue, "base64url")), decipher.final()]).toString("utf8");
}

async function redisCommand(command: Array<string | number>) {
  const config = upstashConfig();
  const response = await fetch(config.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Melhor Envio token storage unavailable");
  const payload = await response.json() as { result?: unknown; error?: unknown };
  if (payload.error) throw new Error("Melhor Envio token storage command failed");
  return payload.result;
}

async function readTokens(): Promise<StoredTokens | null> {
  const result = await redisCommand(["GET", TOKEN_KEY]);
  if (result === null || result === undefined) return null;
  if (typeof result !== "string") throw new Error("Invalid stored Melhor Envio token data");
  const parsed = JSON.parse(decrypt(result)) as Partial<StoredTokens>;
  if (
    typeof parsed.accessToken !== "string" || !parsed.accessToken ||
    typeof parsed.refreshToken !== "string" || !parsed.refreshToken ||
    typeof parsed.accessExpiresAt !== "number" ||
    typeof parsed.refreshExpiresAt !== "number"
  ) throw new Error("Invalid stored Melhor Envio token data");
  return parsed as StoredTokens;
}

async function writeTokens(tokens: StoredTokens) {
  await redisCommand(["SET", TOKEN_KEY, encrypt(JSON.stringify(tokens))]);
}

function tokenResponseToStored(response: TokenResponse, now = Date.now()): StoredTokens {
  if (typeof response.access_token !== "string" || !response.access_token || typeof response.refresh_token !== "string" || !response.refresh_token) {
    throw new Error("Invalid Melhor Envio token response");
  }
  const expiresIn = Number(response.expires_in);
  if (!Number.isFinite(expiresIn) || expiresIn <= 0) throw new Error("Invalid Melhor Envio token expiry");
  return {
    accessToken: response.access_token,
    refreshToken: response.refresh_token,
    accessExpiresAt: now + expiresIn * 1000,
    refreshExpiresAt: now + REFRESH_TOKEN_LIFETIME_MS,
  };
}

function tokenRequestHeaders() {
  const contactEmail = required("MELHORENVIO_CONTACT_EMAIL");
  return { "User-Agent": `PULSO Checkout (${contactEmail})`, "Content-Type": "application/x-www-form-urlencoded" };
}

async function requestToken(form: URLSearchParams) {
  const response = await fetch(`${apiBaseUrl()}/oauth/token`, {
    method: "POST",
    headers: tokenRequestHeaders(),
    body: form,
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Melhor Envio OAuth request failed");
  return await response.json() as TokenResponse;
}

export async function exchangeAuthorizationCode(code: string) {
  const form = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: required("MELHORENVIO_CLIENT_ID"),
    client_secret: required("MELHORENVIO_CLIENT_SECRET"),
    redirect_uri: redirectUri(),
    code,
  });
  const tokens = tokenResponseToStored(await requestToken(form));
  await writeTokens(tokens);
}

async function acquireRefreshLock(lockToken: string) {
  const result = await redisCommand(["SET", LOCK_KEY, lockToken, "NX", "EX", 45]);
  return result === "OK";
}

async function releaseRefreshLock(lockToken: string) {
  const script = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";
  await redisCommand(["EVAL", script, "1", LOCK_KEY, lockToken]);
}

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export async function getMelhorEnvioAccessToken(refreshIfExpiresWithinMs = 5 * 60 * 1000): Promise<string | null> {
  if (!isMelhorEnvioOAuthConfigured()) return null;

  const current = await readTokens();
  if (!current) throw new Error("Melhor Envio OAuth has not been authorized");
  if (current.accessExpiresAt > Date.now() + refreshIfExpiresWithinMs) return current.accessToken;

  const lockToken = randomBytes(18).toString("base64url");
  const locked = await acquireRefreshLock(lockToken);
  if (!locked) {
    for (let attempt = 0; attempt < 16; attempt += 1) {
      await wait(250);
      const refreshed = await readTokens();
      if (refreshed && refreshed.accessExpiresAt > Date.now() + refreshIfExpiresWithinMs) return refreshed.accessToken;
    }
    throw new Error("Melhor Envio token refresh is already in progress");
  }

  try {
    const latest = await readTokens();
    if (!latest) throw new Error("Melhor Envio OAuth has not been authorized");
    if (latest.accessExpiresAt > Date.now() + refreshIfExpiresWithinMs) return latest.accessToken;
    if (latest.refreshExpiresAt <= Date.now()) throw new Error("Melhor Envio OAuth authorization has expired");

    const form = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: required("MELHORENVIO_CLIENT_ID"),
      client_secret: required("MELHORENVIO_CLIENT_SECRET"),
      refresh_token: latest.refreshToken,
    });
    const freshTokens = tokenResponseToStored(await requestToken(form));
    await writeTokens(freshTokens);
    return freshTokens.accessToken;
  } finally {
    await releaseRefreshLock(lockToken).catch(() => undefined);
  }
}

export async function startMelhorEnvioAuthorization(state: string) {
  required("MELHORENVIO_CLIENT_ID");
  required("MELHORENVIO_CLIENT_SECRET");
  required("MELHORENVIO_CONTACT_EMAIL");
  upstashConfig();
  encryptionKey();
  const authorizationUrl = new URL(`${apiBaseUrl()}/oauth/authorize`);
  authorizationUrl.searchParams.set("client_id", required("MELHORENVIO_CLIENT_ID"));
  authorizationUrl.searchParams.set("redirect_uri", redirectUri());
  authorizationUrl.searchParams.set("response_type", "code");
  authorizationUrl.searchParams.set("scope", "shipping-calculate");
  authorizationUrl.searchParams.set("state", state);
  await storeOAuthState(state);
  return authorizationUrl;
}
