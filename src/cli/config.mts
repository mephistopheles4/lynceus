/**
 * Thin CLI wrapper over the collector's closed-schema validators (S3/S6). No schema logic lives
 * here: everything is re-exported from `../collector/config.mts` and bounded file reads go
 * through `fs-safe.mts`.
 */
import { normalizeConfig } from '../collector/config.mts';
import { assertStrictCountsOnly } from '../collector/privacy-gate.mts';
import { readBoundedJsonFile } from './fs-safe.mts';
import type { Config } from '../collector/config.mts';
import type { Counts } from '../collector/privacy-gate.mts';
import type { FsOps } from './fs-safe.mts';

export * from '../collector/config.mts';

export const MAX_CONFIG_BYTES = 65_536;
export const MAX_COUNTS_BYTES = 1_048_576;

/**
 * Read + validate a `lynceus.json` file. Throws FsSafeError (exit 5) / ValidationError (exit 2).
 */
export function loadConfigFile(configPath: string, { allowEmptyAgents = false, fsOps }: { allowEmptyAgents?: boolean; fsOps?: FsOps } = {}): Config {
  const raw = readBoundedJsonFile(configPath, MAX_CONFIG_BYTES, { fsOps });
  return normalizeConfig(raw, { allowEmptyAgents });
}

/**
 * Read + strictly validate a `counts.json` file. Throws FsSafeError (exit 5) /
 * ValidationError or PrivacyGateError (exit 2).
 */
export function loadCountsFile(countsPath: string, { fsOps }: { fsOps?: FsOps } = {}): Counts {
  const raw = readBoundedJsonFile(countsPath, MAX_COUNTS_BYTES, { fsOps });
  return assertStrictCountsOnly(raw);
}
