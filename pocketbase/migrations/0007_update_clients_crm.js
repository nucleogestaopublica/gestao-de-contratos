migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('clients')

    if (!col.fields.getByName('relationship_status')) {
      col.fields.add(
        new SelectField({
          name: 'relationship_status',
          values: ['Lead', 'Client', 'Inactive'],
          maxSelect: 1,
        }),
      )
    }
    if (!col.fields.getByName('lead_source')) {
      col.fields.add(new TextField({ name: 'lead_source' }))
    }
    if (!col.fields.getByName('last_contact_date')) {
      col.fields.add(new DateField({ name: 'last_contact_date' }))
    }
    if (!col.fields.getByName('next_action_date')) {
      col.fields.add(new DateField({ name: 'next_action_date' }))
    }
    if (!col.fields.getByName('next_action_description')) {
      col.fields.add(new TextField({ name: 'next_action_description' }))
    }

    col.addIndex('idx_clients_relationship_status', false, 'relationship_status', '')
    col.addIndex('idx_clients_next_action_date', false, 'next_action_date', '')

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('clients')
    col.fields.removeByName('relationship_status')
    col.fields.removeByName('lead_source')
    col.fields.removeByName('last_contact_date')
    col.fields.removeByName('next_action_date')
    col.fields.removeByName('next_action_description')
    col.removeIndex('idx_clients_relationship_status')
    col.removeIndex('idx_clients_next_action_date')
    app.save(col)
  },
)
