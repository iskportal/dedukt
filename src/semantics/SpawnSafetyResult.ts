export interface SpawnSafetyResult {
  readonly ok: true;
  readonly classification: ReadonlyMap<string, 'Sendable' | 'Sync'>;
}
