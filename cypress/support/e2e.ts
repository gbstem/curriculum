// Import commands.js using ES2015 syntax:
import './commands';

import installLogsCollector from 'cypress-terminal-report/src/installLogsCollector';
installLogsCollector();

beforeEach(() => {
  // Ensure we're testing against an emulator, not the live site.
  const firestoreHost = Cypress.expose('FIRESTORE_EMULATOR_HOST');
  if (!firestoreHost) {
    throw new Error(
      'Cypress tests use an emulator, but FIRESTORE_EMULATOR_HOST is not defined in your environment'
    );
  }
});

// Every test fails if the Content-Security-Policy blocks anything a page tries to load or run.
// A test that provokes a violation on purpose calls cy.expectCspViolation. Specs must not import
// this file: each is bundled separately, so they would get their own copy of these lists.
const cspViolations: string[] = [];
const expectedCspViolations: RegExp[] = [];

Cypress.Commands.add('expectCspViolation', (pattern: RegExp) => {
  cy.then(() => expectedCspViolations.push(pattern));
});

Cypress.Commands.add('cspViolations', () => cy.wrap(cspViolations, { log: false }));

Cypress.on('window:before:load', (win) => {
  win.document.addEventListener('securitypolicyviolation', (e) => {
    cspViolations.push(
      `${e.effectiveDirective} blocked ${e.blockedURI || 'inline'} on ${e.documentURI}`
    );
  });
});

beforeEach(() => {
  cspViolations.length = 0;
  expectedCspViolations.length = 0;
});

afterEach(() => {
  cy.wrap(null, { log: false }).then(() => {
    const unexpected = cspViolations.filter((v) => !expectedCspViolations.some((p) => p.test(v)));
    expect(unexpected, 'Content-Security-Policy violations').to.deep.equal([]);
  });
});
