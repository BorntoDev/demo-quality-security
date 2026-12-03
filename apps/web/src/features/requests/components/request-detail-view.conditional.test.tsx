// CASE 2 — Conditional Rendering (Next.js): Admin + PENDING เห็น Approve/Reject, User หรือ Status อื่นไม่เห็น
// รัน: cd apps/web && npx vitest run request-detail-view.conditional   (ขั้นตอน: training/module-03/2_case_web_conditional_rendering.md)
// กฎอยู่ที่ ../permissions.ts → canReview(role, request)
import { expect, test } from 'vitest';
import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import type { SessionUser } from '@/features/auth/session';
import { adminAccount, buildRequest, userAccount } from '@/test/fixtures';
import { server } from '@/test/msw-server';
import { renderWithSession } from '@/test/render';
import type { RequestStatus } from '../types';
import { RequestDetailView } from './request-detail-view';

// Arrange: MSW ตอบ GET /api/requests/7 ด้วย Status ที่กำหนด แล้ว Render ภายใต้ Session ของ user
async function renderDetail(user: SessionUser, status: RequestStatus) {
  server.use(http.get('*/api/requests/7', () => HttpResponse.json(buildRequest({ status }))));
  renderWithSession(
    <RequestDetailView requestId={7} back={{ href: '/requests', label: 'My requests' }} />,
    user,
  );
  // รอให้โหลดข้อมูลเสร็จก่อน Assert — ระหว่าง Loading ยังไม่มีปุ่มใดถูก Render
  await screen.findByRole('heading', { name: 'New laptop for development' });
}

// 1) User ต้องไม่เห็นปุ่ม Approve และ Reject (ทุก Status)
test.each(['PENDING', 'APPROVED', 'REJECTED'] as const)(
  'User does not see Approve and Reject buttons when status is %s',
  async (status) => {
    // Arrange
    await renderDetail(userAccount, status);

    // Assert
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
  }
);

// 2) Admin ต้องเห็นปุ่มเมื่อ Request เป็น Pending
test('Admin sees Approve and Reject buttons when request is pending', async () => {
  // Arrange
  // 👉 ลองทำ (Case 2): เปลี่ยน 'PENDING' เป็น 'APPROVED' → Fail (Unable to find an accessible element with the role "button" and name "Approve") → คืนค่า
  await renderDetail(adminAccount, 'PENDING');

  // Assert
  expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument();
});

// 3) Admin ต้องไม่เห็นปุ่มเมื่อ Request ถูกดำเนินการแล้ว
// 👉 ลองทำ (Case 2): ลบ `&& request.status === 'PENDING'` ใน ../permissions.ts → 2 Tests นี้ Fail → ใส่คืน → Pass
test.each(['APPROVED', 'REJECTED'] as const)(
  'Admin does not see Approve and Reject buttons when status is %s',
  async (status) => {
    // Arrange
    await renderDetail(adminAccount, status);

    // Assert
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
  }
);
