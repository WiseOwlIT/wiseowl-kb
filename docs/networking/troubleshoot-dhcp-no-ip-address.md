---
id: troubleshoot-dhcp-no-ip-address
title: Fix a device that isn't getting an IP address from DHCP
sidebar_label: Device not getting an IP address
description: Work out whether a DHCP problem is on the client, the network path or a Windows DHCP server, then check scope usage and leases with PowerShell.
tags: [dhcp, networking, windows-server, powershell, troubleshooting]
---

# Fix a device that isn't getting an IP address from DHCP

A device with a `169.254.x.x` address, or no address at all, couldn't get a lease from DHCP. The fix depends on where the request stopped, so check the client first, then the path, then the server.

## Symptoms

- `ipconfig` shows an IPv4 address starting with `169.254`. Windows assigns this itself (APIPA) when no DHCP server answers.
- New devices can't join the network, but existing ones are fine.
- Devices on one VLAN or site fail, while others work.

## Before you start

The client checks need a Windows command prompt or PowerShell. The server checks assume a **Windows Server DHCP server** and use the `DhcpServer` PowerShell module, which is on the DHCP server and available elsewhere through RSAT. Reading scope and lease data needs DHCP Users or DHCP Administrators membership on the server. The checks in steps 3 to 5 only read data.

If your DHCP comes from a firewall, router or another platform, the client steps still apply. Use that device's lease view in place of the PowerShell steps.

## Resolution

### 1. Check the client

```powershell
ipconfig /all
```

Find the active adapter and check:

- **DHCP Enabled:** should be `Yes`. If it's `No`, the adapter has a static address.
- **IPv4 Address:** a `169.254.x.x` address means no DHCP server replied.
- **DHCP Server** and **Lease Obtained:** show which server gave the current lease, if any.

Then ask for a new lease:

```powershell
ipconfig /release
ipconfig /renew
```

`/release` drops the current address, so the device briefly loses connectivity. Don't run it over a remote session to that device, or you may lose your connection.

### 2. Check the path

DHCP discovery is a broadcast, which doesn't cross routers by itself. If the client is on a different subnet or VLAN from the server, the router or layer 3 switch needs a **DHCP relay** (often called an IP helper) pointing at the DHCP server.

Useful questions:

- Do other devices on the same switch port or VLAN get addresses? If not, look at the VLAN, relay and firewall rules for UDP ports 67 and 68.
- Is it only wireless, or only one access point? Check the SSID's VLAN mapping.
- Did anything change recently, such as a new switch, a VLAN move or a firewall rule?

### 3. Check the DHCP server service and scope

On the DHCP server, in an elevated PowerShell session:

```powershell
Get-Service -Name DHCPServer
Get-DhcpServerv4Scope | Format-Table ScopeId, Name, State, StartRange, EndRange, LeaseDuration
```

The service should be **Running** and the scope **Active**. An inactive scope won't hand out addresses.

In an Active Directory domain, the server also needs to be authorised:

```powershell
Get-DhcpServerInDC
```

If the server isn't listed, the DHCP service won't lease addresses. Authorising it is a change, so confirm it's the intended server first.

### 4. Check whether the scope is full

```powershell
Get-DhcpServerv4ScopeStatistics |
    Format-Table ScopeId, Free, InUse, Reserved, PercentageInUse
```

A scope at or near 100% in use can't lease to new devices. To list scopes above 80%:

```powershell
Get-DhcpServerv4ScopeStatistics | Where-Object { $_.PercentageInUse -gt 80 }
```

Before you shorten lease times or extend the range, find out why it filled. A burst of guest devices, a lease time that's too long for a busy network, or an unexpected device creating many leases each need a different fix.

### 5. Look for the client's lease and bad leases

Find a device's lease by its MAC address. Use the scope ID from step 3 and the **Physical Address** from `ipconfig /all`:

```powershell
Get-DhcpServerv4Lease -ScopeId 192.168.10.0 -ClientId '00-24-D7-C5-25-B0'
```

Check for declined (bad) addresses, which often point to an address conflict with a statically configured device:

```powershell
Get-DhcpServerv4Lease -ScopeId 192.168.10.0 -BadLeases
```

The server's own events are in Event Viewer under **Applications and Services Logs → Microsoft → Windows → DHCP-Server**.

## Verify

On the client, run `ipconfig /renew` again, then `ipconfig /all`. Confirm it has an address from the expected scope, the correct default gateway and DNS servers, and that **DHCP Server** shows your server. Test name resolution and a connection with [Check DNS and TCP connectivity](./check-dns-and-tcp-connectivity.md).

[Microsoft reference: ipconfig](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig) · [Get-DhcpServerv4ScopeStatistics](https://learn.microsoft.com/en-us/powershell/module/dhcpserver/get-dhcpserverv4scopestatistics) · [Get-DhcpServerv4Lease](https://learn.microsoft.com/en-us/powershell/module/dhcpserver/get-dhcpserverv4lease) · [Get-DhcpServerInDC](https://learn.microsoft.com/en-us/powershell/module/dhcpserver/get-dhcpserverindc)
