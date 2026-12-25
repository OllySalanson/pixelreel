/**
 * A promise that nobody caught ends the program: with one copy of the service, that is every reel being written, and every visitor turned away until
 * another copy is up. Each is a fault to mend, so each is said in the log ("NOBODY CAUGHT"), and the service goes on. An error thrown where nothing can
 * be known of what it left half done still ends it, as before.
 */
export function netUnder(program, log) {
  program.on('unhandledRejection', (err) => log(`NOBODY CAUGHT: ${err?.stack ?? err}`));
}
