// The one place every view gets its data from. A view calls these functions and nothing
// else. Today they answer from invented data. They will answer from the server, and later
// from a copy kept on the device, without any view changing.
import * as demo from './demo.ts';
import type { Action, Card, MainView, Outcome, Show, Status, Thread } from './types.ts';

export type * from './types.ts';

export function mainView(show: Show): Promise<MainView> {
	return demo.mainView(show);
}

export function thread(id: string): Promise<Thread | null> {
	return demo.thread(id);
}

export function card(id: string): Promise<Card | null> {
	return demo.card(id);
}

export function act(action: Action): Promise<Outcome> {
	return demo.act(action);
}

export function status(): Promise<Status> {
	return demo.status();
}
