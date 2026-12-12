param(
  [string]$ImagePath = "public/clutch/v1/felix-arena.png"
)

Add-Type -AssemblyName System.Drawing

$resolvedPath = (Resolve-Path -LiteralPath $ImagePath).Path
$source = [System.Drawing.Bitmap]::new($resolvedPath)
$bitmap = [System.Drawing.Bitmap]::new($source.Width, $source.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.DrawImageUnscaled($source, 0, 0)
$graphics.Dispose()
$source.Dispose()

$visited = [bool[,]]::new($bitmap.Width, $bitmap.Height)
$queue = [System.Collections.Generic.Queue[System.Drawing.Point]]::new()

function Test-BackdropPixel([System.Drawing.Color]$color) {
  $maximum = [Math]::Max($color.R, [Math]::Max($color.G, $color.B))
  $minimum = [Math]::Min($color.R, [Math]::Min($color.G, $color.B))
  return $minimum -ge 180 -and ($maximum - $minimum) -le 24
}

function Add-BackdropCandidate([int]$x, [int]$y) {
  if ($x -lt 0 -or $x -ge $bitmap.Width -or $y -lt 0 -or $y -ge $bitmap.Height -or $visited[$x, $y]) {
    return
  }

  $visited[$x, $y] = $true
  if (Test-BackdropPixel $bitmap.GetPixel($x, $y)) {
    $queue.Enqueue([System.Drawing.Point]::new($x, $y))
  }
}

for ($x = 0; $x -lt $bitmap.Width; $x++) {
  Add-BackdropCandidate $x 0
  Add-BackdropCandidate $x ($bitmap.Height - 1)
}

for ($y = 0; $y -lt $bitmap.Height; $y++) {
  Add-BackdropCandidate 0 $y
  Add-BackdropCandidate ($bitmap.Width - 1) $y
}

while ($queue.Count -gt 0) {
  $point = $queue.Dequeue()
  $bitmap.SetPixel($point.X, $point.Y, [System.Drawing.Color]::Transparent)
  Add-BackdropCandidate ($point.X - 1) $point.Y
  Add-BackdropCandidate ($point.X + 1) $point.Y
  Add-BackdropCandidate $point.X ($point.Y - 1)
  Add-BackdropCandidate $point.X ($point.Y + 1)
}

$temporaryPath = "$resolvedPath.cleaned.png"
$bitmap.Save($temporaryPath, [System.Drawing.Imaging.ImageFormat]::Png)
$bitmap.Dispose()
Move-Item -LiteralPath $temporaryPath -Destination $resolvedPath -Force
