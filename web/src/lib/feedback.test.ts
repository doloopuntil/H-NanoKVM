import { afterEach, describe, expect, it, vi } from 'vitest';

const open = vi.fn();

vi.mock('antd', () => ({ message: { open }, Modal: { confirm: vi.fn() } }));

const { takeToastResults, toast } = await import('./feedback.ts');

afterEach(() => open.mockClear());

describe('toast', () => {
  it('shows a pill when nothing takes the results', () => {
    toast.success('Saved');
    expect(open).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'success', content: 'Saved' })
    );
  });

  it('keeps failures and warnings on screen longer than successes', () => {
    toast.success('Saved');
    toast.error('Failed');
    toast.warning('Careful');
    const durations = open.mock.calls.map(([options]) => options.duration);
    expect(durations[0]).toBeUndefined();
    expect(durations[1]).toBeGreaterThan(3);
    expect(durations[2]).toBe(durations[1]);
  });

  it('gives a result to the sink while one is registered, with its detail and key', () => {
    const sink = vi.fn();
    const release = takeToastResults(sink);

    toast.error('Failed', { description: 'Enable HTTPS first', key: 'k' });
    expect(sink).toHaveBeenCalledWith({
      kind: 'error',
      text: 'Failed',
      description: 'Enable HTTPS first',
      key: 'k'
    });
    expect(open).not.toHaveBeenCalled();

    release();
    toast.info('Back to pills');
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('keeps a newer sink when an older one is released late', () => {
    const first = vi.fn();
    const second = vi.fn();
    const releaseFirst = takeToastResults(first);
    const releaseSecond = takeToastResults(second);

    releaseFirst();
    toast.success('Saved');
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();

    releaseSecond();
  });
});
