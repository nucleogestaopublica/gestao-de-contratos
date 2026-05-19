migrate((app) => {
  const col = app.findCollectionByNameOrId('contracts')
  col.addIndex('idx_contracts_client_relation', false, 'client_relation', '')
  app.save(col)
})
