---
id: find-old-vm-snapshots
title: Find old VM snapshots with PowerCLI
sidebar_label: Find old VM snapshots
description: List virtual machine snapshots older than a few days with VCF PowerCLI, including size and age, so you can review them before they cause trouble.
tags: [vmware, vcenter, snapshots, powercli]
---

# Find old VM snapshots with PowerCLI

Snapshots are handy before a patch or upgrade. The trouble is that they're easy to forget. A snapshot left for weeks keeps growing, uses datastore space, and makes the eventual delete (consolidation) take longer. A quick report helps you find them early.

## Why it matters

Broadcom's guidance for traditional VM snapshots is:

- **Snapshots aren't backups.** They depend on the original disks and don't protect you if those are lost.
- **Keep chains short.** Up to 32 snapshots per VM are supported, but Broadcom recommends using only two or three for performance.
- **Keep them briefly.** Broadcom advises against keeping any single snapshot for more than **72 hours**.

vSAN ESA snapshots work differently, and that guidance doesn't apply to them in the same way.

## Before you start

- **VCF PowerCLI** installed on a Windows, macOS or Linux machine with PowerShell 7.4 or later. Older installs use the `VMware.PowerCLI` module name, and the same cmdlets work there.
- A vCenter account that can read VM inventory. Snapshot sizes need the **Datastore → Browse datastore** privilege on the datastore. Without it, PowerCLI reports that it can't show the size.
- The report below only reads data. It doesn't create, change or delete snapshots.

To install PowerCLI for the current user:

```powershell
Install-Module -Name VCF.PowerCLI -Scope CurrentUser
```

## Resolution

### 1. Connect to vCenter

```powershell
Connect-VIServer -Server vcenter.contoso.local
```

You'll be prompted for credentials. If the connection fails because vCenter uses a certificate your computer doesn't trust, the better fix is to trust your vCenter's CA certificate. Avoid turning certificate checks off globally.

### 2. List snapshots older than three days

```powershell
$cutoff = (Get-Date).AddDays(-3)

Get-VM | Get-Snapshot |
    Where-Object { $_.Created -lt $cutoff } |
    Sort-Object Created |
    Select-Object @{Name='VM'; Expression={$_.VM.Name}},
                  Name,
                  Created,
                  @{Name='AgeDays'; Expression={[int]((Get-Date) - $_.Created).TotalDays}},
                  @{Name='SizeGB'; Expression={[math]::Round($_.SizeGB, 1)}},
                  Description |
    Format-Table -AutoSize
```

Change `-3` to suit your own policy. On a large vCenter, this can take a while because it checks every VM.

### 3. Export the report (optional)

Replace `Format-Table -AutoSize` with:

```powershell
Export-Csv -Path "$HOME/old-snapshots.csv" -NoTypeInformation
```

### 4. Review before removing anything

For each snapshot, check the **Description** and ask the VM owner whether it's still needed. Some snapshots are created by backup or replication tools and should be removed by that tool. A backup snapshot that's days old often means a backup job failed to clean up, which is worth investigating too.

When a snapshot is no longer needed, delete it from the vSphere Client (**Actions → Snapshots → Manage Snapshots**) or with `Remove-Snapshot` in a planned window. Large snapshots can take a long time to consolidate and may briefly affect VM performance. Avoid deleting snapshot files directly from the datastore.

## Verify

Run the report again after cleanup and confirm the snapshots you removed are gone. In the vSphere Client, check that the VM doesn't show **Virtual machine disks consolidation is needed**. If it does, select **Actions → Snapshots → Consolidate** in a quiet period.

When you're done:

```powershell
Disconnect-VIServer -Server vcenter.contoso.local -Confirm:$false
```

[Broadcom reference: Get-Snapshot](https://developer.broadcom.com/powercli/latest/vmware.vimautomation.core/commands/get-snapshot) · [Snapshot best practices (KB 318825)](https://knowledge.broadcom.com/external/article/318825) · [PowerCLI installation guide](https://developer.broadcom.com/powercli/installation-guide)
