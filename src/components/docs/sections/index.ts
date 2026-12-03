import type { ComponentType } from 'react';
import Compliance from './Compliance';
import DailyWorkflow from './DailyWorkflow';
import Deadlines from './Deadlines';
import Documents from './Documents';
import GettingStarted from './GettingStarted';
import Integrations from './Integrations';
import Overview from './Overview';
import Parties from './Parties';
import Pricing from './Pricing';
import Security from './Security';
import Support from './Support';
import Transactions from './Transactions';
import Vendors from './Vendors';

/** /docs sections in table-of-contents order. Drives both the TOC and the page body. */
export const docSections: { id: string; label: string; Content: ComponentType }[] = [
  { id: 'overview', label: 'Overview', Content: Overview },
  { id: 'getting-started', label: 'Getting Started', Content: GettingStarted },
  { id: 'daily-workflow', label: 'Your Daily Workflow', Content: DailyWorkflow },
  { id: 'transactions', label: 'Transactions', Content: Transactions },
  { id: 'deadlines', label: 'Deadlines & Calendar', Content: Deadlines },
  { id: 'documents', label: 'Documents & Forms', Content: Documents },
  { id: 'vendors', label: 'Vendors', Content: Vendors },
  { id: 'parties', label: 'Parties & Communication', Content: Parties },
  { id: 'compliance', label: 'Compliance', Content: Compliance },
  { id: 'integrations', label: 'Integrations', Content: Integrations },
  { id: 'security', label: 'Security & Privacy', Content: Security },
  { id: 'pricing', label: 'Pricing', Content: Pricing },
  { id: 'support', label: 'Support & FAQ', Content: Support },
];
