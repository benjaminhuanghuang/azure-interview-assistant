// One Container App: its own user-assigned identity (least privilege,
// scoped to this service only), an AcrPull grant on that identity, and an
// externally-reachable ingress. Generic and reusable so each service in
// container-apps.bicep is one module call instead of copy-pasted
// boilerplate — adding the `pipeline` service in a later phase means one
// more call here, not a third near-duplicate resource block.
param name string
param location string
param tags object = {}
param serviceName string
param containerAppsEnvironmentId string
param containerRegistryId string
param containerRegistryLoginServer string
param targetPort int
param minReplicas int = 0
param maxReplicas int = 3
param image string = 'mcr.microsoft.com/azuredocs/containerapps-helloworld:latest'

var acrPullRoleId = subscriptionResourceId(
  'Microsoft.Authorization/roleDefinitions',
  '7f951dda-4ed3-4680-a7ca-43fe172d538d'
)

resource containerRegistry 'Microsoft.ContainerRegistry/registries@2023-07-01' existing = {
  name: last(split(containerRegistryId, '/'))
}

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'id-${name}'
  location: location
  tags: tags
}

resource acrPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(containerRegistry.id, identity.id, 'AcrPull')
  scope: containerRegistry
  properties: {
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: acrPullRoleId
  }
}

resource containerApp 'Microsoft.App/containerApps@2024-03-01' = {
  name: name
  location: location
  tags: union(tags, { 'azd-service-name': serviceName })
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${identity.id}': {}
    }
  }
  properties: {
    managedEnvironmentId: containerAppsEnvironmentId
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: true
        targetPort: targetPort
      }
      registries: [
        {
          server: containerRegistryLoginServer
          identity: identity.id
        }
      ]
    }
    template: {
      containers: [
        {
          name: serviceName
          image: image
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
        }
      ]
      scale: {
        minReplicas: minReplicas
        maxReplicas: maxReplicas
      }
    }
  }
  dependsOn: [
    acrPull
  ]
}

output identityPrincipalId string = identity.properties.principalId
output baseUrl string = 'https://${containerApp.properties.configuration.ingress.fqdn}'
