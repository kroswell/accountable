$payload = [Console]::In.ReadToEnd() | ConvertFrom-Json
$toolArgs = $payload.toolArgs
if ($toolArgs -is [string]) { try { $toolArgs = $toolArgs | ConvertFrom-Json } catch { } }
if (-not $toolArgs) { $toolArgs = $payload.tool_input }
$text = if ($toolArgs -is [string]) { $toolArgs } else { $toolArgs | ConvertTo-Json -Depth 10 -Compress }

# Matches .env and .env.* (not .env.example) as a whole path segment.
if ($text -match '(^|[\\/"\s])\.env(\.(?!example\b)[\w.-]+)?($|[\\/"\s,}])') {
    @{ permissionDecision = "deny"; permissionDecisionReason = "Editing .env files is blocked by repository policy." } | ConvertTo-Json -Compress
}
exit 0
