import { useId } from 'react';
import { Platform } from 'react-native';

/**
 * A big button with several lines has a short, whole name of its own, and its lines are its description. Without it, whoever hears the page or
 * reads it with a tool gets every line in one run, and many tools cut that in the middle of a sentence. `button` goes on the button and `lines` on what describes it.
 */
export function useSaid(name: string): { button: { accessibilityLabel: string }; lines: { nativeID?: string } } {
  const id = `said${useId().replace(/\W/g, '')}`; if (Platform.OS !== 'web') return { button: { accessibilityLabel: name }, lines: {} };
  return { button: { accessibilityLabel: name, 'aria-describedby': id } as { accessibilityLabel: string }, lines: { nativeID: id } };
}
