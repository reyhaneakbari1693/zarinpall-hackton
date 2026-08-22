Set-Location -LiteralPath $PSScriptRoot
& "$PSScriptRoot/run.ps1" stop @args
exit $LASTEXITCODE
