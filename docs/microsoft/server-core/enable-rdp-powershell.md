---
id: enable-rdp-powershell
slug: /microsoft/enable-rdp-powershell
title: Enable Remote Desktop on Windows with PowerShell
sidebar_label: Enable RDP with PowerShell
description: Turn on Remote Desktop, require Network Level Authentication, open the firewall rule and grant access on Windows Server or Server Core using PowerShell.
tags: [windows-server, rdp, powershell, server-core]
---

# Enable Remote Desktop on Windows with PowerShell

Server Core has no Settings app, and sometimes you only have a PowerShell remoting session. These commands turn on Remote Desktop the same way the GUI does, with Network Level Authentication and the built-in firewall rules.

## When to use this

- You need RDP on Server Core or a server you can only reach with PowerShell remoting.
- You're scripting a build and want RDP set consistently.

On Server Core you can also use **`sconfig`**, option **7**, which does the same thing through a menu.

## Before you start

- Run PowerShell **as administrator** on the server, or use `Enter-PSSession -ComputerName <server>` from an admin workstation.
- Check whether Group Policy already manages Remote Desktop. A GPO setting under **Computer Configuration → Administrative Templates → Windows Components → Remote Desktop Services** overrides these local changes.
- Turning RDP on opens a new way into the server. Make sure only the people and networks that need it can reach TCP 3389.

## Steps

### 1. Allow Remote Desktop connections

```powershell
Set-ItemProperty -Path 'HKLM:\System\CurrentControlSet\Control\Terminal Server' -Name 'fDenyTSConnections' -Value 0
```

`fDenyTSConnections` set to `0` allows connections. `1` denies them.

### 2. Require Network Level Authentication

```powershell
Set-ItemProperty -Path 'HKLM:\System\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -Name 'UserAuthentication' -Value 1
```

NLA makes users authenticate before a full session is created, which reduces the server's exposure. It's on by default in current Windows versions, but setting it explicitly does no harm.

### 3. Enable the firewall rules

```powershell
Enable-NetFirewallRule -DisplayGroup 'Remote Desktop'
```

The display group name is translated on non-English Windows. If the command finds nothing, list the rules by their fixed names with `Get-NetFirewallRule -Name 'RemoteDesktop*'` and enable them from there.

To restrict the rule to your admin network, for example:

```powershell
Get-NetFirewallRule -DisplayGroup 'Remote Desktop' |
    Set-NetFirewallRule -RemoteAddress 10.0.99.0/24
```

### 4. Allow the right people

Members of the local **Administrators** group can already connect. For anyone else, add them to **Remote Desktop Users**:

```powershell
Add-LocalGroupMember -Group 'Remote Desktop Users' -Member 'CONTOSO\jsmith'
```

On a domain controller there's no local group. Use the domain's built-in **Remote Desktop Users** group, and think carefully before letting non-admins sign in to a DC at all.

## Verify

Check the settings on the server:

```powershell
Get-ItemProperty 'HKLM:\System\CurrentControlSet\Control\Terminal Server' -Name fDenyTSConnections
Get-NetFirewallRule -DisplayGroup 'Remote Desktop' | Format-Table DisplayName, Enabled, Profile
```

Then, from another computer:

```powershell
Test-NetConnection server01 -Port 3389
```

If the port test fails, see [Check Windows Firewall for a blocked port](../../networking/check-windows-firewall-blocked-port.md).

:::warning
Never expose TCP 3389 directly to the internet. Use a VPN, Remote Desktop Gateway or another remote access service, and require MFA.
:::

[Microsoft reference: Enable Remote Desktop](https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/remotepc/remote-desktop-allow-access) · [Configure Server Core with SConfig](https://learn.microsoft.com/en-us/windows-server/administration/server-core/server-core-sconfig)
