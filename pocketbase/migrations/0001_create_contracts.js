migrate(
  (app) => {
    const contracts = new Collection({
      name: 'contracts',
      type: 'base',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: '@request.auth.id != ""',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'contract_number', type: 'text', required: true },
        { name: 'client', type: 'text', required: true },
        { name: 'contracted_company', type: 'text', required: true },
        { name: 'object', type: 'text', required: true },
        { name: 'start_date', type: 'date', required: true },
        { name: 'validity_end', type: 'date', required: true },
        { name: 'technical_responsible', type: 'text', required: true },
        { name: 'status', type: 'text', required: true },
        { name: 'services', type: 'json', required: true },
        {
          name: 'pdf_file',
          type: 'file',
          required: false,
          maxSelect: 1,
          mimeTypes: ['application/pdf'],
        },
        { name: 'total_value', type: 'number', required: false },
        { name: 'executed_value', type: 'number', required: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(contracts)

    const auditLogs = new Collection({
      name: 'audit_logs',
      type: 'base',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          name: 'user',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          required: true,
          maxSelect: 1,
        },
        { name: 'action', type: 'text', required: true },
        { name: 'resource', type: 'text', required: true },
        { name: 'details', type: 'text', required: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(auditLogs)
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('audit_logs'))
    app.delete(app.findCollectionByNameOrId('contracts'))
  },
)
