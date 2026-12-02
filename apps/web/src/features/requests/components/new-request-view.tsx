'use client';

import { CircleCheck, Clock, FileText } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { requestsApi } from '../api';
import type { RequestFormValues } from '../validation';
import { CreateRequestForm } from './create-request-form';

const NEXT_STEPS = [
  { icon: FileText, title: 'Submit', text: 'Your request is saved with status Pending.' },
  { icon: Clock, title: 'Review', text: 'An admin reviews it — usually within one working day.' },
  { icon: CircleCheck, title: 'Decision', text: 'It is approved, or rejected with a reason.' },
];

export function NewRequestView() {
  const router = useRouter();

  async function handleSubmit(values: RequestFormValues) {
    const created = await requestsApi.create(values);
    router.push(`/requests/${created.id}?created=1`);
  }

  return (
    <>
      <PageHeader
        back={{ href: '/requests', label: 'My requests' }}
        title="New request"
        description="Describe what you need. Fields marked * are required."
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 sm:p-8 lg:col-span-2">
          <CreateRequestForm onSubmit={handleSubmit} cancelHref="/requests" />
        </Card>
        <Card aria-labelledby="next-steps-title" className="h-fit overflow-hidden">
          <div className="h-1.5 bg-brand-gradient-2" aria-hidden="true" />
          <div className="p-5 sm:p-6">
            <h2 id="next-steps-title" className="text-base font-semibold text-ink">
              What happens next?
            </h2>
            <ol className="mt-4 space-y-4">
              {NEXT_STEPS.map(({ icon: Icon, title, text }, index) => (
                <li key={title} className="flex gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-selected text-brand-burgundy">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {index + 1}. {title}
                    </p>
                    <p className="text-sm text-ink-muted">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Card>
      </div>
    </>
  );
}
