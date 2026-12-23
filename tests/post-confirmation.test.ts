// Trigger Cognito post-confirmation : inscription → FlashOnly, rien d'autre.
// Lancer : npm run test:backend
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { handler } from '../amplify/functions/post-confirmation/handler';
import { FLASH_ONLY_GROUP } from '../amplify/auth/groups';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const event = (triggerSource: string): any => ({
  triggerSource, userPoolId: 'eu-west-3_pool', userName: 'user-123', request: {}, response: {},
});
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const run = (e: any) => (handler as any)(e, {}, () => {});

describe('postConfirmation', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let send: any;
  beforeEach(() => {
    process.env['GROUP_NAME'] = FLASH_ONLY_GROUP;
    send = mock.method(CognitoIdentityProviderClient.prototype, 'send', async () => ({}));
  });
  afterEach(() => mock.restoreAll());

  it('inscription confirmée → ajout au groupe FlashOnly', async () => {
    const e = event('PostConfirmation_ConfirmSignUp');
    assert.equal(await run(e), e);
    assert.equal(send.mock.callCount(), 1);
    assert.deepEqual(send.mock.calls[0].arguments[0].input, {
      GroupName: FLASH_ONLY_GROUP, UserPoolId: 'eu-west-3_pool', Username: 'user-123',
    });
  });

  it('mot de passe oublié confirmé → aucun changement de groupe', async () => {
    await run(event('PostConfirmation_ConfirmForgotPassword'));
    assert.equal(send.mock.callCount(), 0);
  });

  it('échec Cognito → la confirmation aboutit quand même', async () => {
    send.mock.mockImplementation(async () => { throw new Error('boom'); });
    const e = event('PostConfirmation_ConfirmSignUp');
    assert.equal(await run(e), e);
  });
});
