// Implements TEST_PLAN.md: security response headers. cypress/support/e2e.ts also fails any test
// in the suite that triggers a Content-Security-Policy violation.

describe('Security headers', () => {
  it('sends the policies on pages, redirects and static files', () => {
    cy.request({ url: '/login' }).then(({ headers }) => {
      expect(headers['content-security-policy']).to.match(
        /script-src 'nonce-[^']+' 'strict-dynamic'/
      );
      expect(headers['permissions-policy']).to.contain('camera=()');
      expect(headers['referrer-policy']).to.equal('strict-origin-when-cross-origin');
      expect(headers['x-content-type-options']).to.equal('nosniff');
    });
    cy.request({ url: '/cs', followRedirect: false })
      .its('headers')
      .should('have.property', 'content-security-policy');
    cy.request('/images/penguin.png')
      .its('headers')
      .should('have.property', 'x-content-type-options', 'nosniff');
  });

  it('nonces every script, including on the not-found page', () => {
    cy.signedInSession('editor');
    for (const url of ['/', '/cs/scratch1A', '/no/such/page/here']) {
      cy.request({ url, failOnStatusCode: false }).then(({ headers, body }) => {
        const nonce = /'nonce-([^']+)'/.exec(String(headers['content-security-policy']))![1];
        const scripts = String(body).match(/<script\b[^>]*>/g)!;
        for (const script of scripts) expect(script).to.contain(`nonce="${nonce}"`);
      });
    }
  });

  it('blocks an injected inline event handler', () => {
    // Chrome can report the blocked handler more than once, and at any time after this.
    cy.expectCspViolation(/^script-src-attr /);
    cy.signedInSession('editor');
    cy.visit('/');
    cy.get('h1').should('contain', 'Choose a Curriculum Track');
    cy.window().then((win) => {
      const img = win.document.createElement('img');
      img.setAttribute('onerror', 'window.__injected = true');
      img.src = '/images/does-not-exist.png';
      win.document.body.appendChild(img);
    });
    cy.cspViolations().should((violations) => {
      expect(violations.join()).to.contain('script-src-attr');
    });
    cy.window().should('not.have.property', '__injected');
  });

  it('lets a lesson preview use a remote image, Scratch blocks and the editor tools', () => {
    cy.signedInSession('editor');
    // Stubbed so the test doesn't depend on another site; the browser still applies img-src.
    cy.intercept('https://images.example.org/diagram.png', {
      statusCode: 200,
      headers: { 'content-type': 'image/svg+xml' },
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>',
    }).as('image');
    cy.visit('/cs/scratch1A');
    cy.contains('button', 'Add New Lesson').click();
    cy.get('#content-textarea').type(
      '![diagram](https://images.example.org/diagram.png)\n\n```scratch\nwhen green flag clicked\n```',
      { parseSpecialCharSequences: true }
    );
    cy.wait('@image');
    cy.get('[data-testid="editor-preview"] img[alt="diagram"]')
      .its('0.naturalWidth')
      .should('be.greaterThan', 0);
    cy.get('[data-testid="editor-preview"] svg').should('be.visible');
    cy.get('[aria-label="Insert code block"]').click();
    cy.get('[data-testid="code-block-modal"]').should('be.visible');
  });
});
