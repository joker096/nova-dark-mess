$path = "F:\AISTUDIO\nova-dark-messenger\src\lib\ui\NovaMessage.tsx"
$content = Get-Content $path -Raw

$old = @"
function getChatThemeGradient(theme: 'default' | 'sapphire' | 'amethyst' | 'emerald') {
  const gradients: Record<string, { from: string; to: string }> = {
    default: { from: 'var(--nova-chat-theme-default-from)', to: 'var(--nova-chat-theme-default-to)' },
    sapphire: { from: 'var(--nova-chat-theme-sapphire-from)', to: 'var(--nova-chat-theme-sapphire-to)' },
    amethyst: { from: 'var(--nova-chat-theme-amethyst-from)', to: 'var(--nova-chat-theme-amethyst-to)' },
    emerald: { from: 'var(--nova-chat-theme-emerald-from)', to: 'var(--nova-chat-theme-emerald-to)' },
  };
  return gradients[theme] || gradients.default;
}
"@

$new = @"
const CHAT_THEME_GRADIENTS: Record<string, { from: string; to: string }> = {
  default: { from: 'var(--nova-chat-theme-default-from)', to: 'var(--nova-chat-theme-default-to)' },
  sapphire: { from: 'var(--nova-chat-theme-sapphire-from)', to: 'var(--nova-chat-theme-sapphire-to)' },
  amethyst: { from: 'var(--nova-chat-theme-amethyst-from)', to: 'var(--nova-chat-theme-amethyst-to)' },
  emerald: { from: 'var(--nova-chat-theme-emerald-from)', to: 'var(--nova-chat-theme-emerald-to)' },
};

function getChatThemeGradient(theme: 'default' | 'sapphire' | 'amethyst' | 'emerald') {
  return CHAT_THEME_GRADIENTS[theme] || CHAT_THEME_GRADIENTS.default;
}
"@

$content = $content -replace [regex]::Escape($old), $new
Set-Content $path $content
Write-Host "Done"