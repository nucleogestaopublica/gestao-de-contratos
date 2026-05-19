migrate((app) => {
  const col = app.findCollectionByNameOrId('clients')
  col.fields.add(
    new SelectField({
      name: 'relationship_status',
      values: ['Ativo', 'Prospecção', 'Inativo'],
      maxSelect: 1,
    }),
  )
  app.save(col)
})
