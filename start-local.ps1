$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$bugicareWork = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../work'))
$bugicareMysql = Join-Path $bugicareWork 'mysql-8.4.13-winx64'
$bugicareData = Join-Path $bugicareWork 'mysql-data'
if (!(Test-Path '.env')) { throw 'Configure .env using README.md first.' }
function Test-BugiCarePort([int]$Port) {
  $client = [System.Net.Sockets.TcpClient]::new()
  try { $client.Connect('127.0.0.1', $Port); return $true } catch { return $false } finally { $client.Dispose() }
}
if (!(Test-BugiCarePort 3307)) {
  if (!(Test-Path (Join-Path $bugicareMysql 'bin/mysqld.exe'))) { throw 'Prepared MySQL unavailable. Follow README standard setup.' }
  Start-Process -FilePath (Join-Path $bugicareMysql 'bin/mysqld.exe') -ArgumentList @('--no-defaults',"--basedir=`"$bugicareMysql`"","--datadir=`"$bugicareData`"",'--bind-address=127.0.0.1','--port=3307','--mysqlx=OFF','--console') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $bugicareWork 'mysql.stdout.log') -RedirectStandardError (Join-Path $bugicareWork 'mysql.stderr.log')
  for ($attempt=0; $attempt -lt 30; $attempt++) { if (Test-BugiCarePort 3307) { break }; Start-Sleep -Seconds 1 }
  if (!(Test-BugiCarePort 3307)) { throw 'MySQL failed; inspect work/mysql.stderr.log.' }
}
if (Test-BugiCarePort 3000) { Write-Host 'Port 3000 is in use. BugiCare docs: http://127.0.0.1:3000/api/v1/docs'; exit }
& node node_modules/ts-node/dist/bin.js src/main.ts
