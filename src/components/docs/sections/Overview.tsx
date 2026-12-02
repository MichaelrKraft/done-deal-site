// Source: src/components/sections/FAQ.tsx ("What is Done Deal?"), Hero.tsx (audience, headline, subtext), Benefits.tsx (value props).

const benefits = [
  {
    title: 'AI-Powered Efficiency',
    description: 'Our AI agents handle your transactions seamlessly, eliminating human error and delays.',
  },
  {
    title: 'Cost Savings',
    description: 'Enjoy professional transaction coordination at 50% less than traditional services.',
  },
  {
    title: '24/7 Availability',
    description: 'AI agents never sleep—your transactions move forward around the clock.',
  },
  {
    title: 'Scalable Solutions',
    description:
      'Easily scale your business without hiring additional staff. Done Deal grows with you as you take on more deals.',
  },
];

/** Docs "Overview" section body: what Done Deal is and who it is for. */
export default function Overview() {
  return (
    <>
      <p>
        Done Deal is an AI-powered transaction coordination platform for real estate professionals. It automates task
        tracking, deadline management, document collection, and vendor communication so you can close more deals with
        less stress.
      </p>
      <h3>Who it&apos;s for</h3>
      <p>
        Real estate agents. Done Deal costs half as much as a human transaction coordinator and saves up to 21 hours
        per transaction.
      </p>
      <h3>Why agents choose Done Deal</h3>
      <dl className="grid gap-4 sm:grid-cols-2">
        {benefits.map((benefit) => (
          <div key={benefit.title} className="rounded-xl border border-white/10 bg-white/5 p-5">
            <dt className="mb-1 font-semibold text-white">{benefit.title}</dt>
            <dd className="text-sm">{benefit.description}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
