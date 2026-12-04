declare namespace Cypress {
  interface Chainable<_Subject = any> {
    signedInSession(role: string): Chainable<any>;
    signOutViaUi(): Chainable<any>;
    deleteLessonIfExists(coursePath: string, lessonNumber: string): Chainable<any>;
    expectCspViolation(pattern: RegExp): Chainable<void>;
    cspViolations(): Chainable<string[]>;
    captureConfirms(answer?: boolean | (() => boolean)): Chainable<string[]>;
  }
}
