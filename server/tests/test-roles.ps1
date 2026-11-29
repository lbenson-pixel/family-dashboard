$base = if ($env:API_BASE) { $env:API_BASE } else { 'http://localhost:3000/api' }
$json = 'application/json'
$script:pass = 0
$script:fail = 0

function Login([string]$email, [string]$pw) {
  $body = @{ email = $email; password = $pw } | ConvertTo-Json
  $r = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType $json -Body $body
  return @{ Authorization = "Bearer $($r.token)" }
}

function Call([string]$method, [string]$path, $headers, $body = $null) {
  $params = @{ Method = $method; Uri = "$base$path" }
  if ($headers) { $params.Headers = $headers }
  if ($body) { $params.ContentType = $json; $params.Body = ($body | ConvertTo-Json) }
  try {
    $data = Invoke-RestMethod @params
    return [pscustomobject]@{ Status = 200; Data = $data }
  } catch {
    $code = 0
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
    return [pscustomobject]@{ Status = $code; Data = $null }
  }
}

function Check([string]$label, $result, [string]$expect) {
  $ok = switch ($expect) {
    'allow' { $result.Status -eq 200 }
    'deny'  { $result.Status -eq 403 }
    'login' { $result.Status -eq 401 }
  }
  if ($ok) { $script:pass++; Write-Host "PASS  $label" -ForegroundColor Green }
  else { $script:fail++; Write-Host "FAIL  $label (expected $expect, got HTTP $($result.Status))" -ForegroundColor Red }
}

$sec = Read-Host 'Demo password (DEMO_PASSWORD from server\.env)' -AsSecureString
$pw = [System.Net.NetworkCredential]::new('', $sec).Password

try {
  $parent = Login 'alex@family.test' $pw
  $kid = Login 'sam@family.test' $pw
} catch {
  Write-Host 'Could not log in. Is the API running, and have you run npm run seed-demo-users?' -ForegroundColor Red
  return
}

# Temporary rows created by the parent
$chore  = (Call 'POST' '/chores' $parent @{ title = 'TEST chore' }).Data
$event  = (Call 'POST' '/events' $parent @{ title = 'TEST event'; starts_at = '2030-01-01 10:00:00' }).Data
$item   = (Call 'POST' '/shopping-items' $parent @{ name = 'TEST item' }).Data
$note   = (Call 'POST' '/notes' $parent @{ body = 'TEST note' }).Data
$member = (Call 'POST' '/family-members' $parent @{ name = 'TEST member' }).Data
if (-not ($chore -and $event -and $item -and $note -and $member)) {
  Write-Host 'Setup failed: the parent account could not create test rows.' -ForegroundColor Red
  return
}

Write-Host "`n--- No login ---"
Check 'No token: GET chores' (Call 'GET' '/chores' $null) 'login'

Write-Host "`n--- Child (sam@family.test) ---"
foreach ($p in '/chores', '/events', '/shopping-items', '/notes', '/family-members') {
  Check "GET $p" (Call 'GET' $p $kid) 'allow'
}
Check 'POST chore' (Call 'POST' '/chores' $kid @{ title = 'Sneaky' }) 'deny'
Check 'PUT chore is_done' (Call 'PUT' "/chores/$($chore.id)" $kid @{ is_done = $true }) 'allow'
Check 'DELETE chore' (Call 'DELETE' "/chores/$($chore.id)" $kid) 'deny'

Check 'POST event' (Call 'POST' '/events' $kid @{ title = 'Sneaky'; starts_at = '2030-02-01 10:00:00' }) 'deny'
Check 'PUT event' (Call 'PUT' "/events/$($event.id)" $kid @{ title = 'Changed'; starts_at = '2030-02-01 10:00:00' }) 'deny'
Check 'DELETE event' (Call 'DELETE' "/events/$($event.id)" $kid) 'deny'

$kidItem = Call 'POST' '/shopping-items' $kid @{ name = 'TEST child item' }
Check 'POST shopping item' $kidItem 'allow'
Check 'PUT shopping is_bought' (Call 'PUT' "/shopping-items/$($item.id)" $kid @{ is_bought = $true }) 'allow'
Check 'DELETE shopping item' (Call 'DELETE' "/shopping-items/$($item.id)" $kid) 'deny'

$kidNote = Call 'POST' '/notes' $kid @{ body = 'TEST child note'; author_id = 999999 }
Check 'POST note' $kidNote 'allow'
if ($kidNote.Data) {
  if ($kidNote.Data.author_id -ne 999999) { $script:pass++; Write-Host 'PASS  Note author comes from the login, not the request' -ForegroundColor Green }
  else { $script:fail++; Write-Host 'FAIL  Note author was taken from the request' -ForegroundColor Red }
}
Check 'PUT note' (Call 'PUT' "/notes/$($note.id)" $kid @{ body = 'Changed' }) 'deny'
Check 'DELETE note' (Call 'DELETE' "/notes/$($note.id)" $kid) 'deny'

Check 'POST family member' (Call 'POST' '/family-members' $kid @{ name = 'Intruder' }) 'deny'
Check 'PUT family member' (Call 'PUT' "/family-members/$($member.id)" $kid @{ name = 'Changed' }) 'deny'
Check 'DELETE family member' (Call 'DELETE' "/family-members/$($member.id)" $kid) 'deny'

Write-Host "`n--- Parent (alex@family.test) cleanup and permissions ---"
Check 'PUT chore (edit title)' (Call 'PUT' "/chores/$($chore.id)" $parent @{ title = 'TEST chore edited'; is_done = $false }) 'allow'
Check 'DELETE chore' (Call 'DELETE' "/chores/$($chore.id)" $parent) 'allow'
Check 'DELETE event' (Call 'DELETE' "/events/$($event.id)" $parent) 'allow'
Check 'DELETE shopping item' (Call 'DELETE' "/shopping-items/$($item.id)" $parent) 'allow'
Check 'DELETE note' (Call 'DELETE' "/notes/$($note.id)" $parent) 'allow'
Check 'DELETE family member' (Call 'DELETE' "/family-members/$($member.id)" $parent) 'allow'
if ($kidItem.Data) { Call 'DELETE' "/shopping-items/$($kidItem.Data.id)" $parent | Out-Null }
if ($kidNote.Data) { Call 'DELETE' "/notes/$($kidNote.Data.id)" $parent | Out-Null }

Write-Host "`n$($script:pass) passed, $($script:fail) failed"