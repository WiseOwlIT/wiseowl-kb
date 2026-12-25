---
id: respond-compromised-account
title: Respond to a compromised Microsoft 365 account
sidebar_label: Compromised account response
description: Contain a compromised Microsoft 365 account by blocking sign-in, revoking sessions, checking MFA methods, inbox rules and forwarding, then investigate.
tags: [entra-id, microsoft-365, security, exchange-online, incident-response]
---

# Respond to a compromised Microsoft 365 account

Someone's mailbox is sending invoices they didn't write, or you've found a sign-in from a country they've never visited. Act quickly, but in the right order: **stop the attacker first, then investigate**. Resetting the password alone often isn't enough, because existing sessions, MFA methods and mailbox rules can survive it.

## Signs of a compromised account

- Messages in **Sent Items** the user didn't send, or a mailbox blocked from sending.
- Inbox rules the user didn't create, especially ones that forward mail or move it to **RSS Subscriptions**, **Notes** or **Junk Email**.
- New external forwarding, an unexpected email signature, or missing messages.
- Unfamiliar successful sign-ins in the [Entra sign-in logs](./troubleshoot-entra-sign-in-failures.md), or an MFA method the user didn't add.

## Before you start

- You'll need a **User Administrator** for ordinary users, or a **Privileged Authentication Administrator** if the account holds admin roles, plus **Exchange Administrator** for the mailbox checks.
- Tell the user what's happening by phone or in person. Don't rely on email from the affected mailbox.
- Write down times and what you change as you go. It makes the investigation, and any report you need to make, much easier.

## Contain the account

### 1. Block sign-in

In the [Microsoft Entra admin centre](https://entra.microsoft.com), go to **Entra ID → Users → All users**, open the user and disable the account. (In the Microsoft 365 admin centre, this is **Block sign-in**.)

If the account is synchronised from on-premises Active Directory, disable it there and let it sync, or your change may be overwritten.

### 2. Revoke sessions

On the same user page in Entra, select **Revoke sessions**. With Microsoft Graph PowerShell:

```powershell
Connect-MgGraph -Scopes 'User.RevokeSessions.All'
Revoke-MgUserSignInSession -UserId 'user@contoso.com'
```

This invalidates refresh tokens. Access tokens already issued can stay valid for up to an hour, unless the app supports Continuous Access Evaluation. That's another reason to block sign-in first.

### 3. Reset the password

Set a strong, unique password and share it with the user through a separate channel. For synchronised accounts, Microsoft recommends resetting the on-premises password **twice**. App passwords aren't removed by a password reset, so delete any that exist.

### 4. Check MFA methods

Open the user's **Authentication methods** in Entra. Remove any phone number, authenticator app or other method the user doesn't recognise. Attackers often register their own method so they can get back in.

### 5. Check mail forwarding and inbox rules

Connect to Exchange Online PowerShell, then check forwarding on the mailbox:

```powershell
Get-Mailbox -Identity 'user@contoso.com' |
    Format-List ForwardingAddress, ForwardingSmtpAddress, DeliverToMailboxAndForward
```

And check every inbox rule, including hidden ones:

```powershell
Get-InboxRule -Mailbox 'user@contoso.com' -IncludeHidden |
    Format-List Name, Enabled, RedirectTo, ForwardTo, ForwardAsAttachmentTo, MoveToFolder, DeleteMessage
```

Record anything suspicious, then remove it. For example, `Remove-InboxRule -Mailbox 'user@contoso.com' -Identity '<rule name>'`.

### 6. Check admin roles and app consents

Review the user's **Assigned roles** and remove any they shouldn't have. In **Enterprise applications**, look for apps the user consented to recently that you don't recognise.

## Investigate

With the account contained, look at what happened:

- **Entra sign-in logs:** the IP addresses, locations and apps used, and when access started.
- **Audit log** (Microsoft Purview or Defender portal): mailbox actions, rule creation and file access during that period.
- **Message trace:** what was sent from the account. See [Trace an email with PowerShell](../exchange/message-trace-powershell.md).
- **Other accounts:** if the attacker sent phishing internally, check whether anyone else entered their password.

## Restore access

Once you're confident the attacker is out, re-enable the account and have the user sign in and register MFA again with you. If the account was blocked from sending because it sent spam, release it from **Restricted entities** in the Microsoft Defender portal.

:::caution Reporting
A compromise that exposes personal information may be a notifiable data breach. In Australia, check your obligations under the Notifiable Data Breaches scheme on the [OAIC website](https://www.oaic.gov.au/privacy/notifiable-data-breaches/about-the-notifiable-data-breaches-scheme), and consider reporting the incident to [ReportCyber](https://www.cyber.gov.au/report-and-recover/report).
:::

[Microsoft reference: Responding to a compromised email account](https://learn.microsoft.com/en-us/defender-office-365/responding-to-a-compromised-email-account) · [Revoke user access in Entra ID](https://learn.microsoft.com/en-us/entra/identity/users/users-revoke-access)
