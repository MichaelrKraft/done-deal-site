// Source: src/components/sections/FAQ.tsx (setup time, free trial), Pricing.tsx ("All Plans Include"), layout/Navbar.tsx (signup and sign-in URLs).

/** Docs "Getting Started" section body: trial signup, live onboarding, signing in. */
export default function GettingStarted() {
  return (
    <>
      <p>Most agents are up and running within 24 hours.</p>
      <ol>
        <li>
          <strong className="text-white">Start your free trial.</strong> Sign up at{' '}
          <a href="https://app.done-deal.info/signup">app.done-deal.info/signup</a>. The 14-day free trial includes
          full access to all features. No credit card required to get started.
        </li>
        <li>
          <strong className="text-white">Join your live onboarding session.</strong> We configure your transaction
          templates, vendor contacts, and notification preferences with you.
        </li>
        <li>
          <strong className="text-white">Sign in and work your deals.</strong> Your account lives at{' '}
          <a href="https://app.done-deal.info/login">app.done-deal.info/login</a>.
        </li>
      </ol>
      <h3>Every plan includes</h3>
      <ul>
        <li>Live Onboarding</li>
        <li>14-Day Free Trial</li>
        <li>Cancel Anytime</li>
        <li>24/7 Support</li>
      </ul>
    </>
  );
}
