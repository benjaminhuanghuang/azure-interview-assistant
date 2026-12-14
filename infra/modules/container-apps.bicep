// ACR + ACA environment, shared by every service. Each Container App
// itself is defined once, generically, in ./container-app.bicep and called
// below per service — see that file for why.
param environmentName string
param location string
param tags object = {}
param logAnalyticsWorkspaceId string

var resourceToken = toLower(uniqueString(subscription().id, environmentName, location))

resource logAnalyticsWorkspace 'Microsoft.OperationalInsights/workspaces@2023-09-01' existing = {
  name: last(split(logAnalyticsWorkspaceId, '/'))
}

resource containerRegistry 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: 'acr${resourceToken}'
  location: location
  tags: tags
  sku: {
    name: 'Basic'
  }
  properties: {
    adminUserEnabled: false
  }
}

resource containerAppsEnvironment 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: 'cae-${resourceToken}'
  location: location
  tags: tags
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logAnalyticsWorkspace.properties.customerId
        sharedKey: logAnalyticsWorkspace.listKeys().primarySharedKey
      }
    }
  }
}

module api './container-app.bicep' = {
  name: 'container-app-api'
  params: {
    name: 'ca-api-${resourceToken}'
    location: location
    tags: tags
    serviceName: 'api'
    containerAppsEnvironmentId: containerAppsEnvironment.id
    containerRegistryId: containerRegistry.id
    containerRegistryLoginServer: containerRegistry.properties.loginServer
    targetPort: 8000
    minReplicas: 0
  }
}

module web './container-app.bicep' = {
  name: 'container-app-web'
  params: {
    name: 'ca-web-${resourceToken}'
    location: location
    tags: tags
    serviceName: 'web'
    containerAppsEnvironmentId: containerAppsEnvironment.id
    containerRegistryId: containerRegistry.id
    containerRegistryLoginServer: containerRegistry.properties.loginServer
    targetPort: 3000
    minReplicas: 0
  }
}

output AZURE_CONTAINER_REGISTRY_ENDPOINT string = containerRegistry.properties.loginServer
output apiIdentityPrincipalId string = api.outputs.identityPrincipalId
output webIdentityPrincipalId string = web.outputs.identityPrincipalId
output API_BASE_URL string = api.outputs.baseUrl
output WEB_BASE_URL string = web.outputs.baseUrl
