[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding
Add-Type -AssemblyName System.Windows.Forms
$form = New-Object System.Windows.Forms.Form
$form.Text = 'SMILES insertion test - closes automatically'
$form.Width = 500
$form.Height = 180
$form.TopMost = $true
$field = New-Object System.Windows.Forms.TextBox
$field.Dock = 'Fill'
$field.Multiline = $true
$form.Controls.Add($field)
$form.Add_Shown({$form.Activate();$field.Focus();[Console]::WriteLine('READY')})
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 250
$timer.Add_Tick({if ($field.Text.Length -gt 0) { [Console]::WriteLine(($field.Text | ConvertTo-Json -Compress));$timer.Stop();$form.Close() }})
$timer.Start()
[System.Windows.Forms.Application]::Run($form)
