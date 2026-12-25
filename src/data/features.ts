import type { ImageMetadata } from 'astro';
import type { IconName } from '../components/icons';
import automation from '../assets/shots/automation.webp';
import confirm from '../assets/shots/confirm-gpu.webp';
import details from '../assets/shots/details.webp';
import info from '../assets/shots/info.webp';
import lighting from '../assets/shots/lighting.webp';
import panel from '../assets/shots/panel.webp';
import silent from '../assets/shots/panel-silent.webp';

export interface Feature { id: string; icon: IconName; title: string; text: string; facts: [string, string][]; shot: ImageMetadata; alt: string }
export const FEATURES: Feature[] = [
  { id: 'modes', icon: 'fan', title: 'Fan modes', text: 'Silent for a quiet room, Turbo for a long render. The power mode of Windows follows along.', facts: [['Modes', 'Silent, Balanced, Turbo'], ['Switch', 'Fn + F5, or the panel'], ['On battery and plugged in', 'Remembered separately']], shot: silent, alt: 'The panel with the Silent fan mode selected' },
  { id: 'curves', icon: 'gauge', title: 'Fan curves', text: 'Drag eight points for each fan, for every mode. The part below the firmware’s own minimum is marked and cannot be used.', facts: [['Points', '8 for each fan, 30 to 100 °C'], ['Fans', 'Processor and graphics, together or apart'], ['Back to factory', 'One click']], shot: details, alt: 'Details with the fan curve editor' },
  { id: 'graphics', icon: 'card', title: 'Graphics', text: 'Turn the graphics card off for a longer battery life, or connect the display straight to it for games. Save your work before you switch.', facts: [['Modes', 'Eco, Standard, Ultimate'], ['Eco', 'Can close apps that use the card'], ['Ultimate', 'After a restart']], shot: confirm, alt: 'The question before the graphics card is turned off' },
  { id: 'screen', icon: 'screen', title: 'Screen', text: 'Pick a refresh rate your built-in screen supports, and overdrive for faster pixels.', facts: [['Rates', 'The ones your display reports'], ['Overdrive', 'On or off'], ['On unplug', 'Can drop to the lowest rate']], shot: panel, alt: 'The panel with refresh rate and overdrive' },
  { id: 'battery', icon: 'battery', title: 'Battery care', text: 'Hold the charge at 60 or 80% when you are plugged in all day, and see how much of the first capacity is left.', facts: [['Charge limit', '60, 80 or 100%'], ['Health', 'Full capacity against design capacity'], ['Status', 'Charging, on hold, low']], shot: info, alt: 'Battery level, health and capacity' },
  { id: 'lights', icon: 'keyboard', title: 'Keyboard light', text: 'Choose an effect, its colour and its speed where the keyboard supports it. Brightness is set on its own.', facts: [['Effects', 'Static, Breathe, Cycle, Rainbow'], ['Colours', '10, or any other'], ['Speeds', 'Slow, Medium, Fast']], shot: lighting, alt: 'Keyboard light with its effects and colours' },
  { id: 'power', icon: 'plug', title: 'Power automation', text: 'Battery and charger each keep their own fan mode. Refresh rate and graphics can switch with the charger too.', facts: [['Fan mode', 'For each power source'], ['Refresh rate', 'If you want'], ['Graphics card off on battery', 'If you want. It asks each time']], shot: automation, alt: 'What happens on plug and unplug' },
  { id: 'cap', icon: 'power', title: 'Power cap', text: 'Cap the sustained power for a cooler and quieter laptop. A cap only ever lowers the limit.', facts: [['Caps', '45, 35 or 25 W'], ['For', 'Each fan mode'], ['Off', 'Back to the laptop’s own limit']], shot: details, alt: 'The power limit in Details' },
];
/** What each key of the laptop does. */
export const KEYS: [string, string][] = [
  ['M4', 'Shows or hides the panel'],
  ['M3', 'Turns the microphone on or off'],
  ['Fn + F5', 'Next fan mode'],
  ['Fn + F4', 'Next lighting effect'],
  ['Ctrl + Shift + F12', 'The panel, from any keyboard'],
  ['Ctrl + Shift + F5', 'Next fan mode, from any keyboard'],
];
