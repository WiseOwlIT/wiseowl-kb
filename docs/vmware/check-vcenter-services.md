---
id: check-vcenter-services
title: Check and restart vCenter Server services
sidebar_label: Check vCenter services
description: Check vCenter Server appliance service health in the VAMI or with service-control, find the first service that fails, and restart services safely.
tags: [vmware, vcenter, vcsa, troubleshooting]
---

# Check and restart vCenter Server services

When the vSphere Client won't load, shows a `503` error, or parts of it stop working, a vCenter service has often stopped. Before you reboot the whole appliance, find out which service is unhappy. It's quicker, and it tells you something useful.

## Symptoms

- The vSphere Client shows `503 Service Unavailable` or doesn't load after sign-in.
- Some areas, such as inventory, tasks or plug-ins, show errors while others work.
- Alarms or the appliance management interface report a service health problem.

## Before you start

This guide covers the **vCenter Server appliance (VCSA) 7.x and 8.x**. You'll need:

- The appliance **root** password for the management interface or SSH.
- SSH enabled on the appliance if you use the command line. You can enable it under **Access** in the management interface.
- A recent **file-based backup** or snapshot plan before making changes, especially in production.

Checking status changes nothing. Stopping or restarting services makes the vSphere Client and vCenter-based tasks unavailable until they're back. ESXi hosts and running VMs carry on, but vCenter-driven features such as vMotion and DRS aren't available, and backup jobs that use vCenter may fail. Plan a quiet window, and tell the people who use vCenter.

## Resolution

### 1. Check health in the management interface (VAMI)

1. Browse to `https://<vcenter-fqdn>:5480` and sign in as `root`.
2. On **Summary**, check the **Health Status** items, such as overall health, CPU, memory and database.
3. Open **Services** and sort by **State**. Look for services that are **Stopped** and have a **Startup Type** of **Automatic**.

Services set to **Manual** or **Disabled** are often stopped by design. Broadcom lists several that are usually not needed, such as `vmcam`, `vmware-netdumper` and `vmware-rbd-watchdog`, plus `vmware-imagebuilder` and `vmware-vcha` unless you use Image Builder or vCenter HA.

### 2. Check status from the command line

SSH to the appliance as `root`. If you land in the appliance shell (the `Command>` prompt), type `shell` to get to Bash. Then run:

```bash
service-control --status --all
```

The output groups services under **Running** and **Stopped**. Compare any stopped services against the startup types in the VAMI before acting.

To see what a service depends on:

```bash
service-control --list-dependencies vpxd
```

### 3. Check for a full disk

A full partition is a common reason for services failing to start. Check free space before restarting anything:

```bash
df -h
```

Look for any filesystem at or close to 100% `Use%`. A full partition needs its own fix, such as clearing old logs or growing the disk, following Broadcom's guidance for that partition. Otherwise the service will just stop again.

### 4. Start a single service

If one service is stopped and its dependencies are running, start just that service:

```bash
service-control --start vsphere-ui
```

Replace `vsphere-ui` with the service name from the status output.

### 5. Restart all services (if needed)

If several services are stopped, or one won't start on its own, stop and start everything:

```bash
service-control --stop --all && service-control --start --all
```

Watch the output as services start. If a service fails, note the **first** one that does. Others may fail only because they depend on it. That first failure is where you investigate, usually in its logs under `/var/log/vmware/<service-name>/`.

The full restart can take several minutes. Wait until it finishes before you try the vSphere Client.

## Verify

Run `service-control --status --all` again and confirm the services you expect are under **Running**. Then sign in to the vSphere Client, open the inventory, and run a harmless task such as refreshing a host's storage view.

When you've finished, disable SSH again if you turned it on for this check.

:::note
If services keep stopping, collect a support bundle from the VAMI before you restart again. It preserves the logs that show why.
:::

[Broadcom reference: Stop, start or restart services on vCenter Server 7.x/8.x](https://knowledge.broadcom.com/external/article/340943) · [Check vCenter Server essential service status and dependencies](https://knowledge.broadcom.com/external/article/328009)
