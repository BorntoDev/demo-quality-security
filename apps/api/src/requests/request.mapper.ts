import { formatRequestCode } from './domain/request.rules.js';
import type { RequestResponseDto } from './dto/request-response.dto.js';
import type { RequestWithUsers } from './requests.repository.js';

/** Database row -> API response. Explicit mapping, so new columns are never leaked by accident. */
export function toRequestResponse(request: RequestWithUsers): RequestResponseDto {
  return {
    id: request.id,
    code: formatRequestCode(request.id),
    title: request.title,
    description: request.description,
    status: request.status,
    createdBy: request.createdBy,
    reviewedBy: request.reviewedBy,
    rejectionReason: request.rejectionReason,
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
    reviewedAt: request.reviewedAt?.toISOString() ?? null,
  };
}
