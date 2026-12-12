# Executive admin backend handover

**Scope** — Executive Admin development portal. This handover lists the contracts and behaviors to confirm with Backend and QA. The frontend review did not include authenticated backend verification.

| Priority | Area | Backend confirmation |
| --- | --- | --- |
| High | Payouts and settlements | Confirm the response for GET /api/admin/settlements, including the payout list key, total payout and pending-review fields, rupee versus paise units, and every valid settlement state. Clarify whether Confirmed and success refer to payment capture, transfer, or final settlement. The UI shows Settled only for the explicit settled state. Return an empty payout array when there are no records. |
| High | Doctor access and credential review | Confirm authoritative fields for doctor verification and user access in GET /api/doctor/admin/list. Share masked examples of pending, approved and active, approved but suspended, rejected, and reactivated accounts. Confirm which identifiers the approve, reject, suspend, and reactivate operations require and which transitions are allowed. A suspended or rejected doctor should have an explicit authorized reinstatement path if the product supports it. Verify the server rejects invalid transitions. |
| High | Staff onboarding OTP | Confirm how Nurse, User Head, and Cluster Head verification requests are bound to the pending account. The frontend currently sends the OTP to the role-specific verification route. Confirm whether the server supports an explicit transaction identifier, resend, OTP lifetime, retry limits, and distinct invalid and expired responses. Verify duplicate sends or verification requests cannot create duplicate staff or activate another pending account. Technician onboarding already has separate busy states and should be included in the regression test. |
| High | Staff permission inheritance | Confirm whether new nurses and user heads should inherit every organization permission by default or require an explicit selection. Confirm server-side enforcement of both permission and device scope for create and edit. The frontend currently preserves inherited defaults. |
| Medium | Analytics | Verify GET /api/analytics/dashboard and GET /api/machine-analytics/:productId for populated ranges, successful empty ranges, partial data, and upstream errors. Supply usable zero counts and empty arrays for successful no-data cases. Confirm date format and timezone for custom ranges and the expected device/product identifier. |
| Medium | Reports | Verify GET /api/report/all and GET /api/reports/consultations with data, a successful empty result, and failures. Confirm the response envelope for each and return an appropriate non-2xx status when the data cannot be loaded. Confirm report access is scoped to the signed-in staff member. |

## Development retest

- Failed settlement and analytics requests show an error and retry action. Successful empty settlement results show no payout records.
- Check that an approved but suspended doctor does not appear active and that the credential review does not offer ordinary approval for that account.
- Double-click staff OTP send, resend where offered, and verify. Confirm the browser sends one request for the pending operation. Test an incorrect code, then retry with the correct code.
- Load each Reports tab with a successful empty response and again with an API failure. Confirm Retry recovers once the API is available.

Please include the deployment commit, sanitized example payloads, HTTP status, and a request ID where available. Keep patient and staff identifiers, OTPs, authorization headers, and payout account details out of shared evidence.
