// Entry point for azd. Wires together the resource modules below.
// Run with `azd up`.

targetScope = 'subscription'

param environmentName string
param location string

resource rg 'Microsoft.Resources/resourceGroups@2023-07-01' = {
  name: 'rg-${environmentName}'
  location: location
}

// module monitor './modules/monitor.bicep' = { ... }
// module keyvault './modules/keyvault.bicep' = { ... }
// module cosmos './modules/cosmos.bicep' = { ... }
// module storage './modules/storage.bicep' = { ... }
// module servicebus './modules/servicebus.bicep' = { ... }
// module webpubsub './modules/webpubsub.bicep' = { ... }
// module openai './modules/openai.bicep' = { ... }
// module speech './modules/speech.bicep' = { ... }
// module containerApps './modules/container-apps.bicep' = { ... }
