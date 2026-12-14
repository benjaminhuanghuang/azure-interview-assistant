// Entry point for azd. Wires together the resource modules below.
// Run with `azd up`.

targetScope = 'subscription'

param environmentName string
param location string

var tags = {
  'azd-env-name': environmentName
}

resource rg 'Microsoft.Resources/resourceGroups@2023-07-01' = {
  name: 'rg-${environmentName}'
  location: location
  tags: tags
}

module monitor './modules/monitor.bicep' = {
  name: 'monitor'
  scope: rg
  params: {
    environmentName: environmentName
    location: location
    tags: tags
  }
}

module containerApps './modules/container-apps.bicep' = {
  name: 'container-apps'
  scope: rg
  params: {
    environmentName: environmentName
    location: location
    tags: tags
    logAnalyticsWorkspaceId: monitor.outputs.logAnalyticsWorkspaceId
  }
}

module cosmos './modules/cosmos.bicep' = {
  name: 'cosmos'
  scope: rg
  params: {
    environmentName: environmentName
    location: location
    tags: tags
    apiPrincipalId: containerApps.outputs.apiIdentityPrincipalId
  }
}

module storage './modules/storage.bicep' = {
  name: 'storage'
  scope: rg
  params: {
    environmentName: environmentName
    location: location
    tags: tags
    apiPrincipalId: containerApps.outputs.apiIdentityPrincipalId
    allowedOrigin: containerApps.outputs.WEB_BASE_URL
  }
}

output AZURE_CONTAINER_REGISTRY_ENDPOINT string = containerApps.outputs.AZURE_CONTAINER_REGISTRY_ENDPOINT
output SERVICE_API_ENDPOINT_URL string = containerApps.outputs.API_BASE_URL
output SERVICE_WEB_ENDPOINT_URL string = containerApps.outputs.WEB_BASE_URL
output COSMOS_ENDPOINT string = cosmos.outputs.endpoint
output COSMOS_DATABASE_NAME string = cosmos.outputs.databaseName
output STORAGE_ACCOUNT_NAME string = storage.outputs.accountName
