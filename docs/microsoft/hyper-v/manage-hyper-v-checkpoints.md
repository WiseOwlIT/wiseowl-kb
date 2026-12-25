---
id: manage-hyper-v-checkpoints
title: Find and remove old Hyper-V checkpoints
sidebar_label: Manage Hyper-V checkpoints
description: List Hyper-V checkpoints with PowerShell, understand production and standard checkpoints, and remove old ones safely so their disks merge.
tags: [hyper-v, checkpoints, powershell, windows-server]
---

# Find and remove old Hyper-V checkpoints

Checkpoints are great for a quick rollback before an update. Left in place, though, each one keeps a growing `.avhdx` differencing disk, which uses space and makes the eventual merge slower. Here's how to find them and clean up properly.

## Production or standard?

- **Production checkpoints** (the default) use VSS inside Windows, or a file system freeze on Linux, to capture a data-consistent state. They don't save memory, so a restored VM starts powered off.
- **Standard checkpoints** save memory and the running state. Restoring one returns the VM to exactly where it was, open apps and all. That can cause problems for applications that replicate data, such as Active Directory.

Microsoft is clear that a checkpoint **is not a full backup**. Use your backup product for that.

## Before you start

- Run PowerShell as administrator on the Hyper-V host, or remotely with `-ComputerName`. You need to be in the local **Administrators** or **Hyper-V Administrators** group.
- Listing checkpoints changes nothing. Removing one merges its disk back into the parent, which uses disk I/O and can take a while on a large checkpoint.
- Never delete `.avhdx` files directly from the file system. Hyper-V can't merge a disk that's been deleted out from under it.

## Resolution

### 1. List checkpoints on the host

```powershell
Get-VM | Get-VMCheckpoint |
    Sort-Object CreationTime |
    Format-Table VMName, Name, SnapshotType, CreationTime -AutoSize
```

To show only checkpoints older than seven days:

```powershell
Get-VM | Get-VMCheckpoint |
    Where-Object { $_.CreationTime -lt (Get-Date).AddDays(-7) } |
    Format-Table VMName, Name, SnapshotType, CreationTime -AutoSize
```

`SnapshotType` helps you tell them apart. **Recovery** checkpoints are created by backup software and should normally be cleaned up by that software. An old one usually means a backup job didn't finish properly, which is worth investigating.

### 2. Confirm with the VM owner

Check the checkpoint name and age with whoever owns the VM. Restoring a checkpoint discards changes made since, so be sure nobody is planning to roll back.

### 3. Remove the checkpoint

```powershell
Remove-VMCheckpoint -VMName 'APP01' -Name 'Before updates'
```

Hyper-V merges the differencing disk into its parent in the background. In Hyper-V Manager, the VM's **Status** column shows **Merge in progress** while it runs. Let it finish before you shut down the host.

To remove a checkpoint and all the checkpoints that came after it, use **Delete Checkpoint Subtree** in Hyper-V Manager, or add `-IncludeAllChildCheckpoints` in PowerShell.

### 4. Take a checkpoint the right way next time

```powershell
Checkpoint-VM -Name 'APP01' -SnapshotName 'Before updates 2026-12-26'
```

Give it a name that says why and when, and remove it once the change is confirmed good.

## Verify

Run `Get-VMCheckpoint -VMName 'APP01'` and confirm the checkpoint is gone. Once the merge is complete, the VM's disk in **Settings → Hard Drive** should point to the `.vhdx` file, not an `.avhdx`.

:::note Orphaned AVHDX files
If a VM still runs from an `.avhdx` but Hyper-V shows no checkpoint, the chain may be broken. Take a backup first and follow Microsoft's guidance on checkpoints and differencing disks before trying to merge anything by hand.
:::

[Microsoft reference: Hyper-V checkpoints](https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/checkpoints) · [Checkpoint-VM](https://learn.microsoft.com/en-us/powershell/module/hyper-v/checkpoint-vm) · [Checkpoints and differencing disks](https://learn.microsoft.com/en-us/troubleshoot/windows-server/virtualization/hyper-v-snapshots-checkpoints-differencing-disks)
