// One-off: localize the schedule-message modal (was full of English literals).
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const path = join('src', 'locales', 'en.json');
const en = JSON.parse(readFileSync(path, 'utf-8'));

en.schedule = {
  ...(en.schedule ?? {}),
  title: 'Schedule Message',
  subtitle: 'Send automatically at a chosen time',
  preview: 'Message Preview',
  voiceMessage: 'Voice message',
  chooseTime: 'Choose Delivery Time',
  in5s: 'In 5 seconds',
  quickTest: 'Quick delivery test',
  demo: 'Demo',
  in15m: 'In 15 minutes',
  shortDelay: 'Short delay',
  tonight: 'Tonight 21:00',
  eveningReminder: 'Evening reminder',
  tomorrow: 'Tomorrow 09:00',
  morningFollowUp: 'Morning follow-up',
  customDateTime: 'Custom Date & Time',
  date: 'Date',
  time: 'Time',
  confirm: 'Schedule Message',
};

writeFileSync(path, `${JSON.stringify(en, null, 2)}\n`, 'utf-8');
console.log('schedule namespace added');
