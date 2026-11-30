import { SUPPORT_EMAIL } from './content';

/** Yellow "coming soon" box for sections with no authoritative copy yet. */
export default function PlaceholderCallout({ topic }: { topic: string }) {
  return (
    <div role="note" className="rounded-lg border border-yellow-500/40 bg-yellow-400/10 p-4">
      <p className="text-sm font-semibold uppercase tracking-wide">Coming soon</p>
      <p className="mt-1 text-gray-300">
        This section is being expanded. Reach out to{' '}
        <a className="text-[#0099cc] underline" href={`mailto:${SUPPORT_EMAIL}`}>
          {SUPPORT_EMAIL}
        </a>{' '}
        for current details on {topic.toLowerCase()}.
      </p>
    </div>
  );
}
