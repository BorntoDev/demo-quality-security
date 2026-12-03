// Public contract shared by the Before and After versions.
export interface ExportRequest {
  id: number;
  title: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: Date;
  createdBy: { name: string; email: string };
  rejectionReason: string | null;
}
