migrate(
  (app) => {
    const contracts = app.findCollectionByNameOrId('contracts')
    const clients = app.findCollectionByNameOrId('clients')

    if (!contracts.fields.getByName('client_relation')) {
      contracts.fields.add(
        new RelationField({
          name: 'client_relation',
          collectionId: clients.id,
          cascadeDelete: false,
          maxSelect: 1,
        }),
      )
      app.save(contracts)
    }
  },
  (app) => {
    const contracts = app.findCollectionByNameOrId('contracts')
    if (contracts.fields.getByName('client_relation')) {
      contracts.fields.removeByName('client_relation')
      app.save(contracts)
    }
  },
)
