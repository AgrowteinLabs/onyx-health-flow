# Doctor Portal backend handover

**Environment** — Doctor Portal development at onyx-health-flow.vercel.app  
**Frontend baseline** — develop commit 6c929bc  
**Audience** — Backend Engineering and QA

The Doctor Portal now uses the signed-in account name, displays saved professional details where available, and shares availability logic with the Video Visit Queue. A screenshot from development showed that the queue could not verify live availability. The HTTP status and response body for that account are still needed to identify the cause. The items below are based on the frontend integration and observed UI. Backend code and authenticated development responses have yet to be verified.

## P0 — Verify and stabilize live availability

- Reproduce with an authenticated doctor in development. Capture the status code, sanitized response body, and request or correlation ID for `GET /api/doctor/availability` and `POST /api/doctor/availability`.
- Return the persisted `isAvailable` as a JSON boolean on GET. The frontend accepts it at the top level or within `data`. Keep the deployed shape compatible and document which shape is canonical.
- For a live toggle, POST receives `{ "isAvailable": true }` or `{ "isAvailable": false }`. Return the saved value after the write succeeds. Use an appropriate HTTP error and stable error code if the update fails.
- The same POST route also saves weekly working hours. A live toggle should preserve the saved shifts and slot interval. A working-hours update should preserve the live toggle unless the request explicitly changes it. Check compatibility with the current working-hours payload.
- Confirm how availability affects instant booking eligibility and incoming calls. Verify that pausing intake leaves existing consultations available for rejoin, and that scheduled bookings continue to follow their existing rules.

## P1 — Verify identity and professional details

- `GET /view/user` should return the signed-in account's display name as `name`. The top bar and dashboard use this endpoint. Check the affected doctor account and a newly onboarded account.
- `GET /api/doctor/onboarding/status` should return a documented `onboardingStatus` and saved values under `doctor`, including `specialty`, `hospital`, `registrationNumber`, and `consultationFee`. Confirm what each status means, particularly when onboarding is complete but approval or payout setup is still pending. If existing responses use alternate keys, share a masked response before renaming them.
- Use `null` for an unset fee and numeric `0` for an explicitly free consultation. Confirm that the fee is expressed in INR rupees.
- If the product needs a payout indicator in the banner, confirm the existing linked-account API can report a doctor-scoped status that distinguishes connection from payout readiness. The banner currently makes no Razorpay linking claim.

## P1 — Verify patient details on booking rows

- Ensure the doctor-scoped booking list supplies a stable booking ID and patient profile ID. For authorized bookings, provide the patient display fields needed by the queue in the populated `profileId` or confirm the supported profile lookup path.
- Return a recorded non-negative integer `age` or a valid `dob` when available. For unknown values, use `null` or omit the field. The frontend now displays **Age not recorded** when neither value is usable.
- Verify a completed booking where the patient’s age is missing. Check whether the patient profile has no age recorded or whether the booking response omits an existing value. Match by profile ID so patients with the same name retain distinct details.

## Development acceptance checks

| Case | Expected result |
| --- | --- |
| Toggle online, reload Dashboard, open Video Visit Queue | Both views show **Accepting live calls** from the persisted setting. |
| Toggle offline and repeat | Both views show **Live calls paused**. Weekly hours still match the saved schedule. |
| Availability request fails, then succeeds after retry | Both views report that availability could not be verified, then show the verified status. |
| Existing call when patient leaves | The patient can rejoin while the doctor keeps the consultation open. |
| Doctor finishes the consultation | Both portals reflect completion and the patient no longer sees a rejoin action. |
| Doctor profile contains an unset fee and a separate test profile contains a zero fee | The first shows **Fee not configured** and the second shows **₹0**. |
| Booking has a recorded age, only a date of birth, or neither | The queue shows the recorded age, calculated age, or **Age not recorded**, respectively. |

Please share the backend commit and deployment environment, masked request and response samples, and the checks passed. Keep bearer tokens, patient identifiers, and financial details out of shared evidence.
