<#
  build.ps1 - assembles the served index.html from the sources in src/.

  GitHub Pages serves index.html from the repository root as one self-contained
  file (no requests, works without JavaScript via #archiv). The sources live in
  src/ split by kind; this script stitches them back together.

  src/index.template.html   page skeleton (head, meta, JSON-LD, header, overlay)
  src/css/site.css          all styles
  src/articles/<key>.html   one <details class="arch-person"> block per person,
                            shared.html = Pruseciky (always last)
  src/footer.html           footer incl. the revision log (.ab-log)
  src/js/data.js            PERSONS, THEMES, FACTS, ORDER, ERAS, EVENTS
  src/js/app.js             rendering, search filter, article modal

  A line consisting only of  <!-- @include path -->  in the template is replaced
  by the contents of src/path, byte for byte.

  Usage (from the repo root):
    powershell -ExecutionPolicy Bypass -File tools\build.ps1          build + checks
    powershell -ExecutionPolicy Bypass -File tools\build.ps1 -Check   only verify that
                                                   index.html matches the sources
  Never edit the root index.html by hand: the next build overwrites it.
#>
param([switch]$Check)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$src  = Join-Path $root 'src'
$out  = Join-Path $root 'index.html'
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Read-Src([string]$rel) {
  $p = Join-Path $src $rel
  if (-not (Test-Path -LiteralPath $p)) { throw "Missing include: src/$rel" }
  $t = [IO.File]::ReadAllText($p, $utf8)
  if ($t.Contains("`r")) { throw "CRLF line endings in src/$rel - save it with LF" }
  if (-not $t.EndsWith("`n")) { $t += "`n" }
  return $t
}

# ---------- assemble ----------
$template = Read-Src 'index.template.html'
$includes = New-Object System.Collections.Generic.List[string]
$html = [regex]::Replace($template, '(?m)^<!-- @include (\S+) -->\n', {
  param($m)
  $includes.Add($m.Groups[1].Value)
  Read-Src $m.Groups[1].Value
})

# ---------- checks ----------
$errors = New-Object System.Collections.Generic.List[string]
$data = Read-Src 'js/data.js'

# every article file in src/articles must be included exactly once
$artFiles = Get-ChildItem (Join-Path $src 'articles') -Filter *.html | ForEach-Object { "articles/$($_.Name)" }
foreach ($f in $artFiles) {
  $n = @($includes | Where-Object { $_ -eq $f }).Count
  if ($n -ne 1) { $errors.Add("$f is included $n times in the template (expected 1)") }
}

# EVENTS ids == archive articles
$evIds  = @([regex]::Matches($data, '\{id:"([^"]+)"') | ForEach-Object { $_.Groups[1].Value })
$artIds = @([regex]::Matches($html, '<article class="artsrc" id="art-([^"]+)"') | ForEach-Object { $_.Groups[1].Value })
$noArt = @($evIds | Where-Object { $artIds -notcontains $_ })
$noEv  = @($artIds | Where-Object { $evIds -notcontains $_ })
if ($noArt.Count) { $errors.Add("Events without an article: $($noArt -join ', ')") }
if ($noEv.Count)  { $errors.Add("Articles without an event: $($noEv -join ', ')") }
$dupEv = @($evIds | Group-Object | Where-Object Count -gt 1 | ForEach-Object Name)
if ($dupEv.Count) { $errors.Add("Duplicate event ids: $($dupEv -join ', ')") }

# PERSONS: unique colours, ORDER alphabetical by surname (Czech collation)
$persons = @{}
foreach ($m in [regex]::Matches($data, '(?m)^\s{4}(\w+):\{\s*name:"([^"]+)",surname:"([^"]+)",color:"(#[0-9A-Fa-f]{6})"')) {
  $persons[$m.Groups[1].Value] = [pscustomobject]@{ name = $m.Groups[2].Value; surname = $m.Groups[3].Value; color = $m.Groups[4].Value.ToUpper() }
}
$dupCol = @($persons.Values | Group-Object color | Where-Object Count -gt 1 | ForEach-Object Name)
if ($dupCol.Count) { $errors.Add("Colours used by more than one person: $($dupCol -join ', ')") }

$orderMatch = [regex]::Match($data, 'var ORDER=\[([^\]]*)\]')
$order = @([regex]::Matches($orderMatch.Groups[1].Value, '"(\w+)"') | ForEach-Object { $_.Groups[1].Value })
$missing = @($persons.Keys | Where-Object { $order -notcontains $_ })
if ($missing.Count) { $errors.Add("Persons missing from ORDER: $($missing -join ', ')") }
$cmp = [Globalization.CultureInfo]::GetCultureInfo('cs-CZ').CompareInfo
for ($i = 1; $i -lt $order.Count; $i++) {
  $a = $persons[$order[$i-1]]; $b = $persons[$order[$i]]
  if (-not $a -or -not $b) { continue }
  $c = $cmp.Compare($a.surname, $b.surname)
  if ($c -eq 0) { $c = $cmp.Compare($a.name, $b.name) }
  if ($c -gt 0) { $errors.Add("ORDER is not alphabetical: $($a.name) before $($b.name)") }
}

# archive blocks follow ORDER, shared block last
$archOrder = @($includes | Where-Object { $_ -like 'articles/*' } | ForEach-Object { [IO.Path]::GetFileNameWithoutExtension($_) })
$expected  = @($order) + 'shared'
if (($archOrder -join ',') -ne ($expected -join ',')) {
  $errors.Add("Archive include order differs from ORDER (+ shared last):`n    template: $($archOrder -join ',')`n    ORDER:    $($expected -join ',')")
}

# counts shown in the page match the data
$nEv = $evIds.Count; $nP = $persons.Count
# (escaped: Windows PowerShell 5.1 reads this BOM-less file as ANSI, keep it ASCII)
$heading = 'v' + [char]0x161 + 'ech ' + $nEv + ' ' + [char]0x10D + 'l' + [char]0xE1 + 'nk' + [char]0x16F   # "vsech N clanku" with diacritics
if (-not $html.Contains($heading)) { $errors.Add("Archive heading does not say 'vsech $nEv clanku' (all $nEv articles)") }

# ---------- result ----------
Write-Host ("{0} persons, {1} events, {2} articles, {3} includes" -f $nP, $nEv, $artIds.Count, $includes.Count)
foreach ($e in $errors) { Write-Host "CHECK FAILED: $e" -ForegroundColor Red }

if ($Check) {
  $cur = if (Test-Path $out) { [IO.File]::ReadAllText($out, $utf8) } else { '' }
  if ($cur -ceq $html) { Write-Host 'index.html is up to date with src/.' -ForegroundColor Green }
  else { Write-Host 'index.html differs from src/ - run tools\build.ps1 (or someone edited index.html by hand).' -ForegroundColor Yellow; exit 1 }
  if ($errors.Count) { exit 1 }
  exit 0
}

if ($errors.Count) { Write-Host 'index.html NOT written.' -ForegroundColor Red; exit 1 }
[IO.File]::WriteAllText($out, $html, $utf8)
Write-Host ("Wrote index.html ({0:N0} bytes)." -f $utf8.GetByteCount($html)) -ForegroundColor Green
