Backend notes

Planned schema tables:
- users
- profiles
- subscriptions
- scores
- draws
- draw_entries
- charities
- donations
- winners
- transactions

Recommended: use Supabase to host DB and Auth. Implement Edge Functions for draw calculations and webhooks for Stripe.