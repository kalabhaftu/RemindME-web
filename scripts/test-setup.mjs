// Date-only reminder calculations represent calendar days, so keep unit-test
// expectations stable regardless of the developer or CI machine timezone.
process.env.TZ = 'UTC'
