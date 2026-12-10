# Efface les cabines choisies sur le plan (le billet garde son nombre et ses types de cabine).
#   .\scripts\effacer-cabines.ps1                     -> demande la référence (vide = tous les dossiers)
#   .\scripts\effacer-cabines.ps1 DEMO-FAMILLE-001    -> un ou plusieurs dossiers
#   .\scripts\effacer-cabines.ps1 -Tous               -> tous les dossiers, sans question
param([switch]$Tous, [Parameter(ValueFromRemainingArguments = $true)][string[]]$Refs)

$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

if (-not $Tous -and -not $Refs) {
  $saisie = Read-Host 'Référence du dossier (ex. DEMO-FAMILLE-001, plusieurs séparées par des espaces ; vide = tous les dossiers)'
  $Refs = @($saisie -split '[\s,;]+' | Where-Object { $_ })
}

if ($Refs) { npm run db:clear-cabins -- @Refs } else { npm run db:clear-cabins }
$code = $LASTEXITCODE
if ($code -eq 0) { Write-Host 'Rechargez la page de l''appli pour voir le changement.' -ForegroundColor Green }
else { Write-Host 'Échec : la base est-elle démarrée ? (npm run db:up)' -ForegroundColor Red }
exit $code
