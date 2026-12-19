---
id: message-trace-powershell
title: Trace an email in Exchange Online with PowerShell
sidebar_label: Message trace with PowerShell
description: Use Get-MessageTraceV2 and Get-MessageTraceDetailV2 to follow an email through Exchange Online, using the Message-ID from its headers.
tags: [exchange-online, email, message-trace, powershell]
---

# Trace an email in Exchange Online with PowerShell

The message trace page in the Exchange admin centre is great for a quick look. PowerShell helps when you want to filter by a precise Message-ID, export results, or check several recipients at once. This guide pairs nicely with the [Email Header Analyzer](/tools/email-header-analyzer): the headers tell you what a message *claims* happened, and the trace shows what Exchange Online recorded for your organisation.

## When to use this

- A user received a message and you want to know how Exchange handled it.
- A message didn't arrive and the [admin centre trace](./troubleshoot-email-delivery.md) needs more filtering than the page allows.
- You have a Message-ID from a header and want an exact match rather than a sender and time search.

## Before you start

- You need the **ExchangeOnlineManagement** PowerShell module and an account with message trace permissions. Microsoft lists the **Organization Management** role group, or the **Exchange Administrator** or **Global Administrator** roles. Choose the least privileged option that works for you.
- The V2 cmdlets search the last **90 days**, but each query can cover at most **10 days**. With no dates, they return the last 48 hours.
- Results are capped at 1,000 by default and 5,000 at most. Microsoft also throttles to 100 queries in a five-minute window, so avoid tight loops.
- These commands only read trace data. They don't change mail flow or mailbox settings.

If an older script still uses `Get-MessageTrace` or `Get-MessageTraceDetail`, move it to the V2 cmdlets shown here. Note that `-ResultSize` replaces the old `-PageSize` parameter.

## Resolution

### 1. Connect to Exchange Online

```powershell
Install-Module -Name ExchangeOnlineManagement -Scope CurrentUser   # first time only
Connect-ExchangeOnline -UserPrincipalName admin@contoso.com
```

Replace the address with your admin account. You'll be prompted to sign in, including MFA if your tenant requires it.

### 2. Get the Message-ID (optional but precise)

Ask the recipient for the message headers, then paste them into the [Email Header Analyzer](/tools/email-header-analyzer). Copy the **Message-ID** value, including the angle brackets. The analyzer runs in your browser and doesn't upload the headers.

If you don't have headers, skip to the sender and recipient search in step 3.

### 3. Find the message

Search by Message-ID:

```powershell
Get-MessageTraceV2 -MessageId '<example-1234@mail.contoso.com>' |
    Format-Table Received, SenderAddress, RecipientAddress, Subject, Status, MessageTraceId
```

Or search by sender, recipient and a time window of up to 10 days:

```powershell
Get-MessageTraceV2 -SenderAddress 'sender@fabrikam.com' `
    -RecipientAddress 'user@contoso.com' `
    -StartDate '2026-12-15 00:00' -EndDate '2026-12-18 00:00' |
    Format-Table Received, Subject, Status, MessageTraceId
```

`Received` is shown in **UTC**. Convert it before you compare times with the user. For example, Sydney is UTC+10, or UTC+11 during daylight saving.

Useful filters include `-Status` (for example `Delivered`, `Failed`, `FilteredAsSpam`, `Quarantined` or `Pending`) and `-Subject` with `-SubjectFilterType StartsWith`.

### 4. Read the event detail

Take the `MessageTraceId` and recipient from the previous result:

```powershell
Get-MessageTraceDetailV2 -MessageTraceId 'ae5c1219-4c90-41bf-fef5-08d837917e7c' `
    -RecipientAddress 'user@contoso.com' |
    Format-List Date, Event, Detail
```

Common events are **RECEIVE**, **SEND**, **DELIVER**, **FAIL**, **DEFER**, **EXPAND** (a distribution group was expanded) and **TRANSFER**. The `Detail` text usually names the rule, filter or error involved. Without `-StartDate` and `-EndDate` this command looks back only 48 hours, so add a date range for older messages.

### 5. Export for a ticket (optional)

```powershell
Get-MessageTraceV2 -RecipientAddress 'user@contoso.com' -StartDate '2026-12-15' -EndDate '2026-12-18' |
    Select-Object Received, SenderAddress, RecipientAddress, Subject, Status, MessageTraceId |
    Export-Csv -Path "$env:USERPROFILE\Desktop\message-trace.csv" -NoTypeInformation
```

Trace results contain email addresses and subjects, so store and share the file with the same care as the mail itself.

## Reading the results

| Status | What to check next |
| --- | --- |
| Delivered | Junk Email, inbox rules, forwarding and mailbox search. |
| FilteredAsSpam or Quarantined | Quarantine and the anti-spam policy named in the detail. |
| Failed | The error in the detail or bounce, such as an invalid recipient or a policy rejection. |
| Pending | Deferral reason in the detail and Exchange service health. Exchange may still be retrying. |
| No results | Addresses, Message-ID formatting, the date window and UTC offset. |

A trace shows Exchange Online's view of your tenant. It can't show what happened on the sender's server before the message reached Microsoft, and a pass result in the headers isn't proof that a message is safe.

## Verify

After you fix the cause, send a fresh test message in the same direction and trace it again. Confirm the status is **Delivered** and that the detail shows the expected route.

When you finish, close the session:

```powershell
Disconnect-ExchangeOnline -Confirm:$false
```

## Older messages

For data older than 10 days, use an **Enhanced summary report** or **Extended report** from the admin centre, or `Start-HistoricalSearch` in PowerShell. These reports are prepared from archived data and can take several hours.

[Microsoft reference: Get-MessageTraceV2](https://learn.microsoft.com/en-us/powershell/module/exchangepowershell/get-messagetracev2) · [Get-MessageTraceDetailV2](https://learn.microsoft.com/en-us/powershell/module/exchangepowershell/get-messagetracedetailv2) · [Message trace in the EAC](https://learn.microsoft.com/en-us/exchange/monitoring/trace-an-email-message/new-message-trace)
