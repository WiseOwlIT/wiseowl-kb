---
id: fix-device-not-compliant
title: Fix a device showing as not compliant in Intune
sidebar_label: Device not compliant
description: Find which Intune compliance setting a device is failing, sync it, and understand Not evaluated and grace period states before changing policy.
tags: [intune, compliance, conditional-access, windows, troubleshooting]
---

# Fix a device showing as not compliant in Intune

When Conditional Access requires a compliant device, a "not compliant" status stops someone getting to email or Teams. The good news is that Intune tells you exactly which setting failed. Let's find it before changing any policy.

## Symptoms

- A user is blocked with a message that their device must be compliant or managed.
- The device shows **Not compliant**, **Not evaluated** or **In grace period** in the Intune admin centre.
- The device looks fine to the user, but Intune disagrees.

## Before you start

- You need an Intune role that can read devices. To trigger a sync from the admin centre, you need a role with the **Remote tasks / Sync devices** permission, such as **Help Desk Operator**.
- Note the user, the device name and when the problem started.
- Reading status changes nothing. A sync asks the device to check in now. It doesn't change any settings by itself.

## What the states mean

| Status | Meaning |
| --- | --- |
| **Compliant** | The device meets every assigned compliance policy. |
| **In grace period** | It fails a setting but is still inside the grace period an admin set. It's treated as noncompliant once that ends. |
| **Not evaluated** | Usually a newly enrolled device, or one that hasn't checked in since the policy changed. |
| **Not compliant** | It fails one or more settings, or the user hasn't completed a requirement. |

Intune's built-in checks also mark a device noncompliant if it has **no compliance policy assigned** (when your tenant is set to treat that as noncompliant), if it hasn't **checked in** for the active period (30 days by default), or if the **enrolled user** no longer exists or has no Intune licence.

## Resolution

### 1. Find the failing setting

1. Open the [Microsoft Intune admin centre](https://intune.microsoft.com).
2. Go to **Devices → All devices** and select the device.
3. Check **Last check-in**. Devices normally check in about every eight hours. If it's more than a day old, the device may not be talking to Intune at all.
4. Select **Device compliance**. Open each policy showing **Not compliant** to see the individual setting that failed.

Common culprits are BitLocker or encryption, an out-of-date OS version, Microsoft Defender settings, a missing password or PIN, and **Secure Boot** or other health attestation checks.

### 2. Fix the setting on the device

Fix the cause rather than the symptom. For example:

- **Encryption required:** check that BitLocker is on for the OS drive.
- **Minimum OS version:** install pending Windows updates and restart.
- **Antivirus or firewall:** confirm Microsoft Defender and Windows Firewall are on and haven't been replaced by an unmanaged product.

Some health checks are only re-evaluated after a restart, so restart the device after fixing them.

### 3. Sync the device

From the admin centre, select the device and choose **Sync**, then **Yes**.

Or ask the user to sync from the device. On Windows, open **Settings → Accounts → Access work or school**, select the work account, choose **Info**, then **Sync**. On iOS or Android, use the **Company Portal** app's device check option.

### 4. Allow a little time

After a successful sync, compliance can take a while to update in Intune and then in Entra ID. If a compliance setting reports **Error**, Intune keeps the device's previous state for up to seven days before it marks it noncompliant, which can make results look stale.

### 5. Check the user's sign-in if they're still blocked

If Intune now shows **Compliant** but the user is still blocked, check the failed sign-in in Entra. The [failed sign-in guide](../entra-id/troubleshoot-entra-sign-in-failures.md) shows how to read the Conditional Access result and the device details recorded for that sign-in.

## Verify

The device shows **Compliant** under **Devices → All devices**, with a recent **Last check-in**. Ask the user to sign out of the blocked app and sign in again.

:::caution Before changing a policy
If many devices fail the same setting, the policy might need adjusting. That's a security decision, so talk it through with whoever owns device security. Excluding a user or device to "make it work" quietly removes the protection the policy provides.
:::

[Microsoft reference: Monitor device compliance](https://learn.microsoft.com/en-us/intune/device-security/compliance/monitor-policy) · [Sync a device](https://learn.microsoft.com/en-us/intune/device-management/actions/sync) · [Troubleshoot policies in Intune](https://learn.microsoft.com/en-us/troubleshoot/mem/intune/device-configuration/troubleshoot-policies-in-microsoft-intune)
