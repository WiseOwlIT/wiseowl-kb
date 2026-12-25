---
id: check-ad-replication-repadmin
slug: /microsoft/check-ad-replication-repadmin
title: Check Active Directory replication health with repadmin
sidebar_label: Check AD replication health
description: Use repadmin and dcdiag to check Active Directory replication between domain controllers, read the results, and force replication when needed.
tags: [active-directory, repadmin, replication, windows-server]
---

# Check Active Directory replication health with repadmin

Active Directory replication usually just works, which is exactly why problems go unnoticed until a password change "doesn't take" at one site. A few `repadmin` commands give you a clear health picture in a minute or two. They're worth running before and after any domain controller change.

## Symptoms

- Password, group or GPO changes appear on some domain controllers but not others.
- Event Viewer shows replication errors in the **Directory Service** or **DFS Replication** logs.
- You're about to add, remove or upgrade a domain controller and want a clean baseline.

## Before you start

- Run these from an elevated Command Prompt or PowerShell window on a domain controller, or on a computer with the AD DS tools from RSAT.
- Use an account with domain admin rights, or delegated replication rights. If you get **Access is denied**, see [Fix repadmin "Access is denied" (error 5)](./repadmin-access-denied.md).
- Steps 1, 2, 4 and 5 only read information. Step 3 triggers replication, which is safe but creates network traffic between sites.

## Resolution

### 1. Get a forest-wide summary

```powershell
repadmin /replsummary
```

The output has two tables: **Source DSA** (outbound) and **Destination DSA** (inbound). For each domain controller, check:

- **fails / total:** anything other than `0` failures needs investigation. The error number and text appear next to it.
- **largest delta:** the longest time since a successful replication. Within a site this should be minutes. Between sites it depends on your site link schedule, but hours rather than days.

### 2. Show only the failures

```powershell
repadmin /showrepl * /errorsonly
```

This lists each failing inbound partner for every DC, the naming context (partition) affected, the last attempt and the error. For a full export you can open in Excel:

```powershell
repadmin /showrepl * /csv > "$env:USERPROFILE\Desktop\showrepl.csv"
```

The error number points to the cause. Common ones are `1722` (RPC server unavailable, often DNS or firewall), `1256` (the remote system is unavailable), `5` (access denied) and `8606` or `8614` (a DC has been offline too long and may have lingering objects). The last two need careful handling. Don't simply force replication past them.

### 3. Force replication

Once you've fixed a cause, or to push a change through immediately:

```powershell
repadmin /syncall /AdeP
```

The switches mean:

- `A` — all naming contexts (partitions) held by this DC.
- `d` — identify servers by distinguished name in the output.
- `e` — include partners in other sites (enterprise-wide).
- `P` — push changes from this DC outwards, rather than pulling in.

Run it on the DC where the change was made.

### 4. Check the replication queue

```powershell
repadmin /queue
```

A long or growing queue on one DC suggests it can't keep up, or a partner is unreachable.

### 5. Run the built-in tests

```powershell
dcdiag /test:replications
dcdiag /test:dns /v
```

The DNS test matters because most replication failures are really DNS failures, with domain controllers unable to find each other.

## Verify

Run `repadmin /replsummary` again after a fix and a little time. Every DC should show `0` failures and a small largest delta. Make a quick test change, such as a description on a test user, and check it appears on a DC in another site.

:::caution Lingering objects and tombstone lifetime
If a domain controller has been offline longer than the tombstone lifetime (180 days by default in modern forests), don't just bring it back and force replication. Follow Microsoft's guidance on lingering objects, or remove and rebuild that DC.
:::

[Microsoft reference: Repadmin](https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/cc770963(v=ws.11)) · [Troubleshoot AD replication](https://learn.microsoft.com/en-us/troubleshoot/windows-server/active-directory/troubleshoot-adreplication-guidance)
