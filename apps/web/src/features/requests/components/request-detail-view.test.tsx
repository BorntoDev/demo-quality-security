// Baseline test using MSW to mock the API (Module 3 adds the remaining scenarios).
import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { adminAccount, buildRequest } from '@/test/fixtures';
import { server } from '@/test/msw-server';
import { renderWithSession } from '@/test/render';
import { RequestDetailView } from './request-detail-view';

describe('RequestDetailView', () => {
  it('loads the request and shows review actions to an admin', async () => {
    server.use(http.get('*/api/requests/7', () => HttpResponse.json(buildRequest())));

    renderWithSession(
      <RequestDetailView requestId={7} back={{ href: '/admin/requests', label: 'Manage requests' }} />,
      adminAccount,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading request…');
    expect(await screen.findByRole('heading', { name: 'New laptop for development' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeEnabled();
  });
});
