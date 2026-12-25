---
id: flush-dns-cache
title: Flush the DNS cache on Windows, macOS and Linux
sidebar_label: Flush DNS cache
description: Clear the local DNS cache on Windows, macOS and Linux, check what a computer has cached, and understand why an old address can still come back.
tags: [dns, windows, macos, linux, networking]
---

# Flush the DNS cache on Windows, macOS and Linux

You've changed a DNS record, but your computer still goes to the old address. Computers remember DNS answers for a while (the record's **TTL**) to save time. Flushing the local cache makes the computer ask again, which is often all you need.

## When to use this

- A DNS record was recently changed and this computer still uses the old value.
- A site worked, briefly failed, and now resolves to an error page even though it's fixed.
- You're testing a migration and need the computer to look up fresh answers.

## Before you start

Flushing the cache is safe. It only means the next few lookups take a fraction longer. It doesn't change any network settings. You'll need admin rights on macOS and usually on Linux.

## Windows

Look at what's cached for a name (optional):

```powershell
Get-DnsClientCache -Entry 'www.example.com'
```

Clear the cache from PowerShell:

```powershell
Clear-DnsClientCache
```

Or from Command Prompt:

```powershell
ipconfig /flushdns
```

## macOS

```bash
sudo dscacheutil -flushcache
sudo killall -HUP mDNSResponder
```

Enter your Mac password when asked. Neither command prints anything when it works.

## Linux (systemd-resolved)

Most current Ubuntu, Fedora and Debian desktop installs use systemd-resolved:

```bash
resolvectl flush-caches
resolvectl statistics
```

The statistics should show **Current Cache Size** back near zero. If your distribution uses `nscd` or `dnsmasq` for caching instead, restart that service.

## Still getting the old address?

The cache on your computer is only one layer:

- **Browsers** keep their own cache. Close and reopen the browser. In Chrome or Edge, you can also clear it at `chrome://net-internals/#dns` or `edge://net-internals/#dns`.
- **Your DNS server or router** caches answers too, until the old record's TTL runs out. Flushing your PC doesn't clear it. Wait out the TTL, or clear the cache on that server if you manage it.
- **The hosts file** overrides DNS completely. Check `C:\Windows\System32\drivers\etc\hosts` on Windows or `/etc/hosts` on macOS and Linux for an old entry.

## Verify

Ask a specific public resolver and compare it with your computer's answer:

```powershell
Resolve-DnsName www.example.com -Server 1.1.1.1 -DnsOnly
Resolve-DnsName www.example.com
```

On macOS or Linux, use `dig www.example.com @1.1.1.1` and `dig www.example.com`. When both answers match the new record, the change has reached you. See [Check DNS and TCP connectivity](./check-dns-and-tcp-connectivity.md) for the next step if the name resolves but the site still won't load.

[Microsoft reference: Clear-DnsClientCache](https://learn.microsoft.com/en-us/powershell/module/dnsclient/clear-dnsclientcache) · [ipconfig](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ipconfig) · [resolvectl manual](https://www.freedesktop.org/software/systemd/man/latest/resolvectl.html)
