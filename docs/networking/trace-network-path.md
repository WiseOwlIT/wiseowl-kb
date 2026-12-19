---
id: trace-network-path
title: Trace where a network connection slows down or stops
sidebar_label: Trace a network path
description: Use tracert, pathping and Test-NetConnection on Windows to see the route to a destination and where delay or packet loss begins.
tags: [networking, tracert, pathping, powershell, troubleshooting]
---

# Trace where a network connection slows down or stops

When a site is slow or unreachable, it helps to know where the trouble starts. Is it the local network, the internet link, or something past your edge? Route tracing tools show each router hop on the way, which gives you a starting point and something concrete to give your provider.

## Symptoms

- A remote site, cloud service or website is slow or times out.
- The problem affects one destination, or one office, but not others.
- You need evidence before you contact an ISP or a vendor.

## Before you start

These commands are built into Windows and don't need admin rights. They send ICMP probes and don't change any configuration. Replace `example.com` with the real destination. If name resolution is part of the problem, check it first with [Check DNS and TCP connectivity](./check-dns-and-tcp-connectivity.md).

Keep one limitation in mind. Many routers and firewalls rate-limit or ignore ICMP, so a hop showing `*` or loss doesn't automatically mean traffic is being dropped there.

## Resolution

### 1. Map the route with tracert

```powershell
tracert /d example.com
```

`/d` skips reverse DNS lookups for each hop, so it finishes faster. Each line is a hop with three round-trip times. Read the output for:

- **Where times jump** and stay high for every hop after it. That's often where congestion or a long-distance link starts.
- **Where replies stop** completely, with `Request timed out.` for every later hop. Traffic may be blocked or lost from that point.
- **A single slow or silent hop** with normal hops after it. That's usually the router deprioritising replies to itself, not a fault.

### 2. Measure loss per hop with pathping

```powershell
pathping /n example.com
```

`pathping` first traces the route, then sends 100 probes to each hop. It takes a while: roughly 25 seconds per hop with default settings, so a 10-hop path takes several minutes.

In the statistics table, compare the two loss columns:

- **Source to Here** is the loss from your computer up to that hop.
- **This Node/Link** isolates the loss. Rows marked with `|` are the *links* between routers; the rows with addresses are the routers themselves.

Loss that starts at one link and **carries on to every later hop**, including the destination, is meaningful. Loss shown only on one router's own row, with later hops clean, usually means that router doesn't prioritise replies to itself while it forwards traffic normally.

### 3. Test the real service port

ICMP results don't prove an application port works. Test the service itself:

```powershell
Test-NetConnection -ComputerName example.com -Port 443
```

`TcpTestSucceeded : True` means a TCP connection was made. You can also run a route trace from PowerShell:

```powershell
Test-NetConnection -ComputerName example.com -TraceRoute -Hops 20
```

### 4. Compare from somewhere else

Run the same tests from a second location, such as another office, a phone hotspot or a cloud VM. If the problem disappears off your network, the cause is probably local or with your ISP. If it follows you everywhere, look at the destination.

## Verify

When the issue is fixed, run `pathping /n` again and compare it with your first result. Loss should be gone from the hop where it started, and `Test-NetConnection` should succeed on the service port.

:::tip Sending evidence to a provider
Include the date, time and time zone, your public IP address, the destination, and the full `tracert` and `pathping` output. Results from two locations are more convincing than one.
:::

[Microsoft reference: tracert](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/tracert) · [pathping](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/pathping) · [Test-NetConnection](https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection)
