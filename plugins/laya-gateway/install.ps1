$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = Resolve-Path (Join-Path $ScriptDir "..\..")
$PluginsDir = Join-Path $env:USERPROFILE ".gemini\config\plugins"
$TargetDir = Join-Path $PluginsDir "laya-gateway"
$LegacySkillDir = Join-Path $env:USERPROFILE ".gemini\config\skills\laya-decision-api"

New-Item -ItemType Directory -Force -Path $PluginsDir | Out-Null

$StageDir = Join-Path ([System.IO.Path]::GetTempPath()) ("laya-gateway-stage-" + [System.Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $StageDir | Out-Null

try {
    Copy-Item -Recurse -Force (Join-Path $ScriptDir "*") $StageDir
    $TestsDir = Join-Path $StageDir "tests"
    if (Test-Path $TestsDir) {
        Remove-Item -Recurse -Force $TestsDir
    }

    $ServerPy = Join-Path $RepoRoot "server.py"
    if (Test-Path $ServerPy) {
        Set-Content -Path (Join-Path $StageDir ".laya-project-dir") -Value $RepoRoot.Path -Encoding UTF8
        $BackendDir = Join-Path $StageDir "backend"
        New-Item -ItemType Directory -Force -Path $BackendDir | Out-Null
        foreach ($f in @("server.py", "config.py", "schemas.py", "laya_client.py")) {
            $Src = Join-Path $RepoRoot $f
            if (Test-Path $Src) {
                Copy-Item -Force $Src (Join-Path $BackendDir $f)
            }
        }
    }

    if (Test-Path $TargetDir) {
        Remove-Item -Recurse -Force $TargetDir
    }
    New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null
    Copy-Item -Recurse -Force (Join-Path $StageDir "*") $TargetDir

    if (Test-Path $LegacySkillDir) {
        Remove-Item -Recurse -Force $LegacySkillDir
        Write-Host "Consolidated legacy standalone skill: removed $LegacySkillDir"
    }

    Write-Host "Installed laya-gateway plugin to $TargetDir"
} finally {
    if (Test-Path $StageDir) {
        Remove-Item -Recurse -Force $StageDir
    }
}
