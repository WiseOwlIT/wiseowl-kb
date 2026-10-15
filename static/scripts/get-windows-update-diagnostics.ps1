# Run in Windows PowerShell as Administrator.
# Collects diagnostic output; does not reset Windows Update or change settings.
$desktopPath = [Environment]::GetFolderPath('Desktop')
if (-not $desktopPath -or -not (Test-Path -LiteralPath $desktopPath -PathType Container)) {
    throw 'Your Desktop folder could not be found. Run this from an interactive Windows session.'
}
$logPath = Join-Path $desktopPath 'WindowsUpdate.log'

try {
    Get-WindowsUpdateLog -LogPath $logPath -ErrorAction Stop
    Write-Host "`nLooking for error and connection clues in $logPath"
    Select-String -LiteralPath $logPath -Pattern 'error|failed|0x80072|proxy|connection' -Context 2,3
}
catch {
    Write-Warning "Could not generate or search the Windows Update log: $($_.Exception.Message)"
}

Write-Host "`nRecent Windows Update events:"
try {
    Get-WinEvent -LogName 'Microsoft-Windows-WindowsUpdateClient/Operational' -MaxEvents 100 -ErrorAction Stop |
        Format-List TimeCreated, Id, LevelDisplayName, Message
}
catch {
    Write-Warning "Could not read Windows Update events: $($_.Exception.Message)"
}
