<#
.SYNOPSIS
  Attribue un groupe Cognito (StudioContributors ou FlashOnly) à un compte, en le créant si besoin.

.DESCRIPTION
  À lancer par un administrateur, avec ses propres credentials AWS (profil par défaut).
  L'application ne peut jamais modifier les groupes : tout passe par ce script, la console AWS ou la CLI.
  Les groupes n'existent qu'APRÈS le déploiement du backend qui les déclare (amplify/auth/resource.ts).

  -Create : crée le compte s'il n'existe pas. Cognito envoie alors par e-mail un mot de passe
            temporaire ; la personne choisit son mot de passe à la première connexion.
  -WhatIf : affiche les commandes sans rien exécuter.

.EXAMPLE
  # Simulation
  .\scripts\cognito-groups.ps1 -Env prod -Email "prenom@exemple.fr" -Group FlashOnly -Create -WhatIf

.EXAMPLE
  # Compte existant → contributeur (à faire pour chaque compte actuel juste après le déploiement)
  .\scripts\cognito-groups.ps1 -Env prod -Email "moi@exemple.fr" -Group StudioContributors
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
  [Parameter(Mandatory = $true)][ValidateSet('prod', 'sandbox')][string]$Env,
  [Parameter(Mandatory = $true)][string]$Email,
  [Parameter(Mandatory = $true)][ValidateSet('StudioContributors', 'FlashOnly')][string]$Group,
  [switch]$Create
)

$ErrorActionPreference = 'Stop'
$region = 'eu-west-3'
$poolId = if ($Env -eq 'prod') { 'eu-west-3_r7Jz2eUmM' } else { 'eu-west-3_qzQmmVeWf' }

# Le groupe doit exister (backend déployé)
$groups = aws cognito-idp list-groups --user-pool-id $poolId --region $region --query 'Groups[].GroupName' --output text
if (-not ($groups -split '\s+' -contains $Group)) {
  throw "Le groupe '$Group' n'existe pas dans le pool $poolId : déployez d'abord le backend qui déclare les groupes."
}

# Le compte existe-t-il ? (pool usernameAttributes = email : admin-get-user accepte l'e-mail).
# Pas de list-users --filter : PowerShell 5.1 retire les guillemets internes du filtre → "Error while parsing filter".
$ErrorActionPreference = 'Continue'
$existing = aws cognito-idp admin-get-user --user-pool-id $poolId --region $region `
  --username $Email --query 'Username' --output text 2>$null
if ($LASTEXITCODE -ne 0) { $existing = $null }
$ErrorActionPreference = 'Stop'

if (-not $existing -or $existing -eq 'None') {
  if (-not $Create) { throw "Aucun compte '$Email' dans $poolId. Relancez avec -Create pour l'inviter." }
  if ($PSCmdlet.ShouldProcess($Email, "Créer le compte dans $poolId (e-mail d'invitation)")) {
    aws cognito-idp admin-create-user --user-pool-id $poolId --region $region `
      --username $Email `
      --user-attributes Name=email,Value=$Email Name=email_verified,Value=true `
      --desired-delivery-mediums EMAIL | Out-Null
    Write-Host "Compte créé : $Email (invitation envoyée par e-mail)"
  }
  $username = $Email
} else {
  $username = $existing
}

if ($PSCmdlet.ShouldProcess($Email, "Ajouter au groupe $Group")) {
  aws cognito-idp admin-add-user-to-group --user-pool-id $poolId --region $region `
    --username $username --group-name $Group
  Write-Host "$Email → $Group ($Env)"
  Write-Host 'La personne doit se déconnecter puis se reconnecter (ou « Vérifier à nouveau ») pour que le groupe soit pris en compte.'
}
