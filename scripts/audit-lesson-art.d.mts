type AuditStatus = 'ready' | 'missing' | 'oversize' | 'invalid';
export function auditLessonArt(lesson: string, projectRoot?: string): Promise<{
  lesson: string;
  total: number;
  counts: Record<AuditStatus, number>;
  rows: Array<{
    path: string;
    kind: string;
    art: string;
    maxBytes: number;
    bytes?: number;
    status: AuditStatus;
  }>;
}>;
