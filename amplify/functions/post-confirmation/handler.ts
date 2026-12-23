import type { PostConfirmationTriggerHandler } from 'aws-lambda';
import {
  AdminAddUserToGroupCommand,
  CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';

const client = new CognitoIdentityProviderClient();

/**
 * Inscription confirmée → groupe FlashOnly (profil par défaut).
 * Seulement à l'inscription : la confirmation d'un « mot de passe oublié » déclenche aussi
 * ce trigger (PostConfirmation_ConfirmForgotPassword) et ne doit rien changer.
 * Un échec est journalisé sans bloquer la connexion : le compte arrive alors sur
 * « accès en attente » et un admin l'ajoute à la main.
 */
export const handler: PostConfirmationTriggerHandler = async (event) => {
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') return event;

  try {
    await client.send(new AdminAddUserToGroupCommand({
      GroupName:  process.env['GROUP_NAME'],
      UserPoolId: event.userPoolId,
      Username:   event.userName,
    }));
    console.log(`[postConfirmation] ${event.userName} → ${process.env['GROUP_NAME']}`);
  } catch (err) {
    console.error('[postConfirmation] ajout au groupe impossible :', err);
  }
  return event;
};
