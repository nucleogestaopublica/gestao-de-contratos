migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('clients')

    try {
      app.findFirstRecordByData('clients', 'name', 'Empresa Alpha')
    } catch (_) {
      const record = new Record(col)
      record.set('name', 'Empresa Alpha')
      record.set('type', 'Client')
      record.set('status', 'Active')
      record.set('relationship_status', 'Lead')
      record.set('lead_source', 'Website')
      const today = new Date()
      record.set('next_action_date', today.toISOString().replace('T', ' '))
      record.set('next_action_description', 'Ligar para apresentar a proposta')
      app.save(record)
    }

    try {
      app.findFirstRecordByData('clients', 'name', 'Consultoria Beta')
    } catch (_) {
      const record2 = new Record(col)
      record2.set('name', 'Consultoria Beta')
      record2.set('type', 'Partner')
      record2.set('status', 'Active')
      record2.set('relationship_status', 'Client')
      record2.set('lead_source', 'Referral')
      const past = new Date(Date.now() - 86400000 * 5)
      record2.set('last_contact_date', past.toISOString().replace('T', ' '))
      app.save(record2)
    }
  },
  (app) => {
    try {
      const r1 = app.findFirstRecordByData('clients', 'name', 'Empresa Alpha')
      app.delete(r1)
    } catch (_) {}
    try {
      const r2 = app.findFirstRecordByData('clients', 'name', 'Consultoria Beta')
      app.delete(r2)
    } catch (_) {}
  },
)
