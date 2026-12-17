# 01: Registration Open stops only new Acts

**What to build:** Turning Registration Open off stops new Acts from registering and nothing else. A Lead Performer can still edit and withdraw their own Act while it is Registered, whatever the switch says. Once Checked In, the Act stays locked as before. The Admin settings page says the switch controls new registrations only. See spec step 1, "Registration Open", and user stories 22–28.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] With Registration Open off, registering a new Act is refused with `registration_closed`, and the visitor sees a clear "registration is closed" message
- [ ] With Registration Open off, the owner can edit a Registered Act
- [ ] With Registration Open off, the owner can withdraw a Registered Act
- [ ] Owner edit and withdraw after Check-In are still refused with `act_locked`, whether Registration Open is on or off
- [ ] My Act no longer reports a "registration closed" lock
- [ ] The Admin settings copy says the switch controls new registrations only and doesn't lock existing Acts
- [ ] Show module tests cover these through its public interface; tests that expected `registration_closed` on edit or withdraw are updated
- [ ] `npm run verify` passes; Svelte changes are clean in `svelte-autofixer`
