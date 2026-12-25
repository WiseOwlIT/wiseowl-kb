---
id: find-process-using-port
title: Find which process is using a port on Windows
sidebar_label: Find process using a port
description: Use Get-NetTCPConnection, Get-NetUDPEndpoint and netstat to find which program is listening on or connected through a TCP or UDP port in Windows.
tags: [networking, windows, powershell, ports, troubleshooting]
---

# Find which process is using a port on Windows

A service won't start because "the port is already in use", or a security scan says something is listening on a port you didn't expect. Windows can tell you which process owns it in a couple of commands.

## Symptoms

- An application or service fails to start with an "address already in use" error.
- A port scan or firewall log shows an unexpected open port.
- You want to confirm a service is actually listening before testing it remotely.

## Before you start

Use PowerShell. Seeing the owning process for every connection works best from an **elevated** session, as some system processes are hidden from standard users. These commands only read information.

## Resolution

### 1. Find who is listening on a TCP port

Replace `8080` with your port:

```powershell
Get-NetTCPConnection -LocalPort 8080 -State Listen |
    Select-Object LocalAddress, LocalPort, State, OwningProcess,
        @{Name='Process'; Expression={(Get-Process -Id $_.OwningProcess).ProcessName}}
```

`LocalAddress` tells you where it listens. `0.0.0.0` or `::` means every interface, while `127.0.0.1` means local connections only.

### 2. Check UDP ports

UDP has no connections or listening state, just endpoints:

```powershell
Get-NetUDPEndpoint -LocalPort 53 |
    Select-Object LocalAddress, LocalPort, OwningProcess,
        @{Name='Process'; Expression={(Get-Process -Id $_.OwningProcess).ProcessName}}
```

### 3. Identify a shared service host

If the process is `svchost`, several Windows services may share it. Find which ones:

```powershell
Get-CimInstance Win32_Service -Filter "ProcessId = 1234" |
    Select-Object Name, DisplayName, State
```

Replace `1234` with the `OwningProcess` value. If the process is `System` (PID 4), the port is usually owned by a kernel component such as **HTTP.sys**, which IIS and other services share. `netsh http show servicestate` lists what HTTP.sys has registered.

### 4. The netstat alternative

`netstat` works everywhere, including older systems and Command Prompt:

```powershell
netstat -ano | findstr :8080
```

The last column is the process ID. Look it up with `Get-Process -Id <PID>` or in Task Manager's **Details** tab.

### 5. Decide what to do

- **Expected program, wrong port:** change one of the two applications' ports, using its own configuration.
- **Unexpected program:** check its path with `(Get-Process -Id <PID>).Path`, and find out who installed it before you stop it. An unknown program listening on a port can be a security issue.
- **Port should be reachable but isn't:** the service is listening, so check the firewall next. See [Check Windows Firewall for a blocked port](./check-windows-firewall-blocked-port.md).

## Verify

Run step 1 again after your change. Confirm the expected process now owns the port, then test from another computer with [Check DNS and TCP connectivity](./check-dns-and-tcp-connectivity.md).

[Microsoft reference: Get-NetTCPConnection](https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-nettcpconnection) · [Get-NetUDPEndpoint](https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-netudpendpoint) · [netstat](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netstat)
