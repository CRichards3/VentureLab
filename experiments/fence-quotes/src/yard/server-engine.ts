/** The part of the app the local server needs. Built to dist/engine.mjs so both sides use the same maths. */
export { makeLead, publicSupplier, leadEmail } from './leads';
export { demoLeads, demoSuppliers } from './suppliers';
export { LEAD_STATUS } from './model';
