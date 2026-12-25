---
id: test-vmkernel-connectivity-vmkping
title: Test VMkernel connectivity and MTU with vmkping
sidebar_label: Test connectivity with vmkping
description: Use vmkping from a specific VMkernel interface to test vMotion, storage and management connectivity, and confirm jumbo frames work end to end.
tags: [vmware, esxi, networking, mtu, jumbo-frames]
---

# Test VMkernel connectivity and MTU with vmkping

An ordinary `ping` from the ESXi shell may leave through whichever interface the host chooses. `vmkping` lets you pick the VMkernel interface, so you're testing the same path that vMotion, iSCSI, NFS or vSAN actually uses. It's also the quickest way to prove whether jumbo frames work end to end.

## Symptoms

- vMotion fails or times out between two hosts.
- An iSCSI or NFS datastore is unavailable on one host.
- Jumbo frames (MTU 9000) were enabled, and storage or vMotion became unreliable.

## Before you start

- Use the ESXi Shell or SSH. See [Enable SSH on an ESXi host](./enable-ssh-esxi.md).
- Find your VMkernel interfaces and their MTU with `esxcli network ip interface list`. See [Check ESXi host networking](./check-esxi-host-networking.md).
- `vmkping` sends ICMP echo requests. It doesn't change any configuration.

## Resolution

### 1. Test basic reachability from the right interface

```bash
vmkping -I vmk1 192.168.50.12
```

Replace `vmk1` with the VMkernel interface for the traffic you're testing, and the address with the other host's interface or the storage target. If this fails, check IP addressing, VLAN IDs and the physical path before worrying about MTU.

### 2. Test a specific network stack (vMotion)

If the interface uses the dedicated vMotion TCP/IP stack, tell `vmkping` which stack to use:

```bash
vmkping -I vmk2 -S vmotion 192.168.60.12
```

### 3. Test the MTU end to end

Send a full-size packet with the **don't fragment** bit set (`-d`). The payload size is the MTU minus 28 bytes of IP and ICMP headers.

For a standard 1500 MTU:

```bash
vmkping -I vmk1 -d -s 1472 192.168.50.12
```

For jumbo frames (MTU 9000):

```bash
vmkping -I vmk1 -d -s 8972 192.168.50.12
```

| Result | What it tells you |
| --- | --- |
| Small ping works, 8972 works | Jumbo frames work across the whole path. |
| Small ping works, 8972 fails | Something in the path has a smaller MTU, such as a physical switch port, the vSwitch or the far end. |
| Both fail | A basic connectivity problem: IP, VLAN, cabling or routing. |

Every device in the path must support the larger MTU: both VMkernel interfaces, both vSwitches, every physical switch port and inter-switch link, and the storage array. A mismatch often lets small packets through while large transfers stall, which is confusing to troubleshoot.

## Verify

Repeat the test in both directions (from each host to the other) and from every host that uses the storage or vMotion network. When you change an MTU, confirm the full-size `vmkping` succeeds on every host before you put real traffic back on that network.

:::caution Changing MTU
Changing the MTU on a vSwitch or VMkernel interface can briefly interrupt the traffic using it. Broadcom has guidance on the risks. Plan the change, and make it consistently across the whole path.
:::

[Broadcom reference: Testing jumbo frame pings from ESXi](https://knowledge.broadcom.com/external/article/313061) · [Risks of changing the MTU on a virtual switch](https://knowledge.broadcom.com/external/article/419088)
