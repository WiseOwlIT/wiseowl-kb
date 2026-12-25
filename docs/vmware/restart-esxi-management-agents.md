---
id: restart-esxi-management-agents
title: Restart the ESXi management agents
sidebar_label: Restart ESXi management agents
description: Restart hostd and vpxa on an ESXi host when it shows as not responding in vCenter, and know when not to restart every service.
tags: [vmware, esxi, vcenter, troubleshooting]
---

# Restart the ESXi management agents

An ESXi host shows **Not Responding** in vCenter, but its VMs are still running happily. The management agents have usually stalled, and restarting them is often enough to bring the host back. Start with the two agents that matter and leave the "restart everything" option for when you've checked it's safe.

## Symptoms

- An ESXi host shows **Not Responding** or **Disconnected** in vCenter, while its virtual machines keep running.
- The ESXi Host Client is slow or won't load.
- Tasks against the host hang or time out.

## Before you start

- This follows Broadcom's guidance for **ESXi 7.x, 8.x and 9.x**.
- You need the host's `root` account (or an equivalent administrator) and either SSH, the ESXi Shell, or the Host Client.
- Restarting `hostd` and `vpxa` doesn't power off running VMs. It does interrupt management: tasks running against the host can fail, and the host briefly disappears from vCenter.
- If the host is part of a VMware Cloud Foundation environment, check the SDDC Manager inventory afterwards.

## Resolution

### 1. Try the Host Client first

If the Host Client loads, sign in at `https://<host>/ui`, go to **Host → Manage → Services**, select **vpxa** and choose **Restart**. If the host is still unresponsive, restart **hostd** the same way. Your Host Client session drops while hostd restarts, so sign in again after a minute.

### 2. Or restart them from the shell

If the Host Client doesn't load, enable SSH or the ESXi Shell from the DCUI (**F2 → Troubleshooting Mode Options**). See [Enable SSH on an ESXi host](./enable-ssh-esxi.md). Then:

```bash
/etc/init.d/hostd restart
/etc/init.d/vpxa restart
```

- `hostd` is the host's management service. The Host Client and vCenter both talk to it.
- `vpxa` is the agent that relays vCenter's requests to `hostd`.

Wait one to two minutes, then check the host in the vSphere Client.

### 3. If the agents won't start

Look at the end of the hostd log for errors such as running out of memory or a full disk:

```bash
tail -n 50 /var/log/hostd.log
```

A full partition or memory pressure needs fixing first. See [Check ESXi datastore capacity and free space](./check-esxi-datastore-space.md) if storage is involved.

### 4. Before restarting all services

You may see `services.sh restart`, or **Restart Management Agents** in the DCUI, recommended elsewhere. These restart **every** management service, including networking components. Broadcom advises **against** using them on hosts that use any of the following, because they can disrupt VM and storage traffic:

```bash
esxcli vsan cluster get                                        # vSAN
esxcli network vswitch dvs vmware lacp status get              # LACP
esxcli software vib list | grep -E 'nsx|vsipfwlib'             # NSX
```

If any of these show the feature in use, stick to restarting individual services, and contact Broadcom support if that isn't enough. Hosts using shared graphics (vGPU) in a VDI environment also need individual service restarts only.

## Verify

The host shows **Connected** in vCenter. If it stays disconnected, right-click the host and choose **Connection → Connect**.

When you're finished, disable SSH or the ESXi Shell again.

[Broadcom reference: Restarting management agents in ESXi](https://knowledge.broadcom.com/external/article/320280) · [Restarting management services on hosts prepared for NSX](https://knowledge.broadcom.com/external/article/310647/restarting-management-services-on-esxi-p.html)
