// A second page that comes after the pen was closed, three pages, and Escape pressed twice.
process.env.KIT_BRAKE_MS = '540000'; process.env.PEN = 'l-box,l-box-again,l-reelie,l-reelie-again,t-three,t-escape-twice'; await import('./pen.mjs');
