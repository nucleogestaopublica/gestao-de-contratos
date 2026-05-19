migrate(
  (app) => {
    const clientsCol = app.findCollectionByNameOrId('clients')

    const seeds = [
      {
        name: 'Alpha S.A.',
        legal_name: 'Alpha Servicos S.A.',
        type: 'Client',
        tax_id: '12345678000199',
        email: 'contato@alpha.com',
        phone: '11999999999',
        contact_person: 'João Silva',
        address: 'Av Paulista, 1000',
        status: 'Active',
        notes: 'Premium client',
      },
      {
        name: 'Beta Tech',
        legal_name: 'Beta Tecnologia Ltda',
        type: 'Partner',
        tax_id: '98765432000111',
        email: 'parceiro@betatech.com',
        phone: '11888888888',
        contact_person: 'Maria Oliveira',
        address: 'Rua Faria Lima, 200',
        status: 'Active',
        notes: 'Technology partner',
      },
      {
        name: 'Gama Comercio',
        legal_name: 'Gama Comercio e Varejo',
        type: 'Client',
        tax_id: '45612378000100',
        email: 'financeiro@gama.com',
        phone: '11777777777',
        contact_person: 'Carlos Santos',
        address: 'Rua Augusta, 500',
        status: 'Inactive',
        notes: 'Contract expired',
      },
    ]

    for (const seed of seeds) {
      try {
        app.findFirstRecordByData('clients', 'tax_id', seed.tax_id)
      } catch (_) {
        const record = new Record(clientsCol)
        for (const [k, v] of Object.entries(seed)) {
          record.set(k, v)
        }
        app.save(record)
      }
    }
  },
  (app) => {
    const taxes = ['12345678000199', '98765432000111', '45612378000100']
    for (const tax of taxes) {
      try {
        const record = app.findFirstRecordByData('clients', 'tax_id', tax)
        app.delete(record)
      } catch (_) {}
    }
  },
)
