import { defineCloudflareConfig } from '@opennextjs/cloudflare'

// No incremental cache. The data changes only with a deploy, and every page
// that reads it renders per request from the static assets (src/lib/files.ts).
export default defineCloudflareConfig({})
