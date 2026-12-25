---
id: cant-rdp-to-azure-vm
title: Fix Remote Desktop not connecting to an Azure VM
sidebar_label: Can't RDP to an Azure VM
description: Work through NSG rules, IP flow verify, the VM's own health and RDP settings when Remote Desktop to a Windows Azure virtual machine fails.
tags: [azure, virtual-machines, rdp, nsg, troubleshooting]
---

# Fix Remote Desktop not connecting to an Azure VM

The VM shows **Running** in the portal, but Remote Desktop times out or refuses to connect. The cause is usually one of three things: the network path (a network security group or firewall), the VM itself, or the Remote Desktop settings inside Windows. These steps check them in that order, starting with the ones that change nothing.

## Symptoms

- Remote Desktop Connection says it can't connect to the remote computer.
- The connection worked yesterday and stopped after a network, firewall or policy change.
- The VM is reachable from one location, such as a VPN, but not another.

## Before you start

- You need at least read access to the VM and its network resources to diagnose. Fixes such as resetting configuration need **Virtual Machine Contributor** or similar.
- Network Watcher must be enabled in the VM's subscription and region for the IP flow verify step. It usually is by default.
- Know the address you're connecting to (public or private IP) and the public IP you're connecting **from**. Searching "what is my IP" from that computer will tell you.

:::warning Don't open RDP to the whole internet
If you find RDP is blocked, resist adding an inbound rule that allows TCP 3389 from **Any**. Allow your specific IP, or better, use Azure Bastion, a VPN or just-in-time VM access.
:::

## Resolution

### 1. Check the VM's health

In the [Azure portal](https://portal.azure.com), open the VM. Under **Help**, select **Resource health**. A healthy VM shows **Available**. If Azure reports a platform problem, wait for it to clear before changing anything.

Then open **Help → Boot diagnostics** and look at the **Screenshot**. If Windows is stuck on updates, a blue screen or a boot error, that's your problem, not the network.

### 2. Test the network rules with IP flow verify

1. Search for **Network Watcher** in the portal and open it.
2. Under **Network diagnostic tools**, select **IP flow verify**.
3. Choose the VM and its network interface.
4. Set **Protocol** to **TCP**, **Direction** to **Inbound**, **Local port** to `3389`, **Remote IP address** to the public IP you connect from, and **Remote port** to any high port, such as `60000`.
5. Select **Verify IP flow**.

The result is **Access allowed** or **Access denied**, plus the name of the rule that decided it. A denial names the network security group (NSG) and rule, so you know exactly what to change. Remember that NSGs can be attached to the subnet *and* the network interface, and traffic must be allowed by both.

To see everything that applies, use **Effective security rules** under the same **Network diagnostic tools** menu.

### 3. Check what sits outside Azure's view

IP flow verify only knows about NSG and Virtual Network Manager rules. Also check:

- Your own office or home firewall, which may block outbound TCP 3389.
- An Azure Firewall or network virtual appliance in the path. Network Watcher's **Next hop** tool shows where traffic from the VM is routed.
- Whether you're using the right IP address. A VM's dynamic public IP can change after it's deallocated.

### 4. Reset the Remote Desktop configuration

If the network is clear and the VM is healthy, reset RDP inside Windows:

1. Open the VM and, under **Help**, select **Reset password**.
2. Set **Mode** to **Reset configuration only**.
3. Select **Update**.

This re-enables Remote Desktop and its Windows Firewall rule using the VM agent. It doesn't change any user's password. If the problem is a forgotten password, use the same page with **Mode** set to **Reset password**.

### 5. Restart or redeploy (last)

Select **Restart** on the VM's **Overview** page. If that doesn't help, **Help → Redeploy** moves the VM to a new Azure host. Redeploy causes downtime, loses data on the temporary disk, and can change a dynamic IP address. Treat it as a last resort and plan it.

## Verify

Connect with Remote Desktop from the same location that failed. Once you're in, review the NSG rule you changed and make sure it allows only the source addresses that need it.

[Microsoft reference: Troubleshoot RDP to an Azure VM](https://learn.microsoft.com/en-us/troubleshoot/azure/virtual-machines/rdp) · [IP flow verify](https://learn.microsoft.com/en-us/azure/network-watcher/ip-flow-verify-overview) · [Diagnose a VM network traffic filter problem](https://learn.microsoft.com/en-us/azure/network-watcher/diagnose-vm-network-traffic-filtering-problem)
