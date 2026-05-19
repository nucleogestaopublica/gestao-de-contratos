migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('clients')

    if (!col.fields.getByName('url')) {
      col.fields.add(new TextField({ name: 'url' }))
    }
    if (!col.fields.getByName('summary')) {
      col.fields.add(new TextField({ name: 'summary' }))
    }
    if (!col.fields.getByName('contact_role')) {
      col.fields.add(new TextField({ name: 'contact_role' }))
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('clients')
    col.fields.removeByName('url')
    col.fields.removeByName('summary')
    col.fields.removeByName('contact_role')
    app.save(col)
  },
)
