---
id: hyper-v-vm-no-network
title: Fix a Hyper-V VM with no network connection
sidebar_label: Hyper-V VM has no network
description: Check the Hyper-V virtual switch, the VM's network adapter and its VLAN setting with PowerShell when a virtual machine can't reach the network.
tags: [hyper-v, networking, vlan, powershell, windows-server]
---

# Fix a Hyper-V VM with no network connection

A new VM gets no IP address, or a VM moved to another host can't reach anything. Before you dig into Windows inside the guest, check the Hyper-V side: the virtual switch, the VM's adapter and the VLAN. Most problems sit in one of those three places.

## Symptoms

- The VM shows an unidentified network or a `169.254.x.x` address.
- The VM works on one host but not another.
- Other VMs on the same host are fine.

## Before you start

Run PowerShell as administrator on the Hyper-V host. You need to be in the local **Administrators** or **Hyper-V Administrators** group. Steps 1 to 3 only read settings. Step 4 changes a VM's network settings, which briefly interrupts its traffic.

## Resolution

### 1. Check the virtual switches on the host

```powershell
Get-VMSwitch | Format-Table Name, SwitchType, NetAdapterInterfaceDescription, AllowManagementOS
```

- **External** switches connect to a physical NIC and the real network. Check `NetAdapterInterfaceDescription` names the NIC you expect.
- **Internal** switches only reach the host. **Private** switches only reach other VMs on the host.

A VM on an Internal or Private switch won't reach your network. On a cluster or after a migration, check the switch **name** matches exactly on every host, because a VM looks for its switch by name.

Check the physical NIC behind the external switch is up:

```powershell
Get-NetAdapter | Format-Table Name, InterfaceDescription, Status, LinkSpeed
```

### 2. Check the VM's network adapter

```powershell
Get-VMNetworkAdapter -VMName 'APP01' |
    Format-Table VMName, Name, SwitchName, Connected, MacAddress, Status
```

`SwitchName` should be the external switch you expect and `Connected` should be `True`. If `SwitchName` is blank, the adapter isn't connected to any switch.

### 3. Check the VLAN setting

```powershell
Get-VMNetworkAdapterVlan -VMName 'APP01'
```

- `Untagged` means the VM uses the physical port's native or access VLAN.
- `Access` with a `VlanId` means Hyper-V tags the VM's traffic with that VLAN.

If you set a VLAN ID here, the physical switch port connected to the host must be a **trunk** that allows that VLAN. A mismatch between the VM's VLAN and what the switch carries is one of the most common causes of "no network". See [Troubleshoot VLAN problems](../../networking/troubleshoot-vlan-problems.md) for the switch side.

### 4. Correct the setting

Connect the adapter to the right switch:

```powershell
Connect-VMNetworkAdapter -VMName 'APP01' -SwitchName 'External-LAN'
```

Set the VLAN (replace `20` with your VLAN ID):

```powershell
Set-VMNetworkAdapterVlan -VMName 'APP01' -Access -VlanId 20
```

Or remove tagging so the VM uses the port's native VLAN:

```powershell
Set-VMNetworkAdapterVlan -VMName 'APP01' -Untagged
```

Confirm the right VLAN with your network team before changing it. A wrong VLAN puts the VM on a different network segment.

## Verify

Inside the VM, run `ipconfig /all` (Windows) or `ip addr` (Linux). Check it has an address from the expected subnet and can reach its default gateway. If it still has no address, follow [Fix a device that isn't getting an IP address from DHCP](../../networking/troubleshoot-dhcp-no-ip-address.md).

[Microsoft reference: Get-VMSwitch](https://learn.microsoft.com/en-us/powershell/module/hyper-v/get-vmswitch) · [Get-VMNetworkAdapter](https://learn.microsoft.com/en-us/powershell/module/hyper-v/get-vmnetworkadapter) · [Set-VMNetworkAdapterVlan](https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmnetworkadaptervlan) · [Plan for Hyper-V networking](https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/plan/plan-hyper-v-networking-in-windows-server)
