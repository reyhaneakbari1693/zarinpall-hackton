[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Set-Location -LiteralPath $PSScriptRoot

$command = if ($args.Count -gt 0) { $args[0] } else { "start" }
$remaining = if ($args.Count -gt 1) { $args[1..($args.Count - 1)] } else { @() }

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "خطا: Node.js نسخه ۱۸ یا جدیدتر نصب نیست." -ForegroundColor Red
    exit 1
}

& node "scripts/project.mjs" $command @remaining
exit $LASTEXITCODE
