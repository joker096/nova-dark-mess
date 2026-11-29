$path = "F:\AISTUDIO\nova-dark-messenger\src\components\ChatScreen.tsx"
$content = Get-Content $path -Raw

$oldText = @"
)}
    </div>
  };
"@

$newText = @"
)}

        {/* Chat Theme Picker */}
        <ChatThemePicker
          theme={chatTheme}
          onThemeChange={setChatTheme}
          isOpen={isThemePickerOpen}
          onClose={() => setIsThemePickerOpen(false)}
          anchorRef={themePickerAnchorRef}
          position="bottom"
        />
    </div>
  };
"@

$content = $content -replace [regex]::Escape($oldText), $newText
Set-Content $path $content
Write-Host "Done"