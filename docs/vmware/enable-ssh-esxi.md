---
id: enable-ssh-esxi
title: Enable SSH on an ESXi host
sidebar_label: Enable SSH on ESXi
description: Turn SSH on and off for an ESXi host using the Host Client, vSphere Client, DCUI or PowerCLI, and keep it off when you're not using it.
tags: [vmware, esxi, ssh, security]
---

# Enable SSH on an ESXi host

Many ESXi troubleshooting steps need a shell. SSH is off by default for good reason, so the habit to build is: turn it on, do the job, turn it off. Here are the ways to do that, depending on what you can reach.

## Before you start

- You need an administrator account on the host, or vCenter permissions to change host settings.
- Enabling SSH opens TCP 22 on the management interface. Only do it on a management network that ordinary users can't reach.
- While SSH is enabled, vSphere shows a warning on the host. That's expected and a useful reminder to turn it off.
- Hosts running in **lockdown mode** may block SSH or limit which accounts can use it. Follow your lockdown policy rather than disabling it to get in.

## Option 1: ESXi Host Client

1. Sign in to `https://<host>/ui`.
2. Go to **Host → Actions → Services**.
3. Select **Enable Secure Shell (SSH)**.

Use the same menu and choose **Disable Secure Shell (SSH)** when you're done.

## Option 2: vSphere Client (through vCenter)

1. Select the host, then **Configure → System → Services**.
2. Select **SSH** and choose **Start**.
3. Leave the startup policy on **Start and stop manually** so SSH doesn't come back after a reboot.

Choose **Stop** when you're finished.

## Option 3: Direct Console (DCUI)

Use this when the management network is down and you're on the server console or its remote management card (such as iDRAC or iLO).

1. Press **F2** and sign in.
2. Open **Troubleshooting Mode Options**.
3. Select **Enable SSH** and press **Enter**. The same option reads **Disable SSH** when it's on.

## Option 4: PowerCLI (several hosts)

```powershell
Connect-VIServer -Server vcenter.contoso.local
Get-VMHost 'esx01.contoso.local' | Get-VMHostService |
    Where-Object { $_.Key -eq 'TSM-SSH' } | Start-VMHostService
```

Replace `Start-VMHostService` with `Stop-VMHostService -Confirm:$false` to turn it off. To check every host at once:

```powershell
Get-VMHost | Get-VMHostService | Where-Object { $_.Key -eq 'TSM-SSH' } |
    Select-Object VMHost, Running, Policy
```

## Verify

From your admin computer:

```powershell
Test-NetConnection esx01.contoso.local -Port 22
```

`TcpTestSucceeded : True` means SSH is reachable. Run the same test after disabling it and expect `False`.

:::warning Don't leave it on
An SSH service left running is an easy way in for an attacker who gets onto your management network. Check for it regularly with the PowerCLI query above.
:::

[Broadcom reference: Using ESXi Shell in ESXi](https://knowledge.broadcom.com/external/article/311213) · [PowerCLI Get-VMHostService](https://developer.broadcom.com/powercli/latest/vmware.vimautomation.core/commands/get-vmhostservice)
