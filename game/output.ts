// Sends to the terminal without waiting for it: `process.stdout` stands still
// until all is read, and the flight and the keys with it.

import { write } from "node:fs";

const STDOUT = 1;
/** When to try again, in milliseconds, where the terminal takes nothing now. */
const AGAIN = 4;

type Write = (bytes: Uint8Array, from: number, done: (problem: NodeJS.ErrnoException | null, sent: number) => void) => void;

const toTerminal: Write = (bytes, from, done) => write(STDOUT, bytes, from, bytes.length - from, null, done);

export class Output {
  private readonly waiting: Uint8Array[] = [];
  private sending = false;
  private whenSent: (() => void) | undefined;

  constructor(private readonly write: Write = toTerminal) {}

  /** The terminal has not read all yet: another picture would only wait. */
  get isBehind(): boolean {
    return this.sending;
  }

  /** Sends it after all before it. */
  send(what: Uint8Array | string): void {
    this.waiting.push(typeof what === "string" ? new TextEncoder().encode(what) : what);
    if (!this.sending) this.next();
  }

  /** Calls `then` once all is sent. */
  after(then: () => void): void {
    if (this.sending) this.whenSent = then;
    else then();
  }

  private next(): void {
    const bytes = this.waiting.shift();
    this.sending = bytes !== undefined;
    if (bytes) this.push(bytes, 0);
    else this.whenSent?.();
  }

  private push(bytes: Uint8Array, from: number): void {
    this.write(bytes, from, (problem, sent) => {
      if (problem?.code === "EAGAIN") return void setTimeout(() => this.push(bytes, from), AGAIN);
      // Where the terminal is gone, so is what was meant for it.
      if (problem || from + sent >= bytes.length) return this.next();
      this.push(bytes, from + sent);
    });
  }
}
