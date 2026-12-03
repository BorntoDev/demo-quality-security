// Storage only. Swapping the in-memory array for a database touches this file only.
import type { RequestStatus } from '../types';

export interface StoredRequest {
  id: number;
  title: string;
  description: string;
  status: RequestStatus;
  createdById: number;
  createdAt: Date;
  reviewedById: number | null;
  reviewedAt: Date | null;
  rejectionReason: string | null;
}

export type NewRequest = Pick<StoredRequest, 'title' | 'description' | 'createdById' | 'createdAt'>;

export class InMemoryRequestStore {
  private readonly rows: StoredRequest[] = [];
  private nextId = 1;

  add(data: NewRequest): StoredRequest {
    const row: StoredRequest = {
      ...data,
      id: this.nextId++,
      status: 'PENDING',
      reviewedById: null,
      reviewedAt: null,
      rejectionReason: null,
    };
    this.rows.push(row);
    return row;
  }

  findById(id: number): StoredRequest | undefined {
    return this.rows.find((row) => row.id === id);
  }

  findAll(): StoredRequest[] {
    return [...this.rows];
  }
}
