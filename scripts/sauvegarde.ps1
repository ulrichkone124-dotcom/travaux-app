# Sauvegarde de la base travaux_db dans OneDrive (ou Documents si OneDrive est absent)
# Garde les 60 dernières sauvegardes.
$ErrorActionPreference = 'Stop'

$racine = if (Test-Path "$env:USERPROFILE\OneDrive") { "$env:USERPROFILE\OneDrive" } else { "$env:USERPROFILE\Documents" }
$dossier = Join-Path $racine 'Sauvegardes_travaux'
New-Item -ItemType Directory -Force -Path $dossier | Out-Null

$mysqldump = Get-ChildItem 'C:\wamp64\bin\mysql' -Recurse -Filter mysqldump.exe -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $mysqldump) {
    throw 'mysqldump.exe introuvable dans C:\wamp64\bin\mysql'
}

$fichier = Join-Path $dossier ('travaux_db_' + (Get-Date -Format 'yyyy-MM-dd_HH-mm') + '.sql')
& $mysqldump.FullName --user=root --host=localhost --databases travaux_db --result-file="$fichier"
if ($LASTEXITCODE -ne 0) {
    throw "La sauvegarde a échoué (code $LASTEXITCODE)"
}

Get-ChildItem $dossier -Filter 'travaux_db_*.sql' |
  Sort-Object LastWriteTime -Descending |
  Select-Object -Skip 60 |
  Remove-Item

Write-Host "Sauvegarde créée : $fichier"
