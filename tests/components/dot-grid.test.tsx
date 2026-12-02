// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import DotGrid from '@/components/DotGrid';

// A hand-driven animation-frame queue, so frames run only when the test says so.
const frames = new Map<number, FrameRequestCallback>();
let lastFrameId = 0;
const requestFrame = vi.fn((cb: FrameRequestCallback) => {
  lastFrameId += 1;
  frames.set(lastFrameId, cb);
  return lastFrameId;
});
const cancelFrame = vi.fn((id: number) => {
  frames.delete(id);
});

function runFrame(): void {
  const pending = [...frames.values()];
  frames.clear();
  for (const cb of pending) cb(performance.now());
}

const ctx = { clearRect: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(), fillStyle: '', globalAlpha: 1 };

beforeEach(() => {
  frames.clear();
  lastFrameId = 0;
  requestFrame.mockClear();
  cancelFrame.mockClear();
  ctx.arc.mockClear();
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  vi.stubGlobal('cancelAnimationFrame', cancelFrame);
  // jsdom has no canvas or layout: fake the 2D context and give the section a size.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => ctx as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 180, width: 100, height: 180, toJSON: () => ({}),
  });
});

afterEach(cleanup);

describe('DotGrid', () => {
  it('draws dots each frame and keeps scheduling frames while mounted', () => {
    render(<section><DotGrid /></section>);
    expect(requestFrame).toHaveBeenCalledTimes(1);

    runFrame();
    // 100 x (180 - 80 topOffset) canvas at 24px spacing = 4 x 4 dots.
    expect(ctx.arc).toHaveBeenCalledTimes(16);
    expect(requestFrame).toHaveBeenCalledTimes(2);
  });

  // Regression (dded6f9): unmount cancels the loop and nothing is scheduled afterwards.
  it('cancels the latest frame on unmount and schedules no more', () => {
    const { unmount } = render(<section><DotGrid /></section>);
    runFrame();
    runFrame();
    expect(requestFrame).toHaveBeenCalledTimes(3);

    unmount();
    expect(cancelFrame).toHaveBeenCalledWith(3);
    expect(frames.size).toBe(0);

    runFrame();
    expect(requestFrame).toHaveBeenCalledTimes(3);
  });

  it('does nothing outside a <section>', () => {
    render(<div><DotGrid /></div>);
    expect(requestFrame).not.toHaveBeenCalled();
  });
});
