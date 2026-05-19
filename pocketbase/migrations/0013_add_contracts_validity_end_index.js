migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('contracts')
    col.addIndex('idx_contracts_validity_end', false, 'validity_end', '')
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('contracts')
    col.removeIndex('idx_contracts_validity_end')
    app.save(col)
  },
)
