$payload = [Console]::In.ReadToEnd() | ConvertFrom-Json
$session = if ($payload.session_id) { $payload.session_id } elseif ($payload.sessionId) { $payload.sessionId } else { "unknown" }
$marker = Join-Path ([System.IO.Path]::GetTempPath()) "accountable-stop-hook-$session"

# Block at most once per session so the agent can never loop forever.
if (Test-Path $marker) {
    Remove-Item $marker -Force
    exit 0
}

$output = (npm run check:quick 2>&1 | Out-String)
if ($LASTEXITCODE -ne 0) {
    New-Item $marker -ItemType File -Force | Out-Null
    $tail = if ($output.Length -gt 6000) { $output.Substring($output.Length - 6000) } else { $output }
    @{ decision = "block"; reason = "npm run check:quick failed. Fix these failures:`n$tail" } | ConvertTo-Json -Compress
}
exit 0
