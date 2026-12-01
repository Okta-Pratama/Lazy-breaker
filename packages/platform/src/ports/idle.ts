// Idle (desktop)
export interface IdlePort {
  getIdleSeconds(): Promise<number>;
}
