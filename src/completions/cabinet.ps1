# cabinet: autocompletado para PowerShell
Register-ArgumentCompleter -Native -CommandName cabinet -ScriptBlock {
    param($wordToComplete, $commandAst, $cursorPosition)
    $words = @($commandAst.CommandElements | Select-Object -Skip 1 | ForEach-Object { $_.ToString() })
    if ($wordToComplete -ne '' -and $words.Count -gt 0) {
        $words = @($words | Select-Object -First ($words.Count - 1))
    }
    $out = @(cabinet __complete @words "@$wordToComplete" 2>$null)
    if ($out.Count -gt 0 -and $out[0] -eq ':files') { return }
    foreach ($line in $out) {
        if (-not $line) { continue }
        $parts = $line -split "`t", 2
        $description = if ($parts.Count -gt 1) { $parts[1] } else { $parts[0] }
        [System.Management.Automation.CompletionResult]::new($parts[0], $parts[0], 'ParameterValue', $description)
    }
}
