/**
 * backend/src/config/context.ts
 *
 * Context System
 * --------------
 * Maps a contextId → provider credentials/config.
 * The frontend MUST send X-Context-Id on every request that calls an external provider.
 *
 * How to configure contexts via env:
 *   CONTEXT_DEFAULT_ID=default
 *   CONTEXT_DEFAULT_GOOGLE_PROJECT_ID=your-gcp-project-id
 *   CONTEXT_DEFAULT_GOOGLE_KEY_FILE=/path/to/sa.json
 *   CONTEXT_DEFAULT_GOOGLE_KEY_JSON={"type":"service_account",...}   (alternative to key file)
 *
 * Multiple contexts:
 *   CONTEXT_myorg_GOOGLE_PROJECT_ID=...
 *   CONTEXT_myorg_GOOGLE_KEY_FILE=...
 *
 * Or supply a full JSON map via CONTEXTS_JSON:
 *   CONTEXTS_JSON={"default":{"googleProjectId":"...","googleKeyJson":"..."},"myorg":{...}}
 */

import { logger } from '../utils/logger';

export interface ContextConfig {
  contextId: string;
  googleProjectId?: string;
  googleKeyFile?: string;
  googleKeyJson?: string; // raw JSON string of service-account credentials
  /**
   * Optional defaults for requests that omit language fields.
   * If not set and the request omits the language, the API should reject the request.
   */
  defaultLanguage?: string;
}

// -----------------------------------------------------------------------
// Loading helpers
// -----------------------------------------------------------------------

function loadFromEnvPattern(): Record<string, ContextConfig> {
  const contexts: Record<string, ContextConfig> = {};
  const prefix = 'CONTEXT_';

  // Collect all env keys that start with CONTEXT_<ID>_<FIELD>
  for (const key of Object.keys(process.env)) {
    if (!key.startsWith(prefix)) continue;
    const rest = key.slice(prefix.length); // e.g. "DEFAULT_GOOGLE_PROJECT_ID"
    const underscoreIdx = rest.indexOf('_');
    if (underscoreIdx === -1) continue;

    const contextId = rest.slice(0, underscoreIdx).toLowerCase();
    const field = rest.slice(underscoreIdx + 1); // e.g. "GOOGLE_PROJECT_ID"
    const value = process.env[key]!;

    if (!contexts[contextId]) {
      contexts[contextId] = { contextId };
    }

    switch (field) {
      case 'GOOGLE_PROJECT_ID':
        contexts[contextId].googleProjectId = value;
        break;
      case 'GOOGLE_KEY_FILE':
        contexts[contextId].googleKeyFile = value;
        break;
      case 'GOOGLE_KEY_JSON':
        contexts[contextId].googleKeyJson = value;
        break;
      case 'DEFAULT_LANGUAGE':
        contexts[contextId].defaultLanguage = value;
        break;
      default:
        break;
    }
  }

  return contexts;
}

function loadFromContextsJson(): Record<string, ContextConfig> {
  const raw = process.env.CONTEXTS_JSON;
  if (!raw) return {};

  try {
    const parsed: Record<string, Partial<ContextConfig>> = JSON.parse(raw);
    const result: Record<string, ContextConfig> = {};
    for (const [id, cfg] of Object.entries(parsed)) {
      result[id] = { contextId: id, ...cfg };
    }
    return result;
  } catch (err) {
    logger.error('Failed to parse CONTEXTS_JSON:', err);
    return {};
  }
}

// -----------------------------------------------------------------------
// Build the registry (merge both sources; CONTEXTS_JSON wins)
// -----------------------------------------------------------------------
let registry: Record<string, ContextConfig> = {};

function buildRegistry(): void {
  const fromEnv = loadFromEnvPattern();
  const fromJson = loadFromContextsJson();
  registry = { ...fromEnv, ...fromJson };

  // Optional backward compatibility: map top-level GOOGLE_CLOUD_* env vars
  // into the context indicated by CONTEXT_DEFAULT_ID (if provided).
  const defaultIdRaw = process.env.CONTEXT_DEFAULT_ID?.trim();
  if (defaultIdRaw) {
    const defaultId = defaultIdRaw.toLowerCase();
    if (!registry[defaultId]) registry[defaultId] = { contextId: defaultId };
    if (process.env.GOOGLE_CLOUD_PROJECT_ID && !registry[defaultId].googleProjectId) {
      registry[defaultId].googleProjectId = process.env.GOOGLE_CLOUD_PROJECT_ID;
    }
    if (process.env.GOOGLE_CLOUD_KEY_FILE && !registry[defaultId].googleKeyFile) {
      registry[defaultId].googleKeyFile = process.env.GOOGLE_CLOUD_KEY_FILE;
    }
    if (process.env.GOOGLE_CLOUD_KEY_JSON && !registry[defaultId].googleKeyJson) {
      registry[defaultId].googleKeyJson = process.env.GOOGLE_CLOUD_KEY_JSON;
    }
  }

  logger.info(
    `Context registry built. Available contexts: [${Object.keys(registry).join(', ')}]`
  );
}

// Build once on module load
buildRegistry();

// -----------------------------------------------------------------------
// Public API
// -----------------------------------------------------------------------

/** Return the configured default context id (or null if not set). */
export function getDefaultContextId(): string | null {
  const raw = process.env.CONTEXT_DEFAULT_ID?.trim();
  return raw ? raw.toLowerCase() : null;
}

/**
 * Resolve a context by id.
 * Returns null if the context is not registered.
 */
export function resolveContext(contextId: string): ContextConfig | null {
  const normalized = contextId.toLowerCase().trim();
  return registry[normalized] ?? null;
}

/**
 * Validate that a contextId exists in the registry.
 * Throws if missing; returns the config if valid.
 */
export function requireContext(contextId: string | undefined | null): ContextConfig {
  if (!contextId) {
    throw Object.assign(
      new Error(
        'Missing context identifier. Send X-Context-Id header or contextId body field.'
      ),
      { statusCode: 400, code: 'MISSING_CONTEXT' }
    );
  }

  const ctx = resolveContext(contextId);
  if (!ctx) {
    throw Object.assign(
      new Error(
        `Unknown context "${contextId}". Valid contexts: [${Object.keys(registry).join(', ')}]`
      ),
      { statusCode: 400, code: 'INVALID_CONTEXT' }
    );
  }

  return ctx;
}

/** Build a Google Cloud client options object from a ContextConfig */
export function googleClientOptions(ctx: ContextConfig): {
  projectId?: string;
  keyFilename?: string;
  credentials?: Record<string, unknown>;
} {
  const opts: {
    projectId?: string;
    keyFilename?: string;
    credentials?: Record<string, unknown>;
  } = {};

  if (ctx.googleProjectId) opts.projectId = ctx.googleProjectId;

  if (ctx.googleKeyJson) {
    try {
      opts.credentials = JSON.parse(ctx.googleKeyJson);
    } catch {
      throw new Error(
        `Context "${ctx.contextId}": GOOGLE_KEY_JSON is not valid JSON.`
      );
    }
  } else if (ctx.googleKeyFile) {
    opts.keyFilename = ctx.googleKeyFile;
  }
  // else: Application Default Credentials (ADC)

  return opts;
}
