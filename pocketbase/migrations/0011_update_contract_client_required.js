migrate((app) => {
  const col = app.findCollectionByNameOrId('contracts')
  col.fields.add(
    new RelationField({
      name: 'client_relation',
      collectionId: app.findCollectionByNameOrId('clients').id,
      cascadeDelete: false,
      required: true,
      maxSelect: 1,
    }),
  )
  app.save(col)
})
