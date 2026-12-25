---
id: check-esxi-host-networking
title: Check ESXi host networking from the command line
sidebar_label: Check ESXi networking
description: Use esxcli to check physical NIC link state, standard vSwitches, port group VLAN IDs and VMkernel interfaces when an ESXi host or VM loses network access.
tags: [vmware, esxi, networking, vlan, esxcli]
---

# Check ESXi host networking from the command line

When a VM or the host's management network stops talking, the vSphere Client may not be available to show you why. The ESXi shell can. These read-only `esxcli` commands walk from the physical NIC up to the port group, so you can see where the chain breaks.

## Symptoms

- VMs on one port group or one host lose network access.
- The host drops out of vCenter after a switch or cabling change.
- vMotion, iSCSI or NFS traffic fails on one host only.

## Before you start

- Use the ESXi Shell or SSH with an administrator account. See [Enable SSH on an ESXi host](./enable-ssh-esxi.md). If the management network is down, use the server's remote console (such as iDRAC or iLO) and the DCUI.
- These commands apply to ESXi 7.x and 8.x with **standard vSwitches**. Distributed switch settings are managed in vCenter, though `esxcli network vswitch dvs vmware list` shows the host's view.
- Everything below only reads configuration.

## Resolution

### 1. Check the physical NICs

```bash
esxcli network nic list
```

Look at **Link Status** (`Up` or `Down`), **Speed** and **Duplex** for each `vmnic`. A `Down` link points at the cable, the switch port or the NIC. A speed lower than expected, such as 1000 on a 10 GbE port, is worth raising with whoever manages the switch.

### 2. Check the vSwitches and their uplinks

```bash
esxcli network vswitch standard list
```

For each vSwitch, note its **Uplinks**, **MTU** and **Portgroups**. A vSwitch with no uplinks only connects VMs on the same host to each other. Check the active uplinks are the `vmnic`s you just saw as `Up`.

To see the teaming and failover order:

```bash
esxcli network vswitch standard policy failover get -v vSwitch0
```

### 3. Check port group VLAN IDs

```bash
esxcli network vswitch standard portgroup list
```

The **VLAN ID** column must match what the physical switch carries:

| VLAN ID | Meaning |
| --- | --- |
| `0` | No tagging by ESXi. Traffic uses the switch port's native or access VLAN. |
| `1`–`4094` | ESXi tags traffic with this VLAN. The physical port must be a **trunk** allowing it. |
| `4095` | ESXi passes all VLAN tags through to the VM (guest tagging). The VM's OS must handle the tags. |

A VLAN that isn't allowed on the trunk, or a port group tagged with the switch port's native VLAN, are both common causes of no connectivity. See [Troubleshoot VLAN problems](../networking/troubleshoot-vlan-problems.md).

### 4. Check the VMkernel interfaces

```bash
esxcli network ip interface list
esxcli network ip interface ipv4 get
```

The first shows each `vmk` interface, its port group, MTU and whether it's enabled. The second shows IP addresses and subnet masks. Check `vmk0` (usually management) has the address and port group you expect, and that vMotion or storage interfaces sit on the right subnets.

To check the default gateway:

```bash
esxcli network ip route ipv4 list
```

### 5. Test reachability

Once the configuration looks right, test the path with `vmkping` from the specific VMkernel interface. [Test VMkernel connectivity and MTU with vmkping](./test-vmkernel-connectivity-vmkping.md) shows how.

## Verify

After fixing a cable, switch port or VLAN, re-run `esxcli network nic list` and confirm the link is `Up`. Then test a VM on the affected port group, and confirm the host shows **Connected** in vCenter.

Disable SSH again when you're done if you enabled it for this check.

[Broadcom reference: Configuring VLAN on a standard port group](https://knowledge.broadcom.com/external/article/311057) · [Troubleshooting VM network connectivity with VLAN tagging on ESXi 8.0](https://knowledge.broadcom.com/external/article/451775/troubleshooting-vm-network-connectivity.html)
