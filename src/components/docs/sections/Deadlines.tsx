// Source copy: src/lib/faqs.ts ("What happens if something goes wrong or a deadline is missed?"),
// src/components/sections/TCNotepad.tsx (Colorado deadlines, MEC-based), src/app/api/beta/[slug]/signup/route.ts
// (welcome email: "Colorado deadlines calculated from your MEC date automatically"),
// src/components/sections/Pricing.tsx (Automated Deadline Tracking & Alerts, Vendor Scheduling & Calendar Sync).
import Callout from '@/components/docs/Callout';

export default function Deadlines() {
  return (
    <>
      <p>
        Done Deal tracks all critical Colorado deadlines (MEC-based), with deadlines calculated from your MEC date
        automatically. Deadline tracking and alerts are included, alongside vendor scheduling and calendar sync.
      </p>
      <h3 className="pt-2 text-xl font-semibold text-[#2c2420]">If something goes wrong</h3>
      <p>
        Done Deal sends escalating alerts before any deadline becomes critical — you&apos;ll know days in advance,
        not hours. If a deadline is breached, the system flags it as high-risk and surfaces it at the top of your
        dashboard immediately. You&apos;re never left in the dark.
      </p>
      <Callout variant="note">
        Done Deal integrates with Google Calendar. See{' '}
        <a href="#integrations" className="font-medium text-[#007aa3] underline">
          Integrations
        </a>
        .
      </Callout>
    </>
  );
}
