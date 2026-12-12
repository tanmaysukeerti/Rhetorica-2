import { config } from 'dotenv';

// Local overrides take precedence over shared defaults. Existing process
// variables (including on Vercel) are never overwritten.
config({ path: ['.env.local', '.env'], quiet: true });
