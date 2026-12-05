#Requires -Version 5.1
<#
.SYNOPSIS
  my-blog 云端数据库与缓存 SSH 本地端口转发脚本（将远程 MySQL:3306 与 Redis:6379 映射到本地 13306 / 16379）。
  支持通过命令行参数或环境变量（CLOUD_SSH_HOST / CLOUD_SSH_USER / CLOUD_SSH_KEY）传入连接信息，禁止在脚本中硬编码公网 IP 与私钥路径。

.EXAMPLE
  $env:CLOUD_SSH_HOST = 'your-server-ip'
  $env:CLOUD_SSH_KEY  = "$env:USERPROFILE\.ssh\id_ed25519"
  powershell -NoProfile -File .\scripts\cloud-tunnel.ps1 start
  powershell -NoProfile -File .\scripts\cloud-tunnel.ps1 status
  powershell -NoProfile -File .\scripts\cloud-tunnel.ps1 stop
#>
param(
    [ValidateSet('start', 'stop', 'status', 'restart')][string]$Action = 'status',
    [string]$RemoteHost = $env:CLOUD_SSH_HOST,
    [string]$RemoteUser = $(if ($env:CLOUD_SSH_USER) { $env:CLOUD_SSH_USER } else { 'root' }),
    [string]$IdentityFile = $(if ($env:CLOUD_SSH_KEY) { $env:CLOUD_SSH_KEY } else { Join-Path $env:USERPROFILE '.ssh\id_ed25519' }),
    [int]$LocalMySqlPort = 13306,
    [int]$LocalRedisPort = 16379,
    [int]$WaitSeconds = 8
)

$ErrorActionPreference = 'Stop'
$pidDir = Join-Path $env:LOCALAPPDATA 'my-blog'
$pidFile = Join-Path $pidDir 'cloud-tunnel.pid'

function Test-LocalPort {
    param([int]$Port, [int]$TimeoutMs = 2000)
    $c = New-Object System.Net.Sockets.TcpClient
    try {
        $iar = $c.BeginConnect('127.0.0.1', $Port, $null, $null)
        if (-not $iar.AsyncWaitHandle.WaitOne($TimeoutMs)) { return $false }
        $c.EndConnect($iar)
        return $true
    } catch { return $false } finally { $c.Close() }
}

function Get-TunnelPid {
    if (-not (Test-Path $pidFile)) { return $null }
    $raw = Get-Content $pidFile -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $raw) { return $null }
    $p = Get-Process -Id ([int]$raw) -ErrorAction SilentlyContinue
    if ($p -and $p.ProcessName -eq 'ssh') { return $p.Id }
    return $null
}

function Stop-Tunnel {
    $id = Get-TunnelPid
    if ($id) {
        Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
        Write-Host "[stop] 已关闭云端隧道进程 PID=$id"
    } else {
        Write-Host '[stop] 当前没有由本脚本管理的隧道进程'
    }
    Remove-Item $pidFile -ErrorAction SilentlyContinue
}

function Start-Tunnel {
    $mysqlOpen = Test-LocalPort -Port $LocalMySqlPort
    $redisOpen = Test-LocalPort -Port $LocalRedisPort
    if ($mysqlOpen -and $redisOpen) {
        Write-Host "[start] 云端隧道端口 127.0.0.1:$LocalMySqlPort (MySQL) 与 127.0.0.1:$LocalRedisPort (Redis) 已就绪，可直接复用。"
        return
    }

    if ([string]::IsNullOrWhiteSpace($RemoteHost)) {
        throw '请通过 -RemoteHost 参数或 CLOUD_SSH_HOST 环境变量指定远程服务器地址'
    }

    if (-not (Test-Path $IdentityFile)) {
        throw "找不到 SSH 私钥文件: $IdentityFile（可通过 -IdentityFile 或 CLOUD_SSH_KEY 指定）"
    }

    $sshArgs = @(
        '-F', 'NUL',
        '-i', $IdentityFile,
        '-o', 'IdentitiesOnly=yes',
        '-o', 'ProxyCommand=none',
        '-o', 'StrictHostKeyChecking=accept-new',
        '-o', 'ServerAliveInterval=20',
        '-o', 'ServerAliveCountMax=6',
        '-o', 'TCPKeepAlive=yes',
        '-o', 'ConnectTimeout=10',
        '-o', 'ExitOnForwardFailure=yes',
        '-N',
        '-L', "127.0.0.1:$($LocalMySqlPort):127.0.0.1:3306",
        '-L', "127.0.0.1:$($LocalRedisPort):127.0.0.1:6379",
        "$RemoteUser@$RemoteHost"
    )

    $proc = Start-Process -FilePath 'ssh.exe' -ArgumentList $sshArgs -PassThru -WindowStyle Hidden
    New-Item -ItemType Directory -Force -Path $pidDir | Out-Null
    Set-Content -Path $pidFile -Value $proc.Id -Encoding utf8

    for ($i = 0; $i -lt $WaitSeconds; $i++) {
        Start-Sleep -Seconds 1
        if ((Test-LocalPort -Port $LocalMySqlPort) -and (Test-LocalPort -Port $LocalRedisPort)) {
            Write-Host "[start] 云端 SSH 隧道已就绪 PID=$($proc.Id)"
            Write-Host "        MySQL (my_blog)  -> 127.0.0.1:$LocalMySqlPort"
            Write-Host "        Redis (db 2)     -> 127.0.0.1:$LocalRedisPort"
            return
        }
        if ($proc.HasExited) { break }
    }

    Stop-Tunnel
    throw "SSH 隧道启动失败，请检查网络或私钥权限：$IdentityFile"
}

function Show-Status {
    $id = Get-TunnelPid
    $mysqlOpen = Test-LocalPort -Port $LocalMySqlPort
    $redisOpen = Test-LocalPort -Port $LocalRedisPort
    Write-Host ("隧道进程 : {0}" -f $(if ($id) { "PID=$id" } else { '未由本脚本启动' }))
    Write-Host ("MySQL (127.0.0.1:{0}) : {1}" -f $LocalMySqlPort, $(if ($mysqlOpen) { 'OPEN' } else { 'CLOSED' }))
    Write-Host ("Redis (127.0.0.1:{0}) : {1}" -f $LocalRedisPort, $(if ($redisOpen) { 'OPEN' } else { 'CLOSED' }))
}

switch ($Action) {
    'start'   { Start-Tunnel }
    'stop'    { Stop-Tunnel }
    'restart' { Stop-Tunnel; Start-Sleep -Seconds 1; Start-Tunnel }
    'status'  { Show-Status }
}
