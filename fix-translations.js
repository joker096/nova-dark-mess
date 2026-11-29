const fs = require('fs');
const content = fs.readFileSync('src/components/chat/MessageBubble.tsx', 'utf8');
const updated = content.replace(/t\('chat\.translation', 'Translation'\)/g, "t('chat.translation', { defaultValue: 'Translation' })");
fs.writeFileSync('src/components/chat/MessageBubble.tsx', updated);
console.log('Fixed translation calls');