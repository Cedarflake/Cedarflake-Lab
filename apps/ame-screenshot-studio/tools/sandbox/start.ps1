$ErrorActionPreference = 'Stop'
$studioRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$dataRoot = if ($env:STUDIO_DATA_DIR) { $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($env:STUDIO_DATA_DIR) } else { Join-Path $studioRoot 'workspace' }
$sessionFile = Join-Path $dataRoot 'sandbox\session.json'
if (Test-Path -LiteralPath $sessionFile) { throw 'A Studio session record exists; inspect it before starting another.' }
foreach ($inputFile in @((Join-Path $dataRoot 'runtime\app\cedarflake_ame.exe'), (Join-Path $studioRoot 'capture\out\ame-capture.exe'))) {
    if (-not (Test-Path -LiteralPath $inputFile -PathType Leaf)) {
        throw "Required Studio input is missing: $inputFile"
    }
}
if (-not (Test-Path -LiteralPath (Join-Path $dataRoot 'library\images') -PathType Container)) {
    throw 'Prepared images are missing: workspace/library/images'
}
foreach ($outputDirectory in @('sandbox\state', 'captures')) {
    New-Item -ItemType Directory -Path (Join-Path $dataRoot $outputDirectory) -Force | Out-Null
}
$entries = @(
    @{Host=(Join-Path $dataRoot 'runtime\app');Guest='C:\AmeApp';ReadOnly='true'},
    @{Host=(Join-Path $dataRoot 'library\images');Guest='C:\Image Library';ReadOnly='true'},
    @{Host=$PSScriptRoot;Guest='C:\StudioControl';ReadOnly='true'},
    @{Host=(Join-Path $dataRoot 'sandbox\state');Guest='C:\StudioState';ReadOnly='false'},
    @{Host=(Join-Path $dataRoot 'captures');Guest='C:\StudioCaptures';ReadOnly='false'},
    @{Host=(Join-Path $studioRoot 'capture\out');Guest='C:\StudioCaptureTool';ReadOnly='true'}
)
$folders = ($entries | ForEach-Object {
    $hostFolder=[Security.SecurityElement]::Escape($_.Host)
    "<MappedFolder><HostFolder>$hostFolder</HostFolder><SandboxFolder>$($_.Guest)</SandboxFolder><ReadOnly>$($_.ReadOnly)</ReadOnly></MappedFolder>"
}) -join ''
$config = "<Configuration><MemoryInMB>6144</MemoryInMB><VGpu>Enable</VGpu><Networking>Disable</Networking><ClipboardRedirection>Disable</ClipboardRedirection><MappedFolders>$folders</MappedFolders><LogonCommand><Command>powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File C:\StudioControl\guest-start.ps1</Command></LogonCommand></Configuration>"
$id=[guid]::NewGuid().ToString()
wsb start --id $id --config $config --raw
if ($LASTEXITCODE -ne 0) { throw 'Screenshot sandbox did not start' }
$sessionJson = @{id=$id;created=[DateTimeOffset]::UtcNow.ToString('o');purpose='ame-screenshot-studio'} | ConvertTo-Json
[System.IO.File]::WriteAllText($sessionFile, $sessionJson, [System.Text.UTF8Encoding]::new($false))
wsb connect --id $id --raw
if ($LASTEXITCODE -ne 0) { throw 'Screenshot sandbox did not connect' }
