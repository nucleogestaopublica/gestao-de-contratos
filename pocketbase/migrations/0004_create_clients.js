migrate(
  (app) => {
    const collection = new Collection({
      name: 'clients',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'legal_name', type: 'text' },
        {
          name: 'type',
          type: 'select',
          required: true,
          values: ['Client', 'Partner'],
          maxSelect: 1,
        },
        { name: 'tax_id', type: 'text' },
        { name: 'email', type: 'email' },
        { name: 'phone', type: 'text' },
        { name: 'contact_person', type: 'text' },
        { name: 'address', type: 'text' },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['Active', 'Inactive'],
          maxSelect: 1,
        },
        { name: 'notes', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_clients_type ON clients (type)',
        'CREATE INDEX idx_clients_status ON clients (status)',
        'CREATE INDEX idx_clients_tax_id ON clients (tax_id)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('clients')
    app.delete(collection)
  },
)
