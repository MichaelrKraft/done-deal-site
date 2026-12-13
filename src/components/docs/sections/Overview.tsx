// Source copy: src/lib/faqs.ts ("What is Done Deal?"), src/components/sections/Benefits.tsx (intro + four benefits),
// src/components/sections/Hero.tsx (audience pill).
export default function Overview() {
  return (
    <>
      <p>
        Done Deal is an AI-powered transaction coordination platform for real estate professionals. It automates
        task tracking, deadline management, document collection, and vendor communication so you can close more
        deals with less stress.
      </p>
      <p>
        Never schedule another inspection or appraisal again. Our AI agents handle everything from congratulating
        the buyer when an offer is accepted, to booking important dates, to reminding all parties about dates, to
        coordinating client closing gifts.
      </p>
      <h3 className="pt-2 text-xl font-semibold text-[#2c2420]">Who it&apos;s for</h3>
      <p>Done Deal is built for real estate agents.</p>
      <h3 className="pt-2 text-xl font-semibold text-[#2c2420]">Why teams choose it</h3>
      <ul className="list-disc space-y-2 pl-6">
        <li>
          <strong className="text-[#2c2420]">AI-Powered Efficiency:</strong> Our AI agents handle your transactions
          seamlessly, eliminating human error and delays.
        </li>
        <li>
          <strong className="text-[#2c2420]">Cost Savings:</strong> Enjoy professional transaction coordination at
          50% less than traditional services.
        </li>
        <li>
          <strong className="text-[#2c2420]">24/7 Availability:</strong> AI agents never sleep—your transactions
          move forward around the clock.
        </li>
        <li>
          <strong className="text-[#2c2420]">Scalable Solutions:</strong> Easily scale your business without hiring
          additional staff. Done Deal grows with you as you take on more deals.
        </li>
      </ul>
    </>
  );
}
