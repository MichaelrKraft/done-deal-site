// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import VoiceDemo from '@/components/sections/VoiceDemo';

vi.mock('@/components/AnimatedSection', () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock('next/image', () => ({ default: () => null }));

/** Stand-in for HTMLAudioElement whose play() promise the test settles by hand. */
class FakeAudio {
  static instances: FakeAudio[] = [];
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  paused = false;
  private rejectPlay: (reason: unknown) => void = () => {};

  constructor(readonly src: string) {
    FakeAudio.instances.push(this);
  }

  play(): Promise<void> {
    return new Promise((_resolve, reject) => {
      this.rejectPlay = reject;
    });
  }

  pause(): void {
    this.paused = true;
  }

  async failPlay(name: string): Promise<void> {
    await act(async () => {
      this.rejectPlay(new DOMException('play() failed', name));
    });
  }
}

const FIRST_QUESTION = 'What deadlines do you track?';

beforeEach(() => {
  FakeAudio.instances = [];
  vi.stubGlobal('Audio', FakeAudio);
});

afterEach(cleanup);

describe('VoiceDemo', () => {
  it('plays the intro when the orb is clicked', () => {
    render(<VoiceDemo />);
    fireEvent.click(screen.getByRole('button', { name: 'Hear Reme' }));

    expect(FakeAudio.instances.map((a) => a.src)).toEqual(['/remi/remi-intro.wav']);
    expect(screen.getByRole('button', { name: 'Stop Reme' })).toBeTruthy();
  });

  // Regression (618ad4c): a blocked play() left the orb stuck on "speaking".
  it('returns to done when play() rejects for the current clip', async () => {
    render(<VoiceDemo />);
    fireEvent.click(screen.getByRole('button', { name: 'Hear Reme' }));

    await FakeAudio.instances[0].failPlay('NotAllowedError');

    expect(screen.getByRole('button', { name: 'Hear Reme' })).toBeTruthy();
    expect(await screen.findByText(FIRST_QUESTION)).toBeTruthy();
  });

  // Regression (618ad4c): a rejection from a clip that is no longer current must not change state.
  it('ignores a play() rejection from a clip the user already stopped', async () => {
    render(<VoiceDemo />);
    fireEvent.click(screen.getByRole('button', { name: 'Hear Reme' }));
    fireEvent.click(screen.getByRole('button', { name: 'Stop Reme' }));
    expect(FakeAudio.instances[0].paused).toBe(true);

    await FakeAudio.instances[0].failPlay('AbortError');

    expect(screen.getByRole('button', { name: 'Hear Reme' })).toBeTruthy();
    expect(screen.queryByText(FIRST_QUESTION)).toBeNull();
  });
});
