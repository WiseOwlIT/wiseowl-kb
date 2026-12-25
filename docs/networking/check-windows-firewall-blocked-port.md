---
id: check-windows-firewall-blocked-port
title: Check Windows Firewall for a blocked port
sidebar_label: Windows Firewall blocked port
description: Check Windows Defender Firewall profiles and rules with PowerShell, enable logging to see dropped packets, and allow a port safely.
tags: [networking, windows, firewall, powershell, troubleshooting]
---

# Check Windows Firewall for a blocked port

The service is running and listening, but other computers still can't reach it. Windows Defender Firewall is the next suspect. Before adding an allow rule, check which network profile is active and what's already there. The answer is often a profile mismatch rather than a missing rule.

## Symptoms

- A service works locally but not from other computers.
- `Test-NetConnection -Port` from another computer returns `TcpTestSucceeded : False`.
- It stopped working after the network was identified differently, for example as **Public** instead of **Domain**.

## Before you start

- Confirm the service is listening first. See [Find which process is using a port](./find-process-using-port.md).
- Use an elevated PowerShell session. Reading rules changes nothing. Adding rules or enabling logging are changes.
- Firewall settings may be managed by Group Policy or Intune. If so, a local change may be overwritten or ignored, so make the change where the policy lives.

## Resolution

### 1. Check the active profile

```powershell
Get-NetConnectionProfile | Format-Table InterfaceAlias, Name, NetworkCategory
Get-NetFirewallProfile | Format-Table Name, Enabled, DefaultInboundAction, LogBlocked
```

`NetworkCategory` is **DomainAuthenticated**, **Private** or **Public**. A rule that only applies to the **Domain** profile won't help if the server thinks it's on a **Public** network. On a domain member, that usually means it couldn't contact a domain controller when the network connected.

### 2. Find rules for the port

```powershell
Get-NetFirewallPortFilter -Protocol TCP |
    Where-Object { $_.LocalPort -eq '8080' } |
    Get-NetFirewallRule |
    Format-Table DisplayName, Enabled, Direction, Action, Profile
```

Check for an **Enabled** inbound rule with **Allow** that covers the active profile. A matching **Block** rule wins over an allow rule, so look for those too.

### 3. Turn on logging to see drops (optional)

```powershell
Set-NetFirewallProfile -Profile Domain,Private,Public -LogBlocked True
```

Reproduce the problem, then look at the log, which is at `%SystemRoot%\System32\LogFiles\Firewall\pfirewall.log` by default:

```powershell
Get-Content "$env:SystemRoot\System32\LogFiles\Firewall\pfirewall.log" -Tail 50 | Select-String '8080'
```

A `DROP` line for your port confirms the firewall is blocking it. Turn logging back off afterwards if you don't normally keep it on:

```powershell
Set-NetFirewallProfile -Profile Domain,Private,Public -LogBlocked False
```

### 4. Add a narrow allow rule

Allow only what's needed, for the right profile and, ideally, only from the addresses that need it:

```powershell
New-NetFirewallRule -DisplayName 'App API (TCP 8080)' `
    -Direction Inbound -Protocol TCP -LocalPort 8080 `
    -Profile Domain -RemoteAddress 10.0.10.0/24 -Action Allow
```

Avoid turning the firewall off to test. It hides the real cause and is easy to forget to turn back on.

## Verify

From another computer:

```powershell
Test-NetConnection -ComputerName server01 -Port 8080
```

`TcpTestSucceeded : True` means the port is reachable. If it still fails, check the network firewalls between the two computers, and use [Trace where a network connection slows down or stops](./trace-network-path.md).

[Microsoft reference: Windows Firewall with PowerShell](https://learn.microsoft.com/en-us/windows/security/operating-system-security/network-security/windows-firewall/configure-with-command-line) · [New-NetFirewallRule](https://learn.microsoft.com/en-us/powershell/module/netsecurity/new-netfirewallrule) · [Get-NetFirewallProfile](https://learn.microsoft.com/en-us/powershell/module/netsecurity/get-netfirewallprofile)
