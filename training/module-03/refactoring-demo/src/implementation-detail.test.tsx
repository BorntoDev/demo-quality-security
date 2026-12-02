// ANTI-PATTERN (skipped on purpose): a test tied to implementation details.
//
// It looks for the CSS class "error-text" that only the BEFORE version uses.
// Remove `.skip` and run `npm test`: it passes for "before" and FAILS for "after",
// even though both forms behave exactly the same for the user.
// That failure is a false alarm — the test checks *how* the form is built, not *what it does*.
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CreateRequestForm as AfterForm } from './after/CreateRequestForm';
import { CreateRequestForm as BeforeForm } from './before/CreateRequestForm';

describe.skip.each([
  ['before', BeforeForm],
  ['after', AfterForm],
])('implementation-detail test — %s', (_version, CreateRequestForm) => {
  it('renders an element with class "error-text"', async () => {
    const user = userEvent.setup();
    const { container } = render(<CreateRequestForm onSubmit={() => {}} />);

    await user.click(container.querySelector('button[type="submit"]')!);

    expect(container.querySelector('.error-text')).not.toBeNull();
  });
});
