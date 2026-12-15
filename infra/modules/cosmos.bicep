// Cosmos DB for NoSQL. Free tier (one per subscription) to match the
// README's budget target. Local/key auth is disabled entirely — the API
// authenticates with its managed identity via a Cosmos SQL role assignment.
//
// Container/partition-key choices here are a best guess: packages/shared_py's
// schema isn't written yet, so revisit this once it is.
//
// `cosmosLocation` is separate from `location`: Cosmos free-tier capacity in
// canadacentral was unavailable (ServiceUnavailable on account creation,
// twice), so this account lives in a different allowed region from the rest
// of the stack. `location` is kept as its own param purely so this module's
// resourceToken matches every other module's (same naming convention,
// cross-region placement aside).
param environmentName string
param location string
param cosmosLocation string = location
param tags object = {}
param apiPrincipalId string

var resourceToken = toLower(uniqueString(subscription().id, environmentName, location))
var dataContributorRoleId = '00000000-0000-0000-0000-000000000002'

resource cosmos 'Microsoft.DocumentDB/databaseAccounts@2024-05-15' = {
  name: 'cosmos-${resourceToken}'
  location: cosmosLocation
  tags: tags
  kind: 'GlobalDocumentDB'
  properties: {
    databaseAccountOfferType: 'Standard'
    enableFreeTier: true
    disableLocalAuth: true
    consistencyPolicy: {
      defaultConsistencyLevel: 'Session'
    }
    locations: [
      {
        locationName: cosmosLocation
        failoverPriority: 0
      }
    ]
  }
}

resource database 'Microsoft.DocumentDB/databaseAccounts/sqlDatabases@2024-05-15' = {
  parent: cosmos
  name: 'interview-assistant'
  properties: {
    resource: {
      id: 'interview-assistant'
    }
  }
}

resource usersContainer 'Microsoft.DocumentDB/databaseAccounts/sqlDatabases/containers@2024-05-15' = {
  parent: database
  name: 'users'
  properties: {
    resource: {
      id: 'users'
      partitionKey: {
        paths: ['/id']
        kind: 'Hash'
      }
    }
  }
}

resource sessionsContainer 'Microsoft.DocumentDB/databaseAccounts/sqlDatabases/containers@2024-05-15' = {
  parent: database
  name: 'sessions'
  properties: {
    resource: {
      id: 'sessions'
      partitionKey: {
        paths: ['/userId']
        kind: 'Hash'
      }
    }
  }
}

resource apiRoleAssignment 'Microsoft.DocumentDB/databaseAccounts/sqlRoleAssignments@2024-05-15' = {
  parent: cosmos
  name: guid(cosmos.id, apiPrincipalId, dataContributorRoleId)
  properties: {
    principalId: apiPrincipalId
    roleDefinitionId: '${cosmos.id}/sqlRoleDefinitions/${dataContributorRoleId}'
    scope: cosmos.id
  }
}

output endpoint string = cosmos.properties.documentEndpoint
output databaseName string = database.name
