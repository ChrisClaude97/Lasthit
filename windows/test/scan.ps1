# What Windows' own antivirus, up to date and connected to its cloud, says about each file. Fails if it finds anything or can't look.
param([string[]]$Files)
$ErrorActionPreference = 'Continue'
Set-Service WinDefend -StartupType Automatic -ErrorAction SilentlyContinue; Start-Service WinDefend -ErrorAction SilentlyContinue
Set-MpPreference -MAPSReporting Advanced -SubmitSamplesConsent SendSafeSamples -CloudBlockLevel High -PUAProtection Enabled
# The build machine tells the antivirus to look nowhere.
(Get-MpPreference).ExclusionPath | Where-Object { $_ } | ForEach-Object { Remove-MpPreference -ExclusionPath $_ }
$mp = (Get-ChildItem 'C:\ProgramData\Microsoft\Windows Defender\Platform\*\MpCmdRun.exe' -ErrorAction SilentlyContinue | Sort-Object FullName | Select-Object -Last 1).FullName; if (!$mp) { $mp = 'C:\Program Files\Windows Defender\MpCmdRun.exe' }
& $mp -SignatureUpdate | Select-Object -Last 1
"Antivirus $((Get-MpComputerStatus).AntivirusSignatureVersion) of $((Get-MpComputerStatus).AntivirusSignatureLastUpdated)"; & $mp -ValidateMapsConnection | Select-Object -Last 1
$bad = 0
foreach ($f in $Files) {
  $p = (Resolve-Path $f).Path; $o = & $mp -Scan -ScanType 3 -File $p -DisableRemediation | Out-String; $clean = $LASTEXITCODE -eq 0 -and $o -match 'found no threats'
  "SCAN $f $(if ($clean) { 'found no threats' } else { "NOT CLEAN ($LASTEXITCODE): $o" }) sha256 $((Get-FileHash $p).Hash)"; if (!$clean) { $bad++ }
}
exit $bad
