## Cron Jobs

`pg_cron` jobs run automated background tasks. See [cron-jobs.md](cron-jobs.md) for full details, monitoring queries, and troubleshooting.

| Job | Schedule | Purpose |
|-----|----------|---------|
| `sync-jstiming-weekly` | Every Tuesday 06:00 UTC | Calls `sync-jstiming` edge function |
| `instagram-preview-weekly` | Every Wednesday 17:00 UTC | Calls `instagram-post`: renews the Instagram token and emails the preview |
| `instagram-post-weekly` | Every Thursday 17:00 UTC | Calls `instagram-post`: posts the coming races, while the `instagram_posts` flag is on |
