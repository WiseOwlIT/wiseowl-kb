---
id: stop-azure-vm-billing
title: Stop paying for an Azure VM you've shut down
sidebar_label: Stopped vs deallocated VMs
description: Understand the difference between Stopped and Stopped (deallocated) in Azure, find VMs still billing for compute, and deallocate them safely.
tags: [azure, virtual-machines, cost, powershell]
---

# Stop paying for an Azure VM you've shut down

Shutting down Windows inside an Azure VM doesn't necessarily stop the compute charges. Azure keeps the hardware reserved for you until the VM is **deallocated**. It's an easy one to miss, and the bill is usually the first sign.

## How the states differ

| Portal status | What it means | Compute billed? |
| --- | --- | --- |
| **Running** | The VM is on. | Yes |
| **Stopped** | The operating system is off, but Azure still holds the hardware for this VM. You see this after shutting down from inside the guest OS. | **Yes** |
| **Stopped (deallocated)** | The VM has released its hardware. You see this after using **Stop** in the portal or a deallocate command. | No |

Even when deallocated, the VM's **managed disks** and some **networking resources** (such as a static public IP) continue to be billed. Deallocating cuts compute costs, not every cost.

## Before you start

- You need permission to stop VMs, such as **Virtual Machine Contributor**.
- Deallocating powers the VM off, so confirm nobody needs it running.
- A **dynamic** public IP address is released when the VM is deallocated, and the VM may get a different one when it starts again. If people or firewall rules rely on that address, make it static first.
- Data on the **temporary disk** (often `D:` on Windows) is lost when the VM is deallocated. Don't keep anything there you need.

## Resolution

### 1. Find VMs that are stopped but still allocated

In the [Azure portal](https://portal.azure.com), open **Virtual machines** and look at the **Status** column. Any VM showing just **Stopped** is still billing for compute.

With Azure PowerShell:

```powershell
Connect-AzAccount
Get-AzVM -Status |
    Select-Object Name, ResourceGroupName, PowerState |
    Sort-Object PowerState
```

Look for `VM stopped` (allocated, still billed) as opposed to `VM deallocated`.

Or with the Azure CLI:

```bash
az vm list -d --query "[].{name:name, rg:resourceGroup, state:powerState}" -o table
```

These commands only read status.

### 2. Deallocate the VM

In the portal, open the VM and select **Stop** on the **Overview** page. The portal's Stop deallocates the VM.

With PowerShell:

```powershell
Stop-AzVM -ResourceGroupName 'rg-example' -Name 'vm-example'
```

`Stop-AzVM` deallocates by default and asks you to confirm. Only add `-StayProvisioned` if you want it stopped but still allocated, which keeps billing.

With the Azure CLI, use `deallocate`, not `stop`:

```bash
az vm deallocate --resource-group rg-example --name vm-example
```

`az vm stop` powers the VM off but keeps it allocated, so compute billing continues.

### 3. Prevent it happening again

- Ask people to use the portal's **Stop** button rather than shutting down from inside Windows.
- For test and lab VMs, set **Auto-shutdown** on the VM (under **Operations**). Auto-shutdown deallocates the VM at the time you choose.

## Verify

Refresh the VM list and confirm the status reads **Stopped (deallocated)**. In **Cost Management**, compute charges for that VM should stop accruing from that point. Cost data can take a day or so to catch up.

[Microsoft reference: States and billing of Azure VMs](https://learn.microsoft.com/en-us/azure/virtual-machines/states-billing) · [Stop-AzVM](https://learn.microsoft.com/en-us/powershell/module/az.compute/stop-azvm) · [az vm deallocate](https://learn.microsoft.com/en-us/cli/azure/vm#az-vm-deallocate)
