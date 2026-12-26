export type ConcurrencyErrorKind =
  | 'CancellationError'
  | 'ScopeClosedError'
  | 'LockError'
  | 'ChannelClosedError'
  | 'DeadlockError'
  | 'RuntimeError';
