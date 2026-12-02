// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import BetaSignup from '@/components/sections/BetaSignup';
import ContactPage from '@/app/contact/page';

vi.mock('@/components/layout/Navbar', () => ({ default: () => null }));
vi.mock('@/components/layout/Footer', () => ({ default: () => null }));

const NETWORK_ERROR = 'We could not reach the server. Check your connection and try again.';
const fetchMock = vi.fn<typeof fetch>();

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function fill(placeholder: string, value: string): void {
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
}

function submit(container: HTMLElement): void {
  const form = container.querySelector('form');
  if (!form) throw new Error('form not found');
  fireEvent.submit(form);
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(cleanup);

describe('BetaSignup', () => {
  const CONFIG = { slug: 'exprealty', name: 'eXp Realty', waitlist_message: 'We will email you.' };

  function routeFetch(signup: () => Promise<Response>): void {
    fetchMock.mockImplementation((input) =>
      String(input).endsWith('/count') ? Promise.resolve(json({ remaining: 7 })) : signup(),
    );
  }

  function fillBeta(): void {
    fill('First name', 'Ana');
    fill('Last name', 'Lopez');
    fill('Email address', 'ana@example.com');
    fill('Phone number', '303-555-0100');
  }

  // Regression (7d6996f): a network failure left the form doing nothing.
  it('shows a "could not reach the server" message when fetch rejects', async () => {
    routeFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    const { container } = render(<BetaSignup config={CONFIG} />);
    expect(await screen.findByText('7')).toBeTruthy();

    fillBeta();
    submit(container);

    expect(await screen.findByText(NETWORK_ERROR)).toBeTruthy();
    expect(screen.queryByText(/Spot #/)).toBeNull();
  });

  it('shows the server error message for a 409', async () => {
    routeFetch(() => Promise.resolve(json({ error: 'This email has already claimed a spot.' }, 409)));
    const { container } = render(<BetaSignup config={CONFIG} />);

    fillBeta();
    submit(container);

    expect(await screen.findByText('This email has already claimed a spot.')).toBeTruthy();
  });

  it('shows the claimed spot on success', async () => {
    routeFetch(() => Promise.resolve(json({ success: true, gotFreeDeal: true, spotNumber: 4, remaining: 6 })));
    const { container } = render(<BetaSignup config={CONFIG} />);

    fillBeta();
    submit(container);

    expect(await screen.findByText(/Spot #4 claimed/)).toBeTruthy();
    const [, init] = fetchMock.mock.calls.find(([input]) => String(input).endsWith('/signup')) ?? [];
    expect(JSON.parse(String(init?.body))).toEqual({
      firstName: 'Ana',
      lastName: 'Lopez',
      email: 'ana@example.com',
      phone: '303-555-0100',
    });
  });
});

describe('Contact page', () => {
  function fillContact(): void {
    fill('John Doe', 'Jane Doe');
    fill('john@example.com', 'jane@example.com');
    fill('(555) 123-4567', '1'.repeat(31));
    fill('Tell us about your needs...', 'I would like a demo.');
  }

  // Regression (7d6996f): the server's specific error was replaced by a generic one.
  it("shows the server's validation message for a 400", async () => {
    fetchMock.mockResolvedValue(json({ error: 'Phone exceeds 30 characters' }, 400));
    const { container } = render(<ContactPage />);

    fillContact();
    submit(container);

    expect(await screen.findByText('Phone exceeds 30 characters')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith('/api/contact', expect.objectContaining({ method: 'POST' }));
  });

  it('falls back to a generic message when the error body is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html>502</html>', { status: 502 }));
    const { container } = render(<ContactPage />);

    fillContact();
    submit(container);

    expect(await screen.findByText('Something went wrong. Please try again.')).toBeTruthy();
  });

  it('shows a network message when fetch rejects', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const { container } = render(<ContactPage />);

    fillContact();
    submit(container);

    expect(await screen.findByText(NETWORK_ERROR)).toBeTruthy();
  });

  it('shows the thank-you state on success', async () => {
    fetchMock.mockResolvedValue(json({ success: true }));
    const { container } = render(<ContactPage />);

    fillContact();
    submit(container);

    expect(await screen.findByText('Thanks for reaching out!')).toBeTruthy();
  });
});
