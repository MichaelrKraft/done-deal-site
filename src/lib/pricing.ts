/** One pricing plan as shown on the landing page Pricing section and on /docs. */
export interface Plan {
  name: string;
  price: string;
  unit: string;
  detail: string;
}

/** Plan data shared by the Pricing section and the /docs page, so prices cannot drift. */
export const plans = {
  perTransaction: {
    name: 'Pay-Per-Transaction',
    price: '$197',
    unit: 'transaction',
    detail: 'No commitment. Pay only when you close a deal.',
  },
  annualStandard: {
    name: 'Annual Standard',
    price: '$997',
    unit: 'year',
    detail: 'Up to 10 transactions',
  },
  annualUnlimited: {
    name: 'Annual Unlimited',
    price: '$2,500',
    unit: 'year',
    detail: 'Unlimited transactions',
  },
} satisfies Record<string, Plan>;

export const sharedFeatures = [
  'AI Transaction Coordination',
  'Automated Deadline Tracking & Alerts',
  'Email Drafting & Follow-Up Automation',
  'Real-Time Compliance Monitoring',
  'Multi-Transaction Dashboard',
  'Vendor Scheduling & Calendar Sync',
  'Document Management & Scanning',
];

export const planIncludes = [
  'Live Onboarding',
  '14-Day Free Trial',
  'Cancel Anytime',
  '24/7 Support',
];
