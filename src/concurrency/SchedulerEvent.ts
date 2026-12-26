export interface SchedulerEvent {
  readonly step: number;
  readonly taskId: number;
  readonly kind:
    | 'spawn'
    | 'pick'
    | 'block'
    | 'wake'
    | 'complete'
    | 'fail'
    | 'cancel'
    | 'scope-open'
    | 'scope-close';
  readonly detail?: string;
}
