# 07: First deploy

**What to build:** The site is live at `talent.bsawinterfest.show` on Vercel and Neon, before registration opens in early to mid January 2027. This is account and dashboard work only the developer can do, following the README deploy checklist from ticket 06. See spec step 2 and the Further Notes deadline.

**Blocked by:** 06 (Ready to deploy on Vercel).

**Status:** ready-for-human

- [ ] One Neon project in US-East with a `main` branch (production) and a `preview` branch (all preview deployments)
- [ ] A Vercel project connected to the repo, with the Vercel–Neon integration supplying the connection strings per environment
- [ ] The auth secret, initial Admin email and public URL are set for production and preview
- [ ] `npm run db:migrate` has been run against both Neon branches' direct connection strings
- [ ] A preview deployment builds (the migration check passes) and sign-in, registration and the Projector View work there
- [ ] Production is promoted and `talent.bsawinterfest.show` is attached with HTTPS
- [ ] On the custom domain: sign-in works, the first Admin is granted, and the Projector View updates
