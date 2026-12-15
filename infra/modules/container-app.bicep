// One Container App: its own user-assigned identity (used for Cosmos/
// Storage RBAC, not for pulling images) and an externally-reachable
// ingress. Generic and reusable so each service in container-apps.bicep is
// one module call instead of copy-pasted boilerplate — adding the
// `pipeline` service in a later phase means one more call here, not a
// third near-duplicate resource block.
//
// No registry/AcrPull wiring: images are public on GitHub Container
// Registry (ghcr.io), so Container Apps pulls them with no credentials at
// all — see docs/architecture.md's deployment roadmap for why.
param name string
param location string
param tags object = {}
param serviceName string
param containerAppsEnvironmentId string
param targetPort int
param minReplicas int = 0
param maxReplicas int = 3
param image string = 'mcr.microsoft.com/azuredocs/containerapps-helloworld:latest'

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'id-${name}'
  location: location
  tags: tags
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
}

output identityPrincipalId string = identity.properties.principalId
output baseUrl string = 'https://${containerApp.properties.configuration.ingress.fqdn}'
