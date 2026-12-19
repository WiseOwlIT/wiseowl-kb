---
id: troubleshoot-entra-sign-in-failures
title: Find out why a Microsoft 365 sign-in failed
sidebar_label: Investigate failed sign-ins
description: Use the Microsoft Entra sign-in logs to find the error code, failure reason and Conditional Access result behind a failed Microsoft 365 sign-in.
tags: [entra-id, microsoft-365, sign-in, conditional-access, troubleshooting]
---

# Find out why a Microsoft 365 sign-in failed

"It won't let me log in" can mean a wrong password, a locked account, an MFA problem, or a Conditional Access policy doing its job. The Microsoft Entra sign-in logs usually tell you which one, so start there before resetting anything.

## Symptoms

- A user can't sign in to Outlook, Teams or another Microsoft 365 app.
- The sign-in page shows an error with a code such as `AADSTS50126` or `AADSTS53003`.
- One device or location works, but another doesn't.

## Before you start

- **Permissions:** Microsoft lists **Reports Reader** as the least privileged role that can read the sign-in logs. Security Reader and Global Reader also work.
- **Licensing and retention:** Sign-in logs are kept for **7 days** with Microsoft Entra ID Free and **30 days** with P1 or P2 (included in plans such as Microsoft 365 Business Premium). Investigate soon after the report, or export the logs elsewhere if you need longer history.
- **Ask the user** for the approximate time, the app, the device, and a screenshot of any error. If the error screen shows a **Correlation ID** or **Request ID**, note it down.
- Reading the logs doesn't change anything for the user.

## Resolution

### 1. Open the sign-in logs

1. Sign in to the [Microsoft Entra admin centre](https://entra.microsoft.com).
2. Go to **Entra ID → Monitoring & health → Sign-in logs**.
3. Set the date range to cover the problem.
4. Filter by **Username** and set **Status** to **Failure**.

The default view shows **User sign-ins (interactive)**, where the person typed a password or approved MFA. If an app keeps failing in the background, also check **User sign-ins (non-interactive)**.

### 2. Open the failed event

Select the failed sign-in and record the **Sign-in error code**, **Failure reason**, **Correlation ID** and the time. Then work through the tabs:

- **Basic info:** the app, error code, failure reason and often **Additional Details**, which can suggest the fix.
- **Location:** the IP address and approximate location. Unexpected countries are worth a closer look.
- **Device info:** operating system, browser, and whether the device is compliant or joined.
- **Authentication Details:** which methods were tried, such as password or Authenticator, and whether each succeeded.
- **Conditional Access:** each policy's result for this sign-in.

### 3. Match the error to a cause

| Error code | Common meaning | Typical next step |
| --- | --- | --- |
| `50126` | Invalid username or password. | Confirm the user is typing the right account. Reset the password only if needed. |
| `50053` | Account locked, often after repeated bad attempts. | Look for repeated failures from unfamiliar IP addresses before unlocking. |
| `50057` | The account is disabled. | Check whether that was intentional, for example a leaver process. |
| `50074` / `50076` | Strong authentication (MFA) is required. | Usually an interrupt rather than an error. Check whether the next attempt succeeded. |
| `500121` | MFA was not completed. | Check the user's registered methods and whether they saw the prompt. |
| `53003` | Blocked by Conditional Access. | Review the **Conditional Access** tab for the policy that applied. |

These are common examples, not a full list. Paste any code into Microsoft's [error lookup](https://login.microsoftonline.com/error), or check the [AADSTS error code reference](https://learn.microsoft.com/en-us/entra/identity-platform/reference-error-codes), before deciding on a fix.

### 4. Check Conditional Access results

On the **Conditional Access** tab, each policy shows one of these results:

- **Success:** the policy applied and its requirements were met.
- **Failure:** the policy applied and its grant controls weren't satisfied, or it blocks access.
- **Not Applied:** the sign-in didn't match the policy's conditions.
- **Disabled:** the policy was turned off.

A **Failure** usually means the policy did its job. For example, it may require a compliant device or block a country. Talk to whoever owns the policy before you change it. Excluding a user to "make it work" can quietly open a gap. Policies in report-only mode appear on the **Report-only** tab and don't block sign-ins.

### 5. Use the Sign-in diagnostic for a second opinion

In the Entra admin centre, open **Diagnose & solve problems** and select **Troubleshoot** on the **Sign-in Diagnostic** tile. Enter the user, app, time and the Correlation ID if you have it. Microsoft's diagnostic summarises what happened and suggests next steps. It needs extra roles, so check the [Sign-in diagnostic prerequisites](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/howto-use-sign-in-diagnostics) if the option is missing. Treat it as a helpful summary, not a replacement for reading the event yourself.

## Verify

Ask the user to sign in again, then refresh the sign-in logs and confirm a **Success** status for the same app and device. Logs can take a few minutes to appear.

:::caution Suspicious sign-ins
Many failures from unfamiliar locations, or a success you can't explain, may mean someone else has the password. Treat that as a security incident. Reset the password, revoke sessions, and review the account's MFA methods and mailbox rules, rather than just unlocking it.
:::

[Microsoft reference: Troubleshoot sign-in errors](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/howto-troubleshoot-sign-in-errors) · [Sign-in log activity details](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-sign-in-log-activity-details) · [Entra data retention](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/reference-reports-data-retention)
