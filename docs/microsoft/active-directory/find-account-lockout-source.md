---
id: find-account-lockout-source
title: Find what keeps locking out an Active Directory account
sidebar_label: Find account lockout source
description: Use event 4740 on the PDC emulator to find the computer locking out an Active Directory account, then unlock it and fix the stale password.
tags: [active-directory, lockout, powershell, security, windows-server]
---

# Find what keeps locking out an Active Directory account

Unlocking an account takes seconds. If it locks again ten minutes later, though, something is still trying an old password: a phone, a mapped drive, a scheduled task or a service. Event ID **4740** tells you which computer reported the lockout, so you can fix the real cause.

## Symptoms

- A user is locked out repeatedly, often soon after changing their password.
- A service account keeps locking, and the service using it fails.
- The account unlocks automatically after your lockout duration, then locks again.

## Before you start

- You need the **Active Directory** PowerShell module (installed with RSAT or on a domain controller).
- Reading the Security log on a domain controller needs **Domain Admins** or a delegated equivalent such as **Event Log Readers** on that DC.
- Event 4740 is only logged if **Audit User Account Management** is enabled for success on your domain controllers. Most domains audit this already, but check your audit policy if nothing appears.
- These lookups don't change anything. Unlocking in step 3 is a change, so confirm the user's identity first.

## Resolution

### 1. Confirm the account is locked

```powershell
Get-ADUser -Identity 'jsmith' -Properties LockedOut, BadLogonCount, LastBadPasswordAttempt, PasswordLastSet |
    Format-List Name, LockedOut, BadLogonCount, LastBadPasswordAttempt, PasswordLastSet
```

To list every locked account in the domain:

```powershell
Search-ADAccount -LockedOut | Format-Table Name, SamAccountName, LastLogonDate
```

### 2. Find the lockout source on the PDC emulator

Lockouts are passed to the domain controller holding the **PDC emulator** role, so that's the best place to look:

```powershell
$pdc = (Get-ADDomain).PDCEmulator
Get-WinEvent -ComputerName $pdc -FilterHashtable @{
    LogName   = 'Security'
    Id        = 4740
    StartTime = (Get-Date).AddHours(-24)
} | Where-Object { $_.Properties[0].Value -eq 'jsmith' } |
    Select-Object TimeCreated,
        @{Name='User'; Expression={$_.Properties[0].Value}},
        @{Name='CallerComputer'; Expression={$_.Properties[1].Value}}
```

`CallerComputer` is the computer that sent the failed attempts. On a busy domain the Security log rolls over quickly, so run this soon after a lockout.

If the caller is blank or is a server such as Exchange, a VPN or Wi-Fi authentication server (NPS), the real device is one step further back. Check that server's own logs for the user's failed attempts and the client address.

### 3. Fix the cause, then unlock

On the caller computer, look for anything using the user's old password:

- **Windows Credential Manager** saved passwords.
- **Mapped drives** or persistent connections created with saved credentials.
- **Scheduled tasks** and **services** set to run as the account.
- A **phone or tablet** with company email still using the old password.
- A **disconnected RDP session** left signed in on a server.

Update or remove the stale credential, then unlock:

```powershell
Unlock-ADAccount -Identity 'jsmith'
```

## Verify

Check the account a while later:

```powershell
Get-ADUser -Identity 'jsmith' -Properties LockedOut, BadLogonCount | Format-List LockedOut, BadLogonCount
```

`LockedOut` should stay `False` and no new 4740 events should appear for the user.

:::caution Lots of lockouts across many accounts
If many accounts lock at once, or the caller is an internet-facing server, you may be seeing a password-spraying attempt rather than stale credentials. Treat it as a security issue and review what's exposed to the internet.
:::

[Microsoft reference: Event 4740](https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4740) · [Unlock-ADAccount](https://learn.microsoft.com/en-us/powershell/module/activedirectory/unlock-adaccount) · [Search-ADAccount](https://learn.microsoft.com/en-us/powershell/module/activedirectory/search-adaccount)
