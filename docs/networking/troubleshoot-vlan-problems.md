---
id: troubleshoot-vlan-problems
title: Troubleshoot VLAN problems with access ports, trunks and native VLANs
sidebar_label: Troubleshoot VLAN problems
description: Understand access ports, trunk ports, tagging and native VLANs, then work through the common VLAN mismatches that leave devices and VMs without a network.
tags: [networking, vlan, switching, troubleshooting]
---

# Troubleshoot VLAN problems with access ports, trunks and native VLANs

VLANs split one physical network into separate segments. When they're set up right, nobody notices. When one setting is out of step, a device gets no address or lands on the wrong network, and the cable, NIC and server all look perfectly healthy. This guide covers the few concepts you need, then the usual mistakes.

## The concepts in two minutes

- **VLAN ID:** a number from 1 to 4094 identifying a network segment, such as VLAN 10 for staff and VLAN 20 for guests.
- **Tagging (802.1Q):** a small tag added to each Ethernet frame saying which VLAN it belongs to.
- **Access port:** a switch port for a single VLAN. Frames are untagged between the switch and the device, so the device doesn't need to know about VLANs. Most PCs and printers connect to access ports.
- **Trunk port:** a port that carries several VLANs, each frame tagged with its VLAN ID. Used between switches, and to hypervisors or firewalls that serve several networks.
- **Native VLAN:** on a trunk, the one VLAN whose frames travel **untagged**. Both ends must agree on it.
- **Allowed VLANs:** the list of VLANs a trunk will carry. A VLAN not on the list is silently dropped.

## Symptoms of a VLAN problem

- A device gets no DHCP address, or an address from the wrong subnet.
- One VM on a host works and another doesn't, though they share the same uplinks.
- Everything broke after a switch replacement, firmware update or port change.

## Before you start

You'll need read access to the switch configuration, or someone on the network team who has it. The checks below only read configuration. Changing a VLAN on a switch port is quick but disruptive: get it wrong and you can cut off the device, or worse, your own management access.

## Resolution

### 1. Identify what should happen

Write down, for the affected device:

- Which VLAN it should be on, and that VLAN's subnet and gateway.
- Which switch and port it connects to (LLDP or CDP information, the switch's MAC address table, or a cable trace will tell you).
- Whether the device tags traffic itself (hypervisors, firewalls, some phones and access points) or expects untagged traffic (most PCs and printers).

### 2. Check the common mismatches

| What you see | Likely cause |
| --- | --- |
| PC on an access port gets an address from the wrong subnet | The port's access VLAN is wrong. |
| PC gets no address at all | The VLAN has no DHCP relay (IP helper) on its gateway, or the VLAN doesn't exist on that switch. |
| Hypervisor VM with a VLAN ID set gets nothing | The host's switch port isn't a trunk, or the VLAN isn't in its allowed list. |
| VM gets nothing when its port group or adapter uses the native VLAN's ID | The switch sends native VLAN traffic untagged, but the VM expects tagged frames. Use VLAN `0` or untagged for the native VLAN instead. |
| Works through one uplink but not the other | The second switch port has a different trunk configuration. Both team members must match. |
| Intermittent issues across switches | The native VLAN differs on each end of an inter-switch trunk. |

### 3. Compare both ends

Look at the device end and the switch end together:

- **Windows:** most NICs connect untagged. Some NIC drivers allow a VLAN ID in the adapter's **Advanced** properties. Check it's blank unless the port is a trunk.
- **Hyper-V:** see [Fix a Hyper-V VM with no network connection](../microsoft/hyper-v/hyper-v-vm-no-network.md).
- **VMware ESXi:** see [Check ESXi host networking](../vmware/check-esxi-host-networking.md).
- **Switch:** check the port mode (access or trunk), the access VLAN or the native VLAN, and the allowed VLAN list. The exact command depends on the vendor, so check its documentation.

### 4. Make one change at a time

Fix the mismatch you found, test, and record what you changed. Several simultaneous changes make it hard to know which one helped, or which one to roll back.

## Verify

The device gets an address from the right subnet, can ping its default gateway, and can reach what it needs. Follow up with [Check DNS and TCP connectivity](./check-dns-and-tcp-connectivity.md) if names or services still fail.

:::tip Keep a VLAN register
A simple table of VLAN IDs, names, subnets, gateways and DHCP scopes saves a lot of guesswork the next time something moves.
:::

[Broadcom reference: VLAN access and external switch tagging](https://knowledge.broadcom.com/external/article?articleNumber=308086) · [Microsoft reference: Set-VMNetworkAdapterVlan](https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmnetworkadaptervlan)
