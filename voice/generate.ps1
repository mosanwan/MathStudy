# PowerShell 7. Generate only new/changed lines. Raw files and cache stay outside the game.
[CmdletBinding()]
param([string[]]$Only, [switch]$Refresh)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$apiKey=((Get-Content -LiteralPath (Join-Path $root '.env') | Where-Object {$_ -match '^\s*FISH_AUDIO_API_KEY\s*='} | Select-Object -First 1) -split '=',2)[1].Trim().Trim([char]39,[char]34)
if(!$apiKey){ throw 'Missing FISH_AUDIO_API_KEY in .env' }
$lines=Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $PSScriptRoot 'lines.json') | ConvertFrom-Json -AsHashtable
$cache=Join-Path $root 'android/build/voice-raw'
$out=Join-Path $PSScriptRoot 'clips'
$null=New-Item -Type Directory -Path $cache,$out -Force
$queue=foreach($name in $lines.Keys){
 if($Only -and $name -notin $Only){continue}
 if($name -notmatch '^[a-zA-Z0-9]+$'){throw 'Invalid clip name'}
 $body=[ordered]@{text=$lines[$name]; reference_id='c45cfee333d140189cdc36e36d241c5e'; format='mp3';mp3_bitrate=128;latency='normal';prosody=[ordered]@{speed=1.0;volume=0}} | ConvertTo-Json -Depth 4 -Compress
 $id=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes('s2-pro|'+$body)))
 if(!$Refresh -and (Test-Path "$out/$name.mp3") -and (Test-Path "$cache/$name.sha") -and (Get-Content "$cache/$name.sha") -eq $id){continue}
 [pscustomobject]@{name=$name;id=$id;body=$body}
}
$queue | Where-Object {$_} | ForEach-Object -Parallel {
 $ErrorActionPreference='Stop'
 $task=$_;$name=$task.name; $raw="$using:cache/$name.mp3"; $clip="$using:out/$name.mp3"; $stamp="$using:cache/$name.sha"
 $headers=@{Authorization='Bearer '+$using:apiKey;model='s2-pro'}
 for($attempt=0;$attempt -lt 3;$attempt++){
  try{
   $rsp=Invoke-WebRequest -Uri 'https://api.fish.audio/v1/tts' -Method Post -ContentType 'application/json' -Body ([Text.Encoding]::UTF8.GetBytes($task.body)) -Headers $headers -MaximumRedirection 0 -SkipHttpErrorCheck -TimeoutSec 50
  }catch{throw "TTS connection failed for $name"}
  if($rsp.StatusCode -eq 200 -and $rsp.Headers.'Content-Type' -like 'audio/*' -and $rsp.Content.Length -gt 1024){break}
  if($rsp.StatusCode -notin 429,500,502,503,504 -or $attempt -eq 2){throw "TTS $name failed with HTTP $($rsp.StatusCode)"}
  Start-Sleep -Seconds (4+6*$attempt)
 }
 [IO.File]::WriteAllBytes($raw,$rsp.Content)
 & ffmpeg -v error -y -i $raw -map_metadata -1 -af 'highpass=f=75,loudnorm=I=-17:LRA=9:TP=-2' -ac 1 -ar 24000 -codec:a libmp3lame -b:a 64k "$raw.normalized.mp3"
 if($LASTEXITCODE){throw "Failed to normalize $name"}
 Copy-Item -LiteralPath "$raw.normalized.mp3" -Destination $clip -Force
 [IO.File]::WriteAllText($stamp,$task.id)
 Write-Output "Ready $name"
} -ThrottleLimit 2
